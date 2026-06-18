import React, { useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import DeviceTable from "../components/DeviceTable";
import DeviceHistory from "../components/DeviceHistory";
import TransferDevice from "../components/TransferDevice";
import AnalyticsDashboard from "../components/AnalyticsDashboard";
import AuditPanel from "../components/AuditPanel";
import QRCodePanel from "../components/QRCodePanel";
import LoadingSpinner from "../components/LoadingSpinner";
import { useDevices } from "../hooks/useDevices";
import { useDeviceHistory } from "../hooks/useDeviceHistory";
import { useAnalytics } from "../hooks/useAnalytics";
import "../styles/cards.css";
import "../styles/dashboard.css";
import "../styles/forms.css";
import "../styles/tables.css";
import "../styles/responsive.css";

/**
 * Renders the main dashboard page for device monitoring, custody transfer, audit review, and analytics.
 *
 * @returns {JSX.Element} Main dashboard page.
 */
function DashboardPage() {
  const [source, setSource] = useState("blockchain");
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [notice, setNotice] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const {
    devices,
    loading: devicesLoading,
    error: devicesError,
    refresh: refreshDevices,
    transferDevice,
    recycleDevice
  } = useDevices(source);

  const {
    summary,
    loading: analyticsLoading,
    error: analyticsError,
    refresh: refreshAnalytics
  } = useAnalytics(source);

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
   * Updates the active backend source and clears device-specific selections.
   *
   * @param {string} nextSource Selected backend source.
   */
  function handleSourceChange(nextSource) {
    setSource(nextSource);
    setSelectedDeviceId("");
    setNotice("");
  }

  /**
   * Selects a device for history, audit, QR, and transfer views.
   *
   * @param {object} device Selected device record.
   */
  function handleSelectDevice(device) {
    setSelectedDeviceId(device.deviceId);
    setNotice("");
  }

  /**
   * Refreshes devices, analytics, and selected history data.
   *
   * @returns {Promise<void>} Resolves after dashboard refresh completes.
   */
  async function handleRefresh() {
    setActionLoading(true);

    try {
      await Promise.all([refreshDevices(), refreshAnalytics(), refreshHistory()]);
      setNotice("Dashboard data was refreshed successfully.");
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Transfers selected device custody to the next approved lifecycle owner.
   *
   * @param {object} device Device being transferred.
   * @param {string} newOwner Destination organization MSP.
   * @returns {Promise<void>} Resolves after transfer processing completes.
   */
  async function handleTransferDevice(device, newOwner) {
    setActionLoading(true);

    try {
      const updated = await transferDevice(device.deviceId, newOwner);
      setSelectedDeviceId(updated.deviceId);
      await Promise.all([refreshHistory(), refreshAnalytics()]);
      setNotice(`Device ${updated.deviceId} was transferred successfully.`);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Marks selected device as recycled at the certified Malaysia recycling facility.
   *
   * @param {object} device Device being marked as recycled.
   * @returns {Promise<void>} Resolves after recycling processing completes.
   */
  async function handleRecycleDevice(device) {
    setActionLoading(true);

    try {
      const updated = await recycleDevice(device.deviceId);
      setSelectedDeviceId(updated.deviceId);
      await Promise.all([refreshHistory(), refreshAnalytics()]);
      setNotice(`Device ${updated.deviceId} was marked as recycled successfully.`);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <Navbar source={source} onSourceChange={handleSourceChange} onRefresh={handleRefresh} refreshing={actionLoading} />

      <div className="page-layout">
        <Sidebar summary={summary} source={source} selectedDevice={selectedDevice} />

        <main className="page-main">
          <section className="hero-panel">
            <div>
              <span className="section-kicker">Malaysia Circular Economy Prototype</span>
              <h1>Trusted E-Waste Custody and Audit Dashboard</h1>
              <p>
                Stakeholders can review device lifecycle data, verify provenance, inspect QR/NFC digital twins,
                and compare blockchain traceability against a centralized SQL baseline.
              </p>
            </div>
          </section>

          {notice && <div className="notice-banner">{notice}</div>}
          {devicesError && <div className="error-banner">{devicesError}</div>}

          <AnalyticsDashboard summary={summary} loading={analyticsLoading} error={analyticsError} />

          <section className="dashboard-grid dashboard-grid-wide">
            <div className="dashboard-card">
              <DeviceTable
                devices={devices}
                selectedDeviceId={selectedDeviceId}
                onSelectDevice={handleSelectDevice}
                onTransferDevice={handleTransferDevice}
                onRecycleDevice={handleRecycleDevice}
                loading={devicesLoading}
              />
            </div>

            <div className="dashboard-card">
              <TransferDevice
                device={selectedDevice}
                onTransfer={handleTransferDevice}
                onRecycle={handleRecycleDevice}
                loading={actionLoading}
              />
            </div>
          </section>

          <section className="dashboard-grid">
            <div className="dashboard-card">
              <DeviceHistory
                deviceId={selectedDeviceId}
                history={history}
                loading={historyLoading}
                error={historyError}
              />
            </div>

            <div className="dashboard-stack">
              <div className="dashboard-card">
                <QRCodePanel device={selectedDevice} />
              </div>
              <div className="dashboard-card">
                {selectedDeviceId ? <AuditPanel source={source} deviceId={selectedDeviceId} /> : <LoadingHint />}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

/**
 * Renders a calm empty audit hint before a device is selected.
 *
 * @returns {JSX.Element} Empty audit hint.
 */
function LoadingHint() {
  return (
    <div className="empty-state elevated">
      <LoadingSpinner label="Select a device to prepare audit evidence" />
    </div>
  );
}

export default DashboardPage;