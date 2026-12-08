use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use chrono::Utc;
use serde::Deserialize;

use crate::governance_models::{ActivityEvent, GovernanceState, TeamTransferRequest};
use crate::routes::RouterState;

#[derive(Deserialize)]
pub struct RequestTransferPayload {
    pub member_id: String,
    pub to_project_id: String,
    pub actor_user_id: Option<String>,
}

#[derive(Deserialize)]
pub struct RespondTransferPayload {
    pub action: String,
}

pub async fn request_transfer_handler(
    State(rs): State<RouterState>,
    Json(req): Json<RequestTransferPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let member = store
            .governance
            .members
            .iter()
            .find(|m| m.id == req.member_id && m.invite_status == "active")
            .cloned()
            .ok_or((StatusCode::NOT_FOUND, "Active member not found".to_string()))?;
        if member.role == "admin" {
            return Err((StatusCode::BAD_REQUEST, "Admin already has access to all projects".to_string()));
        }
        let target = store
            .governance
            .projects
            .iter()
            .find(|p| p.id == req.to_project_id && p.status == "active")
            .cloned()
            .ok_or((StatusCode::NOT_FOUND, "Target active project not found".to_string()))?;
        if target.member_ids.contains(&member.id) {
            return Err((StatusCode::CONFLICT, "Member is already assigned to that team".to_string()));
        }
        let old_proj = store
            .governance
            .projects
            .iter()
            .find(|p| p.status == "active" && p.member_ids.contains(&member.id))
            .cloned();
        let tr = TeamTransferRequest {
            id: format!("tr_{}", GovernanceState::short_hash()),
            member_id: member.id.clone(),
            member_name: member.name.clone(),
            member_email: member.email.clone(),
            from_project_id: old_proj.as_ref().map(|p| p.id.clone()),
            from_team_name: old_proj
                .as_ref()
                .map(|p| format!("{} - {}", p.code, p.team_name))
                .unwrap_or_else(|| "Unassigned".to_string()),
            to_project_id: target.id.clone(),
            to_project_code: target.code.clone(),
            to_team_name: target.team_name.clone(),
            requested_by: admin.name.clone(),
            status: "pending".to_string(),
            created_at: now.clone(),
        };
        store.governance.team_transfers.insert(0, tr);
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: target.id,
            actor_id: admin.id,
            actor_name: admin.name,
            actor_role: admin.role,
            action: "requested_transfer".to_string(),
            target_id: Some(member.id),
            target_title: Some(target.name),
            commit_hash: None,
            summary: format!("Sent email team transfer request for {} to {} ({})", member.name, target.team_name, target.code),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "transfer_requested" }));
    Ok(Json(state))
}

pub async fn respond_transfer_handler(
    State(rs): State<RouterState>,
    Path(id): Path<String>,
    Json(req): Json<RespondTransferPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let idx = store
            .governance
            .team_transfers
            .iter()
            .position(|t| t.id == id)
            .ok_or((StatusCode::NOT_FOUND, "Transfer request not found".to_string()))?;
        let tr = store.governance.team_transfers[idx].clone();
        if tr.status != "pending" {
            return Err((StatusCode::BAD_REQUEST, "Transfer request already resolved".to_string()));
        }
        if req.action == "approve" {
            for p in store.governance.projects.iter_mut() {
                if p.status == "active" && p.id != tr.to_project_id {
                    p.member_ids.retain(|mid| mid != &tr.member_id);
                }
            }
            if let Some(target) = store.governance.projects.iter_mut().find(|p| p.id == tr.to_project_id) {
                if !target.member_ids.contains(&tr.member_id) {
                    target.member_ids.push(tr.member_id.clone());
                }
            }
            store.governance.team_transfers[idx].status = "approved".to_string();
            store.governance.push_activity(ActivityEvent {
                id: format!("ev_{}", GovernanceState::short_hash()),
                project_id: tr.to_project_id.clone(),
                actor_id: tr.member_id.clone(),
                actor_name: tr.member_name.clone(),
                actor_role: "auditor".to_string(),
                action: "approved_transfer".to_string(),
                target_id: Some(tr.to_project_id),
                target_title: Some(tr.to_team_name.clone()),
                commit_hash: None,
                summary: format!("{} approved email transfer to {} (automatically removed from {})", tr.member_name, tr.to_team_name, tr.from_team_name),
                timestamp: now,
            });
        } else {
            store.governance.team_transfers[idx].status = "declined".to_string();
            store.governance.push_activity(ActivityEvent {
                id: format!("ev_{}", GovernanceState::short_hash()),
                project_id: tr.to_project_id,
                actor_id: tr.member_id,
                actor_name: tr.member_name.clone(),
                actor_role: "auditor".to_string(),
                action: "declined_transfer".to_string(),
                target_id: None,
                target_title: Some(tr.to_team_name.clone()),
                commit_hash: None,
                summary: format!("{} declined email transfer to {}", tr.member_name, tr.to_team_name),
                timestamp: now,
            });
        }
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "transfer_responded" }));
    Ok(Json(state))
}
