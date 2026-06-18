#!/usr/bin/env bash

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FABRIC_SAMPLES_DIR="${FABRIC_SAMPLES_DIR:-/home/leo/Desktop/FYP/fabric-samples}"
FABRIC_TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-${FABRIC_SAMPLES_DIR}/test-network}"
FABRIC_BIN_DIR="${FABRIC_BIN_DIR:-${FABRIC_SAMPLES_DIR}/bin}"
IMAGE_TAG="${IMAGE_TAG:-2.4.9}"
CA_IMAGE_TAG="${CA_IMAGE_TAG:-1.5.5}"

log_info() {
  printf '%s\n' "[fabric-clean] $1"
}

fail() {
  printf '%s\n' "[fabric-clean][error] $1" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command is missing: $1"
}

prepare_environment() {
  [ -d "${FABRIC_TEST_NETWORK_DIR}" ] || fail "Fabric test-network directory does not exist: ${FABRIC_TEST_NETWORK_DIR}"
  export PATH="${FABRIC_BIN_DIR}:${PATH}"
  export IMAGE_TAG
  export CA_IMAGE_TAG
}

stop_network() {
  cd "${FABRIC_TEST_NETWORK_DIR}"
  log_info "Stopping Fabric test network and removing generated Fabric runtime artifacts."
  ./network.sh down
}

clean_project_runtime_files() {
  log_info "Cleaning generated project runtime files while preserving source files."

  find "${PROJECT_ROOT}/api/wallet" -mindepth 1 ! -name ".gitkeep" -exec rm -rf {} + 2>/dev/null || true
  find "${PROJECT_ROOT}/results/logs" -type f -name "*.log" -delete 2>/dev/null || true
  find "${PROJECT_ROOT}/results/performance" -type f -name "*.json" -delete 2>/dev/null || true
  find "${PROJECT_ROOT}/results/security" -type f -name "*.json" -delete 2>/dev/null || true
  find "${PROJECT_ROOT}/results/user-study" -type f -name "*.json" -delete 2>/dev/null || true
  find "${PROJECT_ROOT}/results/charts" -type f \( -name "*.png" -o -name "*.jpg" -o -name "*.svg" \) -delete 2>/dev/null || true
}

main() {
  require_command docker
  require_command docker-compose
  prepare_environment
  stop_network
  clean_project_runtime_files
  log_info "Fabric runtime cleanup completed."
}

main "$@"