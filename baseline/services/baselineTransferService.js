"use strict";

const crypto = require("crypto");
const { mapDeviceRow } = require("./baselineDeviceService");

const NEXT_STATUS_BY_OWNER = {
  Org2MSP: "IN_COLLECTION",
  Org3MSP: "IN_RECYCLING"
};

const LOCATION_BY_OWNER = {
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
  }
};

/**
 * Service for centralized SQL baseline custody and recycling operations.
 */
class BaselineTransferService {
  /**
   * Creates a baseline transfer service.
   *
   * @param {object} dependencies Service dependencies.
   */
  constructor({ database, deviceService, logger }) {
    this.database = database;
    this.deviceService = deviceService;
    this.logger = logger || console;
  }

  /**
   * Transfers custody for a centralized baseline device.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} payload Transfer payload.
   * @returns {Promise<object>} Updated device record.
   */
  async transferDevice(deviceId, payload) {
    this.deviceService.validateDeviceId(deviceId);
    this.validateTransferPayload(payload);

    const existing = await this.deviceService.getDeviceById(deviceId);
    this.assertAllowedTransfer(existing.currentOwner, payload.newOwner);

    const statusAfter = NEXT_STATUS_BY_OWNER[payload.newOwner];
    const timestamp = new Date().toISOString();
    const location = payload.location || LOCATION_BY_OWNER[payload.newOwner];
    const transactionId = this.generateTransactionId();
    const evidenceHash = payload.evidenceHash || this.hashEvidence(deviceId, transactionId, timestamp);

    await this.database.withTransaction(async (client) => {
      await client.query(
        "UPDATE devices SET current_owner = $1, status = $2, updated_at = $3 WHERE device_id = $4",
        [payload.newOwner, statusAfter, timestamp, deviceId]
      );

      await client.query(
        `INSERT INTO transactions
         (transaction_id, device_id, action, from_owner, to_owner, status_before, status_after,
          occurred_at, actor_user_id, country, state, city, facility, evidence_hash, notes)
         VALUES ($1, $2, 'TRANSFERRED', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          transactionId,
          deviceId,
          existing.currentOwner,
          payload.newOwner,
          existing.status,
          statusAfter,
          timestamp,
          payload.actorUserId,
          location.country,
          location.state,
          location.city,
          location.facility,
          evidenceHash,
          payload.notes || `Device custody was transferred in Malaysia from ${existing.currentOwner} to ${payload.newOwner}.`
        ]
      );
    });

    return this.deviceService.getDeviceById(deviceId);
  }

  /**
   * Marks a centralized baseline device as recycled.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} payload Recycling payload.
   * @returns {Promise<object>} Updated device record.
   */
  async recycleDevice(deviceId, payload) {
    this.deviceService.validateDeviceId(deviceId);

    const existing = await this.deviceService.getDeviceById(deviceId);

    if (existing.currentOwner !== "Org3MSP" || existing.status !== "IN_RECYCLING") {
      const error = new Error(`Device ${deviceId} must be owned by Org3MSP and have status IN_RECYCLING before recycling`);
      error.statusCode = 409;
      throw error;
    }

    const timestamp = new Date().toISOString();
    const location = payload.location || LOCATION_BY_OWNER.Org3MSP;
    const transactionId = this.generateTransactionId();
    const evidenceHash = payload.evidenceHash || this.hashEvidence(deviceId, transactionId, timestamp);

    await this.database.withTransaction(async (client) => {
      await client.query("UPDATE devices SET status = 'RECYCLED', updated_at = $1 WHERE device_id = $2", [
        timestamp,
        deviceId
      ]);

      await client.query(
        `INSERT INTO transactions
         (transaction_id, device_id, action, from_owner, to_owner, status_before, status_after,
          occurred_at, actor_user_id, country, state, city, facility, evidence_hash, notes)
         VALUES ($1, $2, 'RECYCLED', 'Org3MSP', 'Org3MSP', $3, 'RECYCLED', $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          transactionId,
          deviceId,
          existing.status,
          timestamp,
          payload.actorUserId,
          location.country,
          location.state,
          location.city,
          location.facility,
          evidenceHash,
          payload.notes ||
            "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
        ]
      );
    });

    const result = await this.database.query("SELECT * FROM devices WHERE device_id = $1", [deviceId]);

    return mapDeviceRow(result.rows[0]);
  }

  /**
   * Validates transfer payload values.
   *
   * @param {object} payload Transfer payload.
   * @returns {void} Completes when payload is valid.
   */
  validateTransferPayload(payload) {
    if (!["Org2MSP", "Org3MSP"].includes(payload.newOwner)) {
      const error = new Error(`newOwner is invalid: ${payload.newOwner}`);
      error.statusCode = 400;
      throw error;
    }

    if (!payload.actorUserId) {
      const error = new Error("actorUserId is required");
      error.statusCode = 400;
      throw error;
    }
  }

  /**
   * Validates lifecycle transfer rules for the centralized baseline.
   *
   * @param {string} currentOwner Current organization MSP.
   * @param {string} newOwner Destination organization MSP.
   * @returns {void} Completes when transfer is valid.
   */
  assertAllowedTransfer(currentOwner, newOwner) {
    const allowed = {
      Org1MSP: ["Org2MSP"],
      Org2MSP: ["Org3MSP"],
      Org3MSP: []
    };

    if (!allowed[currentOwner] || !allowed[currentOwner].includes(newOwner)) {
      const error = new Error(`Transfer from ${currentOwner} to ${newOwner} is not allowed in the Malaysia baseline lifecycle`);
      error.statusCode = 409;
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
   * Hashes key event data to simulate centralized evidence hashing.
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
 * Creates a centralized baseline transfer service.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {BaselineTransferService} Transfer service instance.
 */
function createBaselineTransferService(dependencies) {
  return new BaselineTransferService(dependencies);
}

module.exports = {
  BaselineTransferService,
  createBaselineTransferService
};