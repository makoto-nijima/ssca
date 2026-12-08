from typing import Any, Dict, List

def verify_data_linearity(
    attrs: Dict[str, Any],
    prior_docs: List[Dict[str, Any]],
    sector_cfg: Dict[str, Any],
) -> Dict[str, Any]:
    """Checks physical and mathematical linearity between fuel input, calorific value, output, and CEMS emissions."""
    coal_t = float(attrs.get("scope1_coal_tonnes", 0.0))
    ncv = float(attrs.get("lab_calorific_ncv_gj_t", 18.9))
    output_mwh = float(attrs.get("power_output_mwh", 0.0))
    cems_tco2e = float(attrs.get("cems_verified_tco2e", 0.0))

    for d in reversed(prior_docs):
        ext = d.get("extracted_json") or {}
        if coal_t == 0.0 and ext.get("scope1_coal_tonnes"):
            coal_t = float(ext["scope1_coal_tonnes"])
        if attrs.get("lab_calorific_ncv_gj_t") is None and ext.get("lab_calorific_ncv_gj_t"):
            ncv = float(ext["lab_calorific_ncv_gj_t"])
        if output_mwh == 0.0 and ext.get("power_output_mwh"):
            output_mwh = float(ext["power_output_mwh"])
        if cems_tco2e == 0.0 and ext.get("cems_verified_tco2e"):
            cems_tco2e = float(ext["cems_verified_tco2e"])

    expected_coal_per_mwh = float(sector_cfg.get("expected_coal_tonnes_per_mwh", 0.52))
    ef_kg_co2_per_gj = 96.1
    stoich_tco2e = (coal_t * ncv * ef_kg_co2_per_gj) / 1000.0 if coal_t > 0 else 0.0

    checks: List[Dict[str, Any]] = []
    deviation_pct = 0.0
    linearity_score = 1.0

    if coal_t > 0 and output_mwh > 0 and expected_coal_per_mwh > 0:
        actual_ratio = coal_t / output_mwh
        ratio_dev = abs(actual_ratio - expected_coal_per_mwh) / expected_coal_per_mwh * 100.0
        deviation_pct = max(deviation_pct, ratio_dev)
        status = "critical" if ratio_dev > 20.0 else ("warning" if ratio_dev > 10.0 else "pass")
        checks.append(
            {
                "check_id": "fuel_to_output_linearity",
                "label": "Fuel Input vs Power/Production Output Linearity",
                "expected": f"{expected_coal_per_mwh:.2f} t/MWh",
                "actual": f"{actual_ratio:.3f} t/MWh",
                "deviation_pct": round(ratio_dev, 2),
                "status": status,
            }
        )
        linearity_score = max(0.2, 1.0 - (ratio_dev / 100.0))

    if stoich_tco2e > 0 and cems_tco2e > 0:
        cems_dev = abs(cems_tco2e - stoich_tco2e) / max(stoich_tco2e, 1.0) * 100.0
        deviation_pct = max(deviation_pct, cems_dev)
        status = "critical" if cems_dev > 15.0 else ("warning" if cems_dev > 7.5 else "pass")
        checks.append(
            {
                "check_id": "stoichiometric_vs_cems",
                "label": "Stoichiometric Coal NCV vs CEMS Stack Log",
                "expected": f"{stoich_tco2e:,.1f} tCO2e",
                "actual": f"{cems_tco2e:,.1f} tCO2e",
                "deviation_pct": round(cems_dev, 2),
                "status": status,
            }
        )
        linearity_score = min(linearity_score, max(0.15, 1.0 - (cems_dev / 100.0)))

    if ncv < 10.0 or ncv > 32.0:
        checks.append(
            {
                "check_id": "ncv_physical_bounds",
                "label": "Calorific Value (NCV) Physical Bounds",
                "expected": "11.5 - 28.0 GJ/tonne",
                "actual": f"{ncv:.2f} GJ/tonne",
                "deviation_pct": 100.0,
                "status": "critical",
            }
        )
        linearity_score = min(linearity_score, 0.3)

    return {
        "linearity_score": round(linearity_score, 3),
        "max_deviation_pct": round(deviation_pct, 2),
        "stoichiometric_tco2e": round(stoich_tco2e, 2),
        "cems_tco2e": round(cems_tco2e, 2),
        "checks": checks,
    }
