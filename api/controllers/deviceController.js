"use strict";

const {
  validateCreateDevicePayload,
  validateDeviceIdentifier
} = require("../utils/validation");

/**
 * Controller responsible for HTTP actions related to e-waste devices.
 */
class DeviceController {
  /**
   * Creates a controller with the required service dependencies.
   *
   * @param {object} dependencies Controller dependencies.
   * @param {object} dependencies.deviceService Service used for device operations.
   * @param {object} dependencies.logger Structured logger instance.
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
   * Handles POST /devices and registers a Malaysia-focused e-waste device.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async createDevice(req, res, next) {
    try {
      const payload = validateCreateDevicePayload(this.withRequestDefaults(req.body, req));
      const device = await this.deviceService.createDevice(payload, this.contextFromRequest(req));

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
   * Handles GET /devices and returns all registered e-waste devices.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async getAllDevices(req, res, next) {
    try {
      const devices = await this.deviceService.getAllDevices(this.contextFromRequest(req));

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
   * Handles GET /devices/:deviceId and returns one e-waste device.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async getDeviceById(req, res, next) {
    try {
      const deviceId = validateDeviceIdentifier(req.params.deviceId);
      const device = await this.deviceService.getDeviceById(deviceId, this.contextFromRequest(req));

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
   * Handles GET /devices/:deviceId/history and returns Fabric audit history.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async getDeviceHistory(req, res, next) {
    try {
      const deviceId = validateDeviceIdentifier(req.params.deviceId);
      const history = await this.deviceService.getDeviceHistory(deviceId, this.contextFromRequest(req));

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
   * Adds authenticated stakeholder defaults to request payloads when the client omits optional audit fields.
   *
   * @param {object} body Request body.
   * @param {object} req Express request object.
   * @returns {object} Normalized body with stakeholder defaults.
   */
  withRequestDefaults(body, req) {
    return {
      ...body,
      actorUserId: body.actorUserId || req.user.userId,
      location: body.location || this.locationFromUser(req),
      notes: body.notes || `Device was registered in Malaysia by ${req.user.organizationMsp}.`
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

  /**
   * Extracts a Malaysia facility object from the authenticated request principal.
   *
   * @param {object} req Express request object.
   * @returns {object} Malaysia location object.
   */
  locationFromUser(req) {
    const config = req.app.get("config");
    const organization = Object.values(config.organizations).find((entry) => entry.mspId === req.user.organizationMsp);

    return organization.location;
  }
}

/**
 * Creates a device controller instance.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {DeviceController} Device controller instance.
 */
function createDeviceController(dependencies) {
  return new DeviceController(dependencies);
}

module.exports = {
  DeviceController,
  createDeviceController
};