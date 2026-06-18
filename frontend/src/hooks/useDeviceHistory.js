import { useCallback, useEffect, useMemo, useState } from "react";
import { blockchainApi } from "../api/blockchainApi";
import { baselineApi } from "../api/baselineApi";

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
 * Loads provenance history for a selected device.
 *
 * @param {string} source Backend source key.
 * @param {string} deviceId Selected device identifier.
 * @returns {object} History state and refresh function.
 */
export function useDeviceHistory(source = "blockchain", deviceId = "") {
  const api = useMemo(() => apiForSource(source), [source]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * Fetches provenance history for the active device.
   *
   * @returns {Promise<Array<object>>} History records.
   */
  const refresh = useCallback(async () => {
    if (!deviceId) {
      setHistory([]);
      setError("");
      return [];
    }

    setLoading(true);
    setError("");

    try {
      const result = await api.getDeviceHistory(deviceId);
      setHistory(result);
      return result;
    } catch (requestError) {
      setHistory([]);
      setError(requestError.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [api, deviceId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    history,
    loading,
    error,
    refresh
  };
}