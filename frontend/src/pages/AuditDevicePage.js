import React, { useMemo, useState } from "react";
import { FileSearch, Search } from "lucide-react";
import Navbar from "../components/Navbar";
import DeviceTable from "../components/DeviceTable";
import AuditPanel from "../components/AuditPanel";
import DeviceHistory from "../components/DeviceHistory";
import { useDevices } from "../hooks/useDevices";
import { useDeviceHistory } from "../hooks/useDeviceHistory";
import "../styles/cards.css";
import "../styles/dashboard.css";
import "../styles/forms.css";
import "../styles/tables.css";
import "../styles/responsive.css";

/**
 * Renders the audit page for provenance tracing and trust verification.
 *
 * @returns {JSX.Element} Audit device page.
 */
function AuditDevicePage() {
  const [source, setSource] = useState("blockchain");
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [manualDeviceId, setManualDeviceId] = useState("");

  const {
    devices,
    loading,
    error,
    refresh
  } = useDevices(source);

  const {
    history,
    loading: historyLoading,
    error: historyError,
    refresh: refreshHistory
  } = useDeviceHistory(source, selectedDeviceId);

  const selectedDevice = useMemo(
    () => devices.find((device) => device.deviceId === selectedDeviceId) || null,
    [devices, selectedDeviceId]
  );

  /**
   * Selects a device from the table for audit review.
   *
   * @param {object} device Selected device.
   */
  function handleSelectDevice(device) {
    setSelectedDeviceId(device.deviceId);
    setManualDeviceId(device.deviceId);
  }

  /**
   * Applies a manually entered device identifier to the audit report.
   *
   * @param {React.FormEvent<HTMLFormElement>} event Submit event.
   */
  function handleManualSearch(event) {
    event.preventDefault();
    setSelectedDeviceId(manualDeviceId.trim().toUpperCase());
  }

  /**
   * Refreshes audit page datasets.
   *
   * @returns {Promise<void>} Resolves after refresh completes.
   */
  async function handleRefresh() {
    await Promise.all([refresh(), refreshHistory()]);
  }

  return (
    <div className="page-shell">
      <Navbar source={source} onSourceChange={setSource} onRefresh={handleRefresh} refreshing={loading || historyLoading} />

      <main className="standalone-page">
        <section className="hero-panel compact">
          <div>
            <span className="section-kicker">Audit and Provenance</span>
            <h1>Trace Device Lifecycle Evidence</h1>
            <p>
              Auditors can verify chain-of-custody, inspect lifecycle events, and compare tamper-evidence levels
              between blockchain and centralized data models.
            </p>
          </div>
          <FileSearch size={42} />
        </section>

        {error && <div className="error-banner">{error}</div>}

        <section className="dashboard-card">
          <form className="search-form" onSubmit={handleManualSearch}>
            <label>
              Device ID
              <input
                value={manualDeviceId}
                onChange={(event) => setManualDeviceId(event.target.value)}
                placeholder="DEV_MY001A"
              />
            </label>
            <button type="submit" className="primary-button">
              <Search size={16} />
              Audit Device
            </button>
          </form>
        </section>

        <section className="dashboard-grid dashboard-grid-wide">
          <div className="dashboard-card">
            <DeviceTable
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              onSelectDevice={handleSelectDevice}
              onTransferDevice={() => {}}
              onRecycleDevice={() => {}}
              loading={loading}
            />
          </div>

          <div className="dashboard-card">
            <AuditPanel source={source} deviceId={selectedDeviceId} />
          </div>
        </section>

        <section className="dashboard-card">
          <DeviceHistory
            deviceId={selectedDevice?.deviceId || selectedDeviceId}
            history={history}
            loading={historyLoading}
            error={historyError}
          />
        </section>
      </main>
    </div>
  );
}

export default AuditDevicePage;