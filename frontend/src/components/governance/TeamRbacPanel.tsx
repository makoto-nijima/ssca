import { useState } from 'react';
import { Mail, Lock, CheckCircle2, Tag, UserPlus } from 'lucide-react';
import type { Project, ReleaseTag, TeamMember, TeamRole } from '../../store/governanceTypes';
import { useGovernanceStore } from '../../store/useGovernanceStore';
import { useSscaStore } from '../../store/useSscaStore';

interface Props {
  members: TeamMember[];
  releases: ReleaseTag[];
  projects?: Project[];
}

export function TeamRbacPanel({ members, releases, projects = [] }: Props) {
  const { isAdmin, inviteMember, acceptInvite, createReleaseTag, loading } = useGovernanceStore();
  const artifacts = useSscaStore((s) => s.artifacts);
  const admin = isAdmin();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('auditor');
  const [title, setTitle] = useState('');
  const [inviteErr, setInviteErr] = useState<string | null>(null);

  const [tagName, setTagName] = useState('FY2031-VERIFIED-v1.0');
  const [tagNotes, setTagNotes] = useState('');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteErr(null);
    try {
      await inviteMember({ name, email, role, title });
      setName('');
      setEmail('');
      setTitle('');
    } catch (ex) {
      setInviteErr(String(ex));
    }
  };

  const handleRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = artifacts[0];
    await createReleaseTag({
      tag_name: tagName,
      target_id: target?.id ?? 'art_nusantara_2031',
      target_title: target?.title ?? 'PT_Nusantara_Carbon_Audit_2031.pdf',
      notes: tagNotes || 'Official verified regulatory submission bundle',
    });
    setTagNotes('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Invite-Only Workspace Roster</h3>
              <p className="text-xs text-slate-400">
                Users can only join when invited by an Admin via email. Only Admins can approve merges or lock filings.
              </p>
            </div>
            <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[11px] text-slate-300">
              {members.length} Members
            </span>
          </div>

          <div className="space-y-2">
            {members.map((m) => {
              const memberProj = projects.find((p) => p.status === 'active' && p.member_ids.includes(m.id));
              const teamLabel =
                m.role === 'admin'
                  ? 'All Teams (Admin)'
                  : memberProj
                  ? `${memberProj.code} · ${memberProj.team_name}`
                  : 'Unassigned';
              return (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C8F904]/15 text-xs font-bold text-[#C8F904]">
                    {m.avatar_initials}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-white truncate">{m.name}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                        {m.role}
                      </span>
                      <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                        {teamLabel}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          m.invite_status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {m.invite_status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {m.email} · {m.title} · Invited by {m.invited_by}
                    </div>
                  </div>
                </div>

                {m.invite_status === 'pending' && (
                  <button
                    disabled={loading}
                    onClick={() => acceptInvite(m.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C8F904]/40 bg-[#C8F904]/10 px-2.5 py-1 text-[11px] font-medium text-[#C8F904] hover:bg-[#C8F904]/20"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Accept Email Invite
                  </button>
                )}
              </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
          <div className="flex items-center gap-2 mb-3">
            <Tag className="h-4 w-4 text-[#C8F904]" />
            <h3 className="text-sm font-semibold text-white">Immutable Filing Releases (Git Tags)</h3>
          </div>
          <div className="space-y-2 mb-3">
            {releases.map((rel) => (
              <div key={rel.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
                <div>
                  <span className="font-mono font-bold text-[#C8F904]">{rel.tag_name}</span>
                  <span className="ml-2 font-mono text-[10px] text-slate-400">@ {rel.commit_hash}</span>
                  <p className="text-[11px] text-slate-300 mt-0.5">{rel.notes}</p>
                </div>
                <div className="text-right text-[10px] text-slate-400 shrink-0">
                  <div>{rel.created_by}</div>
                  <div>{rel.created_at.slice(0, 10)}</div>
                </div>
              </div>
            ))}
          </div>
          {admin && (
            <form onSubmit={handleRelease} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
              <input
                required
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="Tag e.g. FY2031-FINAL"
                className="sm:w-48 rounded-lg border border-white/10 bg-[#071317] px-2.5 py-1.5 text-xs font-mono text-white"
              />
              <input
                value={tagNotes}
                onChange={(e) => setTagNotes(e.target.value)}
                placeholder="Filing snapshot notes..."
                className="flex-1 rounded-lg border border-white/10 bg-[#071317] px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-[#C8F904] px-3 py-1.5 text-xs font-bold text-[#071317] hover:bg-[#d8ff38]"
              >
                Create Release Tag
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4 h-fit">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="h-4 w-4 text-[#C8F904]" />
          <h3 className="text-sm font-semibold text-white">Invite Member via Email</h3>
        </div>

        {admin ? (
          <form onSubmit={handleInvite} className="space-y-3 text-xs">
            <div>
              <label className="text-[11px] text-slate-400">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Andi Wijaya" className="mt-1 w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-white" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Corporate Email</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="andi@company.com" className="mt-1 w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-white" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Role Permission</label>
              <select value={role} onChange={(e) => setRole(e.target.value as TeamRole)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-white">
                <option value="auditor">Auditor (Draft &amp; Open PRs)</option>
                <option value="admin">Admin (Approve, Merge &amp; Lock)</option>
                <option value="viewer">Viewer (Read-Only Assurance)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Job Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ESG Reporting Specialist" className="mt-1 w-full rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-white" />
            </div>
            {inviteErr && <div className="text-rose-400">{inviteErr}</div>}
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C8F904] py-2 text-xs font-bold text-[#071317] hover:bg-[#d8ff38] disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5" />
              Send Email Invitation
            </button>
          </form>
        ) : (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
            <Lock className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Only Workspace Admins can send email invitations to onboard new members.</span>
          </div>
        )}
      </div>
    </div>
  );
}
