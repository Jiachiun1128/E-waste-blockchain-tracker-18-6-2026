"use strict";

const {
  transferToChaincodeArgs,
  recycleToChaincodeArgs
} = require("../utils/validation");

/**
 * Service responsible for custody transfer and recycling operations.
 */
class TransferService {
  /**
   * Creates a transfer service with Fabric access.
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
   * Transfers an e-waste device to the next valid organization.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} payload Normalized transfer payload.
   * @param {object} context Request execution context.
   * @returns {Promise<object>} Updated device record.
   */
  async transferDevice(deviceId, payload, context) {
    const args = transferToChaincodeArgs(deviceId, payload);
    const result = await this.fabricService.submit("TransferDevice", args, context);

    return this.parseJson(result, "TransferDevice");
  }

  /**
   * Marks an e-waste device as recycled at the certified Malaysia recycling facility.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} payload Normalized recycle payload.
   * @param {object} context Request execution context.
   * @returns {Promise<object>} Updated device record.
   */
  async recycleDevice(deviceId, payload, context) {
    const args = recycleToChaincodeArgs(deviceId, payload);
    const result = await this.fabricService.submit("MarkAsRecycled", args, context);

    return this.parseJson(result, "MarkAsRecycled");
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
 * Creates a transfer service instance.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {TransferService} Transfer service instance.
 */
function createTransferService(dependencies) {
  return new TransferService(dependencies);
}

module.exports = {
  TransferService,
  createTransferService
};