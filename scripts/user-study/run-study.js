"use strict";

const fs = require("fs");
const path = require("path");
const { performance } = require("perf_hooks");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const TASKS_PATH = path.join(PROJECT_ROOT, "data/processed/user_study_tasks.json");
const RESULTS_DIR = path.join(PROJECT_ROOT, "results/user-study");
const RESULTS_PATH = path.join(RESULTS_DIR, "results.json");
const SUMMARY_PATH = path.join(RESULTS_DIR, "summary.md");
const BLOCKCHAIN_API_URL = process.env.BLOCKCHAIN_API_URL || "http://localhost:3000";
const BASELINE_API_URL = process.env.BASELINE_API_URL || "http://localhost:3002";

/**
 * Creates the results directory when it does not exist.
 *
 * @returns {void}
 */
function ensureResultsDirectory() {
  fs.mkdirSync(RESULTS_DIR, {
    recursive: true
  });
}

/**
 * Loads user study tasks generated for H3 evaluation.
 *
 * @returns {Array<object>} Study tasks.
 */
function loadTasks() {
  if (!fs.existsSync(TASKS_PATH)) {
    throw new Error(`Study tasks were not found at ${TASKS_PATH}. Run generate-study-tasks.js first.`);
  }

  return JSON.parse(fs.readFileSync(TASKS_PATH, "utf8"));
}

/**
 * Sends JSON requests to a selected API.
 *
 * @param {string} baseUrl API base URL.
 * @param {string} pathName API path.
 * @returns {Promise<object>} Parsed JSON response.
 */
async function getJson(baseUrl, pathName) {
  const response = await fetch(`${baseUrl}${pathName}`, {
    headers: {
      "Content-Type": "application/json",
      "X-API-Token": "malaysia-environmental-audit-access-token",
      "X-Organization-MSP": "Org4MSP"
    }
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.error?.message || `Request failed with status ${response.status}`);
  }

  return body;
}

/**
 * Executes one simulated user study task.
 *
 * @param {object} task Study task.
 * @param {string} systemType System type.
 * @param {number} participantId Participant number.
 * @returns {Promise<object>} Task result.
 */
async function runTask(task, systemType, participantId) {
  const startedAt = performance.now();
  const baseUrl = systemType === "blockchain" ? BLOCKCHAIN_API_URL : BASELINE_API_URL;
  let success = false;
  let error = "";
  let responseSummary = {};

  try {
    if (task.type === "trace_provenance") {
      const body = await getJson(baseUrl, `/audit/${task.deviceId}`);
      const eventCount = body.data.lifecycleEvents.length;

      success = eventCount >= task.expectedMinimumEvents;
      responseSummary = {
        eventCount,
        trusted: body.data.verification.trusted
      };
    }

    if (task.type === "verify_owner") {
      const body = await getJson(baseUrl, `/devices/${task.deviceId}`);

      success = body.data.currentOwner === task.expectedOwner;
      responseSummary = {
        currentOwner: body.data.currentOwner
      };
    }

    if (task.type === "verify_status") {
      const body = await getJson(baseUrl, `/devices/${task.deviceId}`);

      success = body.data.status === task.expectedStatus;
      responseSummary = {
        status: body.data.status
      };
    }
  } catch (requestError) {
    error = requestError.message;
  }

  const durationMs = Number((performance.now() - startedAt).toFixed(2));

  return {
    participantId,
    systemType,
    taskId: task.taskId,
    taskType: task.type,
    deviceId: task.deviceId,
    durationMs,
    success,
    error,
    responseSummary,
    completedAt: new Date().toISOString()
  };
}

/**
 * Runs a counterbalanced simulated study with the configured participants.
 *
 * @param {number} participantCount Number of participants.
 * @returns {Promise<Array<object>>} Study results.
 */
async function runStudy(participantCount = 12) {
  ensureResultsDirectory();

  const tasks = loadTasks();
  const results = [];

  for (let participantId = 1; participantId <= participantCount; participantId += 1) {
    const systems = participantId % 2 === 0 ? ["blockchain", "baseline"] : ["baseline", "blockchain"];

    for (const systemType of systems) {
      for (const task of tasks) {
        const result = await runTask(task, systemType, participantId);

        results.push(result);
        console.log(
          `${systemType} participant=${participantId} task=${task.taskId} success=${result.success} durationMs=${result.durationMs}`
        );
      }
    }
  }

  fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2));
  fs.writeFileSync(SUMMARY_PATH, buildSummary(results));

  return results;
}

/**
 * Builds a markdown summary for user study results.
 *
 * @param {Array<object>} results Study results.
 * @returns {string} Markdown summary.
 */
function buildSummary(results) {
  const blockchain = summarize(results.filter((item) => item.systemType === "blockchain"));
  const baseline = summarize(results.filter((item) => item.systemType === "baseline"));
  const reduction = baseline.averageDurationMs > 0
    ? ((baseline.averageDurationMs - blockchain.averageDurationMs) / baseline.averageDurationMs) * 100
    : 0;

  return `# User Study Execution Summary

Generated at: ${new Date().toISOString()}

| Metric | Blockchain | Centralized Baseline |
| --- | ---: | ---: |
| Task Count | ${blockchain.count} | ${baseline.count} |
| Success Rate | ${blockchain.successRatePercent.toFixed(2)}% | ${baseline.successRatePercent.toFixed(2)}% |
| Average Duration | ${blockchain.averageDurationMs.toFixed(2)} ms | ${baseline.averageDurationMs.toFixed(2)} ms |

Estimated audit time reduction: ${reduction.toFixed(2)}%

H3 is supported when blockchain task accuracy and reported trust are higher while audit time is reduced against the centralized baseline.
`;
}

/**
 * Summarizes study results for one system.
 *
 * @param {Array<object>} rows Result rows.
 * @returns {object} Summary values.
 */
function summarize(rows) {
  const count = rows.length;
  const successCount = rows.filter((item) => item.success).length;
  const totalDuration = rows.reduce((sum, item) => sum + item.durationMs, 0);

  return {
    count,
    successRatePercent: count === 0 ? 0 : (successCount / count) * 100,
    averageDurationMs: count === 0 ? 0 : totalDuration / count
  };
}

if (require.main === module) {
  const participantCount = Number(process.argv[2] || 12);

  runStudy(participantCount).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = {
  runStudy,
  runTask,
  summarize
};