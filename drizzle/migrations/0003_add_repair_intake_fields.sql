DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'customer_type') THEN
    CREATE TYPE customer_type AS ENUM ('walk_in', 'parcel');
  END IF;
END $$;

ALTER TABLE repairs
  ADD COLUMN IF NOT EXISTS customer_type customer_type NOT NULL DEFAULT 'walk_in',
  ADD COLUMN IF NOT EXISTS aftersales_handler varchar(255);

COMMENT ON COLUMN repairs.customer_type IS 'Repair intake channel: walk_in or parcel';
COMMENT ON COLUMN repairs.aftersales_handler IS 'Onfon aftersale handler responsible for the repair intake';
