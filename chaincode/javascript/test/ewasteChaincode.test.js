"use strict";

const assert = require("assert");
const EwasteChaincode = require("../lib/ewasteChaincode");
const { createMockContext } = require("./helpers/mockContext");
const {
  createDeviceArgs,
  malaysiaLocationFor,
  malaysiaMetadata,
  malaysiaTransfer,
  invalidManufacturerDeviceArgs
} = require("./helpers/sampleAssets");

describe("EwasteChaincode", () => {
  let chaincode;
  let ctx;

  /**
   * The hook creates a fresh chaincode instance and mock Fabric context before every test.
   */
  beforeEach(() => {
    chaincode = new EwasteChaincode();
    ctx = createMockContext("Org1MSP");
  });

  /**
   * The test verifies that the ledger initializer writes Malaysia-focused sample devices.
   */
  it("initializes the ledger with Malaysia-focused sample devices", async () => {
    ctx.stub.setTxID("TX_INIT_000001");

    const result = JSON.parse(await chaincode.InitLedger(ctx));
    const devices = JSON.parse(await chaincode.QueryAllDevices(ctx));

    assert.strictEqual(result.initializedCount, 2);
    assert.strictEqual(devices.length, 2);
    assert.strictEqual(devices[0].complianceRegion.startsWith("Malaysia"), true);
  });

  /**
   * The test verifies that Org1MSP can register a valid Malaysia-focused e-waste device.
   */
  it("creates a new device when submitted by Org1MSP", async () => {
    ctx.stub.setTxID("TX_CREATE_000001");

    const created = JSON.parse(await chaincode.CreateDevice(ctx, ...createDeviceArgs()));

    assert.strictEqual(created.deviceId, "DEV_MY001A");
    assert.strictEqual(created.currentOwner, "Org1MSP");
    assert.strictEqual(created.status, "MANUFACTURED");
    assert.strictEqual(created.manufacturer, "Samsung");
    assert.strictEqual(created.complianceRegion, "Malaysia-E-Waste");
    assert.strictEqual(created.transactionHistory.length, 1);
  });

  /**
   * The test verifies that duplicate device registration is rejected.
   */
  it("rejects duplicate device registration", async () => {
    ctx.stub.setTxID("TX_CREATE_000001");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    ctx.stub.setTxID("TX_CREATE_000002");

    await assert.rejects(
      () => chaincode.CreateDevice(ctx, ...createDeviceArgs()),
      /already exists/
    );
  });

  /**
   * The test verifies that only the Malaysia Producer Consortium can register devices.
   */
  it("rejects device registration by non-producer organizations", async () => {
    ctx.setClientMsp("Org2MSP");
    ctx.stub.setTxID("TX_CREATE_000003");

    await assert.rejects(
      () => chaincode.CreateDevice(ctx, ...createDeviceArgs()),
      /Only the Malaysia Producer Consortium/
    );
  });

  /**
   * The test verifies that invalid globally recognized manufacturer values are rejected.
   */
  it("rejects invalid manufacturer names", async () => {
    ctx.stub.setTxID("TX_CREATE_000004");

    await assert.rejects(
      () => chaincode.CreateDevice(ctx, ...invalidManufacturerDeviceArgs()),
      /Invalid manufacturer/
    );
  });

  /**
   * The test verifies that the current owner can transfer a device to the next lifecycle organization.
   */
  it("transfers custody from Org1MSP to Org2MSP", async () => {
    ctx.stub.setTxID("TX_CREATE_000005");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    ctx.stub.setTxID("TX_TRANSFER_000001");

    const updated = JSON.parse(
      await chaincode.TransferDevice(
        ctx,
        "DEV_MY001A",
        "Org2MSP",
        malaysiaTransfer.actorUserId,
        JSON.stringify(malaysiaLocationFor("Org2MSP")),
        malaysiaTransfer.evidenceHash,
        malaysiaTransfer.notes
      )
    );

    assert.strictEqual(updated.currentOwner, "Org2MSP");
    assert.strictEqual(updated.status, "IN_COLLECTION");
    assert.strictEqual(updated.transactionHistory.length, 2);
    assert.strictEqual(updated.transactionHistory[1].fromOwner, "Org1MSP");
    assert.strictEqual(updated.transactionHistory[1].toOwner, "Org2MSP");
  });

  /**
   * The test verifies that a non-owner organization cannot transfer custody.
   */
  it("rejects transfer attempts by organizations that do not own the device", async () => {
    ctx.stub.setTxID("TX_CREATE_000006");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    ctx.setClientMsp("Org2MSP");
    ctx.stub.setTxID("TX_TRANSFER_000002");

    await assert.rejects(
      () => chaincode.TransferDevice(ctx, "DEV_MY001A", "Org3MSP"),
      /Only the current owner Org1MSP/
    );
  });

  /**
   * The test verifies that lifecycle transfers must follow the approved custody path.
   */
  it("rejects invalid lifecycle transfer paths", async () => {
    ctx.stub.setTxID("TX_CREATE_000007");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    ctx.stub.setTxID("TX_TRANSFER_000003");

    await assert.rejects(
      () => chaincode.TransferDevice(ctx, "DEV_MY001A", "Org3MSP"),
      /Transfer from Org1MSP to Org3MSP is not allowed/
    );
  });

  /**
   * The test verifies that Org3MSP can mark an in-recycling device as recycled.
   */
  it("marks a device as recycled when submitted by Org3MSP", async () => {
    ctx.stub.setTxID("TX_CREATE_000008");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    ctx.stub.setTxID("TX_TRANSFER_000004");
    await chaincode.TransferDevice(ctx, "DEV_MY001A", "Org2MSP");

    ctx.setClientMsp("Org2MSP");
    ctx.stub.setTxID("TX_TRANSFER_000005");
    await chaincode.TransferDevice(ctx, "DEV_MY001A", "Org3MSP");

    ctx.setClientMsp("Org3MSP");
    ctx.stub.setTxID("TX_RECYCLE_000001");

    const recycled = JSON.parse(
      await chaincode.MarkAsRecycled(
        ctx,
        "DEV_MY001A",
        "USR_MY003A",
        JSON.stringify(malaysiaLocationFor("Org3MSP")),
        "aa1c5833a12dd3b1bb88f3f5ba0e8960ca7a49aa6a0468e94d2d098177102239",
        "Device was marked as recycled at the certified Malaysia recycling facility operated by Org3MSP."
      )
    );

    assert.strictEqual(recycled.currentOwner, "Org3MSP");
    assert.strictEqual(recycled.status, "RECYCLED");
    assert.strictEqual(recycled.transactionHistory.length, 4);
  });

  /**
   * The test verifies that the device existence check returns accurate values.
   */
  it("checks device existence accurately", async () => {
    const beforeCreate = await chaincode.DeviceExists(ctx, "DEV_MY001A");

    ctx.stub.setTxID("TX_CREATE_000009");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    const afterCreate = await chaincode.DeviceExists(ctx, "DEV_MY001A");

    assert.strictEqual(beforeCreate, false);
    assert.strictEqual(afterCreate, true);
  });

  /**
   * The test verifies that query operations return current device state.
   */
  it("queries one device by identifier", async () => {
    ctx.stub.setTxID("TX_CREATE_000010");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    const queried = JSON.parse(await chaincode.QueryDevice(ctx, "DEV_MY001A"));

    assert.strictEqual(queried.deviceId, "DEV_MY001A");
    assert.deepStrictEqual(queried.metadata, malaysiaMetadata);
  });

  /**
   * The test verifies that full Fabric history is available for audit operations.
   */
  it("returns device history for audit tracing", async () => {
    ctx.stub.setTxID("TX_CREATE_000011");
    await chaincode.CreateDevice(ctx, ...createDeviceArgs());

    ctx.stub.setTxID("TX_TRANSFER_000006");
    await chaincode.TransferDevice(ctx, "DEV_MY001A", "Org2MSP");

    const history = JSON.parse(await chaincode.GetDeviceHistory(ctx, "DEV_MY001A"));

    assert.strictEqual(history.length, 2);
    assert.strictEqual(history[0].value.status, "MANUFACTURED");
    assert.strictEqual(history[1].value.status, "IN_COLLECTION");
  });
});