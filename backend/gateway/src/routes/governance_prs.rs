use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use chrono::Utc;
use serde::Deserialize;

use crate::governance_models::{
    ActivityEvent, ChangeRequest, DocumentRevision, FieldDiff, GovernanceState,
};
use crate::routes::RouterState;

#[derive(Deserialize)]
pub struct CreateChangeRequestPayload {
    pub project_id: Option<String>,
    pub target_id: String,
    pub target_title: String,
    pub title: String,
    pub description: String,
    pub change_type: String,
    pub diffs: Vec<FieldDiff>,
    pub actor_user_id: Option<String>,
}

#[derive(Deserialize)]
pub struct ReviewChangeRequestPayload {
    pub action: String,
    pub comment: Option<String>,
    pub actor_user_id: Option<String>,
}

#[derive(Deserialize)]
pub struct RevertRevisionPayload {
    pub reason: Option<String>,
    pub actor_user_id: Option<String>,
}

pub async fn create_change_request_handler(
    State(rs): State<RouterState>,
    Json(req): Json<CreateChangeRequestPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    if req.title.trim().is_empty() || req.diffs.is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Title and at least one field diff are required".to_string()));
    }
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let author = store.governance.require_contributor(req.actor_user_id.as_deref())?;
        let pr_number = store.governance.next_pr_number();
        let base_hash = store
            .governance
            .latest_hash(&req.target_id)
            .unwrap_or_else(|| "a1f40b9".to_string());
        let project_id = req
            .project_id
            .filter(|s| !s.trim().is_empty())
            .or_else(|| {
                store
                    .governance
                    .projects
                    .iter()
                    .find(|p| p.status == "active" && p.member_ids.contains(&author.id))
                    .map(|p| p.id.clone())
            })
            .unwrap_or_else(|| "proj_1".to_string());
        let cr = ChangeRequest {
            id: format!("cr_{}", GovernanceState::short_hash()),
            pr_number,
            project_id: project_id.clone(),
            target_id: req.target_id.clone(),
            target_title: req.target_title.clone(),
            base_hash: base_hash.clone(),
            title: req.title.trim().to_string(),
            description: req.description.trim().to_string(),
            change_type: if req.change_type == "fix" { "fix".to_string() } else { "update".to_string() },
            author_id: author.id.clone(),
            author_name: author.name.clone(),
            author_role: author.role.clone(),
            status: "open".to_string(),
            diffs: req.diffs,
            reviewer_id: None,
            reviewer_name: None,
            review_comment: None,
            merged_commit_hash: None,
            created_at: now.clone(),
            updated_at: now.clone(),
        };
        if let Some(m) = store.governance.members.iter_mut().find(|m| m.id == author.id) {
            m.active_task = Some(format!("Proposed CR #{}: {}", pr_number, cr.title));
            m.last_active_at = now.clone();
        }
        store.governance.change_requests.insert(0, cr.clone());
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id,
            actor_id: author.id,
            actor_name: author.name,
            actor_role: author.role,
            action: "opened_cr".to_string(),
            target_id: Some(req.target_id),
            target_title: Some(req.target_title),
            commit_hash: Some(base_hash),
            summary: format!("Opened CR #{}: {}", pr_number, cr.title),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "opened_cr" }));
    Ok(Json(state))
}

pub async fn review_change_request_handler(
    State(rs): State<RouterState>,
    Path(id): Path<String>,
    Json(req): Json<ReviewChangeRequestPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let idx = store
            .governance
            .change_requests
            .iter()
            .position(|c| c.id == id)
            .ok_or((StatusCode::NOT_FOUND, "Change request not found".to_string()))?;

        let cr_clone = store.governance.change_requests[idx].clone();
        let comment = req.comment.clone().filter(|s| !s.trim().is_empty());

        if req.action == "approve_merge" {
            let new_hash = GovernanceState::short_hash();
            let rev = DocumentRevision {
                hash: new_hash.clone(),
                parent_hash: Some(cr_clone.base_hash.clone()),
                project_id: cr_clone.project_id.clone(),
                target_id: cr_clone.target_id.clone(),
                target_title: cr_clone.target_title.clone(),
                author_id: cr_clone.author_id.clone(),
                author_name: cr_clone.author_name.clone(),
                author_role: cr_clone.author_role.clone(),
                timestamp: now.clone(),
                change_type: cr_clone.change_type.clone(),
                message: format!("Merged CR #{}: {}", cr_clone.pr_number, cr_clone.title),
                diffs: cr_clone.diffs.clone(),
                status: "committed".to_string(),
                change_request_id: Some(cr_clone.id.clone()),
            };
            store.governance.revisions.insert(0, rev);
            let cr_mut = &mut store.governance.change_requests[idx];
            cr_mut.status = "merged".to_string();
            cr_mut.reviewer_id = Some(admin.id.clone());
            cr_mut.reviewer_name = Some(admin.name.clone());
            cr_mut.review_comment = comment;
            cr_mut.merged_commit_hash = Some(new_hash.clone());
            cr_mut.updated_at = now.clone();

            if let Some(art) = store.artifacts.iter_mut().find(|a| a.id == cr_clone.target_id) {
                art.version += 1;
            }
            if let Some(ms) = store.governance.milestones.iter_mut().find(|m| m.step_id == "offset_resolution") {
                ms.status = "completed".to_string();
                ms.completed_by = Some(admin.name.clone());
                ms.completed_at = Some(now.clone());
                ms.detail = format!("Merged CR #{} ({})", cr_clone.pr_number, new_hash);
            }
            store.governance.push_activity(ActivityEvent {
                id: format!("ev_{}", GovernanceState::short_hash()),
                project_id: cr_clone.project_id.clone(),
                actor_id: admin.id,
                actor_name: admin.name,
                actor_role: admin.role,
                action: "merged_cr".to_string(),
                target_id: Some(cr_clone.target_id),
                target_title: Some(cr_clone.target_title),
                commit_hash: Some(new_hash),
                summary: format!("Approved & merged CR #{}: {}", cr_clone.pr_number, cr_clone.title),
                timestamp: now,
            });
        } else {
            let status = if req.action == "reject" { "rejected" } else { "changes_requested" };
            let cr_mut = &mut store.governance.change_requests[idx];
            cr_mut.status = status.to_string();
            cr_mut.reviewer_id = Some(admin.id.clone());
            cr_mut.reviewer_name = Some(admin.name.clone());
            cr_mut.review_comment = comment.clone();
            cr_mut.updated_at = now.clone();
            store.governance.push_activity(ActivityEvent {
                id: format!("ev_{}", GovernanceState::short_hash()),
                project_id: cr_clone.project_id.clone(),
                actor_id: admin.id,
                actor_name: admin.name,
                actor_role: admin.role,
                action: "requested_changes".to_string(),
                target_id: Some(cr_clone.target_id),
                target_title: Some(cr_clone.target_title),
                commit_hash: Some(cr_clone.base_hash),
                summary: format!(
                    "Marked CR #{} as {}: {}",
                    cr_clone.pr_number,
                    status,
                    comment.unwrap_or_else(|| "Needs revision".to_string())
                ),
                timestamp: now,
            });
        }
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "review_cr" }));
    rs.shared.emit_event("checklist:updated", serde_json::json!({ "source": "governance" }));
    Ok(Json(state))
}

pub async fn revert_revision_handler(
    State(rs): State<RouterState>,
    Path(hash): Path<String>,
    Json(req): Json<RevertRevisionPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let orig = store
            .governance
            .revisions
            .iter()
            .find(|r| r.hash == hash)
            .cloned()
            .ok_or((StatusCode::NOT_FOUND, "Revision hash not found".to_string()))?;
        let new_hash = GovernanceState::short_hash();
        let inverted: Vec<FieldDiff> = orig
            .diffs
            .iter()
            .map(|d| FieldDiff {
                field_key: d.field_key.clone(),
                field_label: d.field_label.clone(),
                before_value: d.after_value.clone(),
                after_value: d.before_value.clone(),
                unit: d.unit.clone(),
                source_ref: format!("Revert of {}", orig.hash),
            })
            .collect();
        let parent = store.governance.latest_hash(&orig.target_id);
        let reason = req.reason.unwrap_or_else(|| format!("Reverted revision {}", orig.hash));
        store.governance.revisions.insert(
            0,
            DocumentRevision {
                hash: new_hash.clone(),
                parent_hash: parent,
                project_id: orig.project_id.clone(),
                target_id: orig.target_id.clone(),
                target_title: orig.target_title.clone(),
                author_id: admin.id.clone(),
                author_name: admin.name.clone(),
                author_role: admin.role.clone(),
                timestamp: now.clone(),
                change_type: "revert".to_string(),
                message: format!("Revert {} - {}", orig.hash, reason),
                diffs: inverted,
                status: "reverted".to_string(),
                change_request_id: None,
            },
        );
        if let Some(art) = store.artifacts.iter_mut().find(|a| a.id == orig.target_id) {
            art.version += 1;
            art.verification_status = "pending_human_verification".to_string();
        }
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: orig.project_id,
            actor_id: admin.id,
            actor_name: admin.name,
            actor_role: admin.role,
            action: "reverted_revision".to_string(),
            target_id: Some(orig.target_id),
            target_title: Some(orig.target_title),
            commit_hash: Some(new_hash),
            summary: format!("Reverted commit {} ({})", orig.hash, reason),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "revert" }));
    Ok(Json(state))
}
