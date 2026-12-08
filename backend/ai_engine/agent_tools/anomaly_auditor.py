from typing import Any, Dict, List

def run_tiered_anomaly_audit(
    attrs: Dict[str, Any],
    linearity: Dict[str, Any],
    cap_tax: Dict[str, Any],
    neural_mse: float,
    neural_tier: str,
    file_name: str,
) -> List[Dict[str, Any]]:
    """Categorizes every compliance and data-integrity finding strictly as Warning or Critical."""
    findings: List[Dict[str, Any]] = []

    if neural_tier in {"warning", "critical"}:
        findings.append(
            {
                "code": "mindspore_linearity_outlier",
                "severity": neural_tier,
                "message": f"MindSpore autoencoder flagged non-linear operational ratios in {file_name} (MSE={neural_mse:.5f}).",
                "source_file": file_name,
            }
        )

    for chk in linearity.get("checks", []):
        st = chk.get("status")
        if st in {"warning", "critical"}:
            findings.append(
                {
                    "code": chk["check_id"],
                    "severity": st,
                    "message": f"{chk['label']} deviated by {chk['deviation_pct']}% (expected {chk['expected']}, observed {chk['actual']}).",
                    "source_file": file_name,
                }
            )

    if attrs.get("unit_mismatch_detected"):
        findings.append(
            {
                "code": "unit_mismatch",
                "severity": "warning",
                "message": f"Mixed mass/energy units detected in {file_name}; normalized automatically pending human review.",
                "source_file": file_name,
            }
        )

    if attrs.get("scope1_coal_tonnes", 0) > 0 and not attrs.get("lab_calorific_ncv_gj_t"):
        findings.append(
            {
                "code": "missing_lab_calorific_cert",
                "severity": "warning",
                "message": "Coal invoice lacks site-specific Lab Calorific Value (NCV); defaulted to ESDM Tier 2 (18.9 GJ/t).",
                "source_file": file_name,
            }
        )

    uncovered = float(cap_tax.get("uncovered_excess_tco2e", 0.0))
    gross_excess = float(cap_tax.get("gross_excess_tco2e", 0.0))
    if uncovered > 0:
        tax_idr = int(cap_tax.get("estimated_tax_idr", 0))
        findings.append(
            {
                "code": "ptbae_pu_cap_breach",
                "severity": "critical",
                "message": f"Projected PTBAE-PU Cap breach: {uncovered:,.1f} tCO2e uncovered after IDXCarbon offsets (est. Carbon Tax Rp {tax_idr:,} at Rp 30,000/tCO2e).",
                "source_file": file_name,
            }
        )
    elif gross_excess > 0:
        findings.append(
            {
                "code": "cap_exceeded_offset_covered",
                "severity": "warning",
                "message": f"Emissions exceed PTBAE-PU Cap by {gross_excess:,.1f} tCO2e; currently covered by IDXCarbon certificates pending SRN PPI verification.",
                "source_file": file_name,
            }
        )

    return findings
