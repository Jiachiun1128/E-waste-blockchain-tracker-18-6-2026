"use strict";

const express = require("express");
const { requireRole } = require("../middleware/authMiddleware");
const { createTransferController } = require("../controllers/transferController");
const { createTransferService } = require("../services/transferService");
const { createFabricService } = require("../services/fabricService");

/**
 * Creates device transfer routes for custody movement and recycling confirmation.
 *
 * @param {object} dependencies Runtime dependencies injected by the application or tests.
 * @returns {object} Configured Express router.
 */
function createRouter(dependencies = {}) {
  const router = express.Router();
  const config = dependencies.config;
  const logger = dependencies.logger;
  const fabricService = dependencies.fabricService || createFabricService({ config, logger });
  const transferService = dependencies.transferService || createTransferService({ fabricService, logger });
  const controller = dependencies.transferController || createTransferController({ transferService, logger });

  router.post("/:deviceId/transfer", requireRole(["PRODUCER", "COLLECTOR"]), controller.transferDevice);
  router.post("/:deviceId/recycle", requireRole(["RECYCLER"]), controller.recycleDevice);

  return router;
}

module.exports = {
  createRouter
};