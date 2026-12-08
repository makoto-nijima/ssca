import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, Trash2, Power } from 'lucide-react';
import { DocumentRecord, KnowledgeSource } from '../../store/types';
import { TOOL_CATALOG } from './toolCatalog';
import { ScheduleSuggestionsPanel } from './ScheduleSuggestionsPanel';

export interface ScheduledAutomation {
  id: string;
  title: string;
  toolId: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'once';
  dayOfMonth: number;
  time: string;
  enabled: boolean;
  reason?: string;
}

interface Props {
  documents: DocumentRecord[];
  knowledgeSources: KnowledgeSource[];
  schedules: ScheduledAutomation[];
  onAddSchedule: (job: ScheduledAutomation) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const ScheduleCalendarView: React.FC<Props> = ({
  documents,
  knowledgeSources,
  schedules,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
}) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(now.getDate());

  const [title, setTitle] = useState('');
  const [toolId, setToolId] = useState('mindspore');
  const [frequency, setFrequency] = useState<ScheduledAutomation['frequency']>('weekly');
  const [time, setTime] = useState('08:30');

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const jobsForDay = (day: number) =>
    schedules.filter((s) => {
      if (!s.enabled) return false;
      if (s.frequency === 'daily') return true;
      if (s.frequency === 'weekly') {
        const dow = new Date(viewYear, viewMonth, day).getDay();
        const targetDow = new Date(viewYear, viewMonth, s.dayOfMonth).getDay();
        return dow === targetDow;
      }
      return s.dayOfMonth === day;
    });

  const suggestions = useMemo(() => {
    const activeRegions = Array.from(
      new Set(knowledgeSources.filter((k) => k.isActive).map((k) => k.country)),
    );
    const items = [
      {
        id: 'sug_linearity',
        title: 'Weekly Fuel-to-Output Linearity Check',
        toolId: 'mindspore',
        frequency: 'weekly' as const,
        dayOfMonth: 2,
        time: '08:00',
        reason: `Monitors drift across ${documents.length || 3} active MRV files before period close.`,
      },
      {
        id: 'sug_ncv_cert',
        title: 'Lab NCV Certificate & Invoice Reminder',
        toolId: 'rapidocr',
        frequency: 'monthly' as const,
        dayOfMonth: 22,
        time: '09:00',
        reason: 'Prevents missing third-party lab certificates flagged in audit findings.',
      },
      {
        id: 'sug_tax_offset',
        title: 'Pre-Filing Tax vs. Offset Cost Optimization',
        toolId: 'carbon_engine',
        frequency: 'monthly' as const,
        dayOfMonth: 27,
        time: '10:00',
        reason: 'Compares direct carbon tax liability against market offset certificates.',
      },
    ];
    if (activeRegions.some((r) => r.toLowerCase() !== 'indonesia')) {
      items.push({
        id: 'sug_multi_region',
        title: `Cross-Border Standard Sync (${activeRegions.join(', ')})`,
        toolId: 'excel',
        frequency: 'monthly' as const,
        dayOfMonth: 15,
        time: '09:30',
        reason: 'Aligns exported ledger columns with newly added regional frameworks.',
      });
    }
    return items;
  }, [documents.length, knowledgeSources]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddSchedule({
      id: `sch_${Date.now()}`,
      title: title.trim(),
      toolId,
      frequency,
      dayOfMonth: selectedDay,
      time,
      enabled: true,
    });
    setTitle('');
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDay(1);
  };

  const selectedDayJobs = jobsForDay(selectedDay);

  return (
    <div className="grid grid-cols-12 gap-5">
      <div className="col-span-12 space-y-5 lg:col-span-7">
        <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[#C8F904]" />
              <h2 className="font-heading text-sm font-semibold text-white">{monthLabel}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="rounded-lg border border-[#1D323B] bg-[#081014] p-1.5 text-slate-300 hover:border-[#C8F904]/60 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="rounded-lg border border-[#1D323B] bg-[#081014] p-1.5 text-slate-300 hover:border-[#C8F904]/60 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty_${i}`} className="h-16 rounded-xl bg-[#081014]/30" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dayJobs = jobsForDay(day);
              const isSelected = day === selectedDay;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex h-16 flex-col justify-between rounded-xl border p-2 text-left transition ${
                    isSelected
                      ? 'border-[#C8F904] bg-[#C8F904]/10'
                      : 'border-[#162830] bg-[#081014]/70 hover:border-[#243E4A]'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      isSelected ? 'text-[#C8F904]' : 'text-slate-300'
                    }`}
                  >
                    {day}
                  </span>
                  {dayJobs.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {dayJobs.slice(0, 3).map((j) => (
                        <span
                          key={j.id}
                          className="h-1.5 w-1.5 rounded-full bg-[#C8F904]"
                          title={`${j.time} - ${j.title}`}
                        />
                      ))}
                      {dayJobs.length > 3 && (
                        <span className="font-mono text-[9px] text-slate-400">+{dayJobs.length - 3}</span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-white">
              Scheduled Automations on {monthLabel.split(' ')[0]} {selectedDay}
            </span>
            <span className="font-mono text-[10px] text-slate-400">{selectedDayJobs.length} runs</span>
          </div>
          {selectedDayJobs.length === 0 ? (
            <p className="text-xs text-slate-500">
              No automations scheduled for this day yet. Add one on the right or accept a suggestion.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedDayJobs.map((job) => {
                const tool = TOOL_CATALOG.find((t) => t.id === job.toolId);
                return (
                  <div
                    key={job.id}
                    className="flex items-center justify-between rounded-xl border border-[#162830] bg-[#081014]/80 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{job.title}</div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-slate-400">
                        <Clock className="h-3 w-3 text-[#C8F904]" />
                        <span>{job.time}</span>
                        <span>|</span>
                        <span className="uppercase">{job.frequency}</span>
                        <span>|</span>
                        <span>{tool?.name || job.toolId}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleSchedule(job.id)}
                        className="rounded-lg p-1.5 text-emerald-400 hover:bg-emerald-500/10"
                        title="Pause schedule"
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSchedule(job.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                        title="Delete schedule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ScheduleSuggestionsPanel
        selectedDay={selectedDay}
        title={title}
        toolId={toolId}
        frequency={frequency}
        time={time}
        onTitleChange={setTitle}
        onToolChange={setToolId}
        onFrequencyChange={setFrequency}
        onTimeChange={setTime}
        onCreate={handleCreate}
        suggestions={suggestions}
        schedules={schedules}
        onAddSchedule={onAddSchedule}
      />
    </div>
  );
};
