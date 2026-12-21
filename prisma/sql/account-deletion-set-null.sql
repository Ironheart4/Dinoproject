-- Preserve retained privacy, forum, and payment history when a user row is deleted.
-- This migration changes only user_id nullability and its FK delete action on
-- privacy_requests, forum_posts, forum_replies, paypal_orders, and subscriptions.
--
-- The guarded block verifies the expected current FK and nullability before
-- changing anything, keeps each FK name and its ON UPDATE / match / deferrable
-- properties, and aborts the transaction if the deployed schema differs.
--
-- This SQL is a draft and has not been applied. Do not run until reviewed and
-- approved. It does not change application code: account deletion currently
-- explicitly deletes some of these records, which must be addressed separately
-- for the retention behavior to take effect.

BEGIN;

DO $migration$
DECLARE
  target RECORD;
  table_oid OID;
  column_attnum SMALLINT;
  users_id_attnum SMALLINT;
  current_not_null BOOLEAN;
  fk_count INTEGER;
  fk RECORD;
  on_update_action TEXT;
  match_clause TEXT;
  deferrability_clause TEXT;
  validation_clause TEXT;
BEGIN
  SELECT attnum
    INTO users_id_attnum
    FROM pg_attribute
   WHERE attrelid = 'public.users'::regclass
     AND attname = 'id'
     AND attnum > 0
     AND NOT attisdropped;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Expected public.users.id does not exist';
  END IF;

  FOR target IN
    SELECT *
      FROM (VALUES
        ('privacy_requests', 'r'),
        ('forum_posts', 'c'),
        ('forum_replies', 'c'),
        ('paypal_orders', 'c'),
        ('subscriptions', 'c')
      ) AS expected(table_name, delete_action)
  LOOP
    table_oid := to_regclass(format('public.%I', target.table_name));
    IF table_oid IS NULL THEN
      RAISE EXCEPTION 'Expected table public.% does not exist', target.table_name;
    END IF;

    SELECT attnum, attnotnull
      INTO column_attnum, current_not_null
      FROM pg_attribute
     WHERE attrelid = table_oid
       AND attname = 'user_id'
       AND attnum > 0
       AND NOT attisdropped;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Expected column public.%.user_id does not exist', target.table_name;
    END IF;
    IF NOT current_not_null THEN
      RAISE EXCEPTION 'Expected public.%.user_id to be NOT NULL before migration', target.table_name;
    END IF;

    SELECT count(*)
      INTO fk_count
      FROM pg_constraint
     WHERE contype = 'f'
       AND conrelid = table_oid
       AND confrelid = 'public.users'::regclass
       AND conkey = ARRAY[column_attnum]::SMALLINT[]
       AND confkey = ARRAY[users_id_attnum]::SMALLINT[];

    IF fk_count <> 1 THEN
      RAISE EXCEPTION
        'Expected exactly one public.%.user_id foreign key to public.users(id), found %',
        target.table_name,
        fk_count;
    END IF;

    SELECT conname, confdeltype, confupdtype, confmatchtype,
           condeferrable, condeferred, convalidated
      INTO fk
      FROM pg_constraint
     WHERE contype = 'f'
       AND conrelid = table_oid
       AND confrelid = 'public.users'::regclass
       AND conkey = ARRAY[column_attnum]::SMALLINT[]
       AND confkey = ARRAY[users_id_attnum]::SMALLINT[];

    IF fk.confdeltype <> target.delete_action::"char" THEN
      RAISE EXCEPTION
        'Unexpected ON DELETE action for public.%.user_id (expected %, found %)',
        target.table_name,
        target.delete_action,
        fk.confdeltype;
    END IF;

    on_update_action := CASE fk.confupdtype
      WHEN 'a' THEN 'NO ACTION'
      WHEN 'r' THEN 'RESTRICT'
      WHEN 'c' THEN 'CASCADE'
      WHEN 'n' THEN 'SET NULL'
      WHEN 'd' THEN 'SET DEFAULT'
      ELSE NULL
    END;
    IF on_update_action IS NULL THEN
      RAISE EXCEPTION 'Unsupported ON UPDATE action on public.%.user_id', target.table_name;
    END IF;

    match_clause := CASE fk.confmatchtype
      WHEN 's' THEN ' MATCH SIMPLE'
      WHEN 'f' THEN ' MATCH FULL'
      ELSE NULL
    END;
    IF match_clause IS NULL THEN
      RAISE EXCEPTION 'Unsupported match type on public.%.user_id', target.table_name;
    END IF;

    deferrability_clause := CASE
      WHEN NOT fk.condeferrable THEN ' NOT DEFERRABLE'
      WHEN fk.condeferred THEN ' DEFERRABLE INITIALLY DEFERRED'
      ELSE ' DEFERRABLE INITIALLY IMMEDIATE'
    END;
    validation_clause := CASE WHEN fk.convalidated THEN '' ELSE ' NOT VALID' END;

    EXECUTE format(
      'ALTER TABLE public.%I ALTER COLUMN user_id DROP NOT NULL',
      target.table_name
    );
    EXECUTE format(
      'ALTER TABLE public.%I DROP CONSTRAINT %I',
      target.table_name,
      fk.conname
    );
    EXECUTE format(
      'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (user_id) REFERENCES public.users(id)%s ON UPDATE %s ON DELETE SET NULL%s%s',
      target.table_name,
      fk.conname,
      match_clause,
      on_update_action,
      deferrability_clause,
      validation_clause
    );
  END LOOP;
END
$migration$;

COMMIT;
