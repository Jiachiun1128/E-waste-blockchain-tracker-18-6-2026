# E-Waste Chaincode

This package contains the Hyperledger Fabric JavaScript smart contract for the Malaysia-focused e-waste tracking platform.

## Purpose

The chaincode records e-waste devices as blockchain assets and manages their lifecycle across producer, collector, recycler, and auditor organizations.

## Organizations

| MSP | Role | Malaysia-focused organization |
|---|---|---|
| Org1MSP | Producer | Malaysia Producer Consortium |
| Org2MSP | Collector | Klang Valley Collection Centre |
| Org3MSP | Recycler | Penang Certified Recycling Facility |
| Org4MSP | Auditor | Malaysia Environmental Audit Authority |

## Lifecycle

The custody lifecycle is enforced as follows:

```text
Org1MSP -> Org2MSP -> Org3MSP -> RECYCLED
````

A device starts with status `MANUFACTURED`, moves to `IN_COLLECTION`, then `IN_RECYCLING`, and finally becomes `RECYCLED`.

## Public Functions

| Function         | Purpose                                                      |
| ---------------- | ------------------------------------------------------------ |
| InitLedger       | Initializes the ledger with Malaysia-focused sample devices. |
| CreateDevice     | Registers a new e-waste device.                              |
| TransferDevice   | Transfers custody to the next valid organization.            |
| QueryDevice      | Returns the current state of one device.                     |
| QueryAllDevices  | Returns all devices in world state.                          |
| GetDeviceHistory | Returns the full Fabric history for one device.              |
| MarkAsRecycled   | Marks an in-recycling device as recycled.                    |
| DeviceExists     | Checks whether a device exists.                              |

## Device Data

The chaincode expects device data aligned with the project schemas:

```text
deviceId
category
manufacturer
model
serialNumber
weightKg
productionDate
qrCode
nfcTagId
hazardousMaterials
complianceRegion
metadata
```

The manufacturer must be a globally recognized electronics company such as Samsung, Apple, Dell, HP, Lenovo, Sony, Panasonic, LG, Microsoft, Philips, Canon, Epson, Acer, ASUS, or Huawei.

## Access Control

The chaincode uses `ctx.clientIdentity.getMSPID()` to enforce organization-level rules.

| Action                              | Required organization                     |
| ----------------------------------- | ----------------------------------------- |
| Register device                     | Org1MSP                                   |
| Transfer from producer to collector | Org1MSP                                   |
| Transfer from collector to recycler | Org2MSP                                   |
| Mark recycled                       | Org3MSP                                   |
| Query device and history            | Any network member through gateway policy |

## Running Unit Tests

From this folder:

```bash
npm install
npm test
```

## Deployment Example

From the project root after the Fabric network is running:

```bash
cd ~/Desktop/FYP/fabric-samples/test-network
export IMAGE_TAG=2.4.9
export CA_IMAGE_TAG=1.5.5
./network.sh deployCC -ccn ewaste -ccp ~/Desktop/FYP/e-waste-blockchain-tracker/chaincode/javascript -ccl javascript
```