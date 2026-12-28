CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "EngineeringComponentCategory" AS ENUM ('INVERTER', 'BATTERY', 'PANEL', 'CONTROLLER');
CREATE TYPE "EngineeringVerificationStatus" AS ENUM ('VERIFIED', 'PROVISIONAL', 'MISSING', 'REJECTED', 'EXPIRED');

ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'USER';

CREATE TABLE "EngineeringComponent" (
    "id" TEXT NOT NULL,
    "category" "EngineeringComponentCategory" NOT NULL,
    "modelKey" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "regionalVariant" TEXT,
    "specification" JSONB NOT NULL,
    "fieldSources" JSONB NOT NULL,
    "sourceReferences" JSONB NOT NULL,
    "limitations" JSONB NOT NULL,
    "verificationStatus" "EngineeringVerificationStatus" NOT NULL,
    "verificationDate" TIMESTAMP(3),
    "reviewer" TEXT,
    "catalogueVersion" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deprecatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EngineeringComponent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EngineeringCatalogueSnapshot" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "components" JSONB NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EngineeringCatalogueSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SolarResourceCache" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "datasetVersion" TEXT NOT NULL,
    "configurationKey" TEXT NOT NULL,
    "normalized" JSONB NOT NULL,
    "sourceMetadata" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SolarResourceCache_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EngineeringComponent_category_modelKey_catalogueVersion_key"
ON "EngineeringComponent"("category", "modelKey", "catalogueVersion");
CREATE INDEX "EngineeringComponent_category_verificationStatus_catalogueVersion_idx"
ON "EngineeringComponent"("category", "verificationStatus", "catalogueVersion");
CREATE UNIQUE INDEX "EngineeringCatalogueSnapshot_version_key"
ON "EngineeringCatalogueSnapshot"("version");
CREATE UNIQUE INDEX "SolarResourceCache_provider_latitude_longitude_configurationKey_key"
ON "SolarResourceCache"("provider", "latitude", "longitude", "configurationKey");
CREATE INDEX "SolarResourceCache_provider_expiresAt_idx"
ON "SolarResourceCache"("provider", "expiresAt");

ALTER TABLE "EngineeringCalculation"
ADD COLUMN "componentSnapshot" JSONB;
