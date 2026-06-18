import React from "react";
import { BarChart3, Database, Leaf, Recycle, ShieldCheck, Truck } from "lucide-react";
import { getOwnerLabel } from "../utils/statusMapper";

/**
 * Renders the dashboard sidebar with platform context and summary indicators.
 *
 * @param {object} props Component properties.
 * @param {object} props.summary Analytics summary from the active backend.
 * @param {string} props.source Active data source.
 * @param {object} props.selectedDevice Currently selected device.
 * @returns {JSX.Element} Sidebar panel.
 */
function Sidebar({ summary = {}, source = "blockchain", selectedDevice = null }) {
  const sourceLabel = source === "blockchain" ? "Hyperledger Fabric" : "Centralized PostgreSQL";

  return (
    <aside className="sidebar-panel">
      <section className="sidebar-card sidebar-highlight">
        <div className="sidebar-icon">
          <ShieldCheck size={24} />
        </div>
        <h2>{sourceLabel}</h2>
        <p>
          Malaysia-focused e-waste custody records are displayed for audit, lifecycle review,
          and circular economy performance analysis.
        </p>
      </section>

      <section className="sidebar-card">
        <h3>Quick Metrics</h3>
        <div className="sidebar-metrics">
          <Metric icon={<Database size={18} />} label="Devices" value={summary.totalDevices || 0} />
          <Metric icon={<Recycle size={18} />} label="Recycled" value={summary.recycledDevices || 0} />
          <Metric icon={<Truck size={18} />} label="Active" value={summary.activeLifecycleDevices || 0} />
          <Metric icon={<Leaf size={18} />} label="Weight" value={`${summary.totalWeightKg || 0} kg`} />
        </div>
      </section>

      <section className="sidebar-card">
        <h3>Selected Device</h3>
        {selectedDevice ? (
          <div className="selected-device-card">
            <strong>{selectedDevice.deviceId}</strong>
            <span>{selectedDevice.manufacturer} {selectedDevice.model}</span>
            <small>{getOwnerLabel(selectedDevice.currentOwner)}</small>
          </div>
        ) : (
          <p className="muted">No device is selected.</p>
        )}
      </section>

      <section className="sidebar-card">
        <h3>Evaluation Focus</h3>
        <ul className="sidebar-list">
          <li>
            <BarChart3 size={16} />
            <span>Throughput and latency benchmarking</span>
          </li>
          <li>
            <ShieldCheck size={16} />
            <span>Tamper-evidence comparison for H1</span>
          </li>
          <li>
            <Recycle size={16} />
            <span>Audit usability comparison for H3</span>
          </li>
        </ul>
      </section>
    </aside>
  );
}

/**
 * Renders a compact sidebar metric.
 *
 * @param {object} props Component properties.
 * @param {JSX.Element} props.icon Metric icon.
 * @param {string} props.label Metric label.
 * @param {string|number} props.value Metric value.
 * @returns {JSX.Element} Metric row.
 */
function Metric({ icon, label, value }) {
  return (
    <div className="sidebar-metric">
      <span>{icon}</span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

export default Sidebar;