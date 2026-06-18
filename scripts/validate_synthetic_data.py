#!/usr/bin/env python3

import json
import shutil
from pathlib import Path
from typing import Any, Dict, Iterable, List

from jsonschema import Draft202012Validator, FormatChecker


PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW_DATA_DIR = PROJECT_ROOT / "data" / "raw"
PROCESSED_DATA_DIR = PROJECT_ROOT / "data" / "processed"
SCHEMA_DIR = PROJECT_ROOT / "data" / "schemas"

DEVICE_SCHEMA_PATH = SCHEMA_DIR / "device.schema.json"
TRANSACTION_SCHEMA_PATH = SCHEMA_DIR / "transaction.schema.json"
USER_SCHEMA_PATH = SCHEMA_DIR / "user.schema.json"

RAW_DEVICE_PATH = RAW_DATA_DIR / "synthetic_devices.json"
RAW_TRANSACTION_PATH = RAW_DATA_DIR / "synthetic_transactions.json"
RAW_USER_PATH = RAW_DATA_DIR / "synthetic_users.json"

VALIDATED_DEVICE_PATH = PROCESSED_DATA_DIR / "validated_devices.json"
VALIDATED_TRANSACTION_PATH = PROCESSED_DATA_DIR / "validated_transactions.json"
VALIDATED_USER_PATH = PROCESSED_DATA_DIR / "validated_users.json"


class SyntheticDataValidator:
    """The validator checks Malaysia-focused synthetic e-waste records against JSON schemas and relationship rules."""

    def __init__(self) -> None:
        """The constructor loads schemas and prepares JSON Schema validators."""
        self.device_schema = self.load_json(DEVICE_SCHEMA_PATH)
        self.transaction_schema = self.load_json(TRANSACTION_SCHEMA_PATH)
        self.user_schema = self.load_json(USER_SCHEMA_PATH)
        self.format_checker = FormatChecker()
        self.device_validator = Draft202012Validator(self.device_schema, format_checker=self.format_checker)
        self.transaction_validator = Draft202012Validator(self.transaction_schema, format_checker=self.format_checker)
        self.user_validator = Draft202012Validator(self.user_schema, format_checker=self.format_checker)

    def validate(self) -> None:
        """The method validates all datasets and writes validated copies when successful."""
        devices = self.load_json(RAW_DEVICE_PATH)
        transactions = self.load_json(RAW_TRANSACTION_PATH)
        users = self.load_json(RAW_USER_PATH)

        self.ensure_list("devices", devices)
        self.ensure_list("transactions", transactions)
        self.ensure_list("users", users)

        self.validate_records("device", devices, self.device_validator)
        self.validate_records("transaction", transactions, self.transaction_validator)
        self.validate_records("user", users, self.user_validator)

        self.validate_unique_field("deviceId", devices, "devices")
        self.validate_unique_field("transactionId", transactions, "transactions")
        self.validate_unique_field("userId", users, "users")
        self.validate_unique_field("email", users, "users")

        self.validate_transaction_relationships(devices, transactions, users)
        self.validate_malaysia_location_consistency(transactions)

        self.copy_validated(RAW_DEVICE_PATH, VALIDATED_DEVICE_PATH)
        self.copy_validated(RAW_TRANSACTION_PATH, VALIDATED_TRANSACTION_PATH)
        self.copy_validated(RAW_USER_PATH, VALIDATED_USER_PATH)

        print(f"Validated {len(devices)} Malaysia-focused devices")
        print(f"Validated {len(transactions)} Malaysia-focused transactions")
        print(f"Validated {len(users)} Malaysia-focused users")
        print(f"Validated files written to {PROCESSED_DATA_DIR}")

    def load_json(self, path: Path) -> Any:
        """The method loads a JSON document from disk and raises a clear error when missing."""
        if not path.exists():
            raise FileNotFoundError(f"Required JSON file was not found: {path}")

        return json.loads(path.read_text(encoding="utf-8"))

    def ensure_list(self, label: str, value: Any) -> None:
        """The method ensures a dataset is represented as a JSON array."""
        if not isinstance(value, list):
            raise TypeError(f"The {label} dataset must be a JSON array")

    def validate_records(
        self,
        label: str,
        records: Iterable[Dict[str, Any]],
        validator: Draft202012Validator,
    ) -> None:
        """The method validates each record in a dataset using the provided schema validator."""
        for index, record in enumerate(records):
            errors = sorted(validator.iter_errors(record), key=lambda error: list(error.path))

            if errors:
                first_error = errors[0]
                location = ".".join(str(part) for part in first_error.path) or "<root>"
                raise ValueError(f"Invalid {label} record at index {index}, field {location}: {first_error.message}")

    def validate_unique_field(self, field_name: str, records: List[Dict[str, Any]], label: str) -> None:
        """The method verifies that a field is unique across all records in a dataset."""
        seen: set[str] = set()

        for record in records:
            value = record[field_name]

            if value in seen:
                raise ValueError(f"Duplicate {field_name} found in {label}: {value}")

            seen.add(value)

    def validate_transaction_relationships(
        self,
        devices: List[Dict[str, Any]],
        transactions: List[Dict[str, Any]],
        users: List[Dict[str, Any]],
    ) -> None:
        """The method verifies cross-file relationships between devices, transactions, and users."""
        device_ids = {device["deviceId"] for device in devices}
        user_ids = {user["userId"] for user in users}
        transactions_by_device: Dict[str, List[Dict[str, Any]]] = {}

        for transaction in transactions:
            device_id = transaction["deviceId"]
            actor_user_id = transaction["actorUserId"]

            if device_id not in device_ids:
                raise ValueError(f"Transaction references unknown deviceId: {device_id}")

            if actor_user_id not in user_ids:
                raise ValueError(f"Transaction references unknown actorUserId: {actor_user_id}")

            transactions_by_device.setdefault(device_id, []).append(transaction)

        for device in devices:
            device_id = device["deviceId"]
            device_transactions = transactions_by_device.get(device_id, [])

            if not device_transactions:
                raise ValueError(f"Device has no transactions: {device_id}")

            ordered_transactions = sorted(device_transactions, key=lambda item: item["timestamp"])
            first_transaction = ordered_transactions[0]
            final_transaction = ordered_transactions[-1]

            if first_transaction["action"] != "CREATED":
                raise ValueError(f"First transaction for {device_id} must be CREATED")

            if final_transaction["toOwner"] != device["currentOwner"]:
                raise ValueError(f"Device {device_id} currentOwner does not match latest transaction")

            if final_transaction["statusAfter"] != device["status"]:
                raise ValueError(f"Device {device_id} status does not match latest transaction")

    def validate_malaysia_location_consistency(self, transactions: List[Dict[str, Any]]) -> None:
        """The method verifies that every transaction location belongs to Malaysia."""
        for transaction in transactions:
            location = transaction["location"]

            if location["country"] != "Malaysia":
                raise ValueError(f"Transaction {transaction['transactionId']} is not located in Malaysia")

    def copy_validated(self, source: Path, destination: Path) -> None:
        """The method copies a validated raw file into the processed data directory."""
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)


def main() -> None:
    """The function coordinates validation for all generated Malaysia-focused synthetic datasets."""
    validator = SyntheticDataValidator()
    validator.validate()


if __name__ == "__main__":
    main()