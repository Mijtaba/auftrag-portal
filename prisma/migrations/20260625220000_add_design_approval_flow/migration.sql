CREATE TYPE "DesignDecisionType" AS ENUM ('APPROVED', 'CHANGES_REQUESTED');

CREATE TABLE "DesignDecision" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "designFileId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "decision" "DesignDecisionType" NOT NULL,
    "message" TEXT,
    "customerIp" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DesignDecision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DesignDecision_orderId_createdAt_idx" ON "DesignDecision"("orderId", "createdAt");
CREATE INDEX "DesignDecision_designFileId_idx" ON "DesignDecision"("designFileId");
CREATE INDEX "DesignDecision_userId_idx" ON "DesignDecision"("userId");

ALTER TABLE "DesignDecision" ADD CONSTRAINT "DesignDecision_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DesignDecision" ADD CONSTRAINT "DesignDecision_designFileId_fkey"
FOREIGN KEY ("designFileId") REFERENCES "OrderFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DesignDecision" ADD CONSTRAINT "DesignDecision_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
