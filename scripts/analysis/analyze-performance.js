"use strict";

const fs = require("fs");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const PERFORMANCE_DIR = path.join(PROJECT_ROOT, "results/performance");
const OUTPUT_DIR = path.join(PROJECT_ROOT, "results/analysis");
const OUTPUT_PATH = path.join(OUTPUT_DIR, "performance_analysis.json");

/**
 * Lists Artillery JSON report files from the performance results directory.
 *
 * @returns {Array<string>} Report file paths.
 */
function listReports() {
  if (!fs.existsSync(PERFORMANCE_DIR)) {
    return [];
  }

  return fs
    .readdirSync(PERFORMANCE_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.join(PERFORMANCE_DIR, file));
}

/**
 * Safely reads a JSON file.
 *
 * @param {string} filePath JSON file path.
 * @returns {object} Parsed JSON object.
 */
function readReport(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

/**
 * Extracts common Artillery metrics across versions.
 *
 * @param {object} report Artillery report.
 * @returns {object} Normalized metrics.
 */
function extractMetrics(report) {
  const aggregate = report.aggregate || report;
  const counters = aggregate.counters || {};
  const summaries = aggregate.summaries || {};
  const rates = aggregate.rates || {};

  return {
    scenariosCreated: counters["vusers.created"] || counters["scenarios.created"] || 0,
    scenariosCompleted: counters["vusers.completed"] || counters["scenarios.completed"] || 0,
    requestsCompleted: counters["http.requests"] || 0,
    responses2xx: counters["http.codes.200"] || 0,
    responses4xx: sumCounters(counters, "http.codes.4"),
    responses5xx: sumCounters(counters, "http.codes.5"),
    meanRequestsPerSecond: rates["http.request_rate"] || 0,
    latencyMinMs: summaries["http.response_time"]?.min || 0,
    latencyMedianMs: summaries["http.response_time"]?.median || 0,
    latencyP95Ms: summaries["http.response_time"]?.p95 || 0,
    latencyP99Ms: summaries["http.response_time"]?.p99 || 0,
    objectiveLatencyPassed: (summaries["http.response_time"]?.p95 || 0) <= 2000,
    objectiveThroughputPassed: (rates["http.request_rate"] || 0) >= 90
  };
}

/**
 * Sums counters whose names start with a prefix.
 *
 * @param {object} counters Counter map.
 * @param {string} prefix Counter prefix.
 * @returns {number} Sum.
 */
function sumCounters(counters, prefix) {
  return Object.entries(counters)
    .filter(([key]) => key.startsWith(prefix))
    .reduce((sum, [, value]) => sum + Number(value || 0), 0);
}

/**
 * Analyzes benchmark reports and writes the O1/H2 performance summary.
 *
 * @returns {object} Performance analysis output.
 */
function analyzePerformance() {
  fs.mkdirSync(OUTPUT_DIR, {
    recursive: true
  });

  const reports = listReports().map((filePath) => ({
    file: path.basename(filePath),
    metrics: extractMetrics(readReport(filePath))
  }));

  const output = {
    generatedAt: new Date().toISOString(),
    reportCount: reports.length,
    objectiveTargets: {
      throughputTps: 100,
      hypothesisThroughputTps: 90,
      latencySeconds: 2
    },
    reports
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));
  console.log(JSON.stringify(output, null, 2));

  return output;
}

if (require.main === module) {
  analyzePerformance();
}

module.exports = {
  analyzePerformance,
  extractMetrics
};