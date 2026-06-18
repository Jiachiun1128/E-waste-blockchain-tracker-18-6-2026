"use strict";

const express = require("express");
const { createBaselineTransferController } = require("../controllers/baselineTransferController");

/**
 * Creates centralized baseline custody transfer routes.
 *
 * @param {object} dependencies Route dependencies.
 * @returns {object} Configured Express router.
 */
function createRouter(dependencies = {}) {
  const router = express.Router();
  const controller =
    dependencies.transferController ||
    createBaselineTransferController({
      transferService: dependencies.transferService,
      logger: dependencies.logger
    });

  router.post("/:deviceId/transfer", controller.transferDevice);
  router.post("/:deviceId/recycle", controller.recycleDevice);

  return router;
}

module.exports = {
  createRouter
};