import { useEffect, useState } from 'react';
import { ShieldCheck, Users, GitPullRequest, Activity, LogOut, CheckCircle2, GitCommit, Lock, FolderKanban } from 'lucide-react';
import { useGovernanceStore } from '../store/useGovernanceStore';
import { useSscaStore } from '../store/useSscaStore';
import { LiveActivityPipeline } from '../components/governance/LiveActivityPipeline';
import { ChangeRequestList } from '../components/governance/ChangeRequestList';
import { RevisionGraphPanel } from '../components/governance/RevisionGraphPanel';
import { TeamRbacPanel } from '../components/governance/TeamRbacPanel';
import { ProjectsManagerPanel } from '../components/governance/ProjectsManagerPanel';

type AdminTab = 'overview' | 'projects' | 'approvals' | 'members' | 'activity';

export function AdminDashboardPage() {
  const { authUser, governance, refreshGovernance, logout } = useGovernanceStore();
  const { artifacts, verifyArtifact, refreshWorkspace } = useSscaStore();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [approvalProjectId, setApprovalProjectId] = useState<string>('all');
  const [progressProjectId, setProgressProjectId] = useState<string>('');
  const [lockingId, setLockingId] = useState<string | null>(null);

  useEffect(() => {
    refreshGovernance().catch(() => {});
    refreshWorkspace().catch(() => {});
  }, [refreshGovernance, refreshWorkspace]);

  const projects = governance?.projects ?? [];
  const members = governance?.members ?? [];
  const revisions = governance?.revisions ?? [];
  const prs = governance?.change_requests ?? [];
  const milestones = governance?.milestones ?? [];
  const feed = governance?.activity_feed ?? [];
  const releases = governance?.releases ?? [];

  const activeProjects = projects.filter((p) => p.status === 'active');
  const currentProgressProj =
    projects.find((p) => p.id === progressProjectId) ?? activeProjects[0] ?? projects[0];
  const progressMilestones = currentProgressProj
    ? milestones.filter((m) => m.project_id === currentProgressProj.id)
    : milestones;

  const openPrs = prs.filter((p) => p.status === 'open' || p.status === 'changes_requested');
  const filteredPrs =
    approvalProjectId === 'all' ? prs : prs.filter((p) => p.project_id === approvalProjectId);
  const filteredRevs =
    approvalProjectId === 'all'
      ? revisions
      : revisions.filter((r) => r.project_id === approvalProjectId);

  const pendingDocs = artifacts.filter((a) => a.verificationStatus !== 'verified');
  const doneSteps = progressMilestones.filter((m) => m.status === 'completed').length;
  const progressPct = progressMilestones.length
    ? Math.round((doneSteps / progressMilestones.length) * 100)
    : 0;

  const handleQuickLock = async (artifactId: string) => {
    setLockingId(artifactId);
    try {
      await verifyArtifact(
        artifactId,
        authUser?.name ?? 'Admin',
        'Approved & locked from Admin Control Console',
      );
    } finally {
      setLockingId(null);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#061216] text-slate-100">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#14252C] bg-[#081014] px-5">
        <div className="flex items-center gap-4">
          <span
            className="text-lg font-bold italic tracking-wider text-[#C8F904]"
            style={{ fontFamily: "'Chakra Petch', sans-serif" }}
          >
            SSCA
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#C8F904]/40 bg-[#C8F904]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C8F904]">
            <ShieldCheck className="h-3 w-3" />
            Admin Control Portal
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C8F904]/20 text-[10px] font-bold text-[#C8F904]">
              {authUser?.avatar_initials}
            </span>
            <span className="font-medium text-white">{authUser?.name}</span>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-rose-400/40 hover:text-rose-300 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log Out
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
              <div className="text-[11px] text-slate-400">Active Projects</div>
              <div className="mt-1 text-2xl font-bold text-white">{activeProjects.length}</div>
              <div className="mt-1 text-[11px] text-cyan-300">{projects.length} total projects</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
              <div className="text-[11px] text-slate-400">Pending Approvals</div>
              <div className="mt-1 text-2xl font-bold text-[#C8F904]">
                {openPrs.length + pendingDocs.length}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {openPrs.length} change requests · {pendingDocs.length} draft filings
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
              <div className="text-[11px] text-slate-400">Selected Project Progress</div>
              <div className="mt-1 text-2xl font-bold text-white">{progressPct}%</div>
              <div className="mt-1 text-[11px] text-slate-400 truncate">
                {currentProgressProj?.code ?? 'N/A'} · {doneSteps}/{progressMilestones.length} gates
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
              <div className="text-[11px] text-slate-400">Workspace Members</div>
              <div className="mt-1 text-2xl font-bold text-white">{members.length}</div>
              <div className="mt-1 text-[11px] text-emerald-300">
                {members.filter((m) => m.invite_status === 'active').length} active ·{' '}
                {members.filter((m) => m.invite_status === 'pending').length} pending
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-2">
            {(
              [
                ['overview', 'Project Progress', CheckCircle2],
                ['projects', `Projects & Merge (${projects.length})`, FolderKanban],
                ['approvals', `Approvals & History (${openPrs.length})`, GitPullRequest],
                ['members', `Members & Invitations (${members.length})`, Users],
                ['activity', 'Member Activity Log', Activity],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                  tab === key
                    ? 'bg-[#C8F904]/15 text-[#C8F904]'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setProgressProjectId(p.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      currentProgressProj?.id === p.id
                        ? 'border-[#C8F904]/50 bg-[#C8F904]/15 text-[#C8F904]'
                        : 'border-white/10 bg-[#0b1c21] text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="font-mono mr-1.5">{p.code}</span>
                    {p.name}
                  </button>
                ))}
              </div>

              <LiveActivityPipeline
                milestones={progressMilestones}
                members={members}
                activityFeed={feed}
              />

              <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4 space-y-2">
                <h3 className="text-sm font-semibold text-white">Document Verification Queue</h3>
                {artifacts.map((art) => {
                  const verified = art.verificationStatus === 'verified';
                  return (
                    <div
                      key={art.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">{art.title}</span>{' '}
                        <span className="font-mono text-[#C8F904]">v{art.version}</span>
                      </div>
                      {verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                          <Lock className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <button
                          disabled={lockingId === art.id}
                          onClick={() => handleQuickLock(art.id)}
                          className="rounded-lg bg-[#C8F904] px-3 py-1.5 text-xs font-bold text-[#061216] hover:brightness-110 disabled:opacity-50"
                        >
                          {lockingId === art.id ? 'Locking...' : 'Approve & Lock Filing'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'projects' && <ProjectsManagerPanel projects={projects} members={members} transfers={governance?.team_transfers ?? []} />}

          {tab === 'approvals' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setApprovalProjectId('all')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    approvalProjectId === 'all'
                      ? 'border-[#C8F904]/50 bg-[#C8F904]/15 text-[#C8F904]'
                      : 'border-white/10 bg-[#0b1c21] text-slate-300'
                  }`}
                >
                  All Projects ({openPrs.length})
                </button>
                {projects.map((p) => {
                  const count = openPrs.filter((c) => c.project_id === p.id).length;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setApprovalProjectId(p.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        approvalProjectId === p.id
                          ? 'border-[#C8F904]/50 bg-[#C8F904]/15 text-[#C8F904]'
                          : 'border-white/10 bg-[#0b1c21] text-slate-300 hover:text-white'
                      }`}
                    >
                      <span className="font-mono">{p.code}</span>
                      <span>{p.team_name}</span>
                      <span className="rounded-full bg-white/10 px-1.5 text-[10px]">{count}</span>
                    </button>
                  );
                })}
              </div>

              <ChangeRequestList changeRequests={filteredPrs} />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                  <GitCommit className="h-3.5 w-3.5 text-[#C8F904]" />
                  Revision History &amp; Rollback ({filteredRevs.length})
                </h3>
                <RevisionGraphPanel revisions={filteredRevs} />
              </div>
            </div>
          )}

          {tab === 'members' && <TeamRbacPanel members={members} releases={releases} projects={projects} />}

          {tab === 'activity' && (
            <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4 space-y-2">
              <h3 className="text-sm font-semibold text-white mb-2">Complete Member Activity Audit</h3>
              {feed.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{ev.actor_name}</span>{' '}
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-slate-300 mr-1.5">
                      {ev.actor_role}
                    </span>
                    <span className="text-slate-300">{ev.summary}</span>
                    {ev.commit_hash && (
                      <span className="ml-2 font-mono text-[10px] text-[#C8F904]">@{ev.commit_hash}</span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                    {ev.timestamp.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
