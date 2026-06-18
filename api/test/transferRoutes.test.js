"use strict";

const assert = require("assert");
const express = require("express");
const request = require("supertest");
const { createRouter } = require("../routes/transferRoutes");
const { ValidationError } = require("../utils/validation");

const producerUser = {
  userId: "USR_MYAPI001",
  fullName: "Aiman Hakim",
  email: "aiman.hakim.2026@gmail.com",
  role: "PRODUCER",
  organizationMsp: "Org1MSP",
  organizationName: "Malaysia Producer Consortium",
  fabricIdentity: "appUser-org1"
};

const recyclerUser = {
  userId: "USR_MYAPI003",
  fullName: "Lim Wei Ming",
  email: "lim.weiming.2026@outlook.com",
  role: "RECYCLER",
  organizationMsp: "Org3MSP",
  organizationName: "Penang Certified Recycling Facility",
  fabricIdentity: "appUser-org3"
};

const locations = {
  Org2MSP: {
    country: "Malaysia",
    state: "Selangor",
    city: "Shah Alam",
    facility: "Shah Alam E-Waste Collection Centre"
  },
  Org3MSP: {
    country: "Malaysia",
    state: "Penang",
    city: "Bayan Lepas",
    facility: "Bayan Lepas Certified Recycling Plant"
  }
};

/**
 * Creates a test application with injected transfer service behavior.
 *
 * @param {object} transferService Mock transfer service.
 * @param {object} user Authenticated stakeholder principal.
 * @returns {object} Express test application.
 */
function createTestApp(transferService, user = producerUser) {
  const app = express();

  app.set("config", {
    organizations: {
      org2: {
        mspId: "Org2MSP",
        location: locations.Org2MSP
      },
      org3: {
        mspId: "Org3MSP",
        location: locations.Org3MSP
      }
    }
  });

  app.use(express.json());
  app.use((req, _res, next) => {
    req.requestId = "REQ_TRANSFER_TEST";
    req.user = user;
    next();
  });

  app.use("/devices", createRouter({ transferService, logger: console }));

  app.use((error, _req, res, _next) => {
    const statusCode = error instanceof ValidationError ? 400 : error.statusCode || 500;

    res.status(statusCode).json({
      success: false,
      error: {
        name: error.name,
        message: error.message
      }
    });
  });

  return app;
}

describe("transfer routes", () => {
  /**
   * Verifies POST /devices/:deviceId/transfer returns an updated custody state.
   */
  it("transfers a device to the Klang Valley collection centre", async () => {
    const transferService = {
      transferDevice: async (deviceId, payload) => ({
        deviceId,
        currentOwner: payload.newOwner,
        status: "IN_COLLECTION"
      })
    };
    const app = createTestApp(transferService);

    const response = await request(app)
      .post("/devices/DEV_MY001A/transfer")
      .send({
        newOwner: "Org2MSP",
        evidenceHash: "8a2bb7fd07f76795b3ec34668eb2fbf6743223cc89f4cf230db9b4edc67c513f"
      })
      .expect(200);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.currentOwner, "Org2MSP");
    assert.strictEqual(response.body.data.status, "IN_COLLECTION");
  });

  /**
   * Verifies POST /devices/:deviceId/transfer rejects unknown destination organizations.
   */
  it("rejects invalid destination organizations", async () => {
    const transferService = {
      transferDevice: async () => ({})
    };
    const app = createTestApp(transferService);

    const response = await request(app)
      .post("/devices/DEV_MY001A/transfer")
      .send({
        newOwner: "Org9MSP"
      })
      .expect(400);

    assert.strictEqual(response.body.success, false);
    assert.match(response.body.error.message, /newOwner is invalid/);
  });

  /**
   * Verifies POST /devices/:deviceId/recycle returns a recycled device state.
   */
  it("marks a device as recycled at the Penang certified recycling facility", async () => {
    const transferService = {
      recycleDevice: async (deviceId) => ({
        deviceId,
        currentOwner: "Org3MSP",
        status: "RECYCLED"
      })
    };
    const app = createTestApp(transferService, recyclerUser);

    const response = await request(app)
      .post("/devices/DEV_MY001A/recycle")
      .send({
        evidenceHash: "aa1c5833a12dd3b1bb88f3f5ba0e8960ca7a49aa6a0468e94d2d098177102239"
      })
      .expect(200);

    assert.strictEqual(response.body.success, true);
    assert.strictEqual(response.body.data.status, "RECYCLED");
  });

  /**
   * Verifies POST /devices/:deviceId/recycle validates Malaysia location data when provided.
   */
  it("rejects recycling requests with non-Malaysia locations", async () => {
    const transferService = {
      recycleDevice: async () => ({})
    };
    const app = createTestApp(transferService, recyclerUser);

    const response = await request(app)
      .post("/devices/DEV_MY001A/recycle")
      .send({
        location: {
          country: "Singapore",
          state: "Central Region",
          city: "Singapore",
          facility: "Jurong Recycling Facility"
        }
      })
      .expect(400);

    assert.strictEqual(response.body.success, false);
    assert.match(response.body.error.message, /location.country must be Malaysia/);
  });
});