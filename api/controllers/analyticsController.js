"use strict";

/**
 * Controller responsible for blockchain dashboard analytics.
 */
class AnalyticsController {
  /**
   * Creates an analytics controller with required service dependencies.
   *
   * @param {object} dependencies Controller dependencies.
   * @param {object} dependencies.deviceService Service used for device queries.
   * @param {object} dependencies.logger Structured logger instance.
   */
  constructor({ deviceService, logger }) {
    this.deviceService = deviceService;
    this.logger = logger || console;

    this.getSummary = this.getSummary.bind(this);
  }

  /**
   * Handles GET /analytics/summary and returns dashboard-ready device metrics.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async getSummary(req, res, next) {
    try {
      const devices = await this.deviceService.getAllDevices(this.contextFromRequest(req));
      const summary = this.buildSummary(devices);

      res.status(200).json({
        success: true,
        data: summary,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Builds aggregate metrics from blockchain device records.
   *
   * @param {Array<object>} devices Registered device records.
   * @returns {object} Dashboard summary metrics.
   */
  buildSummary(devices) {
    const byStatus = {};
    const byCategory = {};
    const byManufacturer = {};
    const byOwner = {};
    let totalWeightKg = 0;

    for (const device of devices) {
      byStatus[device.status] = (byStatus[device.status] || 0) + 1;
      byCategory[device.category] = (byCategory[device.category] || 0) + 1;
      byManufacturer[device.manufacturer] = (byManufacturer[device.manufacturer] || 0) + 1;
      byOwner[device.currentOwner] = (byOwner[device.currentOwner] || 0) + 1;
      totalWeightKg += Number(device.weightKg || 0);
    }

    return {
      totalDevices: devices.length,
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      byStatus,
      byCategory,
      byManufacturer,
      byOwner,
      recycledDevices: byStatus.RECYCLED || 0,
      activeLifecycleDevices: devices.length - (byStatus.RECYCLED || 0),
      generatedAt: new Date().toISOString()
    };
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
 * Creates an analytics controller instance.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {AnalyticsController} Analytics controller instance.
 */
function createAnalyticsController(dependencies) {
  return new AnalyticsController(dependencies);
}

module.exports = {
  AnalyticsController,
  createAnalyticsController
};