#!/usr/bin/env bash

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RESULTS_DIR="${PROJECT_ROOT}/results/performance"
LOGS_DIR="${PROJECT_ROOT}/results/logs"
TIMESTAMP="$(date +"%Y%m%d_%H%M%S")"
BLOCKCHAIN_API_URL="${BLOCKCHAIN_API_URL:-http://localhost:3000}"
BASELINE_API_URL="${BASELINE_API_URL:-http://localhost:3002}"

mkdir -p "${RESULTS_DIR}" "${LOGS_DIR}"

# Benchmark execution records the environment used for O1 and H2 evaluation.
{
  echo "timestamp=${TIMESTAMP}"
  echo "project_root=${PROJECT_ROOT}"
  echo "blockchain_api_url=${BLOCKCHAIN_API_URL}"
  echo "baseline_api_url=${BASELINE_API_URL}"
  echo "node_version=$(node --version 2>/dev/null || echo unavailable)"
  echo "npm_version=$(npm --version 2>/dev/null || echo unavailable)"
  echo "docker_version=$(docker --version 2>/dev/null || echo unavailable)"
} > "${LOGS_DIR}/benchmark_environment_${TIMESTAMP}.log"

# Artillery is invoked through npx so the project does not require a global installation.
run_artillery() {
  local name="$1"
  local file="$2"
  local output="${RESULTS_DIR}/${name}_${TIMESTAMP}.json"
  local log="${LOGS_DIR}/${name}_${TIMESTAMP}.log"

  echo "Running ${name} with ${file}"
  npx artillery run "${PROJECT_ROOT}/${file}" --output "${output}" | tee "${log}"
}

# API health checks prevent misleading benchmark output when services are offline.
check_health() {
  local name="$1"
  local url="$2"

  echo "Checking ${name} health at ${url}/health"

  if ! curl --fail --silent --show-error "${url}/health" > "${LOGS_DIR}/${name}_health_${TIMESTAMP}.json"; then
    echo "${name} health check failed. Start the service before running this benchmark."
    exit 1
  fi
}

check_health "blockchain_api" "${BLOCKCHAIN_API_URL}"
check_health "baseline_api" "${BASELINE_API_URL}"

run_artillery "blockchain_throughput" "scripts/load-test/throughput-test.yml"
run_artillery "blockchain_latency" "scripts/load-test/latency-test.yml"
run_artillery "blockchain_concurrent_users" "scripts/load-test/concurrent-users-test.yml"
run_artillery "blockchain_transfer" "scripts/load-test/transfer-test.yml"
run_artillery "baseline_throughput" "scripts/load-test/baseline-throughput-test.yml"

cat > "${RESULTS_DIR}/benchmark_summary_${TIMESTAMP}.md" <<SUMMARY
# Benchmark Summary

Generated at: ${TIMESTAMP}

## Benchmark Files

- blockchain_throughput_${TIMESTAMP}.json
- blockchain_latency_${TIMESTAMP}.json
- blockchain_concurrent_users_${TIMESTAMP}.json
- blockchain_transfer_${TIMESTAMP}.json
- baseline_throughput_${TIMESTAMP}.json

## Assignment Mapping

- O1 is supported by blockchain throughput and latency benchmark reports.
- H2 is supported by the concurrent users benchmark from 10 to 100 arrival-rate levels.
- H3 is supported by comparing audit and provenance lookup behavior between blockchain and centralized baseline systems.

## Interpretation Guidance

Artillery response-time p95 should be checked against the two-second target. Request rate and successful status codes should be reviewed together because failed requests must not be counted as valid blockchain throughput.
SUMMARY

echo "Benchmarks completed. Results are stored in ${RESULTS_DIR}."