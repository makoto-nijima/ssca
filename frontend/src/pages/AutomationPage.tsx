import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useSscaStore } from '../store/useSscaStore';
import {
  ScheduleCalendarView,
  ScheduledAutomation,
} from '../components/automation/ScheduleCalendarView';
import { AgentToolsSliderModal } from '../components/automation/AgentToolsSliderModal';
import { AutoFileManagerSection } from '../components/automation/AutoFileManagerSection';

const INITIAL_SCHEDULES: ScheduledAutomation[] = [
  {
    id: 'sch_init_1',
    title: 'Weekly Fuel-to-Output Linearity Check',
    toolId: 'mindspore',
    frequency: 'weekly',
    dayOfMonth: 2,
    time: '08:00',
    enabled: true,
  },
  {
    id: 'sch_init_2',
    title: 'Monthly Carbon Cap & Offset Reconciliation',
    toolId: 'carbon_engine',
    frequency: 'monthly',
    dayOfMonth: 25,
    time: '09:00',
    enabled: true,
  },
];

export const AutomationPage: React.FC = () => {
  const {
    documents,
    knowledgeSources,
    automationToolIds,
    toggleAutomationTool,
    refreshWorkspace,
  } = useSscaStore();

  const [toolsModalOpen, setToolsModalOpen] = useState(false);
  const [schedules, setSchedules] = useState<ScheduledAutomation[]>(INITIAL_SCHEDULES);

  return (
    <div className="h-full overflow-y-auto bg-[#0B1519] px-7 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-lg font-semibold text-white">
            Automation Calendar
          </h1>

          <button
            type="button"
            onClick={() => setToolsModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#1D323B] bg-[#0E1A1F] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#C8F904] hover:text-[#C8F904]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C8F904]" />
            Agent Tools
            <span className="rounded-full bg-[#C8F904]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C8F904]">
              {automationToolIds.length}
            </span>
          </button>
        </div>

        <ScheduleCalendarView
          documents={documents}
          knowledgeSources={knowledgeSources}
          schedules={schedules}
          onAddSchedule={(job) => setSchedules((prev) => [job, ...prev])}
          onToggleSchedule={(id) =>
            setSchedules((prev) =>
              prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
            )
          }
          onDeleteSchedule={(id) =>
            setSchedules((prev) => prev.filter((s) => s.id !== id))
          }
        />

        <AutoFileManagerSection
          documents={documents}
          onRefreshWorkspace={refreshWorkspace}
        />
      </div>

      <AgentToolsSliderModal
        open={toolsModalOpen}
        activeToolIds={automationToolIds}
        onToggleTool={toggleAutomationTool}
        onClose={() => setToolsModalOpen(false)}
      />
    </div>
  );
};
