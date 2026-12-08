import React from 'react';
import { CheckCircle2, Loader2, AlertTriangle, ShieldAlert, Trash2 } from 'lucide-react';
import {
  ChecklistItem,
  Conversation,
  DocumentRecord,
  PerformanceMetrics,
} from '../../store/types';

export const PerformancePanel: React.FC<{ performance: PerformanceMetrics | null }> = ({ performance }) => {
  if (!performance) return null;
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">MRV Readiness</span>
          <span className="font-mono font-semibold text-[#C8F904] tabular-nums">{performance.readinessScore}%</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#13232A]">
          <div
            className="h-full rounded-full bg-[#C8F904] transition-all duration-500"
            style={{ width: `${Math.min(100, performance.readinessScore)}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500">
          {performance.checklistMatched} of {performance.checklistTotal} PTBAE-PU / SRN PPI fields matched.
        </p>
      </div>

      <div className="border-t border-[#14252C] pt-3.5">
        <div className="text-[11px] text-slate-400">Estimated Carbon Tax (UU HPP)</div>
        <div className="mt-1 font-heading text-lg font-bold text-rose-400 tabular-nums">
          Rp {Math.round(performance.estimatedTaxIdr || 0).toLocaleString('id-ID')}
        </div>
        <div className="mt-2 flex items-center gap-3 text-[11px] tabular-nums">
          <span className="inline-flex items-center gap-1 text-rose-300">
            <ShieldAlert className="h-3 w-3" /> {performance.criticalCount} critical
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <AlertTriangle className="h-3 w-3" /> {performance.warningCount} warning
          </span>
        </div>
      </div>

      <div className="border-t border-[#14252C] pt-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Local MindSpore</span>
          <span className="font-mono text-emerald-400 tabular-nums">{performance.localProcessingPct}%</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
          ~{performance.totalTokensSaved.toLocaleString()} tokens saved via local tools.
        </p>
      </div>
    </div>
  );
};

export const DocumentsPanel: React.FC<{
  documents: DocumentRecord[];
  onDelete: (id: string) => void;
}> = ({ documents, onDelete }) => (
  <div className="space-y-1">
    <div className="px-1.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
      Uploaded MRV Files ({documents.length})
    </div>
    {documents.map((doc) => {
      const topAnom = doc.anomalies[0];
      const isCrit = topAnom?.severity === 'critical';
      return (
        <div
          key={doc.id}
          className="group rounded-lg px-2 py-2 text-xs transition hover:bg-[#0E1A1F]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-slate-200" title={doc.fileName}>
              {doc.fileName}
            </span>
            <button
              type="button"
              onClick={() => onDelete(doc.id)}
              title="Delete file"
              className="opacity-0 transition group-hover:opacity-100 text-slate-500 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-500">
            <span>{doc.category.replace(/_/g, ' ')}</span>
            <span className="font-mono text-[#C8F904]/80">{(doc.mindsporeConfidence * 100).toFixed(0)}%</span>
          </div>
          {topAnom && (
            <div className={`mt-1 truncate text-[10px] ${isCrit ? 'text-rose-400' : 'text-amber-400'}`}>
              {topAnom.severity.toUpperCase()}: {topAnom.note}
            </div>
          )}
        </div>
      );
    })}
  </div>
);

export const HistoryPanel: React.FC<{
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
}> = ({ conversations, activeId, onSelect }) => (
  <div className="space-y-1">
    <div className="px-1.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
      Recent Audits
    </div>
    {conversations.length === 0 ? (
      <div className="px-2 py-4 text-xs text-slate-500">No audit sessions yet.</div>
    ) : (
      conversations.map((conv) => (
        <button
          key={conv.id}
          type="button"
          onClick={() => onSelect(conv.id)}
          className={`w-full rounded-lg px-2.5 py-2 text-left text-xs transition ${
            conv.id === activeId
              ? 'bg-[#122229] text-white'
              : 'text-slate-400 hover:bg-[#0E1A1F] hover:text-slate-200'
          }`}
        >
          <div className="truncate font-medium">{conv.title}</div>
          <div className="mt-0.5 text-[10px] text-slate-500">{conv.updatedAt.slice(0, 10)}</div>
        </button>
      ))
    )}
  </div>
);

export const ChecklistPanel: React.FC<{
  items: ChecklistItem[];
  checkingActive: boolean;
}> = ({ items, checkingActive }) => (
  <div className="space-y-1">
    <div className="px-1.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
      Required MRV Data
    </div>
    {items.map((item) => {
      const isChecking = checkingActive || item.status === 'checking';
      const isMatched = item.status === 'matched';
      return (
        <div
          key={item.key}
          className="flex items-start gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-[#0E1A1F]"
        >
          <div className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center">
            {isChecking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C8F904]" />
            ) : isMatched ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#C8F904]" />
            ) : (
              <span className="h-3 w-3 rounded-full border border-slate-600" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className={`text-xs leading-snug ${isMatched ? 'text-slate-200' : 'text-slate-500'}`}>
              {item.label}
            </div>
            <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-slate-600">
              <span>{item.unit}</span>
              {isMatched && <span className="text-[#C8F904]/80">{(item.confidence * 100).toFixed(0)}%</span>}
            </div>
          </div>
        </div>
      );
    })}
  </div>
);
