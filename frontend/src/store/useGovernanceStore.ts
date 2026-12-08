import { create } from 'zustand';
import type { FieldDiff, GovernanceState, Project, TeamMember, TeamRole } from './governanceTypes';
import {
  acceptInviteApi,
  createChangeRequestApi,
  createProjectApi,
  createReleaseTagApi,
  fetchGovernanceStateApi,
  inviteMemberApi,
  loginApi,
  mergeProjectsApi,
  requestTransferApi,
  respondTransferApi,
  revertRevisionApi,
  reviewChangeRequestApi,
  switchUserApi,
} from '../lib/governanceApi';

const AUTH_KEY = 'ssca_auth_user';

function loadSavedUser(): TeamMember | null {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as TeamMember) : null;
  } catch {
    return null;
  }
}

interface GovernanceStore {
  authUser: TeamMember | null;
  governance: GovernanceState | null;
  loading: boolean;
  error: string | null;
  openCrModal: boolean;
  setOpenCrModal: (v: boolean) => void;
  login: (email: string, password: string) => Promise<TeamMember>;
  logout: () => void;
  refreshGovernance: () => Promise<void>;
  getActiveUser: () => TeamMember | null;
  getVisibleProjects: () => Project[];
  isAdmin: () => boolean;
  canContribute: () => boolean;
  switchUser: (userId: string) => Promise<void>;
  inviteMember: (p: { name: string; email: string; role: TeamRole; title: string }) => Promise<void>;
  acceptInvite: (memberId: string) => Promise<void>;
  createChangeRequest: (p: {
    project_id?: string;
    target_id: string;
    target_title: string;
    title: string;
    description: string;
    change_type: 'update' | 'fix';
    diffs: FieldDiff[];
  }) => Promise<void>;
  reviewChangeRequest: (
    id: string,
    action: 'approve_merge' | 'request_changes' | 'reject',
    comment: string,
  ) => Promise<void>;
  revertRevision: (hash: string, reason: string) => Promise<void>;
  createReleaseTag: (p: {
    tag_name: string;
    target_id: string;
    target_title: string;
    notes?: string;
  }) => Promise<void>;
  createProject: (p: {
    name: string;
    code: string;
    team_name: string;
    description?: string;
    member_ids: string[];
  }) => Promise<void>;
  requestTransfer: (memberId: string, toProjectId: string) => Promise<void>;
  respondTransfer: (transferId: string, action: 'approve' | 'decline') => Promise<void>;
  mergeProjects: (p: {
    source_project_ids: string[];
    target_name: string;
    target_code?: string;
    target_team_name?: string;
  }) => Promise<void>;
}

export const useGovernanceStore = create<GovernanceStore>((set, get) => ({
  authUser: loadSavedUser(),
  governance: null,
  loading: false,
  error: null,
  openCrModal: false,
  setOpenCrModal: (v) => set({ openCrModal: v }),

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { user, governance } = await loginApi(email, password);
      try {
        sessionStorage.setItem(AUTH_KEY, JSON.stringify(user));
      } catch {
      }
      set({ authUser: user, governance, loading: false, error: null });
      return user;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      set({ loading: false, error: msg });
      throw e;
    }
  },

  logout: () => {
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
    }
    set({ authUser: null, error: null, openCrModal: false });
  },

  refreshGovernance: async () => {
    try {
      const governance = await fetchGovernanceStateApi();
      const cur = get().authUser;
      const synced = cur ? governance.members.find((m) => m.id === cur.id) ?? cur : null;
      set({ governance, authUser: synced, error: null });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  getActiveUser: () => {
    const auth = get().authUser;
    if (auth) return auth;
    const g = get().governance;
    if (!g) return null;
    return g.members.find((m) => m.id === g.active_user_id) ?? g.members[0] ?? null;
  },

  getVisibleProjects: () => {
    const projects = get().governance?.projects ?? [];
    const user = get().getActiveUser();
    if (!user) return [];
    if (user.role === 'admin') return projects;
    return projects.filter((p) => p.member_ids.includes(user.id));
  },

  isAdmin: () => get().getActiveUser()?.role === 'admin',

  canContribute: () => {
    const role = get().getActiveUser()?.role;
    return role === 'admin' || role === 'auditor';
  },

  switchUser: async (userId) => {
    set({ loading: true, error: null });
    try {
      const governance = await switchUserApi(userId);
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
    }
  },

  inviteMember: async (p) => {
    set({ loading: true, error: null });
    try {
      const actor_user_id = get().governance?.active_user_id;
      const governance = await inviteMemberApi({ ...p, actor_user_id });
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  acceptInvite: async (memberId) => {
    set({ loading: true, error: null });
    try {
      const governance = await acceptInviteApi(memberId);
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
    }
  },

  createChangeRequest: async (p) => {
    set({ loading: true, error: null });
    try {
      const actor_user_id = get().governance?.active_user_id;
      const governance = await createChangeRequestApi({ ...p, actor_user_id });
      set({ governance, loading: false, openCrModal: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  reviewChangeRequest: async (id, action, comment) => {
    set({ loading: true, error: null });
    try {
      const actorUserId = get().governance?.active_user_id;
      const governance = await reviewChangeRequestApi(id, action, comment, actorUserId);
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  revertRevision: async (hash, reason) => {
    set({ loading: true, error: null });
    try {
      const actorUserId = get().governance?.active_user_id;
      const governance = await revertRevisionApi(hash, reason, actorUserId);
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  createReleaseTag: async (p) => {
    set({ loading: true, error: null });
    try {
      const actor_user_id = get().authUser?.id ?? get().governance?.active_user_id;
      const governance = await createReleaseTagApi({ ...p, actor_user_id });
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  createProject: async (p) => {
    set({ loading: true, error: null });
    try {
      const actor_user_id = get().authUser?.id ?? get().governance?.active_user_id;
      const governance = await createProjectApi({ ...p, actor_user_id });
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  requestTransfer: async (memberId, toProjectId) => {
    set({ loading: true, error: null });
    try {
      const actor_user_id = get().authUser?.id ?? get().governance?.active_user_id;
      const governance = await requestTransferApi({ member_id: memberId, to_project_id: toProjectId, actor_user_id });
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },

  respondTransfer: async (transferId, action) => {
    set({ loading: true, error: null });
    try {
      const governance = await respondTransferApi(transferId, action);
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
    }
  },

  mergeProjects: async (p) => {
    set({ loading: true, error: null });
    try {
      const actor_user_id = get().authUser?.id ?? get().governance?.active_user_id;
      const governance = await mergeProjectsApi({ ...p, actor_user_id });
      set({ governance, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
      throw e;
    }
  },
}));
