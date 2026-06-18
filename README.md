# Blockchain-Based Circular Economy Platform for E-Waste Tracking

A Masters final-year project implementing a permissioned blockchain platform for transparent, tamper-evident, and auditable e-waste lifecycle tracking.

The system uses **Hyperledger Fabric**, **Node.js**, **React**, **PostgreSQL**, **Docker**, and synthetic e-waste datasets to compare a blockchain-based tracking model against a centralized baseline system.

---

## 1. Project Purpose

Electronic waste management requires reliable custody tracking across producers, collectors, recyclers, and auditors. Traditional centralized or spreadsheet-based systems can be opaque, difficult to audit, and vulnerable to unauthorized record manipulation.

This project provides a reproducible prototype that demonstrates how a permissioned blockchain can improve:

- Traceability
- Data integrity
- Audit efficiency
- Stakeholder trust
- Regulatory visibility
- Circular economy accountability

---

## 2. Core Objectives

The project implements and evaluates three measurable objectives:

| Objective | Requirement |
|---|---|
| O1 | Achieve at least 100 TPS with latency of 2 seconds or less under simulated organizational load. |
| O2 | Build a functional prototype that registers a device and transfers custody through at least three stages. |
| O3 | Demonstrate improved audit efficiency compared with a traditional spreadsheet or centralized baseline. |

---

## 3. Hypotheses

The evaluation validates the following hypotheses:

| Hypothesis | Description |
|---|---|
| H1 | Hyperledger Fabric provides a more tamper-evident audit trail than a centralized SQL database. |
| H2 | The system maintains acceptable throughput and latency as concurrent users increase. |
| H3 | Users trace lifecycle provenance more accurately and with higher trust using the blockchain dashboard. |

---

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Blockchain | Hyperledger Fabric 2.4.9 |
| Certificate Authority | Fabric CA 1.5.5 |
| Smart Contract | JavaScript chaincode |
| Backend API | Node.js and Express |
| Frontend | React |
| Baseline Database | PostgreSQL |
| Data Generation | Python |
| Load Testing | Artillery |
| Statistical Analysis | Node.js and Python |
| Containerization | Docker and Docker Compose |

---

## 5. Required Local Environment

The validated Linux Mint development environment uses:

```text
Project path: ~/Desktop/FYP/e-waste-blockchain-tracker
Fabric samples path: ~/Desktop/FYP/fabric-samples
Node.js: 18.x
npm: 10.x
Python: 3.12+
Docker: 29.x
Docker Compose: v5.x
Hyperledger Fabric: 2.4.9
Fabric CA Client: 1.5.5
````

---

## 6. Repository Structure

```text
e-waste-blockchain-tracker/
├── .github/
├── api/
├── baseline/
├── chaincode/
├── config/
├── data/
├── demo/
├── docker/
├── docs/
├── frontend/
├── monitoring/
├── network/
├── reports/
├── results/
├── scripts/
├── tests/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── docker-compose.dev.yml
├── package.json
├── README.md
├── reproduce.sh
├── requirements.txt
└── setup_project.sh
```

---

## 7. First-Time Setup

The developer should run these commands from the project root:

```bash
cd ~/Desktop/FYP/e-waste-blockchain-tracker
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
```

The developer may install root Node.js utilities after Package 1 has been added:

```bash
npm install
```

---

## 8. Hyperledger Fabric Verification

The developer should verify Fabric installation before running project scripts:

```bash
cd ~/Desktop/FYP/fabric-samples/test-network
export IMAGE_TAG=2.4.9
export CA_IMAGE_TAG=1.5.5
./network.sh down
./network.sh up createChannel -ca -c mychannel -s couchdb
docker ps
./network.sh down
```

The expected Fabric containers include:

```text
peer0.org1.example.com
peer0.org2.example.com
orderer.example.com
ca_org1
ca_org2
ca_orderer
couchdb0
couchdb1
cli
```

---

## 9. Project Workflow

The implementation is organized into development packages:

1. Root configuration and metadata
2. Data schemas, synthetic data, and validation
3. Hyperledger Fabric chaincode
4. Fabric network scripts and configuration
5. Blockchain API core
6. Blockchain API routes, services, controllers, and tests
7. Centralized baseline system
8. Frontend setup, clients, hooks, and utilities
9. Frontend components
10. Frontend pages and styling
11. Docker, NGINX, PostgreSQL, and DevOps
12. Load testing and integration tests
13. Security, user study, and statistical analysis
14. Reports and documentation
15. Diagrams and demo walkthrough

---

## 10. Main Runtime Commands

After the relevant packages have been implemented, the developer may use:

```bash
npm run setup
npm run fabric:start
npm run data:generate
npm run data:validate
npm run chaincode:test
npm run api:start
npm run baseline:start
npm run frontend:start
npm run benchmark
npm run analysis
npm run reproduce
```

---

## 11. Expected Final Deliverables

The completed project produces:

* Functional Hyperledger Fabric e-waste tracking prototype
* Node.js blockchain API
* React dashboard
* PostgreSQL centralized baseline system
* Synthetic e-waste dataset
* Chaincode unit tests
* API integration tests
* Performance benchmark reports
* Tamper-resistance test results
* User study data and statistical analysis
* Final report and documentation
* Reproducibility scripts
* Demo walkthrough

---

## 12. Important Development Rules

The repository should not commit generated files such as:

```text
node_modules/
package-lock.json
build/
dist/
coverage/
api/wallet/*
network/organizations/peerOrganizations/
network/organizations/ordererOrganizations/
network/channel-artifacts/*.block
network/channel-artifacts/*.tx
results/**/*.json
results/**/*.png
demo/system_overview.mp4
```

The developer should use `.gitkeep` files to preserve required empty folders.

---

## 13. License

This project is licensed under the Apache License 2.0.

