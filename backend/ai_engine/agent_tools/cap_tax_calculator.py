import json
import os
from typing import Any, Dict, List

FACTORS_PATH = os.path.join(
    os.path.dirname(os.path.dirname(__file__)), "knowledge", "emission_factors_seed.json"
)
with open(FACTORS_PATH, "r", encoding="utf-8") as _f:
    EF_DATA = json.load(_f)

def compute_cap_and_tax(
    attrs: Dict[str, Any],
    doc_id: str,
    sector_id: str = "pltu_batu_bara",
) -> Dict[str, Any]:
    """Calculates Scope 1/2 emissions, PTBAE-PU Cap ceiling, IDXCarbon offset deductions, and UU HPP Rp 30,000/tCO2e tax exposure."""
    period = str(attrs.get("period", "2026-02"))
    sector_cfg = EF_DATA["sectors"].get(sector_id, EF_DATA["sectors"]["pltu_batu_bara"])
    tax_rate = float(EF_DATA["carbon_tax_idr_per_tco2e"])
    idx_price = float(EF_DATA["idxcarbon_avg_price_idr_per_tco2e"])

    entries: List[Dict[str, Any]] = []
    scope1 = 0.0
    scope2 = 0.0

    coal_t = float(attrs.get("scope1_coal_tonnes", 0.0))
    ncv = float(attrs.get("lab_calorific_ncv_gj_t", 18.9))
    if coal_t > 0:
        coal_cfg = EF_DATA["coal_fuels"]["sub_bituminous_coal"]
        tco2e = round((coal_t * ncv * float(coal_cfg["ef_kg_co2_per_gj"])) / 1000.0, 2)
        scope1 += tco2e
        entries.append(
            {
                "period": period,
                "scope": "scope1",
                "category": "coal_combustion",
                "treatment": f"ncv_{ncv:.1f}_gj_t",
                "quantity": coal_t,
                "unit": "tonnes",
                "tco2e": tco2e,
                "avoided_tco2e": 0.0,
                "cost_amount": float(attrs.get("invoice_cost_idr", 0.0)),
                "currency": "IDR",
                "source_doc_id": doc_id,
                "factor_id": "id_esdm_coal_tier2",
                "factor_citation": coal_cfg["citation"],
            }
        )

    hsd_l = float(attrs.get("scope1_fuel_liters", 0.0))
    if hsd_l > 0:
        hsd_cfg = EF_DATA["coal_fuels"]["hsd_diesel_liter"]
        tco2e = round((hsd_l * float(hsd_cfg["ef_kg_co2_per_liter"])) / 1000.0, 2)
        scope1 += tco2e
        entries.append(
            {
                "period": period,
                "scope": "scope1",
                "category": "hsd_diesel",
                "treatment": "combustion",
                "quantity": hsd_l,
                "unit": "L",
                "tco2e": tco2e,
                "avoided_tco2e": 0.0,
                "cost_amount": 0.0,
                "currency": "IDR",
                "source_doc_id": doc_id,
                "factor_id": "id_esdm_hsd",
                "factor_citation": hsd_cfg["citation"],
            }
        )

    grid_mwh = float(attrs.get("scope2_grid_mwh", 0.0))
    if grid_mwh > 0:
        region = str(attrs.get("region", "ID_JAMALI"))
        grid_cfg = EF_DATA["indonesia_grid_tco2e_per_mwh"].get(
            region, EF_DATA["indonesia_grid_tco2e_per_mwh"]["ID_JAMALI"]
        )
        tco2e = round(grid_mwh * float(grid_cfg["ef"]), 2)
        scope2 += tco2e
        entries.append(
            {
                "period": period,
                "scope": "scope2",
                "category": f"grid_{region.lower()}",
                "treatment": "purchased_electricity",
                "quantity": grid_mwh,
                "unit": "MWh",
                "tco2e": tco2e,
                "avoided_tco2e": 0.0,
                "cost_amount": 0.0,
                "currency": "IDR",
                "source_doc_id": doc_id,
                "factor_id": f"esdm_grid_{region.lower()}",
                "factor_citation": grid_cfg["citation"],
            }
        )

    output_mwh = float(attrs.get("power_output_mwh", 0.0))
    cap_tco2e = float(attrs.get("ptbae_pu_cap_tco2e", 0.0))
    if cap_tco2e == 0.0 and output_mwh > 0:
        cap_tco2e = round(output_mwh * float(sector_cfg["cap_intensity_tco2e_per_unit"]), 2)

    offset_tco2e = float(attrs.get("idxcarbon_offset_tco2e", 0.0))
    total_emissions = round(scope1 + scope2, 2)
    gross_excess = round(max(0.0, total_emissions - cap_tco2e), 2) if cap_tco2e > 0 else 0.0
    uncovered_excess = round(max(0.0, gross_excess - offset_tco2e), 2)
    estimated_tax_idr = round(uncovered_excess * tax_rate, 0)
    offset_buy_cost_idr = round(uncovered_excess * idx_price, 0)
    potential_savings_idr = max(0.0, estimated_tax_idr - offset_buy_cost_idr)

    return {
        "sector_id": sector_id,
        "sector_name": sector_cfg["name"],
        "sector_tier": sector_cfg["tier"],
        "cap_intensity": sector_cfg["cap_intensity_tco2e_per_unit"],
        "scope1_tco2e": round(scope1, 2),
        "scope2_tco2e": round(scope2, 2),
        "total_tco2e": total_emissions,
        "ptbae_pu_cap_tco2e": round(cap_tco2e, 2),
        "idxcarbon_offset_tco2e": round(offset_tco2e, 2),
        "gross_excess_tco2e": gross_excess,
        "uncovered_excess_tco2e": uncovered_excess,
        "carbon_tax_rate_idr": int(tax_rate),
        "estimated_tax_idr": int(estimated_tax_idr),
        "idxcarbon_offset_cost_idr": int(offset_buy_cost_idr),
        "offset_vs_tax_savings_idr": int(potential_savings_idr),
        "entries": entries,
    }
