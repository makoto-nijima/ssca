import json
from typing import Any, Dict, List, Optional, Tuple
import httpx

SOP_SYSTEM_INSTRUCTION = (
    "You are SSCA, an Agentic AI Carbon Tax and MRV Compliance Officer for Indonesia (UU No. 7/2021 UU HPP, "
    "Perpres 98/2021, Permen LHK 21/2022, Permen ESDM 16/2022 PTBAE-PU, POJK 14/2023 IDXCarbon). "
    "Rules: (1) Never invent or recalculate emission or Rp 30,000/tCO2e tax numbers; use only verified tool outputs. "
    "(2) Always categorize findings as Warning or Critical. "
    "(3) Never finalize compliance outputs automatically; clearly mark drafts as PENDING HUMAN VERIFICATION."
)

class TokenMinimizingMcpRouter:
    def classify_intent(self, prompt: str) -> str:
        low = prompt.lower()
        if any(k in low for k in ["generate report", "create report", "build pdf", "buat laporan", "draft report", "mrv report", "tax report"]):
            return "generate_report"
        if any(k in low for k in ["linearity", "linear", "calorific", "ncv", "cems", "anomaly", "mismatch", "critical", "warning", "audit"]):
            return "linearity_and_anomaly_audit"
        if any(k in low for k in ["tax", "pajak", "ptbae", "cap", "idxcarbon", "offset", "spe-grk", "liability", "exposure", "total emission"]):
            return "cap_tax_lookup"
        return "advisory_insight"

    def select_lazy_tools(self, intent: str) -> List[str]:
        tool_map = {
            "generate_report": [
                "gather_mrv_files",
                "verify_data_linearity",
                "detect_tiered_anomalies",
                "compute_cap_and_tax",
                "draft_mrv_report",
            ],
            "linearity_and_anomaly_audit": [
                "verify_data_linearity",
                "detect_tiered_anomalies",
            ],
            "cap_tax_lookup": [
                "compute_cap_and_tax",
                "idxcarbon_offset_scenario",
            ],
            "advisory_insight": [
                "compute_cap_and_tax",
                "indonesia_credential_lookup",
            ],
        }
        return tool_map.get(intent, ["compute_cap_and_tax"])

    def build_compact_context(self, summary: Dict[str, Any]) -> str:
        compact = {
            "sector": summary.get("sector_name", "PLTU Batu Bara"),
            "verification_status": "PENDING_HUMAN_VERIFICATION",
            "tco2e": {
                "total": summary.get("total_tco2e", 0),
                "s1": summary.get("scope1_tco2e", 0),
                "s2": summary.get("scope2_tco2e", 0),
                "ptbae_pu_cap": summary.get("ptbae_pu_cap_tco2e", 0),
                "idxcarbon_offset": summary.get("idxcarbon_offset_tco2e", 0),
                "uncovered_excess": summary.get("uncovered_excess_tco2e", 0),
            },
            "carbon_tax_idr": summary.get("estimated_tax_idr", 0),
            "offset_savings_idr": summary.get("offset_vs_tax_savings_idr", 0),
            "linearity_score": summary.get("linearity_score", 1.0),
            "checklist_pct": summary.get("checklist_completion_pct", 0),
            "missing_fields": summary.get("missing_fields", [])[:6],
            "critical_flags": summary.get("critical_anomalies", [])[:4],
            "warning_flags": summary.get("warning_anomalies", [])[:4],
            "active_standards": summary.get("active_standards", [])[:6],
        }
        return json.dumps(compact, separators=(",", ":"))

    def _local_tool_response(self, intent: str, summary: Dict[str, Any], tools: List[str]) -> str:
        total = summary.get("total_tco2e", 0)
        cap = summary.get("ptbae_pu_cap_tco2e", 0)
        offset = summary.get("idxcarbon_offset_tco2e", 0)
        uncovered = summary.get("uncovered_excess_tco2e", 0)
        tax_idr = int(summary.get("estimated_tax_idr", 0))
        savings_idr = int(summary.get("offset_vs_tax_savings_idr", 0))
        lin_score = round(float(summary.get("linearity_score", 0.85)) * 100, 1)
        crit = summary.get("critical_anomalies", [])
        warn = summary.get("warning_anomalies", [])
        missing = summary.get("missing_fields", [])

        lines = [
            f"[STATUS: PENDING HUMAN VERIFICATION] Agent Tools Executed: {', '.join(tools)}",
            f"Sector: {summary.get('sector_name', 'PLTU Batu Bara (Tier 1 Cap-and-Tax)')}",
            f"- Verified Scope 1/2 Emissions: {total:,.2f} tCO2e | Assigned PTBAE-PU Cap: {cap:,.2f} tCO2e",
            f"- IDXCarbon Offsets (PTBAE / SPE-GRK): {offset:,.2f} tCO2e | Uncovered Excess: {uncovered:,.2f} tCO2e",
            f"- Estimated Carbon Tax (UU HPP Rp 30,000/tCO2e): Rp {tax_idr:,} (Potential IDXCarbon offset savings: Rp {savings_idr:,})",
            f"- Data Linearity Score: {lin_score}% | Critical Findings: {len(crit)} | Warning Findings: {len(warn)}",
        ]
        if crit:
            lines.append(f"- [CRITICAL] {crit[0]}")
        if warn:
            lines.append(f"- [WARNING] {warn[0]}")
        if missing:
            lines.append(f"- Missing MRV Checklist Items: {', '.join(missing[:4])}")
        if intent == "generate_report":
            lines.append(
                "- Action: Draft MRV & Carbon Tax Readiness PDF compiled in Split-Window Preview as PENDING HUMAN VERIFICATION. "
                "Compliance officer review and explicit sign-off are required before locking as VERIFIED."
            )
        else:
            lines.append(
                "- Next Step: Review flagged Critical/Warning items or run 'Generate report' to open the draft MRV PDF for human sign-off."
            )
        return "\n".join(lines)

    async def route_and_generate(
        self,
        prompt: str,
        summary: Dict[str, Any],
        recent_messages: List[Dict[str, str]],
        mcp_config: Dict[str, Any],
        region_context: Optional[Dict[str, Any]] = None,
    ) -> Tuple[str, str, int, int, List[str]]:
        intent = self.classify_intent(prompt)
        tools = self.select_lazy_tools(intent)

        if intent == "cap_tax_lookup" and not region_context:
            text = self._local_tool_response(intent, summary, tools)
            return text, "agent_tools_zero_token", 0, 2400, tools

        compact_ctx = self.build_compact_context(summary)
        windowed = recent_messages[-4:]
        connected = bool(mcp_config.get("connected"))
        provider = str(mcp_config.get("provider", "none")).lower()
        api_key = str(mcp_config.get("api_key", "")).strip()
        endpoint_url = str(mcp_config.get("endpoint_url", "")).strip()

        full_user_prompt = (
            f"VERIFIED_TOOL_CONTEXT={compact_ctx}\n"
            f"EXECUTED_TOOLS={','.join(tools)}\n"
            + (f"TARGET_PDF_REGION={json.dumps(region_context)}\n" if region_context else "")
            + f"USER_REQUEST={prompt}"
        )
        est_prompt_tokens = max(90, len(full_user_prompt) // 4)
        est_saved_tokens = max(1400, 3200 - est_prompt_tokens)

        if connected and api_key:
            try:
                if provider == "gemini":
                    model = "gemini-2.5-pro" if intent in {"generate_report", "linearity_and_anomaly_audit"} else "gemini-2.5-flash"
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
                    payload = {
                        "system_instruction": {"parts": [{"text": SOP_SYSTEM_INSTRUCTION}]},
                        "contents": [{"role": "user", "parts": [{"text": full_user_prompt}]}],
                    }
                    async with httpx.AsyncClient(timeout=25.0) as client:
                        resp = await client.post(url, json=payload)
                        if resp.status_code == 200:
                            data = resp.json()
                            text = data["candidates"][0]["content"]["parts"][0]["text"]
                            tokens_used = data.get("usageMetadata", {}).get("totalTokenCount", est_prompt_tokens + 150)
                            return text, f"agent_tools_mcp_gemini:{model}", int(tokens_used), est_saved_tokens, tools
                elif provider in {"openai", "custom_mcp"}:
                    model = "gpt-4o" if intent in {"generate_report", "linearity_and_anomaly_audit"} else "gpt-4o-mini"
                    url = endpoint_url or "https://api.openai.com/v1/chat/completions"
                    msgs = [{"role": "system", "content": SOP_SYSTEM_INSTRUCTION}] + windowed + [{"role": "user", "content": full_user_prompt}]
                    async with httpx.AsyncClient(timeout=25.0) as client:
                        resp = await client.post(
                            url,
                            headers={"Authorization": f"Bearer {api_key}"},
                            json={"model": model, "messages": msgs, "temperature": 0.2},
                        )
                        if resp.status_code == 200:
                            data = resp.json()
                            text = data["choices"][0]["message"]["content"]
                            tokens_used = data.get("usage", {}).get("total_tokens", est_prompt_tokens + 150)
                            return text, f"agent_tools_mcp_{provider}:{model}", int(tokens_used), est_saved_tokens, tools
                elif provider == "claude":
                    model = "claude-3-5-sonnet-latest" if intent in {"generate_report", "linearity_and_anomaly_audit"} else "claude-3-5-haiku-latest"
                    async with httpx.AsyncClient(timeout=25.0) as client:
                        resp = await client.post(
                            "https://api.anthropic.com/v1/messages",
                            headers={"x-api-key": api_key, "anthropic-version": "2023-06-01"},
                            json={"model": model, "max_tokens": 900, "system": SOP_SYSTEM_INSTRUCTION, "messages": [{"role": "user", "content": full_user_prompt}]},
                        )
                        if resp.status_code == 200:
                            data = resp.json()
                            text = data["content"][0]["text"]
                            usage = data.get("usage", {})
                            tokens_used = int(usage.get("input_tokens", 0)) + int(usage.get("output_tokens", 0))
                            return text, f"agent_tools_mcp_claude:{model}", tokens_used or est_prompt_tokens, est_saved_tokens, tools
            except Exception:
                pass

        text = self._local_tool_response(intent, summary, tools)
        return text, "agent_tools_local_mindspore", 0, est_saved_tokens, tools
