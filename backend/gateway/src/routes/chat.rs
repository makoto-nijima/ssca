use axum::{extract::State, http::StatusCode, Json};
use chrono::Utc;
use serde::Deserialize;
use uuid::Uuid;

use crate::models::{ChatMessage, Conversation};
use crate::routes::artifacts::compile_and_store_artifact;
use crate::routes::RouterState;
use crate::store::{compute_checklist, compute_summary};

#[derive(Deserialize)]
pub struct ChatPayload {
    pub conversation_id: Option<String>,
    pub prompt: String,
    pub region_context: Option<serde_json::Value>,
    pub artifact_id: Option<String>,
}

pub async fn chat_handler(
    State(rs): State<RouterState>,
    Json(req): Json<ChatPayload>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let conv_id = req
        .conversation_id
        .unwrap_or_else(|| format!("conv_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()));

    let (summary_json, recent_msgs, mcp_cfg_json) = {
        let store = rs.shared.store.read().await;
        let summary = compute_summary(&store);
        let checklist = compute_checklist(&store);
        let missing_fields: Vec<String> = checklist
            .iter()
            .filter(|c| c.status != "matched")
            .map(|c| c.label.clone())
            .collect();
        let active_stds: Vec<String> = store
            .knowledge_sources
            .iter()
            .filter(|s| s.is_active)
            .map(|s| s.name.clone())
            .collect();
        let critical_anomalies: Vec<String> = store
            .documents
            .iter()
            .flat_map(|d| d.anomalies.iter())
            .filter(|a| a.severity == "critical")
            .map(|a| a.note.clone())
            .collect();
        let warning_anomalies: Vec<String> = store
            .documents
            .iter()
            .flat_map(|d| d.anomalies.iter())
            .filter(|a| a.severity == "warning")
            .map(|a| a.note.clone())
            .collect();

        let sum = serde_json::json!({
            "sector_id": summary.sector_id,
            "sector_name": summary.sector_name,
            "total_tco2e": summary.total_tco2e,
            "scope1_tco2e": summary.scope1_tco2e,
            "scope2_tco2e": summary.scope2_tco2e,
            "ptbae_pu_cap_tco2e": summary.ptbae_pu_cap_tco2e,
            "idxcarbon_offset_tco2e": summary.idxcarbon_offset_tco2e,
            "uncovered_excess_tco2e": summary.uncovered_excess_tco2e,
            "estimated_tax_idr": summary.estimated_tax_idr,
            "offset_vs_tax_savings_idr": summary.offset_vs_tax_savings_idr,
            "linearity_score": summary.linearity_score,
            "checklist_completion_pct": if checklist.is_empty() { 0.0 } else { (checklist.iter().filter(|c| c.status == "matched").count() as f64 / checklist.len() as f64) * 100.0 },
            "missing_fields": missing_fields,
            "critical_anomalies": critical_anomalies,
            "warning_anomalies": warning_anomalies,
            "active_standards": active_stds,
        });

        let recent: Vec<serde_json::Value> = store
            .conversations
            .iter()
            .find(|c| c.id == conv_id)
            .map(|c| {
                c.messages
                    .iter()
                    .rev()
                    .take(6)
                    .rev()
                    .map(|m| serde_json::json!({ "role": m.role, "content": m.content }))
                    .collect()
            })
            .unwrap_or_default();

        let mcp = serde_json::json!({
            "connected": store.mcp_config.connected,
            "provider": store.mcp_config.provider,
            "endpoint_url": store.mcp_config.endpoint_url,
            "api_key": store.mcp_config.api_key,
        });
        (sum, recent, mcp)
    };

    let ai_resp = rs
        .shared
        .http
        .post(format!("{}/chat", rs.shared.ai_engine_url))
        .json(&serde_json::json!({
            "prompt": req.prompt,
            "summary": summary_json,
            "recent_messages": recent_msgs,
            "mcp_config": mcp_cfg_json,
            "region_context": req.region_context,
        }))
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("AI engine chat error: {e}")))?;

    let ai_val: serde_json::Value = ai_resp
        .json()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("Invalid chat response: {e}")))?;

    let reply = ai_val["reply"].as_str().unwrap_or("Draft prepared pending human verification.").to_string();
    let routed_via = ai_val["routed_via"].as_str().unwrap_or("agent_tools_local_mindspore").to_string();
    let tokens_used = ai_val["tokens_used"].as_i64().unwrap_or(0) as i32;
    let tokens_saved = ai_val["tokens_saved_est"].as_i64().unwrap_or(2000) as i32;
    let tools_used: Vec<String> = ai_val["tools_used"]
        .as_array()
        .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
        .unwrap_or_default();

    let low = req.prompt.to_lowercase();
    let wants_report = low.contains("report")
        || low.contains("pdf")
        || low.contains("laporan")
        || low.contains("draft")
        || req.region_context.is_some();

    let mut generated_artifact = None;
    if wants_report {
        let rev_notes = if let Some(rc) = &req.region_context {
            vec![format!(
                "Spatial edit (Page {}): {}",
                rc["page"].as_i64().unwrap_or(1),
                req.prompt
            )]
        } else {
            vec![]
        };
        if let Ok(art) = compile_and_store_artifact(&rs.shared, &conv_id, None, rev_notes).await {
            generated_artifact = Some(art);
        }
    }

    let now = Utc::now().to_rfc3339();
    let user_msg = ChatMessage {
        id: format!("msg_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()),
        conversation_id: conv_id.clone(),
        role: "user".to_string(),
        content: req.prompt.clone(),
        routed_via: "user".to_string(),
        tokens_used: 0,
        tokens_saved_est: 0,
        tools_used: vec![],
        verification_status: "pending_human_verification".to_string(),
        artifact_id: req.artifact_id.clone(),
        created_at: now.clone(),
    };
    let ai_msg = ChatMessage {
        id: format!("msg_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()),
        conversation_id: conv_id.clone(),
        role: "assistant".to_string(),
        content: reply,
        routed_via,
        tokens_used,
        tokens_saved_est: tokens_saved,
        tools_used,
        verification_status: "pending_human_verification".to_string(),
        artifact_id: generated_artifact.as_ref().map(|a| a.id.clone()),
        created_at: Utc::now().to_rfc3339(),
    };

    {
        let mut store = rs.shared.store.write().await;
        store.mcp_config.total_tokens_used += tokens_used;
        store.mcp_config.total_tokens_saved += tokens_saved;
        if tokens_used == 0 {
            store.mcp_config.local_handled_count += 1;
        }
        if let Some(conv) = store.conversations.iter_mut().find(|c| c.id == conv_id) {
            conv.messages.push(user_msg.clone());
            conv.messages.push(ai_msg.clone());
            conv.updated_at = Utc::now().to_rfc3339();
        } else {
            store.conversations.insert(
                0,
                Conversation {
                    id: conv_id.clone(),
                    title: req.prompt.chars().take(48).collect(),
                    created_at: now.clone(),
                    updated_at: now,
                    messages: vec![user_msg.clone(), ai_msg.clone()],
                },
            );
        }
    }
    rs.shared.persist().await;

    Ok(Json(serde_json::json!({
        "conversation_id": conv_id,
        "user_message": user_msg,
        "assistant_message": ai_msg,
        "artifact": generated_artifact,
    })))
}
