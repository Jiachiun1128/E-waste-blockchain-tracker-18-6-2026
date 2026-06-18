"use strict";

const http = require("http");
const { createApp } = require("./app");

/**
 * Converts runtime port input into a valid TCP port number.
 *
 * @param {string|number} value Port value from environment or default configuration.
 * @returns {number} Valid TCP port number.
 */
function normalizePort(value) {
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid baseline API port: ${value}`);
  }

  return port;
}

/**
 * Starts the centralized baseline API HTTP server.
 *
 * @returns {object} Started HTTP server instance.
 */
function startServer() {
  const app = createApp();
  const port = normalizePort(process.env.BASELINE_PORT || 3002);
  const host = process.env.BASELINE_HOST || "0.0.0.0";
  const server = http.createServer(app);

  server.listen(port, host, () => {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        message: "Centralized baseline API server started",
        host,
        port,
        countryFocus: "Malaysia"
      })
    );
  });

  server.on("error", (error) => {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "error",
        message: "Centralized baseline API server failed",
        error: error.message
      })
    );
    process.exit(1);
  });

  process.on("SIGINT", () => shutdown(server, "SIGINT"));
  process.on("SIGTERM", () => shutdown(server, "SIGTERM"));

  return server;
}

/**
 * Stops the HTTP server gracefully after receiving a termination signal.
 *
 * @param {object} server HTTP server instance.
 * @param {string} signal Received process signal.
 * @returns {void} Exits the process after shutdown.
 */
function shutdown(server, signal) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "info",
      message: "Centralized baseline API shutdown requested",
      signal
    })
  );

  server.close((error) => {
    if (error) {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          message: "Centralized baseline API shutdown failed",
          error: error.message
        })
      );
      process.exit(1);
    }

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        message: "Centralized baseline API server stopped",
        signal
      })
    );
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