import { CheckCircle2, Clock, Circle, GitCommit, Activity } from 'lucide-react';
import type { ActivityEvent, FilingMilestone, TeamMember } from '../../store/governanceTypes';

interface Props {
  milestones: FilingMilestone[];
  members: TeamMember[];
  activityFeed: ActivityEvent[];
}

export function LiveActivityPipeline({ milestones, members, activityFeed }: Props) {
  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const pct = milestones.length ? Math.round((completedCount / milestones.length) * 100) : 0;
  const activeMembers = members.filter((m) => m.invite_status === 'active');

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Compliance Filing Progress Pipeline</h2>
            <p className="text-xs text-slate-400">
              End-to-end milestone gate — final lock and release tag require Admin approval
            </p>
          </div>
          <span className="rounded-full bg-[#C8F904]/15 border border-[#C8F904]/30 px-2.5 py-0.5 text-xs font-bold text-[#C8F904]">
            {pct}% Complete ({completedCount}/{milestones.length})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          {milestones.map((m, idx) => {
            const done = m.status === 'completed';
            const active = m.status === 'in_progress';
            return (
              <div
                key={m.step_id}
                className={`rounded-lg border p-3 transition-colors ${
                  done
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : active
                    ? 'border-[#C8F904]/40 bg-[#C8F904]/5'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono text-slate-400">STEP {idx + 1}</span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : active ? (
                    <Clock className="h-4 w-4 text-[#C8F904]" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-600" />
                  )}
                </div>
                <div className="text-xs font-semibold text-white">{m.label}</div>
                <div className="mt-1 text-[11px] text-slate-400 leading-snug">{m.detail}</div>
                {m.completed_by && (
                  <div className="mt-1.5 text-[10px] text-emerald-300/90">By {m.completed_by}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#0b1c21] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Who Is Working On What
          </h3>
          <div className="space-y-2.5">
            {activeMembers.map((m) => (
              <div key={m.id} className="flex items-start gap-2.5 rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C8F904]/15 text-[10px] font-bold text-[#C8F904]">
                  {m.avatar_initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-white truncate">{m.name}</span>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                      {m.role}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {m.active_task || 'Idle in workspace'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-white/10 bg-[#0b1c21] p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="h-4 w-4 text-[#C8F904]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Live Team Audit Activity
            </h3>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {activityFeed.slice(0, 10).map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-white">{ev.actor_name}</span>{' '}
                  <span className="text-slate-300">{ev.summary}</span>
                  {ev.commit_hash && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#C8F904]">
                      <GitCommit className="h-3 w-3" />
                      {ev.commit_hash}
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-[10px] font-mono text-slate-500">
                  {ev.timestamp.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
