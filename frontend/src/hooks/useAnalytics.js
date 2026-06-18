import { useCallback, useEffect, useMemo, useState } from "react";
import { blockchainApi } from "../api/blockchainApi";
import { baselineApi } from "../api/baselineApi";

const EMPTY_SUMMARY = {
  totalDevices: 0,
  totalWeightKg: 0,
  byStatus: {},
  byCategory: {},
  byManufacturer: {},
  byOwner: {},
  recycledDevices: 0,
  activeLifecycleDevices: 0,
  generatedAt: ""
};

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
 * Loads dashboard analytics from the selected backend.
 *
 * @param {string} source Backend source key.
 * @returns {object} Analytics state and refresh function.
 */
export function useAnalytics(source = "blockchain") {
  const api = useMemo(() => apiForSource(source), [source]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * Fetches summary metrics from the selected backend.
   *
   * @returns {Promise<object>} Analytics summary.
   */
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.getSummary();
      setSummary({
        ...EMPTY_SUMMARY,
        ...result
      });
      return result;
    } catch (requestError) {
      setError(requestError.message);
      setSummary(EMPTY_SUMMARY);
      return EMPTY_SUMMARY;
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    summary,
    loading,
    error,
    refresh
  };
}