"""
Generates analysis charts for performance and user study outputs.
"""

import json
from pathlib import Path

import matplotlib.pyplot as plt


PROJECT_ROOT = Path(__file__).resolve().parents[2]
ANALYSIS_DIR = PROJECT_ROOT / "results" / "analysis"
CHART_DIR = PROJECT_ROOT / "results" / "charts"


def read_json(path: Path, default):
    """
    Reads a JSON file and returns a default value when the file is unavailable.

    Args:
        path: JSON file path.
        default: Default value returned when the file does not exist.

    Returns:
        Parsed JSON content or the supplied default value.
    """
    if not path.exists():
        return default

    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def save_bar_chart(labels, values, title, ylabel, filename):
    """
    Saves a single bar chart using Matplotlib.

    Args:
        labels: X-axis labels.
        values: Numeric bar values.
        title: Chart title.
        ylabel: Y-axis label.
        filename: Output file name.
    """
    CHART_DIR.mkdir(parents=True, exist_ok=True)

    fig, ax = plt.subplots(figsize=(9, 5))
    ax.bar(labels, values)
    ax.set_title(title)
    ax.set_ylabel(ylabel)
    ax.set_xlabel("System")
    ax.grid(axis="y", alpha=0.25)
    fig.tight_layout()
    fig.savefig(CHART_DIR / filename, dpi=160)
    plt.close(fig)


def generate_user_study_charts():
    """
    Generates charts for H3 user study results.
    """
    user_study = read_json(ANALYSIS_DIR / "user_study_analysis.json", {})

    if not user_study:
        return

    blockchain = user_study.get("bySystem", {}).get("blockchain", {})
    baseline = user_study.get("bySystem", {}).get("baseline", {})

    save_bar_chart(
        ["Blockchain", "Baseline"],
        [
            blockchain.get("averageDurationMs", 0),
            baseline.get("averageDurationMs", 0),
        ],
        "Average Audit Task Duration",
        "Duration in milliseconds",
        "user_study_duration.png",
    )

    save_bar_chart(
        ["Blockchain", "Baseline"],
        [
            blockchain.get("successRatePercent", 0),
            baseline.get("successRatePercent", 0),
        ],
        "Audit Task Success Rate",
        "Success rate percentage",
        "user_study_success_rate.png",
    )


def generate_performance_charts():
    """
    Generates charts for O1 and H2 performance reports.
    """
    performance = read_json(ANALYSIS_DIR / "performance_analysis.json", {})

    if not performance:
        return

    reports = performance.get("reports", [])
    labels = [item["file"].replace(".json", "")[:24] for item in reports]
    p95_values = [item["metrics"].get("latencyP95Ms", 0) for item in reports]
    throughput_values = [item["metrics"].get("meanRequestsPerSecond", 0) for item in reports]

    if labels:
      save_bar_chart(
          labels,
          p95_values,
          "P95 API Latency by Benchmark",
          "Latency in milliseconds",
          "performance_latency_p95.png",
      )

      save_bar_chart(
          labels,
          throughput_values,
          "Mean Request Rate by Benchmark",
          "Requests per second",
          "performance_throughput.png",
      )


def main():
    """
    Generates all available charts from analysis outputs.
    """
    generate_user_study_charts()
    generate_performance_charts()
    print(f"Charts were generated in {CHART_DIR}")


if __name__ == "__main__":
    main()