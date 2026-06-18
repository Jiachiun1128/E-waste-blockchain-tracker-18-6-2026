import React from "react";
import { Leaf, RefreshCw, ShieldCheck } from "lucide-react";

const SOURCE_OPTIONS = [
  {
    key: "blockchain",
    label: "Blockchain",
    description: "Hyperledger Fabric"
  },
  {
    key: "baseline",
    label: "Baseline",
    description: "PostgreSQL"
  }
];

/**
 * Renders the top navigation bar for the e-waste tracking dashboard.
 *
 * @param {object} props Component properties.
 * @param {string} props.source Active data source.
 * @param {Function} props.onSourceChange Callback fired when the data source changes.
 * @param {Function} props.onRefresh Callback fired when dashboard refresh is requested.
 * @param {boolean} props.refreshing Indicates whether refresh work is active.
 * @returns {JSX.Element} Navigation bar.
 */
function Navbar({ source = "blockchain", onSourceChange, onRefresh, refreshing = false }) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="navbar-logo">
          <Leaf size={22} />
        </span>
        <div>
          <strong>Malaysia E-Waste Tracker</strong>
          <small>Blockchain-Based Circular Economy Platform</small>
        </div>
      </div>

      <div className="navbar-actions">
        <div className="navbar-source-group" aria-label="System source selector">
          {SOURCE_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className={source === option.key ? "navbar-source active" : "navbar-source"}
              onClick={() => onSourceChange(option.key)}
            >
              <ShieldCheck size={15} />
              <span>{option.label}</span>
              <small>{option.description}</small>
            </button>
          ))}
        </div>

        <button type="button" className="secondary-button" onClick={onRefresh} disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? "spin-icon" : ""} />
          {refreshing ? "Refreshing" : "Refresh"}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;