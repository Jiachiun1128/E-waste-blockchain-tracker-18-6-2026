#!/usr/bin/env bash

# This script creates the required project folders and placeholders.

set -euo pipefail

# The script stores the project root as the directory from which the script is executed.
PROJECT_ROOT="$(pwd)"

# The script defines all directories required by the final project structure.
REQUIRED_DIRECTORIES=(
  ".github/workflows"
  "chaincode/javascript/lib"
  "chaincode/javascript/test/helpers"
  "network/compose/docker"
  "network/configtx"
  "network/organizations/cryptogen"
  "network/organizations/fabric-ca/org1"
  "network/organizations/fabric-ca/org2"
  "network/organizations/fabric-ca/org3"
  "network/organizations/fabric-ca/org4"
  "network/organizations/fabric-ca/ordererOrg"
  "network/channel-artifacts"
  "network/system-genesis-block"
  "api/routes"
  "api/controllers"
  "api/services"
  "api/utils"
  "api/middleware"
  "api/wallet"
  "api/test"
  "baseline/db/migrations"
  "baseline/routes"
  "baseline/controllers"
  "baseline/services"
  "baseline/test"
  "frontend/public"
  "frontend/src/api"
  "frontend/src/components"
  "frontend/src/pages"
  "frontend/src/hooks"
  "frontend/src/utils"
  "frontend/src/styles"
  "config"
  "data/raw"
  "data/processed"
  "data/schemas"
  "scripts/load-test"
  "scripts/security"
  "scripts/user-study"
  "scripts/analysis"
  "scripts/reproduction"
  "docker/nginx"
  "docker/postgres"
  "monitoring/prometheus"
  "monitoring/grafana/dashboards"
  "monitoring/grafana/provisioning"
  "monitoring/alertmanager"
  "results/performance"
  "results/security"
  "results/user-study"
  "results/charts"
  "results/logs"
  "results/reproduction"
  "reports"
  "docs/diagrams"
  "demo/screenshots"
  "demo/walkthrough"
  "tests/integration"
  "tests/e2e"
  "tests/fixtures"
)

# The script defines placeholder files used to preserve empty folders in Git.
GITKEEP_FILES=(
  "api/wallet/.gitkeep"
  "network/channel-artifacts/.gitkeep"
  "network/system-genesis-block/.gitkeep"
  "data/raw/.gitkeep"
  "data/processed/.gitkeep"
  "results/performance/.gitkeep"
  "results/security/.gitkeep"
  "results/user-study/.gitkeep"
  "results/charts/.gitkeep"
  "results/logs/.gitkeep"
  "results/reproduction/.gitkeep"
  "monitoring/grafana/dashboards/.gitkeep"
  "monitoring/grafana/provisioning/.gitkeep"
  "demo/screenshots/.gitkeep"
)

# The script defines top-level files that should exist in the project root.
ROOT_FILES=(
  ".gitignore"
  ".env.example"
  "LICENSE"
  "README.md"
  "package.json"
  "requirements.txt"
  "docker-compose.yml"
  "docker-compose.dev.yml"
  "setup_project.sh"
  "reproduce.sh"
)

/**
 * The function writes an informational message with a consistent prefix.
 *
 * Arguments:
 *   $1 - The message that should be displayed.
 *
 * Returns:
 *   The function returns success after writing the message.
 */
log_info() {
  echo "[setup] $1"
}

/**
 * The function creates all required directories for the project.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when all directories exist.
 */
create_directories() {
  log_info "Creating required project directories."

  # The loop creates each directory without failing when it already exists.
  for directory in "${REQUIRED_DIRECTORIES[@]}"; do
    mkdir -p "${PROJECT_ROOT}/${directory}"
  done
}

/**
 * The function creates .gitkeep files for intentionally empty folders.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when all placeholders exist.
 */
create_gitkeep_files() {
  log_info "Creating .gitkeep placeholder files."

  # The loop creates each placeholder without overwriting project source files.
  for file_path in "${GITKEEP_FILES[@]}"; do
    touch "${PROJECT_ROOT}/${file_path}"
  done
}

/**
 * The function creates missing root files without overwriting existing content.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when all root files exist.
 */
create_missing_root_files() {
  log_info "Ensuring required root files exist."

  # The loop creates only missing root files so existing work remains safe.
  for file_path in "${ROOT_FILES[@]}"; do
    if [ ! -e "${PROJECT_ROOT}/${file_path}" ]; then
      touch "${PROJECT_ROOT}/${file_path}"
    fi
  done
}

/**
 * The function applies executable permissions to shell scripts.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after permissions are applied.
 */
set_script_permissions() {
  log_info "Applying executable permissions to shell scripts."

  # The command makes known root scripts executable when they exist.
  chmod +x "${PROJECT_ROOT}/setup_project.sh" 2>/dev/null || true
  chmod +x "${PROJECT_ROOT}/reproduce.sh" 2>/dev/null || true

  # The command makes future project scripts executable when they exist.
  find "${PROJECT_ROOT}/scripts" -type f -name "*.sh" -exec chmod +x {} \; 2>/dev/null || true
}

/**
 * The function prints a concise setup summary.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success after printing the summary.
 */
print_summary() {
  log_info "Project foundation is ready."
  echo
  echo "Project root: ${PROJECT_ROOT}"
  echo "Next step: begin Package 2 after Package 1 files are verified."
  echo
}

/**
 * The function coordinates the complete setup process.
 *
 * Arguments:
 *   None.
 *
 * Returns:
 *   The function returns success when the setup process completes.
 */
main() {
  create_directories
  create_gitkeep_files
  create_missing_root_files
  set_script_permissions
  print_summary
}

# The script starts execution through the main function.
main "$@"