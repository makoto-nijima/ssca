export type TeamRole = 'admin' | 'auditor' | 'viewer';

export interface Project {
  id: string;
  code: string;
  name: string;
  team_name: string;
  description: string;
  status: 'active' | 'merged';
  member_ids: string[];
  merged_into?: string | null;
  created_by: string;
  created_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  title: string;
  avatar_initials: string;
  invite_status: 'active' | 'pending' | 'revoked';
  invited_by: string;
  invited_at: string;
  active_task?: string | null;
  last_active_at: string;
}

export interface FieldDiff {
  field_key: string;
  field_label: string;
  before_value: string;
  after_value: string;
  unit: string;
  source_ref: string;
}

export interface DocumentRevision {
  hash: string;
  parent_hash?: string | null;
  project_id: string;
  target_id: string;
  target_title: string;
  author_id: string;
  author_name: string;
  author_role: TeamRole;
  timestamp: string;
  change_type: 'init' | 'update' | 'fix' | 'verify' | 'revert';
  message: string;
  diffs: FieldDiff[];
  status: 'committed' | 'verified' | 'reverted';
  change_request_id?: string | null;
}

export interface ChangeRequest {
  id: string;
  pr_number: number;
  project_id: string;
  target_id: string;
  target_title: string;
  base_hash: string;
  title: string;
  description: string;
  change_type: 'update' | 'fix';
  author_id: string;
  author_name: string;
  author_role: TeamRole;
  status: 'open' | 'changes_requested' | 'merged' | 'rejected';
  diffs: FieldDiff[];
  reviewer_id?: string | null;
  reviewer_name?: string | null;
  review_comment?: string | null;
  merged_commit_hash?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityEvent {
  id: string;
  project_id: string;
  actor_id: string;
  actor_name: string;
  actor_role: TeamRole;
  action: string;
  target_id?: string | null;
  target_title?: string | null;
  commit_hash?: string | null;
  summary: string;
  timestamp: string;
}

export interface FilingMilestone {
  step_id: string;
  project_id: string;
  label: string;
  owner_role: TeamRole;
  status: 'completed' | 'in_progress' | 'blocked' | 'pending';
  completed_by?: string | null;
  completed_at?: string | null;
  detail: string;
}

export interface ReleaseTag {
  id: string;
  tag_name: string;
  commit_hash: string;
  target_id: string;
  target_title: string;
  created_by: string;
  created_at: string;
  notes: string;
}

export interface TeamTransferRequest {
  id: string;
  member_id: string;
  member_name: string;
  member_email: string;
  from_project_id?: string | null;
  from_team_name: string;
  to_project_id: string;
  to_project_code: string;
  to_team_name: string;
  requested_by: string;
  status: 'pending' | 'approved' | 'declined';
  created_at: string;
}

export interface GovernanceState {
  active_user_id: string;
  projects: Project[];
  members: TeamMember[];
  revisions: DocumentRevision[];
  change_requests: ChangeRequest[];
  activity_feed: ActivityEvent[];
  milestones: FilingMilestone[];
  releases: ReleaseTag[];
  team_transfers: TeamTransferRequest[];
}
