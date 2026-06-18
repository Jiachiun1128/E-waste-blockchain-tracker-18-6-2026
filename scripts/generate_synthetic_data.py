#!/usr/bin/env python3

import hashlib
import json
import os
import random
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Tuple


PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW_DATA_DIR = PROJECT_ROOT / "data" / "raw"
DEVICE_OUTPUT_PATH = RAW_DATA_DIR / "synthetic_devices.json"
TRANSACTION_OUTPUT_PATH = RAW_DATA_DIR / "synthetic_transactions.json"
USER_OUTPUT_PATH = RAW_DATA_DIR / "synthetic_users.json"

DEFAULT_DEVICE_COUNT = int(os.getenv("SYNTHETIC_DEVICE_COUNT", "150"))
RANDOM_SEED = int(os.getenv("SYNTHETIC_RANDOM_SEED", "20260428"))

CATEGORIES = [
    "Temperature Exchange Equipment",
    "Screens and Monitors",
    "Lamps",
    "Large Equipment",
    "Small Equipment",
    "Small IT and Telecommunication Equipment",
]

MANUFACTURERS = [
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
    "ASUS",
]

MODELS_BY_MANUFACTURER = {
    "Apple": ["MacBook Air", "iPad Pro", "iPhone 13", "iMac"],
    "Samsung": ["Galaxy Tab S8", "Galaxy A54", "Odyssey Monitor", "EcoBubble Washer"],
    "Sony": ["Bravia TV", "PlayStation Console", "WH Headset", "Alpha Camera"],
    "Panasonic": ["Viera TV", "Inverter Refrigerator", "Lumix Camera", "Eco Washing Machine"],
    "Dell": ["Latitude Laptop", "OptiPlex Desktop", "UltraSharp Monitor", "PowerEdge Compact"],
    "HP": ["EliteBook Laptop", "ProDesk Desktop", "LaserJet Printer", "Z Display"],
    "Lenovo": ["ThinkPad Laptop", "IdeaCentre Desktop", "Yoga Tablet", "ThinkVision Monitor"],
    "Huawei": ["MatePad", "MateBook", "WiFi Router", "P Series Phone"],
    "LG": ["OLED TV", "Gram Laptop", "Dual Inverter Refrigerator", "UltraGear Monitor"],
    "Microsoft": ["Surface Laptop", "Surface Pro", "Xbox Console", "Surface Studio"],
    "Philips": ["LED Lamp", "Smart Monitor", "Air Purifier", "Electric Shaver"],
    "Canon": ["PIXMA Printer", "EOS Camera", "ImageClass Printer", "Scanner"],
    "Epson": ["EcoTank Printer", "Projector", "WorkForce Printer", "Document Scanner"],
    "Acer": ["Aspire Laptop", "Predator Monitor", "Swift Laptop", "Veriton Desktop"],
    "ASUS": ["ZenBook Laptop", "ROG Monitor", "VivoBook Laptop", "ExpertCenter Desktop"],
}

HAZARDOUS_MATERIALS = [
    "Lead",
    "Mercury",
    "Cadmium",
    "Chromium",
    "Brominated Flame Retardants",
    "Lithium Battery",
    "Nickel",
    "Copper",
]

COMPLIANCE_REGIONS = [
    "Malaysia-DOE",
    "Malaysia-Scheduled-Waste",
    "Malaysia-E-Waste",
    "Malaysia-ESG",
    "ASEAN-E-Waste",
]

EMAIL_DOMAINS = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "proton.me"]

MALAYSIAN_NAMES = [
    ("Aiman Hakim", "aiman.hakim"),
    ("Nur Aisyah", "nur.aisyah"),
    ("Farah Nadia", "farah.nadia"),
    ("Muhammad Danish", "muhammad.danish"),
    ("Lim Wei Ming", "lim.weiming"),
    ("Tan Mei Ling", "tan.meiling"),
    ("Chong Kai Jun", "chong.kaijun"),
    ("Siti Amirah", "siti.amirah"),
    ("Raj Kumar", "raj.kumar"),
    ("Priya Nair", "priya.nair"),
    ("Arun Selvam", "arun.selvam"),
    ("Nurul Izzati", "nurul.izzati"),
]

ORGANIZATIONS = [
    {
        "msp": "Org1MSP",
        "name": "Malaysia Producer Consortium",
        "role": "PRODUCER",
        "facility": "Kuala Lumpur Producer Registration Hub",
    },
    {
        "msp": "Org2MSP",
        "name": "Klang Valley Collection Centre",
        "role": "COLLECTOR",
        "facility": "Shah Alam E-Waste Collection Centre",
    },
    {
        "msp": "Org3MSP",
        "name": "Penang Certified Recycling Facility",
        "role": "RECYCLER",
        "facility": "Bayan Lepas Certified Recycling Plant",
    },
    {
        "msp": "Org4MSP",
        "name": "Malaysia Environmental Audit Authority",
        "role": "AUDITOR",
        "facility": "Putrajaya Environmental Audit Office",
    },
]

LOCATIONS_BY_MSP = {
    "Org1MSP": {
        "country": "Malaysia",
        "state": "Kuala Lumpur",
        "city": "Kuala Lumpur",
        "facility": "Kuala Lumpur Producer Registration Hub",
    },
    "Org2MSP": {
        "country": "Malaysia",
        "state": "Selangor",
        "city": "Shah Alam",
        "facility": "Shah Alam E-Waste Collection Centre",
    },
    "Org3MSP": {
        "country": "Malaysia",
        "state": "Penang",
        "city": "Bayan Lepas",
        "facility": "Bayan Lepas Certified Recycling Plant",
    },
    "Org4MSP": {
        "country": "Malaysia",
        "state": "Putrajaya",
        "city": "Putrajaya",
        "facility": "Putrajaya Environmental Audit Office",
    },
}


class SyntheticDataGenerator:
    """The generator creates deterministic Malaysia-focused synthetic e-waste devices, users, and transactions."""

    def __init__(self, device_count: int, random_seed: int) -> None:
        """The constructor stores generation settings and initializes the pseudo-random source."""
        self.device_count = device_count
        self.random_seed = random_seed
        self.random = random.Random(random_seed)
        self.generated_device_ids: set[str] = set()
        self.generated_user_ids: set[str] = set()
        self.generated_transaction_ids: set[str] = set()
        self.used_email_addresses: set[str] = set()

    def generate(self) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], List[Dict[str, Any]]]:
        """The method generates users first, then devices, then lifecycle transactions."""
        users = self.generate_users()
        devices: List[Dict[str, Any]] = []
        transactions: List[Dict[str, Any]] = []

        for index in range(self.device_count):
            device, device_transactions = self.generate_device_with_transactions(index, users)
            devices.append(device)
            transactions.extend(device_transactions)

        return devices, transactions, users

    def generate_users(self) -> List[Dict[str, Any]]:
        """The method generates active Malaysian stakeholder users for all participating organizations."""
        created_at = self.now_iso()
        users: List[Dict[str, Any]] = []
        name_index = 0

        for organization in ORGANIZATIONS:
            for user_index in range(1, 4):
                full_name, email_base = MALAYSIAN_NAMES[name_index % len(MALAYSIAN_NAMES)]
                user_id = self.unique_identifier("USR", 8, self.generated_user_ids)
                role = organization["role"]
                email = self.unique_email(email_base, user_index)

                users.append(
                    {
                        "userId": user_id,
                        "fullName": full_name,
                        "email": email,
                        "organizationMsp": organization["msp"],
                        "organizationName": organization["name"],
                        "role": role,
                        "isActive": True,
                        "createdAt": created_at,
                    }
                )

                name_index += 1

        return users

    def generate_device_with_transactions(
        self,
        index: int,
        users: List[Dict[str, Any]],
    ) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
        """The method generates one Malaysia-focused device and its complete simulated custody history."""
        device_id = self.unique_identifier("DEV", 8, self.generated_device_ids)
        category = self.random.choice(CATEGORIES)
        manufacturer = self.random.choice(MANUFACTURERS)
        model = self.random.choice(MODELS_BY_MANUFACTURER[manufacturer])
        serial_number = f"SN-{secrets.token_hex(6).upper()}"
        production_date = self.random_past_date(30, 1460)
        created_at_dt = datetime.combine(production_date, datetime.min.time(), tzinfo=timezone.utc) + timedelta(days=1)
        lifecycle_length = self.random.choice([2, 3, 4])
        lifecycle = self.lifecycle_for_length(lifecycle_length)
        transactions = self.generate_transactions_for_device(device_id, lifecycle, users, created_at_dt)

        final_step = lifecycle[-1]
        updated_at = transactions[-1]["timestamp"]

        device = {
            "deviceId": device_id,
            "category": category,
            "manufacturer": manufacturer,
            "model": model,
            "serialNumber": serial_number,
            "weightKg": self.weight_for_category(category),
            "productionDate": production_date.isoformat(),
            "currentOwner": final_step["owner"],
            "status": final_step["status"],
            "qrCode": f"QR-{device_id}",
            "nfcTagId": f"NFC-{secrets.token_hex(7).upper()}",
            "hazardousMaterials": self.hazardous_materials_for_category(category),
            "complianceRegion": self.random.choice(COMPLIANCE_REGIONS),
            "createdAt": created_at_dt.isoformat().replace("+00:00", "Z"),
            "updatedAt": updated_at,
            "metadata": {
                "source": "malaysia-synthetic-generator",
                "batchId": f"MY-BATCH-{datetime.now(timezone.utc).strftime('%Y%m%d')}",
                "dataQualityScore": round(self.random.uniform(0.88, 0.99), 2),
            },
        }

        return device, transactions

    def generate_transactions_for_device(
        self,
        device_id: str,
        lifecycle: List[Dict[str, str]],
        users: List[Dict[str, Any]],
        start_time: datetime,
    ) -> List[Dict[str, Any]]:
        """The method builds chronological Malaysian custody transactions for a device lifecycle."""
        transactions: List[Dict[str, Any]] = []

        previous_owner = "SYSTEM"
        previous_status = "NONE"
        current_time = start_time

        for step_index, step in enumerate(lifecycle):
            current_time += timedelta(days=self.random.randint(1, 21), hours=self.random.randint(1, 12))
            action = "CREATED" if step_index == 0 else "RECYCLED" if step["status"] == "RECYCLED" else "TRANSFERRED"
            actor_user = self.select_user_for_msp(users, step["owner"])
            transaction_id = self.unique_identifier("TX", 12, self.generated_transaction_ids)
            timestamp = current_time.isoformat().replace("+00:00", "Z")
            evidence_payload = {
                "transactionId": transaction_id,
                "deviceId": device_id,
                "action": action,
                "fromOwner": previous_owner,
                "toOwner": step["owner"],
                "timestamp": timestamp,
                "country": "Malaysia",
            }

            transactions.append(
                {
                    "transactionId": transaction_id,
                    "deviceId": device_id,
                    "action": action,
                    "fromOwner": previous_owner,
                    "toOwner": step["owner"],
                    "statusBefore": previous_status,
                    "statusAfter": step["status"],
                    "timestamp": timestamp,
                    "actorUserId": actor_user["userId"],
                    "location": LOCATIONS_BY_MSP[step["owner"]],
                    "evidenceHash": self.sha256_json(evidence_payload),
                    "notes": self.transaction_note(action, previous_owner, step["owner"]),
                }
            )

            previous_owner = step["owner"]
            previous_status = step["status"]

        return transactions

    def lifecycle_for_length(self, lifecycle_length: int) -> List[Dict[str, str]]:
        """The method returns a valid custody lifecycle for the Malaysia e-waste tracking scenario."""
        base_lifecycle = [
            {"owner": "Org1MSP", "status": "MANUFACTURED"},
            {"owner": "Org2MSP", "status": "IN_COLLECTION"},
            {"owner": "Org3MSP", "status": "IN_RECYCLING"},
            {"owner": "Org3MSP", "status": "RECYCLED"},
        ]

        return base_lifecycle[:lifecycle_length]

    def select_user_for_msp(self, users: List[Dict[str, Any]], organization_msp: str) -> Dict[str, Any]:
        """The method selects an active synthetic user belonging to the requested organization."""
        candidates = [user for user in users if user["organizationMsp"] == organization_msp and user["isActive"]]

        if not candidates:
            raise ValueError(f"No active user exists for organization {organization_msp}")

        return self.random.choice(candidates)

    def hazardous_materials_for_category(self, category: str) -> List[str]:
        """The method assigns plausible hazardous or recoverable materials based on the device category."""
        if category == "Lamps":
            return ["Mercury"]

        if category == "Small IT and Telecommunication Equipment":
            return self.random.sample(["Lead", "Lithium Battery", "Copper"], 2)

        if category == "Screens and Monitors":
            return self.random.sample(["Lead", "Mercury", "Brominated Flame Retardants"], 2)

        if category == "Temperature Exchange Equipment":
            return self.random.sample(["Copper", "Chromium", "Brominated Flame Retardants"], 2)

        if self.random.random() < 0.12:
            return ["None"]

        return self.random.sample(HAZARDOUS_MATERIALS, self.random.randint(1, 3))

    def weight_for_category(self, category: str) -> float:
        """The method generates a realistic weight range for each e-waste category."""
        ranges = {
            "Temperature Exchange Equipment": (15.0, 120.0),
            "Screens and Monitors": (2.0, 25.0),
            "Lamps": (0.05, 2.0),
            "Large Equipment": (20.0, 180.0),
            "Small Equipment": (0.2, 8.0),
            "Small IT and Telecommunication Equipment": (0.1, 5.0),
        }

        minimum, maximum = ranges[category]
        return round(self.random.uniform(minimum, maximum), 2)

    def random_past_date(self, minimum_days: int, maximum_days: int) -> datetime.date:
        """The method returns a date within the requested historical range."""
        days_ago = self.random.randint(minimum_days, maximum_days)
        return (datetime.now(timezone.utc) - timedelta(days=days_ago)).date()

    def transaction_note(self, action: str, from_owner: str, to_owner: str) -> str:
        """The method creates a clear human-readable note for a Malaysia custody transaction."""
        if action == "CREATED":
            return f"Device was registered in Malaysia by {to_owner}."

        if action == "RECYCLED":
            return f"Device was marked as recycled at the certified Malaysia recycling facility operated by {to_owner}."

        return f"Device custody was transferred in Malaysia from {from_owner} to {to_owner}."

    def unique_identifier(self, prefix: str, length: int, registry: set[str]) -> str:
        """The method creates a unique identifier with a stable prefix and random suffix."""
        while True:
            identifier = f"{prefix}_{secrets.token_hex(length // 2).upper()}"

            if identifier not in registry:
                registry.add(identifier)
                return identifier

    def unique_email(self, email_base: str, user_index: int) -> str:
        """The method creates a unique synthetic email address using common public email providers."""
        while True:
            year_suffix = self.random.randint(2024, 2026)
            domain = self.random.choice(EMAIL_DOMAINS)
            email = f"{email_base}.{user_index}.{year_suffix}@{domain}"

            if email not in self.used_email_addresses:
                self.used_email_addresses.add(email)
                return email

    def sha256_json(self, payload: Dict[str, Any]) -> str:
        """The method returns a SHA-256 hash for a canonical JSON payload."""
        encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
        return hashlib.sha256(encoded).hexdigest()

    def now_iso(self) -> str:
        """The method returns the current UTC timestamp in ISO-8601 format."""
        return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def write_json(path: Path, records: List[Dict[str, Any]]) -> None:
    """The function writes a list of records to a formatted JSON file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(records, indent=2), encoding="utf-8")


def main() -> None:
    """The function coordinates synthetic Malaysia-focused data generation and file output."""
    generator = SyntheticDataGenerator(DEFAULT_DEVICE_COUNT, RANDOM_SEED)
    devices, transactions, users = generator.generate()

    write_json(DEVICE_OUTPUT_PATH, devices)
    write_json(TRANSACTION_OUTPUT_PATH, transactions)
    write_json(USER_OUTPUT_PATH, users)

    print(f"Generated {len(devices)} Malaysia-focused devices at {DEVICE_OUTPUT_PATH}")
    print(f"Generated {len(transactions)} Malaysia-focused transactions at {TRANSACTION_OUTPUT_PATH}")
    print(f"Generated {len(users)} Malaysia-focused users at {USER_OUTPUT_PATH}")


if __name__ == "__main__":
    main()