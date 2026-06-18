"use strict";

const { validateDeviceIdentifier } = require("../utils/validation");

/**
 * Controller responsible for e-waste provenance and audit reporting.
 */
class AuditController {
  /**
   * Creates an audit controller with required service dependencies.
   *
   * @param {object} dependencies Controller dependencies.
   * @param {object} dependencies.auditService Service used for audit operations.
   * @param {object} dependencies.logger Structured logger instance.
   */
  constructor({ auditService, logger }) {
    this.auditService = auditService;
    this.logger = logger || console;

    this.getAuditReport = this.getAuditReport.bind(this);
  }

  /**
   * Handles GET /audit/:deviceId and returns a complete provenance report.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async getAuditReport(req, res, next) {
    try {
      const deviceId = validateDeviceIdentifier(req.params.deviceId);
      const report = await this.auditService.getAuditReport(deviceId, this.contextFromRequest(req));

      res.status(200).json({
        success: true,
        data: report,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Builds the service execution context from the authenticated request principal.
   *
   * @param {object} req Express request object.
   * @returns {object} Service context containing organization and identity details.
   */
  contextFromRequest(req) {
    return {
      requestId: req.requestId,
      organizationMsp: req.user.organizationMsp,
      organizationName: req.user.organizationName,
      organizationRole: req.user.role,
      identity: req.user.fabricIdentity,
      userId: req.user.userId,
      fullName: req.user.fullName,
      email: req.user.email
    };
  }
}

/**
 * Creates an audit controller instance.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {AuditController} Audit controller instance.
 */
function createAuditController(dependencies) {
  return new AuditController(dependencies);
}

module.exports = {
  AuditController,
  createAuditController
};