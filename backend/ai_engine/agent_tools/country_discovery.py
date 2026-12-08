import json
import os
from typing import Any, Dict, List

CATALOG_PATH = os.path.join(
    os.path.dirname(os.path.dirname(__file__)), "knowledge", "country_discovery_catalog.json"
)
with open(CATALOG_PATH, "r", encoding="utf-8") as _f:
    COUNTRY_CATALOG: Dict[str, List[Dict[str, Any]]] = json.load(_f)

ALIASES = {
    "sg": "singapore",
    "jp": "japan",
    "kr": "south korea",
    "korea": "south korea",
    "my": "malaysia",
    "de": "germany",
    "eu": "european union",
    "europe": "european union",
    "uk": "united kingdom",
    "britain": "united kingdom",
    "cn": "china",
    "au": "australia",
    "us": "united states",
    "usa": "united states",
    "ca": "canada",
    "vn": "vietnam",
    "th": "thailand",
}

def discover_country_credentials(country_query: str) -> Dict[str, Any]:
    """Suggests official national carbon tax, ETS, and registry credentials for any country."""
    raw = country_query.strip()
    key = ALIASES.get(raw.lower(), raw.lower())

    if key in {"indonesia", "id"}:
        return {
            "country": "Indonesia",
            "matched": True,
            "note": "Indonesia is already configured as the native SSCA Core Engine (UU HPP, Perpres 98/2021, Permen LHK 21/2022, Permen ESDM 16/2022, POJK 14/2023 IDXCarbon).",
            "suggestions": [],
        }

    if key in COUNTRY_CATALOG:
        return {
            "country": raw.title(),
            "matched": True,
            "note": f"Found {len(COUNTRY_CATALOG[key])} verified official carbon pricing / ETS credential source(s) for {raw.title()}.",
            "suggestions": COUNTRY_CATALOG[key],
        }

    for cat_key, items in COUNTRY_CATALOG.items():
        if key in cat_key or cat_key in key:
            return {
                "country": cat_key.title(),
                "matched": True,
                "note": f"Found {len(items)} official carbon pricing / ETS credential source(s) for {cat_key.title()}.",
                "suggestions": items,
            }

    clean_slug = "".join(ch if ch.isalnum() else "_" for ch in raw.lower()).strip("_") or "national"
    return {
        "country": raw.title(),
        "matched": False,
        "note": f"Generated an official template starter for {raw.title()} aligned with UNFCCC NDC, ISO 14064-1, and national MRV registry rules. Review and edit the regulator URL before registering.",
        "suggestions": [
            {
                "name": f"{raw.title()} National Carbon Pricing & MRV Framework",
                "regulator": f"{raw.title()} Ministry of Environment / Tax Authority",
                "source_url": "https://unfccc.int/NDCREG",
                "effective_year": 2025,
                "summary": f"Starter carbon compliance credential for {raw.title()} covering facility Scope 1/2 MRV, emission cap allocation, and domestic carbon credit offsets.",
                "fields": [
                    {"key": f"{clean_slug}_verified_tco2e", "label": f"{raw.title()} Verified Facility Emissions", "unit": "tCO2e", "required": True},
                    {"key": f"{clean_slug}_offset_credits", "label": f"{raw.title()} Domestic Offset Credits", "unit": "tCO2e", "required": False},
                ],
            }
        ],
    }
