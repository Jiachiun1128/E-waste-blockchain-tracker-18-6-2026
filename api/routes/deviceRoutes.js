"use strict";

const express = require("express");
const { requireRole } = require("../middleware/authMiddleware");
const { createDeviceController } = require("../controllers/deviceController");
const { createDeviceService } = require("../services/deviceService");
const { createFabricService } = require("../services/fabricService");

/**
 * Creates device routes for registration, listing, lookup, and history retrieval.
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
  const controller = dependencies.deviceController || createDeviceController({ deviceService, logger });

  router.post("/", requireRole(["PRODUCER"]), controller.createDevice);
  router.get("/", requireRole(["PRODUCER", "COLLECTOR", "RECYCLER", "AUDITOR"]), controller.getAllDevices);
  router.get("/:deviceId", requireRole(["PRODUCER", "COLLECTOR", "RECYCLER", "AUDITOR"]), controller.getDeviceById);
  router.get("/:deviceId/history", requireRole(["PRODUCER", "COLLECTOR", "RECYCLER", "AUDITOR"]), controller.getDeviceHistory);

  return router;
}

module.exports = {
  createRouter
};