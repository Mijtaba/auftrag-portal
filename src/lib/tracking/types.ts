export type MockTrackingResult = {
  status: "IN_TRANSIT" | "DELIVERED";
  description: string;
  checkedAt: Date;
};
