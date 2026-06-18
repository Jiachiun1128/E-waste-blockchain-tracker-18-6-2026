"use strict";

const crypto = require("crypto");

const BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";
const PRODUCER_TOKEN = process.env.PRODUCER_TOKEN || "malaysia-producer-consortium-access-token";
const AUDITOR_TOKEN = process.env.AUDITOR_TOKEN || "malaysia-environmental-audit-access-token";

/**
 * Sends JSON requests to the blockchain API.
 *
 * @param {string} path API path.
 * @param {object} options Request options.
 * @returns {Promise<object>} Parsed response body.
 */
async function requestJson(path, options = {}) {
  const response = await fetch(`${BLOCKCHAIN_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const body = await response.json().catch(() => ({}));

  return {
    ok: response.ok,
    status: response.status,
    body
  };
}

/**
 * Creates a deterministic SHA-256 evidence hash.
 *
 * @param {string} value Evidence source value.
 * @returns {string} SHA-256 hash.
 */
function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/**
 * Creates a valid Malaysia-focused device payload for tamper-resistance testing.
 *
 * @returns {object} Device payload.
 */
function createDevicePayload() {
  const suffix = crypto.randomBytes(5).toString("hex").toUpperCase();
  const deviceId = `DEV_${suffix}`;

  return {
    deviceId,
    category: "Small IT and Telecommunication Equipment",
    manufacturer: "Samsung",
    model: "Galaxy Tab S8",
    serialNumber: `SN-${suffix}11`,
    weightKg: 0.58,
    productionDate: "2025-01-15",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${suffix}11`,
    hazardousMaterials: ["Lead", "Lithium Battery"],
    complianceRegion: "Malaysia-E-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.98
    },
    evidenceHash: sha256(`${deviceId}:created:tamper-resistance`),
    notes: "Security test registered the device in Malaysia for tamper-resistance validation."
  };
}

/**
 * Generates a compact integrity digest from an audit history response.
 *
 * @param {Array<object>} history Device history records.
 * @returns {string} History digest.
 */
function digestHistory(history) {
  return sha256(JSON.stringify(history));
}

/**
 * Executes H1 blockchain tamper-resistance validation.
 *
 * @returns {Promise<object>} Test result object.
 */
async function run() {
  console.log("Running blockchain tamper-resistance test for H1.");

  const health = await requestJson("/health");

  if (!health.ok) {
    throw new Error(`Blockchain API health check failed with status ${health.status}`);
  }

  const payload = createDevicePayload();

  const created = await requestJson("/devices", {
    method: "POST",
    headers: {
      "X-API-Token": PRODUCER_TOKEN,
      "X-Organization-MSP": "Org1MSP"
    },
    body: JSON.stringify(payload)
  });

  if (!created.ok) {
    throw new Error(`Device creation failed: ${JSON.stringify(created.body)}`);
  }

  const beforeHistory = await requestJson(`/devices/${payload.deviceId}/history`, {
    headers: {
      "X-API-Token": AUDITOR_TOKEN,
      "X-Organization-MSP": "Org4MSP"
    }
  });

  if (!beforeHistory.ok) {
    throw new Error(`Initial history lookup failed: ${JSON.stringify(beforeHistory.body)}`);
  }

  const beforeDigest = digestHistory(beforeHistory.body.data || []);

  const tamperAttempt = await requestJson(`/devices/${payload.deviceId}`, {
    method: "PATCH",
    headers: {
      "X-API-Token": PRODUCER_TOKEN,
      "X-Organization-MSP": "Org1MSP"
    },
    body: JSON.stringify({
      currentOwner: "Org3MSP",
      status: "RECYCLED",
      notes: "A malicious actor attempted to rewrite ledger state."
    })
  });

  const afterHistory = await requestJson(`/devices/${payload.deviceId}/history`, {
    headers: {
      "X-API-Token": AUDITOR_TOKEN,
      "X-Organization-MSP": "Org4MSP"
    }
  });

  if (!afterHistory.ok) {
    throw new Error(`Final history lookup failed: ${JSON.stringify(afterHistory.body)}`);
  }

  const afterDigest = digestHistory(afterHistory.body.data || []);
  const tamperRejected = tamperAttempt.status === 404 || tamperAttempt.status === 405 || tamperAttempt.status === 403;
  const historyUnchanged = beforeDigest === afterDigest;

  const result = {
    hypothesis: "H1",
    system: "Hyperledger Fabric blockchain API",
    deviceId: payload.deviceId,
    tamperAttemptStatus: tamperAttempt.status,
    tamperRejected,
    historyDigestBefore: beforeDigest,
    historyDigestAfter: afterDigest,
    historyUnchanged,
    passed: tamperRejected && historyUnchanged,
    testedAt: new Date().toISOString()
  };

  console.log(JSON.stringify(result, null, 2));

  if (!result.passed) {
    process.exitCode = 1;
  }

  return result;
}

if (require.main === module) {
  run().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = {
  run,
  createDevicePayload,
  digestHistory
};