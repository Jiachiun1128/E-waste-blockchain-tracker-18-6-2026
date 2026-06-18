"use strict";

const assert = require("assert");
const express = require("express");
const request = require("supertest");
const { createRouter: createDeviceRouter } = require("../routes/baselineDeviceRoutes");
const { createRouter: createTransferRouter } = require("../routes/baselineTransferRoutes");

const sampleDevice = {
  deviceId: "DEV_MYBASE01",
  category: "Small IT and Telecommunication Equipment",
  manufacturer: "Samsung",
  model: "Galaxy Tab S8",
  serialNumber: "SN-MYBASE001",
  weightKg: 0.58,
  productionDate: "2025-01-15",
  currentOwner: "Org1MSP",
  status: "MANUFACTURED",
  qrCode: "QR-DEV_MYBASE01",
  nfcTagId: "NFC-MYBASE001A",
  hazardousMaterials: ["Lead", "Lithium Battery"],
  complianceRegion: "Malaysia-E-Waste",
  createdAt: "2025-01-16T09:00:00Z",
  updatedAt: "2025-01-16T09:00:00Z",
  metadata: {
    source: "malaysia-synthetic-generator",
    batchId: "MY-BATCH-20260428",
    dataQualityScore: 0.98
  }
};

/**
 * Creates a test app for baseline device and transfer routes.
 *
 * @param {object} services Mock route services.
 * @returns {object} Express test application.
 */
function createTestApp(services) {
  const app = express();

  app.use(express.json());
  app.use((req, _res, next) => {
    req.requestId = "REQ_BASELINE_DEVICE_TEST";
    req.user = {
      userId: "USR_MYBASE001",
      fullName: "Aiman Hakim",
      email: "aiman.hakim.2026@gmail.com",
      role: "PRODUCER",
      organizationMsp: "Org1MSP",
      organizationName: "Malaysia Producer Consortium"
    };
    next();
  });

  app.use("/devices", createDeviceRouter({ deviceService: services.deviceService, logger: console }));
  app.use("/devices", createTransferRouter({ transferService: services.transferService, logger: console }));

  app.use((error, _req, res, _next) => {
    res.status(error.statusCode || 500).json({
      success: false,
      error: {
        name: error.name || "Error",
        message: error.message
      }
    });
  });

  return app;
}

describe("centralized baseline device routes", () => {
  /**
   * Verifies device registration in the centralized baseline.
   */
  it("creates a Malaysia-focused baseline device", async () => {
    const deviceService = {
      createDevice: async (payload) => ({ ...sampleDevice, ...payload }),
      getAllDevices: async () => [],
      getDeviceById: async () => sampleDevice,
      getDeviceHistory: async () => []
    };
    const transferService = {};
    const app = createTestApp({ deviceService, transferService });

    const response = await request(app).post("/devices").send(sampleDevice).expect(201);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.deviceId, "DEV_MYBASE01");
    assert.strictEqual(response.body.data.manufacturer, "Samsung");
  });

  /**
   * Verifies all devices can be listed from the centralized baseline.
   */
  it("lists centralized baseline devices", async () => {
    const deviceService = {
      getAllDevices: async () => [sampleDevice]
    };
    const transferService = {};
    const app = createTestApp({ deviceService, transferService });

    const response = await request(app).get("/devices").expect(200);

    assert.strictEqual(response.body.count, 1);
    assert.strictEqual(response.body.data[0].deviceId, "DEV_MYBASE01");
  });

  /**
   * Verifies a single device can be retrieved from the centralized baseline.
   */
  it("gets one centralized baseline device", async () => {
    const deviceService = {
      getDeviceById: async () => sampleDevice
    };
    const transferService = {};
    const app = createTestApp({ deviceService, transferService });

    const response = await request(app).get("/devices/DEV_MYBASE01").expect(200);

    assert.strictEqual(response.body.data.currentOwner, "Org1MSP");
  });

  /**
   * Verifies history can be retrieved from the centralized baseline.
   */
  it("gets centralized baseline device history", async () => {
    const deviceService = {
      getDeviceHistory: async () => [
        {
          transactionId: "TX_MYBASE0001",
          deviceId: "DEV_MYBASE01",
          action: "CREATED",
          fromOwner: "SYSTEM",
          toOwner: "Org1MSP",
          statusBefore: "NONE",
          statusAfter: "MANUFACTURED",
          timestamp: "2025-01-16T09:00:00Z",
          location: {
            country: "Malaysia",
            state: "Kuala Lumpur",
            city: "Kuala Lumpur",
            facility: "Kuala Lumpur Producer Registration Hub"
          },
          evidenceHash: "260f735595d2afd52177a7eb06484f49d254f2b73160d8d251f16ce6375268fd",
          notes: "Device was registered in Malaysia by Org1MSP."
        }
      ]
    };
    const transferService = {};
    const app = createTestApp({ deviceService, transferService });

    const response = await request(app).get("/devices/DEV_MYBASE01/history").expect(200);

    assert.strictEqual(response.body.count, 1);
    assert.strictEqual(response.body.data[0].location.country, "Malaysia");
  });

  /**
   * Verifies custody transfer route returns the updated centralized state.
   */
  it("transfers a centralized baseline device", async () => {
    const deviceService = {};
    const transferService = {
      transferDevice: async (deviceId, payload) => ({
        ...sampleDevice,
        deviceId,
        currentOwner: payload.newOwner,
        status: "IN_COLLECTION"
      })
    };
    const app = createTestApp({ deviceService, transferService });

    const response = await request(app)
      .post("/devices/DEV_MYBASE01/transfer")
      .send({
        newOwner: "Org2MSP",
        actorUserId: "USR_MYBASE002"
      })
      .expect(200);

    assert.strictEqual(response.body.data.currentOwner, "Org2MSP");
    assert.strictEqual(response.body.data.status, "IN_COLLECTION");
  });
});