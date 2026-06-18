import React from "react";
import { History } from "lucide-react";
import LoadingSpinner from "./LoadingSpinner";
import StatusBadge from "./StatusBadge";
import { formatDateTime } from "../utils/formatDate";
import { getOwnerLabel } from "../utils/statusMapper";

/**
 * Renders provenance history for a selected device.
 *
 * @param {object} props Component properties.
 * @param {string} props.deviceId Active device identifier.
 * @param {Array<object>} props.history Provenance events.
 * @param {boolean} props.loading Indicates whether history is loading.
 * @param {string} props.error Error message.
 * @returns {JSX.Element} Device history component.
 */
function DeviceHistory({ deviceId = "", history = [], loading = false, error = "" }) {
  return (
    <section className="device-history-component">
      <div className="section-heading">
        <div>
          <h2>Provenance History</h2>
          <p>Chronological chain-of-custody evidence for the selected e-waste item.</p>
        </div>
        <History size={24} />
      </div>

      {!deviceId && (
        <div className="empty-state">
          <History size={28} />
          <p>Select a device to inspect its provenance history.</p>
        </div>
      )}

      {deviceId && loading && <LoadingSpinner label={`Loading history for ${deviceId}`} />}
      {deviceId && error && <div className="error-banner">{error}</div>}

      {deviceId && !loading && !error && history.length === 0 && (
        <div className="empty-state">
          <p>No provenance records were returned for {deviceId}.</p>
        </div>
      )}

      {deviceId && history.length > 0 && (
        <div className="history-list">
          {history.map((record, index) => {
            const event = normalizeHistoryRecord(record);

            return (
              <article key={`${event.transactionId}-${index}`} className="history-item expanded">
                <span>{index + 1}</span>
                <div>
                  <div className="history-title">
                    <strong>{event.action}</strong>
                    <StatusBadge status={event.statusAfter} />
                  </div>

                  <p>
                    {getOwnerLabel(event.fromOwner)} → {getOwnerLabel(event.toOwner)}
                  </p>

                  <dl className="history-details">
                    <div>
                      <dt>Transaction</dt>
                      <dd>{event.transactionId}</dd>
                    </div>
                    <div>
                      <dt>Timestamp</dt>
                      <dd>{formatDateTime(event.timestamp)}</dd>
                    </div>
                    <div>
                      <dt>Facility</dt>
                      <dd>{event.location?.facility || "Malaysia facility not recorded"}</dd>
                    </div>
                    <div>
                      <dt>Evidence Hash</dt>
                      <dd className="hash-text">{event.evidenceHash || "Not recorded"}</dd>
                    </div>
                  </dl>

                  {event.notes && <small>{event.notes}</small>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

/**
 * Normalizes Fabric history entries and SQL baseline transaction entries into one view model.
 *
 * @param {object} record Raw provenance record.
 * @returns {object} Normalized provenance event.
 */
function normalizeHistoryRecord(record) {
  const latestTransaction = record.value?.transactionHistory?.slice(-1)[0];

  if (latestTransaction) {
    return {
      transactionId: latestTransaction.transactionId || record.txId,
      action: latestTransaction.action || "STATE_UPDATE",
      fromOwner: latestTransaction.fromOwner || "SYSTEM",
      toOwner: latestTransaction.toOwner || record.value.currentOwner,
      statusBefore: latestTransaction.statusBefore || "NONE",
      statusAfter: latestTransaction.statusAfter || record.value.status,
      timestamp: latestTransaction.timestamp || record.timestamp,
      location: latestTransaction.location,
      evidenceHash: latestTransaction.evidenceHash,
      notes: latestTransaction.notes
    };
  }

  return {
    transactionId: record.transactionId || record.txId || "UNKNOWN_TRANSACTION",
    action: record.action || "STATE_UPDATE",
    fromOwner: record.fromOwner || "SYSTEM",
    toOwner: record.toOwner || record.value?.currentOwner || "UNKNOWN",
    statusBefore: record.statusBefore || "NONE",
    statusAfter: record.statusAfter || record.value?.status || "UNKNOWN",
    timestamp: record.timestamp,
    location: record.location,
    evidenceHash: record.evidenceHash,
    notes: record.notes
  };
}

export default DeviceHistory;