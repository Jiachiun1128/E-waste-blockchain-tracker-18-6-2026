#!/usr/bin/env node

"use strict";

const fs = require("fs/promises");
const path = require("path");

/**
 * Loads a dependency from the project root, API package, or normal Node.js resolution path.
 *
 * @param {string} packageName Dependency package name.
 * @returns {*} Loaded dependency module.
 */
function loadDependency(packageName) {
  const projectRoot = path.resolve(__dirname, "..");
  const possiblePaths = [
    path.join(projectRoot, "node_modules", packageName),
    path.join(projectRoot, "api", "node_modules", packageName),
    packageName
  ];

  for (const dependencyPath of possiblePaths) {
    try {
      return require(dependencyPath);
    } catch {
      continue;
    }
  }

  throw new Error(`Dependency ${packageName} is not installed. Run npm install inside the api folder first.`);
}

const FabricCAServices = loadDependency("fabric-ca-client");
const { Wallets } = loadDependency("fabric-network");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const ORGANIZATIONS_PATH = path.join(PROJECT_ROOT, "config", "organizations.json");

/**
 * Registers and enrolls Fabric application users into the project wallet.
 */
class UserRegistrar {
  /**
   * Stores the selected organization key and optional requested user identity.
   *
   * @param {string} organizationKey Organization key from config/organizations.json.
   * @param {string} requestedUserId Requested user identity label.
   */
  constructor(organizationKey, requestedUserId) {
    this.organizationKey = organizationKey;
    this.requestedUserId = requestedUserId;
  }

  /**
   * Coordinates registration and enrollment for the selected organization user.
   *
   * @returns {Promise<void>} Resolves after the user identity is stored.
   */
  async run() {
    const organizations = await this.readJson(ORGANIZATIONS_PATH);
    const organization = this.resolveOrganization(organizations, this.organizationKey);
    const userId = this.requestedUserId || organization.appIdentity;
    const connectionProfilePath = this.resolveProjectPath(organization.connectionProfile);
    const connectionProfile = await this.readJson(connectionProfilePath);
    const caInfo = this.resolveCertificateAuthority(connectionProfile, organization, connectionProfilePath);
    const caClient = await this.createCaClient(caInfo, connectionProfilePath);
    const walletPath = this.resolveProjectPath(organization.walletPath);
    const wallet = await Wallets.newFileSystemWallet(walletPath);
    const existingUser = await wallet.get(userId);

    if (existingUser) {
      console.log(`Application identity ${userId} already exists in ${walletPath}`);
      return;
    }

    const adminIdentity = await wallet.get(organization.adminIdentity);

    if (!adminIdentity) {
      throw new Error(`Administrator identity ${organization.adminIdentity} is missing. Run scripts/enrollAdmin.js ${this.organizationKey} first.`);
    }

    const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
    const adminUser = await provider.getUserContext(adminIdentity, organization.adminIdentity);
    const enrollmentSecret = await this.registerUser(caClient, organization, userId, adminUser);
    const enrollment = await caClient.enroll({
      enrollmentID: userId,
      enrollmentSecret
    });

    const x509Identity = {
      credentials: {
        certificate: enrollment.certificate,
        privateKey: enrollment.key.toBytes()
      },
      mspId: organization.mspId,
      type: "X.509"
    };

    await wallet.put(userId, x509Identity);
    console.log(`Application identity ${userId} registered and enrolled for ${organization.mspId}`);
  }

  /**
   * Registers a Fabric CA user and returns the enrollment secret.
   *
   * @param {FabricCAServices} caClient Fabric CA client.
   * @param {object} organization Organization configuration.
   * @param {string} userId Application user identity.
   * @param {object} adminUser Fabric admin user context.
   * @returns {Promise<string>} Enrollment secret.
   */
  async registerUser(caClient, organization, userId, adminUser) {
    const request = {
      affiliation: organization.affiliation || "",
      enrollmentID: userId,
      role: "client",
      attrs: [
        {
          name: "role",
          value: organization.applicationRole || "STAKEHOLDER",
          ecert: true
        },
        {
          name: "organizationMsp",
          value: organization.mspId,
          ecert: true
        }
      ]
    };

    return caClient.register(request, adminUser);
  }

  /**
   * Reads and parses a JSON file.
   *
   * @param {string} filePath JSON file path.
   * @returns {Promise<object>} Parsed JSON object.
   */
  async readJson(filePath) {
    const content = await fs.readFile(filePath, "utf8");
    return JSON.parse(content);
  }

  /**
   * Resolves a path from the project root unless it is already absolute.
   *
   * @param {string} targetPath File or directory path.
   * @returns {string} Absolute path.
   */
  resolveProjectPath(targetPath) {
    if (path.isAbsolute(targetPath)) {
      return targetPath;
    }

    return path.resolve(PROJECT_ROOT, targetPath);
  }

  /**
   * Resolves an organization configuration by key.
   *
   * @param {object} organizations Organizations configuration object.
   * @param {string} organizationKey Organization key.
   * @returns {object} Selected organization configuration.
   */
  resolveOrganization(organizations, organizationKey) {
    const organization = organizations.organizations && organizations.organizations[organizationKey];

    if (!organization) {
      throw new Error(`Organization ${organizationKey} is not defined in config/organizations.json`);
    }

    return organization;
  }

  /**
   * Resolves a Fabric CA definition from a connection profile using both key and caName matching.
   *
   * @param {object} connectionProfile Fabric connection profile.
   * @param {object} organization Organization configuration.
   * @param {string} connectionProfilePath Connection profile file path.
   * @returns {object} Fabric CA connection information.
   */
  resolveCertificateAuthority(connectionProfile, organization, connectionProfilePath) {
    const certificateAuthorities = connectionProfile.certificateAuthorities || {};
    const authorityKeys = Object.keys(certificateAuthorities);

    let caInfo = certificateAuthorities[organization.caName];

    if (!caInfo) {
      caInfo = Object.values(certificateAuthorities).find((entry) => entry.caName === organization.caName);
    }

    if (!caInfo && authorityKeys.length === 1) {
      caInfo = certificateAuthorities[authorityKeys[0]];
    }

    if (!caInfo) {
      throw new Error(
        `Certificate authority ${organization.caName} was not found in ${connectionProfilePath}. Available CA keys: ${authorityKeys.join(", ")}`
      );
    }

    return caInfo;
  }

  /**
   * Creates a Fabric CA client using a resolved connection profile CA definition.
   *
   * @param {object} caInfo CA connection information.
   * @param {string} connectionProfilePath Connection profile file path.
   * @returns {Promise<FabricCAServices>} Configured Fabric CA client.
   */
  async createCaClient(caInfo, connectionProfilePath) {
    const tlsOptions = {
      trustedRoots: await this.resolveTrustedRoots(caInfo, connectionProfilePath),
      verify: false
    };

    return new FabricCAServices(caInfo.url, tlsOptions, caInfo.caName);
  }

  /**
   * Resolves TLS trusted roots from a PEM value or certificate path.
   *
   * @param {object} caInfo CA connection information.
   * @param {string} connectionProfilePath Connection profile file path.
   * @returns {Promise<string|Array<string>>} Trusted root certificates.
   */
  async resolveTrustedRoots(caInfo, connectionProfilePath) {
    if (caInfo.tlsCACerts && caInfo.tlsCACerts.pem) {
      return caInfo.tlsCACerts.pem;
    }

    if (caInfo.tlsCACerts && caInfo.tlsCACerts.path) {
      const certPath = path.isAbsolute(caInfo.tlsCACerts.path)
        ? caInfo.tlsCACerts.path
        : path.resolve(path.dirname(connectionProfilePath), caInfo.tlsCACerts.path);

      return fs.readFile(certPath, "utf8");
    }

    return [];
  }
}

/**
 * Starts user registration from command-line arguments.
 *
 * @returns {Promise<void>} Resolves after registration completes.
 */
async function main() {
  const organizationKey = process.argv[2] || "org1";
  const requestedUserId = process.argv[3] || "";
  const registrar = new UserRegistrar(organizationKey, requestedUserId);

  await registrar.run();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});