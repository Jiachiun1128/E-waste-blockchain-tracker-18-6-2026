"use strict";

const express = require("express");
const { createBaselineAuditController } = require("../controllers/baselineAuditController");

/**
 * Creates centralized baseline audit routes.
 *
 * @param {object} dependencies Route dependencies.
 * @returns {object} Configured Express router.
 */
function createRouter(dependencies = {}) {
  const router = express.Router();
  const controller =
    dependencies.auditController ||
    createBaselineAuditController({
      auditService: dependencies.auditService,
      logger: dependencies.logger
    });

  router.get("/:deviceId", controller.getAuditReport);

  return router;
}

module.exports = {
  createRouter
};