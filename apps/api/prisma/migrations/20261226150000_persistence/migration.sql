CREATE TYPE "UsagePeriod" AS ENUM ('Day', 'Night', 'Both');

CREATE TABLE "ApplianceConfiguration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "watts" DOUBLE PRECISION NOT NULL,
    "qty" INTEGER NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "daytimeHours" DOUBLE PRECISION NOT NULL,
    "nighttimeHours" DOUBLE PRECISION NOT NULL,
    "period" "UsagePeriod" NOT NULL,
    "critical" BOOLEAN NOT NULL,
    "surge" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplianceConfiguration_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SavedProject" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "localId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "connected" DOUBLE PRECISION NOT NULL,
    "daily" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedProject_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CalculationSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT,
    "localId" TEXT,
    "name" TEXT NOT NULL,
    "inputs" JSONB NOT NULL,
    "result" JSONB NOT NULL,
    "methodologyVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalculationSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ApplianceConfiguration_userId_localId_key"
ON "ApplianceConfiguration"("userId", "localId");
CREATE INDEX "ApplianceConfiguration_userId_updatedAt_idx"
ON "ApplianceConfiguration"("userId", "updatedAt");

CREATE UNIQUE INDEX "SavedProject_userId_localId_key"
ON "SavedProject"("userId", "localId");
CREATE INDEX "SavedProject_userId_updatedAt_idx"
ON "SavedProject"("userId", "updatedAt");

CREATE UNIQUE INDEX "CalculationSnapshot_userId_localId_key"
ON "CalculationSnapshot"("userId", "localId");
CREATE INDEX "CalculationSnapshot_userId_createdAt_idx"
ON "CalculationSnapshot"("userId", "createdAt");
CREATE INDEX "CalculationSnapshot_projectId_idx"
ON "CalculationSnapshot"("projectId");

ALTER TABLE "ApplianceConfiguration"
ADD CONSTRAINT "ApplianceConfiguration_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SavedProject"
ADD CONSTRAINT "SavedProject_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CalculationSnapshot"
ADD CONSTRAINT "CalculationSnapshot_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CalculationSnapshot"
ADD CONSTRAINT "CalculationSnapshot_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "SavedProject"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
