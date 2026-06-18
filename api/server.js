"use strict";

const http = require("http");
const { createApp, loadConfig } = require("./app");
const { createLogger } = require("./utils/logger");

/**
 * The function normalizes and validates a TCP port value.
 *
 * @param {string|number} value The port value from configuration or environment variables.
 * @returns {number} The function returns a valid port number.
 */
function normalizePort(value) {
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid API port: ${value}`);
  }

  return port;
}

/**
 * The function starts the HTTP server and configures graceful shutdown handlers.
 *
 * @returns {http.Server} The function returns the started HTTP server.
 */
function startServer() {
  const config = loadConfig();
  const logger = createLogger(config.logging);
  const app = createApp({ config, logger });
  const port = normalizePort(config.api.port);
  const server = http.createServer(app);

  server.listen(port, config.api.host, () => {
    logger.info("Blockchain API server started", {
      host: config.api.host,
      port,
      service: config.project.name,
      countryFocus: config.project.countryFocus
    });
  });

  server.on("error", (error) => {
    logger.error("Blockchain API server failed", {
      message: error.message,
      stack: error.stack
    });
    process.exit(1);
  });

  process.on("SIGINT", () => shutdown(server, logger, "SIGINT"));
  process.on("SIGTERM", () => shutdown(server, logger, "SIGTERM"));

  return server;
}

/**
 * The function closes the HTTP server gracefully when the process receives a termination signal.
 *
 * @param {http.Server} server The HTTP server instance.
 * @param {object} logger The structured logger instance.
 * @param {string} signal The received process signal.
 * @returns {void} The function returns nothing after scheduling shutdown.
 */
function shutdown(server, logger, signal) {
  logger.info("Blockchain API shutdown requested", { signal });

  server.close((error) => {
    if (error) {
      logger.error("Blockchain API shutdown failed", {
        message: error.message,
        stack: error.stack
      });
      process.exit(1);
    }

    logger.info("Blockchain API server stopped", { signal });
    process.exit(0);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = {
  startServer,
  normalizePort
};