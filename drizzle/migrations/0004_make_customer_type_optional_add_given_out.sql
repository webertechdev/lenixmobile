ALTER TABLE repairs
  ALTER COLUMN customer_type DROP DEFAULT,
  ALTER COLUMN customer_type DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS given_out boolean NOT NULL DEFAULT false;

UPDATE repairs SET customer_type = NULL WHERE created_at < now() AND customer_type IS NOT NULL;

COMMENT ON COLUMN repairs.customer_type IS 'Optional repair intake channel: walk_in or parcel; NULL means not marked';
COMMENT ON COLUMN repairs.given_out IS 'Whether the repaired device has been given out to the customer';
