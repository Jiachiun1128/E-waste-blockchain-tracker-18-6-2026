"use strict";

const {
  validateDeviceIdentifier,
  validateTransferPayload,
  validateRecyclePayload
} = require("../utils/validation");

/**
 * Controller responsible for custody transfer and recycling HTTP actions.
 */
class TransferController {
  /**
   * Creates a transfer controller with required service dependencies.
   *
   * @param {object} dependencies Controller dependencies.
   * @param {object} dependencies.transferService Service used for transfer operations.
   * @param {object} dependencies.logger Structured logger instance.
   */
  constructor({ transferService, logger }) {
    this.transferService = transferService;
    this.logger = logger || console;

    this.transferDevice = this.transferDevice.bind(this);
    this.recycleDevice = this.recycleDevice.bind(this);
  }

  /**
   * Handles POST /devices/:deviceId/transfer and moves custody to the next valid organization.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async transferDevice(req, res, next) {
    try {
      const deviceId = validateDeviceIdentifier(req.params.deviceId);
      const payload = validateTransferPayload(this.withTransferDefaults(req.body, req));
      const device = await this.transferService.transferDevice(deviceId, payload, this.contextFromRequest(req));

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
   * Handles POST /devices/:deviceId/recycle and confirms recycling completion at the certified facility.
   *
   * @param {object} req Express request object.
   * @param {object} res Express response object.
   * @param {Function} next Express next middleware function.
   * @returns {Promise<void>} Resolves after the response is sent.
   */
  async recycleDevice(req, res, next) {
    try {
      const deviceId = validateDeviceIdentifier(req.params.deviceId);
      const payload = validateRecyclePayload(this.withRecycleDefaults(req.body, req));
      const device = await this.transferService.recycleDevice(deviceId, payload, this.contextFromRequest(req));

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
   * Adds authenticated stakeholder defaults to transfer requests.
   *
   * @param {object} body Request body.
   * @param {object} req Express request object.
   * @returns {object} Normalized transfer body.
   */
  withTransferDefaults(body, req) {
    return {
      ...body,
      actorUserId: body.actorUserId || req.user.userId,
      location: body.location || this.locationForMsp(body.newOwner, req),
      notes: body.notes || `Device custody was transferred in Malaysia from ${req.user.organizationMsp} to ${body.newOwner}.`
    };
  }

  /**
   * Adds authenticated stakeholder defaults to recycle requests.
   *
   * @param {object} body Request body.
   * @param {object} req Express request object.
   * @returns {object} Normalized recycle body.
   */
  withRecycleDefaults(body, req) {
    return {
      ...body,
      actorUserId: body.actorUserId || req.user.userId,
      location: body.location || this.locationForMsp("Org3MSP", req),
      notes:
        body.notes ||
        "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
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
   * Resolves a Malaysia facility object from an organization MSP identifier.
   *
   * @param {string} organizationMsp Organization MSP identifier.
   * @param {object} req Express request object.
   * @returns {object} Malaysia location object.
   */
  locationForMsp(organizationMsp, req) {
    const config = req.app.get("config");
    const organization = Object.values(config.organizations).find((entry) => entry.mspId === organizationMsp);

    return organization.location;
  }
}

/**
 * Creates a transfer controller instance.
 *
 * @param {object} dependencies Controller dependencies.
 * @returns {TransferController} Transfer controller instance.
 */
function createTransferController(dependencies) {
  return new TransferController(dependencies);
}

module.exports = {
  TransferController,
  createTransferController
};