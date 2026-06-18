import axios from "axios";

const DEFAULT_TIMEOUT_MS = 30000;

/**
 * Creates an Axios client with shared headers, timeout, and error normalization.
 *
 * @param {object} options Client configuration options.
 * @param {string} options.baseURL API base URL.
 * @param {string} options.token API access token.
 * @param {string} options.organizationMsp Organization MSP sent for baseline context.
 * @returns {import("axios").AxiosInstance} Configured Axios client.
 */
export function createAxiosClient({ baseURL, token, organizationMsp }) {
  const client = axios.create({
    baseURL,
    timeout: DEFAULT_TIMEOUT_MS,
    headers: {
      "Content-Type": "application/json",
      "X-Organization-MSP": organizationMsp || "Org1MSP"
    }
  });

  client.interceptors.request.use((config) => {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.headers["X-API-Token"] = token;
    }

    config.headers["X-Request-ID"] = `WEB-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => Promise.reject(normalizeApiError(error))
  );

  return client;
}

/**
 * Converts Axios errors into readable dashboard errors.
 *
 * @param {unknown} error Axios or runtime error.
 * @returns {Error} Normalized error object.
 */
export function normalizeApiError(error) {
  if (error.response) {
    const message =
      error.response.data?.error?.message ||
      error.response.data?.message ||
      `Request failed with status ${error.response.status}`;

    const normalized = new Error(message);

    normalized.status = error.response.status;
    normalized.details = error.response.data?.error?.details || {};
    normalized.responseBody = error.response.data;

    return normalized;
  }

  if (error.request) {
    return new Error("The API server did not respond. The selected backend may not be running.");
  }

  return new Error(error.message || "An unexpected dashboard request error occurred.");
}

/**
 * Reads a React environment variable with a fallback value.
 *
 * @param {string} key Environment variable key.
 * @param {string} fallback Fallback value.
 * @returns {string} Resolved environment value.
 */
export function getEnv(key, fallback) {
  return process.env[key] || fallback;
}