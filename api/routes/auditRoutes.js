"use strict";

const express = require("express");
const { requireRole } = require("../middleware/authMiddleware");
const { createAuditController } = require("../controllers/auditController");
const { createAuditService } = require("../services/auditService");
const { createDeviceService } = require("../services/deviceService");
const { createFabricService } = require("../services/fabricService");

/**
 * Creates audit routes for provenance and lifecycle verification.
 *
 * @param {object} dependencies Runtime dependencies injected by the application or tests.
 * @returns {object} Configured Express router.
 */
function createRouter(dependencies = {}) {
  const router = express.Router();
  const config = dependencies.config;
  const logger = dependencies.logger;
  const fabricService = dependencies.fabricService || createFabricService({ config, logger });
  const deviceService = dependencies.deviceService || createDeviceService({ fabricService, logger });
  const auditService = dependencies.auditService || createAuditService({ deviceService, logger });
  const controller = dependencies.auditController || createAuditController({ auditService, logger });

  router.get("/:deviceId", requireRole(["PRODUCER", "COLLECTOR", "RECYCLER", "AUDITOR"]), controller.getAuditReport);

  return router;
}

module.exports = {
  createRouter
};