"use strict";

const EwasteChaincode = require("./lib/ewasteChaincode");

/**
 * The module exports the chaincode contracts that Hyperledger Fabric loads at runtime.
 */
module.exports.contracts = [EwasteChaincode];