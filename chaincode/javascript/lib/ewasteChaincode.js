"use strict";

const crypto = require("crypto");
const { Contract } = require("fabric-contract-api");

const DEVICE_PREFIX = "DEVICE";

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

const VALID_COMPLIANCE_REGIONS = new Set([
  "Malaysia-DOE",
  "Malaysia-Scheduled-Waste",
  "Malaysia-E-Waste",
  "Malaysia-ESG",
  "ASEAN-E-Waste"
]);

const VALID_DEVICE_STATUSES = new Set([
  "MANUFACTURED",
  "IN_COLLECTION",
  "IN_RECYCLING",
  "RECYCLED"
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

const ORGANIZATION_STATUS_MAP = {
  Org1MSP: "MANUFACTURED",
  Org2MSP: "IN_COLLECTION",
  Org3MSP: "IN_RECYCLING"
};

const VALID_TRANSFER_PATHS = {
  Org1MSP: ["Org2MSP"],
  Org2MSP: ["Org3MSP"],
  Org3MSP: []
};

const ORGANIZATION_LOCATIONS = {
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

/**
 * The contract manages Malaysia-focused e-waste device registration, custody transfer, provenance lookup, and recycling confirmation.
 */
class EwasteChaincode extends Contract {
  /**
   * The method initializes the ledger with Malaysia-focused sample assets for demonstration and test readiness.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @returns {Promise<string>} The method returns a JSON summary of initialized records.
   */
  async InitLedger(ctx) {
    const sampleDevices = [
      {
        deviceId: "DEV_MYINIT01",
        category: "Small IT and Telecommunication Equipment",
        manufacturer: "Samsung",
        model: "Galaxy Tab S8",
        serialNumber: "SN-MYINIT0001",
        weightKg: 0.58,
        productionDate: "2025-01-15",
        currentOwner: "Org1MSP",
        status: "MANUFACTURED",
        qrCode: "QR-DEV_MYINIT01",
        nfcTagId: "NFC-MYINIT0001A",
        hazardousMaterials: ["Lead", "Lithium Battery"],
        complianceRegion: "Malaysia-E-Waste",
        createdAt: "2025-01-16T09:00:00Z",
        updatedAt: "2025-01-16T09:00:00Z",
        metadata: {
          source: "malaysia-synthetic-generator",
          batchId: "MY-BATCH-20260428",
          dataQualityScore: 0.98
        }
      },
      {
        deviceId: "DEV_MYINIT02",
        category: "Screens and Monitors",
        manufacturer: "Dell",
        model: "UltraSharp Monitor",
        serialNumber: "SN-MYINIT0002",
        weightKg: 6.8,
        productionDate: "2024-11-02",
        currentOwner: "Org2MSP",
        status: "IN_COLLECTION",
        qrCode: "QR-DEV_MYINIT02",
        nfcTagId: "NFC-MYINIT0002B",
        hazardousMaterials: ["Lead", "Brominated Flame Retardants"],
        complianceRegion: "Malaysia-Scheduled-Waste",
        createdAt: "2024-11-04T08:20:00Z",
        updatedAt: "2024-11-12T13:40:00Z",
        metadata: {
          source: "malaysia-synthetic-generator",
          batchId: "MY-BATCH-20260428",
          dataQualityScore: 0.95
        }
      }
    ];

    const initialized = [];

    for (const device of sampleDevices) {
      const exists = await this.DeviceExists(ctx, device.deviceId);

      if (!exists) {
        const transaction = this._buildTransaction(ctx, {
          action: "CREATED",
          deviceId: device.deviceId,
          fromOwner: "SYSTEM",
          toOwner: device.currentOwner,
          statusBefore: "NONE",
          statusAfter: device.status,
          actorUserId: "USR_MYINIT01",
          location: ORGANIZATION_LOCATIONS[device.currentOwner],
          evidenceHash: "",
          notes: `Device was registered in Malaysia by ${device.currentOwner}.`
        });

        const ledgerDevice = {
          ...device,
          assetType: "E_WASTE_DEVICE",
          transactionHistory: [transaction]
        };

        await ctx.stub.putState(this._deviceKey(device.deviceId), Buffer.from(JSON.stringify(ledgerDevice)));
        initialized.push(device.deviceId);
      }
    }

    return JSON.stringify({
      initializedCount: initialized.length,
      initializedDeviceIds: initialized
    });
  }

  /**
   * The method registers a new Malaysia-focused e-waste device on the ledger.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The unique device identifier.
   * @param {string} category The e-waste category.
   * @param {string} manufacturer The globally recognized manufacturer name.
   * @param {string} model The device model.
   * @param {string} serialNumber The device serial number.
   * @param {string|number} weightKg The device weight in kilograms.
   * @param {string} productionDate The production date in YYYY-MM-DD format.
   * @param {string} qrCode The QR code linked to the device.
   * @param {string} nfcTagId The NFC tag linked to the device.
   * @param {string} hazardousMaterialsJson The JSON array of hazardous materials.
   * @param {string} complianceRegion The Malaysia-focused compliance context.
   * @param {string} metadataJson The JSON metadata object.
   * @param {string} actorUserId The actor user identifier.
   * @param {string} locationJson The JSON location object.
   * @param {string} evidenceHash The external evidence hash when available.
   * @param {string} notes The human-readable transaction note.
   * @returns {Promise<string>} The method returns the created device as JSON.
   */
  async CreateDevice(
    ctx,
    deviceId,
    category,
    manufacturer,
    model,
    serialNumber,
    weightKg,
    productionDate,
    qrCode,
    nfcTagId,
    hazardousMaterialsJson,
    complianceRegion,
    metadataJson = "{}",
    actorUserId = "",
    locationJson = "{}",
    evidenceHash = "",
    notes = ""
  ) {
    const clientMsp = this._getClientMsp(ctx);

    this._assertOrganization(clientMsp, "Org1MSP", "Only the Malaysia Producer Consortium can register new devices");
    this._assertDeviceDoesNotExistArgs(deviceId);
    this._assertString(category, "category");
    this._assertString(manufacturer, "manufacturer");
    this._assertString(model, "model");
    this._assertString(serialNumber, "serialNumber");
    this._assertString(productionDate, "productionDate");
    this._assertString(qrCode, "qrCode");
    this._assertString(nfcTagId, "nfcTagId");
    this._assertString(complianceRegion, "complianceRegion");

    const exists = await this.DeviceExists(ctx, deviceId);

    if (exists) {
      throw new Error(`Device ${deviceId} already exists`);
    }

    const parsedWeight = this._parsePositiveNumber(weightKg, "weightKg");
    const hazardousMaterials = this._parseJsonArray(hazardousMaterialsJson, "hazardousMaterials");
    const metadata = this._parseJsonObject(metadataJson, "metadata");
    const location = this._locationOrDefault(locationJson, clientMsp);

    this._validateDeviceInput({
      deviceId,
      category,
      manufacturer,
      model,
      serialNumber,
      weightKg: parsedWeight,
      productionDate,
      qrCode,
      nfcTagId,
      hazardousMaterials,
      complianceRegion,
      metadata
    });

    const timestamp = this._getTxTimestamp(ctx);
    const transaction = this._buildTransaction(ctx, {
      action: "CREATED",
      deviceId,
      fromOwner: "SYSTEM",
      toOwner: clientMsp,
      statusBefore: "NONE",
      statusAfter: "MANUFACTURED",
      actorUserId,
      location,
      evidenceHash,
      notes: notes || `Device was registered in Malaysia by ${clientMsp}.`
    });

    const device = {
      assetType: "E_WASTE_DEVICE",
      deviceId,
      category,
      manufacturer,
      model,
      serialNumber,
      weightKg: parsedWeight,
      productionDate,
      currentOwner: clientMsp,
      status: "MANUFACTURED",
      qrCode,
      nfcTagId,
      hazardousMaterials,
      complianceRegion,
      createdAt: timestamp,
      updatedAt: timestamp,
      metadata,
      transactionHistory: [transaction]
    };

    await ctx.stub.putState(this._deviceKey(deviceId), Buffer.from(JSON.stringify(device)));

    return JSON.stringify(device);
  }

  /**
   * The method transfers device custody from the current owner to the next valid organization in the Malaysia e-waste lifecycle.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The device identifier.
   * @param {string} newOwner The destination organization MSP.
   * @param {string} actorUserId The actor user identifier.
   * @param {string} locationJson The JSON location object.
   * @param {string} evidenceHash The external evidence hash when available.
   * @param {string} notes The human-readable transaction note.
   * @returns {Promise<string>} The method returns the updated device as JSON.
   */
  async TransferDevice(ctx, deviceId, newOwner, actorUserId = "", locationJson = "{}", evidenceHash = "", notes = "") {
    this._assertDeviceDoesNotExistArgs(deviceId);
    this._assertString(newOwner, "newOwner");

    const clientMsp = this._getClientMsp(ctx);
    const device = await this._readDevice(ctx, deviceId);
    const currentOwner = device.currentOwner;

    this._assertOrganization(clientMsp, currentOwner, `Only the current owner ${currentOwner} can transfer device ${deviceId}`);
    this._assertTransferAllowed(currentOwner, newOwner);
    this._assertStatus(device.status, "status");

    const statusAfter = ORGANIZATION_STATUS_MAP[newOwner];
    const location = this._locationOrDefault(locationJson, newOwner);
    const transaction = this._buildTransaction(ctx, {
      action: "TRANSFERRED",
      deviceId,
      fromOwner: currentOwner,
      toOwner: newOwner,
      statusBefore: device.status,
      statusAfter,
      actorUserId,
      location,
      evidenceHash,
      notes: notes || `Device custody was transferred in Malaysia from ${currentOwner} to ${newOwner}.`
    });

    device.currentOwner = newOwner;
    device.status = statusAfter;
    device.updatedAt = transaction.timestamp;
    device.transactionHistory.push(transaction);

    await ctx.stub.putState(this._deviceKey(deviceId), Buffer.from(JSON.stringify(device)));

    return JSON.stringify(device);
  }

  /**
   * The method returns the current ledger state for one e-waste device.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The device identifier.
   * @returns {Promise<string>} The method returns the device as JSON.
   */
  async QueryDevice(ctx, deviceId) {
    this._assertDeviceDoesNotExistArgs(deviceId);

    const device = await this._readDevice(ctx, deviceId);

    return JSON.stringify(device);
  }

  /**
   * The method returns all e-waste devices currently stored in the world state.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @returns {Promise<string>} The method returns all devices as a JSON array.
   */
  async QueryAllDevices(ctx) {
    const iterator = await ctx.stub.getStateByRange("", "");
    const records = await this._readIterator(iterator);

    const devices = records
      .filter((record) => record.key.startsWith(`${DEVICE_PREFIX}_`))
      .map((record) => record.value)
      .filter((value) => value && value.assetType === "E_WASTE_DEVICE");

    return JSON.stringify(devices);
  }

  /**
   * The method returns the complete Fabric history for one device key.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The device identifier.
   * @returns {Promise<string>} The method returns historical ledger versions as JSON.
   */
  async GetDeviceHistory(ctx, deviceId) {
    this._assertDeviceDoesNotExistArgs(deviceId);

    const exists = await this.DeviceExists(ctx, deviceId);

    if (!exists) {
      throw new Error(`Device ${deviceId} does not exist`);
    }

    const iterator = await ctx.stub.getHistoryForKey(this._deviceKey(deviceId));
    const history = [];

    while (true) {
      const result = await iterator.next();

      if (result.value) {
        const rawValue = result.value.value;
        const parsedValue = rawValue && rawValue.length > 0 ? JSON.parse(rawValue.toString("utf8")) : null;

        history.push({
          txId: result.value.tx_id,
          timestamp: this._timestampToIso(result.value.timestamp),
          isDelete: Boolean(result.value.is_delete),
          value: parsedValue
        });
      }

      if (result.done) {
        await iterator.close();
        break;
      }
    }

    return JSON.stringify(history);
  }

  /**
   * The method marks a device as recycled after it reaches a certified Malaysia recycling organization.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The device identifier.
   * @param {string} actorUserId The actor user identifier.
   * @param {string} locationJson The JSON location object.
   * @param {string} evidenceHash The external evidence hash when available.
   * @param {string} notes The human-readable transaction note.
   * @returns {Promise<string>} The method returns the updated recycled device as JSON.
   */
  async MarkAsRecycled(ctx, deviceId, actorUserId = "", locationJson = "{}", evidenceHash = "", notes = "") {
    this._assertDeviceDoesNotExistArgs(deviceId);

    const clientMsp = this._getClientMsp(ctx);
    const device = await this._readDevice(ctx, deviceId);

    this._assertOrganization(clientMsp, "Org3MSP", "Only the Penang Certified Recycling Facility can mark devices as recycled");

    if (device.currentOwner !== "Org3MSP") {
      throw new Error(`Device ${deviceId} must be owned by Org3MSP before it can be recycled`);
    }

    if (device.status !== "IN_RECYCLING") {
      throw new Error(`Device ${deviceId} must be IN_RECYCLING before it can be marked as RECYCLED`);
    }

    const location = this._locationOrDefault(locationJson, "Org3MSP");
    const transaction = this._buildTransaction(ctx, {
      action: "RECYCLED",
      deviceId,
      fromOwner: "Org3MSP",
      toOwner: "Org3MSP",
      statusBefore: device.status,
      statusAfter: "RECYCLED",
      actorUserId,
      location,
      evidenceHash,
      notes:
        notes ||
        "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
    });

    device.status = "RECYCLED";
    device.updatedAt = transaction.timestamp;
    device.transactionHistory.push(transaction);

    await ctx.stub.putState(this._deviceKey(deviceId), Buffer.from(JSON.stringify(device)));

    return JSON.stringify(device);
  }

  /**
   * The method checks whether a device exists in the ledger world state.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The device identifier.
   * @returns {Promise<boolean>} The method returns true when the device exists.
   */
  async DeviceExists(ctx, deviceId) {
    this._assertDeviceDoesNotExistArgs(deviceId);

    const buffer = await ctx.stub.getState(this._deviceKey(deviceId));

    return Boolean(buffer && buffer.length > 0);
  }

  /**
   * The method reads one device from ledger state and parses the stored JSON.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {string} deviceId The device identifier.
   * @returns {Promise<object>} The method returns the parsed device object.
   */
  async _readDevice(ctx, deviceId) {
    const buffer = await ctx.stub.getState(this._deviceKey(deviceId));

    if (!buffer || buffer.length === 0) {
      throw new Error(`Device ${deviceId} does not exist`);
    }

    return JSON.parse(buffer.toString("utf8"));
  }

  /**
   * The method creates the world-state key for a device.
   *
   * @param {string} deviceId The device identifier.
   * @returns {string} The method returns the prefixed world-state key.
   */
  _deviceKey(deviceId) {
    return `${DEVICE_PREFIX}_${deviceId}`;
  }

  /**
   * The method validates that a device identifier has been provided.
   *
   * @param {string} deviceId The device identifier.
   * @returns {void} The method returns nothing after validation.
   */
  _assertDeviceDoesNotExistArgs(deviceId) {
    this._assertString(deviceId, "deviceId");

    if (!/^DEV_[A-Z0-9]{6,12}$/.test(deviceId)) {
      throw new Error("deviceId must follow the pattern DEV_ followed by 6 to 12 uppercase letters or digits");
    }
  }

  /**
   * The method validates all static device attributes before ledger mutation.
   *
   * @param {object} device The device data being validated.
   * @returns {void} The method returns nothing after validation.
   */
  _validateDeviceInput(device) {
    if (!VALID_CATEGORIES.has(device.category)) {
      throw new Error(`Invalid category: ${device.category}`);
    }

    if (!VALID_MANUFACTURERS.has(device.manufacturer)) {
      throw new Error(`Invalid manufacturer: ${device.manufacturer}`);
    }

    if (!/^SN-[A-Z0-9]{8,14}$/.test(device.serialNumber)) {
      throw new Error("serialNumber must follow the pattern SN- followed by 8 to 14 uppercase letters or digits");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(device.productionDate)) {
      throw new Error("productionDate must use YYYY-MM-DD format");
    }

    if (device.qrCode !== `QR-${device.deviceId}`) {
      throw new Error("qrCode must equal QR- followed by the deviceId");
    }

    if (!/^NFC-[A-Z0-9]{10,16}$/.test(device.nfcTagId)) {
      throw new Error("nfcTagId must follow the pattern NFC- followed by 10 to 16 uppercase letters or digits");
    }

    for (const material of device.hazardousMaterials) {
      if (!VALID_HAZARDOUS_MATERIALS.has(material)) {
        throw new Error(`Invalid hazardous material: ${material}`);
      }
    }

    if (!VALID_COMPLIANCE_REGIONS.has(device.complianceRegion)) {
      throw new Error(`Invalid complianceRegion: ${device.complianceRegion}`);
    }

    if (device.metadata.source !== "malaysia-synthetic-generator") {
      throw new Error("metadata.source must be malaysia-synthetic-generator");
    }

    if (!/^MY-BATCH-[0-9]{8}$/.test(device.metadata.batchId)) {
      throw new Error("metadata.batchId must follow the pattern MY-BATCH-YYYYMMDD");
    }

    if (typeof device.metadata.dataQualityScore !== "number" || device.metadata.dataQualityScore < 0 || device.metadata.dataQualityScore > 1) {
      throw new Error("metadata.dataQualityScore must be a number between 0 and 1");
    }
  }

  /**
   * The method validates that a string value is present.
   *
   * @param {string} value The value being validated.
   * @param {string} fieldName The readable field name.
   * @returns {void} The method returns nothing after validation.
   */
  _assertString(value, fieldName) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`${fieldName} must be a non-empty string`);
    }
  }

  /**
   * The method validates that the signer belongs to the required organization.
   *
   * @param {string} actualMsp The signer MSP.
   * @param {string} expectedMsp The required MSP.
   * @param {string} message The error message used when validation fails.
   * @returns {void} The method returns nothing after validation.
   */
  _assertOrganization(actualMsp, expectedMsp, message) {
    if (actualMsp !== expectedMsp) {
      throw new Error(message);
    }
  }

  /**
   * The method validates that a device status is recognized.
   *
   * @param {string} status The status being validated.
   * @param {string} fieldName The readable field name.
   * @returns {void} The method returns nothing after validation.
   */
  _assertStatus(status, fieldName) {
    if (!VALID_DEVICE_STATUSES.has(status)) {
      throw new Error(`${fieldName} is invalid: ${status}`);
    }
  }

  /**
   * The method validates whether a custody transfer follows the approved Malaysia e-waste lifecycle path.
   *
   * @param {string} currentOwner The current owner MSP.
   * @param {string} newOwner The destination owner MSP.
   * @returns {void} The method returns nothing after validation.
   */
  _assertTransferAllowed(currentOwner, newOwner) {
    const allowedOwners = VALID_TRANSFER_PATHS[currentOwner] || [];

    if (!allowedOwners.includes(newOwner)) {
      throw new Error(`Transfer from ${currentOwner} to ${newOwner} is not allowed in the Malaysia e-waste lifecycle`);
    }
  }

  /**
   * The method parses a positive number from a Fabric string argument.
   *
   * @param {string|number} value The value being parsed.
   * @param {string} fieldName The readable field name.
   * @returns {number} The method returns the parsed positive number.
   */
  _parsePositiveNumber(value, fieldName) {
    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error(`${fieldName} must be a positive number`);
    }

    return parsed;
  }

  /**
   * The method parses and validates a JSON array from a Fabric string argument.
   *
   * @param {string} value The JSON array string.
   * @param {string} fieldName The readable field name.
   * @returns {Array} The method returns the parsed array.
   */
  _parseJsonArray(value, fieldName) {
    try {
      const parsed = JSON.parse(value);

      if (!Array.isArray(parsed)) {
        throw new Error(`${fieldName} must be a JSON array`);
      }

      return parsed;
    } catch (error) {
      throw new Error(`${fieldName} must be valid JSON array: ${error.message}`);
    }
  }

  /**
   * The method parses and validates a JSON object from a Fabric string argument.
   *
   * @param {string} value The JSON object string.
   * @param {string} fieldName The readable field name.
   * @returns {object} The method returns the parsed object.
   */
  _parseJsonObject(value, fieldName) {
    try {
      const parsed = JSON.parse(value);

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error(`${fieldName} must be a JSON object`);
      }

      return parsed;
    } catch (error) {
      throw new Error(`${fieldName} must be valid JSON object: ${error.message}`);
    }
  }

  /**
   * The method returns the provided location or the default Malaysia location for an organization.
   *
   * @param {string} locationJson The location JSON string.
   * @param {string} ownerMsp The organization MSP used for default location lookup.
   * @returns {object} The method returns a validated location object.
   */
  _locationOrDefault(locationJson, ownerMsp) {
    const parsed = this._parseJsonObject(locationJson, "location");

    if (Object.keys(parsed).length === 0) {
      return ORGANIZATION_LOCATIONS[ownerMsp];
    }

    this._validateMalaysiaLocation(parsed);

    return parsed;
  }

  /**
   * The method validates that a location belongs to Malaysia and contains required address fields.
   *
   * @param {object} location The location object being validated.
   * @returns {void} The method returns nothing after validation.
   */
  _validateMalaysiaLocation(location) {
    const requiredFields = ["country", "state", "city", "facility"];

    for (const field of requiredFields) {
      if (typeof location[field] !== "string" || location[field].trim().length === 0) {
        throw new Error(`location.${field} must be a non-empty string`);
      }
    }

    if (location.country !== "Malaysia") {
      throw new Error("location.country must be Malaysia");
    }
  }

  /**
   * The method builds a normalized lifecycle transaction entry.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @param {object} data The transaction data.
   * @returns {object} The method returns a normalized transaction object.
   */
  _buildTransaction(ctx, data) {
    const timestamp = this._getTxTimestamp(ctx);
    const evidenceHash = data.evidenceHash || this._hashPayload(data);

    return {
      transactionId: this._getTxId(ctx),
      deviceId: data.deviceId,
      action: data.action,
      fromOwner: data.fromOwner,
      toOwner: data.toOwner,
      statusBefore: data.statusBefore,
      statusAfter: data.statusAfter,
      timestamp,
      actorUserId: data.actorUserId || "USR_SYSTEM",
      location: data.location,
      evidenceHash,
      notes: data.notes
    };
  }

  /**
   * The method returns the MSP identifier of the transaction submitter.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @returns {string} The method returns the client MSP identifier.
   */
  _getClientMsp(ctx) {
    if (!ctx.clientIdentity || typeof ctx.clientIdentity.getMSPID !== "function") {
      throw new Error("Client identity is not available in the transaction context");
    }

    return ctx.clientIdentity.getMSPID();
  }

  /**
   * The method returns the Fabric transaction identifier.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @returns {string} The method returns the transaction identifier.
   */
  _getTxId(ctx) {
    if (ctx.stub && typeof ctx.stub.getTxID === "function") {
      return ctx.stub.getTxID();
    }

    return `TX_${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
  }

  /**
   * The method returns the transaction timestamp as an ISO-8601 string.
   *
   * @param {Context} ctx The Fabric transaction context.
   * @returns {string} The method returns the timestamp string.
   */
  _getTxTimestamp(ctx) {
    if (ctx.stub && typeof ctx.stub.getTxTimestamp === "function") {
      return this._timestampToIso(ctx.stub.getTxTimestamp());
    }

    return new Date().toISOString();
  }

  /**
   * The method converts Fabric timestamp shapes into ISO-8601 strings.
   *
   * @param {object|Date|string} timestamp The Fabric timestamp value.
   * @returns {string} The method returns the timestamp string.
   */
  _timestampToIso(timestamp) {
    if (!timestamp) {
      return new Date().toISOString();
    }

    if (timestamp instanceof Date) {
      return timestamp.toISOString();
    }

    if (typeof timestamp === "string") {
      return timestamp;
    }

    if (typeof timestamp.seconds === "number") {
      const milliseconds = timestamp.seconds * 1000 + Math.floor((timestamp.nanos || 0) / 1000000);
      return new Date(milliseconds).toISOString();
    }

    if (timestamp.seconds && typeof timestamp.seconds.low === "number") {
      const milliseconds = timestamp.seconds.low * 1000 + Math.floor((timestamp.nanos || 0) / 1000000);
      return new Date(milliseconds).toISOString();
    }

    return new Date().toISOString();
  }

  /**
   * The method hashes transaction evidence when no external evidence hash is provided.
   *
   * @param {object} payload The payload being hashed.
   * @returns {string} The method returns a SHA-256 hash.
   */
  _hashPayload(payload) {
    const encoded = JSON.stringify(payload, Object.keys(payload).sort());
    return crypto.createHash("sha256").update(encoded).digest("hex");
  }

  /**
   * The method reads all records from a Fabric iterator.
   *
   * @param {object} iterator The Fabric state iterator.
   * @returns {Promise<Array<object>>} The method returns parsed key-value records.
   */
  async _readIterator(iterator) {
    const records = [];

    while (true) {
      const result = await iterator.next();

      if (result.value) {
        records.push({
          key: result.value.key,
          value: JSON.parse(result.value.value.toString("utf8"))
        });
      }

      if (result.done) {
        await iterator.close();
        break;
      }
    }

    return records;
  }
}

module.exports = EwasteChaincode;