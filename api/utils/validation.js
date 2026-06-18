"use strict";

const VALID_CATEGORIES = new Set([
  "Temperature Exchange Equipment",
  "Screens and Monitors",
  "Lamps",
  "Large Equipment",
  "Small Equipment",
  "Small IT and Telecommunication Equipment"
]);

const VALID_MANUFACTURERS = new Set([
  "Apple",
  "Samsung",
  "Sony",
  "Panasonic",
  "Dell",
  "HP",
  "Lenovo",
  "Huawei",
  "LG",
  "Microsoft",
  "Philips",
  "Canon",
  "Epson",
  "Acer",
  "ASUS"
]);

const VALID_HAZARDOUS_MATERIALS = new Set([
  "Lead",
  "Mercury",
  "Cadmium",
  "Chromium",
  "Brominated Flame Retardants",
  "Lithium Battery",
  "Nickel",
  "Copper",
  "None"
]);

const VALID_COMPLIANCE_REGIONS = new Set([
  "Malaysia-DOE",
  "Malaysia-Scheduled-Waste",
  "Malaysia-E-Waste",
  "Malaysia-ESG",
  "ASEAN-E-Waste"
]);

const VALID_ORGANIZATION_MSPS = new Set(["Org1MSP", "Org2MSP", "Org3MSP", "Org4MSP"]);

/**
 * The class represents a validation error that can be safely returned to API clients.
 */
class ValidationError extends Error {
  /**
   * The constructor stores validation error details.
   *
   * @param {string} message The validation failure message.
   * @param {object} details The optional structured validation details.
   */
  constructor(message, details = {}) {
    super(message);
    this.name = "ValidationError";
    this.statusCode = 400;
    this.details = details;
  }
}

/**
 * The function validates a non-empty string field.
 *
 * @param {object} payload The payload being validated.
 * @param {string} fieldName The required field name.
 * @returns {string} The function returns the trimmed string value.
 */
function requireString(payload, fieldName) {
  const value = payload[fieldName];

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError(`${fieldName} must be a non-empty string`, { fieldName });
  }

  return value.trim();
}

/**
 * The function validates an optional string field.
 *
 * @param {object} payload The payload being validated.
 * @param {string} fieldName The optional field name.
 * @returns {string} The function returns the trimmed string value or an empty string.
 */
function optionalString(payload, fieldName) {
  const value = payload[fieldName];

  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value !== "string") {
    throw new ValidationError(`${fieldName} must be a string when provided`, { fieldName });
  }

  return value.trim();
}

/**
 * The function validates a positive numeric field.
 *
 * @param {object} payload The payload being validated.
 * @param {string} fieldName The required field name.
 * @returns {number} The function returns the parsed positive number.
 */
function requirePositiveNumber(payload, fieldName) {
  const value = Number(payload[fieldName]);

  if (!Number.isFinite(value) || value <= 0) {
    throw new ValidationError(`${fieldName} must be a positive number`, { fieldName });
  }

  return value;
}

/**
 * The function validates that a value exists in an allowed set.
 *
 * @param {string} value The value being validated.
 * @param {Set<string>} allowedValues The allowed values.
 * @param {string} fieldName The readable field name.
 * @returns {string} The function returns the validated value.
 */
function requireAllowedValue(value, allowedValues, fieldName) {
  if (!allowedValues.has(value)) {
    throw new ValidationError(`${fieldName} is invalid: ${value}`, {
      fieldName,
      allowedValues: Array.from(allowedValues)
    });
  }

  return value;
}

/**
 * The function validates that a value is a plain object.
 *
 * @param {*} value The value being validated.
 * @param {string} fieldName The readable field name.
 * @returns {object} The function returns the validated object.
 */
function requireObject(value, fieldName) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ValidationError(`${fieldName} must be an object`, { fieldName });
  }

  return value;
}

/**
 * The function validates a Malaysia-focused e-waste device creation payload.
 *
 * @param {object} payload The request body being validated.
 * @returns {object} The function returns a normalized device creation payload.
 */
function validateCreateDevicePayload(payload) {
  const normalized = {
    deviceId: requireString(payload, "deviceId"),
    category: requireAllowedValue(requireString(payload, "category"), VALID_CATEGORIES, "category"),
    manufacturer: requireAllowedValue(requireString(payload, "manufacturer"), VALID_MANUFACTURERS, "manufacturer"),
    model: requireString(payload, "model"),
    serialNumber: requireString(payload, "serialNumber"),
    weightKg: requirePositiveNumber(payload, "weightKg"),
    productionDate: requireString(payload, "productionDate"),
    qrCode: requireString(payload, "qrCode"),
    nfcTagId: requireString(payload, "nfcTagId"),
    hazardousMaterials: validateHazardousMaterials(payload.hazardousMaterials),
    complianceRegion: requireAllowedValue(requireString(payload, "complianceRegion"), VALID_COMPLIANCE_REGIONS, "complianceRegion"),
    metadata: validateMetadata(payload.metadata),
    actorUserId: optionalString(payload, "actorUserId"),
    location: validateMalaysiaLocation(payload.location || {}),
    evidenceHash: optionalEvidenceHash(payload, "evidenceHash"),
    notes: optionalString(payload, "notes")
  };

  validateDeviceIdentifier(normalized.deviceId);
  validateSerialNumber(normalized.serialNumber);
  validateProductionDate(normalized.productionDate);
  validateQrCode(normalized.qrCode, normalized.deviceId);
  validateNfcTag(normalized.nfcTagId);

  return normalized;
}

/**
 * The function validates a device transfer payload.
 *
 * @param {object} payload The request body being validated.
 * @returns {object} The function returns a normalized transfer payload.
 */
function validateTransferPayload(payload) {
  const normalized = {
    newOwner: requireAllowedValue(requireString(payload, "newOwner"), VALID_ORGANIZATION_MSPS, "newOwner"),
    actorUserId: optionalString(payload, "actorUserId"),
    location: validateMalaysiaLocation(payload.location || {}),
    evidenceHash: optionalEvidenceHash(payload, "evidenceHash"),
    notes: optionalString(payload, "notes")
  };

  return normalized;
}

/**
 * The function validates a recycle completion payload.
 *
 * @param {object} payload The request body being validated.
 * @returns {object} The function returns a normalized recycle payload.
 */
function validateRecyclePayload(payload) {
  return {
    actorUserId: optionalString(payload, "actorUserId"),
    location: validateMalaysiaLocation(payload.location || {}),
    evidenceHash: optionalEvidenceHash(payload, "evidenceHash"),
    notes: optionalString(payload, "notes")
  };
}

/**
 * The function validates a device identifier from route parameters.
 *
 * @param {string} deviceId The device identifier being validated.
 * @returns {string} The function returns the validated device identifier.
 */
function validateDeviceIdentifier(deviceId) {
  if (typeof deviceId !== "string" || !/^DEV_[A-Z0-9]{6,12}$/.test(deviceId)) {
    throw new ValidationError("deviceId must follow the pattern DEV_ followed by 6 to 12 uppercase letters or digits", {
      fieldName: "deviceId"
    });
  }

  return deviceId;
}

/**
 * The function validates a synthetic serial number.
 *
 * @param {string} serialNumber The serial number being validated.
 * @returns {string} The function returns the validated serial number.
 */
function validateSerialNumber(serialNumber) {
  if (!/^SN-[A-Z0-9]{8,14}$/.test(serialNumber)) {
    throw new ValidationError("serialNumber must follow the pattern SN- followed by 8 to 14 uppercase letters or digits", {
      fieldName: "serialNumber"
    });
  }

  return serialNumber;
}

/**
 * The function validates a date value using YYYY-MM-DD format.
 *
 * @param {string} productionDate The date being validated.
 * @returns {string} The function returns the validated production date.
 */
function validateProductionDate(productionDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(productionDate)) {
    throw new ValidationError("productionDate must use YYYY-MM-DD format", {
      fieldName: "productionDate"
    });
  }

  const parsed = new Date(`${productionDate}T00:00:00Z`);

  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError("productionDate must be a valid calendar date", {
      fieldName: "productionDate"
    });
  }

  return productionDate;
}

/**
 * The function validates that the QR code matches the device identifier.
 *
 * @param {string} qrCode The QR code value.
 * @param {string} deviceId The device identifier.
 * @returns {string} The function returns the validated QR code.
 */
function validateQrCode(qrCode, deviceId) {
  if (qrCode !== `QR-${deviceId}`) {
    throw new ValidationError("qrCode must equal QR- followed by the deviceId", {
      fieldName: "qrCode"
    });
  }

  return qrCode;
}

/**
 * The function validates a synthetic NFC tag identifier.
 *
 * @param {string} nfcTagId The NFC tag identifier.
 * @returns {string} The function returns the validated NFC tag identifier.
 */
function validateNfcTag(nfcTagId) {
  if (!/^NFC-[A-Z0-9]{10,16}$/.test(nfcTagId)) {
    throw new ValidationError("nfcTagId must follow the pattern NFC- followed by 10 to 16 uppercase letters or digits", {
      fieldName: "nfcTagId"
    });
  }

  return nfcTagId;
}

/**
 * The function validates hazardous material values.
 *
 * @param {*} materials The hazardous materials array.
 * @returns {Array<string>} The function returns the validated hazardous materials.
 */
function validateHazardousMaterials(materials) {
  if (!Array.isArray(materials)) {
    throw new ValidationError("hazardousMaterials must be an array", {
      fieldName: "hazardousMaterials"
    });
  }

  const uniqueMaterials = [...new Set(materials)];

  for (const material of uniqueMaterials) {
    requireAllowedValue(material, VALID_HAZARDOUS_MATERIALS, "hazardousMaterials");
  }

  return uniqueMaterials;
}

/**
 * The function validates the metadata object attached to a synthetic device.
 *
 * @param {*} metadata The metadata object.
 * @returns {object} The function returns the validated metadata object.
 */
function validateMetadata(metadata) {
  const normalized = requireObject(metadata, "metadata");

  if (normalized.source !== "malaysia-synthetic-generator") {
    throw new ValidationError("metadata.source must be malaysia-synthetic-generator", {
      fieldName: "metadata.source"
    });
  }

  if (!/^MY-BATCH-[0-9]{8}$/.test(normalized.batchId || "")) {
    throw new ValidationError("metadata.batchId must follow the pattern MY-BATCH-YYYYMMDD", {
      fieldName: "metadata.batchId"
    });
  }

  if (typeof normalized.dataQualityScore !== "number" || normalized.dataQualityScore < 0 || normalized.dataQualityScore > 1) {
    throw new ValidationError("metadata.dataQualityScore must be a number between 0 and 1", {
      fieldName: "metadata.dataQualityScore"
    });
  }

  return normalized;
}

/**
 * The function validates a Malaysia location object.
 *
 * @param {*} location The location value.
 * @returns {object} The function returns the validated Malaysia location object.
 */
function validateMalaysiaLocation(location) {
  const normalized = requireObject(location, "location");
  const requiredFields = ["country", "state", "city", "facility"];

  for (const fieldName of requiredFields) {
    if (typeof normalized[fieldName] !== "string" || normalized[fieldName].trim().length === 0) {
      throw new ValidationError(`location.${fieldName} must be a non-empty string`, {
        fieldName: `location.${fieldName}`
      });
    }
  }

  if (normalized.country !== "Malaysia") {
    throw new ValidationError("location.country must be Malaysia", {
      fieldName: "location.country"
    });
  }

  return {
    country: normalized.country.trim(),
    state: normalized.state.trim(),
    city: normalized.city.trim(),
    facility: normalized.facility.trim()
  };
}

/**
 * The function validates an optional SHA-256 evidence hash.
 *
 * @param {object} payload The payload being validated.
 * @param {string} fieldName The hash field name.
 * @returns {string} The function returns the validated hash or an empty string.
 */
function optionalEvidenceHash(payload, fieldName) {
  const value = optionalString(payload, fieldName);

  if (!value) {
    return "";
  }

  if (!/^[a-f0-9]{64}$/.test(value)) {
    throw new ValidationError(`${fieldName} must be a lowercase SHA-256 hash`, {
      fieldName
    });
  }

  return value;
}

/**
 * The function converts a normalized create-device payload into chaincode arguments.
 *
 * @param {object} payload The normalized device payload.
 * @returns {Array<string>} The function returns ordered chaincode arguments.
 */
function createDeviceToChaincodeArgs(payload) {
  return [
    payload.deviceId,
    payload.category,
    payload.manufacturer,
    payload.model,
    payload.serialNumber,
    String(payload.weightKg),
    payload.productionDate,
    payload.qrCode,
    payload.nfcTagId,
    JSON.stringify(payload.hazardousMaterials),
    payload.complianceRegion,
    JSON.stringify(payload.metadata),
    payload.actorUserId,
    JSON.stringify(payload.location),
    payload.evidenceHash,
    payload.notes
  ];
}

/**
 * The function converts a normalized transfer payload into chaincode arguments.
 *
 * @param {string} deviceId The device identifier.
 * @param {object} payload The normalized transfer payload.
 * @returns {Array<string>} The function returns ordered chaincode arguments.
 */
function transferToChaincodeArgs(deviceId, payload) {
  return [
    deviceId,
    payload.newOwner,
    payload.actorUserId,
    JSON.stringify(payload.location),
    payload.evidenceHash,
    payload.notes
  ];
}

/**
 * The function converts a normalized recycle payload into chaincode arguments.
 *
 * @param {string} deviceId The device identifier.
 * @param {object} payload The normalized recycle payload.
 * @returns {Array<string>} The function returns ordered chaincode arguments.
 */
function recycleToChaincodeArgs(deviceId, payload) {
  return [
    deviceId,
    payload.actorUserId,
    JSON.stringify(payload.location),
    payload.evidenceHash,
    payload.notes
  ];
}

module.exports = {
  ValidationError,
  validateCreateDevicePayload,
  validateTransferPayload,
  validateRecyclePayload,
  validateDeviceIdentifier,
  validateMalaysiaLocation,
  createDeviceToChaincodeArgs,
  transferToChaincodeArgs,
  recycleToChaincodeArgs
};