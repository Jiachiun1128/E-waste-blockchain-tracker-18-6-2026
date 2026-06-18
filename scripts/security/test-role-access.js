"use strict";

const BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";

const ACTORS = {
  producer: {
    token: process.env.PRODUCER_TOKEN || "malaysia-producer-consortium-access-token",
    organizationMsp: "Org1MSP"
  },
  collector: {
    token: process.env.COLLECTOR_TOKEN || "klang-valley-collection-access-token",
    organizationMsp: "Org2MSP"
  },
  recycler: {
    token: process.env.RECYCLER_TOKEN || "penang-recycling-facility-access-token",
    organizationMsp: "Org3MSP"
  },
  auditor: {
    token: process.env.AUDITOR_TOKEN || "malaysia-environmental-audit-access-token",
    organizationMsp: "Org4MSP"
  }
};

/**
 * Sends requests as a named stakeholder role.
 *
 * @param {string} role Stakeholder role key.
 * @param {string} path API path.
 * @param {object} options Request options.
 * @returns {Promise<object>} HTTP result.
 */
async function requestAs(role, path, options = {}) {
  const actor = ACTORS[role];

  const response = await fetch(`${BLOCKCHAIN_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-API-Token": actor.token,
      "X-Organization-MSP": actor.organizationMsp,
      ...(options.headers || {})
    }
  });

  const body = await response.json().catch(() => ({}));

  return {
    ok: response.ok,
    status: response.status,
    body
  };
}

/**
 * Checks whether an HTTP status code matches the expected access result.
 *
 * @param {number} status HTTP status.
 * @param {boolean} shouldAllow Expected allow result.
 * @returns {boolean} Access validation result.
 */
function statusMatchesAccess(status, shouldAllow) {
  if (shouldAllow) {
    return status >= 200 && status < 300;
  }

  return [401, 403, 405].includes(status);
}

/**
 * Executes role-based access validation for required API endpoints.
 *
 * @returns {Promise<object>} Test result object.
 */
async function run() {
  console.log("Running role access security test.");

  const cases = [
    {
      role: "producer",
      path: "/devices",
      method: "GET",
      shouldAllow: true
    },
    {
      role: "collector",
      path: "/devices",
      method: "GET",
      shouldAllow: true
    },
    {
      role: "recycler",
      path: "/devices",
      method: "GET",
      shouldAllow: true
    },
    {
      role: "auditor",
      path: "/devices",
      method: "GET",
      shouldAllow: true
    },
    {
      role: "auditor",
      path: "/devices",
      method: "POST",
      shouldAllow: false,
      body: {
        deviceId: "DEV_DENY01",
        category: "Small Equipment",
        manufacturer: "Sony",
        model: "Walkman Digital Player",
        serialNumber: "SN-DENY0101",
        weightKg: 0.2,
        productionDate: "2025-01-01",
        qrCode: "QR-DEV_DENY01",
        nfcTagId: "NFC-DENY0101",
        hazardousMaterials: ["Copper"],
        complianceRegion: "Malaysia-ESG",
        metadata: {
          source: "malaysia-synthetic-generator",
          batchId: "MY-BATCH-20260428",
          dataQualityScore: 0.9
        }
      }
    },
    {
      role: "auditor",
      path: "/audit/DEV_INIT001",
      method: "GET",
      shouldAllow: true
    }
  ];

  const results = [];

  for (const item of cases) {
    const response = await requestAs(item.role, item.path, {
      method: item.method,
      body: item.body ? JSON.stringify(item.body) : undefined
    });

    results.push({
      role: item.role,
      path: item.path,
      method: item.method,
      expected: item.shouldAllow ? "ALLOW" : "DENY",
      status: response.status,
      passed: statusMatchesAccess(response.status, item.shouldAllow)
    });
  }

  const result = {
    hypothesis: "H1",
    totalCases: results.length,
    passedCases: results.filter((item) => item.passed).length,
    failedCases: results.filter((item) => !item.passed),
    passed: results.every((item) => item.passed),
    testedAt: new Date().toISOString(),
    results
  };

  console.log(JSON.stringify(result, null, 2));

  if (!result.passed) {
    process.exitCode = 1;
  }

  return result;
}

if (require.main === module) {
  run().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = {
  run
};