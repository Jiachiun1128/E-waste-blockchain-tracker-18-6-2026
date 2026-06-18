#!/usr/bin/env bash

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FYP_ROOT="$(cd "${PROJECT_ROOT}/.." && pwd)"

FABRIC_SAMPLES_DIR="${FABRIC_SAMPLES_DIR:-${FYP_ROOT}/fabric-samples}"
FABRIC_TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-${FABRIC_SAMPLES_DIR}/test-network}"
FABRIC_BIN_DIR="${FABRIC_BIN_DIR:-${FABRIC_SAMPLES_DIR}/bin}"

CHANNEL_NAME="${FABRIC_CHANNEL_NAME:-mychannel}"
CHAINCODE_NAME="${FABRIC_CHAINCODE_NAME:-ewaste}"
CHAINCODE_LANGUAGE="${FABRIC_CHAINCODE_LANGUAGE:-javascript}"
CHAINCODE_PATH="${FABRIC_CHAINCODE_PATH:-${PROJECT_ROOT}/chaincode/javascript}"
CHAINCODE_VERSION="${FABRIC_CHAINCODE_VERSION:-1.0}"
CHAINCODE_SEQUENCE="${FABRIC_CHAINCODE_SEQUENCE:-1}"

FABRIC_IMAGE_TAG="${FABRIC_IMAGE_TAG:-2.4.9}"
FABRIC_CA_IMAGE_TAG="${FABRIC_CA_IMAGE_TAG:-1.5.5}"
FABRIC_NODEENV_IMAGE_TAG="${FABRIC_NODEENV_IMAGE_TAG:-2.4}"

log_info() {
  printf '%s\n' "[fabric-start] $1"
}

fail() {
  printf '%s\n' "[fabric-start][error] $1" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command is missing: $1"
}

ensure_paths() {
  [ -d "${FABRIC_SAMPLES_DIR}" ] || fail "Fabric samples directory does not exist: ${FABRIC_SAMPLES_DIR}"
  [ -d "${FABRIC_TEST_NETWORK_DIR}" ] || fail "Fabric test-network directory does not exist: ${FABRIC_TEST_NETWORK_DIR}"
  [ -d "${FABRIC_BIN_DIR}" ] || fail "Fabric binary directory does not exist: ${FABRIC_BIN_DIR}"
  [ -d "${CHAINCODE_PATH}" ] || fail "Chaincode path does not exist: ${CHAINCODE_PATH}"
  [ -f "${CHAINCODE_PATH}/package.json" ] || fail "Chaincode package.json does not exist: ${CHAINCODE_PATH}/package.json"
}

ensure_docker_access() {
  docker ps >/dev/null 2>&1 || fail "Docker daemon is not accessible by the current user. Add the user to the docker group, log out, then log in again."
}

ensure_compose_compatibility() {
  if ! command -v docker-compose >/dev/null 2>&1; then
    fail "docker-compose compatibility command is missing. Install Docker Compose compatibility before running Fabric samples."
  fi
}

prepare_environment() {
  export PATH="${FABRIC_BIN_DIR}:${PATH}"
  export IMAGE_TAG="${FABRIC_IMAGE_TAG}"
  export CA_IMAGE_TAG="${FABRIC_CA_IMAGE_TAG}"

  export TMPDIR="/mnt/fypdata/tmp"
  export TEMP="/mnt/fypdata/tmp"
  export TMP="/mnt/fypdata/tmp"
  export npm_config_cache="/mnt/fypdata/npm-cache"
  export DOCKER_TMPDIR="/mnt/fypdata/tmp"
  export FABRIC_LOGGING_SPEC="${FABRIC_LOGGING_SPEC:-INFO}"

  log_info "Project root: ${PROJECT_ROOT}"
  log_info "Fabric samples directory: ${FABRIC_SAMPLES_DIR}"
  log_info "Fabric test-network directory: ${FABRIC_TEST_NETWORK_DIR}"
  log_info "Fabric binary directory: ${FABRIC_BIN_DIR}"
  log_info "Channel name: ${CHANNEL_NAME}"
  log_info "Chaincode name: ${CHAINCODE_NAME}"
  log_info "Chaincode path: ${CHAINCODE_PATH}"
  log_info "Fabric image tag: ${FABRIC_IMAGE_TAG}"
  log_info "Fabric CA image tag: ${FABRIC_CA_IMAGE_TAG}"
  log_info "Fabric nodeenv image tag: ${FABRIC_NODEENV_IMAGE_TAG}"
  log_info "Temporary directory: ${TMPDIR}"
  log_info "NPM cache directory: ${npm_config_cache}"
}

prepare_chaincode_package() {
  log_info "Preparing chaincode package ignore rules."

  cat > "${CHAINCODE_PATH}/.fabricignore" <<'EOF'
node_modules
test
coverage
.nyc_output
.git
.gitignore
.eslintrc.json
README.md
*.log
EOF

  log_info "Validating chaincode package metadata."

  node - <<NODE
const fs = require("fs");
const packagePath = "${CHAINCODE_PATH}/package.json";
const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));

delete pkg["engine-strict"];
delete pkg.engineStrict;

pkg.engines = {
  node: ">=16 <=20"
};

fs.writeFileSync(packagePath, JSON.stringify(pkg, null, 2) + "\\n");
NODE
}

pull_and_tag_fabric_images() {
  log_info "Pulling exact Hyperledger Fabric Docker images."

  docker pull "hyperledger/fabric-peer:${FABRIC_IMAGE_TAG}"
  docker pull "hyperledger/fabric-orderer:${FABRIC_IMAGE_TAG}"
  docker pull "hyperledger/fabric-tools:${FABRIC_IMAGE_TAG}"
  docker pull "hyperledger/fabric-ca:${FABRIC_CA_IMAGE_TAG}"
  docker pull "couchdb:3.1.1"

  log_info "Pulling Fabric Node.js chaincode builder image."

  docker pull "hyperledger/fabric-nodeenv:${FABRIC_NODEENV_IMAGE_TAG}"

  log_info "Tagging Fabric images as latest for this Fabric sample network."

  docker tag "hyperledger/fabric-peer:${FABRIC_IMAGE_TAG}" "hyperledger/fabric-peer:latest"
  docker tag "hyperledger/fabric-orderer:${FABRIC_IMAGE_TAG}" "hyperledger/fabric-orderer:latest"
  docker tag "hyperledger/fabric-tools:${FABRIC_IMAGE_TAG}" "hyperledger/fabric-tools:latest"
  docker tag "hyperledger/fabric-ca:${FABRIC_CA_IMAGE_TAG}" "hyperledger/fabric-ca:latest"

  docker tag "hyperledger/fabric-nodeenv:${FABRIC_NODEENV_IMAGE_TAG}" "hyperledger/fabric-nodeenv:${FABRIC_IMAGE_TAG}"
  docker tag "hyperledger/fabric-nodeenv:${FABRIC_NODEENV_IMAGE_TAG}" "hyperledger/fabric-nodeenv:latest"
}

clean_previous_chaincode_images() {
  log_info "Removing old generated chaincode Docker images."

  docker images --format "{{.Repository}}:{{.Tag}} {{.ID}}" \
    | awk '/dev-peer/ {print $2}' \
    | xargs -r docker rmi -f || true

  rm -f "${FABRIC_TEST_NETWORK_DIR}/${CHAINCODE_NAME}.tar.gz"
  rm -f "${PROJECT_ROOT}/${CHAINCODE_NAME}.tar.gz"
}

copy_connection_profiles() {
  mkdir -p "${PROJECT_ROOT}/config"

  if [ -f "${FABRIC_TEST_NETWORK_DIR}/organizations/peerOrganizations/org1.example.com/connection-org1.json" ]; then
    cp "${FABRIC_TEST_NETWORK_DIR}/organizations/peerOrganizations/org1.example.com/connection-org1.json" \
      "${PROJECT_ROOT}/config/connection-org1.json"
  fi

  if [ -f "${FABRIC_TEST_NETWORK_DIR}/organizations/peerOrganizations/org2.example.com/connection-org2.json" ]; then
    cp "${FABRIC_TEST_NETWORK_DIR}/organizations/peerOrganizations/org2.example.com/connection-org2.json" \
      "${PROJECT_ROOT}/config/connection-org2.json"
  fi
}

start_network() {
  cd "${FABRIC_TEST_NETWORK_DIR}"

  log_info "Stopping any existing Fabric test network."
  ./network.sh down || true

  clean_previous_chaincode_images

  log_info "Starting Fabric test network with Certificate Authorities and CouchDB."
  ./network.sh up createChannel -ca -c "${CHANNEL_NAME}" -s couchdb

  log_info "Deploying chaincode ${CHAINCODE_NAME} from ${CHAINCODE_PATH}."
  ./network.sh deployCC \
    -c "${CHANNEL_NAME}" \
    -ccn "${CHAINCODE_NAME}" \
    -ccp "${CHAINCODE_PATH}" \
    -ccl "${CHAINCODE_LANGUAGE}" \
    -ccv "${CHAINCODE_VERSION}" \
    -ccs "${CHAINCODE_SEQUENCE}"

  copy_connection_profiles
}

print_summary() {
  log_info "Fabric network is running."
  log_info "Channel: ${CHANNEL_NAME}"
  log_info "Chaincode: ${CHAINCODE_NAME}"
  log_info "Chaincode version: ${CHAINCODE_VERSION}"
  log_info "Chaincode sequence: ${CHAINCODE_SEQUENCE}"
  log_info "Connection profiles are available in ${PROJECT_ROOT}/config."

  log_info "Running containers:"
  docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
}

main() {
  require_command docker
  require_command docker-compose
  require_command peer
  require_command fabric-ca-client
  require_command configtxgen
  require_command node

  ensure_paths
  ensure_docker_access
  ensure_compose_compatibility
  prepare_environment
  prepare_chaincode_package
  pull_and_tag_fabric_images
  start_network
  print_summary
}

main "$@"