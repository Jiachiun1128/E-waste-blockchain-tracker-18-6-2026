"use strict";

const { MockStub } = require("./mockStub");

/**
 * The mock client identity exposes the MSP identifier used by access-control tests.
 */
class MockClientIdentity {
  /**
   * The constructor stores the initial MSP identifier.
   *
   * @param {string} mspId The MSP identifier used by the mock client identity.
   */
  constructor(mspId) {
    this.mspId = mspId;
  }

  /**
   * The method returns the MSP identifier of the simulated transaction submitter.
   *
   * @returns {string} The method returns the current MSP identifier.
   */
  getMSPID() {
    return this.mspId;
  }

  /**
   * The method updates the MSP identifier for later simulated transactions.
   *
   * @param {string} mspId The new MSP identifier.
   * @returns {void} The method returns nothing after updating the MSP.
   */
  setMSPID(mspId) {
    this.mspId = mspId;
  }
}

/**
 * The mock context provides the Fabric properties needed by the contract.
 */
class MockContext {
  /**
   * The constructor creates a mock stub and mock client identity.
   *
   * @param {string} mspId The initial MSP identifier.
   */
  constructor(mspId) {
    this.stub = new MockStub();
    this.clientIdentity = new MockClientIdentity(mspId);
  }

  /**
   * The method updates the simulated transaction submitter organization.
   *
   * @param {string} mspId The new MSP identifier.
   * @returns {void} The method returns nothing after updating the identity.
   */
  setClientMsp(mspId) {
    this.clientIdentity.setMSPID(mspId);
  }
}

/**
 * The function creates a mock Fabric context with a selected MSP identity.
 *
 * @param {string} mspId The MSP identifier used by the mock context.
 * @returns {MockContext} The function returns a mock Fabric transaction context.
 */
function createMockContext(mspId = "Org1MSP") {
  return new MockContext(mspId);
}

module.exports = {
  MockContext,
  MockClientIdentity,
  createMockContext
};