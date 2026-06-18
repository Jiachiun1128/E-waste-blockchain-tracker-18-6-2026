import React, { useEffect, useState } from "react";
import { FileSearch, ShieldAlert, ShieldCheck } from "lucide-react";
import LoadingSpinner from "./LoadingSpinner";
import StatusBadge from "./StatusBadge";
import { blockchainApi } from "../api/blockchainApi";
import { baselineApi } from "../api/baselineApi";
import { formatDateTime } from "../utils/formatDate";
import { getOwnerLabel } from "../utils/statusMapper";

/**
 * Renders an audit report panel for blockchain or centralized baseline provenance.
 *
 * @param {object} props Component properties.
 * @param {string} props.source Active backend source.
 * @param {string} props.deviceId Selected device identifier.
 * @returns {JSX.Element} Audit panel.
 */
function AuditPanel({ source = "blockchain", deviceId = "" }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /**
   * Loads the audit report for the selected device and source.
   *
   * @returns {Promise<void>} Resolves after audit loading completes.
   */
  async function loadAuditReport() {
    if (!deviceId) {
      setReport(null);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const api = source === "baseline" ? baselineApi : blockchainApi;
      const data = await api.getAuditReport(deviceId);

      setReport(data);
    } catch (requestError) {
      setReport(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAuditReport();
  }, [source, deviceId]);

  if (!deviceId) {
    return (
      <section className="audit-panel">
        <div className="empty-state">
          <FileSearch size={28} />
          <p>Select a device to generate an audit report.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="audit-panel">
      <div className="section-heading">
        <div>
          <h2>Audit Report</h2>
          <p>Provenance verification for regulatory and stakeholder review.</p>
        </div>
        <FileSearch size={24} />
      </div>

      {loading && <LoadingSpinner label={`Generating audit report for ${deviceId}`} />}
      {error && <div className="error-banner">{error}</div>}

      {report && (
        <div className="audit-content">
          <div className={report.verification?.trusted ? "audit-status trusted" : "audit-status warning"}>
            {report.verification?.trusted ? <ShieldCheck size={24} /> : <ShieldAlert size={24} />}
            <div>
              <strong>{report.verification?.trusted ? "Trusted Provenance" : "Review Required"}</strong>
              <span>
                {report.verification?.isMalaysiaFocused
                  ? "All recorded locations are Malaysia-focused."
                  : "One or more locations require verification."}
              </span>
            </div>
          </div>

          <dl className="audit-grid">
            <div>
              <dt>Device ID</dt>
              <dd>{report.deviceId}</dd>
            </div>
            <div>
              <dt>Current Owner</dt>
              <dd>{getOwnerLabel(report.device?.currentOwner)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={report.device?.status} />
              </dd>
            </div>
            <div>
              <dt>Lookup Time</dt>
              <dd>{report.auditMetrics?.lookupTimeMs || 0} ms</dd>
            </div>
            <div>
              <dt>History Records</dt>
              <dd>{report.auditMetrics?.historyRecordCount || 0}</dd>
            </div>
            <div>
              <dt>Generated</dt>
              <dd>{formatDateTime(report.auditMetrics?.generatedAt)}</dd>
            </div>
          </dl>

          {report.verification?.issues?.length > 0 && (
            <div className="audit-issues">
              <h3>Verification Issues</h3>
              <ul>
                {report.verification.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="audit-events">
            <h3>Lifecycle Events</h3>
            {(report.lifecycleEvents || []).map((event, index) => (
              <article key={`${event.transactionId}-${index}`} className="audit-event">
                <span>{index + 1}</span>
                <div>
                  <strong>{event.action}</strong>
                  <p>
                    {getOwnerLabel(event.fromOwner)} → {getOwnerLabel(event.toOwner)}
                  </p>
                  <small>{formatDateTime(event.timestamp)}</small>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default AuditPanel;