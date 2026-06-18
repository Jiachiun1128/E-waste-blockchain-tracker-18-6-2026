"use strict";

const assert = require("assert");
const crypto = require("crypto");

const BASELINE_API_URL = process.env.BASELINE_API_URL || "http://localhost:3002";

/**
 * Sends an HTTP request to the centralized baseline API and parses JSON output.
 *
 * @param {string} path API path.
 * @param {object} options Fetch options.
 * @returns {Promise<object>} Parsed JSON response.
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

  if (!response.ok) {
    const error = new Error(body.error?.message || `Baseline API request failed with status ${response.status}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return body;
}

/**
 * Checks whether the baseline API is available before running integration tests.
 *
 * @returns {Promise<boolean>} Reachability result.
 */
async function isServiceAvailable() {
  try {
    const response = await fetch(`${BASELINE_API_URL}/health`);
    return response.ok;
  } catch (_error) {
    return false;
  }
}

/**
 * Creates an uppercase device suffix accepted by validation rules.
 *
 * @returns {string} Device-safe suffix.
 */
function suffix() {
  return crypto.randomBytes(5).toString("hex").toUpperCase();
}

/**
 * Builds a valid centralized baseline device payload.
 *
 * @returns {object} Device creation payload.
 */
function createDevicePayload() {
  const code = suffix();
  const deviceId = `DEV_${code}`;

  return {
    deviceId,
    category: "Screens and Monitors",
    manufacturer: "Dell",
    model: "UltraSharp Monitor",
    serialNumber: `SN-${code}02`,
    weightKg: 6.8,
    productionDate: "2024-11-02",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${code}02`,
    hazardousMaterials: ["Lead", "Brominated Flame Retardants"],
    complianceRegion: "Malaysia-Scheduled-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.95
    },
    actorUserId: "USR_MYBASE001",
    evidenceHash: crypto.createHash("sha256").update(`${deviceId}:baseline:create`).digest("hex"),
    notes: "Integration test device was registered in the centralized Malaysia baseline."
  };
}

describe("baseline API integration", function () {
  this.timeout(30000);

  before(async function () {
    const available = await isServiceAvailable();

    if (!available) {
      this.skip();
    }
  });

  /**
   * Verifies baseline API health metadata.
   */
  it("returns health status", async function () {
    const body = await requestJson("/health");

    assert.strictEqual(body.status, "ok");
    assert.strictEqual(body.countryFocus, "Malaysia");
  });

  /**
   * Validates device registration and provenance reads through the centralized baseline API.
   */
  it("registers and traces a device through the centralized baseline API", async function () {
    const payload = createDevicePayload();

    const created = await requestJson("/devices", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    assert.strictEqual(created.success, true);
    assert.strictEqual(created.data.deviceId, payload.deviceId);

    const device = await requestJson(`/devices/${payload.deviceId}`);

    assert.strictEqual(device.data.manufacturer, "Dell");

    const history = await requestJson(`/devices/${payload.deviceId}/history`);

    assert.strictEqual(history.success, true);
    assert.ok(history.count >= 1);

    const audit = await requestJson(`/audit/${payload.deviceId}`);

    assert.strictEqual(audit.success, true);
    assert.strictEqual(audit.data.baselineType, "CENTRALIZED_POSTGRESQL");
  });

  /**
   * Validates centralized baseline custody transfer from producer to collector.
   */
  it("transfers a centralized baseline device", async function () {
    const payload = createDevicePayload();

    await requestJson("/devices", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    const transfer = await requestJson(`/devices/${payload.deviceId}/transfer`, {
      method: "POST",
      body: JSON.stringify({
        newOwner: "Org2MSP",
        actorUserId: "USR_MYBASE002",
        evidenceHash: crypto.createHash("sha256").update(`${payload.deviceId}:baseline:transfer`).digest("hex"),
        notes: "Integration test custody transfer from producer to collection centre in Malaysia."
      })
    });

    assert.strictEqual(transfer.success, true);
    assert.strictEqual(transfer.data.currentOwner, "Org2MSP");
    assert.strictEqual(transfer.data.status, "IN_COLLECTION");
  });
});