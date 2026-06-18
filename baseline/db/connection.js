"use strict";

const { Pool } = require("pg");

/**
 * Database adapter for PostgreSQL access in the centralized baseline system.
 */
class Database {
  /**
   * Creates a PostgreSQL pool using environment variables and sensible local defaults.
   *
   * @param {object} options Database configuration overrides.
   */
  constructor(options = {}) {
    this.pool =
      options.pool ||
      new Pool({
        connectionString: options.connectionString || process.env.DATABASE_URL,
        host: options.host || process.env.POSTGRES_HOST || "localhost",
        port: Number(options.port || process.env.POSTGRES_PORT || 5432),
        database: options.database || process.env.POSTGRES_DB || "ewaste_baseline",
        user: options.user || process.env.POSTGRES_USER || "ewaste_user",
        password: options.password || process.env.POSTGRES_PASSWORD || "change_me_for_real_deployment",
        max: Number(options.maxConnections || process.env.POSTGRES_MAX_CONNECTIONS || 10),
        idleTimeoutMillis: 30000
      });
  }

  /**
   * Executes a parameterized SQL query.
   *
   * @param {string} sql SQL statement.
   * @param {Array<*>} params SQL parameter values.
   * @returns {Promise<object>} PostgreSQL query result.
   */
  async query(sql, params = []) {
    return this.pool.query(sql, params);
  }

  /**
   * Executes a callback inside a PostgreSQL transaction.
   *
   * @param {Function} callback Work executed with a transaction client.
   * @returns {Promise<*>} Callback result.
   */
  async withTransaction(callback) {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Closes the PostgreSQL connection pool.
   *
   * @returns {Promise<void>} Resolves after pool shutdown.
   */
  async close() {
    await this.pool.end();
  }
}

/**
 * Creates a database adapter instance.
 *
 * @param {object} options Database configuration overrides.
 * @returns {Database} Database adapter.
 */
function createDatabase(options = {}) {
  return new Database(options);
}

module.exports = {
  Database,
  createDatabase
};