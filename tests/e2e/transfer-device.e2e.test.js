"use strict";

const assert = require("assert");
const crypto = require("crypto");

const API_URL = process.env.E2E_API_URL || process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";

const TOKENS = {
  Org1MSP: "malaysia-producer-consortium-access-token",
  Org2MSP: "klang-valley-collection-access-token",
  Org3MSP: "penang-recycling-facility-access-token"
};

/**
 * Sends a JSON request with stakeholder headers for the selected organization.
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
 * Creates a valid Malaysia-focused device payload.
 *
 * @returns {object} Device payload.
 */
function createPayload() {
  const code = crypto.randomBytes(5).toString("hex").toUpperCase();
  const deviceId = `DEV_${code}`;

  return {
    deviceId,
    category: "Screens and Monitors",
    manufacturer: "Lenovo",
    model: "ThinkVision P27h",
    serialNumber: `SN-${code}04`,
    weightKg: 7.2,
    productionDate: "2025-03-10",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-${code}04`,
    hazardousMaterials: ["Lead", "Brominated Flame Retardants"],
    complianceRegion: "Malaysia-Scheduled-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.96
    },
    evidenceHash: crypto.createHash("sha256").update(`${deviceId}:e2e:create`).digest("hex"),
    notes: "E2E transfer workflow device was registered in Malaysia."
  };
}

/**
 * Creates a valid Malaysia facility location for the supplied organization.
 *
 * @param {string} organizationMsp Organization MSP identifier.
 * @returns {object} Location payload.
 */
function locationFor(organizationMsp) {
  const locations = {
    Org2MSP: {
      country: "Malaysia",
      state: "Selangor",
      city: "Shah Alam",
      facility: "Shah Alam E-Waste Collection Centre"
    },
    Org3MSP: {
      country: "Malaysia",
      state: "Penang",
      city: "Bayan Lepas",
      facility: "Bayan Lepas Certified Recycling Plant"
    }
  };

  return locations[organizationMsp];
}

describe("transfer device E2E workflow", function () {
  this.timeout(45000);

  before(async function () {
    const available = await isServiceAvailable();

    if (!available) {
      this.skip();
    }
  });

  /**
   * Validates registration, custody transfer to collector, and custody transfer to recycler.
   */
  it("moves a device from producer to collector to recycler", async function () {
    const payload = createPayload();

    await requestJson("/devices", "Org1MSP", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    const firstTransfer = await requestJson(`/devices/${payload.deviceId}/transfer`, "Org1MSP", {
      method: "POST",
      body: JSON.stringify({
        newOwner: "Org2MSP",
        actorUserId: "USR_MYAPI001",
        location: locationFor("Org2MSP"),
        evidenceHash: crypto.createHash("sha256").update(`${payload.deviceId}:e2e:org2`).digest("hex"),
        notes: "E2E custody transfer from producer to collection centre in Malaysia."
      })
    });

    assert.strictEqual(firstTransfer.data.currentOwner, "Org2MSP");
    assert.strictEqual(firstTransfer.data.status, "IN_COLLECTION");

    const secondTransfer = await requestJson(`/devices/${payload.deviceId}/transfer`, "Org2MSP", {
      method: "POST",
      body: JSON.stringify({
        newOwner: "Org3MSP",
        actorUserId: "USR_MYAPI002",
        location: locationFor("Org3MSP"),
        evidenceHash: crypto.createHash("sha256").update(`${payload.deviceId}:e2e:org3`).digest("hex"),
        notes: "E2E custody transfer from collection centre to certified recycler in Malaysia."
      })
    });

    assert.strictEqual(secondTransfer.data.currentOwner, "Org3MSP");
    assert.strictEqual(secondTransfer.data.status, "IN_RECYCLING");

    const history = await requestJson(`/devices/${payload.deviceId}/history`, "Org3MSP");

    assert.strictEqual(history.success, true);
    assert.ok(history.count >= 1);
  });
});