"use strict";

const {
  createDeviceToChaincodeArgs
} = require("../utils/validation");

/**
 * Service responsible for device registration and device queries.
 */
class DeviceService {
  /**
   * Creates a device service with Fabric access.
   *
   * @param {object} dependencies Service dependencies.
   * @param {object} dependencies.fabricService Fabric service wrapper.
   * @param {object} dependencies.logger Structured logger instance.
   */
  constructor({ fabricService, logger }) {
    this.fabricService = fabricService;
    this.logger = logger || console;
  }

  /**
   * Registers a device on the e-waste chaincode.
   *
   * @param {object} payload Normalized device payload.
   * @param {object} context Request execution context.
   * @returns {Promise<object>} Created device record.
   */
  async createDevice(payload, context) {
    const args = createDeviceToChaincodeArgs(payload);
    const result = await this.fabricService.submit("CreateDevice", args, context);

    return this.parseJson(result, "CreateDevice");
  }

  /**
   * Returns all e-waste devices from the blockchain world state.
   *
   * @param {object} context Request execution context.
   * @returns {Promise<Array<object>>} Device records.
   */
  async getAllDevices(context) {
    const result = await this.fabricService.evaluate("QueryAllDevices", [], context);
    const parsed = this.parseJson(result, "QueryAllDevices");

    return Array.isArray(parsed) ? parsed : [];
  }

  /**
   * Returns one e-waste device by identifier.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} context Request execution context.
   * @returns {Promise<object>} Device record.
   */
  async getDeviceById(deviceId, context) {
    const result = await this.fabricService.evaluate("QueryDevice", [deviceId], context);

    return this.parseJson(result, "QueryDevice");
  }

  /**
   * Returns Fabric history for one e-waste device.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} context Request execution context.
   * @returns {Promise<Array<object>>} Device history records.
   */
  async getDeviceHistory(deviceId, context) {
    const result = await this.fabricService.evaluate("GetDeviceHistory", [deviceId], context);
    const parsed = this.parseJson(result, "GetDeviceHistory");

    return Array.isArray(parsed) ? parsed : [];
  }

  /**
   * Parses a JSON response returned by chaincode.
   *
   * @param {string} value Raw chaincode response.
   * @param {string} operation Chaincode operation name.
   * @returns {*} Parsed JSON value.
   */
  parseJson(value, operation) {
    try {
      return value ? JSON.parse(value) : null;
    } catch (error) {
      throw new Error(`Unable to parse Fabric response for ${operation}: ${error.message}`);
    }
  }
}

/**
 * Creates a device service instance.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {DeviceService} Device service instance.
 */
function createDeviceService(dependencies) {
  return new DeviceService(dependencies);
}

module.exports = {
  DeviceService,
  createDeviceService
};