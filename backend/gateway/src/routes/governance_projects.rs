use axum::{extract::State, http::StatusCode, Json};
use chrono::Utc;
use serde::Deserialize;
use std::collections::HashSet;

use crate::governance_models::{
    ActivityEvent, DocumentRevision, FieldDiff, FilingMilestone, GovernanceState, Project,
};
use crate::routes::RouterState;

#[derive(Deserialize)]
pub struct CreateProjectPayload {
    pub name: String,
    pub code: String,
    pub team_name: String,
    pub description: Option<String>,
    pub member_ids: Vec<String>,
    pub actor_user_id: Option<String>,
}

#[derive(Deserialize)]
pub struct MergeProjectsPayload {
    pub source_project_ids: Vec<String>,
    pub target_name: String,
    pub target_code: Option<String>,
    pub target_team_name: Option<String>,
    pub actor_user_id: Option<String>,
}

pub async fn create_project_handler(
    State(rs): State<RouterState>,
    Json(req): Json<CreateProjectPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    if req.name.trim().is_empty() || req.team_name.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Project name and team name are required".to_string()));
    }
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let pid = format!("proj_{}", GovernanceState::short_hash());
        let mut member_ids = req.member_ids;
        if !member_ids.contains(&admin.id) {
            member_ids.insert(0, admin.id.clone());
        }
        let code = if req.code.trim().is_empty() {
            format!("PRJ-{}", store.governance.projects.len() + 1)
        } else {
            req.code.trim().to_uppercase()
        };
        let proj = Project {
            id: pid.clone(),
            code: code.clone(),
            name: req.name.trim().to_string(),
            team_name: req.team_name.trim().to_string(),
            description: req.description.unwrap_or_else(|| "Assigned compliance audit project".to_string()),
            status: "active".to_string(),
            member_ids,
            merged_into: None,
            created_by: admin.name.clone(),
            created_at: now.clone(),
        };
        store.governance.projects.push(proj.clone());
        for (step_id, label, owner_role, status, detail) in [
            ("ingestion", "Evidence Extraction", "auditor", "in_progress", "Upload scattered project files"),
            ("reconciliation", "Cross-Format Audit", "auditor", "pending", "Normalize & check linearity"),
            ("offset_resolution", "Cap Breach Resolution", "admin", "pending", "Review offset & tax options"),
            ("admin_signoff", "Admin Verification Lock", "admin", "pending", "Final Admin Step 2 sign-off"),
            ("release_tag", "Official Filing Release", "admin", "pending", "Tag immutable filing bundle"),
        ] {
            store.governance.milestones.push(FilingMilestone {
                step_id: step_id.to_string(),
                project_id: pid.clone(),
                label: label.to_string(),
                owner_role: owner_role.to_string(),
                status: status.to_string(),
                completed_by: None,
                completed_at: None,
                detail: detail.to_string(),
            });
        }
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: pid,
            actor_id: admin.id,
            actor_name: admin.name,
            actor_role: admin.role,
            action: "created_project".to_string(),
            target_id: None,
            target_title: Some(proj.name.clone()),
            commit_hash: None,
            summary: format!("Created project {} ({}) for {}", proj.name, code, proj.team_name),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "create_project" }));
    Ok(Json(state))
}

pub async fn merge_projects_handler(
    State(rs): State<RouterState>,
    Json(req): Json<MergeProjectsPayload>,
) -> Result<Json<GovernanceState>, (StatusCode, String)> {
    if req.source_project_ids.len() < 2 || req.target_name.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "Select at least 2 projects and provide a consolidated project name".to_string()));
    }
    let now = Utc::now().to_rfc3339();
    let state = {
        let mut store = rs.shared.store.write().await;
        let admin = store.governance.require_admin(req.actor_user_id.as_deref())?;
        let source_set: HashSet<String> = req.source_project_ids.iter().cloned().collect();
        let mut combined_members: HashSet<String> = HashSet::new();
        combined_members.insert(admin.id.clone());
        let mut source_names: Vec<String> = Vec::new();
        for p in store.governance.projects.iter() {
            if source_set.contains(&p.id) {
                source_names.push(format!("{} ({})", p.name, p.code));
                for mid in &p.member_ids {
                    combined_members.insert(mid.clone());
                }
            }
        }
        if source_names.len() < 2 {
            return Err((StatusCode::BAD_REQUEST, "At least 2 valid projects are required to merge".to_string()));
        }
        let merged_id = format!("proj_merged_{}", GovernanceState::short_hash());
        let merged_code = req
            .target_code
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| format!("CONSOL-{}", store.governance.projects.len() + 1));
        let merged_team = req
            .target_team_name
            .filter(|s| !s.trim().is_empty())
            .unwrap_or_else(|| "Consolidated Compliance Team".to_string());
        for p in store.governance.projects.iter_mut() {
            if source_set.contains(&p.id) {
                p.status = "merged".to_string();
                p.merged_into = Some(merged_id.clone());
            }
        }
        store.governance.projects.insert(
            0,
            Project {
                id: merged_id.clone(),
                code: merged_code.clone(),
                name: req.target_name.trim().to_string(),
                team_name: merged_team,
                description: format!("Consolidated merge of: {}", source_names.join(" + ")),
                status: "active".to_string(),
                member_ids: combined_members.into_iter().collect(),
                merged_into: None,
                created_by: admin.name.clone(),
                created_at: now.clone(),
            },
        );
        for cr in store.governance.change_requests.iter_mut() {
            if source_set.contains(&cr.project_id) {
                cr.project_id = merged_id.clone();
            }
        }
        let rev_hash = GovernanceState::short_hash();
        let parent_hash = store.governance.revisions.first().map(|r| r.hash.clone());
        store.governance.revisions.insert(
            0,
            DocumentRevision {
                hash: rev_hash.clone(),
                parent_hash,
                project_id: merged_id.clone(),
                target_id: merged_id.clone(),
                target_title: req.target_name.trim().to_string(),
                author_id: admin.id.clone(),
                author_name: admin.name.clone(),
                author_role: admin.role.clone(),
                timestamp: now.clone(),
                change_type: "update".to_string(),
                message: format!("Merged {} projects into {} ({})", source_names.len(), req.target_name.trim(), merged_code),
                diffs: vec![FieldDiff {
                    field_key: "merged_projects".to_string(),
                    field_label: "Consolidated Scope".to_string(),
                    before_value: format!("{} separate projects", source_names.len()),
                    after_value: source_names.join(", "),
                    unit: "projects".to_string(),
                    source_ref: "Admin Project Merge".to_string(),
                }],
                status: "committed".to_string(),
                change_request_id: None,
            },
        );
        for (step_id, label, owner_role, status, detail) in [
            ("ingestion", "Consolidated Evidence", "auditor", "completed", "Merged from source projects"),
            ("reconciliation", "Cross-Project Audit", "auditor", "completed", "Revisions unified"),
            ("offset_resolution", "Group Cap Reconciliation", "admin", "in_progress", "Review consolidated PRs"),
            ("admin_signoff", "Admin Final Sign-Off", "admin", "pending", "Step 2 lock on consolidated filing"),
            ("release_tag", "Group Filing Release", "admin", "pending", "Tag consolidated filing release"),
        ] {
            store.governance.milestones.push(FilingMilestone {
                step_id: step_id.to_string(),
                project_id: merged_id.clone(),
                label: label.to_string(),
                owner_role: owner_role.to_string(),
                status: status.to_string(),
                completed_by: if status == "completed" { Some(admin.name.clone()) } else { None },
                completed_at: if status == "completed" { Some(now.clone()) } else { None },
                detail: detail.to_string(),
            });
        }
        store.governance.push_activity(ActivityEvent {
            id: format!("ev_{}", GovernanceState::short_hash()),
            project_id: merged_id,
            actor_id: admin.id,
            actor_name: admin.name,
            actor_role: admin.role,
            action: "merged_projects".to_string(),
            target_id: None,
            target_title: Some(req.target_name.trim().to_string()),
            commit_hash: Some(rev_hash),
            summary: format!("Merged {} projects into {}", source_names.len(), req.target_name.trim()),
            timestamp: now,
        });
        store.governance.clone()
    };
    rs.shared.persist().await;
    rs.shared.emit_event("governance:updated", serde_json::json!({ "action": "merge_projects" }));
    Ok(Json(state))
}
