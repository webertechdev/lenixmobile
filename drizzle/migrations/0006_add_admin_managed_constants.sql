CREATE TABLE IF NOT EXISTS app_constants (
  id serial PRIMARY KEY,
  category varchar(80) NOT NULL,
  value varchar(255) NOT NULL,
  metadata jsonb,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS app_constants_category_idx ON app_constants(category);

INSERT INTO app_constants (category, value, metadata)
VALUES
  ('city', 'NAIROBI', '{"region":"NAIROBI S.C"}'),
  ('city', 'KISUMU', '{"region":"KISUMU S.C"}'),
  ('city', 'NAKURU', '{"region":"NAKURU S.C"}'),
  ('city', 'KAKAMEGA', '{"region":"KAKAMEGA S.C"}'),
  ('city', 'KISII', '{"region":"KISII S.C"}'),
  ('city', 'MOMBASA', '{"region":"MOMBASA S.C"}'),
  ('city', 'GARISA', '{"region":"GARISA S.C"}'),
  ('city', 'MERU', '{"region":"MERU S.C"}'),
  ('city', 'ELDORET', '{"region":"ELDORET S.C"}'),
  ('fault_type', 'Screen', NULL), ('fault_type', 'Motherboard', NULL),
  ('fault_type', 'Battery', NULL), ('fault_type', 'Charging', NULL),
  ('fault_type', 'Camera', NULL), ('fault_type', 'Speaker', NULL),
  ('fault_type', 'Mouth Piece', NULL), ('fault_type', 'Ear Piece', NULL),
  ('fault_type', 'Network', NULL), ('fault_type', 'Software', NULL),
  ('fault_type', 'Liquid Damage', NULL), ('fault_type', 'Power', NULL),
  ('fault_type', 'SIM Reader', NULL), ('fault_type', 'Overheating', NULL),
  ('fault_type', 'Other', NULL),
  ('aftersales_handler', 'KELVIN OLOO', NULL), ('aftersales_handler', 'MAURINE ODHIOMBO', NULL),
  ('aftersales_handler', 'ELVIS NANDWA', NULL), ('aftersales_handler', 'PATRICK ROTICH', NULL),
  ('aftersales_handler', 'ABISTANY SHEILA', NULL), ('aftersales_handler', 'CYNTHIA KIZITO', NULL),
  ('aftersales_handler', 'MAXWELL NYABUTO', NULL), ('aftersales_handler', 'KIOKO MUSYOKA', NULL)
ON CONFLICT DO NOTHING;
