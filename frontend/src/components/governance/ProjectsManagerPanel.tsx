import { useState } from 'react';
import { FolderKanban, GitMerge, Plus, Users, CheckSquare, Square, Mail, ArrowRightLeft } from 'lucide-react';
import type { Project, TeamMember, TeamTransferRequest } from '../../store/governanceTypes';
import { useGovernanceStore } from '../../store/useGovernanceStore';

interface Props {
  projects: Project[];
  members: TeamMember[];
  transfers: TeamTransferRequest[];
}

export function ProjectsManagerPanel({ projects, members, transfers }: Props) {
  const { createProject, requestTransfer, respondTransfer, mergeProjects, loading } = useGovernanceStore();
  const activeMembers = members.filter((m) => m.invite_status === 'active');
  const nonAdmins = activeMembers.filter((m) => m.role !== 'admin');
  const activeProjects = projects.filter((p) => p.status === 'active');

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [teamName, setTeamName] = useState('');
  const [desc, setDesc] = useState('');
  const [selectedMergeIds, setSelectedMergeIds] = useState<string[]>([]);
  const [mergeName, setMergeName] = useState('FY 2031 Consolidated Group Carbon Filing');

  const [transferMemberId, setTransferMemberId] = useState(nonAdmins[0]?.id ?? '');
  const [transferProjectId, setTransferProjectId] = useState(activeProjects[1]?.id ?? activeProjects[0]?.id ?? '');
  const [err, setErr] = useState<string | null>(null);

  const toggleMergeSelect = (id: string) =>
    setSelectedMergeIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      await createProject({ name, code, team_name: teamName, description: desc, member_ids: [] });
      setName('');
      setCode('');
      setTeamName('');
      setDesc('');
    } catch (ex) {
      setErr(String(ex));
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!transferMemberId || !transferProjectId) return;
    try {
      await requestTransfer(transferMemberId, transferProjectId);
    } catch (ex) {
      setErr(String(ex));
    }
  };

  const handleMerge = async (ids: string[]) => {
    setErr(null);
    try {
      await mergeProjects({
        source_project_ids: ids,
        target_name: mergeName,
        target_team_name: 'Consolidated Group Compliance Team',
      });
      setSelectedMergeIds([]);
    } catch (ex) {
      setErr(String(ex));
    }
  };

  const pendingTransfers = transfers.filter((t) => t.status === 'pending');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-[#C8F904]" />
              <h3 className="text-sm font-semibold text-white">Active &amp; Merged Projects</h3>
            </div>
            {activeProjects.length >= 2 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={loading || selectedMergeIds.length < 2}
                  onClick={() => handleMerge(selectedMergeIds)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C8F904]/40 bg-[#C8F904]/10 px-2.5 py-1 text-[11px] font-semibold text-[#C8F904] hover:bg-[#C8F904]/20 disabled:opacity-40"
                >
                  <GitMerge className="h-3.5 w-3.5" />
                  Merge Selected ({selectedMergeIds.length})
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleMerge(activeProjects.map((p) => p.id))}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#C8F904] px-3 py-1 text-[11px] font-bold text-[#071317] hover:brightness-110 disabled:opacity-40"
                >
                  <GitMerge className="h-3.5 w-3.5" />
                  Merge All ({activeProjects.length})
                </button>
              </div>
            )}
          </div>

          {activeProjects.length >= 2 && (
            <input
              value={mergeName}
              onChange={(e) => setMergeName(e.target.value)}
              placeholder="Consolidated project title when merging..."
              className="w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-xs text-white"
            />
          )}

          {err && <div className="text-xs text-rose-400">{err}</div>}

          <div className="space-y-3">
            {projects.map((proj) => {
              const checked = selectedMergeIds.includes(proj.id);
              const isMerged = proj.status === 'merged';
              const projMembers = activeMembers.filter((m) => proj.member_ids.includes(m.id));
              return (
                <div
                  key={proj.id}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    isMerged ? 'border-white/5 bg-white/[0.01] opacity-70' : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {!isMerged && (
                      <button
                        type="button"
                        onClick={() => toggleMergeSelect(proj.id)}
                        className="mt-0.5 text-slate-400 hover:text-[#C8F904]"
                      >
                        {checked ? <CheckSquare className="h-4 w-4 text-[#C8F904]" /> : <Square className="h-4 w-4" />}
                      </button>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C8F904]">
                          {proj.code}
                        </span>
                        <span className="text-xs font-semibold text-white">{proj.name}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${isMerged ? 'bg-slate-500/20 text-slate-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                          {proj.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-cyan-300 mt-0.5">{proj.team_name}</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{proj.description}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                      <Users className="h-3 w-3" /> Assigned Team ({projMembers.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {projMembers.map((m) => (
                        <span
                          key={m.id}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-200"
                        >
                          {m.name} ({m.role})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {pendingTransfers.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Mail className="h-4 w-4" />
              Pending Email Transfer Approvals ({pendingTransfers.length})
            </div>
            {pendingTransfers.map((tr) => (
              <div key={tr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0b1c21] px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-white">{tr.member_name}</span>{' '}
                  <span className="text-slate-400">({tr.from_team_name} -&gt; </span>
                  <span className="text-[#C8F904] font-medium">{tr.to_project_code} {tr.to_team_name}</span>
                  <span className="text-slate-400">)</span>
                  <div className="text-[10px] text-slate-400">Awaiting member approval via {tr.member_email}; approving removes them from their old team automatically.</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={loading}
                    onClick={() => respondTransfer(tr.id, 'approve')}
                    className="rounded-lg border border-[#C8F904]/40 bg-[#C8F904]/15 px-2.5 py-1 text-[11px] font-semibold text-[#C8F904] hover:bg-[#C8F904]/25"
                  >
                    Simulate Email Approve
                  </button>
                  <button
                    disabled={loading}
                    onClick={() => respondTransfer(tr.id, 'decline')}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
          <div className="flex items-center gap-2 mb-3">
            <ArrowRightLeft className="h-4 w-4 text-[#C8F904]" />
            <h3 className="text-sm font-semibold text-white">Transfer Member to Team</h3>
          </div>
          <p className="text-[11px] text-slate-400 mb-3">
            Sends an email approval request. Once the member approves, they are automatically removed from their previous team.
          </p>
          <form onSubmit={handleTransfer} className="space-y-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-400">Member</label>
              <select
                value={transferMemberId}
                onChange={(e) => setTransferMemberId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#071317] px-2.5 py-1.5 text-white"
              >
                {nonAdmins.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Target Project &amp; Team</label>
              <select
                value={transferProjectId}
                onChange={(e) => setTransferProjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#071317] px-2.5 py-1.5 text-white"
              >
                {activeProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} · {p.team_name}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={loading || !transferMemberId || !transferProjectId}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C8F904] py-2 text-xs font-bold text-[#071317] hover:brightness-110 disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5" />
              Send Email Transfer Request
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
          <div className="flex items-center gap-2 mb-3">
            <Plus className="h-4 w-4 text-[#C8F904]" />
            <h3 className="text-sm font-semibold text-white">Create New Project</h3>
          </div>
          <form onSubmit={handleCreate} className="space-y-2.5 text-xs">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Project Name" className="w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (PRJ-3)" className="rounded-lg border border-white/10 bg-[#071317] px-2.5 py-1.5 font-mono text-white" />
              <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Team Name" className="rounded-lg border border-white/10 bg-[#071317] px-2.5 py-1.5 text-white" />
            </div>
            <textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Scope description..." className="w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-white" />
            <button type="submit" disabled={loading} className="w-full rounded-lg border border-[#C8F904]/40 bg-[#C8F904]/15 py-2 text-xs font-bold text-[#C8F904] hover:bg-[#C8F904]/25 disabled:opacity-50">
              Create Project
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
