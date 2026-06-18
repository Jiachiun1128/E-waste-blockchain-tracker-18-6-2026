BEGIN;

INSERT INTO users
(user_id, full_name, email, organization_msp, organization_name, role, is_active, created_at)
VALUES
('USR_MYBASE001', 'Aiman Hakim', 'aiman.hakim.2026@gmail.com', 'Org1MSP', 'Malaysia Producer Consortium', 'PRODUCER', TRUE, '2025-01-01T08:00:00Z'),
('USR_MYBASE002', 'Nur Aisyah', 'nur.aisyah.2026@yahoo.com', 'Org2MSP', 'Klang Valley Collection Centre', 'COLLECTOR', TRUE, '2025-01-01T08:00:00Z'),
('USR_MYBASE003', 'Lim Wei Ming', 'lim.weiming.2026@outlook.com', 'Org3MSP', 'Penang Certified Recycling Facility', 'RECYCLER', TRUE, '2025-01-01T08:00:00Z'),
('USR_MYBASE004', 'Priya Nair', 'priya.nair.2026@hotmail.com', 'Org4MSP', 'Malaysia Environmental Audit Authority', 'AUDITOR', TRUE, '2025-01-01T08:00:00Z')
ON CONFLICT (user_id) DO NOTHING;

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
ON CONFLICT (device_id) DO NOTHING;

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

COMMIT;