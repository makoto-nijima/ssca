import json
import os
from typing import Any, Dict, List, Optional

KNOWLEDGE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "knowledge")

class CarbonCalculator:
    def __init__(self):
        with open(os.path.join(KNOWLEDGE_DIR, "emission_factors_seed.json"), "r", encoding="utf-8") as f:
            self.factors: List[Dict[str, Any]] = json.load(f)

    def _find_factor(self, scope: str, category: str, treatment: Optional[str] = None, region: Optional[str] = None) -> Dict[str, Any]:
        for f in self.factors:
            if f["scope"] == scope and f["category"] == category:
                if region and f["region"] == region:
                    return f
                if treatment and f["treatment"] == treatment:
                    return f
        for f in self.factors:
            if f["scope"] == scope and f["category"] == category:
                return f
        return {
            "id": "ef_fallback",
            "kg_co2e_per_unit": 0.467,
            "unit": "kg",
            "source_citation": "UK DEFRA 2025 Commercial & Industrial Default",
        }

    def calculate_from_attributes(self, attrs: Dict[str, Any], doc_id: str) -> List[Dict[str, Any]]:
        entries: List[Dict[str, Any]] = []
        period = str(attrs.get("period") or "2026-03")
        region = str(attrs.get("region") or "ID_JAMALI")
        cost = float(attrs.get("vendor_waste_invoice_cost") or 0.0)
        currency = str(attrs.get("currency") or "IDR")

        if attrs.get("scope1_fuel_liters"):
            liters = float(attrs["scope1_fuel_liters"])
            fuel_type = str(attrs.get("fuel_type") or "diesel")
            ef = self._find_factor("scope1", fuel_type, "combustion")
            tco2e = round((liters * float(ef["kg_co2e_per_unit"])) / 1000.0, 4)
            entries.append({
                "period": period,
                "scope": "scope1",
                "category": fuel_type,
                "treatment": "combustion",
                "quantity": liters,
                "unit": "L",
                "tco2e": tco2e,
                "avoided_tco2e": 0.0,
                "cost_amount": cost if not attrs.get("waste_weighing_kg") else 0.0,
                "currency": currency,
                "source_doc_id": doc_id,
                "factor_id": ef["id"],
                "factor_citation": ef["source_citation"],
            })

        if attrs.get("scope2_electricity_kwh"):
            kwh = float(attrs["scope2_electricity_kwh"])
            ef = self._find_factor("scope2", "electricity", region=region)
            tco2e = round((kwh * float(ef["kg_co2e_per_unit"])) / 1000.0, 4)
            entries.append({
                "period": period,
                "scope": "scope2",
                "category": f"electricity_{region.lower()}",
                "treatment": "grid",
                "quantity": kwh,
                "unit": "kWh",
                "tco2e": tco2e,
                "avoided_tco2e": 0.0,
                "cost_amount": cost if not attrs.get("waste_weighing_kg") else 0.0,
                "currency": currency,
                "source_doc_id": doc_id,
                "factor_id": ef["id"],
                "factor_citation": ef["source_citation"],
            })

        if attrs.get("waste_weighing_kg"):
            kg = float(attrs["waste_weighing_kg"])
            wtype = str(attrs.get("waste_type") or "mixed_industrial")
            treatment = str(attrs.get("waste_treatment_method") or "landfill")
            ef = self._find_factor("scope3_waste", wtype, treatment=treatment)
            tco2e = round((kg * float(ef["kg_co2e_per_unit"])) / 1000.0, 4)

            avoided = 0.0
            if treatment in {"recycling", "composting"}:
                baseline_ef = self._find_factor("scope3_waste", wtype, treatment="landfill")
                avoided = round(max(0.0, (kg * (float(baseline_ef["kg_co2e_per_unit"]) - float(ef["kg_co2e_per_unit"]))) / 1000.0), 4)

            entries.append({
                "period": period,
                "scope": "scope3_waste",
                "category": wtype,
                "treatment": treatment,
                "quantity": kg,
                "unit": "kg",
                "tco2e": tco2e,
                "avoided_tco2e": avoided,
                "cost_amount": cost,
                "currency": currency,
                "source_doc_id": doc_id,
                "factor_id": ef["id"],
                "factor_citation": ef["source_citation"],
            })

        return entries

    def summarize_ledger(self, ledger: List[Dict[str, Any]]) -> Dict[str, Any]:
        s1 = round(sum(float(x.get("tco2e", 0)) for x in ledger if x.get("scope") == "scope1"), 4)
        s2 = round(sum(float(x.get("tco2e", 0)) for x in ledger if x.get("scope") == "scope2"), 4)
        s3 = round(sum(float(x.get("tco2e", 0)) for x in ledger if x.get("scope") == "scope3_waste"), 4)
        avoided = round(sum(float(x.get("avoided_tco2e", 0)) for x in ledger), 4)
        total_waste_kg = sum(float(x.get("quantity", 0)) for x in ledger if x.get("scope") == "scope3_waste")
        diverted_kg = sum(
            float(x.get("quantity", 0))
            for x in ledger
            if x.get("scope") == "scope3_waste" and x.get("treatment") in {"recycling", "composting"}
        )
        diversion_pct = round((diverted_kg / total_waste_kg) * 100.0, 1) if total_waste_kg > 0 else 0.0
        waste_cost = round(sum(float(x.get("cost_amount", 0)) for x in ledger if x.get("scope") == "scope3_waste"), 2)

        return {
            "total_tco2e": round(s1 + s2 + s3, 4),
            "scope1_tco2e": s1,
            "scope2_tco2e": s2,
            "scope3_waste_tco2e": s3,
            "avoided_tco2e": avoided,
            "total_waste_kg": round(total_waste_kg, 1),
            "diverted_waste_kg": round(diverted_kg, 1),
            "waste_diversion_pct": diversion_pct,
            "waste_cost_total": waste_cost,
        }
