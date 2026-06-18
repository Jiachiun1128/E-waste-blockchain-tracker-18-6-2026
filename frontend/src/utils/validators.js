export const VALID_MANUFACTURERS = [
  "Apple",
  "Samsung",
  "Sony",
  "Panasonic",
  "Dell",
  "HP",
  "Lenovo",
  "Huawei",
  "LG",
  "Microsoft",
  "Philips",
  "Canon",
  "Epson",
  "Acer",
  "ASUS"
];

export const VALID_HAZARDOUS_MATERIALS = [
  "Lead",
  "Mercury",
  "Cadmium",
  "Chromium",
  "Brominated Flame Retardants",
  "Lithium Battery",
  "Nickel",
  "Copper",
  "None"
];

export const MALAYSIA_LOCATIONS = {
  Org1MSP: {
    country: "Malaysia",
    state: "Kuala Lumpur",
    city: "Kuala Lumpur",
    facility: "Kuala Lumpur Producer Registration Hub"
  },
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
  },
  Org4MSP: {
    country: "Malaysia",
    state: "Putrajaya",
    city: "Putrajaya",
    facility: "Putrajaya Environmental Audit Office"
  }
};

/**
 * Creates a professional default form payload using Malaysia-focused synthetic values.
 *
 * @returns {object} Device creation form payload.
 */
export function createDefaultDevicePayload() {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  const deviceId = `DEV_MY${suffix}`;

  return {
    deviceId,
    category: "Small IT and Telecommunication Equipment",
    manufacturer: "Samsung",
    model: "Galaxy Tab S8",
    serialNumber: `SN-MY${suffix}01`,
    weightKg: 0.58,
    productionDate: "2025-01-15",
    qrCode: `QR-${deviceId}`,
    nfcTagId: `NFC-MY${suffix}01`,
    hazardousMaterials: ["Lead", "Lithium Battery"],
    complianceRegion: "Malaysia-E-Waste",
    metadata: {
      source: "malaysia-synthetic-generator",
      batchId: "MY-BATCH-20260428",
      dataQualityScore: 0.97
    }
  };
}

/**
 * Validates the device registration form before submitting it to the API.
 *
 * @param {object} form Device form payload.
 * @returns {Array<string>} Validation error messages.
 */
export function validateCreateDeviceForm(form) {
  const errors = [];

  if (!/^DEV_[A-Z0-9]{6,12}$/.test(form.deviceId || "")) {
    errors.push("Device ID must follow DEV_ with 6 to 12 uppercase letters or digits.");
  }

  if (!VALID_MANUFACTURERS.includes(form.manufacturer)) {
    errors.push("Manufacturer must be a globally recognized electronics company supported by the project.");
  }

  if (!form.model || form.model.trim().length < 2) {
    errors.push("Model must contain at least two characters.");
  }

  if (!/^SN-[A-Z0-9]{8,14}$/.test(form.serialNumber || "")) {
    errors.push("Serial number must follow SN- with 8 to 14 uppercase letters or digits.");
  }

  if (!Number.isFinite(Number(form.weightKg)) || Number(form.weightKg) <= 0) {
    errors.push("Weight must be a positive number.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.productionDate || "")) {
    errors.push("Production date must use YYYY-MM-DD format.");
  }

  if (form.qrCode !== `QR-${form.deviceId}`) {
    errors.push("QR code must equal QR- followed by the device ID.");
  }

  if (!/^NFC-[A-Z0-9]{10,16}$/.test(form.nfcTagId || "")) {
    errors.push("NFC tag must follow NFC- with 10 to 16 uppercase letters or digits.");
  }

  if (!Array.isArray(form.hazardousMaterials) || form.hazardousMaterials.length === 0) {
    errors.push("At least one hazardous or recoverable material must be provided.");
  } else {
    for (const material of form.hazardousMaterials) {
      if (!VALID_HAZARDOUS_MATERIALS.includes(material)) {
        errors.push(`${material} is not supported as a material value.`);
      }
    }
  }

  if (!form.metadata || form.metadata.source !== "malaysia-synthetic-generator") {
    errors.push("Metadata source must be malaysia-synthetic-generator.");
  }

  if (!/^MY-BATCH-[0-9]{8}$/.test(form.metadata?.batchId || "")) {
    errors.push("Metadata batch ID must follow MY-BATCH-YYYYMMDD.");
  }

  return errors;
}

/**
 * Returns the Malaysia facility for an organization MSP.
 *
 * @param {string} organizationMsp Organization MSP identifier.
 * @returns {object} Malaysia location object.
 */
export function organizationLocation(organizationMsp) {
  return MALAYSIA_LOCATIONS[organizationMsp] || MALAYSIA_LOCATIONS.Org1MSP;
}

/**
 * Builds a deterministic-looking lowercase SHA-256-length evidence hash for dashboard operations.
 *
 * @param {string} deviceId Device identifier.
 * @param {string} action Action descriptor.
 * @returns {string} Evidence hash string.
 */
export function buildEvidenceHashPayload(deviceId, action) {
  const input = `${deviceId}:${action}:malaysia-ewaste-platform`;
  let hash = "";

  for (let index = 0; index < 64; index += 1) {
    const charCode = input.charCodeAt(index % input.length);
    hash += ((charCode + index * 17) % 16).toString(16);
  }

  return hash;
}