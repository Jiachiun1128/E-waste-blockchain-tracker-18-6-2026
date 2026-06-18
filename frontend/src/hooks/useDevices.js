import { useCallback, useEffect, useMemo, useState } from "react";
import { blockchainApi } from "../api/blockchainApi";
import { baselineApi } from "../api/baselineApi";
import { buildEvidenceHashPayload, organizationLocation } from "../utils/validators";

/**
 * Selects the API client for the requested data source.
 *
 * @param {string} source Backend source key.
 * @returns {object} API client.
 */
function apiForSource(source) {
  return source === "baseline" ? baselineApi : blockchainApi;
}

/**
 * Loads, mutates, and refreshes e-waste device records.
 *
 * @param {string} source Backend source key.
 * @returns {object} Device state and operations.
 */
export function useDevices(source = "blockchain") {
  const api = useMemo(() => apiForSource(source), [source]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * Fetches devices from the selected backend.
   *
   * @returns {Promise<Array<object>>} Loaded devices.
   */
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.getDevices();
      setDevices(result);
      return result;
    } catch (requestError) {
      setError(requestError.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [api]);

  /**
   * Registers a new e-waste device and refreshes local state.
   *
   * @param {object} payload Device creation payload.
   * @returns {Promise<object>} Created device.
   */
  const createDevice = useCallback(
    async (payload) => {
      const enrichedPayload = {
        ...payload,
        qrCode: payload.qrCode || `QR-${payload.deviceId}`,
        location: payload.location || organizationLocation("Org1MSP"),
        evidenceHash: payload.evidenceHash || buildEvidenceHashPayload(payload.deviceId, "CREATED")
      };
      const created = await api.createDevice(enrichedPayload);

      await refresh();

      return created;
    },
    [api, refresh]
  );

  /**
   * Transfers a device to the selected organization and refreshes local state.
   *
   * @param {string} deviceId Device identifier.
   * @param {string} newOwner Destination organization MSP.
   * @returns {Promise<object>} Updated device.
   */
  const transferDevice = useCallback(
    async (deviceId, newOwner) => {
      const updated = await api.transferDevice(deviceId, newOwner, {
        location: organizationLocation(newOwner),
        evidenceHash: buildEvidenceHashPayload(deviceId, `TRANSFERRED-${newOwner}`)
      });

      await refresh();

      return updated;
    },
    [api, refresh]
  );

  /**
   * Marks a device as recycled and refreshes local state.
   *
   * @param {string} deviceId Device identifier.
   * @returns {Promise<object>} Updated device.
   */
  const recycleDevice = useCallback(
    async (deviceId) => {
      const updated = await api.recycleDevice(deviceId, {
        location: organizationLocation("Org3MSP"),
        evidenceHash: buildEvidenceHashPayload(deviceId, "RECYCLED")
      });

      await refresh();

      return updated;
    },
    [api, refresh]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    devices,
    loading,
    error,
    refresh,
    createDevice,
    transferDevice,
    recycleDevice
  };
}