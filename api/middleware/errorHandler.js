"use strict";

const { ValidationError } = require("../utils/validation");

/**
 * The class represents an API error with an HTTP status code.
 */
class ApiError extends Error {
  /**
   * The constructor stores API error details.
   *
   * @param {number} statusCode The HTTP status code.
   * @param {string} message The human-readable error message.
   * @param {object} details The optional structured error details.
   */
  constructor(statusCode, message, details = {}) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * The middleware handles requests that do not match any route.
 *
 * @param {object} req The Express request object.
 * @param {object} res The Express response object.
 * @param {Function} next The Express next function.
 * @returns {void} The middleware passes a not-found error to the error handler.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} was not found`, {
    method: req.method,
    path: req.originalUrl
  }));
}

/**
 * The function creates the centralized Express error handler.
 *
 * @param {object} logger The structured logger instance.
 * @returns {Function} The function returns an Express error middleware.
 */
function errorHandler(logger) {
  return (error, req, res, _next) => {
    const normalized = normalizeError(error);
    const response = {
      success: false,
      error: {
        name: normalized.name,
        message: normalized.message,
        details: normalized.details
      },
      requestId: req.requestId
    };

    logger.error("API request failed", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: normalized.statusCode,
      message: normalized.message,
      stack: normalized.exposeStack ? error.stack : undefined
    });

    res.status(normalized.statusCode).json(response);
  };
}

/**
 * The function converts unknown errors into safe API error responses.
 *
 * @param {Error} error The original error.
 * @returns {object} The function returns a normalized error object.
 */
function normalizeError(error) {
  if (error instanceof ValidationError) {
    return {
      name: error.name,
      statusCode: error.statusCode,
      message: error.message,
      details: error.details || {},
      exposeStack: false
    };
  }

  if (error instanceof ApiError) {
    return {
      name: error.name,
      statusCode: error.statusCode,
      message: error.message,
      details: error.details || {},
      exposeStack: false
    };
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;

  return {
    name: error.name || "InternalServerError",
    statusCode,
    message: statusCode >= 500 ? "An internal server error occurred" : error.message,
    details: statusCode >= 500 ? {} : error.details || {},
    exposeStack: false
  };
}

module.exports = {
  ApiError,
  notFoundHandler,
  errorHandler,
  normalizeError
};