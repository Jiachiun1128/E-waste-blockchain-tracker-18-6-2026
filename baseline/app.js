"use strict";

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const { createDatabase } = require("./db/connection");
const { createRouter: createDeviceRoutes } = require("./routes/baselineDeviceRoutes");
const { createRouter: createTransferRoutes } = require("./routes/baselineTransferRoutes");
const { createRouter: createAuditRoutes } = require("./routes/baselineAuditRoutes");
const { createBaselineDeviceService } = require("./services/baselineDeviceService");
const { createBaselineTransferService } = require("./services/baselineTransferService");
const { createBaselineAuditService } = require("./services/baselineAuditService");

/**
 * Creates the centralized baseline Express application.
 *
 * @param {object} options Application construction options.
 * @param {object} options.database Optional database adapter used by tests.
 * @param {object} options.logger Optional logger used by tests and runtime.
 * @returns {object} Configured Express application.
 */
function createApp(options = {}) {
  const app = express();
  const logger = options.logger || console;
  const database = options.database || createDatabase();
  const deviceService = options.deviceService || createBaselineDeviceService({ database, logger });
  const transferService =
    options.transferService ||
    createBaselineTransferService({
      database,
      deviceService,
      logger
    });
  const auditService =
    options.auditService ||
    createBaselineAuditService({
      deviceService,
      logger
    });

  app.disable("x-powered-by");
  app.set("logger", logger);
  app.set("database", database);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(
    cors({
      origin: [
        "http://localhost:3001",
        "http://localhost:8080",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:8080"
      ],
      credentials: true
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: false, limit: "2mb" }));
  app.use(assignRequestContext);

  app.get("/", healthHandler);
  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  app.use(
    "/devices",
    createDeviceRoutes({
      deviceService,
      logger
    })
  );
  app.use(
    "/devices",
    createTransferRoutes({
      transferService,
      logger
    })
  );
  app.use(
    "/audit",
    createAuditRoutes({
      auditService,
      logger
    })
  );

  app.post("/seed/users", seedUsersHandler(database));
  app.post("/seed/devices", seedDevicesHandler(database));
  app.post("/seed/transactions", seedTransactionsHandler(database));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return app;
}

/**
 * Adds a deterministic request context used by logs and response payloads.
 *
 * @param {object} req Express request object.
 * @param {object} res Express response object.
 * @param {Function} next Express next middleware function.
 * @returns {void} Continues request processing.
 */
function assignRequestContext(req, res, next) {
  req.requestId = req.headers["x-request-id"] || `BASELINE-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  res.setHeader("X-Request-ID", req.requestId);

  req.user = {
    userId: "USR_MYBASE001",
    fullName: "Aiman Hakim",
    email: "aiman.hakim.2026@gmail.com",
    role: "PRODUCER",
    organizationMsp: req.headers["x-organization-msp"] || "Org1MSP",
    organizationName: "Malaysia Producer Consortium"
  };

  next();
}

/**
 * Returns centralized baseline health information.
 *
 * @param {object} req Express request object.
 * @param {object} res Express response object.
 * @returns {void} Sends health response.
 */
function healthHandler(req, res) {
  res.status(200).json({
    status: "ok",
    service: "ewaste-centralized-baseline-api",
    title: "Centralized PostgreSQL Baseline for Malaysia E-Waste Tracking",
    countryFocus: "Malaysia",
    timestamp: new Date().toISOString()
  });
}

/**
 * Creates a seeding handler for stakeholder users.
 *
 * @param {object} database Database adapter.
 * @returns {Function} Express request handler.
 */
function seedUsersHandler(database) {
  return async (req, res, next) => {
    try {
      const records = Array.isArray(req.body.records) ? req.body.records : [];
      await database.withTransaction(async (client) => {
        for (const user of records) {
          await client.query(
            `INSERT INTO users
             (user_id, full_name, email, organization_msp, organization_name, role, is_active, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (user_id) DO UPDATE SET
             full_name = EXCLUDED.full_name,
             email = EXCLUDED.email,
             organization_msp = EXCLUDED.organization_msp,
             organization_name = EXCLUDED.organization_name,
             role = EXCLUDED.role,
             is_active = EXCLUDED.is_active`,
            [
              user.userId,
              user.fullName,
              user.email,
              user.organizationMsp,
              user.organizationName,
              user.role,
              user.isActive,
              user.createdAt
            ]
          );
        }
      });

      res.status(201).json({
        success: true,
        count: records.length,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Creates a seeding handler for device records.
 *
 * @param {object} database Database adapter.
 * @returns {Function} Express request handler.
 */
function seedDevicesHandler(database) {
  return async (req, res, next) => {
    try {
      const records = Array.isArray(req.body.records) ? req.body.records : [];
      await database.withTransaction(async (client) => {
        for (const device of records) {
          await client.query(
            `INSERT INTO devices
             (device_id, category, manufacturer, model, serial_number, weight_kg, production_date,
              current_owner, status, qr_code, nfc_tag_id, hazardous_materials, compliance_region,
              created_at, updated_at, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
             ON CONFLICT (device_id) DO UPDATE SET
             category = EXCLUDED.category,
             manufacturer = EXCLUDED.manufacturer,
             model = EXCLUDED.model,
             serial_number = EXCLUDED.serial_number,
             weight_kg = EXCLUDED.weight_kg,
             production_date = EXCLUDED.production_date,
             current_owner = EXCLUDED.current_owner,
             status = EXCLUDED.status,
             updated_at = EXCLUDED.updated_at,
             metadata = EXCLUDED.metadata`,
            [
              device.deviceId,
              device.category,
              device.manufacturer,
              device.model,
              device.serialNumber,
              device.weightKg,
              device.productionDate,
              device.currentOwner,
              device.status,
              device.qrCode,
              device.nfcTagId,
              device.hazardousMaterials,
              device.complianceRegion,
              device.createdAt,
              device.updatedAt,
              device.metadata
            ]
          );
        }
      });

      res.status(201).json({
        success: true,
        count: records.length,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Creates a seeding handler for transaction records.
 *
 * @param {object} database Database adapter.
 * @returns {Function} Express request handler.
 */
function seedTransactionsHandler(database) {
  return async (req, res, next) => {
    try {
      const records = Array.isArray(req.body.records) ? req.body.records : [];
      await database.withTransaction(async (client) => {
        for (const transaction of records) {
          await client.query(
            `INSERT INTO transactions
             (transaction_id, device_id, action, from_owner, to_owner, status_before, status_after,
              occurred_at, actor_user_id, country, state, city, facility, evidence_hash, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
             ON CONFLICT (transaction_id) DO NOTHING`,
            [
              transaction.transactionId,
              transaction.deviceId,
              transaction.action,
              transaction.fromOwner,
              transaction.toOwner,
              transaction.statusBefore,
              transaction.statusAfter,
              transaction.timestamp,
              transaction.actorUserId,
              transaction.location.country,
              transaction.location.state,
              transaction.location.city,
              transaction.location.facility,
              transaction.evidenceHash,
              transaction.notes
            ]
          );
        }
      });

      res.status(201).json({
        success: true,
        count: records.length,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Handles unmatched routes.
 *
 * @param {object} req Express request object.
 * @param {object} res Express response object.
 * @returns {void} Sends not-found response.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      name: "NotFoundError",
      message: `Route ${req.method} ${req.originalUrl} was not found`
    },
    requestId: req.requestId
  });
}

/**
 * Creates centralized error handling middleware.
 *
 * @param {object} logger Logger instance.
 * @returns {Function} Express error middleware.
 */
function errorHandler(logger) {
  return (error, req, res, _next) => {
    const statusCode = error.statusCode || 500;
    const safeMessage = statusCode >= 500 ? "An internal baseline API error occurred" : error.message;

    logger.error({
      requestId: req.requestId,
      path: req.originalUrl,
      statusCode,
      message: error.message,
      stack: error.stack
    });

    res.status(statusCode).json({
      success: false,
      error: {
        name: error.name || "BaselineApiError",
        message: safeMessage,
        details: error.details || {}
      },
      requestId: req.requestId
    });
  };
}

module.exports = {
  createApp
};