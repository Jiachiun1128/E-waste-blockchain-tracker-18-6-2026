"use strict";

const { ApiError } = require("./errorHandler");

/**
 * The function creates authentication middleware for API token based stakeholder context.
 *
 * @param {object} securityConfig The security configuration object.
 * @returns {Function} The function returns an Express middleware.
 */
function createAuthMiddleware(securityConfig) {
  const publicPaths = new Set(securityConfig.publicPaths || []);
  const apiTokens = securityConfig.apiTokens || {};
  const authRequired = Boolean(securityConfig.authRequired);

  return (req, _res, next) => {
    if (publicPaths.has(req.path)) {
      next();
      return;
    }

    const token = extractToken(req);
    const principal = token ? apiTokens[token] : null;

    if (!principal && authRequired) {
      next(new ApiError(401, "A valid API token is required", {
        acceptedHeaders: ["Authorization: Bearer <token>", "X-API-Token: <token>"]
      }));
      return;
    }

    req.user =
      principal ||
      {
        userId: "USR_MYAPI001",
        fullName: "Aiman Hakim",
        email: "aiman.hakim.2026@gmail.com",
        role: "PRODUCER",
        organizationMsp: "Org1MSP",
        organizationName: "Malaysia Producer Consortium",
        fabricIdentity: "appUser-org1"
      };

    next();
  };
}

/**
 * The function extracts an API token from supported request headers.
 *
 * @param {object} req The Express request object.
 * @returns {string} The function returns the extracted token or an empty string.
 */
function extractToken(req) {
  const directToken = req.headers["x-api-token"];

  if (typeof directToken === "string" && directToken.trim()) {
    return directToken.trim();
  }

  const authorization = req.headers.authorization || "";

  if (authorization.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim();
  }

  return "";
}

/**
 * The middleware factory restricts route access to selected roles.
 *
 * @param {Array<string>} allowedRoles The allowed application roles.
 * @returns {Function} The function returns an Express authorization middleware.
 */
function requireRole(allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      next(new ApiError(403, "The authenticated stakeholder role is not allowed to perform this action", {
        allowedRoles,
        actualRole: req.user ? req.user.role : "UNAUTHENTICATED"
      }));
      return;
    }

    next();
  };
}

/**
 * The middleware factory restricts route access to selected organization MSP identifiers.
 *
 * @param {Array<string>} allowedMsps The allowed organization MSP identifiers.
 * @returns {Function} The function returns an Express authorization middleware.
 */
function requireOrganization(allowedMsps) {
  return (req, _res, next) => {
    if (!req.user || !allowedMsps.includes(req.user.organizationMsp)) {
      next(new ApiError(403, "The authenticated organization is not allowed to perform this action", {
        allowedMsps,
        actualMsp: req.user ? req.user.organizationMsp : "UNAUTHENTICATED"
      }));
      return;
    }

    next();
  };
}

module.exports = {
  createAuthMiddleware,
  extractToken,
  requireRole,
  requireOrganization
};