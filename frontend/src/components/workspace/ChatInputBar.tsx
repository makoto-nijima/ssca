import React from 'react';
import { ArrowUp, Paperclip, BookOpen, Mic, Volume2, Cpu } from 'lucide-react';

interface Props {
  input: string;
  onInputChange: (v: string) => void;
  sending: boolean;
  mcpConnected: boolean;
  micActive: boolean;
  volume: number;
  showQuickChips?: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onQuickPrompt?: (prompt: string) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenKnowledge: () => void;
  onToggleMic: () => void;
  onToggleVolume: () => void;
  onOpenMcp: () => void;
}

const SUGGESTIONS = [
  { label: 'Verify linearity', prompt: 'Verify fuel-to-output data linearity and flag Critical or Warning anomalies.' },
  { label: 'Estimate carbon tax', prompt: 'Calculate our PTBAE-PU cap excess, IDXCarbon offsets, and UU HPP Carbon Tax exposure.' },
  { label: 'Draft MRV report', prompt: 'Generate report for Indonesia Carbon Tax & MRV readiness pending human verification.' },
];

export const ChatInputBar: React.FC<Props> = ({
  input,
  onInputChange,
  sending,
  mcpConnected,
  micActive,
  volume,
  showQuickChips,
  onSubmit,
  onQuickPrompt,
  onUpload,
  onOpenKnowledge,
  onToggleMic,
  onToggleVolume,
  onOpenMcp,
}) => (
  <form onSubmit={onSubmit} className="w-full space-y-2.5">
    <div className="rounded-[22px] border border-[#1C3039] bg-[#0E1A1F] px-3.5 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition focus-within:border-[#C8F904]/55">
      <input
        type="text"
        value={input}
        onChange={(e) => onInputChange(e.target.value)}
        placeholder="Ask SSCA to verify MRV data, estimate carbon tax, or draft a report..."
        className="chat-prose w-full bg-transparent px-1 py-1.5 text-[14px] text-white placeholder-slate-500 focus:outline-none"
      />

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <label
            title="Attach MRV files (Coal Invoice, Lab NCV, CEMS Log, IDXCarbon Cert)"
            className="cursor-pointer rounded-full p-1.5 text-slate-400 transition hover:bg-[#14242B] hover:text-slate-100"
          >
            <Paperclip className="h-4 w-4" />
            <input type="file" multiple className="hidden" onChange={onUpload} />
          </label>

          <button
            type="button"
            onClick={onOpenKnowledge}
            title="Knowledge Bank"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-slate-400 transition hover:bg-[#14242B] hover:text-slate-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Knowledge Bank</span>
          </button>

          <button
            type="button"
            onClick={onToggleMic}
            title="Voice input"
            className={`rounded-full p-1.5 transition ${
              micActive ? 'bg-[#C8F904]/15 text-[#C8F904]' : 'text-slate-500 hover:bg-[#14242B] hover:text-slate-200'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleVolume}
            title={`Voice output (${Math.round(volume * 100)}%)`}
            className={`rounded-full p-1.5 transition ${
              volume > 0 ? 'text-slate-400 hover:bg-[#14242B]' : 'text-slate-600 hover:bg-[#14242B]'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMcp}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              mcpConnected
                ? 'bg-[#C8F904]/12 text-[#C8F904]'
                : 'text-slate-400 hover:bg-[#14242B] hover:text-slate-200'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            {mcpConnected ? 'MCP' : 'Connect MCP'}
          </button>

          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C8F904] text-[#081014] transition hover:brightness-110 disabled:opacity-30"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>

    {showQuickChips && onQuickPrompt && (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.label}
            type="button"
            disabled={sending}
            onClick={() => onQuickPrompt(s.prompt)}
            className="rounded-full border border-[#162830] bg-transparent px-3 py-1 text-[11px] font-medium text-slate-400 transition hover:border-[#27424D] hover:bg-[#0E1A1F] hover:text-slate-200"
          >
            {s.label}
          </button>
        ))}
      </div>
    )}
  </form>
);
