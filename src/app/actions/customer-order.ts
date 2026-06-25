"use server";

import { randomBytes } from "node:crypto";
import { TimelineType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendCustomerOrderConfirmation } from "@/lib/email";
import { createOrderFolder, uploadFileToOrder } from "@/lib/nextcloud";
import { notifyTimelineEvent } from "@/lib/timeline-notifications";
import { createOrderNumber } from "@/lib/order-number";

export type CustomerOrderState = {
  success?: boolean;
  orderNumber?: string;
  message?: string;
  error?: string;
};

const MAX_FILES = 8;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_TOTAL_SIZE = 40 * 1024 * 1024;

const submissionSchema = z.object({
  companyName: z.string().trim().min(2, "Bitte geben Sie den Firmennamen an."),
  contactPerson: z.string().trim().min(2, "Bitte geben Sie eine Kontaktperson an."),
  email: z.string().trim().email("Bitte geben Sie eine gültige E-Mail-Adresse an."),
  phone: z.string().trim().min(5, "Bitte geben Sie eine Telefonnummer an."),
  address: z.string().trim().min(5, "Bitte geben Sie die Anschrift an."),
  productType: z.string().trim().min(2, "Bitte wählen Sie eine Produktart."),
  quantity: z.coerce.number().int().positive("Die Menge muss mindestens 1 sein."),
  description: z.string().trim().min(10, "Bitte beschreiben Sie Ihren Auftrag."),
  deadline: z.string().min(1, "Bitte geben Sie einen Wunschtermin an."),
  termsAccepted: z.literal("on", {
    errorMap: () => ({ message: "Bitte akzeptieren Sie die Bedingungen." }),
  }),
  signatureData: z
    .string()
    .startsWith("data:image/png;base64,", "Bitte unterschreiben Sie das Formular.")
    .max(1_500_000, "Die Signatur ist zu groß."),
});

function temporaryPassword() {
  return `${randomBytes(8).toString("base64url")}aA1!`;
}

function validateFiles(formData: FormData) {
  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length > MAX_FILES) {
    throw new Error(`Es können höchstens ${MAX_FILES} Dateien hochgeladen werden.`);
  }
  if (files.some((file) => file.size > MAX_FILE_SIZE)) {
    throw new Error("Eine Datei überschreitet die maximale Größe von 15 MB.");
  }
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  if (totalSize > MAX_TOTAL_SIZE) {
    throw new Error("Die Dateien überschreiten zusammen die maximale Größe von 40 MB.");
  }
  return files;
}

export async function submitCustomerOrder(
  _state: CustomerOrderState,
  formData: FormData,
): Promise<CustomerOrderState> {
  let orderId: string | undefined;

  try {
    const parsed = submissionSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Bitte prüfen Sie Ihre Eingaben." };
    }

    const files = validateFiles(formData);
    const data = parsed.data;
    const email = data.email.toLowerCase();
    const deadline = new Date(`${data.deadline}T12:00:00`);
    if (Number.isNaN(deadline.getTime())) {
      return { error: "Der angegebene Wunschtermin ist ungültig." };
    }

    const existingUser = await db.user.findUnique({
      where: { email },
      include: { customer: true },
    });
    if (existingUser && existingUser.role !== "CUSTOMER") {
      return { error: "Diese E-Mail-Adresse gehört bereits zu einem internen Konto." };
    }

    const generatedPassword = existingUser ? undefined : temporaryPassword();
    const passwordHash = generatedPassword
      ? await bcrypt.hash(generatedPassword, 12)
      : undefined;
    const orderNumber = createOrderNumber();

    const created = await db.$transaction(async (transaction) => {
      const user = existingUser
        ? await transaction.user.update({
            where: { id: existingUser.id },
            data: { name: data.contactPerson },
          })
        : await transaction.user.create({
            data: {
              name: data.contactPerson,
              email,
              passwordHash: passwordHash!,
              role: "CUSTOMER",
              mustChangePassword: true,
            },
          });

      const customer = existingUser?.customer
        ? await transaction.customer.update({
            where: { id: existingUser.customer.id },
            data: {
              companyName: data.companyName,
              phone: data.phone,
              address: data.address,
            },
          })
        : await transaction.customer.create({
            data: {
              userId: user.id,
              companyName: data.companyName,
              phone: data.phone,
              address: data.address,
            },
          });

      const order = await transaction.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          title: `${data.productType} · ${data.companyName}`,
          productType: data.productType,
          quantity: data.quantity,
          description: data.description,
          deadline,
          termsAcceptedAt: new Date(),
          signatureData: data.signatureData,
          timeline: {
            create: {
              type: TimelineType.CONTRACT_SIGNED,
              message:
                "Die Bedingungen wurden akzeptiert und die digitale Unterschrift wurde erfasst.",
              createdById: user.id,
            },
          },
        },
      });

      return { order, user };
    });
    orderId = created.order.id;
    await notifyTimelineEvent({
      orderId: created.order.id,
      actorId: created.user.id,
      type: TimelineType.CONTRACT_SIGNED,
      message:
        "Die Bedingungen wurden akzeptiert und die digitale Unterschrift wurde erfasst.",
    });

    const nextcloudPath = await createOrderFolder(orderNumber, data.companyName);
    await db.order.update({
      where: { id: created.order.id },
      data: {
        nextcloudPath,
        timeline: {
          create: {
            type: TimelineType.ORDER_CREATED,
            message: "Auftrag wurde erstellt und Nextcloud Ordner wurde angelegt.",
            createdById: created.user.id,
          },
        },
      },
    });
    await notifyTimelineEvent({
      orderId: created.order.id,
      actorId: created.user.id,
      type: TimelineType.ORDER_CREATED,
      message: "Auftrag wurde erstellt und Nextcloud Ordner wurde angelegt.",
    });

    let uploadedCount = 0;
    for (const file of files) {
      const uploaded = await uploadFileToOrder(orderNumber, file);
      const existingVersions = await db.orderFile.count({
        where: { orderId: created.order.id, fileName: file.name },
      });
      await db.orderFile.create({
        data: {
          orderId: created.order.id,
          fileName: file.name,
          fileType: file.type || "application/octet-stream",
          nextcloudPath: uploaded.path,
          uploadedById: created.user.id,
          version: existingVersions + 1,
        },
      });
      uploadedCount += 1;
    }

    if (uploadedCount) {
      await db.orderTimeline.create({
        data: {
          orderId: created.order.id,
          type: TimelineType.FILE_UPLOADED,
          message: `${uploadedCount} Datei(en) wurden in Nextcloud hochgeladen.`,
          createdById: created.user.id,
        },
      });
      await notifyTimelineEvent({
        orderId: created.order.id,
        actorId: created.user.id,
        type: TimelineType.FILE_UPLOADED,
        message: `${uploadedCount} Datei(en) wurden in Nextcloud hochgeladen.`,
      });
    }

    let emailMessage = "Eine Bestätigung wurde an Ihre E-Mail-Adresse gesendet.";
    try {
      const emailResult = await sendCustomerOrderConfirmation({
        to: email,
        customerName: data.contactPerson,
        orderNumber,
        productType: data.productType,
        quantity: data.quantity,
        temporaryPassword: generatedPassword,
      });
      if (emailResult.skipped) {
        emailMessage = "Der Auftrag wurde gespeichert; der E-Mail-Versand ist noch nicht konfiguriert.";
      }
    } catch (emailError) {
      console.error("Customer confirmation email failed.", emailError);
      emailMessage = "Der Auftrag wurde gespeichert, die Bestätigungs-E-Mail konnte jedoch nicht gesendet werden.";
    }

    return {
      success: true,
      orderNumber,
      message: emailMessage,
    };
  } catch (error) {
    console.error("Customer order submission failed.", error);

    if (orderId) {
      await db.orderTimeline
        .create({
          data: {
            orderId,
            type: TimelineType.STATUS_CHANGED,
            message:
              "Die technische Verarbeitung des Kundenauftrags konnte nicht vollständig abgeschlossen werden.",
            createdById: (
              await db.order.findUniqueOrThrow({
                where: { id: orderId },
                select: { customer: { select: { userId: true } } },
              })
            ).customer.userId,
          },
        })
        .catch(() => undefined);
      const actorId = (
        await db.order.findUniqueOrThrow({
          where: { id: orderId },
          select: { customer: { select: { userId: true } } },
        })
      ).customer.userId;
      await notifyTimelineEvent({
        orderId,
        actorId,
        type: TimelineType.STATUS_CHANGED,
        message:
          "Die technische Verarbeitung des Kundenauftrags konnte nicht vollständig abgeschlossen werden.",
      });
    }

    return {
      error:
        error instanceof Error
          ? error.message
          : "Der Auftrag konnte nicht übermittelt werden.",
    };
  }
}
