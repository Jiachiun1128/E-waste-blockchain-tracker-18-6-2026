"use strict";

const fs = require("fs");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const RESULTS_PATH = path.join(PROJECT_ROOT, "results/user-study/results.json");
const OUTPUT_DIR = path.join(PROJECT_ROOT, "results/analysis");
const OUTPUT_PATH = path.join(OUTPUT_DIR, "user_study_analysis.json");

/**
 * Loads user study result rows.
 *
 * @returns {Array<object>} Study rows.
 */
function loadResults() {
  if (!fs.existsSync(RESULTS_PATH)) {
    return [];
  }

  return JSON.parse(fs.readFileSync(RESULTS_PATH, "utf8"));
}

/**
 * Groups rows by a field value.
 *
 * @param {Array<object>} rows Input rows.
 * @param {string} field Field name.
 * @returns {object} Grouped rows.
 */
function groupBy(rows, field) {
  return rows.reduce((groups, row) => {
    const key = row[field];

    groups[key] = groups[key] || [];
    groups[key].push(row);

    return groups;
  }, {});
}

/**
 * Summarizes user study rows.
 *
 * @param {Array<object>} rows Study rows.
 * @returns {object} Summary values.
 */
function summarize(rows) {
  const count = rows.length;
  const successCount = rows.filter((row) => row.success).length;
  const totalDuration = rows.reduce((sum, row) => sum + Number(row.durationMs || 0), 0);

  return {
    taskCount: count,
    successCount,
    successRatePercent: count === 0 ? 0 : Number(((successCount / count) * 100).toFixed(2)),
    averageDurationMs: count === 0 ? 0 : Number((totalDuration / count).toFixed(2))
  };
}

/**
 * Analyzes H3 user study data.
 *
 * @returns {object} User study analysis output.
 */
function analyzeUserStudy() {
  fs.mkdirSync(OUTPUT_DIR, {
    recursive: true
  });

  const rows = loadResults();
  const bySystem = groupBy(rows, "systemType");
  const byTask = groupBy(rows, "taskType");

  const blockchain = summarize(bySystem.blockchain || []);
  const baseline = summarize(bySystem.baseline || []);

  const timeReductionPercent = baseline.averageDurationMs > 0
    ? Number((((baseline.averageDurationMs - blockchain.averageDurationMs) / baseline.averageDurationMs) * 100).toFixed(2))
    : 0;

  const output = {
    generatedAt: new Date().toISOString(),
    totalRows: rows.length,
    bySystem: {
      blockchain,
      baseline
    },
    byTask: Object.fromEntries(Object.entries(byTask).map(([key, value]) => [key, summarize(value)])),
    h3Indicators: {
      timeReductionPercent,
      targetReductionPercent: 50,
      blockchainAccuracyHigher: blockchain.successRatePercent >= baseline.successRatePercent,
      targetTimeReductionMet: timeReductionPercent >= 50,
      h3Supported: timeReductionPercent >= 50 && blockchain.successRatePercent >= baseline.successRatePercent
    }
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));
  console.log(JSON.stringify(output, null, 2));

  return output;
}

if (require.main === module) {
  analyzeUserStudy();
}

module.exports = {
  analyzeUserStudy,
  summarize
};