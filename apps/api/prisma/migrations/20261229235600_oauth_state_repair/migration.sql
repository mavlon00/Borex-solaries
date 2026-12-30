CREATE TABLE IF NOT EXISTS public."OAuthState" (
  "id" TEXT NOT NULL,
  "stateHash" TEXT NOT NULL,
  "codeVerifier" TEXT NOT NULL,
  "redirectUri" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OAuthState_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "OAuthState_stateHash_key"
  ON public."OAuthState" ("stateHash");

CREATE INDEX IF NOT EXISTS "OAuthState_expiresAt_idx"
  ON public."OAuthState" ("expiresAt");

DO $$
DECLARE
  actual_column_count INTEGER;
  actual_constraint_count INTEGER;
  actual_index_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO actual_column_count
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'OAuthState';

  IF actual_column_count <> 7 THEN
    RAISE EXCEPTION
      'public."OAuthState" has % columns; expected 7',
      actual_column_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      VALUES
        ('id', 'text', 'NO', NULL::INTEGER, NULL::TEXT),
        ('stateHash', 'text', 'NO', NULL::INTEGER, NULL::TEXT),
        ('codeVerifier', 'text', 'NO', NULL::INTEGER, NULL::TEXT),
        ('redirectUri', 'text', 'NO', NULL::INTEGER, NULL::TEXT),
        ('expiresAt', 'timestamp without time zone', 'NO', 3, NULL::TEXT),
        ('consumedAt', 'timestamp without time zone', 'YES', 3, NULL::TEXT),
        ('createdAt', 'timestamp without time zone', 'NO', 3, 'CURRENT_TIMESTAMP')
    ) AS expected(
      column_name,
      data_type,
      is_nullable,
      datetime_precision,
      column_default
    )
    LEFT JOIN information_schema.columns actual
      ON actual.table_schema = 'public'
      AND actual.table_name = 'OAuthState'
      AND actual.column_name = expected.column_name
    WHERE actual.column_name IS NULL
      OR actual.data_type <> expected.data_type
      OR actual.is_nullable <> expected.is_nullable
      OR actual.datetime_precision IS DISTINCT FROM expected.datetime_precision
      OR actual.column_default IS DISTINCT FROM expected.column_default
  ) THEN
    RAISE EXCEPTION
      'public."OAuthState" columns do not match the Prisma schema';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public."OAuthState"'::regclass
      AND contype = 'p'
      AND conname = 'OAuthState_pkey'
      AND pg_get_constraintdef(oid) = 'PRIMARY KEY (id)'
  ) THEN
    RAISE EXCEPTION
      'public."OAuthState" primary key does not match the Prisma schema';
  END IF;

  SELECT COUNT(*)
  INTO actual_constraint_count
  FROM pg_constraint
  WHERE conrelid = 'public."OAuthState"'::regclass;

  IF actual_constraint_count <> 1 THEN
    RAISE EXCEPTION
      'public."OAuthState" has % constraints; expected only its primary key',
      actual_constraint_count;
  END IF;

  SELECT COUNT(*)
  INTO actual_index_count
  FROM pg_index
  WHERE indrelid = 'public."OAuthState"'::regclass;

  IF actual_index_count <> 3 THEN
    RAISE EXCEPTION
      'public."OAuthState" has % indexes; expected 3',
      actual_index_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_index index_metadata
    JOIN pg_class table_metadata
      ON table_metadata.oid = index_metadata.indrelid
    JOIN pg_namespace table_namespace
      ON table_namespace.oid = table_metadata.relnamespace
    JOIN pg_class index_table
      ON index_table.oid = index_metadata.indexrelid
    JOIN pg_am access_method
      ON access_method.oid = index_table.relam
    JOIN pg_attribute indexed_column
      ON indexed_column.attrelid = table_metadata.oid
      AND indexed_column.attname = 'stateHash'
    WHERE table_namespace.nspname = 'public'
      AND table_metadata.relname = 'OAuthState'
      AND index_table.relname = 'OAuthState_stateHash_key'
      AND access_method.amname = 'btree'
      AND index_metadata.indisunique
      AND index_metadata.indisvalid
      AND index_metadata.indisready
      AND NOT index_metadata.indisprimary
      AND index_metadata.indnkeyatts = 1
      AND index_metadata.indnatts = 1
      AND index_metadata.indpred IS NULL
      AND index_metadata.indexprs IS NULL
      AND index_metadata.indkey[0] = indexed_column.attnum
  ) THEN
    RAISE EXCEPTION
      'public."OAuthState" unique stateHash index does not match the Prisma schema';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_index index_metadata
    JOIN pg_class table_metadata
      ON table_metadata.oid = index_metadata.indrelid
    JOIN pg_namespace table_namespace
      ON table_namespace.oid = table_metadata.relnamespace
    JOIN pg_class index_table
      ON index_table.oid = index_metadata.indexrelid
    JOIN pg_am access_method
      ON access_method.oid = index_table.relam
    JOIN pg_attribute indexed_column
      ON indexed_column.attrelid = table_metadata.oid
      AND indexed_column.attname = 'expiresAt'
    WHERE table_namespace.nspname = 'public'
      AND table_metadata.relname = 'OAuthState'
      AND index_table.relname = 'OAuthState_expiresAt_idx'
      AND access_method.amname = 'btree'
      AND NOT index_metadata.indisunique
      AND index_metadata.indisvalid
      AND index_metadata.indisready
      AND NOT index_metadata.indisprimary
      AND index_metadata.indnkeyatts = 1
      AND index_metadata.indnatts = 1
      AND index_metadata.indpred IS NULL
      AND index_metadata.indexprs IS NULL
      AND index_metadata.indkey[0] = indexed_column.attnum
  ) THEN
    RAISE EXCEPTION
      'public."OAuthState" expiresAt index does not match the Prisma schema';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public."OAuthState"'::regclass
      AND contype = 'f'
  ) THEN
    RAISE EXCEPTION
      'public."OAuthState" must not have foreign keys';
  END IF;
END $$;
