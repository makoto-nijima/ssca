use std::fs;

use axum::{
    extract::{Multipart, State},
    http::StatusCode,
    Json,
};
use chrono::Utc;
use uuid::Uuid;

use crate::models::{
    AnomalyFlag, AutomationRun, DocumentRecord, LedgerEntry, ReportTemplate, TemplateSection,
};
use crate::routes::RouterState;

pub async fn upload_document(
    State(rs): State<RouterState>,
    mut multipart: Multipart,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let mut file_name = String::new();
    let mut file_bytes = Vec::new();
    let mut learn_template = false;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?
    {
        let name = field.name().unwrap_or("").to_string();
        if name == "file" {
            file_name = field.file_name().unwrap_or("upload.bin").to_string();
            file_bytes = field
                .bytes()
                .await
                .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?
                .to_vec();
        } else if name == "learn_template" {
            let txt = field.text().await.unwrap_or_default();
            learn_template = txt == "true" || txt == "1";
        }
    }

    if file_bytes.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "No file provided".to_string()));
    }

    let doc_id = format!("doc_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>());
    let safe_name = file_name.replace(['/', '\\', ':'], "_");
    let saved_path = rs.shared.storage_dir.join("uploads").join(format!("{doc_id}_{safe_name}"));
    fs::write(&saved_path, &file_bytes)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    rs.shared.emit_event(
        "checklist:checking",
        serde_json::json!({ "doc_id": doc_id, "file_name": file_name, "status": "checking" }),
    );

    let (sector_id, prior_docs) = {
        let store = rs.shared.store.read().await;
        let priors: Vec<serde_json::Value> = store
            .documents
            .iter()
            .map(|d| {
                serde_json::json!({
                    "id": d.id,
                    "file_name": d.file_name,
                    "extracted_json": serde_json::from_str::<serde_json::Value>(&d.extracted_json).unwrap_or_default()
                })
            })
            .collect();
        (store.sector_id.clone(), priors)
    };

    let ai_resp = rs
        .shared
        .http
        .post(format!("{}/ingest", rs.shared.ai_engine_url))
        .json(&serde_json::json!({
            "doc_id": doc_id,
            "file_path": saved_path.to_string_lossy().to_string(),
            "file_name": file_name,
            "sector_id": sector_id,
            "learn_template": learn_template,
            "prior_docs": prior_docs,
        }))
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("AI Engine unreachable: {e}")))?;

    let ai_val: serde_json::Value = ai_resp
        .json()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("Invalid AI response: {e}")))?;

    let category = ai_val["category"].as_str().unwrap_or("coal_fuel_invoice").to_string();
    let file_type = ai_val["file_type"].as_str().unwrap_or("text").to_string();
    let confidence = ai_val["mindspore_confidence"].as_f64().unwrap_or(0.9);
    let matched_fields: Vec<String> = ai_val["matched_fields"]
        .as_array()
        .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
        .unwrap_or_default();
    let extracted_json = ai_val["extracted_json"].to_string();

    let anomalies: Vec<AnomalyFlag> = ai_val["anomalies"]
        .as_array()
        .map(|arr| {
            arr.iter()
                .map(|a| AnomalyFlag {
                    anomaly_type: a["code"].as_str().unwrap_or("audit_flag").to_string(),
                    severity: a["severity"].as_str().unwrap_or("warning").to_string(),
                    score: if a["severity"].as_str() == Some("critical") { 0.92 } else { 0.55 },
                    note: a["message"].as_str().unwrap_or("").to_string(),
                })
                .collect()
        })
        .unwrap_or_default();

    let mut new_ledger = Vec::new();
    let mut added_tco2e = 0.0;
    if let Some(entries) = ai_val["ledger_entries"].as_array() {
        for e in entries {
            let t = e["tco2e"].as_f64().unwrap_or(0.0);
            added_tco2e += t;
            new_ledger.push(LedgerEntry {
                id: format!("led_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()),
                period: e["period"].as_str().unwrap_or("2026-02").to_string(),
                scope: e["scope"].as_str().unwrap_or("scope1").to_string(),
                category: e["category"].as_str().unwrap_or("coal_combustion").to_string(),
                treatment: e["treatment"].as_str().unwrap_or("combustion").to_string(),
                quantity: e["quantity"].as_f64().unwrap_or(0.0),
                unit: e["unit"].as_str().unwrap_or("tonnes").to_string(),
                tco2e: t,
                avoided_tco2e: e["avoided_tco2e"].as_f64().unwrap_or(0.0),
                cost_amount: e["cost_amount"].as_f64().unwrap_or(0.0),
                currency: e["currency"].as_str().unwrap_or("IDR").to_string(),
                source_doc_id: doc_id.clone(),
                factor_id: e["factor_id"].as_str().unwrap_or("id_esdm_coal_tier2").to_string(),
                factor_citation: e["factor_citation"].as_str().unwrap_or("Kementerian ESDM").to_string(),
            });
        }
    }

    let doc_rec = DocumentRecord {
        id: doc_id.clone(),
        file_name: file_name.clone(),
        file_type,
        storage_path: saved_path.to_string_lossy().to_string(),
        category,
        status: "processed".to_string(),
        mindspore_confidence: confidence,
        matched_fields: matched_fields.clone(),
        extracted_json,
        anomalies: anomalies.clone(),
        uploaded_at: Utc::now().format("%Y-%m-%d").to_string(),
    };

    let mut learned_tpl_id = None;
    {
        let mut store = rs.shared.store.write().await;
        if let Some(sec) = ai_val["detected_sector_id"].as_str() {
            if !sec.is_empty() {
                store.sector_id = sec.to_string();
            }
        }
        store.documents.insert(0, doc_rec.clone());
        store.ledger.extend(new_ledger);
        store.mcp_config.local_handled_count += 1;

        if let Some(tpl) = ai_val.get("learned_template").filter(|v| v.is_object()) {
            let tid = tpl["id"].as_str().unwrap_or("tpl_learned").to_string();
            let secs = tpl["sections"]
                .as_array()
                .map(|arr| {
                    arr.iter()
                        .map(|s| TemplateSection {
                            slot_id: s["slot_id"].as_str().unwrap_or("sec").to_string(),
                            heading: s["heading"].as_str().unwrap_or("Section").to_string(),
                            slot_type: s["slot_type"].as_str().unwrap_or("narrative").to_string(),
                            bound_field_keys: s["bound_field_keys"]
                                .as_array()
                                .map(|k| k.iter().filter_map(|x| x.as_str().map(|z| z.to_string())).collect())
                                .unwrap_or_default(),
                        })
                        .collect()
                })
                .unwrap_or_default();
            store.templates.push(ReportTemplate {
                id: tid.clone(),
                name: tpl["name"].as_str().unwrap_or("Learned MRV Template").to_string(),
                learned_from_doc_id: Some(doc_id.clone()),
                header_text: tpl["style_tokens"]["header_text"].as_str().unwrap_or("Learned MRV Template").to_string(),
                sections: secs,
            });
            store.active_template_id = tid.clone();
            learned_tpl_id = Some(tid);
        }

        store.automation_runs.insert(
            0,
            AutomationRun {
                id: format!("run_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()),
                name: format!("MRV Agent Audit: {file_name}"),
                status: "pending_human_verification".to_string(),
                total_files: 1,
                processed_files: 1,
                anomalies_found: anomalies.len() as i32,
                total_tco2e_added: (added_tco2e * 100.0).round() / 100.0,
                doc_ids: vec![doc_id.clone()],
                created_at: Utc::now().format("%Y-%m-%d").to_string(),
            },
        );
    }

    rs.shared.persist().await;
    rs.shared.emit_event(
        "checklist:updated",
        serde_json::json!({ "doc_id": doc_id, "matched_fields": matched_fields, "anomalies": anomalies.len() }),
    );

    Ok(Json(serde_json::json!({
        "document": doc_rec,
        "added_tco2e": added_tco2e,
        "learned_template_id": learned_tpl_id,
        "linearity": ai_val["linearity"],
        "verification_status": "pending_human_verification",
    })))
}
