"use strict";

/**
 * The mock iterator simulates Fabric state and history iterators.
 */
class MockIterator {
  /**
   * The constructor stores iterator values and initializes the cursor.
   *
   * @param {Array<object>} values The values returned by the iterator.
   */
  constructor(values) {
    this.values = values;
    this.index = 0;
    this.closed = false;
  }

  /**
   * The method returns the next iterator result using the Fabric iterator shape.
   *
   * @returns {Promise<object>} The method returns the next value and completion flag.
   */
  async next() {
    if (this.index >= this.values.length) {
      return {
        done: true
      };
    }

    const value = this.values[this.index];
    this.index += 1;

    return {
      value,
      done: false
    };
  }

  /**
   * The method marks the iterator as closed.
   *
   * @returns {Promise<void>} The method resolves after closing the iterator.
   */
  async close() {
    this.closed = true;
  }
}

/**
 * The mock stub simulates the subset of Fabric ChaincodeStub used by the e-waste contract.
 */
class MockStub {
  /**
   * The constructor initializes in-memory world state, history, transaction identifier, and timestamp.
   */
  constructor() {
    this.state = new Map();
    this.history = new Map();
    this.txID = "TX_DEFAULT_000001";
    this.txTimestamp = new Date("2026-04-28T08:00:00.000Z");
  }

  /**
   * The method stores a buffer value in the simulated world state.
   *
   * @param {string} key The world-state key.
   * @param {Buffer} value The serialized ledger value.
   * @returns {Promise<void>} The method resolves after storing state and history.
   */
  async putState(key, value) {
    const buffer = Buffer.isBuffer(value) ? value : Buffer.from(value);

    this.state.set(key, Buffer.from(buffer));

    if (!this.history.has(key)) {
      this.history.set(key, []);
    }

    this.history.get(key).push({
      tx_id: this.txID,
      timestamp: this.txTimestamp,
      value: Buffer.from(buffer),
      is_delete: false
    });
  }

  /**
   * The method retrieves a buffer value from the simulated world state.
   *
   * @param {string} key The world-state key.
   * @returns {Promise<Buffer>} The method returns a stored buffer or an empty buffer.
   */
  async getState(key) {
    const value = this.state.get(key);

    return value ? Buffer.from(value) : Buffer.alloc(0);
  }

  /**
   * The method returns all state records between the requested range.
   *
   * @param {string} startKey The inclusive start key.
   * @param {string} endKey The exclusive end key.
   * @returns {Promise<MockIterator>} The method returns an iterator over state records.
   */
  async getStateByRange(startKey, endKey) {
    const values = [...this.state.entries()]
      .filter(([key]) => {
        const afterStart = !startKey || key >= startKey;
        const beforeEnd = !endKey || key < endKey;

        return afterStart && beforeEnd;
      })
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => ({
        key,
        value: Buffer.from(value)
      }));

    return new MockIterator(values);
  }

  /**
   * The method returns the historical values for a key.
   *
   * @param {string} key The world-state key.
   * @returns {Promise<MockIterator>} The method returns an iterator over history records.
   */
  async getHistoryForKey(key) {
    const values = this.history.get(key) || [];

    return new MockIterator(values);
  }

  /**
   * The method returns the current simulated transaction identifier.
   *
   * @returns {string} The method returns the current transaction identifier.
   */
  getTxID() {
    return this.txID;
  }

  /**
   * The method updates the simulated transaction identifier.
   *
   * @param {string} txID The transaction identifier used by later writes.
   * @returns {void} The method returns nothing after updating the transaction identifier.
   */
  setTxID(txID) {
    this.txID = txID;
    this.txTimestamp = new Date(this.txTimestamp.getTime() + 1000);
  }

  /**
   * The method returns the current simulated transaction timestamp.
   *
   * @returns {Date} The method returns the current transaction timestamp.
   */
  getTxTimestamp() {
    return this.txTimestamp;
  }

  /**
   * The method updates the simulated transaction timestamp.
   *
   * @param {Date|string} timestamp The new timestamp value.
   * @returns {void} The method returns nothing after updating the timestamp.
   */
  setTxTimestamp(timestamp) {
    this.txTimestamp = timestamp instanceof Date ? timestamp : new Date(timestamp);
  }
}

module.exports = {
  MockStub,
  MockIterator
};