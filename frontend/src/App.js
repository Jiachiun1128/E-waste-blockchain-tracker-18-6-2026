import React, { useMemo, useState } from "react";
import {
  Activity,
  Database,
  History,
  Leaf,
  Network,
  Recycle,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck
} from "lucide-react";
import { useDevices } from "./hooks/useDevices";
import { useDeviceHistory } from "./hooks/useDeviceHistory";
import { useAnalytics } from "./hooks/useAnalytics";
import { formatDateTime } from "./utils/formatDate";
import {
  getNextOwner,
  getStatusLabel,
  getStatusTone,
  getOwnerLabel,
  lifecycleSteps
} from "./utils/statusMapper";
import { createDefaultDevicePayload, validateCreateDeviceForm } from "./utils/validators";

const SOURCE_OPTIONS = [
  {
    key: "blockchain",
    label: "Blockchain",
    description: "Hyperledger Fabric ledger"
  },
  {
    key: "baseline",
    label: "Baseline",
    description: "Centralized PostgreSQL comparison"
  }
];

/**
 * Renders the complete React application shell and dashboard workflow.
 *
 * @returns {JSX.Element} Application layout.
 */
function App() {
  const [source, setSource] = useState("blockchain");
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [form, setForm] = useState(createDefaultDevicePayload());
  const [formErrors, setFormErrors] = useState([]);
  const [notice, setNotice] = useState("");

  const {
    devices,
    loading: devicesLoading,
    error: devicesError,
    refresh: refreshDevices,
    createDevice,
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
   * Handles input changes in the device registration form.
   *
   * @param {React.ChangeEvent<HTMLInputElement | HTMLSelectElement>} event Change event.
   */
  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: name === "weightKg" ? Number(value) : value
    }));
  }

  /**
   * Handles comma-separated hazardous material input.
   *
   * @param {React.ChangeEvent<HTMLInputElement>} event Change event.
   */
  function handleMaterialChange(event) {
    const materials = event.target.value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    setForm((current) => ({
      ...current,
      hazardousMaterials: materials
    }));
  }

  /**
   * Registers a new e-waste asset through the selected backend.
   *
   * @param {React.FormEvent<HTMLFormElement>} event Form submit event.
   * @returns {Promise<void>} Resolves after registration attempt.
   */
  async function handleCreateDevice(event) {
    event.preventDefault();

    const errors = validateCreateDeviceForm(form);

    setFormErrors(errors);

    if (errors.length > 0) {
      return;
    }

    try {
      const created = await createDevice(form);
      setSelectedDeviceId(created.deviceId);
      setNotice(`Device ${created.deviceId} was registered successfully.`);
      setForm(createDefaultDevicePayload());
      await refreshAnalytics();
    } catch (error) {
      setNotice(error.message);
    }
  }

  /**
   * Transfers selected device custody to the next lifecycle organization.
   *
   * @param {object} device Device selected for transfer.
   * @returns {Promise<void>} Resolves after transfer attempt.
   */
  async function handleTransfer(device) {
    const newOwner = getNextOwner(device.currentOwner);

    if (!newOwner) {
      setNotice(`Device ${device.deviceId} has no valid next custody owner.`);
      return;
    }

    try {
      const updated = await transferDevice(device.deviceId, newOwner);
      setSelectedDeviceId(updated.deviceId);
      setNotice(`Device ${updated.deviceId} was transferred to ${getOwnerLabel(updated.currentOwner)}.`);
      await refreshHistory();
      await refreshAnalytics();
    } catch (error) {
      setNotice(error.message);
    }
  }

  /**
   * Confirms recycling completion for selected device.
   *
   * @param {object} device Device selected for recycling.
   * @returns {Promise<void>} Resolves after recycling attempt.
   */
  async function handleRecycle(device) {
    try {
      const updated = await recycleDevice(device.deviceId);
      setSelectedDeviceId(updated.deviceId);
      setNotice(`Device ${updated.deviceId} was marked as recycled.`);
      await refreshHistory();
      await refreshAnalytics();
    } catch (error) {
      setNotice(error.message);
    }
  }

  /**
   * Refreshes all dashboard data.
   *
   * @returns {Promise<void>} Resolves after all refresh calls complete.
   */
  async function refreshAll() {
    await Promise.all([refreshDevices(), refreshAnalytics(), refreshHistory()]);
    setNotice("Dashboard data was refreshed.");
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Malaysia Circular Economy Prototype</p>
          <h1>Blockchain-Based E-Waste Tracking Platform</h1>
          <p className="hero-copy">
            A Hyperledger Fabric dashboard for registering devices, transferring custody,
            tracing provenance, and comparing blockchain auditability against a centralized SQL baseline.
          </p>
        </div>
        <div className="hero-card">
          <ShieldCheck size={32} />
          <span>Trusted custody ledger</span>
          <strong>{source === "blockchain" ? "Hyperledger Fabric" : "PostgreSQL Baseline"}</strong>
        </div>
      </header>

      <main className="dashboard">
        <section className="toolbar card">
          <div>
            <h2>System Source</h2>
            <p>Switch between the blockchain prototype and the centralized comparison system.</p>
          </div>
          <div className="source-switcher">
            {SOURCE_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                className={source === option.key ? "source-button active" : "source-button"}
                onClick={() => {
                  setSource(option.key);
                  setSelectedDeviceId("");
                  setNotice("");
                }}
              >
                <span>{option.label}</span>
                <small>{option.description}</small>
              </button>
            ))}
          </div>
          <button type="button" className="secondary-button" onClick={refreshAll}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </section>

        {notice && <div className="notice">{notice}</div>}

        <section className="metrics-grid">
          <MetricCard icon={<Database />} label="Total Devices" value={summary.totalDevices} loading={analyticsLoading} />
          <MetricCard icon={<Recycle />} label="Recycled" value={summary.recycledDevices} loading={analyticsLoading} />
          <MetricCard icon={<Truck />} label="Active Lifecycle" value={summary.activeLifecycleDevices} loading={analyticsLoading} />
          <MetricCard icon={<Leaf />} label="Weight Tracked" value={`${summary.totalWeightKg || 0} kg`} loading={analyticsLoading} />
        </section>

        {analyticsError && <ErrorBanner message={analyticsError} />}

        <section className="content-grid">
          <div className="card">
            <div className="section-heading">
              <div>
                <h2>Register Device</h2>
                <p>Creates a Malaysia-focused synthetic e-waste asset using globally recognized manufacturer data.</p>
              </div>
              <Network size={24} />
            </div>

            <form className="device-form" onSubmit={handleCreateDevice}>
              <label>
                Device ID
                <input name="deviceId" value={form.deviceId} onChange={handleFormChange} />
              </label>

              <label>
                Category
                <select name="category" value={form.category} onChange={handleFormChange}>
                  <option>Small IT and Telecommunication Equipment</option>
                  <option>Screens and Monitors</option>
                  <option>Large Equipment</option>
                  <option>Small Equipment</option>
                  <option>Temperature Exchange Equipment</option>
                  <option>Lamps</option>
                </select>
              </label>

              <label>
                Manufacturer
                <select name="manufacturer" value={form.manufacturer} onChange={handleFormChange}>
                  {["Samsung", "Apple", "Dell", "HP", "Lenovo", "Sony", "Panasonic", "LG", "Microsoft", "Philips", "Canon", "Epson", "Acer", "ASUS", "Huawei"].map((manufacturer) => (
                    <option key={manufacturer}>{manufacturer}</option>
                  ))}
                </select>
              </label>

              <label>
                Model
                <input name="model" value={form.model} onChange={handleFormChange} />
              </label>

              <label>
                Serial Number
                <input name="serialNumber" value={form.serialNumber} onChange={handleFormChange} />
              </label>

              <label>
                Weight Kg
                <input name="weightKg" type="number" min="0.05" step="0.01" value={form.weightKg} onChange={handleFormChange} />
              </label>

              <label>
                Production Date
                <input name="productionDate" type="date" value={form.productionDate} onChange={handleFormChange} />
              </label>

              <label>
                NFC Tag ID
                <input name="nfcTagId" value={form.nfcTagId} onChange={handleFormChange} />
              </label>

              <label>
                Hazardous Materials
                <input value={form.hazardousMaterials.join(", ")} onChange={handleMaterialChange} />
              </label>

              <label>
                Compliance Region
                <select name="complianceRegion" value={form.complianceRegion} onChange={handleFormChange}>
                  <option>Malaysia-E-Waste</option>
                  <option>Malaysia-DOE</option>
                  <option>Malaysia-Scheduled-Waste</option>
                  <option>Malaysia-ESG</option>
                  <option>ASEAN-E-Waste</option>
                </select>
              </label>

              {formErrors.length > 0 && (
                <ul className="form-errors">
                  {formErrors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}

              <button type="submit" className="primary-button">
                Register Device
              </button>
            </form>
          </div>

          <div className="card">
            <div className="section-heading">
              <div>
                <h2>Registered Devices</h2>
                <p>Records available from the selected system.</p>
              </div>
              <Activity size={24} />
            </div>

            {devicesError && <ErrorBanner message={devicesError} />}
            {devicesLoading ? (
              <p className="muted">Loading devices...</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th>Manufacturer</th>
                      <th>Status</th>
                      <th>Owner</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devices.map((device) => (
                      <tr key={device.deviceId} className={selectedDeviceId === device.deviceId ? "selected-row" : ""}>
                        <td>
                          <button type="button" className="link-button" onClick={() => setSelectedDeviceId(device.deviceId)}>
                            {device.deviceId}
                          </button>
                        </td>
                        <td>{device.manufacturer}</td>
                        <td>
                          <span className={`status-pill ${getStatusTone(device.status)}`}>{getStatusLabel(device.status)}</span>
                        </td>
                        <td>{getOwnerLabel(device.currentOwner)}</td>
                        <td className="row-actions">
                          {getNextOwner(device.currentOwner) && device.status !== "RECYCLED" && (
                            <button type="button" className="small-button" onClick={() => handleTransfer(device)}>
                              Transfer
                            </button>
                          )}
                          {device.currentOwner === "Org3MSP" && device.status === "IN_RECYCLING" && (
                            <button type="button" className="small-button" onClick={() => handleRecycle(device)}>
                              Recycle
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {devices.length === 0 && <p className="muted">No devices have been returned by the selected system.</p>}
              </div>
            )}
          </div>
        </section>

        <section className="content-grid">
          <div className="card">
            <div className="section-heading">
              <div>
                <h2>Lifecycle Flow</h2>
                <p>Expected custody path for Malaysia e-waste assets.</p>
              </div>
              <Truck size={24} />
            </div>

            <div className="timeline">
              {lifecycleSteps.map((step) => (
                <div key={step.status} className="timeline-step">
                  <span className={`status-dot ${getStatusTone(step.status)}`} />
                  <div>
                    <strong>{step.label}</strong>
                    <small>{step.ownerLabel}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-heading">
              <div>
                <h2>Provenance History</h2>
                <p>Fabric history or SQL transaction log for the selected device.</p>
              </div>
              <History size={24} />
            </div>

            {!selectedDeviceId && (
              <div className="empty-state">
                <Search size={28} />
                <p>Select a device to inspect its provenance trail.</p>
              </div>
            )}

            {selectedDeviceId && historyLoading && <p className="muted">Loading history for {selectedDeviceId}...</p>}
            {selectedDeviceId && historyError && <ErrorBanner message={historyError} />}

            {selectedDevice && (
              <div className="selected-summary">
                <h3>{selectedDevice.deviceId}</h3>
                <p>
                  {selectedDevice.manufacturer} {selectedDevice.model} · {getStatusLabel(selectedDevice.status)}
                </p>
              </div>
            )}

            {history.length > 0 && (
              <div className="history-list">
                {history.map((entry, index) => {
                  const event = entry.value?.transactionHistory?.slice(-1)[0] || entry;
                  return (
                    <article key={`${entry.txId || event.transactionId}-${index}`} className="history-item">
                      <span>{index + 1}</span>
                      <div>
                        <strong>{event.action || "STATE_UPDATE"}</strong>
                        <p>
                          {event.fromOwner || "SYSTEM"} → {event.toOwner || entry.value?.currentOwner || "UNKNOWN"}
                        </p>
                        <small>{formatDateTime(event.timestamp || entry.timestamp)}</small>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

/**
 * Displays a compact metric card.
 *
 * @param {object} props Component properties.
 * @param {JSX.Element} props.icon Metric icon.
 * @param {string} props.label Metric label.
 * @param {string|number} props.value Metric value.
 * @param {boolean} props.loading Loading flag.
 * @returns {JSX.Element} Metric card.
 */
function MetricCard({ icon, label, value, loading }) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{loading ? "..." : value ?? 0}</strong>
      </div>
    </article>
  );
}

/**
 * Displays an API or validation error message.
 *
 * @param {object} props Component properties.
 * @param {string} props.message Error message.
 * @returns {JSX.Element} Error banner.
 */
function ErrorBanner({ message }) {
  return <div className="error-banner">{message}</div>;
}

export default App;