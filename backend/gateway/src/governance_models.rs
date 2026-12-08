use axum::http::StatusCode;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub fn default_project_id() -> String {
    "proj_1".to_string()
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub code: String,
    pub name: String,
    pub team_name: String,
    pub description: String,
    pub status: String,
    pub member_ids: Vec<String>,
    pub merged_into: Option<String>,
    pub created_by: String,
    pub created_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TeamMember {
    pub id: String,
    pub name: String,
    pub email: String,
    pub role: String,
    pub title: String,
    pub avatar_initials: String,
    pub invite_status: String,
    pub invited_by: String,
    pub invited_at: String,
    pub active_task: Option<String>,
    pub last_active_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FieldDiff {
    pub field_key: String,
    pub field_label: String,
    pub before_value: String,
    pub after_value: String,
    pub unit: String,
    pub source_ref: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct DocumentRevision {
    pub hash: String,
    pub parent_hash: Option<String>,
    #[serde(default = "default_project_id")]
    pub project_id: String,
    pub target_id: String,
    pub target_title: String,
    pub author_id: String,
    pub author_name: String,
    pub author_role: String,
    pub timestamp: String,
    pub change_type: String,
    pub message: String,
    pub diffs: Vec<FieldDiff>,
    pub status: String,
    pub change_request_id: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ChangeRequest {
    pub id: String,
    pub pr_number: i32,
    #[serde(default = "default_project_id")]
    pub project_id: String,
    pub target_id: String,
    pub target_title: String,
    pub base_hash: String,
    pub title: String,
    pub description: String,
    pub change_type: String,
    pub author_id: String,
    pub author_name: String,
    pub author_role: String,
    pub status: String,
    pub diffs: Vec<FieldDiff>,
    pub reviewer_id: Option<String>,
    pub reviewer_name: Option<String>,
    pub review_comment: Option<String>,
    pub merged_commit_hash: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ActivityEvent {
    pub id: String,
    #[serde(default = "default_project_id")]
    pub project_id: String,
    pub actor_id: String,
    pub actor_name: String,
    pub actor_role: String,
    pub action: String,
    pub target_id: Option<String>,
    pub target_title: Option<String>,
    pub commit_hash: Option<String>,
    pub summary: String,
    pub timestamp: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FilingMilestone {
    pub step_id: String,
    #[serde(default = "default_project_id")]
    pub project_id: String,
    pub label: String,
    pub owner_role: String,
    pub status: String,
    pub completed_by: Option<String>,
    pub completed_at: Option<String>,
    pub detail: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ReleaseTag {
    pub id: String,
    pub tag_name: String,
    pub commit_hash: String,
    pub target_id: String,
    pub target_title: String,
    pub created_by: String,
    pub created_at: String,
    pub notes: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TeamTransferRequest {
    pub id: String,
    pub member_id: String,
    pub member_name: String,
    pub member_email: String,
    pub from_project_id: Option<String>,
    pub from_team_name: String,
    pub to_project_id: String,
    pub to_project_code: String,
    pub to_team_name: String,
    pub requested_by: String,
    pub status: String,
    pub created_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GovernanceState {
    pub active_user_id: String,
    #[serde(default = "crate::governance_seed::default_projects")]
    pub projects: Vec<Project>,
    pub members: Vec<TeamMember>,
    pub revisions: Vec<DocumentRevision>,
    pub change_requests: Vec<ChangeRequest>,
    pub activity_feed: Vec<ActivityEvent>,
    pub milestones: Vec<FilingMilestone>,
    #[serde(default)]
    pub releases: Vec<ReleaseTag>,
    #[serde(default)]
    pub team_transfers: Vec<TeamTransferRequest>,
}

impl GovernanceState {
    pub fn short_hash() -> String {
        Uuid::new_v4().simple().to_string()[..7].to_string()
    }

    pub fn resolve_actor(&self, actor_id: Option<&str>) -> Option<&TeamMember> {
        let lookup = actor_id.filter(|s| !s.trim().is_empty()).unwrap_or(&self.active_user_id);
        self.members.iter().find(|m| m.id == lookup && m.invite_status == "active")
    }

    pub fn require_admin(&self, actor_id: Option<&str>) -> Result<TeamMember, (StatusCode, String)> {
        let member = self
            .resolve_actor(actor_id)
            .cloned()
            .ok_or((StatusCode::FORBIDDEN, "Active workspace member required".to_string()))?;
        if member.role != "admin" {
            return Err((
                StatusCode::FORBIDDEN,
                format!("Admin approval required. '{}' has role '{}'.", member.name, member.role),
            ));
        }
        Ok(member)
    }

    pub fn require_contributor(&self, actor_id: Option<&str>) -> Result<TeamMember, (StatusCode, String)> {
        let member = self
            .resolve_actor(actor_id)
            .cloned()
            .ok_or((StatusCode::FORBIDDEN, "Active workspace member required".to_string()))?;
        if member.role != "admin" && member.role != "auditor" {
            return Err((
                StatusCode::FORBIDDEN,
                format!("Contributor or Admin role required. '{}' is read-only viewer.", member.name),
            ));
        }
        Ok(member)
    }

    pub fn latest_hash(&self, target_id: &str) -> Option<String> {
        self.revisions.iter().find(|r| r.target_id == target_id).map(|r| r.hash.clone())
    }

    pub fn next_pr_number(&self) -> i32 {
        self.change_requests.iter().map(|c| c.pr_number).max().unwrap_or(0) + 1
    }

    pub fn push_activity(&mut self, ev: ActivityEvent) {
        self.activity_feed.insert(0, ev);
        if self.activity_feed.len() > 50 {
            self.activity_feed.truncate(50);
        }
    }

    pub fn record_verify_revision(&mut self, admin: &TeamMember, signer: &str, art_id: &str, title: &str, version: i32, now: &str) {
        let rev_hash = Self::short_hash();
        let parent = self.latest_hash(art_id);
        let pid = default_project_id();
        self.revisions.insert(0, DocumentRevision {
            hash: rev_hash.clone(), parent_hash: parent, project_id: pid.clone(), target_id: art_id.to_string(), target_title: title.to_string(),
            author_id: admin.id.clone(), author_name: signer.to_string(), author_role: admin.role.clone(),
            timestamp: now.to_string(), change_type: "verify".to_string(),
            message: format!("Admin Step 2 Verification & Lock (v{version})"), diffs: vec![],
            status: "verified".to_string(), change_request_id: None,
        });
        if let Some(ms) = self.milestones.iter_mut().find(|m| m.step_id == "admin_signoff") {
            ms.status = "completed".to_string();
            ms.completed_by = Some(signer.to_string());
            ms.completed_at = Some(now.to_string());
            ms.detail = format!("Locked v{version} @ {rev_hash}");
        }
        self.push_activity(ActivityEvent {
            id: format!("ev_{}", Self::short_hash()), project_id: pid, actor_id: admin.id.clone(), actor_name: signer.to_string(),
            actor_role: admin.role.clone(), action: "verified_artifact".to_string(),
            target_id: Some(art_id.to_string()), target_title: Some(title.to_string()),
            commit_hash: Some(rev_hash), summary: format!("Approved & locked {title} (v{version})"),
            timestamp: now.to_string(),
        });
    }
}
