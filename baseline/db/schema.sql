BEGIN;

CREATE TABLE IF NOT EXISTS users (
  user_id VARCHAR(32) PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  organization_msp VARCHAR(20) NOT NULL CHECK (organization_msp IN ('Org1MSP', 'Org2MSP', 'Org3MSP', 'Org4MSP')),
  organization_name VARCHAR(160) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('PRODUCER', 'COLLECTOR', 'RECYCLER', 'AUDITOR')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS devices (
  device_id VARCHAR(32) PRIMARY KEY,
  category VARCHAR(80) NOT NULL CHECK (category IN (
    'Temperature Exchange Equipment',
    'Screens and Monitors',
    'Lamps',
    'Large Equipment',
    'Small Equipment',
    'Small IT and Telecommunication Equipment'
  )),
  manufacturer VARCHAR(80) NOT NULL CHECK (manufacturer IN (
    'Apple',
    'Samsung',
    'Sony',
    'Panasonic',
    'Dell',
    'HP',
    'Lenovo',
    'Huawei',
    'LG',
    'Microsoft',
    'Philips',
    'Canon',
    'Epson',
    'Acer',
    'ASUS'
  )),
  model VARCHAR(120) NOT NULL,
  serial_number VARCHAR(32) NOT NULL UNIQUE,
  weight_kg NUMERIC(10, 2) NOT NULL CHECK (weight_kg > 0),
  production_date DATE NOT NULL,
  current_owner VARCHAR(20) NOT NULL CHECK (current_owner IN ('Org1MSP', 'Org2MSP', 'Org3MSP', 'Org4MSP')),
  status VARCHAR(30) NOT NULL CHECK (status IN ('MANUFACTURED', 'IN_COLLECTION', 'IN_RECYCLING', 'RECYCLED')),
  qr_code VARCHAR(48) NOT NULL UNIQUE,
  nfc_tag_id VARCHAR(48) NOT NULL UNIQUE,
  hazardous_materials TEXT[] NOT NULL,
  compliance_region VARCHAR(40) NOT NULL CHECK (compliance_region IN (
    'Malaysia-DOE',
    'Malaysia-Scheduled-Waste',
    'Malaysia-E-Waste',
    'Malaysia-ESG',
    'ASEAN-E-Waste'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  transaction_id VARCHAR(40) PRIMARY KEY,
  device_id VARCHAR(32) NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  action VARCHAR(20) NOT NULL CHECK (action IN ('CREATED', 'TRANSFERRED', 'RECYCLED')),
  from_owner VARCHAR(20) NOT NULL CHECK (from_owner IN ('SYSTEM', 'Org1MSP', 'Org2MSP', 'Org3MSP', 'Org4MSP')),
  to_owner VARCHAR(20) NOT NULL CHECK (to_owner IN ('Org1MSP', 'Org2MSP', 'Org3MSP', 'Org4MSP')),
  status_before VARCHAR(30) NOT NULL CHECK (status_before IN ('NONE', 'MANUFACTURED', 'IN_COLLECTION', 'IN_RECYCLING', 'RECYCLED')),
  status_after VARCHAR(30) NOT NULL CHECK (status_after IN ('MANUFACTURED', 'IN_COLLECTION', 'IN_RECYCLING', 'RECYCLED')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_user_id VARCHAR(32) NOT NULL REFERENCES users(user_id),
  country VARCHAR(80) NOT NULL CHECK (country = 'Malaysia'),
  state VARCHAR(80) NOT NULL,
  city VARCHAR(80) NOT NULL,
  facility VARCHAR(160) NOT NULL,
  evidence_hash CHAR(64) NOT NULL,
  notes VARCHAR(500) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_current_owner ON devices(current_owner);
CREATE INDEX IF NOT EXISTS idx_devices_manufacturer ON devices(manufacturer);
CREATE INDEX IF NOT EXISTS idx_transactions_device_id ON transactions(device_id);
CREATE INDEX IF NOT EXISTS idx_transactions_occurred_at ON transactions(occurred_at);
CREATE INDEX IF NOT EXISTS idx_transactions_action ON transactions(action);

COMMIT;