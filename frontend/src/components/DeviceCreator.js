import React, { useState } from "react";
import { PlusCircle } from "lucide-react";
import {
  createDefaultDevicePayload,
  validateCreateDeviceForm,
  VALID_HAZARDOUS_MATERIALS,
  VALID_MANUFACTURERS
} from "../utils/validators";

/**
 * Renders a device registration form for Malaysia-focused synthetic e-waste data.
 *
 * @param {object} props Component properties.
 * @param {Function} props.onCreate Callback fired with validated payload.
 * @param {boolean} props.loading Indicates whether submission is active.
 * @returns {JSX.Element} Device creation form.
 */
function DeviceCreator({ onCreate, loading = false }) {
  const [form, setForm] = useState(createDefaultDevicePayload());
  const [errors, setErrors] = useState([]);

  /**
   * Updates a primitive form field.
   *
   * @param {React.ChangeEvent<HTMLInputElement | HTMLSelectElement>} event Form change event.
   */
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => {
      const updated = {
        ...current,
        [name]: name === "weightKg" ? Number(value) : value
      };

      if (name === "deviceId") {
        updated.qrCode = `QR-${value}`;
      }

      return updated;
    });
  }

  /**
   * Updates the hazardous materials array from multiple selected options.
   *
   * @param {React.ChangeEvent<HTMLSelectElement>} event Select change event.
   */
  function handleMaterialsChange(event) {
    const selected = Array.from(event.target.selectedOptions).map((option) => option.value);

    setForm((current) => ({
      ...current,
      hazardousMaterials: selected
    }));
  }

  /**
   * Submits a validated device registration payload.
   *
   * @param {React.FormEvent<HTMLFormElement>} event Form submit event.
   * @returns {Promise<void>} Resolves after the create callback completes.
   */
  async function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validateCreateDeviceForm(form);

    setErrors(validationErrors);

    if (validationErrors.length > 0) {
      return;
    }

    await onCreate(form);
    setForm(createDefaultDevicePayload());
  }

  return (
    <section className="device-creator">
      <div className="section-heading">
        <div>
          <h2>Register E-Waste Device</h2>
          <p>Creates a traceable digital twin with QR and NFC identifiers.</p>
        </div>
        <PlusCircle size={24} />
      </div>

      <form className="device-form" onSubmit={handleSubmit}>
        <label>
          Device ID
          <input name="deviceId" value={form.deviceId} onChange={handleChange} />
        </label>

        <label>
          Category
          <select name="category" value={form.category} onChange={handleChange}>
            <option>Small IT and Telecommunication Equipment</option>
            <option>Screens and Monitors</option>
            <option>Large Equipment</option>
            <option>Small Equipment</option>
            <option>Temperature Exchange Equipment</option>
            <option>Lamps</option>
          </select>
        </label>

        <label>
          Manufacturer
          <select name="manufacturer" value={form.manufacturer} onChange={handleChange}>
            {VALID_MANUFACTURERS.map((manufacturer) => (
              <option key={manufacturer}>{manufacturer}</option>
            ))}
          </select>
        </label>

        <label>
          Model
          <input name="model" value={form.model} onChange={handleChange} />
        </label>

        <label>
          Serial Number
          <input name="serialNumber" value={form.serialNumber} onChange={handleChange} />
        </label>

        <label>
          Weight Kg
          <input name="weightKg" type="number" min="0.05" step="0.01" value={form.weightKg} onChange={handleChange} />
        </label>

        <label>
          Production Date
          <input name="productionDate" type="date" value={form.productionDate} onChange={handleChange} />
        </label>

        <label>
          QR Code
          <input name="qrCode" value={form.qrCode} onChange={handleChange} />
        </label>

        <label>
          NFC Tag ID
          <input name="nfcTagId" value={form.nfcTagId} onChange={handleChange} />
        </label>

        <label>
          Compliance Region
          <select name="complianceRegion" value={form.complianceRegion} onChange={handleChange}>
            <option>Malaysia-E-Waste</option>
            <option>Malaysia-DOE</option>
            <option>Malaysia-Scheduled-Waste</option>
            <option>Malaysia-ESG</option>
            <option>ASEAN-E-Waste</option>
          </select>
        </label>

        <label className="full-width">
          Hazardous Materials
          <select multiple value={form.hazardousMaterials} onChange={handleMaterialsChange}>
            {VALID_HAZARDOUS_MATERIALS.map((material) => (
              <option key={material}>{material}</option>
            ))}
          </select>
        </label>

        {errors.length > 0 && (
          <ul className="form-errors">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}

        <button type="submit" className="primary-button" disabled={loading}>
          {loading ? "Registering..." : "Register Device"}
        </button>
      </form>
    </section>
  );
}

export default DeviceCreator;