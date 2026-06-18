import { createAxiosClient, getEnv } from "./axiosClient";

const BASELINE_API_URL = getEnv("REACT_APP_BASELINE_API_URL", "http://localhost:3002");

const baselineClient = createAxiosClient({
  baseURL: BASELINE_API_URL,
  token: "",
  organizationMsp: "Org1MSP"
});

/**
 * Client for centralized PostgreSQL baseline API endpoints.
 */
export const baselineApi = {
  /**
   * Registers a new e-waste device in the centralized baseline.
   *
   * @param {object} payload Device creation payload.
   * @returns {Promise<object>} Created device.
   */
  async createDevice(payload) {
    const response = await baselineClient.post("/devices", payload);
    return response.data.data;
  },

  /**
   * Retrieves all centralized baseline devices.
   *
   * @returns {Promise<Array<object>>} Device list.
   */
  async getDevices() {
    const response = await baselineClient.get("/devices");
    return response.data.data || [];
  },

  /**
   * Retrieves one centralized baseline device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<object>} Device record.
   */
  async getDevice(deviceId) {
    const response = await baselineClient.get(`/devices/${encodeURIComponent(deviceId)}`);
    return response.data.data;
  },

  /**
   * Retrieves centralized baseline transaction history for one device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<Array<object>>} History records.
   */
  async getDeviceHistory(deviceId) {
    const response = await baselineClient.get(`/devices/${encodeURIComponent(deviceId)}/history`);
    return response.data.data || [];
  },

  /**
   * Transfers centralized baseline custody to a new organization MSP.
   *
   * @param {string} deviceId Device identifier.
   * @param {string} newOwner Destination organization MSP.
   * @param {object} payload Additional transfer payload.
   * @returns {Promise<object>} Updated device.
   */
  async transferDevice(deviceId, newOwner, payload = {}) {
    const response = await baselineClient.post(`/devices/${encodeURIComponent(deviceId)}/transfer`, {
      ...payload,
      newOwner
    });
    return response.data.data;
  },

  /**
   * Marks a centralized baseline device as recycled.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} payload Additional recycle payload.
   * @returns {Promise<object>} Updated device.
   */
  async recycleDevice(deviceId, payload = {}) {
    const response = await baselineClient.post(`/devices/${encodeURIComponent(deviceId)}/recycle`, payload);
    return response.data.data;
  },

  /**
   * Retrieves centralized baseline audit report for one device.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<object>} Audit report.
   */
  async getAuditReport(deviceId) {
    const response = await baselineClient.get(`/audit/${encodeURIComponent(deviceId)}`);
    return response.data.data;
  },

  /**
   * Builds baseline dashboard metrics from device records because the baseline API focuses on comparison endpoints.
   *
   * @returns {Promise<object>} Analytics summary.
   */
  async getSummary() {
    const devices = await this.getDevices();

    return buildSummary(devices);
  }
};

/**
 * Aggregates dashboard metrics from centralized baseline device records.
 *
 * @param {Array<object>} devices Device records.
 * @returns {object} Analytics summary.
 */
function buildSummary(devices) {
  const byStatus = {};
  const byCategory = {};
  const byManufacturer = {};
  const byOwner = {};
  let totalWeightKg = 0;

  for (const device of devices) {
    byStatus[device.status] = (byStatus[device.status] || 0) + 1;
    byCategory[device.category] = (byCategory[device.category] || 0) + 1;
    byManufacturer[device.manufacturer] = (byManufacturer[device.manufacturer] || 0) + 1;
    byOwner[device.currentOwner] = (byOwner[device.currentOwner] || 0) + 1;
    totalWeightKg += Number(device.weightKg || 0);
  }

  return {
    totalDevices: devices.length,
    totalWeightKg: Number(totalWeightKg.toFixed(2)),
    byStatus,
    byCategory,
    byManufacturer,
    byOwner,
    recycledDevices: byStatus.RECYCLED || 0,
    activeLifecycleDevices: devices.length - (byStatus.RECYCLED || 0),
    generatedAt: new Date().toISOString()
  };
}