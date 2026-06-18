"use strict";

const assert = require("assert");
const crypto = require("crypto");

const BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";

const PRODUCER_TOKEN = "malaysia-producer-consortium-access-token";
const COLLECTOR_TOKEN = "klang-valley-collection-access-token";
const AUDITOR_TOKEN = "malaysia-environmental-audit-access-token";

/**
 * Sends an HTTP request and parses the JSON response body.
 *
 * @param {string} path API path.
 * @param {object} options Fetch options.
 * @returns {Promise<object>} Parsed JSON response.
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

  if (!response.ok) {
    const error = new Error(body.error?.message || `Blockchain API request failed with status ${response.status}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return body;
}

/**
 * Checks whether the blockchain API is reachable before integration tests run.
 *
 * @returns {Promise<boolean>} Reachability result.
 */
async function isServiceAvailable() {
  try {
    const response = await fetch(`${BLOCKCHAIN_API_URL}/health`);
    return response.ok;
  } catch (_error) {
    return false;
  }
}

/**
 * Generates an uppercase alphanumeric suffix accepted by the device schema.
 *
 * @returns {string} Device-safe suffix.
 */
function suffix() {
  return crypto.randomBytes(5).toString("hex").toUpperCase();
}

/**
 * Creates a valid Malaysia-focused blockchain device payload.
 *
 * @returns {object} Device creation payload.
 */
function createDevicePayload() {
  const code = suffix();
  const deviceId = `DEV_${code}`;

  return {
    deviceId,
    category: "Small IT and Telecommunication Equipment",
    manufacturer: "Samsung",
    model: "Galaxy Tab S8",
    serialNumber: `SN-${code}01`,
    weightKg: 0.58,
    productionDate: "2025-01-15",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${code}01`,
    hazardousMaterials: ["Lead", "Lithium Battery"],
    complianceRegion: "Malaysia-E-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.97
    },
    evidenceHash: crypto.createHash("sha256").update(`${deviceId}:created:malaysia`).digest("hex"),
    notes: "Integration test device was registered in Malaysia by Org1MSP."
  };
}

describe("blockchain API integration", function () {
  this.timeout(30000);

  before(async function () {
    const available = await isServiceAvailable();

    if (!available) {
      this.skip();
    }
  });

  /**
   * Verifies the blockchain API health endpoint.
   */
  it("returns health status", async function () {
    const body = await requestJson("/health");

    assert.strictEqual(body.status, "ok");
    assert.strictEqual(body.countryFocus, "Malaysia");
  });

  /**
   * Validates registration, query, history, and audit endpoints against the blockchain API.
   */
  it("registers and traces a device through the blockchain API", async function () {
    const payload = createDevicePayload();

    const created = await requestJson("/devices", {
      method: "POST",
      headers: {
        "X-API-Token": PRODUCER_TOKEN,
        "X-Organization-MSP": "Org1MSP"
      },
      body: JSON.stringify(payload)
    });

    assert.strictEqual(created.success, true);
    assert.strictEqual(created.data.deviceId, payload.deviceId);

    const device = await requestJson(`/devices/${payload.deviceId}`, {
      headers: {
        "X-API-Token": PRODUCER_TOKEN,
        "X-Organization-MSP": "Org1MSP"
      }
    });

    assert.strictEqual(device.data.manufacturer, "Samsung");

    const history = await requestJson(`/devices/${payload.deviceId}/history`, {
      headers: {
        "X-API-Token": AUDITOR_TOKEN,
        "X-Organization-MSP": "Org4MSP"
      }
    });

    assert.strictEqual(history.success, true);
    assert.ok(Array.isArray(history.data));

    const audit = await requestJson(`/audit/${payload.deviceId}`, {
      headers: {
        "X-API-Token": AUDITOR_TOKEN,
        "X-Organization-MSP": "Org4MSP"
      }
    });

    assert.strictEqual(audit.success, true);
    assert.strictEqual(audit.data.deviceId, payload.deviceId);
  });

  /**
   * Validates producer-to-collector custody transfer through the blockchain API.
   */
  it("transfers a blockchain device from producer to collector", async function () {
    const payload = createDevicePayload();

    await requestJson("/devices", {
      method: "POST",
      headers: {
        "X-API-Token": PRODUCER_TOKEN,
        "X-Organization-MSP": "Org1MSP"
      },
      body: JSON.stringify(payload)
    });

    const transferred = await requestJson(`/devices/${payload.deviceId}/transfer`, {
      method: "POST",
      headers: {
        "X-API-Token": PRODUCER_TOKEN,
        "X-Organization-MSP": "Org1MSP"
      },
      body: JSON.stringify({
        newOwner: "Org2MSP",
        actorUserId: "USR_MYAPI001",
        location: {
          country: "Malaysia",
          state: "Selangor",
          city: "Shah Alam",
          facility: "Shah Alam E-Waste Collection Centre"
        },
        evidenceHash: crypto.createHash("sha256").update(`${payload.deviceId}:transfer:org2`).digest("hex"),
        notes: "Integration test custody transfer from producer to collector in Malaysia."
      })
    });

    assert.strictEqual(transferred.success, true);
    assert.strictEqual(transferred.data.currentOwner, "Org2MSP");

    const history = await requestJson(`/devices/${payload.deviceId}/history`, {
      headers: {
        "X-API-Token": COLLECTOR_TOKEN,
        "X-Organization-MSP": "Org2MSP"
      }
    });

    assert.ok(history.count >= 1);
  });
});