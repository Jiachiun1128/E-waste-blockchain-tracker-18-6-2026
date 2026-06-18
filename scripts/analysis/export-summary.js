"use strict";

const fs = require("fs");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const ANALYSIS_DIR = path.join(PROJECT_ROOT, "results/analysis");
const OUTPUT_PATH = path.join(PROJECT_ROOT, "results/analysis/evaluation_summary.md");

/**
 * Reads JSON safely from analysis output files.
 *
 * @param {string} fileName Analysis file name.
 * @returns {object} Parsed JSON value.
 */
function readAnalysis(fileName) {
  const filePath = path.join(ANALYSIS_DIR, fileName);

  if (!fs.existsSync(filePath)) {
    return {};
  }

  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

/**
 * Exports a markdown summary combining performance, statistical, and user study analysis.
 *
 * @returns {string} Markdown content.
 */
function exportSummary() {
  fs.mkdirSync(ANALYSIS_DIR, {
    recursive: true
  });

  const performance = readAnalysis("performance_analysis.json");
  const userStudy = readAnalysis("user_study_analysis.json");
  const statistics = readAnalysis("statistical_tests.json");

  const content = `# Evaluation Summary

Generated at: ${new Date().toISOString()}

## Objectives

| Objective | Evidence Source | Status |
| --- | --- | --- |
| O1: Throughput and latency | Artillery reports and performance analysis | ${performance.reportCount ? "Available" : "Pending"} |
| O2: Functional prototype | API, frontend, integration, and E2E tests | Available after test execution |
| O3: Audit time reduction | User study analysis | ${userStudy.h3Indicators ? "Available" : "Pending"} |

## Hypotheses

### H1: Tamper-Evident Audit Trail

Security scripts compare blockchain immutability with centralized SQL tampering.

Relevant scripts:

- scripts/security/test-tamper-resistance.js
- scripts/security/baseline-tamper-test.js
- scripts/security/test-unauthorized-transfer.js
- scripts/security/test-role-access.js

### H2: Latency and Throughput Under Concurrent Users

Performance analysis report count: ${performance.reportCount || 0}

### H3: Dashboard Trust and Provenance Accuracy

Time reduction: ${userStudy.h3Indicators?.timeReductionPercent ?? "Pending"}%

H3 supported: ${userStudy.h3Indicators?.h3Supported ?? "Pending"}

## Statistical Tests

Duration paired t-test p-value approximation: ${
    statistics.durationPairedTTest?.pValueNormalApproximation ?? "Pending"
  }

Trust paired t-test p-value approximation: ${
    statistics.trustPairedTTest?.pValueNormalApproximation ?? "Pending"
  }

## Notes

The statistical script reports a normal-approximation p-value for paired differences. Final thesis reporting should mention the sample size, task design, and limitations of simulated participant data.
`;

  fs.writeFileSync(OUTPUT_PATH, content);
  console.log(`Evaluation summary exported to ${OUTPUT_PATH}`);

  return content;
}

if (require.main === module) {
  exportSummary();
}

module.exports = {
  exportSummary
};