import React from 'react';
import { Lightbulb, Check, Plus } from 'lucide-react';
import { TOOL_CATALOG } from './toolCatalog';
import { ScheduledAutomation } from './ScheduleCalendarView';

export interface SuggestedAutomation {
  id: string;
  title: string;
  toolId: string;
  frequency: ScheduledAutomation['frequency'];
  dayOfMonth: number;
  time: string;
  reason: string;
}

interface Props {
  selectedDay: number;
  title: string;
  toolId: string;
  frequency: ScheduledAutomation['frequency'];
  time: string;
  onTitleChange: (v: string) => void;
  onToolChange: (v: string) => void;
  onFrequencyChange: (v: ScheduledAutomation['frequency']) => void;
  onTimeChange: (v: string) => void;
  onCreate: (e: React.FormEvent) => void;
  suggestions: SuggestedAutomation[];
  schedules: ScheduledAutomation[];
  onAddSchedule: (job: ScheduledAutomation) => void;
}

export const ScheduleSuggestionsPanel: React.FC<Props> = ({
  selectedDay,
  title,
  toolId,
  frequency,
  time,
  onTitleChange,
  onToolChange,
  onFrequencyChange,
  onTimeChange,
  onCreate,
  suggestions,
  schedules,
  onAddSchedule,
}) => (
  <div className="col-span-12 space-y-5 lg:col-span-5">
    <form onSubmit={onCreate} className="space-y-3 rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
      <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-slate-300">
        Schedule Automation (Day {selectedDay})
      </h3>
      <input
        type="text"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="e.g., Weekly Coal Invoice Audit"
        className="w-full rounded-xl border border-[#1D323B] bg-[#081014] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#C8F904] focus:outline-none"
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          value={toolId}
          onChange={(e) => onToolChange(e.target.value)}
          className="rounded-xl border border-[#1D323B] bg-[#081014] px-2.5 py-2 text-xs text-slate-200 focus:border-[#C8F904] focus:outline-none"
        >
          {TOOL_CATALOG.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={frequency}
          onChange={(e) => onFrequencyChange(e.target.value as ScheduledAutomation['frequency'])}
          className="rounded-xl border border-[#1D323B] bg-[#081014] px-2.5 py-2 text-xs text-slate-200 focus:border-[#C8F904] focus:outline-none"
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly (Day {selectedDay})</option>
          <option value="once">One-Time (Day {selectedDay})</option>
        </select>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="time"
          value={time}
          onChange={(e) => onTimeChange(e.target.value)}
          className="flex-1 rounded-xl border border-[#1D323B] bg-[#081014] px-3 py-2 font-mono text-xs text-white focus:border-[#C8F904] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8F904] px-4 py-2 text-xs font-bold text-[#081014] transition hover:brightness-110"
        >
          <Plus className="h-3.5 w-3.5" />
          Schedule
        </button>
      </div>
    </form>

    <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
      <div className="mb-3 flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-[#C8F904]" />
        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-slate-200">
          Suggested Automations for Your Workflow
        </h3>
      </div>
      <div className="space-y-2.5">
        {suggestions.map((sug) => {
          const alreadyAdded = schedules.some((s) => s.title === sug.title);
          return (
            <div key={sug.id} className="rounded-xl border border-[#162830] bg-[#081014]/80 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-white">{sug.title}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{sug.reason}</p>
                  <div className="mt-1.5 font-mono text-[10px] text-slate-500">
                    {sug.frequency.toUpperCase()} | Day {sug.dayOfMonth} at {sug.time}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() =>
                    onAddSchedule({
                      id: `sch_${Date.now()}_${sug.id}`,
                      title: sug.title,
                      toolId: sug.toolId,
                      frequency: sug.frequency,
                      dayOfMonth: sug.dayOfMonth,
                      time: sug.time,
                      enabled: true,
                      reason: sug.reason,
                    })
                  }
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    alreadyAdded
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'border border-[#C8F904]/50 bg-[#C8F904]/10 text-[#C8F904] hover:bg-[#C8F904] hover:text-[#081014]'
                  }`}
                >
                  {alreadyAdded ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3 w-3" /> Added
                    </span>
                  ) : (
                    '+ Add'
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);
