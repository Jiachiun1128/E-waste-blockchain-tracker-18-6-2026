"use strict";

/**
 * Controller for centralized baseline device endpoints.
 */
class BaselineDeviceController {
  /**
   * Creates a baseline device controller.
   *
   * @param {object} dependencies Controller dependencies.
   */
  constructor({ deviceService, logger }) {
    this.deviceService = deviceService;
    this.logger = logger || console;

    this.createDevice = this.createDevice.bind(this);
    this.getAllDevices = this.getAllDevices.bind(this);
    this.getDeviceById = this.getDeviceById.bind(this);
    this.getDeviceHistory = this.getDeviceHistory.bind(this);
  }

  /**
   * Handles device registration in the centralized baseline.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async createDevice(req, res, next) {
    try {
      const device = await this.deviceService.createDevice(this.withDefaults(req.body, req));

      res.status(201).json({
        success: true,
        data: device,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handles retrieval of all centralized baseline devices.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async getAllDevices(req, res, next) {
    try {
      const devices = await this.deviceService.getAllDevices();

      res.status(200).json({
        success: true,
        count: devices.length,
        data: devices,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handles retrieval of one centralized baseline device.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async getDeviceById(req, res, next) {
    try {
      const device = await this.deviceService.getDeviceById(req.params.deviceId);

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
   * Handles retrieval of centralized baseline history for one device.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after response delivery.
   */
  async getDeviceHistory(req, res, next) {
    try {
      const history = await this.deviceService.getDeviceHistory(req.params.deviceId);

      res.status(200).json({
        success: true,
        count: history.length,
        data: history,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Adds centralized baseline defaults from the authenticated request context.
   *
   * @param {object} body Request body.
   * @param {object} req Express request object.
   * @returns {object} Normalized device payload.
   */
  withDefaults(body, req) {
    return {
      ...body,
      actorUserId: body.actorUserId || req.user.userId
    };
  }
}

/**
 * Creates a centralized baseline device controller.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {BaselineDeviceController} Controller instance.
 */
function createBaselineDeviceController(dependencies) {
  return new BaselineDeviceController(dependencies);
}

module.exports = {
  BaselineDeviceController,
  createBaselineDeviceController
};