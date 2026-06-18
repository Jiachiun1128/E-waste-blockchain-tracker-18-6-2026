"use strict";

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { createLogger } = require("./utils/logger");
const { createRequestLogger } = require("./middleware/requestLogger");
const { createAuthMiddleware } = require("./middleware/authMiddleware");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");

const CONFIG_PATH = path.join(__dirname, "config.json");

/**
 * The function reads the API configuration file and applies environment overrides.
 *
 * @returns {object} The function returns the normalized API configuration object.
 */
function loadConfig() {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

  config.api.port = Number(process.env.API_PORT || config.api.port);
  config.api.host = process.env.API_HOST || config.api.host;
  config.fabric.channelName = process.env.FABRIC_CHANNEL_NAME || config.fabric.channelName;
  config.fabric.chaincodeName = process.env.FABRIC_CHAINCODE_NAME || config.fabric.chaincodeName;
  config.fabric.defaultOrganization = process.env.FABRIC_DEFAULT_ORG_KEY || config.fabric.defaultOrganization;
  config.fabric.defaultIdentity = process.env.FABRIC_APP_USER || config.fabric.defaultIdentity;
  config.logging.level = process.env.LOG_LEVEL || config.logging.level;

  return config;
}

/**
 * The function creates the Express application and wires all core middleware.
 *
 * @param {object} options The optional construction settings used by tests.
 * @returns {object} The function returns a configured Express application.
 */
function createApp(options = {}) {
  const config = options.config || loadConfig();
  const logger = options.logger || createLogger(config.logging);
  const app = express();

  app.set("config", config);
  app.set("logger", logger);
  app.disable("x-powered-by");

  app.use(helmet(config.security.helmet));
  app.use(cors(config.cors));
  app.use(express.json({ limit: config.api.jsonLimit }));
  app.use(express.urlencoded({ extended: false, limit: config.api.urlencodedLimit }));
  app.use(
    rateLimit({
      windowMs: config.security.rateLimit.windowMs,
      limit: config.security.rateLimit.maxRequests,
      standardHeaders: true,
      legacyHeaders: false
    })
  );
  app.use(createRequestLogger(logger));
  app.use(createAuthMiddleware(config.security));

  app.get("/", healthHandler(config));
  app.get("/health", healthHandler(config));
  app.get("/api/health", healthHandler(config));
  app.get("/api/metadata", metadataHandler(config));

  mountRoute(app, "/devices", path.join(__dirname, "routes", "deviceRoutes.js"), { config, logger });
  mountRoute(app, "/devices", path.join(__dirname, "routes", "transferRoutes.js"), { config, logger });
  mountRoute(app, "/audit", path.join(__dirname, "routes", "auditRoutes.js"), { config, logger });
  mountRoute(app, "/analytics", path.join(__dirname, "routes", "analyticsRoutes.js"), { config, logger });

  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return app;
}

/**
 * The function returns a health endpoint handler.
 *
 * @param {object} config The application configuration object.
 * @returns {Function} The function returns an Express request handler.
 */
function healthHandler(config) {
  return (req, res) => {
    res.status(200).json({
      status: "ok",
      service: config.project.name,
      title: config.project.title,
      countryFocus: config.project.countryFocus,
      timestamp: new Date().toISOString()
    });
  };
}

/**
 * The function returns a metadata endpoint handler with non-sensitive runtime information.
 *
 * @param {object} config The application configuration object.
 * @returns {Function} The function returns an Express request handler.
 */
function metadataHandler(config) {
  return (req, res) => {
    res.status(200).json({
      project: config.project,
      fabric: {
        channelName: config.fabric.channelName,
        chaincodeName: config.fabric.chaincodeName,
        defaultOrganization: config.fabric.defaultOrganization
      },
      organizations: Object.values(config.organizations).map((organization) => ({
        key: organization.key,
        mspId: organization.mspId,
        organizationName: organization.organizationName,
        role: organization.role,
        location: organization.location
      }))
    });
  };
}

/**
 * The function mounts a route module when the module file exists.
 *
 * @param {object} app The Express application.
 * @param {string} mountPath The path where the router should be mounted.
 * @param {string} modulePath The router module path.
 * @param {object} dependencies The dependencies passed into router factories.
 * @returns {void} The function returns nothing after route mounting.
 */
function mountRoute(app, mountPath, modulePath, dependencies) {
  if (!fs.existsSync(modulePath)) {
    return;
  }

  const loadedModule = require(modulePath);
  const router =
    loadedModule && typeof loadedModule.createRouter === "function"
      ? loadedModule.createRouter(dependencies)
      : typeof loadedModule === "function" && !loadedModule.stack
        ? loadedModule(dependencies)
        : loadedModule;

  app.use(mountPath, router);
}

module.exports = {
  createApp,
  loadConfig
};