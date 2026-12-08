import json
import os
from typing import Any, Dict, List, Optional

from fastapi import FastAPI
from pydantic import BaseModel

from mindspore_brain.inference import MindSporeBrain
from ingestion.parsers import (
    extract_template_blueprint,
    extract_text_from_file,
    normalize_sme_attributes,
)
from agent_tools import (
    compute_cap_and_tax,
    discover_country_credentials,
    run_tiered_anomaly_audit,
    verify_data_linearity,
)
from agent_tools.cap_tax_calculator import EF_DATA
from mcp_router.router import TokenMinimizingMcpRouter
from artifacts.pdf_compiler import compile_sop_pdf

app = FastAPI(title="SSCA Agentic Carbon Tax & MRV AI Engine", version="2.0.0")
brain = MindSporeBrain()
router = TokenMinimizingMcpRouter()

class IngestRequest(BaseModel):
    doc_id: str
    file_path: str
    file_name: str
    sector_id: str = "pltu_batu_bara"
    learn_template: bool = False
    prior_docs: List[Dict[str, Any]] = []

class ChatRequest(BaseModel):
    prompt: str
    summary: Dict[str, Any]
    recent_messages: List[Dict[str, str]] = []
    mcp_config: Dict[str, Any] = {}
    region_context: Optional[Dict[str, Any]] = None

class CompilePdfRequest(BaseModel):
    output_path: str
    title: str
    template: Dict[str, Any]
    summary: Dict[str, Any]
    ledger: List[Dict[str, Any]]
    anomalies: List[Dict[str, Any]] = []
    active_standards: List[Dict[str, Any]] = []
    revision_notes: List[str] = []
    verification_status: str = "pending_human_verification"
    verified_by: str = ""

class CountryDiscoverRequest(BaseModel):
    country: str

@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "engine": "mindspore_cpu",
        "domain": "indonesia_carbon_tax_mrv",
        "training_metrics": brain.metrics,
    }

@app.post("/ingest")
def ingest(req: IngestRequest) -> Dict[str, Any]:
    raw_text, file_type = extract_text_from_file(req.file_path)
    attrs = normalize_sme_attributes(raw_text, req.file_name)
    effective_sector = str(attrs.get("detected_sector_id") or req.sector_id)
    category, confidence, matched_fields = brain.classify_document(f"{req.file_name}\n{raw_text}", attrs)

    sector_cfg = EF_DATA["sectors"].get(effective_sector, EF_DATA["sectors"]["pltu_batu_bara"])
    linearity = verify_data_linearity(attrs, req.prior_docs, sector_cfg)
    cap_tax = compute_cap_and_tax(attrs, req.doc_id, effective_sector)

    coal_norm = min(1.0, float(attrs.get("scope1_coal_tonnes", 0.0)) / 30000.0)
    ncv_norm = min(1.0, float(attrs.get("lab_calorific_ncv_gj_t", 18.9)) / 30.0)
    mwh_norm = min(1.0, float(attrs.get("power_output_mwh", 0.0)) / 50000.0)
    cems_norm = min(1.0, float(attrs.get("cems_verified_tco2e", 0.0)) / 50000.0)
    cap_t = max(float(cap_tax.get("ptbae_pu_cap_tco2e", 1.0)), 1.0)
    cap_ratio = min(1.5, float(cap_tax.get("total_tco2e", 0.0)) / cap_t)
    offset_ratio = min(1.0, float(cap_tax.get("idxcarbon_offset_tco2e", 0.0)) / max(float(cap_tax.get("gross_excess_tco2e", 1.0)), 1.0))
    tco2e_per_mwh = min(2.0, float(cap_tax.get("total_tco2e", 0.0)) / max(float(attrs.get("power_output_mwh", 1.0)), 1.0)) if attrs.get("power_output_mwh") else 0.90
    coal_per_mwh = min(1.5, float(attrs.get("scope1_coal_tonnes", 0.0)) / max(float(attrs.get("power_output_mwh", 1.0)), 1.0)) if attrs.get("power_output_mwh") else 0.52

    neural_mse, neural_tier = brain.score_linearity_mse(
        [coal_norm, ncv_norm, mwh_norm, cems_norm, cap_ratio, offset_ratio, tco2e_per_mwh, coal_per_mwh]
    )
    anomalies = run_tiered_anomaly_audit(attrs, linearity, cap_tax, neural_mse, neural_tier, req.file_name)

    learned_template = None
    if req.learn_template:
        learned_template = extract_template_blueprint(raw_text, req.file_name, req.doc_id)

    return {
        "doc_id": req.doc_id,
        "file_type": file_type,
        "category": category,
        "mindspore_confidence": confidence,
        "matched_fields": matched_fields,
        "extracted_json": attrs,
        "linearity": linearity,
        "cap_tax": cap_tax,
        "anomalies": anomalies,
        "ledger_entries": cap_tax["entries"],
        "learned_template": learned_template,
        "detected_sector_id": effective_sector,
        "verification_status": "pending_human_verification",
    }

@app.post("/chat")
async def chat(req: ChatRequest) -> Dict[str, Any]:
    reply, routed_via, tokens_used, tokens_saved, tools = await router.route_and_generate(
        prompt=req.prompt,
        summary=req.summary,
        recent_messages=req.recent_messages,
        mcp_config=req.mcp_config,
        region_context=req.region_context,
    )
    return {
        "reply": reply,
        "routed_via": routed_via,
        "tokens_used": tokens_used,
        "tokens_saved_est": tokens_saved,
        "tools_used": tools,
        "verification_status": "pending_human_verification",
    }

@app.post("/compile-pdf")
def compile_pdf(req: CompilePdfRequest) -> Dict[str, Any]:
    out = compile_sop_pdf(
        output_path=req.output_path,
        title=req.title,
        template=req.template,
        summary=req.summary,
        ledger=req.ledger,
        anomalies=req.anomalies,
        active_standards=req.active_standards,
        revision_notes=req.revision_notes,
        verification_status=req.verification_status,
        verified_by=req.verified_by,
    )
    return {"pdf_path": out, "status": "compiled", "verification_status": req.verification_status}

@app.post("/knowledge/discover-country")
def knowledge_discover(req: CountryDiscoverRequest) -> Dict[str, Any]:
    return discover_country_credentials(req.country)
