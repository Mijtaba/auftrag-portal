import { randomBytes } from "node:crypto";

export function createOrderNumber() {
  const now = new Date();
  const year = now.getFullYear();
  const date = [
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const random = randomBytes(3).toString("hex").toUpperCase();
  return `AP-${year}-${date}-${random}`;
}
