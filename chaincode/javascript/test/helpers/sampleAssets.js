"use strict";

const malaysiaMetadata = {
  source: "malaysia-synthetic-generator",
  batchId: "MY-BATCH-20260428",
  dataQualityScore: 0.97
};

const malaysiaLocations = {
  Org1MSP: {
    country: "Malaysia",
    state: "Kuala Lumpur",
    city: "Kuala Lumpur",
    facility: "Kuala Lumpur Producer Registration Hub"
  },
  Org2MSP: {
    country: "Malaysia",
    state: "Selangor",
    city: "Shah Alam",
    facility: "Shah Alam E-Waste Collection Centre"
  },
  Org3MSP: {
    country: "Malaysia",
    state: "Penang",
    city: "Bayan Lepas",
    facility: "Bayan Lepas Certified Recycling Plant"
  },
  Org4MSP: {
    country: "Malaysia",
    state: "Putrajaya",
    city: "Putrajaya",
    facility: "Putrajaya Environmental Audit Office"
  }
};

const malaysiaTransfer = {
  actorUserId: "USR_MY002A",
  evidenceHash: "8a2bb7fd07f76795b3ec34668eb2fbf6743223cc89f4cf230db9b4edc67c513f",
  notes: "Device custody was transferred in Malaysia from Org1MSP to Org2MSP."
};

/**
 * The function returns the Malaysia location for a selected organization.
 *
 * @param {string} mspId The organization MSP identifier.
 * @returns {object} The function returns the matching Malaysia location.
 */
function malaysiaLocationFor(mspId) {
  return malaysiaLocations[mspId];
}

/**
 * The function returns complete chaincode arguments for a valid Samsung device registration.
 *
 * @returns {Array<string>} The function returns ordered arguments for CreateDevice.
 */
function createDeviceArgs() {
  return [
    "DEV_MY001A",
    "Small IT and Telecommunication Equipment",
    "Samsung",
    "Galaxy Tab S8",
    "SN-MY2026A001",
    "0.58",
    "2025-01-15",
    "QR-DEV_MY001A",
    "NFC-MY2026A001",
    JSON.stringify(["Lead", "Lithium Battery"]),
    "Malaysia-E-Waste",
    JSON.stringify(malaysiaMetadata),
    "USR_MY001A",
    JSON.stringify(malaysiaLocationFor("Org1MSP")),
    "260f735595d2afd52177a7eb06484f49d254f2b73160d8d251f16ce6375268fd",
    "Device was registered in Malaysia by Org1MSP."
  ];
}

/**
 * The function returns complete chaincode arguments with an invalid manufacturer.
 *
 * @returns {Array<string>} The function returns ordered arguments for CreateDevice.
 */
function invalidManufacturerDeviceArgs() {
  const args = createDeviceArgs();

  args[2] = "Malaysia Unknown Electronics";

  return args;
}

module.exports = {
  createDeviceArgs,
  invalidManufacturerDeviceArgs,
  malaysiaLocationFor,
  malaysiaLocations,
  malaysiaMetadata,
  malaysiaTransfer
};