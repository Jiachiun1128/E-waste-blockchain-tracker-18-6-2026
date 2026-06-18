"use strict";

const fs = require("fs");
const path = require("path");
const { Gateway } = require("fabric-network");
const { createWalletManager } = require("./wallet");

const CONFIG_PATH = path.join(__dirname, "..", "config.json");

/**
 * The class manages Hyperledger Fabric gateway connections and chaincode transactions.
 */
class FabricNetworkManager {
  /**
   * The constructor stores API configuration and initializes the connection cache.
   *
   * @param {object} config The API configuration object.
   * @param {object} logger The structured logger instance.
   */
  constructor(config = loadConfig(), logger = console) {
    this.config = config;
    this.logger = logger;
    this.connectionCache = new Map();
  }

  /**
   * The method creates or reuses a Fabric network connection for an organization identity.
   *
   * @param {object} options The connection options.
   * @returns {Promise<object>} The method returns Fabric gateway, network, and contract objects.
   */
  async connect(options = {}) {
    const organizationKey = this.resolveOrganizationKey(options.organizationKey || options.organizationMsp);
    const organization = this.getOrganization(organizationKey);
    const identity = options.identity || organization.identity || this.config.fabric.defaultIdentity;
    const cacheKey = `${organizationKey}:${identity}`;

    if (this.connectionCache.has(cacheKey)) {
      return this.connectionCache.get(cacheKey);
    }

    const connectionProfile = this.loadConnectionProfile(organization.connectionProfile);
    const walletManager = createWalletManager(organization.walletPath || this.config.fabric.walletPath);
    const wallet = await walletManager.getWallet();
    const existingIdentity = await wallet.get(identity);

    if (!existingIdentity) {
      throw new Error(`Fabric identity ${identity} does not exist in wallet ${organization.walletPath}`);
    }

    const gateway = new Gateway();

    await gateway.connect(connectionProfile, {
      wallet,
      identity,
      discovery: this.config.fabric.discovery
    });

    const network = await gateway.getNetwork(this.config.fabric.channelName);
    const contract = network.getContract(this.config.fabric.chaincodeName);
    const connection = {
      gateway,
      network,
      contract,
      organizationKey,
      organization,
      identity
    };

    this.connectionCache.set(cacheKey, connection);

    return connection;
  }

  /**
   * The method submits a transaction to the e-waste chaincode.
   *
   * @param {string} functionName The chaincode function name.
   * @param {Array<string>} args The chaincode string arguments.
   * @param {object} options The connection options.
   * @returns {Promise<string>} The method returns the transaction response as a string.
   */
  async submitTransaction(functionName, args = [], options = {}) {
    const connection = await this.connect(options);
    const transactionArgs = this.normalizeArgs(args);

    this.logger.info("Submitting Fabric transaction", {
      functionName,
      organizationMsp: connection.organization.mspId,
      identity: connection.identity
    });

    const buffer = await connection.contract.submitTransaction(functionName, ...transactionArgs);

    return this.bufferToString(buffer);
  }

  /**
   * The method evaluates a read-only transaction on the e-waste chaincode.
   *
   * @param {string} functionName The chaincode function name.
   * @param {Array<string>} args The chaincode string arguments.
   * @param {object} options The connection options.
   * @returns {Promise<string>} The method returns the query response as a string.
   */
  async evaluateTransaction(functionName, args = [], options = {}) {
    const connection = await this.connect(options);
    const transactionArgs = this.normalizeArgs(args);

    this.logger.debug("Evaluating Fabric transaction", {
      functionName,
      organizationMsp: connection.organization.mspId,
      identity: connection.identity
    });

    const buffer = await connection.contract.evaluateTransaction(functionName, ...transactionArgs);

    return this.bufferToString(buffer);
  }

  /**
   * The method disconnects one cached gateway or all cached gateways.
   *
   * @param {string} cacheKey The optional cache key to disconnect.
   * @returns {void} The method returns nothing after disconnecting gateways.
   */
  disconnect(cacheKey = "") {
    if (cacheKey && this.connectionCache.has(cacheKey)) {
      this.connectionCache.get(cacheKey).gateway.disconnect();
      this.connectionCache.delete(cacheKey);
      return;
    }

    for (const connection of this.connectionCache.values()) {
      connection.gateway.disconnect();
    }

    this.connectionCache.clear();
  }

  /**
   * The method returns the organization configuration for a key.
   *
   * @param {string} organizationKey The organization key.
   * @returns {object} The method returns the organization configuration object.
   */
  getOrganization(organizationKey) {
    const organization = this.config.organizations[organizationKey];

    if (!organization) {
      throw new Error(`Unknown Fabric organization key: ${organizationKey}`);
    }

    return organization;
  }

  /**
   * The method resolves an organization key from either a key or an MSP identifier.
   *
   * @param {string} organizationValue The organization key or MSP identifier.
   * @returns {string} The method returns the resolved organization key.
   */
  resolveOrganizationKey(organizationValue) {
    const selected = organizationValue || this.config.fabric.defaultOrganization;

    if (this.config.organizations[selected]) {
      return selected;
    }

    const matchedEntry = Object.entries(this.config.organizations).find(([, organization]) => organization.mspId === selected);

    if (!matchedEntry) {
      throw new Error(`Unable to resolve Fabric organization from value: ${selected}`);
    }

    return matchedEntry[0];
  }

  /**
   * The method loads a Fabric connection profile from disk.
   *
   * @param {string} connectionProfilePath The connection profile path.
   * @returns {object} The method returns the parsed connection profile.
   */
  loadConnectionProfile(connectionProfilePath) {
    const resolvedPath = path.resolve(connectionProfilePath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Fabric connection profile does not exist: ${resolvedPath}`);
    }

    return JSON.parse(fs.readFileSync(resolvedPath, "utf8"));
  }

  /**
   * The method converts transaction arguments into strings accepted by Fabric.
   *
   * @param {Array<*>} args The transaction arguments.
   * @returns {Array<string>} The method returns normalized string arguments.
   */
  normalizeArgs(args) {
    return args.map((arg) => {
      if (arg === undefined || arg === null) {
        return "";
      }

      if (typeof arg === "string") {
        return arg;
      }

      return JSON.stringify(arg);
    });
  }

  /**
   * The method converts a Fabric response buffer into a string.
   *
   * @param {Buffer} buffer The Fabric response buffer.
   * @returns {string} The method returns the response string.
   */
  bufferToString(buffer) {
    if (!buffer || buffer.length === 0) {
      return "";
    }

    return buffer.toString("utf8");
  }
}

/**
 * The function reads API configuration from disk.
 *
 * @returns {object} The function returns the parsed API configuration.
 */
function loadConfig() {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
}

let singletonManager = null;

/**
 * The function returns the shared Fabric network manager instance.
 *
 * @param {object} config The optional API configuration object.
 * @param {object} logger The optional logger instance.
 * @returns {FabricNetworkManager} The function returns the shared manager instance.
 */
function getFabricNetworkManager(config, logger) {
  if (!singletonManager) {
    singletonManager = new FabricNetworkManager(config || loadConfig(), logger || console);
  }

  return singletonManager;
}

/**
 * The function connects to the Fabric network for compatibility with assignment starter code.
 *
 * @param {object} options The connection options.
 * @returns {Promise<object>} The function returns Fabric gateway, network, and contract objects.
 */
async function connectToNetwork(options = {}) {
  return getFabricNetworkManager().connect(options);
}

/**
 * The function submits a chaincode transaction for compatibility with assignment starter code.
 *
 * @param {object} network The connected network object returned by connectToNetwork.
 * @param {string} functionName The chaincode function name.
 * @param {...string} args The chaincode arguments.
 * @returns {Promise<string>} The function returns the Fabric response string.
 */
async function invokeChaincode(network, functionName, ...args) {
  const buffer = await network.contract.submitTransaction(functionName, ...args);

  return buffer ? buffer.toString("utf8") : "";
}

/**
 * The function evaluates a chaincode query for compatibility with assignment starter code.
 *
 * @param {object} network The connected network object returned by connectToNetwork.
 * @param {string} functionName The chaincode function name.
 * @param {...string} args The chaincode arguments.
 * @returns {Promise<string>} The function returns the Fabric response string.
 */
async function queryChaincode(network, functionName, ...args) {
  const buffer = await network.contract.evaluateTransaction(functionName, ...args);

  return buffer ? buffer.toString("utf8") : "";
}

module.exports = {
  FabricNetworkManager,
  getFabricNetworkManager,
  connectToNetwork,
  invokeChaincode,
  queryChaincode
};