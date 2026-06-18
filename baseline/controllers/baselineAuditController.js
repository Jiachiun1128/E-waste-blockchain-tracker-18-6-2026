"use strict";

/**
 * Controller for centralized baseline audit endpoints.
 */
class BaselineAuditController {
  /**
   * Creates a baseline audit controller.
   *
   * @param {object} dependencies Controller dependencies.
   */
  constructor({ auditService, logger }) {
    this.auditService = auditService;
    this.logger = logger || console;

    this.getAuditReport = this.getAuditReport.bind(this);
  }

  /**
   * Handles centralized baseline provenance report retrieval.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async getAuditReport(req, res, next) {
    try {
      const report = await this.auditService.getAuditReport(req.params.deviceId, {
        requestId: req.requestId,
        userId: req.user.userId,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        organizationMsp: req.user.organizationMsp,
        organizationName: req.user.organizationName
      });

      res.status(200).json({
        success: true,
        data: report,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
}

/**
 * Creates a centralized baseline audit controller.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {BaselineAuditController} Controller instance.
 */
function createBaselineAuditController(dependencies) {
  return new BaselineAuditController(dependencies);
}

module.exports = {
  BaselineAuditController,
  createBaselineAuditController
};