"use strict";

const fs = require("fs");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const USER_STUDY_RESULTS = path.join(PROJECT_ROOT, "results/user-study/results.json");
const SURVEY_CSV = path.join(PROJECT_ROOT, "scripts/user-study/trust-survey-template.csv");
const OUTPUT_DIR = path.join(PROJECT_ROOT, "results/analysis");
const OUTPUT_PATH = path.join(OUTPUT_DIR, "statistical_tests.json");

/**
 * Reads JSON from disk when the file exists.
 *
 * @param {string} filePath File path.
 * @returns {*} Parsed JSON value.
 */
function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    return [];
  }

  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

/**
 * Parses a simple comma-separated CSV file.
 *
 * @param {string} filePath CSV file path.
 * @returns {Array<object>} Parsed rows.
 */
function readCsv(filePath) {
  if (!fs.existsSync(filePath)) {
    return [];
  }

  const lines = fs.readFileSync(filePath, "utf8").trim().split(/\r?\n/);
  const headers = lines.shift().split(",");

  return lines.map((line) => {
    const values = line.split(",");
    const row = {};

    headers.forEach((header, index) => {
      row[header] = values[index];
    });

    return row;
  });
}

/**
 * Calculates average value.
 *
 * @param {Array<number>} values Numeric values.
 * @returns {number} Mean.
 */
function mean(values) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Calculates sample standard deviation.
 *
 * @param {Array<number>} values Numeric values.
 * @returns {number} Sample standard deviation.
 */
function sampleStandardDeviation(values) {
  if (values.length < 2) {
    return 0;
  }

  const average = mean(values);
  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);

  return Math.sqrt(variance);
}

/**
 * Estimates the normal cumulative distribution function.
 *
 * @param {number} value Z value.
 * @returns {number} Cumulative probability.
 */
function normalCdf(value) {
  return 0.5 * (1 + erf(value / Math.sqrt(2)));
}

/**
 * Estimates the error function.
 *
 * @param {number} value Numeric value.
 * @returns {number} Error function approximation.
 */
function erf(value) {
  const sign = value >= 0 ? 1 : -1;
  const x = Math.abs(value);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return sign * y;
}

/**
 * Performs a paired t-test using normal approximation for p-value reporting.
 *
 * @param {Array<number>} first First paired values.
 * @param {Array<number>} second Second paired values.
 * @returns {object} Test result.
 */
function pairedTTest(first, second) {
  const n = Math.min(first.length, second.length);
  const differences = [];

  for (let index = 0; index < n; index += 1) {
    differences.push(first[index] - second[index]);
  }

  const averageDifference = mean(differences);
  const sd = sampleStandardDeviation(differences);
  const standardError = sd / Math.sqrt(n || 1);
  const tStatistic = standardError === 0 ? 0 : averageDifference / standardError;
  const pValueApprox = 2 * (1 - normalCdf(Math.abs(tStatistic)));

  return {
    n,
    meanDifference: averageDifference,
    standardDeviationDifference: sd,
    tStatistic,
    pValueNormalApproximation: Math.max(0, Math.min(1, pValueApprox))
  };
}

/**
 * Extracts paired duration values by participant and task.
 *
 * @param {Array<object>} results User study result rows.
 * @returns {object} Paired blockchain and baseline duration arrays.
 */
function pairedDurations(results) {
  const pairs = new Map();

  for (const row of results) {
    const key = `${row.participantId}:${row.taskId}`;

    if (!pairs.has(key)) {
      pairs.set(key, {});
    }

    pairs.get(key)[row.systemType] = row.durationMs;
  }

  const blockchain = [];
  const baseline = [];

  for (const pair of pairs.values()) {
    if (typeof pair.blockchain === "number" && typeof pair.baseline === "number") {
      blockchain.push(pair.blockchain);
      baseline.push(pair.baseline);
    }
  }

  return {
    blockchain,
    baseline
  };
}

/**
 * Runs statistical tests for H3 study outputs.
 *
 * @returns {object} Statistical summary.
 */
function runAnalysis() {
  fs.mkdirSync(OUTPUT_DIR, {
    recursive: true
  });

  const studyResults = readJson(USER_STUDY_RESULTS);
  const surveyRows = readCsv(SURVEY_CSV);
  const durationPairs = pairedDurations(studyResults);

  const blockchainTrust = surveyRows
    .filter((row) => row.systemType === "blockchain")
    .map((row) => Number(row.reportedTrust));

  const baselineTrust = surveyRows
    .filter((row) => row.systemType === "baseline")
    .map((row) => Number(row.reportedTrust));

  const output = {
    generatedAt: new Date().toISOString(),
    durationPairedTTest: pairedTTest(durationPairs.blockchain, durationPairs.baseline),
    trustPairedTTest: pairedTTest(blockchainTrust, baselineTrust),
    descriptiveStatistics: {
      blockchainAverageDurationMs: mean(durationPairs.blockchain),
      baselineAverageDurationMs: mean(durationPairs.baseline),
      blockchainAverageTrust: mean(blockchainTrust),
      baselineAverageTrust: mean(baselineTrust)
    }
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));
  console.log(JSON.stringify(output, null, 2));

  return output;
}

if (require.main === module) {
  runAnalysis();
}

module.exports = {
  runAnalysis,
  pairedTTest,
  mean,
  sampleStandardDeviation
};