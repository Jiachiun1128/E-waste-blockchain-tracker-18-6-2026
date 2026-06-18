"use strict";

const assert = require("assert");
const crypto = require("crypto");

const API_URL = process.env.E2E_API_URL || process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";
const PRODUCER_TOKEN = "malaysia-producer-consortium-access-token";

/**
 * Sends a JSON request to the selected E2E API.
 *
 * @param {string} path API path.
 * @param {object} options Fetch options.
 * @returns {Promise<object>} Parsed JSON response.
 */
async function requestJson(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-API-Token": PRODUCER_TOKEN,
      "X-Organization-MSP": "Org1MSP",
      ...(options.headers || {})
    }
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(body.error?.message || `E2E request failed with status ${response.status}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return body;
}

/**
 * Checks whether the selected API is available.
 *
 * @returns {Promise<boolean>} Availability result.
 */
async function isServiceAvailable() {
  try {
    const response = await fetch(`${API_URL}/health`);
    return response.ok;
  } catch (_error) {
    return false;
  }
}

/**
 * Creates a valid device registration payload for E2E validation.
 *
 * @returns {object} Device registration payload.
 */
function createPayload() {
  const code = crypto.randomBytes(5).toString("hex").toUpperCase();
  const deviceId = `DEV_${code}`;

  return {
    deviceId,
    category: "Small IT and Telecommunication Equipment",
    manufacturer: "Apple",
    model: "iPad Air",
    serialNumber: `SN-${code}03`,
    weightKg: 0.46,
    productionDate: "2025-02-12",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${code}03`,
    hazardousMaterials: ["Lithium Battery", "Copper"],
    complianceRegion: "Malaysia-E-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.98
    },
    evidenceHash: crypto.createHash("sha256").update(`${deviceId}:e2e:register`).digest("hex"),
    notes: "E2E registration created a Malaysia-focused e-waste digital twin."
  };
}

describe("register device E2E workflow", function () {
  this.timeout(30000);

  before(async function () {
    const available = await isServiceAvailable();

    if (!available) {
      this.skip();
    }
  });

  /**
   * Validates complete registration, retrieval, and initial history review.
   */
  it("registers a device and confirms it can be retrieved", async function () {
    const payload = createPayload();

    const created = await requestJson("/devices", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    assert.strictEqual(created.success, true);
    assert.strictEqual(created.data.deviceId, payload.deviceId);
    assert.strictEqual(created.data.currentOwner, "Org1MSP");

    const retrieved = await requestJson(`/devices/${payload.deviceId}`);

    assert.strictEqual(retrieved.success, true);
    assert.strictEqual(retrieved.data.qrCode, `QR-${payload.deviceId}`);

    const history = await requestJson(`/devices/${payload.deviceId}/history`);

    assert.strictEqual(history.success, true);
    assert.ok(Array.isArray(history.data));
  });
});