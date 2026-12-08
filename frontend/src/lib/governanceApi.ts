import type { FieldDiff, GovernanceState, TeamMember, TeamRole } from '../store/governanceTypes';

async function parseResp<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function loginApi(
  email: string,
  password: string,
): Promise<{ user: TeamMember; governance: GovernanceState }> {
  return parseResp<{ user: TeamMember; governance: GovernanceState }>(
    await fetch('/api/governance/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),
  );
}

export async function fetchGovernanceStateApi(): Promise<GovernanceState> {
  return parseResp<GovernanceState>(await fetch('/api/governance/state'));
}

export async function switchUserApi(userId: string): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/switch-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
    }),
  );
}

export async function inviteMemberApi(payload: {
  name: string;
  email: string;
  role: TeamRole;
  title: string;
  actor_user_id?: string;
}): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function acceptInviteApi(memberId: string): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch(`/api/governance/invite/${memberId}/accept`, { method: 'POST' }),
  );
}

export async function createChangeRequestApi(payload: {
  project_id?: string;
  target_id: string;
  target_title: string;
  title: string;
  description: string;
  change_type: 'update' | 'fix';
  diffs: FieldDiff[];
  actor_user_id?: string;
}): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/change-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function reviewChangeRequestApi(
  id: string,
  action: 'approve_merge' | 'request_changes' | 'reject',
  comment: string,
  actorUserId?: string,
): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch(`/api/governance/change-requests/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, comment: comment || undefined, actor_user_id: actorUserId }),
    }),
  );
}

export async function revertRevisionApi(
  hash: string,
  reason: string,
  actorUserId?: string,
): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch(`/api/governance/revisions/${hash}/revert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason || undefined, actor_user_id: actorUserId }),
    }),
  );
}

export async function createReleaseTagApi(payload: {
  tag_name: string;
  target_id: string;
  target_title: string;
  notes?: string;
  actor_user_id?: string;
}): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/releases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function createProjectApi(payload: {
  name: string;
  code: string;
  team_name: string;
  description?: string;
  member_ids: string[];
  actor_user_id?: string;
}): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function requestTransferApi(payload: {
  member_id: string;
  to_project_id: string;
  actor_user_id?: string;
}): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/projects/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}

export async function respondTransferApi(
  transferId: string,
  action: 'approve' | 'decline',
): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch(`/api/governance/projects/transfer/${transferId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    }),
  );
}

export async function mergeProjectsApi(payload: {
  source_project_ids: string[];
  target_name: string;
  target_code?: string;
  target_team_name?: string;
  actor_user_id?: string;
}): Promise<GovernanceState> {
  return parseResp<GovernanceState>(
    await fetch('/api/governance/projects/merge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
}
