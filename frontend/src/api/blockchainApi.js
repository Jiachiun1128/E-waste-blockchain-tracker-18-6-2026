import { createAxiosClient, getEnv } from "./axiosClient";

const BLOCKCHAIN_API_URL = getEnv("REACT_APP_BLOCKCHAIN_API_URL", "http://localhost:3000");
const BLOCKCHAIN_API_TOKEN = getEnv("REACT_APP_BLOCKCHAIN_API_TOKEN", "malaysia-producer-consortium-access-token");

const blockchainClient = createAxiosClient({
  baseURL: BLOCKCHAIN_API_URL,
  token: BLOCKCHAIN_API_TOKEN,
  organizationMsp: "Org1MSP"
});

/**
 * Client for Hyperledger Fabric blockchain API endpoints.
 */
export const blockchainApi = {
  /**
   * Registers a new e-waste device on the blockchain.
   *
   * @param {object} payload Device creation payload.
   * @returns {Promise<object>} Created device.
   */
  async createDevice(payload) {
    const response = await blockchainClient.post("/devices", payload);
    return response.data.data;
  },

  /**
   * Retrieves all blockchain devices.
   *
   * @returns {Promise<Array<object>>} Device list.
   */
  async getDevices() {
    const response = await blockchainClient.get("/devices");
    return response.data.data || [];
  },

  /**
   * Retrieves one blockchain device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<object>} Device record.
   */
  async getDevice(deviceId) {
    const response = await blockchainClient.get(`/devices/${encodeURIComponent(deviceId)}`);
    return response.data.data;
  },

  /**
   * Retrieves blockchain provenance history for one device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<Array<object>>} History records.
   */
  async getDeviceHistory(deviceId) {
    const response = await blockchainClient.get(`/devices/${encodeURIComponent(deviceId)}/history`);
    return response.data.data || [];
  },

  /**
   * Transfers blockchain custody to a new organization MSP.
   *
   * @param {string} deviceId Device identifier.
   * @param {string} newOwner Destination organization MSP.
   * @param {object} payload Additional transfer payload.
   * @returns {Promise<object>} Updated device.
   */
  async transferDevice(deviceId, newOwner, payload = {}) {
    const response = await blockchainClient.post(`/devices/${encodeURIComponent(deviceId)}/transfer`, {
      ...payload,
      newOwner
    });
    return response.data.data;
  },

  /**
   * Marks a blockchain device as recycled.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} payload Additional recycle payload.
   * @returns {Promise<object>} Updated device.
   */
  async recycleDevice(deviceId, payload = {}) {
    const response = await blockchainClient.post(`/devices/${encodeURIComponent(deviceId)}/recycle`, payload);
    return response.data.data;
  },

  /**
   * Retrieves blockchain audit report for one device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<object>} Audit report.
   */
  async getAuditReport(deviceId) {
    const response = await blockchainClient.get(`/audit/${encodeURIComponent(deviceId)}`);
    return response.data.data;
  },

  /**
   * Retrieves blockchain dashboard summary metrics.
   *
   * @returns {Promise<object>} Analytics summary.
   */
  async getSummary() {
    const response = await blockchainClient.get("/analytics/summary");
    return response.data.data;
  }
};