"use strict";

const fs = require("fs");
const path = require("path");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const OUTPUT_DIR = path.join(PROJECT_ROOT, "data/processed");
const OUTPUT_PATH = path.join(OUTPUT_DIR, "user_study_tasks.json");

/**
 * Creates user study tasks for H3 provenance and usability evaluation.
 *
 * @returns {Array<object>} Study tasks.
 */
function createTasks() {
  return [
    {
      taskId: "TASK_MY_001",
      type: "trace_provenance",
      deviceId: "DEV_MYBASE01",
      title: "Trace tablet provenance",
      instruction: "Find the full lifecycle evidence for Samsung Galaxy Tab S8 and decide whether the provenance is trustworthy.",
      expectedMinimumEvents: 1,
      expectedAnswer: "The device has at least one registered provenance event in Malaysia."
    },
    {
      taskId: "TASK_MY_002",
      type: "verify_owner",
      deviceId: "DEV_MYBASE02",
      title: "Verify collection ownership",
      instruction: "Identify the current custodian for the Dell UltraSharp Monitor.",
      expectedOwner: "Org2MSP",
      expectedAnswer: "Klang Valley Collection Centre is the current custodian."
    },
    {
      taskId: "TASK_MY_003",
      type: "verify_status",
      deviceId: "DEV_MYBASE03",
      title: "Verify recycling status",
      instruction: "Confirm whether the LG Dual Inverter Refrigerator has reached the recycled state.",
      expectedStatus: "RECYCLED",
      expectedAnswer: "The device has completed recycling at the Penang certified facility."
    }
  ];
}

/**
 * Writes study tasks to data/processed for repeatable user study execution.
 *
 * @returns {Array<object>} Written task records.
 */
function writeTasks() {
  const tasks = createTasks();

  fs.mkdirSync(OUTPUT_DIR, {
    recursive: true
  });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(tasks, null, 2));

  console.log(`Generated ${tasks.length} user study tasks at ${OUTPUT_PATH}`);

  return tasks;
}

if (require.main === module) {
  writeTasks();
}

module.exports = {
  createTasks,
  writeTasks
};