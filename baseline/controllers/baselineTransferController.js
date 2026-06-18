"use strict";

/**
 * Controller for centralized baseline custody transfer endpoints.
 */
class BaselineTransferController {
  /**
   * Creates a baseline transfer controller.
   *
   * @param {object} dependencies Controller dependencies.
   */
  constructor({ transferService, logger }) {
    this.transferService = transferService;
    this.logger = logger || console;

    this.transferDevice = this.transferDevice.bind(this);
    this.recycleDevice = this.recycleDevice.bind(this);
  }

  /**
   * Handles centralized baseline custody transfer.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async transferDevice(req, res, next) {
    try {
      const device = await this.transferService.transferDevice(req.params.deviceId, this.withDefaults(req.body, req));

      res.status(200).json({
        success: true,
        data: device,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handles centralized baseline recycling confirmation.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async recycleDevice(req, res, next) {
    try {
      const device = await this.transferService.recycleDevice(req.params.deviceId, this.withDefaults(req.body, req));

      res.status(200).json({
        success: true,
        data: device,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Adds actor information from the request context when omitted.
   *
   * @param {object} body Request body.
   * @param {object} req Express request object.
   * @returns {object} Normalized transfer payload.
   */
  withDefaults(body, req) {
    return {
      ...body,
      actorUserId: body.actorUserId || req.user.userId
    };
  }
}

/**
 * Creates a centralized baseline transfer controller.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {BaselineTransferController} Controller instance.
 */
function createBaselineTransferController(dependencies) {
  return new BaselineTransferController(dependencies);
}

module.exports = {
  BaselineTransferController,
  createBaselineTransferController
};