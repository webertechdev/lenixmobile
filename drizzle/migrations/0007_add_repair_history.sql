ALTER TABLE repairs
  DROP CONSTRAINT IF EXISTS repairs_imei_unique;

DROP INDEX IF EXISTS repairs_imei_unique;

ALTER TABLE repairs
  ADD COLUMN IF NOT EXISTS previous_repair_id integer,
  ADD COLUMN IF NOT EXISTS repair_sequence integer NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS repairs_imei_idx ON repairs(imei);
CREATE INDEX IF NOT EXISTS repairs_previous_repair_idx ON repairs(previous_repair_id);
