import React from "react";
import { BarChart3, Database, Factory, Leaf, Recycle, Truck } from "lucide-react";
import LoadingSpinner from "./LoadingSpinner";
import StatusBadge from "./StatusBadge";
import { getOwnerLabel, getStatusLabel } from "../utils/statusMapper";

/**
 * Renders dashboard analytics for device lifecycle and circular economy reporting.
 *
 * @param {object} props Component properties.
 * @param {object} props.summary Analytics summary.
 * @param {boolean} props.loading Indicates whether analytics are loading.
 * @param {string} props.error Error message.
 * @returns {JSX.Element} Analytics dashboard.
 */
function AnalyticsDashboard({ summary = {}, loading = false, error = "" }) {
  if (loading) {
    return <LoadingSpinner label="Loading analytics summary" />;
  }

  if (error) {
    return <div className="error-banner">{error}</div>;
  }

  return (
    <section className="analytics-dashboard">
      <div className="section-heading">
        <div>
          <h2>Analytics Summary</h2>
          <p>Dashboard metrics for Malaysia-focused e-waste movement and recycling progress.</p>
        </div>
        <BarChart3 size={24} />
      </div>

      <div className="metrics-grid compact">
        <Metric icon={<Database />} label="Total Devices" value={summary.totalDevices || 0} />
        <Metric icon={<Recycle />} label="Recycled Devices" value={summary.recycledDevices || 0} />
        <Metric icon={<Truck />} label="Active Lifecycle" value={summary.activeLifecycleDevices || 0} />
        <Metric icon={<Leaf />} label="Weight Tracked" value={`${summary.totalWeightKg || 0} kg`} />
      </div>

      <div className="analytics-columns">
        <Breakdown title="Status Breakdown" entries={summary.byStatus} valueRenderer={(key) => <StatusBadge status={key} />} />
        <Breakdown title="Owner Breakdown" entries={summary.byOwner} valueRenderer={(key) => getOwnerLabel(key)} />
        <Breakdown title="Manufacturer Breakdown" entries={summary.byManufacturer} valueRenderer={(key) => (
          <span className="with-icon">
            <Factory size={14} />
            {key}
          </span>
        )} />
      </div>
    </section>
  );
}

/**
 * Renders a metric card.
 *
 * @param {object} props Component properties.
 * @param {JSX.Element} props.icon Metric icon.
 * @param {string} props.label Metric label.
 * @param {string|number} props.value Metric value.
 * @returns {JSX.Element} Metric card.
 */
function Metric({ icon, label, value }) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

/**
 * Renders a key-value analytics breakdown.
 *
 * @param {object} props Component properties.
 * @param {string} props.title Breakdown title.
 * @param {object} props.entries Breakdown values.
 * @param {Function} props.valueRenderer Label renderer for each key.
 * @returns {JSX.Element} Breakdown table.
 */
function Breakdown({ title, entries = {}, valueRenderer }) {
  const rows = Object.entries(entries || {});

  return (
    <div className="breakdown-card">
      <h3>{title}</h3>

      {rows.length === 0 ? (
        <p className="muted">No records available.</p>
      ) : (
        <ul>
          {rows.map(([key, value]) => (
            <li key={key}>
              <span>{typeof valueRenderer === "function" ? valueRenderer(key) : getStatusLabel(key)}</span>
              <strong>{value}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default AnalyticsDashboard;