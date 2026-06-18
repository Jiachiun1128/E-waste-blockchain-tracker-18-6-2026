import React, { useMemo } from "react";
import { QrCode, RadioTower } from "lucide-react";

/**
 * Renders QR and NFC digital twin information for a selected device.
 *
 * @param {object} props Component properties.
 * @param {object} props.device Selected device.
 * @returns {JSX.Element} QR and NFC panel.
 */
function QRCodePanel({ device = null }) {
  const qrCells = useMemo(() => {
    if (!device) {
      return [];
    }

    return buildPseudoQrCells(device.qrCode || device.deviceId);
  }, [device]);

  if (!device) {
    return (
      <section className="qr-panel">
        <div className="empty-state">
          <QrCode size={28} />
          <p>Select a device to view QR and NFC digital twin identifiers.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="qr-panel">
      <div className="section-heading">
        <div>
          <h2>QR and NFC Digital Twin</h2>
          <p>Physical identification concept linked to the blockchain asset key.</p>
        </div>
        <QrCode size={24} />
      </div>

      <div className="qr-layout">
        <div className="pseudo-qr" aria-label={`Pseudo QR pattern for ${device.qrCode}`}>
          {qrCells.map((active, index) => (
            <span key={`${device.deviceId}-qr-${index}`} className={active ? "active" : ""} />
          ))}
        </div>

        <div className="qr-details">
          <div>
            <small>Device ID</small>
            <strong>{device.deviceId}</strong>
          </div>
          <div>
            <small>QR Code</small>
            <strong>{device.qrCode}</strong>
          </div>
          <div>
            <small>NFC Tag</small>
            <strong>{device.nfcTagId}</strong>
          </div>
          <div>
            <small>Asset Link</small>
            <code>{`ewaste://malaysia/devices/${device.deviceId}`}</code>
          </div>
        </div>
      </div>

      <div className="nfc-note">
        <RadioTower size={18} />
        <span>
          NFC scanning would retrieve the same device ID and open the provenance record in the dashboard.
        </span>
      </div>
    </section>
  );
}

/**
 * Builds a deterministic visual QR-like grid from a device identifier.
 *
 * @param {string} seed Device QR seed.
 * @returns {Array<boolean>} Boolean cell activation values.
 */
function buildPseudoQrCells(seed) {
  const size = 13;
  const cells = [];

  for (let index = 0; index < size * size; index += 1) {
    const charCode = seed.charCodeAt(index % seed.length);
    const row = Math.floor(index / size);
    const column = index % size;
    const isFinder =
      (row < 4 && column < 4) ||
      (row < 4 && column > size - 5) ||
      (row > size - 5 && column < 4);

    cells.push(isFinder || ((charCode + row * 7 + column * 11) % 3 === 0));
  }

  return cells;
}

export default QRCodePanel;