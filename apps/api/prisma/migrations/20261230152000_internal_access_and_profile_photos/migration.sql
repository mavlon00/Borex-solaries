ALTER TYPE "UserRole" ADD VALUE 'SUPER_ADMIN';

CREATE TYPE "InternalAccessRole" AS ENUM (
    'DEVELOPER',
    'INTERNAL_TESTER',
    'SUPER_ADMIN'
);

CREATE TYPE "InternalAccessAuditAction" AS ENUM (
    'GRANTED',
    'REVOKED',
    'EXPIRED',
    'SUPER_ADMIN_BOOTSTRAPPED'
);

ALTER TABLE "User"
ADD COLUMN "profilePhotoKey" TEXT;

CREATE TABLE "InternalAccessGrant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "InternalAccessRole" NOT NULL,
    "grantedByUserId" TEXT NOT NULL,
    "revokedByUserId" TEXT,
    "expiresAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InternalAccessGrant_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "InternalAccessGrant_role_check"
        CHECK ("role" IN ('DEVELOPER', 'INTERNAL_TESTER'))
);

CREATE TABLE "InternalAccessAudit" (
    "id" TEXT NOT NULL,
    "grantId" TEXT,
    "actorId" TEXT,
    "targetId" TEXT NOT NULL,
    "role" "InternalAccessRole" NOT NULL,
    "action" "InternalAccessAuditAction" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InternalAccessAudit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "InternalAccessGrant_userId_revokedAt_expiresAt_idx"
ON "InternalAccessGrant"("userId", "revokedAt", "expiresAt");
CREATE INDEX "InternalAccessGrant_createdAt_idx"
ON "InternalAccessGrant"("createdAt");
CREATE UNIQUE INDEX "InternalAccessGrant_one_unrevoked_per_user_key"
ON "InternalAccessGrant"("userId")
WHERE "revokedAt" IS NULL;

CREATE INDEX "InternalAccessAudit_createdAt_idx"
ON "InternalAccessAudit"("createdAt");
CREATE INDEX "InternalAccessAudit_targetId_createdAt_idx"
ON "InternalAccessAudit"("targetId", "createdAt");

ALTER TABLE "InternalAccessGrant"
ADD CONSTRAINT "InternalAccessGrant_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "InternalAccessGrant"
ADD CONSTRAINT "InternalAccessGrant_grantedByUserId_fkey"
FOREIGN KEY ("grantedByUserId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InternalAccessGrant"
ADD CONSTRAINT "InternalAccessGrant_revokedByUserId_fkey"
FOREIGN KEY ("revokedByUserId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "InternalAccessAudit"
ADD CONSTRAINT "InternalAccessAudit_grantId_fkey"
FOREIGN KEY ("grantId") REFERENCES "InternalAccessGrant"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InternalAccessAudit"
ADD CONSTRAINT "InternalAccessAudit_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "InternalAccessAudit"
ADD CONSTRAINT "InternalAccessAudit_targetId_fkey"
FOREIGN KEY ("targetId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
