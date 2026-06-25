"use server";

import {
  OrderStatus,
  Prisma,
  ShipmentProvider,
  TimelineType,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifyTimelineEvent } from "@/lib/timeline-notifications";
import { checkDhlTracking, checkUpsTracking } from "@/lib/tracking";

const shipmentSchema = z.object({
  orderId: z.string().min(1),
  provider: z.nativeEnum(ShipmentProvider),
  trackingNumber: z.string().trim().min(5).max(100),
});

export async function createShipmentAction(formData: FormData) {
  const admin = await requireUser("ADMIN");
  const parsed = shipmentSchema.parse(Object.fromEntries(formData));
  const mockTracking =
    parsed.provider === ShipmentProvider.DHL
      ? await checkDhlTracking(parsed.trackingNumber)
      : await checkUpsTracking(parsed.trackingNumber);

  const timelineMessage = `${parsed.provider}-Sendung wurde angelegt. Trackingnummer: ${parsed.trackingNumber}. Status: ${mockTracking.description}`;

  try {
    await db.$transaction(async (transaction) => {
      const order = await transaction.order.findUniqueOrThrow({
        where: { id: parsed.orderId },
      });

      const createdShipment = await transaction.shipment.create({
        data: {
          orderId: order.id,
          provider: parsed.provider,
          trackingNumber: parsed.trackingNumber,
          trackingStatus: mockTracking.status,
          lastCheckedAt: mockTracking.checkedAt,
        },
      });

      await transaction.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.SHIPPED,
          timeline: {
            create: {
              createdById: admin.id,
              type: TimelineType.SHIPMENT_CREATED,
              message: timelineMessage,
            },
          },
        },
      });

      return createdShipment;
    });

    await notifyTimelineEvent({
      orderId: parsed.orderId,
      actorId: admin.id,
      type: TimelineType.SHIPMENT_CREATED,
      message: timelineMessage,
    });

    revalidatePath(`/admin/orders/${parsed.orderId}`);
    revalidatePath(`/portal/orders/${parsed.orderId}`);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(
        "Diese Trackingnummer ist für den gewählten Paketdienst bereits vorhanden.",
      );
    }
    throw error;
  }
}
