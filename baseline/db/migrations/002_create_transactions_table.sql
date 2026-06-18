CREATE TABLE IF NOT EXISTS transactions (
  transaction_id VARCHAR(40) PRIMARY KEY,
  device_id VARCHAR(32) NOT NULL REFERENCES devices(device_id) ON DELETE CASCADE,
  action VARCHAR(20) NOT NULL CHECK (action IN ('CREATED', 'TRANSFERRED', 'RECYCLED')),
  from_owner VARCHAR(20) NOT NULL CHECK (from_owner IN ('SYSTEM', 'Org1MSP', 'Org2MSP', 'Org3MSP', 'Org4MSP')),
  to_owner VARCHAR(20) NOT NULL CHECK (to_owner IN ('Org1MSP', 'Org2MSP', 'Org3MSP', 'Org4MSP')),
  status_before VARCHAR(30) NOT NULL CHECK (status_before IN ('NONE', 'MANUFACTURED', 'IN_COLLECTION', 'IN_RECYCLING', 'RECYCLED')),
  status_after VARCHAR(30) NOT NULL CHECK (status_after IN ('MANUFACTURED', 'IN_COLLECTION', 'IN_RECYCLING', 'RECYCLED')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_user_id VARCHAR(32) NOT NULL,
  country VARCHAR(80) NOT NULL CHECK (country = 'Malaysia'),
  state VARCHAR(80) NOT NULL,
  city VARCHAR(80) NOT NULL,
  facility VARCHAR(160) NOT NULL,
  evidence_hash CHAR(64) NOT NULL,
  notes VARCHAR(500) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_device_id ON transactions(device_id);
CREATE INDEX IF NOT EXISTS idx_transactions_occurred_at ON transactions(occurred_at);
CREATE INDEX IF NOT EXISTS idx_transactions_action ON transactions(action);