use std::fs;
use std::path::PathBuf;

use axum::{
    extract::{Path, State},
    http::{header, StatusCode},
    response::IntoResponse,
    Json,
};
use chrono::Utc;
use serde::Deserialize;
use uuid::Uuid;

use crate::models::{ArtifactRecord, ReportTemplate};
use crate::routes::RouterState;
use crate::store::{compute_summary, SharedState};

#[derive(Deserialize)]
pub struct GenerateArtifactPayload {
    pub conversation_id: String,
    pub title: Option<String>,
    pub revision_notes: Option<Vec<String>>,
}

#[derive(Deserialize)]
pub struct VerifyArtifactPayload {
    pub officer_name: String,
    pub notes: Option<String>,
    pub actor_user_id: Option<String>,
}

pub async fn compile_and_store_artifact(
    shared: &SharedState,
    conversation_id: &str,
    title_opt: Option<String>,
    revision_notes: Vec<String>,
) -> Result<ArtifactRecord, (StatusCode, String)> {
    let art_id = format!("art_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>());
    let pdf_path = shared.storage_dir.join("artifacts").join(format!("{art_id}.pdf"));

    let (template, summary, ledger, anomalies, active_standards) = {
        let store = shared.store.read().await;
        let tpl = store
            .templates
            .iter()
            .find(|t| t.id == store.active_template_id)
            .cloned()
            .unwrap_or_else(|| ReportTemplate {
                id: "tpl_id_carbon_tax_mrv".to_string(),
                name: "Indonesia Carbon Tax & MRV Draft Report".to_string(),
                learned_from_doc_id: None,
                header_text: "SSCA Corporate Carbon Tax & MRV Draft".to_string(),
                sections: vec![],
            });
        let summary = compute_summary(&store);
        let anomalies: Vec<serde_json::Value> = store
            .documents
            .iter()
            .flat_map(|d| {
                d.anomalies.iter().map(move |a| {
                    serde_json::json!({
                        "severity": a.severity,
                        "message": a.note,
                        "source_file": d.file_name,
                    })
                })
            })
            .collect();
        let active_stds: Vec<serde_json::Value> = store
            .knowledge_sources
            .iter()
            .filter(|s| s.is_active)
            .map(|s| serde_json::json!({ "name": s.name, "regulator": s.regulator, "source_url": s.source_url }))
            .collect();
        (tpl, summary, store.ledger.clone(), anomalies, active_stds)
    };

    let title = title_opt.unwrap_or_else(|| template.name.clone());
    let payload = serde_json::json!({
        "output_path": pdf_path.to_string_lossy().to_string(),
        "title": title,
        "template": template,
        "summary": summary,
        "ledger": ledger,
        "anomalies": anomalies,
        "active_standards": active_standards,
        "revision_notes": revision_notes,
        "verification_status": "pending_human_verification",
        "verified_by": "",
    });

    let _ = shared
        .http
        .post(format!("{}/compile-pdf", shared.ai_engine_url))
        .json(&payload)
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("PDF compile failed: {e}")))?;

    let art = ArtifactRecord {
        id: art_id.clone(),
        conversation_id: conversation_id.to_string(),
        title,
        template_id: template.id,
        version: 1,
        pdf_url: format!("/api/artifacts/{art_id}/pdf"),
        pdf_path: pdf_path.to_string_lossy().to_string(),
        verification_status: "pending_human_verification".to_string(),
        verified_by: None,
        verified_at: None,
        verification_notes: None,
        created_at: Utc::now().to_rfc3339(),
        annotations: vec![],
    };

    {
        let mut store = shared.store.write().await;
        store.artifacts.push(art.clone());
    }
    shared.persist().await;
    Ok(art)
}

pub async fn verify_artifact_handler(
    State(rs): State<RouterState>,
    Path(id): Path<String>,
    Json(req): Json<VerifyArtifactPayload>,
) -> Result<Json<ArtifactRecord>, (StatusCode, String)> {
    let officer = if req.officer_name.trim().is_empty() {
        "Compliance Officer".to_string()
    } else {
        req.officer_name.trim().to_string()
    };
    let now = Utc::now().to_rfc3339();
    let notes_vec = req.notes.clone().map(|n| vec![n]).unwrap_or_default();

    let (updated_art, template, summary, ledger, anomalies, active_standards) = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let signer = if req.officer_name.trim().is_empty() { admin.name.clone() } else { officer.clone() };
        let idx = store
            .artifacts
            .iter()
            .position(|a| a.id == id)
            .ok_or((StatusCode::NOT_FOUND, "Artifact not found".to_string()))?;
        store.artifacts[idx].verification_status = "verified".to_string();
        store.artifacts[idx].verified_by = Some(signer.clone());
        store.artifacts[idx].verified_at = Some(now.clone());
        store.artifacts[idx].verification_notes = req.notes.clone();
        store.artifacts[idx].version += 1;
        let art = store.artifacts[idx].clone();
        store.governance.record_verify_revision(&admin, &signer, &art.id, &art.title, art.version, &now);

        let tpl = store
            .templates
            .iter()
            .find(|t| t.id == art.template_id)
            .cloned()
            .unwrap_or_else(|| store.templates[0].clone());
        let summary = compute_summary(&store);
        let anomalies: Vec<serde_json::Value> = store
            .documents
            .iter()
            .flat_map(|d| {
                d.anomalies.iter().map(move |a| {
                    serde_json::json!({ "severity": a.severity, "message": a.note, "source_file": d.file_name })
                })
            })
            .collect();
        let active_stds: Vec<serde_json::Value> = store
            .knowledge_sources
            .iter()
            .filter(|s| s.is_active)
            .map(|s| serde_json::json!({ "name": s.name, "regulator": s.regulator, "source_url": s.source_url }))
            .collect();
        (art, tpl, summary, store.ledger.clone(), anomalies, active_stds)
    };

    let _ = rs
        .shared
        .http
        .post(format!("{}/compile-pdf", rs.shared.ai_engine_url))
        .json(&serde_json::json!({
            "output_path": updated_art.pdf_path,
            "title": updated_art.title,
            "template": template,
            "summary": summary,
            "ledger": ledger,
            "anomalies": anomalies,
            "active_standards": active_standards,
            "revision_notes": notes_vec,
            "verification_status": "verified",
            "verified_by": officer,
        }))
        .send()
        .await;

    rs.shared.persist().await;
    Ok(Json(updated_art))
}

pub async fn generate_artifact_handler(
    State(rs): State<RouterState>,
    Json(req): Json<GenerateArtifactPayload>,
) -> Result<Json<ArtifactRecord>, (StatusCode, String)> {
    let art = compile_and_store_artifact(
        &rs.shared,
        &req.conversation_id,
        req.title,
        req.revision_notes.unwrap_or_default(),
    )
    .await?;
    Ok(Json(art))
}

pub async fn serve_artifact_pdf(
    State(rs): State<RouterState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let path = {
        let store = rs.shared.store.read().await;
        store
            .artifacts
            .iter()
            .find(|a| a.id == id)
            .map(|a| PathBuf::from(&a.pdf_path))
            .ok_or((StatusCode::NOT_FOUND, "Artifact not found".to_string()))?
    };
    let bytes = fs::read(&path).map_err(|e| (StatusCode::NOT_FOUND, format!("PDF missing: {e}")))?;
    Ok(([(header::CONTENT_TYPE, "application/pdf")], bytes))
}

pub async fn serve_document_file(
    State(rs): State<RouterState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let (path, file_name) = {
        let store = rs.shared.store.read().await;
        store
            .documents
            .iter()
            .find(|d| d.id == id)
            .map(|d| (PathBuf::from(&d.storage_path), d.file_name.clone()))
            .ok_or((StatusCode::NOT_FOUND, "Document not found".to_string()))?
    };
    let bytes = fs::read(&path).map_err(|e| (StatusCode::NOT_FOUND, format!("File missing: {e}")))?;
    let lower = file_name.to_lowercase();
    let mime = if lower.ends_with(".pdf") {
        "application/pdf"
    } else if lower.ends_with(".png") {
        "image/png"
    } else if lower.ends_with(".jpg") || lower.ends_with(".jpeg") {
        "image/jpeg"
    } else if lower.ends_with(".csv") {
        "text/csv; charset=utf-8"
    } else if lower.ends_with(".xlsx") {
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    } else {
        "text/plain; charset=utf-8"
    };
    Ok((
        [
            (header::CONTENT_TYPE, mime.to_string()),
            (header::CONTENT_DISPOSITION, format!("inline; filename=\"{}\"", file_name.replace('"', ""))),
        ],
        bytes,
    ))
}
