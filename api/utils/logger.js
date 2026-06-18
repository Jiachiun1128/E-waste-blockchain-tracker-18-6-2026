"use strict";

const LEVEL_PRIORITY = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

/**
 * The class provides structured console logging for the blockchain API.
 */
class Logger {
  /**
   * The constructor stores logging settings.
   *
   * @param {object} options The logger configuration options.
   */
  constructor(options = {}) {
    this.level = options.level || "info";
    this.pretty = options.pretty !== false;
  }

  /**
   * The method writes an error-level log entry.
   *
   * @param {string} message The human-readable log message.
   * @param {object} context The structured context attached to the entry.
   * @returns {void} The method returns nothing after writing the log entry.
   */
  error(message, context = {}) {
    this.write("error", message, context);
  }

  /**
   * The method writes a warning-level log entry.
   *
   * @param {string} message The human-readable log message.
   * @param {object} context The structured context attached to the entry.
   * @returns {void} The method returns nothing after writing the log entry.
   */
  warn(message, context = {}) {
    this.write("warn", message, context);
  }

  /**
   * The method writes an information-level log entry.
   *
   * @param {string} message The human-readable log message.
   * @param {object} context The structured context attached to the entry.
   * @returns {void} The method returns nothing after writing the log entry.
   */
  info(message, context = {}) {
    this.write("info", message, context);
  }

  /**
   * The method writes a debug-level log entry.
   *
   * @param {string} message The human-readable log message.
   * @param {object} context The structured context attached to the entry.
   * @returns {void} The method returns nothing after writing the log entry.
   */
  debug(message, context = {}) {
    this.write("debug", message, context);
  }

  /**
   * The method creates a child logger with fixed context values.
   *
   * @param {object} fixedContext The context values added to every child log entry.
   * @returns {object} The method returns a child logger object.
   */
  child(fixedContext = {}) {
    return {
      error: (message, context = {}) => this.error(message, { ...fixedContext, ...context }),
      warn: (message, context = {}) => this.warn(message, { ...fixedContext, ...context }),
      info: (message, context = {}) => this.info(message, { ...fixedContext, ...context }),
      debug: (message, context = {}) => this.debug(message, { ...fixedContext, ...context })
    };
  }

  /**
   * The method writes a log entry when the entry level is enabled.
   *
   * @param {string} level The log level.
   * @param {string} message The human-readable log message.
   * @param {object} context The structured context attached to the entry.
   * @returns {void} The method returns nothing after writing or skipping the log entry.
   */
  write(level, message, context = {}) {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...this.cleanContext(context)
    };

    const output = this.pretty ? JSON.stringify(entry, null, 2) : JSON.stringify(entry);

    if (level === "error") {
      console.error(output);
      return;
    }

    if (level === "warn") {
      console.warn(output);
      return;
    }

    console.log(output);
  }

  /**
   * The method determines whether a log level is enabled.
   *
   * @param {string} level The requested log level.
   * @returns {boolean} The method returns true when the log level is enabled.
   */
  shouldLog(level) {
    const requestedPriority = LEVEL_PRIORITY[level];
    const configuredPriority = LEVEL_PRIORITY[this.level] ?? LEVEL_PRIORITY.info;

    return requestedPriority <= configuredPriority;
  }

  /**
   * The method removes undefined values from structured context data.
   *
   * @param {object} context The original context object.
   * @returns {object} The method returns a clean context object.
   */
  cleanContext(context) {
    return Object.fromEntries(Object.entries(context).filter(([, value]) => value !== undefined));
  }
}

/**
 * The function creates a structured logger instance.
 *
 * @param {object} options The logger configuration options.
 * @returns {Logger} The function returns a logger instance.
 */
function createLogger(options = {}) {
  return new Logger(options);
}

module.exports = {
  Logger,
  createLogger
};