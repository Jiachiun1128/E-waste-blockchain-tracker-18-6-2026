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

ALTER TABLE transactions
ADD CONSTRAINT fk_transactions_actor_user
FOREIGN KEY (actor_user_id) REFERENCES users(user_id);