#!/usr/bin/env node

const fs = require("fs/promises");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const DEFAULT_BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || process.env.API_URL || "http://localhost:3000";
const DATA_DIR = path.join(PROJECT_ROOT, "data", "processed");
const FALLBACK_DATA_DIR = path.join(PROJECT_ROOT, "data", "raw");

/**
 * The script seeds the blockchain API by registering Malaysia-focused devices and replaying lifecycle transactions.
 */
class BlockchainSeeder {
  /**
   * The constructor stores API and input file settings.
   *
   * @param {string} apiUrl The blockchain API base URL.
   */
  constructor(apiUrl) {
    this.apiUrl = apiUrl.replace(/\/$/, "");
    this.devicePath = path.join(DATA_DIR, "validated_devices.json");
    this.transactionPath = path.join(DATA_DIR, "validated_transactions.json");
  }

  /**
   * The method coordinates blockchain seeding from validated synthetic records.
   *
   * @returns {Promise<void>} The method resolves when all records are submitted.
   */
  async run() {
    const devices = await this.readJsonWithFallback(this.devicePath, path.join(FALLBACK_DATA_DIR, "synthetic_devices.json"));
    const transactions = await this.readJsonWithFallback(
      this.transactionPath,
      path.join(FALLBACK_DATA_DIR, "synthetic_transactions.json")
    );

    const transactionsByDevice = this.groupTransactionsByDevice(transactions);

    for (const device of devices) {
      const deviceTransactions = transactionsByDevice.get(device.deviceId) || [];
      await this.seedDeviceLifecycle(device, deviceTransactions);
    }

    console.log(`Submitted ${devices.length} Malaysia-focused device lifecycles to blockchain API`);
  }

  /**
   * The method registers a device and replays all transfer or recycle transactions in chronological order.
   *
   * @param {object} device The device record being seeded.
   * @param {Array<object>} transactions The lifecycle transactions for the device.
   * @returns {Promise<void>} The method resolves after the lifecycle is submitted.
   */
  async seedDeviceLifecycle(device, transactions) {
    const orderedTransactions = [...transactions].sort((left, right) => left.timestamp.localeCompare(right.timestamp));
    const createTransaction = orderedTransactions.find((transaction) => transaction.action === "CREATED");

    if (!createTransaction) {
      throw new Error(`Device ${device.deviceId} cannot be seeded without a CREATED transaction`);
    }

    await this.createDevice(device);

    for (const transaction of orderedTransactions) {
      if (transaction.action === "TRANSFERRED") {
        await this.transferDevice(transaction.deviceId, transaction.toOwner, transaction);
      }

      if (transaction.action === "RECYCLED") {
        await this.recycleDevice(transaction.deviceId, transaction);
      }
    }
  }

  /**
   * The method submits a device registration request to the blockchain API.
   *
   * @param {object} device The synthetic device record.
   * @returns {Promise<void>} The method resolves when the API accepts the request.
   */
  async createDevice(device) {
    await this.postJson("/devices", {
      deviceId: device.deviceId,
      category: device.category,
      manufacturer: device.manufacturer,
      model: device.model,
      serialNumber: device.serialNumber,
      weightKg: device.weightKg,
      productionDate: device.productionDate,
      qrCode: device.qrCode,
      nfcTagId: device.nfcTagId,
      hazardousMaterials: device.hazardousMaterials,
      complianceRegion: device.complianceRegion,
      metadata: device.metadata
    });
  }

  /**
   * The method submits a custody transfer request to the blockchain API.
   *
   * @param {string} deviceId The device identifier being transferred.
   * @param {string} newOwner The destination organization MSP.
   * @param {object} transaction The source synthetic transaction.
   * @returns {Promise<void>} The method resolves when the API accepts the request.
   */
  async transferDevice(deviceId, newOwner, transaction) {
    await this.postJson(`/devices/${encodeURIComponent(deviceId)}/transfer`, {
      newOwner,
      actorUserId: transaction.actorUserId,
      location: transaction.location,
      evidenceHash: transaction.evidenceHash,
      notes: transaction.notes
    });
  }

  /**
   * The method submits a recycle completion request to the blockchain API.
   *
   * @param {string} deviceId The device identifier being marked as recycled.
   * @param {object} transaction The source synthetic transaction.
   * @returns {Promise<void>} The method resolves when the API accepts the request.
   */
  async recycleDevice(deviceId, transaction) {
    await this.postJson(`/devices/${encodeURIComponent(deviceId)}/recycle`, {
      actorUserId: transaction.actorUserId,
      location: transaction.location,
      evidenceHash: transaction.evidenceHash,
      notes: transaction.notes
    });
  }

  /**
   * The method groups lifecycle transactions by device identifier.
   *
   * @param {Array<object>} transactions The transaction records being grouped.
   * @returns {Map<string, Array<object>>} The method returns grouped transactions.
   */
  groupTransactionsByDevice(transactions) {
    const grouped = new Map();

    for (const transaction of transactions) {
      if (!grouped.has(transaction.deviceId)) {
        grouped.set(transaction.deviceId, []);
      }

      grouped.get(transaction.deviceId).push(transaction);
    }

    return grouped;
  }

  /**
   * The method reads a JSON file and falls back to a raw generated file when a validated file is missing.
   *
   * @param {string} preferredPath The preferred validated JSON path.
   * @param {string} fallbackPath The fallback raw JSON path.
   * @returns {Promise<Array<object>>} The method returns parsed JSON records.
   */
  async readJsonWithFallback(preferredPath, fallbackPath) {
    const selectedPath = (await this.fileExists(preferredPath)) ? preferredPath : fallbackPath;
    const content = await fs.readFile(selectedPath, "utf8");
    const records = JSON.parse(content);

    if (!Array.isArray(records)) {
      throw new Error(`Seed file must contain a JSON array: ${selectedPath}`);
    }

    return records;
  }

  /**
   * The method checks whether a file exists.
   *
   * @param {string} filePath The file path being checked.
   * @returns {Promise<boolean>} The method returns true when the file exists.
   */
  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * The method posts a JSON payload to the blockchain API.
   *
   * @param {string} endpoint The API endpoint path.
   * @param {object} payload The request payload.
   * @returns {Promise<void>} The method resolves when the API accepts the request.
   */
  async postJson(endpoint, payload) {
    const response = await fetch(`${this.apiUrl}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Blockchain seed request failed for ${endpoint}: ${response.status} ${body}`);
    }
  }
}

/**
 * The function starts the blockchain seeding process.
 *
 * @returns {Promise<void>} The function resolves when seeding completes.
 */
async function main() {
  const seeder = new BlockchainSeeder(DEFAULT_BLOCKCHAIN_API_URL);
  await seeder.run();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});