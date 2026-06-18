import React, { useMemo, useState } from "react";
import { Truck } from "lucide-react";
import Navbar from "../components/Navbar";
import DeviceTable from "../components/DeviceTable";
import TransferDevice from "../components/TransferDevice";
import DeviceHistory from "../components/DeviceHistory";
import { useDevices } from "../hooks/useDevices";
import { useDeviceHistory } from "../hooks/useDeviceHistory";
import "../styles/cards.css";
import "../styles/dashboard.css";
import "../styles/forms.css";
import "../styles/tables.css";
import "../styles/responsive.css";

/**
 * Renders the custody transfer page for Producer, Collector, and Recycler lifecycle actions.
 *
 * @returns {JSX.Element} Transfer device page.
 */
function TransferDevicePage() {
  const [source, setSource] = useState("blockchain");
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [notice, setNotice] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const {
    devices,
    loading,
    error,
    refresh,
    transferDevice,
    recycleDevice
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
   * Selects one device for custody action review.
   *
   * @param {object} device Selected device.
   */
  function handleSelectDevice(device) {
    setSelectedDeviceId(device.deviceId);
    setNotice("");
  }

  /**
   * Transfers selected device custody to the supplied organization.
   *
   * @param {object} device Device being transferred.
   * @param {string} newOwner Destination organization MSP.
   * @returns {Promise<void>} Resolves after transfer completes.
   */
  async function handleTransfer(device, newOwner) {
    setActionLoading(true);

    try {
      const updated = await transferDevice(device.deviceId, newOwner);

      setSelectedDeviceId(updated.deviceId);
      await refreshHistory();
      setNotice(`Device ${updated.deviceId} was transferred successfully.`);
    } catch (requestError) {
      setNotice(requestError.message);
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Marks selected device as recycled.
   *
   * @param {object} device Device being marked as recycled.
   * @returns {Promise<void>} Resolves after recycling completes.
   */
  async function handleRecycle(device) {
    setActionLoading(true);

    try {
      const updated = await recycleDevice(device.deviceId);

      setSelectedDeviceId(updated.deviceId);
      await refreshHistory();
      setNotice(`Device ${updated.deviceId} was marked as recycled.`);
    } catch (requestError) {
      setNotice(requestError.message);
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Refreshes transfer page data.
   *
   * @returns {Promise<void>} Resolves after data refresh completes.
   */
  async function handleRefresh() {
    await Promise.all([refresh(), refreshHistory()]);
    setNotice("Transfer page data was refreshed.");
  }

  return (
    <div className="page-shell">
      <Navbar source={source} onSourceChange={setSource} onRefresh={handleRefresh} refreshing={loading || actionLoading} />

      <main className="standalone-page">
        <section className="hero-panel compact">
          <div>
            <span className="section-kicker">Custody Transfer</span>
            <h1>Move E-Waste Through the Approved Malaysia Lifecycle</h1>
            <p>
              Transfer devices from producer to collection centre, then to certified recycling facility,
              and record final recycling confirmation.
            </p>
          </div>
          <Truck size={42} />
        </section>

        {notice && <div className="notice-banner">{notice}</div>}
        {error && <div className="error-banner">{error}</div>}

        <section className="dashboard-grid dashboard-grid-wide">
          <div className="dashboard-card">
            <DeviceTable
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              onSelectDevice={handleSelectDevice}
              onTransferDevice={handleTransfer}
              onRecycleDevice={handleRecycle}
              loading={loading}
            />
          </div>

          <div className="dashboard-card">
            <TransferDevice
              device={selectedDevice}
              onTransfer={handleTransfer}
              onRecycle={handleRecycle}
              loading={actionLoading}
            />
          </div>
        </section>

        <section className="dashboard-card">
          <DeviceHistory
            deviceId={selectedDeviceId}
            history={history}
            loading={historyLoading}
            error={historyError}
          />
        </section>
      </main>
    </div>
  );
}

export default TransferDevicePage;