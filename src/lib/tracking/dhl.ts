import "server-only";

import type { MockTrackingResult } from "./types";

export async function checkDhlTracking(
  trackingNumber: string,
): Promise<MockTrackingResult> {
  const delivered = trackingNumber.toUpperCase().includes("DELIVERED");
  return {
    status: delivered ? "DELIVERED" : "IN_TRANSIT",
    description: delivered
      ? `Mock DHL status for ${trackingNumber}: Die Sendung wurde zugestellt.`
      : `Mock DHL status for ${trackingNumber}: Die Sendung befindet sich im Transport.`,
    checkedAt: new Date(),
  };
}
