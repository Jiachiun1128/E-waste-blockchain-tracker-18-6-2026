#!/usr/bin/env bash

set -euo pipefail

FABRIC_SAMPLES_DIR="${FABRIC_SAMPLES_DIR:-/home/leo/Desktop/FYP/fabric-samples}"
FABRIC_TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-${FABRIC_SAMPLES_DIR}/test-network}"
FABRIC_BIN_DIR="${FABRIC_BIN_DIR:-${FABRIC_SAMPLES_DIR}/bin}"
IMAGE_TAG="${IMAGE_TAG:-2.4.9}"
CA_IMAGE_TAG="${CA_IMAGE_TAG:-1.5.5}"

log_info() {
  printf '%s\n' "[fabric-stop] $1"
}

fail() {
  printf '%s\n' "[fabric-stop][error] $1" >&2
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
  log_info "Stopping Fabric test network."
  ./network.sh down
}

main() {
  require_command docker
  require_command docker-compose
  prepare_environment
  stop_network
  log_info "Fabric network has been stopped."
}

main "$@"