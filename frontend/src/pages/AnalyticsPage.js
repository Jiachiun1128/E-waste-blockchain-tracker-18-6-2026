import React, { useState } from "react";
import { BarChart3 } from "lucide-react";
import Navbar from "../components/Navbar";
import AnalyticsDashboard from "../components/AnalyticsDashboard";
import DeviceTable from "../components/DeviceTable";
import { useAnalytics } from "../hooks/useAnalytics";
import { useDevices } from "../hooks/useDevices";
import "../styles/cards.css";
import "../styles/dashboard.css";
import "../styles/tables.css";
import "../styles/responsive.css";

/**
 * Renders analytics and lifecycle summary reporting page.
 *
 * @returns {JSX.Element} Analytics page.
 */
function AnalyticsPage() {
  const [source, setSource] = useState("blockchain");
  const [selectedDeviceId, setSelectedDeviceId] = useState("");

  const {
    summary,
    loading: analyticsLoading,
    error: analyticsError,
    refresh: refreshAnalytics
  } = useAnalytics(source);

  const {
    devices,
    loading: devicesLoading,
    error: devicesError,
    refresh: refreshDevices
  } = useDevices(source);

  /**
   * Selects a device for row highlighting.
   *
   * @param {object} device Selected device record.
   */
  function handleSelectDevice(device) {
    setSelectedDeviceId(device.deviceId);
  }

  /**
   * Refreshes analytics and source device data.
   *
   * @returns {Promise<void>} Resolves after refresh completes.
   */
  async function handleRefresh() {
    await Promise.all([refreshAnalytics(), refreshDevices()]);
  }

  return (
    <div className="page-shell">
      <Navbar source={source} onSourceChange={setSource} onRefresh={handleRefresh} refreshing={analyticsLoading || devicesLoading} />

      <main className="standalone-page">
        <section className="hero-panel compact">
          <div>
            <span className="section-kicker">Performance and Impact Analytics</span>
            <h1>Monitor Circular Economy Outcomes</h1>
            <p>
              Review lifecycle counts, total tracked weight, recycling completion, ownership distribution,
              and manufacturer-level patterns for Malaysia-focused e-waste flows.
            </p>
          </div>
          <BarChart3 size={42} />
        </section>

        <section className="dashboard-card">
          <AnalyticsDashboard summary={summary} loading={analyticsLoading} error={analyticsError} />
        </section>

        {devicesError && <div className="error-banner">{devicesError}</div>}

        <section className="dashboard-card">
          <DeviceTable
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={handleSelectDevice}
            onTransferDevice={() => {}}
            onRecycleDevice={() => {}}
            loading={devicesLoading}
          />
        </section>
      </main>
    </div>
  );
}

export default AnalyticsPage;