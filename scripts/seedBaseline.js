#!/usr/bin/env node

const fs = require("fs/promises");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const DEFAULT_BASELINE_API_URL = process.env.BASELINE_API_URL || "http://localhost:3002";
const DATA_DIR = path.join(PROJECT_ROOT, "data", "processed");
const FALLBACK_DATA_DIR = path.join(PROJECT_ROOT, "data", "raw");

/**
 * The script seeds the centralized baseline API with validated Malaysia-focused synthetic records.
 */
class BaselineSeeder {
  /**
   * The constructor stores API and file path settings used during seeding.
   *
   * @param {string} apiUrl The centralized baseline API base URL.
   */
  constructor(apiUrl) {
    this.apiUrl = apiUrl.replace(/\/$/, "");
    this.devicePath = path.join(DATA_DIR, "validated_devices.json");
    this.transactionPath = path.join(DATA_DIR, "validated_transactions.json");
    this.userPath = path.join(DATA_DIR, "validated_users.json");
  }

  /**
   * The method coordinates user, device, and transaction seeding.
   *
   * @returns {Promise<void>} The method resolves when all seed requests complete.
   */
  async run() {
    const users = await this.readJsonWithFallback(this.userPath, path.join(FALLBACK_DATA_DIR, "synthetic_users.json"));
    const devices = await this.readJsonWithFallback(this.devicePath, path.join(FALLBACK_DATA_DIR, "synthetic_devices.json"));
    const transactions = await this.readJsonWithFallback(
      this.transactionPath,
      path.join(FALLBACK_DATA_DIR, "synthetic_transactions.json")
    );

    await this.postJson("/seed/users", users);
    await this.postJson("/seed/devices", devices);
    await this.postJson("/seed/transactions", transactions);

    console.log(`Seeded ${users.length} Malaysia-focused users into centralized baseline`);
    console.log(`Seeded ${devices.length} Malaysia-focused devices into centralized baseline`);
    console.log(`Seeded ${transactions.length} Malaysia-focused transactions into centralized baseline`);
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
   * The method posts a JSON payload to the centralized baseline API.
   *
   * @param {string} endpoint The API endpoint path.
   * @param {Array<object>} payload The records being submitted.
   * @returns {Promise<void>} The method resolves when the API accepts the payload.
   */
  async postJson(endpoint, payload) {
    const response = await fetch(`${this.apiUrl}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ records: payload })
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Baseline seed request failed for ${endpoint}: ${response.status} ${body}`);
    }
  }
}

/**
 * The function starts the centralized baseline seeding process.
 *
 * @returns {Promise<void>} The function resolves when seeding completes.
 */
async function main() {
  const seeder = new BaselineSeeder(DEFAULT_BASELINE_API_URL);
  await seeder.run();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});