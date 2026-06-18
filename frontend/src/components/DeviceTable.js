import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import StatusBadge from "./StatusBadge";
import LoadingSpinner from "./LoadingSpinner";
import { formatWeightKg } from "../utils/formatDate";
import { getNextOwner, getOwnerLabel } from "../utils/statusMapper";

/**
 * Renders a searchable device table with lifecycle actions.
 *
 * @param {object} props Component properties.
 * @param {Array<object>} props.devices Device records.
 * @param {string} props.selectedDeviceId Active device identifier.
 * @param {Function} props.onSelectDevice Callback fired when a row is selected.
 * @param {Function} props.onTransferDevice Callback fired when transfer is requested.
 * @param {Function} props.onRecycleDevice Callback fired when recycling is requested.
 * @param {boolean} props.loading Indicates whether device records are loading.
 * @returns {JSX.Element} Device table component.
 */
function DeviceTable({
  devices = [],
  selectedDeviceId = "",
  onSelectDevice,
  onTransferDevice,
  onRecycleDevice,
  loading = false
}) {
  const [query, setQuery] = useState("");

  const filteredDevices = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return devices;
    }

    return devices.filter((device) => {
      const searchable = [
        device.deviceId,
        device.manufacturer,
        device.model,
        device.category,
        device.currentOwner,
        device.status
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(normalizedQuery);
    });
  }, [devices, query]);

  return (
    <section className="device-table-component">
      <div className="section-heading">
        <div>
          <h2>Registered Devices</h2>
          <p>Device records from the selected tracking system.</p>
        </div>

        <label className="search-box">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by device, manufacturer, status, or owner"
          />
        </label>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading registered devices" />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Manufacturer</th>
                <th>Category</th>
                <th>Weight</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Lifecycle Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredDevices.map((device) => (
                <tr key={device.deviceId} className={selectedDeviceId === device.deviceId ? "selected-row" : ""}>
                  <td>
                    <button type="button" className="link-button" onClick={() => onSelectDevice(device)}>
                      {device.deviceId}
                    </button>
                  </td>
                  <td>
                    <strong>{device.manufacturer}</strong>
                    <small className="table-subtext">{device.model}</small>
                  </td>
                  <td>{device.category}</td>
                  <td>{formatWeightKg(device.weightKg)}</td>
                  <td>
                    <StatusBadge status={device.status} />
                  </td>
                  <td>{getOwnerLabel(device.currentOwner)}</td>
                  <td>
                    <DeviceActionButtons
                      device={device}
                      onTransferDevice={onTransferDevice}
                      onRecycleDevice={onRecycleDevice}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredDevices.length === 0 && (
            <div className="empty-state">
              <Search size={28} />
              <p>No matching devices were found.</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Renders transfer and recycle actions allowed for the current lifecycle state.
 *
 * @param {object} props Component properties.
 * @param {object} props.device Device record.
 * @param {Function} props.onTransferDevice Transfer callback.
 * @param {Function} props.onRecycleDevice Recycle callback.
 * @returns {JSX.Element} Action button group.
 */
function DeviceActionButtons({ device, onTransferDevice, onRecycleDevice }) {
  const nextOwner = getNextOwner(device.currentOwner);

  if (device.status === "RECYCLED") {
    return <span className="muted">Completed</span>;
  }

  return (
    <div className="row-actions">
      {nextOwner && (
        <button type="button" className="small-button" onClick={() => onTransferDevice(device, nextOwner)}>
          Transfer
        </button>
      )}

      {device.currentOwner === "Org3MSP" && device.status === "IN_RECYCLING" && (
        <button type="button" className="small-button" onClick={() => onRecycleDevice(device)}>
          Recycle
        </button>
      )}
    </div>
  );
}

export default DeviceTable;