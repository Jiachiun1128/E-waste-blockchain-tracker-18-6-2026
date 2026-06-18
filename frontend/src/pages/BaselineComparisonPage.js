import React, { useMemo } from "react";
import { DatabaseZap, Scale, ShieldCheck, ShieldX } from "lucide-react";
import Navbar from "../components/Navbar";
import AnalyticsDashboard from "../components/AnalyticsDashboard";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAnalytics } from "../hooks/useAnalytics";
import { useDevices } from "../hooks/useDevices";
import "../styles/cards.css";
import "../styles/dashboard.css";
import "../styles/tables.css";
import "../styles/responsive.css";

/**
 * Renders side-by-side comparison between blockchain and centralized baseline systems.
 *
 * @returns {JSX.Element} Baseline comparison page.
 */
function BaselineComparisonPage() {
  const blockchainAnalytics = useAnalytics("blockchain");
  const baselineAnalytics = useAnalytics("baseline");
  const blockchainDevices = useDevices("blockchain");
  const baselineDevices = useDevices("baseline");

  const comparison = useMemo(
    () => buildComparison(blockchainAnalytics.summary, baselineAnalytics.summary),
    [blockchainAnalytics.summary, baselineAnalytics.summary]
  );

  /**
   * Refreshes both systems for comparison.
   *
   * @returns {Promise<void>} Resolves after both systems refresh.
   */
  async function handleRefresh() {
    await Promise.all([
      blockchainAnalytics.refresh(),
      baselineAnalytics.refresh(),
      blockchainDevices.refresh(),
      baselineDevices.refresh()
    ]);
  }

  const loading =
    blockchainAnalytics.loading ||
    baselineAnalytics.loading ||
    blockchainDevices.loading ||
    baselineDevices.loading;

  return (
    <div className="page-shell">
      <Navbar source="blockchain" onSourceChange={() => {}} onRefresh={handleRefresh} refreshing={loading} />

      <main className="standalone-page">
        <section className="hero-panel compact">
          <div>
            <span className="section-kicker">H1 and H3 Baseline Comparison</span>
            <h1>Blockchain Dashboard vs Centralized SQL Baseline</h1>
            <p>
              Compare traceability, audit confidence, and lifecycle visibility between Hyperledger Fabric and
              PostgreSQL baseline implementations for Malaysia e-waste tracking.
            </p>
          </div>
          <Scale size={42} />
        </section>

        {loading && <LoadingSpinner label="Loading comparison data" />}

        <section className="comparison-grid">
          <div className="dashboard-card comparison-card blockchain">
            <div className="comparison-title">
              <ShieldCheck size={26} />
              <div>
                <h2>Blockchain System</h2>
                <p>Hyperledger Fabric immutable ledger.</p>
              </div>
            </div>
            <AnalyticsDashboard
              summary={blockchainAnalytics.summary}
              loading={blockchainAnalytics.loading}
              error={blockchainAnalytics.error}
            />
          </div>

          <div className="dashboard-card comparison-card baseline">
            <div className="comparison-title">
              <ShieldX size={26} />
              <div>
                <h2>Centralized Baseline</h2>
                <p>PostgreSQL comparison system.</p>
              </div>
            </div>
            <AnalyticsDashboard
              summary={baselineAnalytics.summary}
              loading={baselineAnalytics.loading}
              error={baselineAnalytics.error}
            />
          </div>
        </section>

        <section className="dashboard-card">
          <div className="section-heading">
            <div>
              <h2>Evaluation Interpretation</h2>
              <p>Comparison evidence aligned with the assignment hypotheses.</p>
            </div>
            <DatabaseZap size={24} />
          </div>

          <div className="comparison-matrix">
            <article>
              <span>H1</span>
              <strong>Tamper Evidence</strong>
              <p>
                Blockchain records provide stronger historical tamper evidence because custody events are committed
                to a shared ledger. The SQL baseline is useful for comparison but can be altered by privileged access.
              </p>
            </article>

            <article>
              <span>H2</span>
              <strong>Performance</strong>
              <p>
                Throughput and latency must be measured with the load-testing scripts. Dashboard counts support
                monitoring but do not replace benchmark evidence.
              </p>
            </article>

            <article>
              <span>H3</span>
              <strong>Audit Usability</strong>
              <p>
                The blockchain audit flow is expected to improve trust and provenance clarity when compared with
                manually reviewing centralized records.
              </p>
            </article>
          </div>
        </section>

        <section className="dashboard-card">
          <div className="section-heading">
            <div>
              <h2>Data Comparison Snapshot</h2>
              <p>High-level metric differences between active systems.</p>
            </div>
          </div>

          <div className="snapshot-grid">
            <Snapshot label="Device Count Difference" value={comparison.deviceDifference} />
            <Snapshot label="Recycled Difference" value={comparison.recycledDifference} />
            <Snapshot label="Weight Difference" value={`${comparison.weightDifferenceKg} kg`} />
            <Snapshot label="Blockchain Devices" value={blockchainDevices.devices.length} />
            <Snapshot label="Baseline Devices" value={baselineDevices.devices.length} />
          </div>
        </section>
      </main>
    </div>
  );
}

/**
 * Builds numeric differences between blockchain and baseline analytics.
 *
 * @param {object} blockchain Blockchain summary.
 * @param {object} baseline Baseline summary.
 * @returns {object} Comparison values.
 */
function buildComparison(blockchain = {}, baseline = {}) {
  return {
    deviceDifference: Number(blockchain.totalDevices || 0) - Number(baseline.totalDevices || 0),
    recycledDifference: Number(blockchain.recycledDevices || 0) - Number(baseline.recycledDevices || 0),
    weightDifferenceKg: Number((Number(blockchain.totalWeightKg || 0) - Number(baseline.totalWeightKg || 0)).toFixed(2))
  };
}

/**
 * Renders a compact comparison metric.
 *
 * @param {object} props Component properties.
 * @param {string} props.label Metric label.
 * @param {string|number} props.value Metric value.
 * @returns {JSX.Element} Snapshot metric.
 */
function Snapshot({ label, value }) {
  return (
    <article className="snapshot-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export default BaselineComparisonPage;