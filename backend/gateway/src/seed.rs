use std::fs;

use crate::models::{
    AnomalyFlag, AppStore, ArtifactRecord, AutomationRun, ChatMessage, Conversation,
    DocumentRecord, FieldDefinition, KnowledgeSource, LedgerEntry, McpConfig, ReportTemplate,
    StandardClause, TemplateSection,
};

pub fn load_seed_standards() -> Vec<KnowledgeSource> {
    let raw_opt = [
        "d:/ssca/backend/ai_engine/knowledge/standards_seed.json",
        "backend/ai_engine/knowledge/standards_seed.json",
    ].iter().find_map(|p| fs::read_to_string(p).ok());
    if let Some(raw) = raw_opt {
        if let Ok(arr) = serde_json::from_str::<Vec<serde_json::Value>>(raw.trim_start_matches('\u{feff}')) {
            return arr.into_iter().map(|v| KnowledgeSource {
                id: v["id"].as_str().unwrap_or("id_std").to_string(),
                name: v["name"].as_str().unwrap_or("Indonesia Carbon Standard").to_string(),
                region: v["region"].as_str().unwrap_or("Indonesia").to_string(),
                country: v["country"].as_str().unwrap_or("Indonesia").to_string(),
                regulator: v["regulator"].as_str().unwrap_or("Pemerintah RI").to_string(),
                source_url: v["source_url"].as_str().unwrap_or("https://srn.menlhk.go.id/").to_string(),
                effective_year: v["effective_year"].as_i64().unwrap_or(2022) as i32,
                is_builtin: v["is_builtin"].as_bool().unwrap_or(true),
                is_active: v["is_active"].as_bool().unwrap_or(true),
                category: "Indonesia Carbon Tax & MRV".to_string(),
                field_definitions: v["field_definitions"].as_array().map(|fs| fs.iter().map(|f| FieldDefinition {
                    key: f["key"].as_str().unwrap_or("").to_string(),
                    label: f["label"].as_str().unwrap_or("").to_string(),
                    unit: f["unit"].as_str().unwrap_or("").to_string(),
                    required: f["required"].as_bool().unwrap_or(true),
                }).collect()).unwrap_or_default(),
                clauses: v["clauses"].as_array().map(|cs| cs.iter().map(|c| StandardClause {
                    code: c["clause_id"].as_str().unwrap_or("CL-1").to_string(),
                    title: c["clause_id"].as_str().unwrap_or("Clause").to_string(),
                    summary: c["text"].as_str().unwrap_or("").to_string(),
                }).collect()).unwrap_or_default(),
            }).collect();
        }
    }
    vec![]
}

pub fn default_seed_store() -> AppStore {
    let knowledge_sources = load_seed_standards();

    let documents = vec![
        DocumentRecord {
            id: "doc_nusantara_2031".to_string(),
            file_name: "PT_Nusantara_Carbon_Audit_2031.pdf".to_string(),
            file_type: "pdf".to_string(),
            storage_path: "d:/ssca/storage/uploads/PT_Nusantara_Carbon_Audit_2031.pdf".to_string(),
            category: "cems_emission_log".to_string(),
            status: "processed".to_string(),
            mindspore_confidence: 0.974,
            matched_fields: vec!["cems_verified_tco2e".into(), "power_output_mwh".into(), "ptbae_pu_cap_tco2e".into(), "idxcarbon_offset_tco2e".into()],
            extracted_json: r#"{"period":"2031","format":"B (p.1 Covenants, p.2 Valuation, p.3 P&L+Mix)","power_output_mwh":44960,"ptbae_pu_cap_tco2e":39500,"cems_verified_tco2e":43650,"idxcarbon_offset_tco2e":2000,"revenue_idr_m":206200,"ebitda_idr_m":46950,"region":"ID_JAMALI"}"#.to_string(),
            anomalies: vec![
                AnomalyFlag {
                    anomaly_type: "ptbae_pu_cap_breach".to_string(),
                    severity: "critical".to_string(),
                    score: 0.93,
                    note: "FY 2031 Cap Covenant failed (p.1): 43,650 tCO2e vs 39,500 tCO2e PTBAE-PU cap leaves 2,150 tCO2e uncovered after 2,000 t SPE-GRK (Rp 64.5M tax exposure).".to_string(),
                },
                AnomalyFlag {
                    anomaly_type: "fuel_to_output_linearity".to_string(),
                    severity: "warning".to_string(),
                    score: 0.61,
                    note: "Unit A emission intensity drifted +8.9% YoY (0.985 in 2030 p.3 -> 1.073 tCO2e/MWh in 2031 p.3), driving 68% of the excess emission jump.".to_string(),
                },
            ],
            uploaded_at: "2031-12-18".to_string(),
        },
        DocumentRecord {
            id: "doc_nusantara_2030".to_string(),
            file_name: "PT_Nusantara_Carbon_Finance_2030.pdf".to_string(),
            file_type: "pdf".to_string(),
            storage_path: "d:/ssca/storage/uploads/PT_Nusantara_Carbon_Finance_2030.pdf".to_string(),
            category: "coal_fuel_invoice".to_string(),
            status: "processed".to_string(),
            mindspore_confidence: 0.981,
            matched_fields: vec!["scope1_coal_tonnes".into(), "power_output_mwh".into(), "ptbae_pu_cap_tco2e".into()],
            extracted_json: r#"{"period":"2030","format":"A (p.1 P&L, p.2 Covenants, p.3 Plant Mix)","power_output_mwh":43050,"ptbae_pu_cap_tco2e":39500,"cems_verified_tco2e":38420,"idxcarbon_offset_tco2e":0,"revenue_idr_m":184500,"ebitda_idr_m":42800,"region":"ID_JAMALI"}"#.to_string(),
            anomalies: vec![],
            uploaded_at: "2030-12-20".to_string(),
        },
    ];

    let ledger = vec![
        LedgerEntry {
            id: "led_2030_unit_a".to_string(),
            period: "2030".to_string(),
            scope: "scope1".to_string(),
            category: "unit_a_coal_steam".to_string(),
            treatment: "p3_segment_mix_baseline".to_string(),
            quantity: 31200.0,
            unit: "MWh".to_string(),
            tco2e: 30732.0,
            avoided_tco2e: 0.0,
            cost_amount: 81400000000.0,
            currency: "IDR".to_string(),
            source_doc_id: "doc_nusantara_2030".to_string(),
            factor_id: "id_esdm_coal_tier2".to_string(),
            factor_citation: "PT Nusantara FY2030 p.3 (0.985 tCO2e/MWh)".to_string(),
        },
        LedgerEntry {
            id: "led_2030_unit_b".to_string(),
            period: "2030".to_string(),
            scope: "scope1".to_string(),
            category: "unit_b_biomass_cofire".to_string(),
            treatment: "p3_segment_mix_baseline".to_string(),
            quantity: 11850.0,
            unit: "MWh".to_string(),
            tco2e: 7688.0,
            avoided_tco2e: 1080.0,
            cost_amount: 25700000000.0,
            currency: "IDR".to_string(),
            source_doc_id: "doc_nusantara_2030".to_string(),
            factor_id: "id_esdm_cofire_tier2".to_string(),
            factor_citation: "PT Nusantara FY2030 p.3 (0.649 tCO2e/MWh)".to_string(),
        },
        LedgerEntry {
            id: "led_2031_unit_a".to_string(),
            period: "2031".to_string(),
            scope: "scope1".to_string(),
            category: "unit_a_coal_steam".to_string(),
            treatment: "p3_restated_variance".to_string(),
            quantity: 33400.0,
            unit: "MWh".to_string(),
            tco2e: 35838.0,
            avoided_tco2e: 0.0,
            cost_amount: 94200000000.0,
            currency: "IDR".to_string(),
            source_doc_id: "doc_nusantara_2031".to_string(),
            factor_id: "id_esdm_coal_tier2".to_string(),
            factor_citation: "PT Nusantara FY2031 p.3 (1.073 tCO2e/MWh)".to_string(),
        },
        LedgerEntry {
            id: "led_2031_unit_b".to_string(),
            period: "2031".to_string(),
            scope: "scope1".to_string(),
            category: "unit_b_biomass_cofire".to_string(),
            treatment: "p3_restated_variance".to_string(),
            quantity: 11560.0,
            unit: "MWh".to_string(),
            tco2e: 7812.0,
            avoided_tco2e: 2000.0,
            cost_amount: 27650000000.0,
            currency: "IDR".to_string(),
            source_doc_id: "doc_nusantara_2031".to_string(),
            factor_id: "id_esdm_cofire_tier2".to_string(),
            factor_citation: "PT Nusantara FY2031 p.3 (0.676 tCO2e/MWh)".to_string(),
        },
    ];

    let default_template = ReportTemplate {
        id: "tpl_id_carbon_tax_mrv".to_string(),
        name: "Corporate Carbon Finance & Cap-and-Tax Restatement".to_string(),
        learned_from_doc_id: Some("doc_nusantara_2031".to_string()),
        header_text: "PT Nusantara Energi Sentosa - Carbon Finance Audit".to_string(),
        sections: vec![
            TemplateSection {
                slot_id: "sec_covenants".to_string(),
                heading: "1. Cap-and-Tax Covenant Tests & Offset Liquidity Floor".to_string(),
                slot_type: "table".to_string(),
                bound_field_keys: vec!["total_tco2e".to_string(), "ptbae_pu_cap".to_string()],
            },
            TemplateSection {
                slot_id: "sec_valuation".to_string(),
                heading: "2. Multi-Year Carbon Valuation, IRR & Sensitivity".to_string(),
                slot_type: "table".to_string(),
                bound_field_keys: vec!["tax_exposure".to_string()],
            },
            TemplateSection {
                slot_id: "sec_pnl_mix".to_string(),
                heading: "3. Restated Income Statement & Unit Mix Variance".to_string(),
                slot_type: "table".to_string(),
                bound_field_keys: vec!["carbon_ledger".to_string()],
            },
        ],
    };

    let artifact_2031 = ArtifactRecord {
        id: "art_nusantara_2031".to_string(),
        conversation_id: "conv_nusantara_2031".to_string(),
        title: "PT_Nusantara_Carbon_Audit_2031.pdf".to_string(),
        template_id: "tpl_id_carbon_tax_mrv".to_string(),
        version: 1,
        pdf_url: "/api/artifacts/art_nusantara_2031/pdf".to_string(),
        pdf_path: "d:/ssca/storage/artifacts/art_nusantara_2031.pdf".to_string(),
        verification_status: "pending_human_verification".to_string(),
        verified_by: None,
        verified_at: None,
        verification_notes: None,
        created_at: "2031-12-18".to_string(),
        annotations: vec![],
    };

    let conv = Conversation {
        id: "conv_nusantara_2031".to_string(),
        title: "FY 2031 vs 2030 Carbon Finance Audit & Restatement".to_string(),
        created_at: "2031-12-18".to_string(),
        updated_at: "2031-12-18".to_string(),
        messages: vec![
            ChatMessage {
                id: "msg_seed_1".to_string(),
                conversation_id: "conv_nusantara_2031".to_string(),
                role: "user".to_string(),
                content: "Attached PT_Nusantara_Carbon_Audit_2031.pdf. Analyze our FY 2031 carbon financial exposure, covenant pass/fail tests, and open the report preview.".to_string(),
                routed_via: "user".to_string(),
                tokens_used: 0,
                tokens_saved_est: 0,
                tools_used: vec![],
                verification_status: "pending_human_verification".to_string(),
                artifact_id: None,
                created_at: "2031-12-18T09:10:00Z".to_string(),
            },
            ChatMessage {
                id: "msg_seed_2".to_string(),
                conversation_id: "conv_nusantara_2031".to_string(),
                role: "assistant".to_string(),
                content: "Analyzed PT_Nusantara_Carbon_Audit_2031.pdf (3-page Format B workbook) and opened the report preview:\n- Page 1 (Covenant Tests): Total emissions reached 43,650 tCO2e against the 39,500 tCO2e PTBAE-PU cap (1.05x after 2,000 t SPE-GRK), leaving 2,150 tCO2e uncovered and Rp 64.5M carbon tax exposure.\n- Page 2 (2030A-2037F Valuation): Structured IDXCarbon SPE-GRK procurement yields Rp 54.2M NPV (14.8% IRR), saving Rp 11.8M in FY 2031 alone (Rp 52.7M offset outlay vs Rp 64.5M tax).\n- Page 3 (Restated P&L): Revenue grew to Rp 206,200M with Rp 46,950M restated EBITDA after Rp 65M carbon compliance restatement.\n- [CRITICAL] Cap Compliance Covenant is Fail in FY 2031 (p.1); purchasing 2,150 tCO2e SPE-GRK flips the Pro Forma column to Pass.".to_string(),
                routed_via: "agent_tools_local_mindspore".to_string(),
                tokens_used: 0,
                tokens_saved_est: 2450,
                tools_used: vec!["gather_mrv_files".to_string(), "compute_cap_and_tax".to_string()],
                verification_status: "pending_human_verification".to_string(),
                artifact_id: Some("art_nusantara_2031".to_string()),
                created_at: "2031-12-18T09:10:03Z".to_string(),
            },
            ChatMessage {
                id: "msg_seed_3".to_string(),
                conversation_id: "conv_nusantara_2031".to_string(),
                role: "user".to_string(),
                content: "Now track and reconcile these FY 2031 figures against our previous report (PT_Nusantara_Carbon_Finance_2030.pdf). Note that the 2030 file used a different page layout.".to_string(),
                routed_via: "user".to_string(),
                tokens_used: 0,
                tokens_saved_est: 0,
                tools_used: vec![],
                verification_status: "pending_human_verification".to_string(),
                artifact_id: None,
                created_at: "2031-12-18T09:12:10Z".to_string(),
            },
            ChatMessage {
                id: "msg_seed_4".to_string(),
                conversation_id: "conv_nusantara_2031".to_string(),
                role: "assistant".to_string(),
                content: "Reconciled FY 2031 (Format B) against FY 2030 (Format A) by cross-mapping reordered sections (2031 p.1 <-> 2030 p.2 Covenants; 2031 p.3 <-> 2030 p.1 P&L & p.3 Unit Mix):\n- Emissions Trajectory: 38,420 tCO2e (FY 2030, Pass with +1,080 t headroom) -> 43,650 tCO2e (FY 2031, +13.6% YoY, Fail).\n- Financial Growth: Revenue +11.8% (Rp 184,500M -> Rp 206,200M); EBITDA +9.7% (Rp 42,800M -> Rp 46,950M).\n- [WARNING] Unit A coal intensity drifted +8.9% YoY (0.985 in 2030 p.3 -> 1.073 tCO2e/MWh in 2031 p.3), accounting for 68% of the emission increase.\n- Recommendation: Prioritize Unit A boiler heat-rate tuning and settle the 2,150 tCO2e deficit on IDXCarbon before period lock.".to_string(),
                routed_via: "agent_tools_local_mindspore".to_string(),
                tokens_used: 0,
                tokens_saved_est: 2890,
                tools_used: vec!["verify_data_linearity".to_string(), "detect_tiered_anomalies".to_string()],
                verification_status: "pending_human_verification".to_string(),
                artifact_id: None,
                created_at: "2031-12-18T09:12:14Z".to_string(),
            },
        ],
    };

    AppStore {
        sector_id: "pltu_batu_bara".to_string(),
        knowledge_sources,
        documents,
        ledger,
        conversations: vec![conv],
        artifacts: vec![artifact_2031],
        templates: vec![default_template],
        active_template_id: "tpl_id_carbon_tax_mrv".to_string(),
        mcp_config: McpConfig {
            connected: false,
            provider: "gemini".to_string(),
            endpoint_url: "".to_string(),
            has_api_key: false,
            api_key: "".to_string(),
            local_handled_count: 6,
            total_tokens_used: 0,
            total_tokens_saved: 15340,
        },
        automation_runs: vec![AutomationRun {
            id: "run_nusantara_2031".to_string(),
            name: "PT Nusantara FY 2031 vs 2030 Cross-Format Reconciliation".to_string(),
            status: "pending_human_verification".to_string(),
            total_files: 2,
            processed_files: 2,
            anomalies_found: 2,
            total_tco2e_added: 82070.0,
            doc_ids: vec![
                "doc_nusantara_2031".to_string(),
                "doc_nusantara_2030".to_string(),
            ],
            created_at: "2031-12-18".to_string(),
        }],
        readiness_score: 82.5,
        governance: crate::governance_seed::default_governance_state(),
    }
}
