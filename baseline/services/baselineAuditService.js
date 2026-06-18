"use strict";

/**
 * Service for centralized SQL baseline audit reporting.
 */
class BaselineAuditService {
  /**
   * Creates a baseline audit service.
   *
   * @param {object} dependencies Service dependencies.
   */
  constructor({ deviceService, logger }) {
    this.deviceService = deviceService;
    this.logger = logger || console;
  }

  /**
   * Builds a centralized baseline provenance report for one device.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} context Request context.
   * @returns {Promise<object>} Baseline audit report.
   */
  async getAuditReport(deviceId, context = {}) {
    const startedAt = process.hrtime.bigint();
    const device = await this.deviceService.getDeviceById(deviceId);
    const history = await this.deviceService.getDeviceHistory(deviceId);
    const lookupTimeMs = Number(process.hrtime.bigint() - startedAt) / 1000000;

    return {
      baselineType: "CENTRALIZED_POSTGRESQL",
      deviceId,
      device,
      lifecycleEvents: history.map((event, index) => ({
        sequence: index + 1,
        ...event
      })),
      verification: this.verifyLifecycle(device, history),
      auditMetrics: {
        lookupTimeMs: Number(lookupTimeMs.toFixed(2)),
        historyRecordCount: history.length,
        lifecycleEventCount: history.length,
        generatedAt: new Date().toISOString()
      },
      requestedBy: {
        userId: context.userId,
        fullName: context.fullName,
        email: context.email,
        organizationMsp: context.organizationMsp,
        organizationName: context.organizationName,
        role: context.role
      }
    };
  }

  /**
   * Verifies centralized baseline provenance consistency.
   *
   * @param {object} device Device record.
   * @param {Array<object>} history Transaction history.
   * @returns {object} Verification summary.
   */
  verifyLifecycle(device, history) {
    const issues = [];

    if (history.length === 0) {
      issues.push("No centralized transaction records were found for the device.");
    }

    if (history[0] && history[0].action !== "CREATED") {
      issues.push("The first centralized transaction is not CREATED.");
    }

    if (history.length > 0) {
      const finalEvent = history[history.length - 1];

      if (finalEvent.toOwner !== device.currentOwner) {
        issues.push("The latest transaction owner does not match the device current owner.");
      }

      if (finalEvent.statusAfter !== device.status) {
        issues.push("The latest transaction status does not match the device status.");
      }
    }

    for (const event of history) {
      if (event.location.country !== "Malaysia") {
        issues.push(`Transaction ${event.transactionId} is not located in Malaysia.`);
      }
    }

    return {
      trusted: issues.length === 0,
      isMalaysiaFocused: history.every((event) => event.location.country === "Malaysia"),
      finalOwnerMatchesDevice: history.length === 0 || history[history.length - 1].toOwner === device.currentOwner,
      finalStatusMatchesDevice: history.length === 0 || history[history.length - 1].statusAfter === device.status,
      tamperEvidenceLevel: "LOWER_THAN_BLOCKCHAIN",
      explanation:
        "The centralized PostgreSQL baseline supports fast lookup but historical records can be changed by privileged database access unless additional audit controls are enabled.",
      issues
    };
  }
}

/**
 * Creates a centralized baseline audit service.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {BaselineAuditService} Audit service instance.
 */
function createBaselineAuditService(dependencies) {
  return new BaselineAuditService(dependencies);
}

module.exports = {
  BaselineAuditService,
  createBaselineAuditService
};