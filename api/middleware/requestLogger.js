"use strict";

const crypto = require("crypto");

/**
 * The function creates a request logger middleware.
 *
 * @param {object} logger The structured logger instance.
 * @returns {Function} The function returns an Express middleware.
 */
function createRequestLogger(logger) {
  return (req, res, next) => {
    const startTime = process.hrtime.bigint();
    const requestId = req.headers["x-request-id"] || crypto.randomUUID();

    req.requestId = requestId;
    res.setHeader("X-Request-ID", requestId);

    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startTime) / 1000000;

      logger.info("API request completed", {
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        ip: req.ip,
        userAgent: req.headers["user-agent"]
      });
    });

    next();
  };
}

module.exports = {
  createRequestLogger
};