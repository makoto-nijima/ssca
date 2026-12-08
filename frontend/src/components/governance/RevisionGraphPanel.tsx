import { useState } from 'react';
import { GitCommit, RotateCcw, ChevronDown, ChevronRight, ShieldCheck } from 'lucide-react';
import type { DocumentRevision } from '../../store/governanceTypes';
import { useGovernanceStore } from '../../store/useGovernanceStore';
import { useSscaStore } from '../../store/useSscaStore';

interface Props {
  revisions: DocumentRevision[];
  targetId?: string;
  compact?: boolean;
}

const TYPE_STYLE: Record<string, string> = {
  init: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  update: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  fix: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  verify: 'bg-[#C8F904]/15 text-[#C8F904] border-[#C8F904]/40',
  revert: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export function RevisionGraphPanel({ revisions, targetId, compact = false }: Props) {
  const { isAdmin, revertRevision, loading } = useGovernanceStore();
  const refreshWorkspace = useSscaStore((s) => s.refreshWorkspace);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const admin = isAdmin();

  const filtered = targetId ? revisions.filter((r) => r.target_id === targetId) : revisions;

  if (filtered.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-6 text-center text-xs text-slate-400">
        No commits recorded for this document yet.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {filtered.map((rev, idx) => {
        const isOpen = expanded[rev.hash] ?? idx === 0;
        return (
          <div key={rev.hash} className="rounded-xl border border-white/10 bg-[#0b1c21] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setExpanded((e) => ({ ...e, [rev.hash]: !isOpen }))}
                    className="text-slate-400 hover:text-white"
                  >
                    {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                  </button>
                  <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#C8F904]">
                    <GitCommit className="h-3 w-3" />
                    {rev.hash}
                  </span>
                  {rev.parent_hash && (
                    <span className="font-mono text-[10px] text-slate-500">parent {rev.parent_hash}</span>
                  )}
                  <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${TYPE_STYLE[rev.change_type] ?? ''}`}>
                    {rev.change_type}
                  </span>
                  {rev.status === 'verified' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3 w-3" /> Verified Lock
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs font-medium text-white">{rev.message}</p>
                <div className="mt-1 text-[11px] text-slate-400">
                  Author: <span className="text-slate-200">{rev.author_name}</span> ({rev.author_role}) ·{' '}
                  {rev.timestamp.slice(0, 16).replace('T', ' ')}
                  {!compact && <> · <span className="text-slate-300">{rev.target_title}</span></>}
                </div>
              </div>

              {admin && rev.change_type !== 'init' && rev.change_type !== 'revert' && (
                <button
                  disabled={loading}
                  onClick={async () => {
                    await revertRevision(rev.hash, `Admin rollback of ${rev.hash}`);
                    await refreshWorkspace();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-50"
                  title="Non-destructive git revert (creates a new rollback commit)"
                >
                  <RotateCcw className="h-3 w-3" />
                  Revert
                </button>
              )}
            </div>

            {isOpen && rev.diffs.length > 0 && (
              <div className="mt-2.5 overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-white/5 text-[10px] uppercase text-slate-400">
                    <tr>
                      <th className="px-2.5 py-1.5">Field</th>
                      <th className="px-2.5 py-1.5">Before</th>
                      <th className="px-2.5 py-1.5">After</th>
                      {!compact && <th className="px-2.5 py-1.5">Source</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {rev.diffs.map((d, i) => (
                      <tr key={`${rev.hash}_${i}`}>
                        <td className="px-2.5 py-1.5 text-white">{d.field_label}</td>
                        <td className="px-2.5 py-1.5 font-mono text-rose-300">- {d.before_value}</td>
                        <td className="px-2.5 py-1.5 font-mono text-emerald-300">+ {d.after_value}</td>
                        {!compact && <td className="px-2.5 py-1.5 text-slate-400">{d.source_ref}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
