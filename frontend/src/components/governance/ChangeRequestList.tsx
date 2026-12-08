import { useState } from 'react';
import { GitPullRequest, GitMerge, XCircle, Lock, MessageSquare } from 'lucide-react';
import type { ChangeRequest } from '../../store/governanceTypes';
import { useGovernanceStore } from '../../store/useGovernanceStore';
import { useSscaStore } from '../../store/useSscaStore';

interface Props {
  changeRequests: ChangeRequest[];
}

const STATUS_BADGE: Record<string, string> = {
  open: 'bg-[#C8F904]/15 text-[#C8F904] border-[#C8F904]/40',
  merged: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  changes_requested: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export function ChangeRequestList({ changeRequests }: Props) {
  const { isAdmin, reviewChangeRequest, loading } = useGovernanceStore();
  const refreshWorkspace = useSscaStore((s) => s.refreshWorkspace);
  const [comments, setComments] = useState<Record<string, string>>({});
  const admin = isAdmin();

  const handleReview = async (id: string, action: 'approve_merge' | 'request_changes' | 'reject') => {
    await reviewChangeRequest(id, action, comments[id] ?? '');
    await refreshWorkspace();
  };

  if (changeRequests.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-8 text-center text-sm text-slate-400">
        No Change Requests yet. Contributors or Admins can propose document updates or fixes.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {changeRequests.map((cr) => {
        const actionable = cr.status === 'open' || cr.status === 'changes_requested';
        return (
          <div key={cr.id} className="rounded-xl border border-white/10 bg-[#0b1c21] p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <GitPullRequest className="h-4 w-4 text-[#C8F904]" />
                  <span className="font-mono text-xs text-slate-400">CR #{cr.pr_number}</span>
                  <h3 className="text-sm font-semibold text-white">{cr.title}</h3>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${STATUS_BADGE[cr.status] ?? ''}`}>
                    {cr.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  Target: <span className="text-slate-200 font-medium">{cr.target_title}</span> · Base{' '}
                  <span className="font-mono text-[#C8F904]">{cr.base_hash}</span> · Proposed by{' '}
                  <span className="text-slate-200">{cr.author_name}</span> ({cr.author_role})
                </div>
              </div>
              {cr.merged_commit_hash && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 font-mono text-xs text-emerald-300">
                  <GitMerge className="h-3.5 w-3.5" />
                  {cr.merged_commit_hash}
                </span>
              )}
            </div>

            {cr.description && <p className="text-xs text-slate-300 leading-relaxed">{cr.description}</p>}

            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Field</th>
                    <th className="px-3 py-2">Before</th>
                    <th className="px-3 py-2">After (Proposed)</th>
                    <th className="px-3 py-2">Provenance / Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {cr.diffs.map((d, idx) => (
                    <tr key={`${cr.id}_${idx}`}>
                      <td className="px-3 py-2 font-medium text-white">{d.field_label}</td>
                      <td className="px-3 py-2 font-mono text-rose-300 bg-rose-500/5">
                        - {d.before_value} {d.unit !== 'status' ? d.unit : ''}
                      </td>
                      <td className="px-3 py-2 font-mono text-emerald-300 bg-emerald-500/5">
                        + {d.after_value} {d.unit !== 'status' ? d.unit : ''}
                      </td>
                      <td className="px-3 py-2 text-slate-400">{d.source_ref}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {cr.review_comment && (
              <div className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300">
                <MessageSquare className="h-3.5 w-3.5 mt-0.5 text-slate-400 shrink-0" />
                <div>
                  <span className="font-semibold text-white">{cr.reviewer_name}:</span> {cr.review_comment}
                </div>
              </div>
            )}

            {actionable && (
              <div className="pt-2 border-t border-white/10">
                {admin ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      value={comments[cr.id] ?? ''}
                      onChange={(e) => setComments((c) => ({ ...c, [cr.id]: e.target.value }))}
                      placeholder="Admin review note (optional for merge, recommended for changes)"
                      className="flex-1 rounded-lg border border-white/10 bg-[#071317] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-[#C8F904]/50 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        disabled={loading}
                        onClick={() => handleReview(cr.id, 'request_changes')}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Request Changes
                      </button>
                      <button
                        disabled={loading}
                        onClick={() => handleReview(cr.id, 'approve_merge')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#C8F904] px-3.5 py-1.5 text-xs font-bold text-[#071317] hover:bg-[#d8ff38] disabled:opacity-50"
                      >
                        <GitMerge className="h-3.5 w-3.5" />
                        Approve &amp; Merge
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-amber-300/90">
                    <Lock className="h-3.5 w-3.5" />
                    Admin Sign-Off Required — switch to an Admin account to approve, merge, or request changes.
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
