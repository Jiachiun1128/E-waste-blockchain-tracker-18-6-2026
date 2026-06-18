"use strict";

const express = require("express");
const { requireRole } = require("../middleware/authMiddleware");
const { createAnalyticsController } = require("../controllers/analyticsController");
const { createDeviceService } = require("../services/deviceService");
const { createFabricService } = require("../services/fabricService");

/**
 * Creates analytics routes for dashboard summaries.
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
  const controller = dependencies.analyticsController || createAnalyticsController({ deviceService, logger });

  router.get("/summary", requireRole(["PRODUCER", "COLLECTOR", "RECYCLER", "AUDITOR"]), controller.getSummary);

  return router;
}

module.exports = {
  createRouter
};