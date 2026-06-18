"use strict";

/**
 * Service responsible for provenance reports and audit interpretation.
 */
class AuditService {
  /**
   * Creates an audit service with device access.
   *
   * @param {object} dependencies Service dependencies.
   * @param {object} dependencies.deviceService Device service used for ledger queries.
   * @param {object} dependencies.logger Structured logger instance.
   */
  constructor({ deviceService, logger }) {
    this.deviceService = deviceService;
    this.logger = logger || console;
  }

  /**
   * Builds a complete provenance report for one e-waste device.
   *
   * @param {string} deviceId Device identifier.
   * @param {object} context Request execution context.
   * @returns {Promise<object>} Provenance report.
   */
  async getAuditReport(deviceId, context) {
    const startedAt = process.hrtime.bigint();
    const device = await this.deviceService.getDeviceById(deviceId, context);
    const fabricHistory = await this.deviceService.getDeviceHistory(deviceId, context);
    const lifecycleEvents = this.extractLifecycleEvents(device, fabricHistory);
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1000000;

    return {
      deviceId,
      device,
      lifecycleEvents,
      verification: this.verifyLifecycle(device, lifecycleEvents),
      auditMetrics: {
        lookupTimeMs: Number(durationMs.toFixed(2)),
        historyRecordCount: fabricHistory.length,
        lifecycleEventCount: lifecycleEvents.length,
        generatedAt: new Date().toISOString()
      },
      requestedBy: {
        userId: context.userId,
        fullName: context.fullName,
        email: context.email,
        organizationMsp: context.organizationMsp,
        organizationName: context.organizationName,
        role: context.organizationRole
      }
    };
  }

  /**
   * Extracts normalized lifecycle events from the latest device state and Fabric history.
   *
   * @param {object} device Current device state.
   * @param {Array<object>} fabricHistory Fabric world-state history.
   * @returns {Array<object>} Normalized lifecycle events.
   */
  extractLifecycleEvents(device, fabricHistory) {
    if (device.transactionHistory && Array.isArray(device.transactionHistory) && device.transactionHistory.length > 0) {
      return device.transactionHistory.map((event, index) => ({
        sequence: index + 1,
        transactionId: event.transactionId,
        action: event.action,
        fromOwner: event.fromOwner,
        toOwner: event.toOwner,
        statusBefore: event.statusBefore,
        statusAfter: event.statusAfter,
        timestamp: event.timestamp,
        location: event.location,
        evidenceHash: event.evidenceHash,
        notes: event.notes
      }));
    }

    return fabricHistory
      .filter((entry) => entry.value)
      .map((entry, index) => ({
        sequence: index + 1,
        transactionId: entry.txId,
        action: "STATE_UPDATE",
        fromOwner: null,
        toOwner: entry.value.currentOwner,
        statusBefore: null,
        statusAfter: entry.value.status,
        timestamp: entry.timestamp,
        location: null,
        evidenceHash: null,
        notes: `Ledger state update for ${entry.value.deviceId}`
      }));
  }

  /**
   * Verifies lifecycle completeness and Malaysia-focused custody consistency.
   *
   * @param {object} device Current device state.
   * @param {Array<object>} lifecycleEvents Normalized lifecycle events.
   * @returns {object} Verification summary.
   */
  verifyLifecycle(device, lifecycleEvents) {
    const expectedStatusByOwner = {
      Org1MSP: "MANUFACTURED",
      Org2MSP: "IN_COLLECTION",
      Org3MSP: ["IN_RECYCLING", "RECYCLED"]
    };

    const issues = [];

    if (lifecycleEvents.length === 0) {
      issues.push("No lifecycle events were found for the device.");
    }

    if (lifecycleEvents[0] && lifecycleEvents[0].action !== "CREATED") {
      issues.push("The first lifecycle event is not CREATED.");
    }

    for (const event of lifecycleEvents) {
      if (event.location && event.location.country !== "Malaysia") {
        issues.push(`Lifecycle event ${event.sequence} does not belong to Malaysia.`);
      }

      const expectedStatus = expectedStatusByOwner[event.toOwner];

      if (Array.isArray(expectedStatus) && !expectedStatus.includes(event.statusAfter)) {
        issues.push(`Lifecycle event ${event.sequence} has an unexpected status for ${event.toOwner}.`);
      }

      if (typeof expectedStatus === "string" && event.statusAfter !== expectedStatus) {
        issues.push(`Lifecycle event ${event.sequence} has an unexpected status for ${event.toOwner}.`);
      }
    }

    return {
      isComplete: lifecycleEvents.length >= 1,
      isMalaysiaFocused: lifecycleEvents.every((event) => !event.location || event.location.country === "Malaysia"),
      finalOwnerMatchesDevice: lifecycleEvents.length === 0 || lifecycleEvents[lifecycleEvents.length - 1].toOwner === device.currentOwner,
      finalStatusMatchesDevice: lifecycleEvents.length === 0 || lifecycleEvents[lifecycleEvents.length - 1].statusAfter === device.status,
      issues,
      trusted: issues.length === 0
    };
  }
}

/**
 * Creates an audit service instance.
 *
 * @param {object} dependencies Service dependencies.
 * @returns {AuditService} Audit service instance.
 */
function createAuditService(dependencies) {
  return new AuditService(dependencies);
}

module.exports = {
  AuditService,
  createAuditService
};