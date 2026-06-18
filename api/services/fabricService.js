"use strict";

const { getFabricNetworkManager } = require("../utils/fabric-network");

/**
 * Service wrapper around Hyperledger Fabric network operations.
 */
class FabricService {
  /**
   * Creates a Fabric service with configuration and logging dependencies.
   *
   * @param {object} dependencies Service dependencies.
   * @param {object} dependencies.config API configuration object.
   * @param {object} dependencies.logger Structured logger instance.
   * @param {object} dependencies.fabricNetworkManager Optional Fabric manager used by tests.
   */
  constructor({ config, logger, fabricNetworkManager } = {}) {
    this.config = config;
    this.logger = logger || console;
    this.fabricNetworkManager = fabricNetworkManager || getFabricNetworkManager(config, logger);
  }

  /**
   * Submits a state-changing chaincode transaction.
   *
   * @param {string} functionName Chaincode function name.
   * @param {Array<string>} args Chaincode arguments.
   * @param {object} context Request execution context.
   * @returns {Promise<string>} Raw Fabric response.
   */
  async submit(functionName, args, context = {}) {
    const options = this.toFabricOptions(context);

    return this.fabricNetworkManager.submitTransaction(functionName, args, options);
  }

  /**
   * Evaluates a read-only chaincode query.
   *
   * @param {string} functionName Chaincode function name.
   * @param {Array<string>} args Chaincode arguments.
   * @param {object} context Request execution context.
   * @returns {Promise<string>} Raw Fabric response.
   */
  async evaluate(functionName, args, context = {}) {
    const options = this.toFabricOptions(context);

    return this.fabricNetworkManager.evaluateTransaction(functionName, args, options);
  }

  /**
   * Converts API request context into Fabric manager options.
   *
   * @param {object} context Request execution context.
   * @returns {object} Fabric manager options.
   */
  toFabricOptions(context) {
    const organizationValue = context.organizationMsp || (this.config && this.config.fabric.defaultOrganization);
    const identity = context.identity || (this.config && this.config.fabric.defaultIdentity);

    return {
      organizationMsp: organizationValue,
      identity
    };
  }
}

/**
 * Creates a Fabric service instance.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {FabricService} Fabric service instance.
 */
function createFabricService(dependencies = {}) {
  return new FabricService(dependencies);
}

module.exports = {
  FabricService,
  createFabricService
};