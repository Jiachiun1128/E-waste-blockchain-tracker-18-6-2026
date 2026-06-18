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

CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_current_owner ON devices(current_owner);
CREATE INDEX IF NOT EXISTS idx_devices_manufacturer ON devices(manufacturer);