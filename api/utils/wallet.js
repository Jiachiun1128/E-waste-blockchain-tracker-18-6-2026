"use strict";

const fs = require("fs/promises");
const path = require("path");
const { Wallets } = require("fabric-network");

/**
 * The class manages Fabric wallet access for API gateway identities.
 */
class WalletManager {
  /**
   * The constructor stores wallet configuration.
   *
   * @param {string} walletPath The filesystem wallet path.
   */
  constructor(walletPath) {
    this.walletPath = path.resolve(walletPath);
    this.wallet = null;
  }

  /**
   * The method returns a Fabric filesystem wallet instance.
   *
   * @returns {Promise<object>} The method returns the Fabric wallet.
   */
  async getWallet() {
    if (!this.wallet) {
      await fs.mkdir(this.walletPath, { recursive: true });
      this.wallet = await Wallets.newFileSystemWallet(this.walletPath);
    }

    return this.wallet;
  }

  /**
   * The method checks whether an identity exists in the wallet.
   *
   * @param {string} identityLabel The identity label.
   * @returns {Promise<boolean>} The method returns true when the identity exists.
   */
  async identityExists(identityLabel) {
    const wallet = await this.getWallet();
    const identity = await wallet.get(identityLabel);

    return Boolean(identity);
  }

  /**
   * The method returns an identity from the wallet.
   *
   * @param {string} identityLabel The identity label.
   * @returns {Promise<object|null>} The method returns the identity or null.
   */
  async getIdentity(identityLabel) {
    const wallet = await this.getWallet();
    const identity = await wallet.get(identityLabel);

    return identity || null;
  }

  /**
   * The method stores an identity in the wallet.
   *
   * @param {string} identityLabel The identity label.
   * @param {object} identity The Fabric identity object.
   * @returns {Promise<void>} The method resolves after the identity is stored.
   */
  async putIdentity(identityLabel, identity) {
    const wallet = await this.getWallet();

    await wallet.put(identityLabel, identity);
  }

  /**
   * The method removes an identity from the wallet when it exists.
   *
   * @param {string} identityLabel The identity label.
   * @returns {Promise<void>} The method resolves after removal.
   */
  async removeIdentity(identityLabel) {
    const wallet = await this.getWallet();

    await wallet.remove(identityLabel);
  }

  /**
   * The method lists stored wallet identity labels.
   *
   * @returns {Promise<Array<string>>} The method returns wallet identity labels.
   */
  async listIdentities() {
    const wallet = await this.getWallet();

    if (typeof wallet.list === "function") {
      const identities = await wallet.list();

      return identities.map((identity) => identity.label || identity);
    }

    const entries = await fs.readdir(this.walletPath, { withFileTypes: true });

    return entries
      .filter((entry) => entry.isDirectory() || entry.isFile())
      .map((entry) => entry.name.replace(/\.id$/, ""));
  }
}

/**
 * The function creates a wallet manager instance.
 *
 * @param {string} walletPath The filesystem wallet path.
 * @returns {WalletManager} The function returns a wallet manager.
 */
function createWalletManager(walletPath) {
  return new WalletManager(walletPath);
}

module.exports = {
  WalletManager,
  createWalletManager
};