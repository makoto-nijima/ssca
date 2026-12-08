import React, { useState } from 'react';
import { PanelLeftClose, Search, Plus, ListChecks, Gauge, FileStack, History } from 'lucide-react';
import { useSscaStore } from '../../store/useSscaStore';
import { gqlRequest } from '../../lib/api';
import { SidebarSearchDropdown } from '../sidebar/SidebarSearchDropdown';
import {
  ChecklistPanel,
  DocumentsPanel,
  HistoryPanel,
  PerformancePanel,
} from '../sidebar/SidebarPanels';

export const LeftSidebar: React.FC = () => {
  const {
    sidebarOpen,
    setSidebarOpen,
    sidebarPanel,
    setSidebarPanel,
    performance,
    checklist,
    documents,
    conversations,
    activeConversationId,
    setActiveConversation,
    checkingActive,
    refreshWorkspace,
  } = useSscaStore();

  const [searchOpen, setSearchOpen] = useState(false);

  const handleDeleteDocument = async (id: string) => {
    await gqlRequest(`mutation DelDoc($id: String!) { deleteDocument(id: $id) }`, { id });
    await refreshWorkspace();
  };

  const tabClass = (active: boolean) =>
    `flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
      active
        ? 'bg-[#122229] text-white'
        : 'text-slate-400 hover:bg-[#0E1A1F] hover:text-slate-200'
    }`;

  return (
    <aside
      className={`flex h-full shrink-0 flex-col overflow-hidden bg-[#081014] text-slate-200 transition-all duration-300 ease-out ${
        sidebarOpen ? 'w-64 border-r border-[#14252C] opacity-100' : 'w-0 border-r-0 opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex h-full w-64 flex-col">
        <div className="flex items-center justify-between px-3 py-3">
          <button
            onClick={() => setActiveConversation(null, null)}
            className="flex items-center gap-1.5 rounded-lg bg-[#101F26] px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-[#162A33]"
          >
            <Plus className="h-3.5 w-3.5 text-[#C8F904]" />
            New chat
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              title="Search history and files"
              className={`rounded-lg p-1.5 transition ${
                searchOpen ? 'bg-[#122229] text-[#C8F904]' : 'text-slate-500 hover:bg-[#0E1A1F] hover:text-slate-200'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              title="Close sidebar"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-[#0E1A1F] hover:text-slate-200"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <SidebarSearchDropdown
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelectChat={(cid, mid) => setActiveConversation(cid, mid)}
          onSelectDocsPanel={() => setSidebarPanel('documents')}
        />

        <div className="space-y-0.5 px-2.5 pb-3">
          <button onClick={() => setSidebarPanel('history')} className={tabClass(sidebarPanel === 'history')}>
            <span className="flex items-center gap-2">
              <History className={`h-3.5 w-3.5 ${sidebarPanel === 'history' ? 'text-[#C8F904]' : 'text-slate-500'}`} />
              History
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">{conversations.length}</span>
          </button>

          <button onClick={() => setSidebarPanel('checklist')} className={tabClass(sidebarPanel === 'checklist')}>
            <span className="flex items-center gap-2">
              <ListChecks className={`h-3.5 w-3.5 ${sidebarPanel === 'checklist' ? 'text-[#C8F904]' : 'text-slate-500'}`} />
              Checklist
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">
              {performance ? `${performance.checklistMatched}/${performance.checklistTotal}` : checklist.length}
            </span>
          </button>

          <button onClick={() => setSidebarPanel('performance')} className={tabClass(sidebarPanel === 'performance')}>
            <span className="flex items-center gap-2">
              <Gauge className={`h-3.5 w-3.5 ${sidebarPanel === 'performance' ? 'text-[#C8F904]' : 'text-slate-500'}`} />
              Readiness
            </span>
            <span className="font-mono text-[10px] font-semibold text-[#C8F904] tabular-nums">
              {performance ? `${performance.readinessScore}%` : '--'}
            </span>
          </button>

          <button onClick={() => setSidebarPanel('documents')} className={tabClass(sidebarPanel === 'documents')}>
            <span className="flex items-center gap-2">
              <FileStack className={`h-3.5 w-3.5 ${sidebarPanel === 'documents' ? 'text-[#C8F904]' : 'text-slate-500'}`} />
              MRV Files
            </span>
            <span className="font-mono text-[10px] text-slate-500 tabular-nums">{documents.length}</span>
          </button>
        </div>

        <div className="mx-3 border-t border-[#14252C]" />

        <div key={sidebarPanel} className="panel-fade-in flex-1 overflow-y-auto px-3 py-3">
          {sidebarPanel === 'history' && (
            <HistoryPanel
              conversations={conversations}
              activeId={activeConversationId}
              onSelect={(id) => setActiveConversation(id, null)}
            />
          )}
          {sidebarPanel === 'checklist' && <ChecklistPanel items={checklist} checkingActive={checkingActive} />}
          {sidebarPanel === 'performance' && <PerformancePanel performance={performance} />}
          {sidebarPanel === 'documents' && <DocumentsPanel documents={documents} onDelete={handleDeleteDocument} />}
        </div>
      </div>
    </aside>
  );
};
