import "server-only";

import type { MockTrackingResult } from "./types";

export async function checkUpsTracking(
  trackingNumber: string,
): Promise<MockTrackingResult> {
  const delivered = trackingNumber.toUpperCase().includes("DELIVERED");
  return {
    status: delivered ? "DELIVERED" : "IN_TRANSIT",
    description: delivered
      ? `Mock UPS status for ${trackingNumber}: The shipment was delivered.`
      : `Mock UPS status for ${trackingNumber}: The shipment is in transit.`,
    checkedAt: new Date(),
  };
}
