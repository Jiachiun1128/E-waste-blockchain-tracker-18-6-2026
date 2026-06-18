"use strict";

const assert = require("assert");
const express = require("express");
const request = require("supertest");
const { createRouter } = require("../routes/deviceRoutes");
const { ValidationError } = require("../utils/validation");

const malaysiaUser = {
  userId: "USR_MYAPI001",
  fullName: "Aiman Hakim",
  email: "aiman.hakim.2026@gmail.com",
  role: "PRODUCER",
  organizationMsp: "Org1MSP",
  organizationName: "Malaysia Producer Consortium",
  fabricIdentity: "appUser-org1"
};

const malaysiaLocation = {
  country: "Malaysia",
  state: "Kuala Lumpur",
  city: "Kuala Lumpur",
  facility: "Kuala Lumpur Producer Registration Hub"
};

const sampleDevice = {
  assetType: "E_WASTE_DEVICE",
  deviceId: "DEV_MY001A",
  category: "Small IT and Telecommunication Equipment",
  manufacturer: "Samsung",
  model: "Galaxy Tab S8",
  serialNumber: "SN-MY2026A001",
  weightKg: 0.58,
  productionDate: "2025-01-15",
  currentOwner: "Org1MSP",
  status: "MANUFACTURED",
  qrCode: "QR-DEV_MY001A",
  nfcTagId: "NFC-MY2026A001",
  hazardousMaterials: ["Lead", "Lithium Battery"],
  complianceRegion: "Malaysia-E-Waste",
  createdAt: "2025-01-16T09:00:00Z",
  updatedAt: "2025-01-16T09:00:00Z",
  metadata: {
    source: "malaysia-synthetic-generator",
    batchId: "MY-BATCH-20260428",
    dataQualityScore: 0.97
  },
  transactionHistory: []
};

/**
 * Creates a test application with injected device service behavior.
 *
 * @param {object} deviceService Mock device service.
 * @returns {object} Express test application.
 */
function createTestApp(deviceService) {
  const app = express();

  app.set("config", {
    organizations: {
      org1: {
        mspId: "Org1MSP",
        location: malaysiaLocation
      }
    }
  });

  app.use(express.json());
  app.use((req, _res, next) => {
    req.requestId = "REQ_DEVICE_TEST";
    req.user = malaysiaUser;
    next();
  });

  app.use("/devices", createRouter({ deviceService, logger: console }));

  app.use((error, _req, res, _next) => {
    const statusCode = error instanceof ValidationError ? 400 : error.statusCode || 500;

    res.status(statusCode).json({
      success: false,
      error: {
        name: error.name,
        message: error.message
      }
    });
  });

  return app;
}

/**
 * Creates a valid Malaysia-focused device creation payload.
 *
 * @returns {object} Device creation payload.
 */
function validCreatePayload() {
  return {
    deviceId: "DEV_MY001A",
    category: "Small IT and Telecommunication Equipment",
    manufacturer: "Samsung",
    model: "Galaxy Tab S8",
    serialNumber: "SN-MY2026A001",
    weightKg: 0.58,
    productionDate: "2025-01-15",
    qrCode: "QR-DEV_MY001A",
    nfcTagId: "NFC-MY2026A001",
    hazardousMaterials: ["Lead", "Lithium Battery"],
    complianceRegion: "Malaysia-E-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.97
    },
    evidenceHash: "260f735595d2afd52177a7eb06484f49d254f2b73160d8d251f16ce6375268fd"
  };
}

describe("device routes", () => {
  /**
   * Verifies POST /devices returns a created blockchain device.
   */
  it("creates a Malaysia-focused device", async () => {
    const deviceService = {
      createDevice: async (payload) => ({ ...sampleDevice, ...payload }),
      getAllDevices: async () => [],
      getDeviceById: async () => sampleDevice,
      getDeviceHistory: async () => []
    };
    const app = createTestApp(deviceService);

    const response = await request(app).post("/devices").send(validCreatePayload()).expect(201);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.deviceId, "DEV_MY001A");
    assert.strictEqual(response.body.data.manufacturer, "Samsung");
  });

  /**
   * Verifies POST /devices rejects invalid manufacturers.
   */
  it("rejects invalid manufacturer names", async () => {
    const deviceService = {
      createDevice: async () => sampleDevice
    };
    const app = createTestApp(deviceService);
    const payload = validCreatePayload();

    payload.manufacturer = "Unknown Malaysia Electronics";

    const response = await request(app).post("/devices").send(payload).expect(400);

    assert.strictEqual(response.body.success, false);
    assert.match(response.body.error.message, /manufacturer is invalid/);
  });

  /**
   * Verifies GET /devices returns all blockchain devices.
   */
  it("lists all devices", async () => {
    const deviceService = {
      getAllDevices: async () => [sampleDevice]
    };
    const app = createTestApp(deviceService);

    const response = await request(app).get("/devices").expect(200);

    assert.strictEqual(response.body.count, 1);
    assert.strictEqual(response.body.data[0].deviceId, "DEV_MY001A");
  });

  /**
   * Verifies GET /devices/:deviceId returns one blockchain device.
   */
  it("gets a device by identifier", async () => {
    const deviceService = {
      getDeviceById: async () => sampleDevice
    };
    const app = createTestApp(deviceService);

    const response = await request(app).get("/devices/DEV_MY001A").expect(200);

    assert.strictEqual(response.body.data.deviceId, "DEV_MY001A");
  });

  /**
   * Verifies GET /devices/:deviceId/history returns Fabric history records.
   */
  it("gets device history", async () => {
    const deviceService = {
      getDeviceHistory: async () => [
        {
          txId: "TX_MY001A0001",
          timestamp: "2025-01-16T09:00:00Z",
          value: sampleDevice
        }
      ]
    };
    const app = createTestApp(deviceService);

    const response = await request(app).get("/devices/DEV_MY001A/history").expect(200);

    assert.strictEqual(response.body.count, 1);
    assert.strictEqual(response.body.data[0].txId, "TX_MY001A0001");
  });
});