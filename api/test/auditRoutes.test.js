"use strict";

const assert = require("assert");
const express = require("express");
const request = require("supertest");
const { createRouter: createAuditRouter } = require("../routes/auditRoutes");
const { createRouter: createAnalyticsRouter } = require("../routes/analyticsRoutes");
const { ValidationError } = require("../utils/validation");

const auditorUser = {
  userId: "USR_MYAPI004",
  fullName: "Priya Nair",
  email: "priya.nair.2026@hotmail.com",
  role: "AUDITOR",
  organizationMsp: "Org4MSP",
  organizationName: "Malaysia Environmental Audit Authority",
  fabricIdentity: "appUser-org4"
};

const sampleDevice = {
  deviceId: "DEV_MY001A",
  category: "Small IT and Telecommunication Equipment",
  manufacturer: "Samsung",
  model: "Galaxy Tab S8",
  serialNumber: "SN-MY2026A001",
  weightKg: 0.58,
  currentOwner: "Org3MSP",
  status: "RECYCLED",
  complianceRegion: "Malaysia-E-Waste",
  transactionHistory: [
    {
      transactionId: "TX_MY001A0001",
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
    },
    {
      transactionId: "TX_MY001A0002",
      action: "TRANSFERRED",
      fromOwner: "Org1MSP",
      toOwner: "Org2MSP",
      statusBefore: "MANUFACTURED",
      statusAfter: "IN_COLLECTION",
      timestamp: "2025-01-20T10:30:00Z",
      location: {
        country: "Malaysia",
        state: "Selangor",
        city: "Shah Alam",
        facility: "Shah Alam E-Waste Collection Centre"
      },
      evidenceHash: "8a2bb7fd07f76795b3ec34668eb2fbf6743223cc89f4cf230db9b4edc67c513f",
      notes: "Device custody was transferred in Malaysia from Org1MSP to Org2MSP."
    },
    {
      transactionId: "TX_MY001A0003",
      action: "RECYCLED",
      fromOwner: "Org3MSP",
      toOwner: "Org3MSP",
      statusBefore: "IN_RECYCLING",
      statusAfter: "RECYCLED",
      timestamp: "2025-01-30T15:45:00Z",
      location: {
        country: "Malaysia",
        state: "Penang",
        city: "Bayan Lepas",
        facility: "Bayan Lepas Certified Recycling Plant"
      },
      evidenceHash: "aa1c5833a12dd3b1bb88f3f5ba0e8960ca7a49aa6a0468e94d2d098177102239",
      notes: "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
    }
  ]
};

/**
 * Creates a test application with audit and analytics routes.
 *
 * @param {object} dependencies Route dependencies.
 * @returns {object} Express test application.
 */
function createTestApp(dependencies) {
  const app = express();

  app.use(express.json());
  app.use((req, _res, next) => {
    req.requestId = "REQ_AUDIT_TEST";
    req.user = auditorUser;
    next();
  });

  app.use("/audit", createAuditRouter({ ...dependencies, logger: console }));
  app.use("/analytics", createAnalyticsRouter({ ...dependencies, logger: console }));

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

describe("audit and analytics routes", () => {
  /**
   * Verifies GET /audit/:deviceId returns a complete provenance report.
   */
  it("returns a provenance audit report", async () => {
    const auditService = {
      getAuditReport: async () => ({
        deviceId: "DEV_MY001A",
        device: sampleDevice,
        lifecycleEvents: sampleDevice.transactionHistory,
        verification: {
          trusted: true,
          isMalaysiaFocused: true,
          issues: []
        },
        auditMetrics: {
          lookupTimeMs: 12.45,
          historyRecordCount: 3,
          lifecycleEventCount: 3,
          generatedAt: "2026-04-28T08:00:00Z"
        },
        requestedBy: {
          userId: "USR_MYAPI004",
          fullName: "Priya Nair",
          email: "priya.nair.2026@hotmail.com",
          organizationMsp: "Org4MSP",
          organizationName: "Malaysia Environmental Audit Authority",
          role: "AUDITOR"
        }
      })
    };
    const app = createTestApp({ auditService });

    const response = await request(app).get("/audit/DEV_MY001A").expect(200);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.deviceId, "DEV_MY001A");
    assert.strictEqual(response.body.data.verification.trusted, true);
    assert.strictEqual(response.body.data.requestedBy.email, "priya.nair.2026@hotmail.com");
  });

  /**
   * Verifies GET /audit/:deviceId rejects invalid device identifiers.
   */
  it("rejects invalid audit device identifiers", async () => {
    const auditService = {
      getAuditReport: async () => ({})
    };
    const app = createTestApp({ auditService });

    const response = await request(app).get("/audit/invalid-device").expect(400);

    assert.strictEqual(response.body.success, false);
    assert.match(response.body.error.message, /deviceId must follow/);
  });

  /**
   * Verifies GET /analytics/summary returns dashboard metrics.
   */
  it("returns analytics summary", async () => {
    const deviceService = {
      getAllDevices: async () => [
        sampleDevice,
        {
          ...sampleDevice,
          deviceId: "DEV_MY002B",
          manufacturer: "Dell",
          category: "Screens and Monitors",
          weightKg: 6.8,
          currentOwner: "Org2MSP",
          status: "IN_COLLECTION"
        }
      ]
    };
    const app = createTestApp({ deviceService });

    const response = await request(app).get("/analytics/summary").expect(200);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.totalDevices, 2);
    assert.strictEqual(response.body.data.byStatus.RECYCLED, 1);
    assert.strictEqual(response.body.data.byManufacturer.Samsung, 1);
    assert.strictEqual(response.body.data.byManufacturer.Dell, 1);
  });
});