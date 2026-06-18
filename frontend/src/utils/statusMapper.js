export const OWNER_LABELS = {
  Org1MSP: "Malaysia Producer Consortium",
  Org2MSP: "Klang Valley Collection Centre",
  Org3MSP: "Penang Certified Recycling Facility",
  Org4MSP: "Malaysia Environmental Audit Authority"
};

export const STATUS_LABELS = {
  MANUFACTURED: "Manufactured",
  IN_COLLECTION: "In Collection",
  IN_RECYCLING: "In Recycling",
  RECYCLED: "Recycled"
};

export const lifecycleSteps = [
  {
    status: "MANUFACTURED",
    owner: "Org1MSP",
    label: "Manufactured",
    ownerLabel: OWNER_LABELS.Org1MSP
  },
  {
    status: "IN_COLLECTION",
    owner: "Org2MSP",
    label: "In Collection",
    ownerLabel: OWNER_LABELS.Org2MSP
  },
  {
    status: "IN_RECYCLING",
    owner: "Org3MSP",
    label: "In Recycling",
    ownerLabel: OWNER_LABELS.Org3MSP
  },
  {
    status: "RECYCLED",
    owner: "Org3MSP",
    label: "Recycled",
    ownerLabel: OWNER_LABELS.Org3MSP
  }
];

/**
 * Returns a readable lifecycle status label.
 *
 * @param {string} status Device lifecycle status.
 * @returns {string} Display label.
 */
export function getStatusLabel(status) {
  return STATUS_LABELS[status] || "Unknown";
}

/**
 * Returns a CSS tone class for a lifecycle status.
 *
 * @param {string} status Device lifecycle status.
 * @returns {string} CSS class name.
 */
export function getStatusTone(status) {
  const tones = {
    MANUFACTURED: "status-manufactured",
    IN_COLLECTION: "status-collection",
    IN_RECYCLING: "status-recycling",
    RECYCLED: "status-recycled"
  };

  return tones[status] || "status-unknown";
}

/**
 * Returns a readable organization name from an MSP identifier.
 *
 * @param {string} ownerMsp Organization MSP identifier.
 * @returns {string} Organization label.
 */
export function getOwnerLabel(ownerMsp) {
  return OWNER_LABELS[ownerMsp] || ownerMsp || "Unknown owner";
}

/**
 * Returns the next valid owner in the Malaysia e-waste lifecycle.
 *
 * @param {string} ownerMsp Current owner MSP.
 * @returns {string} Next owner MSP or empty string.
 */
export function getNextOwner(ownerMsp) {
  const nextOwner = {
    Org1MSP: "Org2MSP",
    Org2MSP: "Org3MSP"
  };

  return nextOwner[ownerMsp] || "";
}

/**
 * Returns the expected status after a transfer to the given owner.
 *
 * @param {string} ownerMsp Destination owner MSP.
 * @returns {string} Expected device status.
 */
export function statusForOwner(ownerMsp) {
  const status = {
    Org1MSP: "MANUFACTURED",
    Org2MSP: "IN_COLLECTION",
    Org3MSP: "IN_RECYCLING"
  };

  return status[ownerMsp] || "UNKNOWN";
}