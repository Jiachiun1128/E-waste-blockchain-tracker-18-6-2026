import React, { useMemo, useState } from "react";
import { Recycle, Truck } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { getNextOwner, getOwnerLabel, statusForOwner } from "../utils/statusMapper";
import { organizationLocation } from "../utils/validators";

/**
 * Renders lifecycle transfer controls for a selected device.
 *
 * @param {object} props Component properties.
 * @param {object} props.device Selected device.
 * @param {Function} props.onTransfer Transfer callback.
 * @param {Function} props.onRecycle Recycle callback.
 * @param {boolean} props.loading Indicates whether a lifecycle action is running.
 * @returns {JSX.Element} Transfer panel.
 */
function TransferDevice({ device = null, onTransfer, onRecycle, loading = false }) {
  const [notes, setNotes] = useState("");

  const nextOwner = useMemo(() => {
    if (!device) {
      return "";
    }

    return getNextOwner(device.currentOwner);
  }, [device]);

  /**
   * Submits a custody transfer request for the selected device.
   *
   * @returns {Promise<void>} Resolves after transfer callback completes.
   */
  async function handleTransfer() {
    if (!device || !nextOwner) {
      return;
    }

    await onTransfer(device, nextOwner, {
      location: organizationLocation(nextOwner),
      notes: notes || `Device custody was transferred in Malaysia from ${device.currentOwner} to ${nextOwner}.`
    });

    setNotes("");
  }

  /**
   * Submits a recycle completion request for the selected device.
   *
   * @returns {Promise<void>} Resolves after recycle callback completes.
   */
  async function handleRecycle() {
    if (!device) {
      return;
    }

    await onRecycle(device, {
      location: organizationLocation("Org3MSP"),
      notes: notes || "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
    });

    setNotes("");
  }

  if (!device) {
    return (
      <section className="transfer-panel">
        <div className="empty-state">
          <Truck size={28} />
          <p>Select a device to transfer custody or confirm recycling.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="transfer-panel">
      <div className="section-heading">
        <div>
          <h2>Custody Transfer</h2>
          <p>Moves the selected e-waste asset through the approved Malaysia lifecycle.</p>
        </div>
        <Truck size={24} />
      </div>

      <div className="transfer-summary">
        <div>
          <small>Selected Device</small>
          <strong>{device.deviceId}</strong>
        </div>
        <div>
          <small>Current Owner</small>
          <strong>{getOwnerLabel(device.currentOwner)}</strong>
        </div>
        <div>
          <small>Current Status</small>
          <StatusBadge status={device.status} />
        </div>
      </div>

      {nextOwner && device.status !== "RECYCLED" && (
        <div className="transfer-target">
          <span>Next custody owner</span>
          <strong>{getOwnerLabel(nextOwner)}</strong>
          <small>Expected status: {statusForOwner(nextOwner)}</small>
        </div>
      )}

      <label className="notes-field">
        Transaction Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows="4"
          placeholder="Add Malaysia custody evidence notes"
        />
      </label>

      <div className="row-actions">
        {nextOwner && device.status !== "RECYCLED" && (
          <button type="button" className="primary-button" onClick={handleTransfer} disabled={loading}>
            <Truck size={16} />
            {loading ? "Transferring..." : "Transfer Custody"}
          </button>
        )}

        {device.currentOwner === "Org3MSP" && device.status === "IN_RECYCLING" && (
          <button type="button" className="secondary-button" onClick={handleRecycle} disabled={loading}>
            <Recycle size={16} />
            {loading ? "Recycling..." : "Mark Recycled"}
          </button>
        )}

        {device.status === "RECYCLED" && <p className="muted">This device has completed the recycling lifecycle.</p>}
      </div>
    </section>
  );
}

export default TransferDevice;