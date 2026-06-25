import {
  OrderStatus,
  ShipmentProvider,
  TimelineType,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notifyTimelineEvent } from "@/lib/timeline-notifications";
import { checkDhlTracking, checkUpsTracking } from "@/lib/tracking";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type CheckResult = {
  shipmentId: string;
  trackingNumber: string;
  outcome: "UNCHANGED" | "UPDATED" | "DELIVERED" | "FAILED";
  error?: string;
};

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authorization = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-cron-secret");
  return authorization === `Bearer ${secret}` || headerSecret === secret;
}

async function checkProvider(
  provider: ShipmentProvider,
  trackingNumber: string,
) {
  return provider === ShipmentProvider.DHL
    ? checkDhlTracking(trackingNumber)
    : checkUpsTracking(trackingNumber);
}

async function handleRequest(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 },
    );
  }

  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const systemActor = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  if (!systemActor) {
    return NextResponse.json(
      { error: "No admin user exists for timeline attribution." },
      { status: 503 },
    );
  }

  const shipments = await db.shipment.findMany({
    where: { order: { status: OrderStatus.SHIPPED } },
    include: {
      order: { select: { id: true, orderNumber: true } },
    },
    orderBy: { lastCheckedAt: "asc" },
  });

  const results: CheckResult[] = [];

  for (const shipment of shipments) {
    try {
      const tracking = await checkProvider(
        shipment.provider,
        shipment.trackingNumber,
      );
      const statusChanged = shipment.trackingStatus !== tracking.status;
      const delivered = tracking.status === "DELIVERED";

      if (!statusChanged && !delivered) {
        await db.shipment.update({
          where: { id: shipment.id },
          data: { lastCheckedAt: tracking.checkedAt },
        });
        results.push({
          shipmentId: shipment.id,
          trackingNumber: shipment.trackingNumber,
          outcome: "UNCHANGED",
        });
        continue;
      }

      const trackingMessage = `${shipment.provider}-Tracking ${shipment.trackingNumber}: ${tracking.description}`;

      await db.$transaction(async (transaction) => {
        await transaction.shipment.update({
          where: { id: shipment.id },
          data: {
            trackingStatus: tracking.status,
            lastCheckedAt: tracking.checkedAt,
          },
        });

        await transaction.orderTimeline.create({
          data: {
            orderId: shipment.order.id,
            createdById: systemActor.id,
            type: TimelineType.TRACKING_UPDATE,
            message: trackingMessage,
          },
        });

        if (delivered) {
          await transaction.order.update({
            where: { id: shipment.order.id },
            data: { status: OrderStatus.DELIVERED },
          });
          await transaction.orderTimeline.create({
            data: {
              orderId: shipment.order.id,
              createdById: systemActor.id,
              type: TimelineType.DELIVERED,
              message: `Die Sendung ${shipment.trackingNumber} wurde zugestellt.`,
            },
          });
        }
      });

      await notifyTimelineEvent({
        orderId: shipment.order.id,
        actorId: systemActor.id,
        type: TimelineType.TRACKING_UPDATE,
        message: trackingMessage,
      });

      if (delivered) {
        await notifyTimelineEvent({
          orderId: shipment.order.id,
          actorId: systemActor.id,
          type: TimelineType.DELIVERED,
          message: `Die Sendung ${shipment.trackingNumber} wurde zugestellt.`,
        });
      }

      revalidatePath(`/admin/orders/${shipment.order.id}`);
      revalidatePath(`/portal/orders/${shipment.order.id}`);

      results.push({
        shipmentId: shipment.id,
        trackingNumber: shipment.trackingNumber,
        outcome: delivered ? "DELIVERED" : "UPDATED",
      });
    } catch (error) {
      console.error("Shipment cron check failed.", {
        shipmentId: shipment.id,
        error,
      });
      results.push({
        shipmentId: shipment.id,
        trackingNumber: shipment.trackingNumber,
        outcome: "FAILED",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  const summary = {
    checked: results.length,
    unchanged: results.filter((result) => result.outcome === "UNCHANGED").length,
    updated: results.filter((result) => result.outcome === "UPDATED").length,
    delivered: results.filter((result) => result.outcome === "DELIVERED").length,
    failed: results.filter((result) => result.outcome === "FAILED").length,
  };

  return NextResponse.json({ ok: true, summary, results });
}

export async function GET(request: NextRequest) {
  return handleRequest(request);
}

export async function POST(request: NextRequest) {
  return handleRequest(request);
}
