"use strict";

const assert = require("assert");
const express = require("express");
const request = require("supertest");
const { createRouter } = require("../routes/baselineAuditRoutes");
const { createBaselineAuditService } = require("../services/baselineAuditService");

const sampleDevice = {
  deviceId: "DEV_MYBASE03",
  category: "Large Equipment",
  manufacturer: "LG",
  model: "Dual Inverter Refrigerator",
  serialNumber: "SN-MYBASE003",
  weightKg: 54.2,
  productionDate: "2024-05-08",
  currentOwner: "Org3MSP",
  status: "RECYCLED",
  qrCode: "QR-DEV_MYBASE03",
  nfcTagId: "NFC-MYBASE003C",
  hazardousMaterials: ["Chromium", "Copper"],
  complianceRegion: "Malaysia-DOE",
  createdAt: "2024-05-10T10:10:00Z",
  updatedAt: "2024-06-01T15:45:00Z",
  metadata: {
    source: "malaysia-synthetic-generator",
    batchId: "MY-BATCH-20260428",
    dataQualityScore: 0.96
  }
};

const sampleHistory = [
  {
    transactionId: "TX_MYBASE0004",
    deviceId: "DEV_MYBASE03",
    action: "RECYCLED",
    fromOwner: "Org3MSP",
    toOwner: "Org3MSP",
    statusBefore: "IN_RECYCLING",
    statusAfter: "RECYCLED",
    timestamp: "2024-06-01T15:45:00Z",
    actorUserId: "USR_MYBASE003",
    location: {
      country: "Malaysia",
      state: "Penang",
      city: "Bayan Lepas",
      facility: "Bayan Lepas Certified Recycling Plant"
    },
    evidenceHash: "aa1c5833a12dd3b1bb88f3f5ba0e8960ca7a49aa6a0468e94d2d098177102239",
    notes: "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
  }
];

/**
 * Creates a test application for baseline audit routes.
 *
 * @param {object} auditService Mock audit service.
 * @returns {object} Express test application.
 */
function createTestApp(auditService) {
  const app = express();

  app.use(express.json());
  app.use((req, _res, next) => {
    req.requestId = "REQ_BASELINE_AUDIT_TEST";
    req.user = {
      userId: "USR_MYBASE004",
      fullName: "Priya Nair",
      email: "priya.nair.2026@hotmail.com",
      role: "AUDITOR",
      organizationMsp: "Org4MSP",
      organizationName: "Malaysia Environmental Audit Authority"
    };
    next();
  });

  app.use("/audit", createRouter({ auditService, logger: console }));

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

describe("centralized baseline audit routes", () => {
  /**
   * Verifies that the baseline audit endpoint returns a provenance report.
   */
  it("returns a centralized baseline audit report", async () => {
    const auditService = {
      getAuditReport: async () => ({
        baselineType: "CENTRALIZED_POSTGRESQL",
        deviceId: "DEV_MYBASE03",
        device: sampleDevice,
        lifecycleEvents: sampleHistory,
        verification: {
          trusted: true,
          isMalaysiaFocused: true,
          tamperEvidenceLevel: "LOWER_THAN_BLOCKCHAIN",
          issues: []
        },
        auditMetrics: {
          lookupTimeMs: 8.21,
          historyRecordCount: 1,
          lifecycleEventCount: 1,
          generatedAt: "2026-04-28T08:00:00Z"
        },
        requestedBy: {
          userId: "USR_MYBASE004",
          email: "priya.nair.2026@hotmail.com"
        }
      })
    };
    const app = createTestApp(auditService);

    const response = await request(app).get("/audit/DEV_MYBASE03").expect(200);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.baselineType, "CENTRALIZED_POSTGRESQL");
    assert.strictEqual(response.body.data.verification.tamperEvidenceLevel, "LOWER_THAN_BLOCKCHAIN");
  });

  /**
   * Verifies baseline audit service marks Malaysia-focused lifecycle data as consistent.
   */
  it("verifies centralized baseline lifecycle consistency", async () => {
    const deviceService = {
      getDeviceById: async () => sampleDevice,
      getDeviceHistory: async () => sampleHistory
    };
    const auditService = createBaselineAuditService({ deviceService, logger: console });
    const report = await auditService.getAuditReport("DEV_MYBASE03", {
      userId: "USR_MYBASE004",
      fullName: "Priya Nair",
      email: "priya.nair.2026@hotmail.com",
      role: "AUDITOR",
      organizationMsp: "Org4MSP",
      organizationName: "Malaysia Environmental Audit Authority"
    });

    assert.strictEqual(report.deviceId, "DEV_MYBASE03");
    assert.strictEqual(report.verification.isMalaysiaFocused, true);
    assert.strictEqual(report.verification.finalOwnerMatchesDevice, true);
    assert.strictEqual(report.verification.finalStatusMatchesDevice, true);
  });

  /**
   * Verifies baseline audit service reports inconsistencies caused by centralized tampering.
   */
  it("detects centralized baseline lifecycle inconsistency", async () => {
    const tamperedDevice = {
      ...sampleDevice,
      currentOwner: "Org2MSP"
    };
    const deviceService = {
      getDeviceById: async () => tamperedDevice,
      getDeviceHistory: async () => sampleHistory
    };
    const auditService = createBaselineAuditService({ deviceService, logger: console });
    const report = await auditService.getAuditReport("DEV_MYBASE03", {
      userId: "USR_MYBASE004",
      email: "priya.nair.2026@hotmail.com"
    });

    assert.strictEqual(report.verification.trusted, false);
    assert.ok(report.verification.issues.some((issue) => issue.includes("current owner")));
  });
});