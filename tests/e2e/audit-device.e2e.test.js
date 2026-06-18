"use strict";

const assert = require("assert");
const crypto = require("crypto");

const API_URL = process.env.E2E_API_URL || process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";

const TOKENS = {
  Org1MSP: "malaysia-producer-consortium-access-token",
  Org4MSP: "malaysia-environmental-audit-access-token"
};

/**
 * Sends a JSON request to the selected API using the supplied organization context.
 *
 * @param {string} path API path.
 * @param {string} organizationMsp Organization MSP identifier.
 * @param {object} options Fetch options.
 * @returns {Promise<object>} Parsed JSON response.
 */
async function requestJson(path, organizationMsp, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-API-Token": TOKENS[organizationMsp],
      "X-Organization-MSP": organizationMsp,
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
 * Builds a valid device payload for audit workflow validation.
 *
 * @returns {object} Device creation payload.
 */
function createPayload() {
  const code = crypto.randomBytes(5).toString("hex").toUpperCase();
  const deviceId = `DEV_${code}`;

  return {
    deviceId,
    category: "Small Equipment",
    manufacturer: "Panasonic",
    model: "Compact Audio System",
    serialNumber: `SN-${code}05`,
    weightKg: 3.4,
    productionDate: "2025-04-18",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${code}05`,
    hazardousMaterials: ["Copper", "Nickel"],
    complianceRegion: "Malaysia-ESG",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.94
    },
    evidenceHash: crypto.createHash("sha256").update(`${deviceId}:e2e:audit:create`).digest("hex"),
    notes: "E2E audit workflow device was registered in Malaysia."
  };
}

describe("audit device E2E workflow", function () {
  this.timeout(30000);

  before(async function () {
    const available = await isServiceAvailable();

    if (!available) {
      this.skip();
    }
  });

  /**
   * Validates that an auditor can retrieve a provenance report for a registered device.
   */
  it("generates an audit report for a registered device", async function () {
    const payload = createPayload();

    await requestJson("/devices", "Org1MSP", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    const audit = await requestJson(`/audit/${payload.deviceId}`, "Org4MSP");

    assert.strictEqual(audit.success, true);
    assert.strictEqual(audit.data.deviceId, payload.deviceId);
    assert.ok(Object.prototype.hasOwnProperty.call(audit.data, "verification"));
    assert.ok(Object.prototype.hasOwnProperty.call(audit.data, "auditMetrics"));

    const device = await requestJson(`/devices/${payload.deviceId}`, "Org4MSP");

    assert.strictEqual(device.data.currentOwner, "Org1MSP");

    const history = await requestJson(`/devices/${payload.deviceId}/history`, "Org4MSP");

    assert.strictEqual(history.success, true);
    assert.ok(Array.isArray(history.data));
  });
});