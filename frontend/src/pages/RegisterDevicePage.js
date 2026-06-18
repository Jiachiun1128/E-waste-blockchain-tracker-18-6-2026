import React, { useState } from "react";
import { CheckCircle2, ClipboardList } from "lucide-react";
import Navbar from "../components/Navbar";
import DeviceCreator from "../components/DeviceCreator";
import QRCodePanel from "../components/QRCodePanel";
import { useDevices } from "../hooks/useDevices";
import "../styles/cards.css";
import "../styles/dashboard.css";
import "../styles/forms.css";
import "../styles/responsive.css";

/**
 * Renders the device registration page for creating Malaysia-focused e-waste digital twins.
 *
 * @returns {JSX.Element} Register device page.
 */
function RegisterDevicePage() {
  const [source, setSource] = useState("blockchain");
  const [createdDevice, setCreatedDevice] = useState(null);
  const [notice, setNotice] = useState("");
  const { createDevice, loading, error, refresh } = useDevices(source);

  /**
   * Registers a device and stores the created device for immediate QR/NFC review.
   *
   * @param {object} payload Device creation payload.
   * @returns {Promise<void>} Resolves after registration completes.
   */
  async function handleCreate(payload) {
    try {
      const created = await createDevice(payload);

      setCreatedDevice(created);
      setNotice(`Device ${created.deviceId} was registered successfully in the ${source} system.`);
    } catch (requestError) {
      setNotice(requestError.message);
    }
  }

  /**
   * Refreshes the current backend data used by the registration workflow.
   *
   * @returns {Promise<void>} Resolves after refresh completes.
   */
  async function handleRefresh() {
    await refresh();
    setNotice("Registration page data was refreshed.");
  }

  return (
    <div className="page-shell">
      <Navbar source={source} onSourceChange={setSource} onRefresh={handleRefresh} refreshing={loading} />

      <main className="standalone-page">
        <section className="hero-panel compact">
          <div>
            <span className="section-kicker">Device Registration</span>
            <h1>Create a Traceable E-Waste Digital Twin</h1>
            <p>
              Register a device with manufacturer, QR, NFC, hazardous material, and Malaysia compliance information
              before custody transfer begins.
            </p>
          </div>
          <ClipboardList size={42} />
        </section>

        {notice && <div className="notice-banner">{notice}</div>}
        {error && <div className="error-banner">{error}</div>}

        <section className="dashboard-grid">
          <div className="dashboard-card">
            <DeviceCreator onCreate={handleCreate} loading={loading} />
          </div>

          <div className="dashboard-stack">
            <div className="dashboard-card">
              <div className="section-heading">
                <div>
                  <h2>Registration Result</h2>
                  <p>Newly created devices can be reviewed before moving into custody transfer.</p>
                </div>
                <CheckCircle2 size={24} />
              </div>

              {createdDevice ? (
                <div className="result-card success">
                  <strong>{createdDevice.deviceId}</strong>
                  <span>{createdDevice.manufacturer} {createdDevice.model}</span>
                  <small>{createdDevice.complianceRegion}</small>
                </div>
              ) : (
                <div className="empty-state">
                  <p>No device has been registered in this session.</p>
                </div>
              )}
            </div>

            <div className="dashboard-card">
              <QRCodePanel device={createdDevice} />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default RegisterDevicePage;