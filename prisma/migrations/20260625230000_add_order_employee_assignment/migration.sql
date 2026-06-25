ALTER TABLE "Order"
ADD COLUMN "assignedEmployeeId" TEXT;

CREATE INDEX "Order_assignedEmployeeId_idx" ON "Order"("assignedEmployeeId");

ALTER TABLE "Order" ADD CONSTRAINT "Order_assignedEmployeeId_fkey"
FOREIGN KEY ("assignedEmployeeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
