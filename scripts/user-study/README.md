# User Study Protocol

This folder supports the H3 evaluation for the Malaysia-focused e-waste tracking project.

## Purpose

The user study compares the blockchain dashboard with the centralized PostgreSQL baseline. The main outcome is whether simulated stakeholders can trace an item's lifecycle more accurately, more quickly, and with higher reported trust when using the blockchain dashboard.

## Participants

The study is designed for 10 to 15 postgraduate participants. The provided participant CSV uses 12 Malaysia-based simulated participant records for planning and reproducibility.

## Study Design

A within-subjects design is used. Each participant performs equivalent audit tasks on both systems.

Counterbalancing is applied:

- Odd participant IDs start with the centralized baseline.
- Even participant IDs start with the blockchain system.

This reduces ordering effects.

## Tasks

Generate the task file before running the study:

```bash
node scripts/user-study/generate-study-tasks.js
````

The generated file is:

```text
data/processed/user_study_tasks.json
```

The task types are:

* Trace provenance
* Verify current owner
* Verify lifecycle status

## Running the Study

Start the blockchain API and centralized baseline API, then run:

```bash
node scripts/user-study/run-study.js 12
```

Results are written to:

```text
results/user-study/results.json
results/user-study/summary.md
```

## Survey

The trust survey template captures:

* Trace confidence
* Reported trust
* Ease of use
* Perceived transparency
* Comments

Use a 1 to 5 scale where 1 is very low and 5 is very high.

## Evaluation Mapping

H3 is supported when the blockchain dashboard produces:

* Higher task accuracy
* Lower provenance tracing time
* Higher reported trust
* Higher perceived transparency

The statistical analysis scripts compare task duration, accuracy, and trust scores between systems.