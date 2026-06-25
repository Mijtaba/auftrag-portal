"use server";

import { OrderStatus, TimelineType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRoles, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  createOrderFolder,
  uploadFileToOrder,
  createShareLink,
} from "@/lib/nextcloud";
import { notifyTimelineEvent } from "@/lib/timeline-notifications";
import { requireOrderPermission } from "@/lib/permissions";
import { createOrderNumber } from "@/lib/order-number";

const orderSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().optional(),
  customerId: z.string().min(1),
  totalPrice: z.coerce.number().nonnegative(),
});

export async function createOrderAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = orderSchema.parse(Object.fromEntries(formData));
  const customer = await db.customer.findUniqueOrThrow({
    where: { id: parsed.customerId },
    include: { user: { select: { name: true } } },
  });

  const orderNumber = createOrderNumber();
  const customerName = customer.companyName || customer.user.name;

  // Nextcloud is created first so no order is committed without its folder tree.
  const nextcloudPath = await createOrderFolder(orderNumber, customerName);

  const order = await db.order.create({
    data: {
      orderNumber,
      title: parsed.title,
      description: parsed.description || null,
      totalPrice: parsed.totalPrice,
      customerId: customer.id,
      nextcloudPath,
      timeline: {
        create: {
          type: "ORDER_CREATED",
          message:
            "Auftrag wurde erstellt und Nextcloud Ordner wurde angelegt.",
          createdById: admin.id,
        },
      },
    },
  });

  await notifyTimelineEvent({
    orderId: order.id,
    actorId: admin.id,
    type: TimelineType.ORDER_CREATED,
    message: "Auftrag wurde erstellt und Nextcloud Ordner wurde angelegt.",
  });

  redirect(`/admin/orders/${order.id}`);
}

const updateSchema = z.object({
  orderId: z.string(),
  status: z.nativeEnum(OrderStatus),
  title: z.string().trim().min(3),
  message: z.string().trim().optional(),
});

function timelineTypeForStatus(status: OrderStatus) {
  if (status === OrderStatus.DELIVERED) return TimelineType.DELIVERED;
  if (status === OrderStatus.SIGNED) return TimelineType.CONTRACT_SIGNED;
  return TimelineType.STATUS_CHANGED;
}

export async function addOrderEventAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = updateSchema.parse(Object.fromEntries(formData));

  const result = await db.$transaction(async (transaction) => {
    const previousOrder = await transaction.order.findUniqueOrThrow({
      where: { id: parsed.orderId },
    });
    const statusChanged = previousOrder.status !== parsed.status;

    const updatedOrder = await transaction.order.update({
      where: { id: parsed.orderId },
      data: {
        status: parsed.status,
      },
      include: {
        customer: {
          include: { user: { select: { email: true, name: true } } },
        },
      },
    });

    const statusEvent = {
      type: timelineTypeForStatus(parsed.status),
      message: parsed.message
        ? `${parsed.title}: ${parsed.message}`
        : statusChanged
          ? `${parsed.title}: Status wurde von ${previousOrder.status} auf ${parsed.status} geändert.`
          : parsed.title,
    };
    await transaction.orderTimeline.create({
      data: {
        orderId: updatedOrder.id,
        createdById: admin.id,
        ...statusEvent,
      },
    });

    return { order: updatedOrder, statusEvent };
  });

  await notifyTimelineEvent({
    orderId: result.order.id,
    actorId: admin.id,
    ...result.statusEvent,
  });

  revalidatePath(`/admin/orders/${result.order.id}`);
  revalidatePath(`/portal/orders/${result.order.id}`);
}

const documentSchema = z.object({
  orderId: z.string(),
  name: z.string().trim().min(3),
  externalUrl: z.string().url().optional().or(z.literal("")),
});

export async function addDocumentAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = documentSchema.parse(Object.fromEntries(formData));
  const file = formData.get("file");
  const order = await db.order.findUniqueOrThrow({
    where: { id: parsed.orderId },
    include: { customer: true },
  });

  let fileName = parsed.name;
  let fileType = "application/pdf";
  let nextcloudPath = parsed.externalUrl || "";
  let shareLink = parsed.externalUrl || null;

  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf") {
      throw new Error("Only PDF files are allowed.");
    }
    const uploaded = await uploadFileToOrder(
      order.orderNumber,
      file,
      "03_Uploads",
      undefined,
      order.customer.companyName,
    );
    if (order.nextcloudPath !== uploaded.orderFolder) {
      await db.order.update({
        where: { id: order.id },
        data: { nextcloudPath: uploaded.orderFolder },
      });
    }
    fileName = file.name;
    fileType = file.type;
    nextcloudPath = uploaded.path;
    shareLink = await createShareLink(uploaded.path);
  }

  if (!nextcloudPath) {
    throw new Error("Bitte PDF-Datei oder externen Link angeben.");
  }

  const latestVersion = await db.orderFile.aggregate({
    where: { orderId: order.id, fileName },
    _max: { version: true },
  });

  await db.orderFile.create({
    data: {
      orderId: order.id,
      fileName,
      fileType,
      nextcloudPath,
      shareLink,
      uploadedById: admin.id,
      version: (latestVersion._max.version ?? 0) + 1,
    },
  });

  await db.orderTimeline.create({
    data: {
      orderId: order.id,
      createdById: admin.id,
      type: TimelineType.FILE_UPLOADED,
      message: `Datei „${fileName}“ wurde hinterlegt.`,
    },
  });
  await notifyTimelineEvent({
    orderId: order.id,
    actorId: admin.id,
    type: TimelineType.FILE_UPLOADED,
    message: `Datei „${fileName}“ wurde hinterlegt.`,
  });

  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}

const orderTextSchema = z.object({
  orderId: z.string().min(1),
  message: z.string().trim().min(2).max(5000),
});

async function requireCustomerOrder(orderId: string, userId: string) {
  return db.order.findFirstOrThrow({
    where: { id: orderId, customer: { userId } },
    include: { customer: { include: { user: true } } },
  });
}

export async function addInternalNoteAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = orderTextSchema.parse(Object.fromEntries(formData));

  await db.orderInternalNote.create({
    data: {
      orderId: parsed.orderId,
      authorId: admin.id,
      note: parsed.message,
    },
  });

  revalidatePath(`/admin/orders/${parsed.orderId}`);
}

export async function sendOrderMessageAction(formData: FormData) {
  const user = await requireUser();
  if (user.role === "EMPLOYEE") {
    throw new Error("Mitarbeiter dürfen keine Kundennachrichten senden.");
  }
  const parsed = orderTextSchema.parse(Object.fromEntries(formData));

  const order =
    user.role === "ADMIN"
      ? await db.order.findUniqueOrThrow({
          where: { id: parsed.orderId },
          include: { customer: { include: { user: true } } },
        })
      : await requireCustomerOrder(parsed.orderId, user.id);

  await db.$transaction([
    db.orderMessage.create({
      data: {
        orderId: order.id,
        senderId: user.id,
        message: parsed.message,
      },
    }),
    db.orderTimeline.create({
      data: {
        orderId: order.id,
        createdById: user.id,
        type: TimelineType.MESSAGE,
        message:
          user.role === "ADMIN"
            ? "Eine Nachricht wurde an den Kunden gesendet."
            : "Der Kunde hat eine Nachricht gesendet.",
      },
    }),
  ]);

  await notifyTimelineEvent({
    orderId: order.id,
    actorId: user.id,
    type: TimelineType.MESSAGE,
    message: parsed.message,
  });

  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}

const uploadSchema = z.object({
  orderId: z.string().min(1),
  folder: z
    .enum([
      "01_Vertrag",
      "02_Kundendaten",
      "03_Uploads",
      "04_Design",
      "05_Freigabe",
      "06_Druckdaten",
      "07_Rechnung",
      "08_Versand",
    ])
    .optional(),
});

async function persistUploadedFile(
  orderId: string,
  uploaderId: string,
  orderNumber: string,
  file: File,
  folder:
    | "01_Vertrag"
    | "02_Kundendaten"
    | "03_Uploads"
    | "04_Design"
    | "05_Freigabe"
    | "06_Druckdaten"
    | "07_Rechnung"
    | "08_Versand",
  remoteFileName?: string,
  customerName?: string,
) {
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Die Datei darf maximal 15 MB groß sein.");
  }

  const uploaded = await uploadFileToOrder(
    orderNumber,
    file,
    folder,
    remoteFileName,
    customerName,
  );
  await db.order.update({
    where: { id: orderId },
    data: { nextcloudPath: uploaded.orderFolder },
  });
  const shareLink = await createShareLink(uploaded.path).catch(() => null);
  const latestVersion = await db.orderFile.aggregate({
    where: { orderId, fileName: file.name },
    _max: { version: true },
  });

  return db.orderFile.create({
    data: {
      orderId,
      fileName: remoteFileName ?? file.name,
      fileType: file.type || "application/octet-stream",
      nextcloudPath: uploaded.path,
      shareLink,
      uploadedById: uploaderId,
      version: (latestVersion._max.version ?? 0) + 1,
    },
  });
}

export async function uploadDesignPdfAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const orderId = z.string().parse(formData.get("orderId"));
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Bitte wählen Sie eine Design-PDF aus.");
  }
  if (file.type !== "application/pdf") {
    throw new Error("Designentwürfe müssen als PDF hochgeladen werden.");
  }

  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { customer: true },
  });
  const designCount = await db.orderFile.count({
    where: {
      orderId,
      nextcloudPath: { contains: "/04_Design/" },
    },
  });
  const version = designCount + 1;
  const fileName = `design-v${version}.pdf`;
  const uploaded = await persistUploadedFile(
    order.id,
    admin.id,
    order.orderNumber,
    file,
    "04_Design",
    fileName,
    order.customer.companyName,
  );

  const shareLink =
    uploaded.shareLink ?? (await createShareLink(uploaded.nextcloudPath));
  await db.orderFile.update({
    where: { id: uploaded.id },
    data: { shareLink, version },
  });

  await db.order.update({
    where: { id: order.id },
    data: {
      status: OrderStatus.DESIGN_REVIEW,
      timeline: {
        create: {
          createdById: admin.id,
          type: TimelineType.DESIGN_UPLOADED,
          message: `Designentwurf ${fileName} wurde hochgeladen und zur Freigabe bereitgestellt.`,
        },
      },
    },
  });
  await notifyTimelineEvent({
    orderId: order.id,
    actorId: admin.id,
    type: TimelineType.DESIGN_UPLOADED,
    message: `Designentwurf ${fileName} wurde hochgeladen und zur Freigabe bereitgestellt.`,
  });

  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}

export async function uploadAdminOrderFileAction(formData: FormData) {
  const staff = await requireRoles(["ADMIN", "EMPLOYEE"]);
  const parsed = uploadSchema.parse(Object.fromEntries(formData));
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Bitte wählen Sie eine Datei aus.");
  }
  if (parsed.folder === "04_Design") {
    throw new Error("Bitte verwenden Sie den speziellen Design-PDF-Upload.");
  }
  const order = await requireOrderPermission(
    parsed.orderId,
    staff,
    "upload",
  );
  await persistUploadedFile(
    order.id,
    staff.id,
    order.orderNumber,
    file,
    parsed.folder ?? "03_Uploads",
    undefined,
    order.customer.companyName,
  );
  await db.orderTimeline.create({
    data: {
      orderId: order.id,
      createdById: staff.id,
      type: TimelineType.FILE_UPLOADED,
      message: `Datei „${file.name}“ wurde hochgeladen.`,
    },
  });
  await notifyTimelineEvent({
    orderId: order.id,
    actorId: staff.id,
    type: TimelineType.FILE_UPLOADED,
    message: `Datei „${file.name}“ wurde hochgeladen.`,
  });
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}

export async function addEmployeeTimelineAction(formData: FormData) {
  const employee = await requireUser("EMPLOYEE");
  const parsed = orderTextSchema.parse(Object.fromEntries(formData));
  const order = await requireOrderPermission(
    parsed.orderId,
    employee,
    "timeline",
  );

  await db.orderTimeline.create({
    data: {
      orderId: order.id,
      createdById: employee.id,
      type: TimelineType.STATUS_CHANGED,
      message: parsed.message,
    },
  });
  await notifyTimelineEvent({
    orderId: order.id,
    actorId: employee.id,
    type: TimelineType.STATUS_CHANGED,
    message: parsed.message,
  });
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}

export async function assignEmployeeAction(formData: FormData) {
  await requireUser("ADMIN");
  const parsed = z
    .object({
      orderId: z.string(),
      employeeId: z.string().optional(),
    })
    .parse(Object.fromEntries(formData));

  if (parsed.employeeId) {
    await db.user.findFirstOrThrow({
      where: { id: parsed.employeeId, role: "EMPLOYEE" },
    });
  }
  await db.order.update({
    where: { id: parsed.orderId },
    data: { assignedEmployeeId: parsed.employeeId || null },
  });
  revalidatePath(`/admin/orders/${parsed.orderId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
}

export type CustomerUploadState = { error?: string; success?: string };

export async function uploadCustomerOrderFileAction(
  _state: CustomerUploadState,
  formData: FormData,
): Promise<CustomerUploadState> {
  try {
    const customer = await requireUser("CUSTOMER");
    const parsed = uploadSchema.parse(Object.fromEntries(formData));
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { error: "Bitte wählen Sie eine Datei aus." };
    }
    const order = await requireCustomerOrder(parsed.orderId, customer.id);
    await persistUploadedFile(
      order.id,
      customer.id,
      order.orderNumber,
      file,
      "03_Uploads",
      undefined,
      order.customer.companyName,
    );
    const message = `Der Kunde hat die Datei „${file.name}“ hochgeladen.`;
    await db.orderTimeline.create({
      data: {
        orderId: order.id,
        createdById: customer.id,
        type: TimelineType.FILE_UPLOADED,
        message,
      },
    });
    await notifyTimelineEvent({
      orderId: order.id,
      actorId: customer.id,
      type: TimelineType.FILE_UPLOADED,
      message,
    });
    revalidatePath(`/admin/orders/${order.id}`);
    revalidatePath(`/portal/orders/${order.id}`);
    return { success: `„${file.name}“ wurde erfolgreich hochgeladen.` };
  } catch (error) {
    console.error("Customer file upload failed", error);
    const message =
      error instanceof Error ? error.message : "Unbekannter Uploadfehler.";
    return {
      error: message.includes("Missing Nextcloud configuration")
        ? "Nextcloud ist noch nicht vollständig konfiguriert."
        : `Upload fehlgeschlagen: ${message}`,
    };
  }
}

async function getCustomerIp() {
  const requestHeaders = await headers();
  return (
    requestHeaders.get("cf-connecting-ip") ||
    requestHeaders.get("x-real-ip") ||
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  ).slice(0, 100);
}

async function getCurrentDesign(orderId: string, designFileId: string) {
  const latestDesign = await db.orderFile.findFirst({
    where: {
      orderId,
      nextcloudPath: { contains: "/04_Design/" },
    },
    orderBy: [{ version: "desc" }, { createdAt: "desc" }],
  });
  if (!latestDesign || latestDesign.id !== designFileId) {
    throw new Error(
      "Dieser Entwurf ist nicht mehr aktuell. Bitte laden Sie die Seite neu.",
    );
  }
  return latestDesign;
}

export async function approveDesignAction(formData: FormData) {
  const customer = await requireUser("CUSTOMER");
  const orderId = z.string().parse(formData.get("orderId"));
  const designFileId = z.string().parse(formData.get("designFileId"));
  const order = await requireCustomerOrder(orderId, customer.id);

  if (order.status !== "DESIGN_REVIEW") {
    throw new Error("Dieser Entwurf wartet derzeit nicht auf eine Freigabe.");
  }
  const designFile = await getCurrentDesign(order.id, designFileId);
  const approvedAt = new Date();
  const customerIp = await getCustomerIp();

  await db.$transaction([
    db.designDecision.create({
      data: {
        orderId: order.id,
        designFileId: designFile.id,
        userId: customer.id,
        decision: "APPROVED",
        customerIp,
        approvedAt,
      },
    }),
    db.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.APPROVED,
        timeline: {
          create: {
            createdById: customer.id,
            type: TimelineType.DESIGN_APPROVED,
            message: `Der Kunde hat ${designFile.fileName} verbindlich freigegeben.`,
          },
        },
      },
    }),
  ]);

  await notifyTimelineEvent({
    orderId: order.id,
    actorId: customer.id,
    type: TimelineType.DESIGN_APPROVED,
    message: `Der Kunde hat ${designFile.fileName} verbindlich freigegeben.`,
  });

  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}

export async function requestDesignChangesAction(formData: FormData) {
  const customer = await requireUser("CUSTOMER");
  const parsed = z
    .object({
      orderId: z.string(),
      designFileId: z.string(),
      message: z.string().trim().min(5).max(5000),
    })
    .parse(Object.fromEntries(formData));
  const order = await requireCustomerOrder(parsed.orderId, customer.id);
  if (order.status !== OrderStatus.DESIGN_REVIEW) {
    throw new Error("Dieser Entwurf wartet derzeit nicht auf eine Rückmeldung.");
  }
  const designFile = await getCurrentDesign(order.id, parsed.designFileId);
  const customerIp = await getCustomerIp();

  await db.$transaction([
    db.designDecision.create({
      data: {
        orderId: order.id,
        designFileId: designFile.id,
        userId: customer.id,
        decision: "CHANGES_REQUESTED",
        message: parsed.message,
        customerIp,
      },
    }),
    db.orderMessage.create({
      data: {
        orderId: order.id,
        senderId: customer.id,
        message: parsed.message,
      },
    }),
    db.orderTimeline.create({
      data: {
        orderId: order.id,
        createdById: customer.id,
        type: TimelineType.MESSAGE,
        message: `Änderungen an ${designFile.fileName} angefordert: ${parsed.message}`,
      },
    }),
  ]);

  await notifyTimelineEvent({
    orderId: order.id,
    actorId: customer.id,
    type: TimelineType.MESSAGE,
    message: `Änderungen an ${designFile.fileName} angefordert: ${parsed.message}`,
  });

  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/portal/orders/${order.id}`);
}
