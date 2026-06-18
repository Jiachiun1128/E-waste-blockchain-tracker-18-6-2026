"use strict";

const crypto = require("crypto");

/**
 * Service for centralized SQL baseline device operations.
 */
class BaselineDeviceService {
  /**
   * Creates a baseline device service.
   *
   * @param {object} dependencies Service dependencies.
   */
  constructor({ database, logger }) {
    this.database = database;
    this.logger = logger || console;
  }

  /**
   * Creates a device and its initial CREATED transaction in PostgreSQL.
   *
   * @param {object} payload Device registration payload.
   * @returns {Promise<object>} Created device record.
   */
  async createDevice(payload) {
    this.validateCreatePayload(payload);

    const now = new Date().toISOString();
    const transactionId = this.generateTransactionId();
    const evidenceHash = payload.evidenceHash || this.hashEvidence(payload.deviceId, transactionId, now);

    await this.database.withTransaction(async (client) => {
      await client.query(
        `INSERT INTO devices
         (device_id, category, manufacturer, model, serial_number, weight_kg, production_date,
          current_owner, status, qr_code, nfc_tag_id, hazardous_materials, compliance_region,
          created_at, updated_at, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'Org1MSP', 'MANUFACTURED', $8, $9, $10, $11, $12, $12, $13)`,
        [
          payload.deviceId,
          payload.category,
          payload.manufacturer,
          payload.model,
          payload.serialNumber,
          payload.weightKg,
          payload.productionDate,
          payload.qrCode,
          payload.nfcTagId,
          payload.hazardousMaterials,
          payload.complianceRegion,
          now,
          payload.metadata
        ]
      );

      await client.query(
        `INSERT INTO transactions
         (transaction_id, device_id, action, from_owner, to_owner, status_before, status_after,
          occurred_at, actor_user_id, country, state, city, facility, evidence_hash, notes)
         VALUES ($1, $2, 'CREATED', 'SYSTEM', 'Org1MSP', 'NONE', 'MANUFACTURED', $3, $4,
                 'Malaysia', 'Kuala Lumpur', 'Kuala Lumpur', 'Kuala Lumpur Producer Registration Hub', $5, $6)`,
        [
          transactionId,
          payload.deviceId,
          now,
          payload.actorUserId,
          evidenceHash,
          payload.notes || "Device was registered in Malaysia by Org1MSP."
        ]
      );
    });

    return this.getDeviceById(payload.deviceId);
  }

  /**
   * Returns all centralized baseline devices.
   *
   * @returns {Promise<Array<object>>} Device records.
   */
  async getAllDevices() {
    const result = await this.database.query("SELECT * FROM devices ORDER BY created_at DESC, device_id ASC");

    return result.rows.map(mapDeviceRow);
  }

  /**
   * Returns one centralized baseline device by identifier.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<object>} Device record.
   */
  async getDeviceById(deviceId) {
    this.validateDeviceId(deviceId);

    const result = await this.database.query("SELECT * FROM devices WHERE device_id = $1", [deviceId]);

    if (result.rowCount === 0) {
      const error = new Error(`Device ${deviceId} was not found in the centralized baseline`);
      error.statusCode = 404;
      throw error;
    }

    return mapDeviceRow(result.rows[0]);
  }

  /**
   * Returns chronological centralized baseline transaction history for one device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<Array<object>>} Transaction records.
   */
  async getDeviceHistory(deviceId) {
    this.validateDeviceId(deviceId);

    const result = await this.database.query(
      "SELECT * FROM transactions WHERE device_id = $1 ORDER BY occurred_at ASC, transaction_id ASC",
      [deviceId]
    );

    return result.rows.map(mapTransactionRow);
  }

  /**
   * Validates device creation payload.
   *
   * @param {object} payload Device payload.
   * @returns {void} Completes when payload is valid.
   */
  validateCreatePayload(payload) {
    this.validateDeviceId(payload.deviceId);

    const allowedManufacturers = new Set([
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

    if (!allowedManufacturers.has(payload.manufacturer)) {
      const error = new Error(`manufacturer is invalid: ${payload.manufacturer}`);
      error.statusCode = 400;
      throw error;
    }

    if (!Array.isArray(payload.hazardousMaterials)) {
      const error = new Error("hazardousMaterials must be an array");
      error.statusCode = 400;
      throw error;
    }
  }

  /**
   * Validates device identifier format.
   *
   * @param {string} deviceId Device identifier.
   * @returns {void} Completes when identifier is valid.
   */
  validateDeviceId(deviceId) {
    if (typeof deviceId !== "string" || !/^DEV_[A-Z0-9]{6,12}$/.test(deviceId)) {
      const error = new Error("deviceId must follow the pattern DEV_ followed by 6 to 12 uppercase letters or digits");
      error.statusCode = 400;
      throw error;
    }
  }

  /**
   * Creates a centralized baseline transaction identifier.
   *
   * @returns {string} Transaction identifier.
   */
  generateTransactionId() {
    return `TX_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  }

  /**
   * Hashes key event data to simulate evidence hashing in the centralized baseline.
   *
   * @param {string} deviceId Device identifier.
   * @param {string} transactionId Transaction identifier.
   * @param {string} timestamp Event timestamp.
   * @returns {string} SHA-256 evidence hash.
   */
  hashEvidence(deviceId, transactionId, timestamp) {
    return crypto.createHash("sha256").update(`${deviceId}:${transactionId}:${timestamp}`).digest("hex");
  }
}

/**
 * Converts a PostgreSQL device row into API response shape.
 *
 * @param {object} row PostgreSQL row.
 * @returns {object} API device object.
 */
function mapDeviceRow(row) {
  return {
    deviceId: row.device_id,
    category: row.category,
    manufacturer: row.manufacturer,
    model: row.model,
    serialNumber: row.serial_number,
    weightKg: Number(row.weight_kg),
    productionDate: row.production_date instanceof Date ? row.production_date.toISOString().slice(0, 10) : row.production_date,
    currentOwner: row.current_owner,
    status: row.status,
    qrCode: row.qr_code,
    nfcTagId: row.nfc_tag_id,
    hazardousMaterials: row.hazardous_materials,
    complianceRegion: row.compliance_region,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    metadata: row.metadata
  };
}

/**
 * Converts a PostgreSQL transaction row into API response shape.
 *
 * @param {object} row PostgreSQL row.
 * @returns {object} API transaction object.
 */
function mapTransactionRow(row) {
  return {
    transactionId: row.transaction_id,
    deviceId: row.device_id,
    action: row.action,
    fromOwner: row.from_owner,
    toOwner: row.to_owner,
    statusBefore: row.status_before,
    statusAfter: row.status_after,
    timestamp: toIso(row.occurred_at),
    actorUserId: row.actor_user_id,
    location: {
      country: row.country,
      state: row.state,
      city: row.city,
      facility: row.facility
    },
    evidenceHash: row.evidence_hash,
    notes: row.notes
  };
}

/**
 * Converts supported timestamp values to ISO strings.
 *
 * @param {*} value Timestamp value.
 * @returns {string} ISO timestamp string.
 */
function toIso(value) {
  return value instanceof Date ? value.toISOString() : value;
}

/**
 * Creates a centralized baseline device service.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {BaselineDeviceService} Device service instance.
 */
function createBaselineDeviceService(dependencies) {
  return new BaselineDeviceService(dependencies);
}

module.exports = {
  BaselineDeviceService,
  createBaselineDeviceService,
  mapDeviceRow,
  mapTransactionRow
};