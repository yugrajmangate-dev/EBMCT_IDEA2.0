import json
import os
import random
import time
from pathlib import Path
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import firebase_admin
import google.generativeai as genai
from dotenv import load_dotenv
from firebase_admin import credentials, firestore
from google.cloud.firestore_v1 import SERVER_TIMESTAMP
from google.cloud.firestore_v1.client import Client as FirestoreClient


VENDORS = [
    {"id": "techcorp-cloud", "name": "TechCorp Cloud", "baseSla": 99.95},
    {"id": "global-logistics", "name": "Global Logistics", "baseSla": 99.7},
    {"id": "finserve-apis", "name": "FinServe APIs", "baseSla": 99.9},
]

MOCK_DATA = {
    "techcorp-cloud": {
        "news": [
            "TechCorp Cloud reports elevated latency in APAC region during peak hours.",
            "Independent researchers flagged a misconfiguration in a TechCorp staging bucket.",
            "TechCorp Cloud announces emergency maintenance window for identity services.",
        ],
        "uptime": 99.31,
    },
    "global-logistics": {
        "news": [
            "Global Logistics hit by a week-long labor dispute affecting shipment SLAs.",
            "Customs data sync delays reported across two major ports used by Global Logistics.",
            "Global Logistics issued a statement on temporary route disruptions in EU corridors.",
        ],
        "uptime": 98.9,
    },
    "finserve-apis": {
        "news": [
            "FinServe APIs completed SOC 2 recertification with minor remediation actions.",
            "A major client noted short-lived webhook delivery failures from FinServe APIs.",
            "FinServe APIs rolled out a patched auth gateway after failed login spikes.",
        ],
        "uptime": 99.62,
    },
}


def initialize_firestore() -> FirestoreClient:
    base_dir = Path(__file__).resolve().parent
    env_path = base_dir / ".env"
    load_dotenv(dotenv_path=env_path)

    credentials_path = os.getenv("FIREBASE_CREDENTIALS_PATH")
    project_id = os.getenv("FIRESTORE_PROJECT_ID")
    database_id = os.getenv("FIRESTORE_DATABASE_ID", "(default)")

    if not credentials_path:
        raise ValueError("Missing FIREBASE_CREDENTIALS_PATH in environment.")
    if not project_id:
        raise ValueError("Missing FIRESTORE_PROJECT_ID in environment.")
    credentials_file = Path(credentials_path)
    if not credentials_file.is_absolute():
        credentials_file = base_dir / credentials_file

    if not credentials_file.exists():
        raise FileNotFoundError(
            f"Firebase service account file not found at: {credentials_file}"
        )

    try:
        cred = credentials.Certificate(str(credentials_file))
        firebase_admin.initialize_app(cred, {"projectId": project_id})
    except ValueError:
        # App already initialized in this process.
        pass

    print(
        f"[BOOT] Firestore initialized for project: {project_id}, database: {database_id}"
    )
    return firestore.client(database_id=database_id)


def initialize_gemini() -> genai.GenerativeModel:
    api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    model_name = os.getenv("GOOGLE_MODEL", "gemini-1.5-flash")

    if not api_key:
        raise ValueError("Missing GOOGLE_API_KEY or GEMINI_API_KEY in environment.")

    genai.configure(api_key=api_key)
    print(f"[BOOT] Gemini model configured: {model_name}")
    return genai.GenerativeModel(model_name)


def fetch_mock_vendor_data(vendor_id: str) -> Dict[str, Any]:
    vendor_data = MOCK_DATA.get(vendor_id)
    if not vendor_data:
        raise ValueError(f"Unsupported vendor_id: {vendor_id}")

    news = vendor_data["news"][:]
    random.shuffle(news)
    return {
        "news_headlines": news,
        "sla_uptime": vendor_data["uptime"] + random.uniform(-0.25, 0.2),
    }


def _safe_parse_json(response_text: str) -> Optional[Dict[str, Any]]:
    cleaned = response_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.replace("```json", "").replace("```", "").strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return None


def evaluate_risk_with_llm(
    model: genai.GenerativeModel, vendor_name: str, news_headlines: List[str]
) -> Dict[str, Any]:
    prompt = f"""
You are a vendor risk analyst for a bank.
Given this vendor and its recent headlines, return ONLY JSON with this exact shape:
{{"risk_score": <number 1-100>, "justification": "<one sentence>"}}

Vendor: {vendor_name}
Headlines:
- {news_headlines[0]}
- {news_headlines[1]}
- {news_headlines[2]}
""".strip()

    print(f"[AI] Evaluating risk for {vendor_name}...")
    text = ""
    try:
        response = model.generate_content(prompt)
        text = response.text if response and response.text else ""
    except Exception as exc:
        print(f"[AI] Warning: Model request failed for {vendor_name}: {exc}")

    parsed = _safe_parse_json(text)
    if parsed and isinstance(parsed.get("risk_score"), (int, float)):
        score = max(1, min(100, int(parsed["risk_score"])))
        justification = str(parsed.get("justification", "No justification provided.")).strip()
        return {"risk_score": score, "justification": justification}

    print("[AI] Warning: Could not parse model JSON. Falling back to deterministic heuristic.")
    fallback_score = min(100, max(1, 35 + len(" ".join(news_headlines)) % 50))
    return {
        "risk_score": fallback_score,
        "justification": "Risk elevated due to recent operational and security instability indicators.",
    }


def status_from_score(score: int) -> str:
    if score >= 70:
        return "Critical"
    if score >= 40:
        return "Warning"
    return "Safe"


def process_vendors_once(db: FirestoreClient, model: genai.GenerativeModel) -> None:
    print("\n[LOOP] Starting vendor risk evaluation cycle...")

    for vendor in VENDORS:
        vendor_id = vendor["id"]
        vendor_name = vendor["name"]
        base_sla = vendor["baseSla"]

        mock_data = fetch_mock_vendor_data(vendor_id)
        headlines = mock_data["news_headlines"]
        uptime = round(mock_data["sla_uptime"], 2)

        print(f"\n[DATA] Vendor: {vendor_name}")
        print(f"[DATA] Base SLA: {base_sla}% | Current observed uptime: {uptime}%")
        for i, headline in enumerate(headlines, start=1):
            print(f"[DATA] Headline {i}: {headline}")

        ai_result = evaluate_risk_with_llm(model, vendor_name, headlines)
        risk_score = ai_result["risk_score"]
        justification = ai_result["justification"]
        vendor_status = status_from_score(risk_score)

        print(f"[AI] Score={risk_score} Status={vendor_status}")
        print(f"[AI] Justification: {justification}")

        vendor_doc = {
            "id": vendor_id,
            "name": vendor_name,
            "baseSla": base_sla,
            "currentRiskScore": risk_score,
            "status": vendor_status,
            "lastEvaluatedAt": SERVER_TIMESTAMP,
        }

        db.collection("vendors").document(vendor_id).set(vendor_doc, merge=True)
        print(f"[DB] Upserted vendors/{vendor_id}")

        if risk_score > 40:
            event_payload = {
                "vendorId": vendor_id,
                "type": "OSINT" if risk_score >= 60 else "SLA",
                "severity": risk_score,
                "description": justification,
                "timestamp": SERVER_TIMESTAMP,
                "createdAtIso": datetime.now(timezone.utc).isoformat(),
            }
            db.collection("risk_events").add(event_payload)
            print(f"[DB] Added risk event for {vendor_name} (severity={risk_score})")
        else:
            print(f"[DB] No alert created for {vendor_name}; score <= 40")

    print("[LOOP] Cycle complete.\n")


def main() -> None:
    db = initialize_firestore()
    model = initialize_gemini()

    interval_seconds = int(os.getenv("ENGINE_LOOP_INTERVAL_SECONDS", "0"))
    if interval_seconds <= 0:
        process_vendors_once(db, model)
        return

    print(f"[BOOT] Continuous mode enabled. Interval={interval_seconds}s")
    while True:
        process_vendors_once(db, model)
        time.sleep(interval_seconds)


if __name__ == "__main__":
    main()
