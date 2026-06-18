"use strict";

const express = require("express");
const { createBaselineDeviceController } = require("../controllers/baselineDeviceController");

/**
 * Creates centralized baseline device routes.
 *
 * @param {object} dependencies Route dependencies.
 * @returns {object} Configured Express router.
 */
function createRouter(dependencies = {}) {
  const router = express.Router();
  const controller =
    dependencies.deviceController ||
    createBaselineDeviceController({
      deviceService: dependencies.deviceService,
      logger: dependencies.logger
    });

  router.post("/", controller.createDevice);
  router.get("/", controller.getAllDevices);
  router.get("/:deviceId", controller.getDeviceById);
  router.get("/:deviceId/history", controller.getDeviceHistory);

  return router;
}

module.exports = {
  createRouter
};