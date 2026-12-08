use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use chrono::Utc;
use serde::Deserialize;
use uuid::Uuid;

use crate::governance_models::{ActivityEvent, GovernanceState, ReleaseTag, TeamMember};
use crate::routes::RouterState;

#[derive(Deserialize)]
pub struct SwitchUserPayload {
    pub user_id: String,
}

#[derive(Deserialize)]
pub struct LoginPayload {
    pub email: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct InviteMemberPayload {
    pub name: String,
    pub email: String,
    pub role: String,
    pub title: String,
    pub actor_user_id: Option<String>,
}

#[derive(Deserialize)]
pub struct CreateReleasePayload {
    pub tag_name: String,
    pub target_id: String,
    pub target_title: String,
    pub notes: Option<String>,
    pub actor_user_id: Option<String>,
}

fn initials_of(name: &str) -> String {
    name.split_whitespace()
        .filter_map(|w| w.chars().next())
        .take(2)
        .collect::<String>()
        .to_uppercase()
}

pub async fn get_governance_state(State(rs): State<RouterState>) -> Json<GovernanceState> {
    let store = rs.shared.store.read().await;
    Json(store.governance.clone())
}

pub async fn login_handler(
    State(rs): State<RouterState>,
    Json(req): Json<LoginPayload>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let email = req.email.trim().to_lowercase();
    let pass = req.password.trim();
    if email.is_empty() || pass.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Email and password are required".to_string()));
    }
    let (member, state) = {
        let mut store = rs.shared.store.write().await;
        let idx = store
            .governance
            .members
            .iter()
            .position(|m| m.email.eq_ignore_ascii_case(&email))
            .ok_or((
                StatusCode::FORBIDDEN,
                "Access denied: this workspace is invite-only. Ask an Admin to invite your email.".to_string(),
            ))?;
        if store.governance.members[idx].invite_status != "active" {
            return Err((
                StatusCode::FORBIDDEN,
                "Your email invitation is still pending activation.".to_string(),
            ));
        }
        let role = store.governance.members[idx].role.as_str();
        let valid_pass = if role == "admin" {
            pass == "admin123"
        } else {
            pass == "member123" || pass == "ssca123"
        };
        if !valid_pass {
            return Err((StatusCode::UNAUTHORIZED, "Invalid password for this account.".to_string()));
        }
        let now = Utc::now().to_rfc3339();
        store.governance.members[idx].last_active_at = now;
        let m = store.governance.members[idx].clone();
        store.governance.active_user_id = m.id.clone();
        (m, store.governance.clone())
    };
    rs.shared.persist().await;
    Ok(Json(serde_json::json!({ "user": member, "governance": state })))
}

pub async fn switch_user_handler(
    State(rs): State<RouterState>,
    Json(req): Json<SwitchUserPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let state = {
        let mut store = rs.shared.store.write().await;
        let valid = store
            .governance
            .members
            .iter()
            .any(|m| m.id == req.user_id && m.invite_status == "active");
        if !valid {
            return Err((StatusCode::BAD_REQUEST, "User must be an active invited member".to_string()));
        }
        store.governance.active_user_id = req.user_id;
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "switch_user" }));
    Ok(Json(state))
}

pub async fn invite_member_handler(
    State(rs): State<RouterState>,
    Json(req): Json<InviteMemberPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let role = req.role.trim().to_lowercase();
    if !matches!(role.as_str(), "admin" | "auditor" | "viewer") {
        return Err((StatusCode::BAD_REQUEST, "Role must be admin, auditor, or viewer".to_string()));
    }
    let email = req.email.trim().to_lowercase();
    if !email.contains('@') || req.name.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Valid name and email are required".to_string()));
    }
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        if store.governance.members.iter().any(|m| m.email.eq_ignore_ascii_case(&email)) {
            return Err((StatusCode::CONFLICT, "Email already invited to this workspace".to_string()));
        }
        let member = TeamMember {
            id: format!("usr_{}", GovernanceState::short_hash()),
            name: req.name.trim().to_string(),
            email: email.clone(),
            role: role.clone(),
            title: if req.title.trim().is_empty() {
                "Compliance Member".to_string()
            } else {
                req.title.trim().to_string()
            },
            avatar_initials: initials_of(req.name.trim()),
            invite_status: "pending".to_string(),
            invited_by: admin.name.clone(),
            invited_at: now.clone(),
            active_task: None,
            last_active_at: now.clone(),
        };
        store.governance.members.push(member.clone());
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: "proj_1".to_string(),
            actor_id: admin.id,
            actor_name: admin.name,
            actor_role: admin.role,
            action: "invited_member".to_string(),
            target_id: None,
            target_title: None,
            commit_hash: None,
            summary: format!("Invited {} ({}) as {}", member.name, email, role),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "invite" }));
    Ok(Json(state))
}

pub async fn accept_invite_handler(
    State(rs): State<RouterState>,
    Path(id): Path<String>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let idx = store
            .governance
            .members
            .iter()
            .position(|m| m.id == id)
            .ok_or((StatusCode::NOT_FOUND, "Invite not found".to_string()))?;
        store.governance.members[idx].invite_status = "active".to_string();
        store.governance.members[idx].last_active_at = now.clone();
        store.governance.members[idx].active_task = Some("Joined workspace via email invite".to_string());
        let m = store.governance.members[idx].clone();
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: "proj_1".to_string(),
            actor_id: m.id,
            actor_name: m.name.clone(),
            actor_role: m.role.clone(),
            action: "accepted_invite".to_string(),
            target_id: None,
            target_title: None,
            commit_hash: None,
            summary: format!("{} accepted email invitation ({})", m.name, m.role),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "accept_invite" }));
    Ok(Json(state))
}

pub async fn create_release_handler(
    State(rs): State<RouterState>,
    Json(req): Json<CreateReleasePayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    if req.tag_name.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Release tag name is required".to_string()));
    }
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let commit_hash = store
            .governance
            .latest_hash(&req.target_id)
            .unwrap_or_else(|| "c7a91e2".to_string());
        let tag = ReleaseTag {
            id: format!("rel_{}", Uuid::new_v4().simple().to_string()[..6].to_string()),
            tag_name: req.tag_name.trim().to_string(),
            commit_hash: commit_hash.clone(),
            target_id: req.target_id.clone(),
            target_title: req.target_title.clone(),
            created_by: admin.name.clone(),
            created_at: now.clone(),
            notes: req.notes.unwrap_or_else(|| "Immutable regulatory filing snapshot".to_string()),
        };
        store.governance.releases.insert(0, tag.clone());
        if let Some(ms) = store.governance.milestones.iter_mut().find(|m| m.step_id == "release_tag") {
            ms.status = "completed".to_string();
            ms.completed_by = Some(admin.name.clone());
            ms.completed_at = Some(now.clone());
            ms.detail = format!("Tagged {} @ {}", tag.tag_name, commit_hash);
        }
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: "proj_1".to_string(),
            actor_id: admin.id,
            actor_name: admin.name,
            actor_role: admin.role,
            action: "tagged_release".to_string(),
            target_id: Some(req.target_id),
            target_title: Some(req.target_title),
            commit_hash: Some(commit_hash),
            summary: format!("Created immutable filing release tag {}", tag.tag_name),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "release_tag" }));
    Ok(Json(state))
}
