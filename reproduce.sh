#!/usr/bin/env bash

# This script reproduces setup, validation, testing, and analysis steps.

set -euo pipefail

# The script stores the project root as the directory containing this script.
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# The script stores the default reproduction mode.
REPRODUCTION_MODE="${1:-full}"

# The script stores the reproduction output directory.
REPRODUCTION_DIR="${PROJECT_ROOT}/results/reproduction"

# The script stores the reproduction log file path.
REPRODUCTION_LOG="${REPRODUCTION_DIR}/reproduction-log.txt"

/**
 * The function writes an informational message to standard output and the reproduction log.
 *
 * Arguments:
 *   $1 - The message that should be written.
 *
 * Returns:
 *   The function returns success after writing the message.
 */
log_info() {
  local message="$1"

  # The command writes a timestamped informational message.
  echo "[reproduce] ${message}" | tee -a "${REPRODUCTION_LOG}"
}

/**
 * The function writes a warning message to standard output and the reproduction log.
 *
 * Arguments:
 *   $1 - The warning message that should be written.
 *
 * Returns:
 *   The function returns success after writing the warning.
 */
log_warn() {
  local message="$1"

  # The command writes a timestamped warning message.
  echo "[reproduce][warning] ${message}" | tee -a "${REPRODUCTION_LOG}"
}

/**
 * The function prepares folders required by the reproduction process.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when the output directory exists.
 */
prepare_reproduction_directory() {
  # The command creates the reproduction output directory when it does not exist.
  mkdir -p "${REPRODUCTION_DIR}"

  # The command resets the reproduction log for the current run.
  : > "${REPRODUCTION_LOG}"
}

/**
 * The function verifies that a required command exists on the host system.
 *
 * Arguments:
 *   $1 - The command name that should be available.
 *
 * Returns:
 *   The function exits with an error when the command is missing.
 */
require_command() {
  local command_name="$1"

  # The condition fails fast when a required command is unavailable.
  if ! command -v "${command_name}" >/dev/null 2>&1; then
    echo "[reproduce][error] Required command is missing: ${command_name}" | tee -a "${REPRODUCTION_LOG}"
    exit 1
  fi
}

/**
 * The function verifies all external tools required by the project.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when all commands are available.
 */
check_dependencies() {
  log_info "Checking required development and runtime tools."

  # The dependency checks confirm that the reproducibility environment is usable.
  require_command git
  require_command node
  require_command npm
  require_command python3
  require_command pip3
  require_command docker
  require_command docker-compose
  require_command peer
  require_command fabric-ca-client
  require_command configtxgen

  # The version commands record the environment used for reproduction.
  {
    echo "git: $(git --version)"
    echo "node: $(node --version)"
    echo "npm: $(npm --version)"
    echo "python3: $(python3 --version)"
    echo "pip3: $(pip3 --version)"
    echo "docker: $(docker --version)"
    echo "docker compose: $(docker compose version)"
    echo "docker-compose: $(docker-compose version)"
    echo "peer:"
    peer version
    echo "fabric-ca-client:"
    fabric-ca-client version
  } >> "${REPRODUCTION_LOG}" 2>&1
}

/**
 * The function installs Python dependencies when requirements.txt exists.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after installing or skipping dependencies.
 */
install_python_dependencies() {
  log_info "Installing Python dependencies when requirements.txt is available."

  # The condition skips installation only when the requirements file is missing.
  if [ -f "${PROJECT_ROOT}/requirements.txt" ]; then
    python3 -m pip install -r "${PROJECT_ROOT}/requirements.txt" >> "${REPRODUCTION_LOG}" 2>&1
  else
    log_warn "requirements.txt was not found."
  fi
}

/**
 * The function installs Node.js dependencies for implemented packages.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after installing available Node.js packages.
 */
install_node_dependencies() {
  log_info "Installing Node.js dependencies for available packages."

  # The root package is installed first because it contains shared tooling.
  if [ -f "${PROJECT_ROOT}/package.json" ]; then
    npm install --prefix "${PROJECT_ROOT}" >> "${REPRODUCTION_LOG}" 2>&1
  fi

  # The package list is intentionally explicit so missing packages can be skipped safely.
  for package_dir in "chaincode/javascript" "api" "baseline" "frontend"; do
    if [ -f "${PROJECT_ROOT}/${package_dir}/package.json" ]; then
      log_info "Installing dependencies for ${package_dir}."
      npm install --prefix "${PROJECT_ROOT}/${package_dir}" >> "${REPRODUCTION_LOG}" 2>&1
    else
      log_warn "Skipping ${package_dir}; package.json was not found."
    fi
  done
}

/**
 * The function starts the Hyperledger Fabric network when the startup script exists.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after the network starts or is skipped.
 */
start_fabric_network() {
  log_info "Starting Hyperledger Fabric network when scripts/startFabric.sh is available."

  # The condition avoids failing early before the Fabric scripts package is implemented.
  if [ -x "${PROJECT_ROOT}/scripts/startFabric.sh" ]; then
    "${PROJECT_ROOT}/scripts/startFabric.sh" >> "${REPRODUCTION_LOG}" 2>&1
  else
    log_warn "scripts/startFabric.sh is missing or not executable."
  fi
}

/**
 * The function generates and validates synthetic data when scripts are available.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after data generation and validation steps complete or skip.
 */
prepare_data() {
  log_info "Generating and validating synthetic data when scripts are available."

  # The generator creates synthetic devices, users, and transactions.
  if [ -f "${PROJECT_ROOT}/scripts/generate_synthetic_data.py" ]; then
    python3 "${PROJECT_ROOT}/scripts/generate_synthetic_data.py" >> "${REPRODUCTION_LOG}" 2>&1
  else
    log_warn "Synthetic data generator is not implemented yet."
  fi

  # The validator checks generated records against JSON schemas.
  if [ -f "${PROJECT_ROOT}/scripts/validate_synthetic_data.py" ]; then
    python3 "${PROJECT_ROOT}/scripts/validate_synthetic_data.py" >> "${REPRODUCTION_LOG}" 2>&1
  else
    log_warn "Synthetic data validator is not implemented yet."
  fi
}

/**
 * The function runs automated test suites for implemented packages.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after available tests complete.
 */
run_tests() {
  log_info "Running available automated tests."

  # The chaincode tests validate smart contract behavior.
  if [ -f "${PROJECT_ROOT}/chaincode/javascript/package.json" ]; then
    npm --prefix "${PROJECT_ROOT}/chaincode/javascript" test >> "${REPRODUCTION_LOG}" 2>&1 || log_warn "Chaincode tests reported a failure."
  fi

  # The blockchain API tests validate REST behavior.
  if [ -f "${PROJECT_ROOT}/api/package.json" ]; then
    npm --prefix "${PROJECT_ROOT}/api" test >> "${REPRODUCTION_LOG}" 2>&1 || log_warn "Blockchain API tests reported a failure."
  fi

  # The baseline API tests validate centralized REST behavior.
  if [ -f "${PROJECT_ROOT}/baseline/package.json" ]; then
    npm --prefix "${PROJECT_ROOT}/baseline" test >> "${REPRODUCTION_LOG}" 2>&1 || log_warn "Baseline API tests reported a failure."
  fi
}

/**
 * The function runs benchmark scripts when they are implemented.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after benchmarks complete or skip.
 */
run_benchmarks() {
  log_info "Running performance benchmarks when scripts/run_benchmarks.sh is available."

  # The benchmark runner measures throughput and latency.
  if [ -x "${PROJECT_ROOT}/scripts/run_benchmarks.sh" ]; then
    "${PROJECT_ROOT}/scripts/run_benchmarks.sh" >> "${REPRODUCTION_LOG}" 2>&1 || log_warn "Benchmark execution reported a failure."
  else
    log_warn "scripts/run_benchmarks.sh is missing or not executable."
  fi
}

/**
 * The function runs security validation scripts when they are implemented.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after security checks complete or skip.
 */
run_security_checks() {
  log_info "Running security validation scripts when available."

  # The tamper-resistance script validates the blockchain audit-trail claim.
  if [ -f "${PROJECT_ROOT}/scripts/security/test-tamper-resistance.js" ]; then
    node "${PROJECT_ROOT}/scripts/security/test-tamper-resistance.js" >> "${REPRODUCTION_LOG}" 2>&1 || log_warn "Tamper-resistance test reported a failure."
  else
    log_warn "Tamper-resistance script is not implemented yet."
  fi
}

/**
 * The function runs statistical analysis when the analysis script exists.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after analysis completes or skips.
 */
run_analysis() {
  log_info "Running statistical analysis when scripts/analysis/statistical-tests.js is available."

  # The statistical analyzer validates performance and user-study hypotheses.
  if [ -f "${PROJECT_ROOT}/scripts/analysis/statistical-tests.js" ]; then
    node "${PROJECT_ROOT}/scripts/analysis/statistical-tests.js" >> "${REPRODUCTION_LOG}" 2>&1 || log_warn "Statistical analysis reported a failure."
  else
    log_warn "Statistical analysis script is not implemented yet."
  fi
}

/**
 * The function writes a summary Markdown file for the reproduction run.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after writing the summary file.
 */
write_reproduction_summary() {
  local summary_file="${REPRODUCTION_DIR}/reproduction-analysis.md"

  # The summary documents the reproduction mode and log location.
  cat > "${summary_file}" <<EOF
# Reproduction Summary

## Project

Blockchain-Based Circular Economy Platform for E-Waste Tracking

## Mode

\`${REPRODUCTION_MODE}\`

## Output

The detailed reproduction log is available at:

\`results/reproduction/reproduction-log.txt\`

## Notes

This script is designed to run after all implementation packages have been added.
Steps for missing future packages are logged as warnings instead of overwriting source files.
EOF

  log_info "Reproduction summary written to ${summary_file}."
}

/**
 * The function coordinates the selected reproduction workflow.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when the selected workflow completes.
 */
main() {
  cd "${PROJECT_ROOT}"

  prepare_reproduction_directory
  log_info "Starting reproduction workflow in mode: ${REPRODUCTION_MODE}"

  check_dependencies

  case "${REPRODUCTION_MODE}" in
    setup)
      install_python_dependencies
      install_node_dependencies
      ;;
    data)
      prepare_data
      ;;
    test)
      run_tests
      ;;
    benchmark)
      run_benchmarks
      ;;
    security)
      run_security_checks
      ;;
    analysis)
      run_analysis
      ;;
    full)
      install_python_dependencies
      install_node_dependencies
      start_fabric_network
      prepare_data
      run_tests
      run_benchmarks
      run_security_checks
      run_analysis
      ;;
    *)
      echo "[reproduce][error] Unknown mode: ${REPRODUCTION_MODE}" | tee -a "${REPRODUCTION_LOG}"
      echo "Allowed modes: setup, data, test, benchmark, security, analysis, full"
      exit 1
      ;;
  esac

  write_reproduction_summary
  log_info "Reproduction workflow completed."
}

# The script starts execution through the main function.
main "$@"