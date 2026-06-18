const MALAYSIA_LOCALE = "en-MY";
const MALAYSIA_TIME_ZONE = "Asia/Kuala_Lumpur";

/**
 * Formats a timestamp for Malaysia dashboard display.
 *
 * @param {string|Date} value Timestamp value.
 * @returns {string} Human-readable date and time.
 */
export function formatDateTime(value) {
  if (!value) {
    return "Not recorded";
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(MALAYSIA_LOCALE, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: MALAYSIA_TIME_ZONE
  }).format(date);
}

/**
 * Formats a date value without time for Malaysia dashboard display.
 *
 * @param {string|Date} value Date value.
 * @returns {string} Human-readable date.
 */
export function formatDateOnly(value) {
  if (!value) {
    return "Not recorded";
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(MALAYSIA_LOCALE, {
    dateStyle: "medium",
    timeZone: MALAYSIA_TIME_ZONE
  }).format(date);
}

/**
 * Formats a numeric weight in kilograms.
 *
 * @param {number|string} value Weight value.
 * @returns {string} Formatted weight.
 */
export function formatWeightKg(value) {
  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return "0.00 kg";
  }

  return `${numeric.toFixed(2)} kg`;
}