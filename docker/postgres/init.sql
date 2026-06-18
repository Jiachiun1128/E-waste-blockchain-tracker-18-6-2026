-- PostgreSQL initialization prepares the centralized baseline database used for H1 and H3 comparison.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Application schema separates project tables from PostgreSQL system objects.
CREATE SCHEMA IF NOT EXISTS ewaste;

SET search_path TO ewaste, public;

-- Users represent Malaysia-based B2B stakeholders and simulated auditors.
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

-- Devices store the centralized world state used as the baseline against the blockchain ledger.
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

-- Transactions record centralized custody events and intentionally remain mutable by privileged database access.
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

-- Tamper events support H1 experiments by documenting authorized and simulated unauthorized changes.
CREATE TABLE IF NOT EXISTS tamper_events (
  tamper_event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id VARCHAR(32) NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  attempted_by VARCHAR(120) NOT NULL,
  attempted_action VARCHAR(120) NOT NULL,
  detected BOOLEAN NOT NULL DEFAULT FALSE,
  detection_notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes support audit lookup, dashboard filters, and performance comparison queries.
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_current_owner ON devices(current_owner);
CREATE INDEX IF NOT EXISTS idx_devices_manufacturer ON devices(manufacturer);
CREATE INDEX IF NOT EXISTS idx_transactions_device_id ON transactions(device_id);
CREATE INDEX IF NOT EXISTS idx_transactions_occurred_at ON transactions(occurred_at);
CREATE INDEX IF NOT EXISTS idx_transactions_action ON transactions(action);
CREATE INDEX IF NOT EXISTS idx_tamper_events_device_id ON tamper_events(device_id);

-- Seed users provide realistic Malaysia stakeholder identities with common email providers.
INSERT INTO users
(user_id, full_name, email, organization_msp, organization_name, role, is_active, created_at)
VALUES
('USR_MYBASE001', 'Aiman Hakim', 'aiman.hakim.2026@gmail.com', 'Org1MSP', 'Malaysia Producer Consortium', 'PRODUCER', TRUE, '2025-01-01T08:00:00Z'),
('USR_MYBASE002', 'Nur Aisyah', 'nur.aisyah.2026@yahoo.com', 'Org2MSP', 'Klang Valley Collection Centre', 'COLLECTOR', TRUE, '2025-01-01T08:00:00Z'),
('USR_MYBASE003', 'Lim Wei Ming', 'lim.weiming.2026@outlook.com', 'Org3MSP', 'Penang Certified Recycling Facility', 'RECYCLER', TRUE, '2025-01-01T08:00:00Z'),
('USR_MYBASE004', 'Priya Nair', 'priya.nair.2026@hotmail.com', 'Org4MSP', 'Malaysia Environmental Audit Authority', 'AUDITOR', TRUE, '2025-01-01T08:00:00Z')
ON CONFLICT (user_id) DO UPDATE SET
full_name = EXCLUDED.full_name,
email = EXCLUDED.email,
organization_msp = EXCLUDED.organization_msp,
organization_name = EXCLUDED.organization_name,
role = EXCLUDED.role,
is_active = EXCLUDED.is_active;

-- Seed devices support immediate dashboard review and user study preparation.
INSERT INTO devices
(device_id, category, manufacturer, model, serial_number, weight_kg, production_date,
 current_owner, status, qr_code, nfc_tag_id, hazardous_materials, compliance_region,
 created_at, updated_at, metadata)
VALUES
(
  'DEV_MYBASE01',
  'Small IT and Telecommunication Equipment',
  'Samsung',
  'Galaxy Tab S8',
  'SN-MYBASE001',
  0.58,
  '2025-01-15',
  'Org1MSP',
  'MANUFACTURED',
  'QR-DEV_MYBASE01',
  'NFC-MYBASE001A',
  ARRAY['Lead', 'Lithium Battery'],
  'Malaysia-E-Waste',
  '2025-01-16T09:00:00Z',
  '2025-01-16T09:00:00Z',
  '{"source":"malaysia-synthetic-generator","batchId":"MY-BATCH-20260428","dataQualityScore":0.98}'::jsonb
),
(
  'DEV_MYBASE02',
  'Screens and Monitors',
  'Dell',
  'UltraSharp Monitor',
  'SN-MYBASE002',
  6.80,
  '2024-11-02',
  'Org2MSP',
  'IN_COLLECTION',
  'QR-DEV_MYBASE02',
  'NFC-MYBASE002B',
  ARRAY['Lead', 'Brominated Flame Retardants'],
  'Malaysia-Scheduled-Waste',
  '2024-11-04T08:20:00Z',
  '2024-11-12T13:40:00Z',
  '{"source":"malaysia-synthetic-generator","batchId":"MY-BATCH-20260428","dataQualityScore":0.95}'::jsonb
),
(
  'DEV_MYBASE03',
  'Large Equipment',
  'LG',
  'Dual Inverter Refrigerator',
  'SN-MYBASE003',
  54.20,
  '2024-05-08',
  'Org3MSP',
  'RECYCLED',
  'QR-DEV_MYBASE03',
  'NFC-MYBASE003C',
  ARRAY['Chromium', 'Copper'],
  'Malaysia-DOE',
  '2024-05-10T10:10:00Z',
  '2024-06-01T15:45:00Z',
  '{"source":"malaysia-synthetic-generator","batchId":"MY-BATCH-20260428","dataQualityScore":0.96}'::jsonb
)
ON CONFLICT (device_id) DO UPDATE SET
current_owner = EXCLUDED.current_owner,
status = EXCLUDED.status,
updated_at = EXCLUDED.updated_at,
metadata = EXCLUDED.metadata;

-- Seed transactions provide a baseline provenance trail for audit timing and accuracy comparison.
INSERT INTO transactions
(transaction_id, device_id, action, from_owner, to_owner, status_before, status_after,
 occurred_at, actor_user_id, country, state, city, facility, evidence_hash, notes)
VALUES
(
  'TX_MYBASE0001',
  'DEV_MYBASE01',
  'CREATED',
  'SYSTEM',
  'Org1MSP',
  'NONE',
  'MANUFACTURED',
  '2025-01-16T09:00:00Z',
  'USR_MYBASE001',
  'Malaysia',
  'Kuala Lumpur',
  'Kuala Lumpur',
  'Kuala Lumpur Producer Registration Hub',
  '260f735595d2afd52177a7eb06484f49d254f2b73160d8d251f16ce6375268fd',
  'Device was registered in Malaysia by Org1MSP.'
),
(
  'TX_MYBASE0002',
  'DEV_MYBASE02',
  'CREATED',
  'SYSTEM',
  'Org1MSP',
  'NONE',
  'MANUFACTURED',
  '2024-11-04T08:20:00Z',
  'USR_MYBASE001',
  'Malaysia',
  'Kuala Lumpur',
  'Kuala Lumpur',
  'Kuala Lumpur Producer Registration Hub',
  'b4ba2c2e09371f0fa0c19d8ac62b8616baf0a3d477afdc78fa894d8a4a5e8470',
  'Device was registered in Malaysia by Org1MSP.'
),
(
  'TX_MYBASE0003',
  'DEV_MYBASE02',
  'TRANSFERRED',
  'Org1MSP',
  'Org2MSP',
  'MANUFACTURED',
  'IN_COLLECTION',
  '2024-11-12T13:40:00Z',
  'USR_MYBASE002',
  'Malaysia',
  'Selangor',
  'Shah Alam',
  'Shah Alam E-Waste Collection Centre',
  'd6023cb02038ad3af9100de90858e0f95a202539bb6779f653930155d6769798',
  'Device custody was transferred in Malaysia from Org1MSP to Org2MSP.'
),
(
  'TX_MYBASE0004',
  'DEV_MYBASE03',
  'RECYCLED',
  'Org3MSP',
  'Org3MSP',
  'IN_RECYCLING',
  'RECYCLED',
  '2024-06-01T15:45:00Z',
  'USR_MYBASE003',
  'Malaysia',
  'Penang',
  'Bayan Lepas',
  'Bayan Lepas Certified Recycling Plant',
  'aa1c5833a12dd3b1bb88f3f5ba0e8960ca7a49aa6a0468e94d2d098177102239',
  'Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP.'
)
ON CONFLICT (transaction_id) DO NOTHING;