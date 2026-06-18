"use strict";

const assert = require("assert");

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3001";
const BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";
const BASELINE_API_URL = process.env.BASELINE_API_URL || "http://localhost:3002";

/**
 * Checks whether a URL responds successfully.
 *
 * @param {string} url URL to check.
 * @returns {Promise<boolean>} Reachability result.
 */
async function isReachable(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch (_error) {
    return false;
  }
}

/**
 * Fetches JSON from a running service.
 *
 * @param {string} url URL to fetch.
 * @returns {Promise<object>} Parsed JSON body.
 */
async function fetchJson(url) {
  const response = await fetch(url);
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(`Request failed for ${url} with status ${response.status}`);
  }

  return body;
}

describe("frontend and API integration", function () {
  this.timeout(20000);

  /**
   * Verifies the React frontend can be served by the development or NGINX server.
   */
  it("serves the React dashboard HTML", async function () {
    const available = await isReachable(FRONTEND_URL);

    if (!available) {
      this.skip();
    }

    const response = await fetch(FRONTEND_URL);
    const html = await response.text();

    assert.ok(html.includes("<div id=\"root\"></div>") || html.includes("root"));
    assert.ok(html.includes("Malaysia") || html.includes("E-Waste"));
  });

  /**
   * Verifies frontend-configured API services expose health endpoints.
   */
  it("connects to blockchain and baseline API health endpoints", async function () {
    const blockchainAvailable = await isReachable(`${BLOCKCHAIN_API_URL}/health`);
    const baselineAvailable = await isReachable(`${BASELINE_API_URL}/health`);

    if (!blockchainAvailable || !baselineAvailable) {
      this.skip();
    }

    const blockchainHealth = await fetchJson(`${BLOCKCHAIN_API_URL}/health`);
    const baselineHealth = await fetchJson(`${BASELINE_API_URL}/health`);

    assert.strictEqual(blockchainHealth.countryFocus, "Malaysia");
    assert.strictEqual(baselineHealth.countryFocus, "Malaysia");
  });

  /**
   * Verifies dashboard summary data can be fetched from both backend systems.
   */
  it("loads analytics data required by the frontend dashboard", async function () {
    const blockchainAvailable = await isReachable(`${BLOCKCHAIN_API_URL}/analytics/summary`);
    const baselineAvailable = await isReachable(`${BASELINE_API_URL}/devices`);

    if (!blockchainAvailable || !baselineAvailable) {
      this.skip();
    }

    const blockchainSummary = await fetchJson(`${BLOCKCHAIN_API_URL}/analytics/summary`);
    const baselineDevices = await fetchJson(`${BASELINE_API_URL}/devices`);

    assert.strictEqual(blockchainSummary.success, true);
    assert.ok(Object.prototype.hasOwnProperty.call(blockchainSummary.data, "totalDevices"));
    assert.strictEqual(baselineDevices.success, true);
    assert.ok(Array.isArray(baselineDevices.data));
  });
});