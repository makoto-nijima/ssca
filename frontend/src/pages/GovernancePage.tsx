import { useEffect, useState } from 'react';
import { GitPullRequest, GitCommit, Plus, ShieldCheck, FolderKanban, Mail } from 'lucide-react';
import { useGovernanceStore } from '../store/useGovernanceStore';
import { LiveActivityPipeline } from '../components/governance/LiveActivityPipeline';
import { ChangeRequestList } from '../components/governance/ChangeRequestList';
import { RevisionGraphPanel } from '../components/governance/RevisionGraphPanel';

type TabKey = 'prs' | 'history';

export function GovernancePage() {
  const { authUser, governance, refreshGovernance, canContribute, setOpenCrModal, getVisibleProjects, respondTransfer, loading } =
    useGovernanceStore();
  const [tab, setTab] = useState<TabKey>('prs');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  useEffect(() => {
    refreshGovernance();
  }, [refreshGovernance]);

  const myTransfers = (governance?.team_transfers ?? []).filter(
    (t) => t.member_id === authUser?.id && t.status === 'pending',
  );

  const myProjects = getVisibleProjects();
  const activeProj =
    myProjects.find((p) => p.id === selectedProjectId) ??
    myProjects.find((p) => p.status === 'active') ??
    myProjects[0] ??
    null;

  const pid = activeProj?.id ?? '';
  const scopedMilestones = (governance?.milestones ?? []).filter((m) => m.project_id === pid);
  const scopedMembers = (governance?.members ?? []).filter(
    (m) => activeProj?.member_ids.includes(m.id),
  );
  const scopedActivity = (governance?.activity_feed ?? []).filter((e) => e.project_id === pid);
  const scopedPrs = (governance?.change_requests ?? []).filter((c) => c.project_id === pid);
  const scopedRevs = (governance?.revisions ?? []).filter((r) => r.project_id === pid);
  const openPrCount = scopedPrs.filter((c) => c.status === 'open').length;

  return (
    <div className="flex-1 overflow-y-auto bg-[#061216] px-6 py-5">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#C8F904]" />
              <h1 className="text-lg font-bold text-white">Team Progress &amp; Document Revisions</h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Scoped strictly to your assigned project(s) and team workspace.
            </p>
          </div>

          {canContribute() && activeProj && (
            <button
              onClick={() => setOpenCrModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8F904] px-3.5 py-2 text-xs font-bold text-[#071317] hover:bg-[#d8ff38]"
            >
              <Plus className="h-4 w-4" />
              Propose Change Request
            </button>
          )}
        </div>

        {myTransfers.map((tr) => (
          <div key={tr.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-amber-300 mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-white">
                  Email Team Transfer Request from {tr.requested_by}
                </div>
                <div className="text-amber-200/90 mt-0.5">
                  You have been invited to join <span className="font-bold text-[#C8F904]">{tr.to_project_code} · {tr.to_team_name}</span>. Approving will automatically remove you from <span className="font-semibold">{tr.from_team_name}</span>.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={loading}
                onClick={() => respondTransfer(tr.id, 'decline')}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5"
              >
                Decline
              </button>
              <button
                disabled={loading}
                onClick={() => respondTransfer(tr.id, 'approve')}
                className="rounded-lg bg-[#C8F904] px-3.5 py-1.5 text-xs font-bold text-[#071317] hover:brightness-110"
              >
                Approve Transfer &amp; Switch Team
              </button>
            </div>
          </div>
        ))}

        {activeProj ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C8F904]/25 bg-[#0b1c21] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <FolderKanban className="h-4 w-4 text-[#C8F904]" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#C8F904]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C8F904]">
                      {activeProj.code}
                    </span>
                    <span className="text-sm font-semibold text-white">{activeProj.name}</span>
                  </div>
                  <div className="text-[11px] text-cyan-300 mt-0.5">
                    {activeProj.team_name} · {activeProj.description}
                  </div>
                </div>
              </div>

              {myProjects.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {myProjects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                        p.id === activeProj.id
                          ? 'bg-[#C8F904] text-[#071317] font-bold'
                          : 'border border-white/10 text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      {p.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <LiveActivityPipeline
              milestones={scopedMilestones}
              members={scopedMembers}
              activityFeed={scopedActivity}
            />

            <div className="flex items-center gap-2 border-b border-white/10 pb-2">
              <button
                onClick={() => setTab('prs')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'prs' ? 'bg-[#C8F904]/15 text-[#C8F904]' : 'text-slate-400 hover:text-white'
                }`}
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                Change Requests
                {openPrCount > 0 && (
                  <span className="rounded-full bg-[#C8F904] px-1.5 text-[10px] font-bold text-[#071317]">
                    {openPrCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setTab('history')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === 'history' ? 'bg-[#C8F904]/15 text-[#C8F904]' : 'text-slate-400 hover:text-white'
                }`}
              >
                <GitCommit className="h-3.5 w-3.5" />
                Revision History ({scopedRevs.length})
              </button>
            </div>

            {tab === 'prs' && <ChangeRequestList changeRequests={scopedPrs} />}
            {tab === 'history' && <RevisionGraphPanel revisions={scopedRevs} />}
          </>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-8 text-center text-sm text-slate-400">
            No project assigned to your account yet. Ask an Admin to assign you to a project team.
          </div>
        )}
      </div>
    </div>
  );
}
