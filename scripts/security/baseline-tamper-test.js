"use strict";

const crypto = require("crypto");

const BASELINE_API_URL = process.env.BASELINE_API_URL || "http://localhost:3002";
const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgres://ewaste_user:EwasteMalaysia2026Secure@localhost:5432/ewaste_baseline";

/**
 * Sends JSON requests to the centralized baseline API.
 *
 * @param {string} path API path.
 * @param {object} options Request options.
 * @returns {Promise<object>} HTTP result.
 */
async function requestJson(path, options = {}) {
  const response = await fetch(`${BASELINE_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Organization-MSP": "Org1MSP",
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
 * Creates a SHA-256 evidence hash.
 *
 * @param {string} value Evidence input.
 * @returns {string} SHA-256 hash.
 */
function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/**
 * Creates a valid centralized baseline test payload.
 *
 * @returns {object} Device payload.
 */
function createPayload() {
  const suffix = crypto.randomBytes(5).toString("hex").toUpperCase();
  const deviceId = `DEV_${suffix}`;

  return {
    deviceId,
    category: "Large Equipment",
    manufacturer: "LG",
    model: "Dual Inverter Refrigerator",
    serialNumber: `SN-${suffix}13`,
    weightKg: 54.2,
    productionDate: "2024-05-08",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${suffix}13`,
    hazardousMaterials: ["Chromium", "Copper"],
    complianceRegion: "Malaysia-DOE",
    actorUserId: "USR_MYBASE001",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.96
    },
    evidenceHash: sha256(`${deviceId}:baseline-tamper:create`),
    notes: "Baseline tamper test registered a Malaysia-focused device."
  };
}

/**
 * Updates centralized state directly through PostgreSQL to simulate privileged tampering.
 *
 * @param {string} deviceId Device identifier.
 * @returns {Promise<void>} Resolves after the tamper update is committed.
 */
async function tamperWithDatabase(deviceId) {
  let pg;

  try {
    pg = require("pg");
  } catch (_error) {
    throw new Error("The pg package is required for direct baseline tamper testing.");
  }

  const client = new pg.Client({
    connectionString: DATABASE_URL
  });

  await client.connect();

  try {
    await client.query("SET search_path TO ewaste, public");
    await client.query(
      "UPDATE devices SET current_owner = $1, status = $2, updated_at = NOW() WHERE device_id = $3",
      ["Org3MSP", "RECYCLED", deviceId]
    );
    await client.query(
      `INSERT INTO tamper_events
       (device_id, attempted_by, attempted_action, detected, detection_notes)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        deviceId,
        "Simulated privileged SQL actor",
        "Direct UPDATE changed owner and lifecycle status without an approved transaction.",
        false,
        "Centralized state was altered outside the normal API workflow."
      ]
    );
  } finally {
    await client.end();
  }
}

/**
 * Executes H1 centralized baseline tamper comparison.
 *
 * @returns {Promise<object>} Test result object.
 */
async function run() {
  console.log("Running centralized baseline tamper test for H1.");

  const payload = createPayload();

  const created = await requestJson("/devices", {
    method: "POST",
    body: JSON.stringify(payload)
  });

  if (!created.ok) {
    throw new Error(`Baseline device creation failed: ${JSON.stringify(created.body)}`);
  }

  const beforeAudit = await requestJson(`/audit/${payload.deviceId}`);

  if (!beforeAudit.ok) {
    throw new Error(`Baseline audit before tamper failed: ${JSON.stringify(beforeAudit.body)}`);
  }

  await tamperWithDatabase(payload.deviceId);

  const afterAudit = await requestJson(`/audit/${payload.deviceId}`);

  if (!afterAudit.ok) {
    throw new Error(`Baseline audit after tamper failed: ${JSON.stringify(afterAudit.body)}`);
  }

  const afterDevice = afterAudit.body.data.device;
  const changedWithoutApprovedHistory =
    afterDevice.currentOwner === "Org3MSP" &&
    afterDevice.status === "RECYCLED" &&
    afterAudit.body.data.verification.trusted === false;

  const result = {
    hypothesis: "H1",
    system: "Centralized PostgreSQL baseline",
    deviceId: payload.deviceId,
    tamperAction: "Direct SQL UPDATE",
    ownerBefore: beforeAudit.body.data.device.currentOwner,
    ownerAfter: afterDevice.currentOwner,
    statusBefore: beforeAudit.body.data.device.status,
    statusAfter: afterDevice.status,
    trustedAfterTamper: afterAudit.body.data.verification.trusted,
    changedWithoutApprovedHistory,
    passed: changedWithoutApprovedHistory,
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