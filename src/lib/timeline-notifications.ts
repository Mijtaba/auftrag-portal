import "server-only";

import type { TimelineType, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { sendTimelineEventEmail } from "@/lib/email";

type TimelineNotification = {
  orderId: string;
  actorId: string;
  type: TimelineType;
  message: string;
};

async function adminRecipients() {
  const configured = process.env.ADMIN_NOTIFICATION_EMAIL
    ?.split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  if (configured?.length) return configured;

  const admins = await db.user.findMany({
    where: { role: "ADMIN" },
    select: { email: true },
  });
  return admins.map((admin) => admin.email);
}

function targetsAdmins(type: TimelineType, actorRole: UserRole) {
  return (
    type === "DESIGN_APPROVED" ||
    ((type === "FILE_UPLOADED" || type === "MESSAGE" || type === "CONTRACT_SIGNED") &&
      actorRole === "CUSTOMER")
  );
}

export async function notifyTimelineEvent(event: TimelineNotification) {
  try {
    const [order, actor] = await Promise.all([
      db.order.findUniqueOrThrow({
        where: { id: event.orderId },
        include: {
          customer: { include: { user: { select: { name: true, email: true } } } },
        },
      }),
      db.user.findUniqueOrThrow({
        where: { id: event.actorId },
        select: { role: true },
      }),
    ]);

    const recipients = targetsAdmins(event.type, actor.role)
      ? await adminRecipients()
      : [order.customer.user.email];
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "";

    await sendTimelineEventEmail({
      type: event.type,
      recipients,
      customerName: order.customer.user.name,
      orderNumber: order.orderNumber,
      orderTitle: order.title,
      message: event.message,
      portalUrl: `${baseUrl}/portal/orders/${order.id}`,
    });
  } catch (error) {
    console.error("Timeline email notification failed.", {
      event,
      error,
    });
  }
}
