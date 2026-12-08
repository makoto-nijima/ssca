import os
import re
from typing import Any, Dict, List

def _parse_number(raw: str) -> float:
    cleaned = raw.strip().replace(" ", "")
    if re.match(r"^\d{1,3}(\.\d{3})+(,\d+)?$", cleaned):
        cleaned = cleaned.replace(".", "").replace(",", ".")
    elif re.match(r"^\d{1,3}(,\d{3})+(\.\d+)?$", cleaned):
        cleaned = cleaned.replace(",", "")
    else:
        cleaned = cleaned.replace(",", ".")
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

def normalize_sme_attributes(text: str, file_name: str = "") -> Dict[str, Any]:
    lower = f"{file_name}\n{text}".lower()
    attrs: Dict[str, Any] = {}

    date_match = re.search(r"(202\d[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]202\d)", text)
    if date_match:
        attrs["date"] = date_match.group(1)
    period_match = re.search(r"(202\d[-/]\d{2})", text)
    if period_match:
        attrs["period"] = period_match.group(1).replace("/", "-")

    coal_match = re.search(
        r"(?:batubara|coal|fuel\s*coal|konsumsi\s*batubara)[^\d]{0,28}([\d.,]+)\s*(ton|tonnes|mt|kg)?",
        lower,
    )
    if not coal_match:
        coal_match = re.search(r"([\d.,]+)\s*(ton|tonnes|mt)\s*(?:batubara|coal)", lower)
    if coal_match:
        val = _parse_number(coal_match.group(1))
        unit = coal_match.group(2) or "ton"
        if unit == "kg":
            attrs["unit_mismatch_detected"] = True
            val = val / 1000.0
        if val > 0:
            attrs["scope1_coal_tonnes"] = round(val, 2)

    ncv_match = re.search(r"(?:ncv|gcv|calorific|nilai\s*kalor|kalori)[^\d]{0,25}([\d.,]+)\s*(gj/t|gj/ton|kcal/kg)?", lower)
    if ncv_match:
        val = _parse_number(ncv_match.group(1))
        unit = ncv_match.group(2) or "gj/t"
        if "kcal" in unit or val > 1000:
            attrs["unit_mismatch_detected"] = True
            val = val * 0.004184
        if val > 0:
            attrs["lab_calorific_ncv_gj_t"] = round(val, 2)

    cems_match = re.search(r"(?:cems|stack\s*emission|emisi\s*terukur|emisi\s*cems)[^\d]{0,28}([\d.,]+)\s*(?:tco2e|ton\s*co2)?", lower)
    if cems_match:
        val = _parse_number(cems_match.group(1))
        if val > 0:
            attrs["cems_verified_tco2e"] = round(val, 2)

    mwh_match = re.search(r"(?:output|generat|produksi\s*listrik|gross\s*mwh|apple-gatrik)[^\d]{0,28}([\d.,]+)\s*(mwh|gwh|kwh)?", lower)
    if not mwh_match:
        mwh_match = re.search(r"([\d.,]+)\s*(mwh|gwh)\b", lower)
    if mwh_match:
        val = _parse_number(mwh_match.group(1))
        unit = mwh_match.group(2) or "mwh"
        if unit == "gwh":
            val = val * 1000.0
        elif unit == "kwh":
            val = val / 1000.0
        if val > 0:
            if "pln" in lower or "tagihan" in lower or "purchased" in lower:
                attrs["scope2_grid_mwh"] = round(val, 2)
            else:
                attrs["power_output_mwh"] = round(val, 2)

    cap_match = re.search(r"(?:ptbae-pu|ptbae|cap\s*allocation|batas\s*atas\s*emisi)[^\d]{0,28}([\d.,]+)\s*(?:tco2e|ton)?", lower)
    if cap_match:
        val = _parse_number(cap_match.group(1))
        if val > 0:
            attrs["ptbae_pu_cap_tco2e"] = round(val, 2)

    offset_match = re.search(r"(?:idxcarbon|spe-grk|offset|kredit\s*karbon)[^\d]{0,28}([\d.,]+)\s*(?:tco2e|unit|ton)?", lower)
    if offset_match:
        val = _parse_number(offset_match.group(1))
        if val > 0:
            attrs["idxcarbon_offset_tco2e"] = round(val, 2)

    kwh_match = re.search(r"([\d.,]+)\s*(?:kwh|kilowatt)", lower)
    if kwh_match and "scope2_grid_mwh" not in attrs:
        val = _parse_number(kwh_match.group(1))
        if val > 0:
            attrs["scope2_grid_mwh"] = round(val / 1000.0, 3)

    fuel_match = re.search(r"(?:hsd|solar|diesel|bbm)[^\d]{0,20}([\d.,]+)\s*(?:l\b|liter|litres)?", lower)
    if fuel_match:
        val = _parse_number(fuel_match.group(1))
        if val > 0:
            attrs["scope1_fuel_liters"] = round(val, 2)

    cost_match = re.search(r"(?:rp\.?|idr)\s*([\d.,]+)", lower)
    if cost_match:
        attrs["invoice_cost_idr"] = _parse_number(cost_match.group(1))

    for reg_key, tokens in [
        ("ID_JAMALI", ["jamali", "jawa", "jakarta", "banten", "cirebon", "suralaya", "paiton", "cilacap"]),
        ("ID_SUMATERA", ["sumatera", "palembang", "lampung", "riau", "medan"]),
        ("ID_KALIMANTAN", ["kalimantan", "balikpapan", "banjarmasin", "kaltim"]),
        ("ID_SULAWESI", ["sulawesi", "makassar", "morowali"]),
    ]:
        if any(t in lower for t in tokens):
            attrs["region"] = reg_key
            break
    if "region" not in attrs:
        attrs["region"] = "ID_JAMALI"

    if any(k in lower for k in ["clinker", "klinker", "semen", "cement", "limestone", "batu kapur"]):
        attrs["detected_sector_id"] = "industri_semen"
    elif any(k in lower for k in ["baja", "steel", "smelter", "logam", "furnace", "eaf", "bof"]):
        attrs["detected_sector_id"] = "industri_baja_logam"
    elif any(k in lower for k in ["pulp", "kertas", "paper", "kraft", "kayu"]):
        attrs["detected_sector_id"] = "industri_pulp_kertas"
    elif any(k in lower for k in ["petrokimia", "petrochemical", "kilang", "refinery", "migas", "crude"]):
        attrs["detected_sector_id"] = "industri_petrokimia_migas"
    elif any(k in lower for k in ["armada", "fleet", "transportasi", "logistik", "trucking"]):
        attrs["detected_sector_id"] = "transportasi_komersial"
    elif any(k in lower for k in ["pltu", "batubara", "coal", "apple-gatrik", "ptbae", "mwh"]):
        attrs["detected_sector_id"] = "pltu_batu_bara"

    return attrs

def extract_template_blueprint(text: str, file_name: str, doc_id: str) -> Dict[str, Any]:
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    sections: List[Dict[str, Any]] = []
    heading_re = re.compile(r"^(?:(\d+(?:\.\d+)?)\s*[\.\)]\s+|[A-Z][A-Z\s&/-]{4,48}$)")

    idx = 1
    for i, line in enumerate(lines):
        if len(line) < 4 or len(line) > 85:
            continue
        if heading_re.match(line) or line.startswith("#"):
            clean_heading = line.lstrip("#").strip()
            sample_next = " ".join(lines[i + 1 : i + 5]).lower()
            is_table = ("|" in sample_next) or any(
                k in clean_heading.lower() for k in ["table", "ledger", "breakdown", "inventory", "tabel", "neraca"]
            )
            slot_type = "table" if is_table else "narrative"
            sections.append(
                {
                    "slot_id": f"learned_sec_{idx}",
                    "heading": clean_heading,
                    "slot_type": slot_type,
                    "bound_field_keys": ["carbon_ledger"] if is_table else ["total_tco2e", "ptbae_pu_cap", "anomalies", "tax_exposure"],
                    "constraints": {
                        "deterministic_only": is_table,
                        "max_words": 160,
                        "tone": "technical",
                        "must_cite_sources": True,
                    },
                }
            )
            idx += 1
            if idx > 8:
                break

    if not sections:
        sections = [
            {
                "slot_id": "learned_sec_1",
                "heading": "1. Executive MRV & Cap-and-Tax Summary",
                "slot_type": "narrative",
                "bound_field_keys": ["total_tco2e", "ptbae_pu_cap", "tax_exposure"],
                "constraints": {"max_words": 160, "tone": "technical", "must_cite_sources": True},
            },
            {
                "slot_id": "learned_sec_2",
                "heading": "2. Verified Scope 1/2 Carbon Ledger & IDXCarbon Offsets",
                "slot_type": "table",
                "bound_field_keys": ["carbon_ledger"],
                "constraints": {"deterministic_only": True},
            },
        ]

    base = os.path.splitext(file_name)[0]
    return {
        "id": f"tpl_learned_{doc_id}",
        "name": f"Learned MRV Template: {base}",
        "learned_from_doc_id": doc_id,
        "linked_standard_ids": ["id_uu_hpp_7_2021", "id_permen_lhk_21_2022", "id_permen_esdm_16_2022"],
        "style_tokens": {
            "primary_color": "#0E1A1F",
            "accent_color": "#C8F904",
            "font_family": "Inter",
            "header_text": f"{base} (MRV Draft Template)",
        },
        "sections": sections,
    }
