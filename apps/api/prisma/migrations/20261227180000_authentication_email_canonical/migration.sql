ALTER TABLE "User" ADD COLUMN "normalizedEmail" TEXT;

UPDATE "User"
SET "normalizedEmail" = LOWER(BTRIM("email"));

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "User"
    GROUP BY "normalizedEmail"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce canonical email uniqueness: duplicate normalized emails exist';
  END IF;
END $$;

ALTER TABLE "User"
ALTER COLUMN "normalizedEmail" SET NOT NULL;

CREATE UNIQUE INDEX "User_normalizedEmail_key"
ON "User"("normalizedEmail");
