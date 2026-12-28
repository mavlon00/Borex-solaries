CREATE TABLE "EngineeringCalculation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT,
    "localId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "inputs" JSONB NOT NULL,
    "result" JSONB NOT NULL,
    "methodologyVersion" TEXT NOT NULL,
    "catalogueVersion" TEXT NOT NULL,
    "solarResourceReference" TEXT,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EngineeringCalculation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EngineeringCalculation_userId_localId_key"
ON "EngineeringCalculation"("userId", "localId");
CREATE INDEX "EngineeringCalculation_userId_updatedAt_idx"
ON "EngineeringCalculation"("userId", "updatedAt");
CREATE INDEX "EngineeringCalculation_projectId_idx"
ON "EngineeringCalculation"("projectId");

ALTER TABLE "EngineeringCalculation"
ADD CONSTRAINT "EngineeringCalculation_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EngineeringCalculation"
ADD CONSTRAINT "EngineeringCalculation_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "SavedProject"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
