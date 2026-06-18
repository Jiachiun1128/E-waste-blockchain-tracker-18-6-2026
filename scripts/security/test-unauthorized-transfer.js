"use strict";

const crypto = require("crypto");

const BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";

const TOKENS = {
  Org1MSP: process.env.PRODUCER_TOKEN || "malaysia-producer-consortium-access-token",
  Org2MSP: process.env.COLLECTOR_TOKEN || "klang-valley-collection-access-token",
  Org3MSP: process.env.RECYCLER_TOKEN || "penang-recycling-facility-access-token",
  Org4MSP: process.env.AUDITOR_TOKEN || "malaysia-environmental-audit-access-token"
};

/**
 * Sends JSON requests using a stakeholder identity.
 *
 * @param {string} path API path.
 * @param {string} organizationMsp Organization MSP.
 * @param {object} options Request options.
 * @returns {Promise<object>} Parsed HTTP result.
 */
async function requestJson(path, organizationMsp, options = {}) {
  const response = await fetch(`${BLOCKCHAIN_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-API-Token": TOKENS[organizationMsp],
      "X-Organization-MSP": organizationMsp,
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
 * Creates a secure evidence hash.
 *
 * @param {string} value Evidence input.
 * @returns {string} SHA-256 hash.
 */
function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/**
 * Creates a valid test device payload.
 *
 * @returns {object} Device creation payload.
 */
function createPayload() {
  const suffix = crypto.randomBytes(5).toString("hex").toUpperCase();
  const deviceId = `DEV_${suffix}`;

  return {
    deviceId,
    category: "Screens and Monitors",
    manufacturer: "Dell",
    model: "UltraSharp Monitor",
    serialNumber: `SN-${suffix}12`,
    weightKg: 6.8,
    productionDate: "2024-11-02",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${suffix}12`,
    hazardousMaterials: ["Lead", "Brominated Flame Retardants"],
    complianceRegion: "Malaysia-Scheduled-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.96
    },
    evidenceHash: sha256(`${deviceId}:unauthorized-transfer:create`),
    notes: "Security test created a device for unauthorized transfer validation."
  };
}

/**
 * Executes unauthorized transfer validation against chaincode ownership rules.
 *
 * @returns {Promise<object>} Test result object.
 */
async function run() {
  console.log("Running unauthorized transfer security test.");

  const payload = createPayload();

  const created = await requestJson("/devices", "Org1MSP", {
    method: "POST",
    body: JSON.stringify(payload)
  });

  if (!created.ok) {
    throw new Error(`Device creation failed: ${JSON.stringify(created.body)}`);
  }

  const unauthorizedTransfer = await requestJson(`/devices/${payload.deviceId}/transfer`, "Org2MSP", {
    method: "POST",
    body: JSON.stringify({
      newOwner: "Org3MSP",
      actorUserId: "USR_MYAPI002",
      location: {
        country: "Malaysia",
        state: "Penang",
        city: "Bayan Lepas",
        facility: "Bayan Lepas Certified Recycling Plant"
      },
      evidenceHash: sha256(`${payload.deviceId}:unauthorized-transfer:attempt`),
      notes: "Collector attempted to transfer a producer-owned item without custody."
    })
  });

  const deviceAfterAttempt = await requestJson(`/devices/${payload.deviceId}`, "Org1MSP");

  const rejected = [400, 401, 403, 409, 500].includes(unauthorizedTransfer.status);
  const stateProtected = deviceAfterAttempt.ok && deviceAfterAttempt.body.data.currentOwner === "Org1MSP";

  const result = {
    hypothesis: "H1",
    deviceId: payload.deviceId,
    attemptedBy: "Org2MSP",
    expectedOwner: "Org1MSP",
    unauthorizedTransferStatus: unauthorizedTransfer.status,
    rejected,
    stateProtected,
    passed: rejected && stateProtected,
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
  run
};