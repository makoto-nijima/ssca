import React from 'react';
import { FileText, ShieldAlert, AlertTriangle } from 'lucide-react';
import { ChatMessage } from '../../store/types';

interface Props {
  message: ChatMessage;
  highlighted: boolean;
  onOpenArtifact: (artifactId: string) => void;
}

export const ChatMessageCard: React.FC<Props> = ({ message, highlighted, onOpenArtifact }) => {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div
          className={`chat-prose max-w-[78%] rounded-2xl rounded-tr-sm border border-[#243B45] bg-[#162932] px-4 py-2.5 text-[14px] leading-relaxed text-slate-100 shadow-sm ${
            highlighted ? 'message-jump-highlight' : ''
          }`}
        >
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>
      </div>
    );
  }

  const lines = message.content.split('\n').filter((l) => l.trim().length > 0);

  return (
    <div className="flex items-start justify-start gap-3">
      <div className="mt-3 flex h-6 w-6 shrink-0 items-center justify-center font-mono text-xs font-bold tracking-tighter text-[#C8F904] select-none">
        &gt;&gt;
      </div>

      <div
        className={`min-w-0 max-w-[86%] space-y-2.5 rounded-2xl rounded-tl-sm border border-[#1B303A] bg-[#0B161B]/90 px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-sm ${
          highlighted ? 'message-jump-highlight' : ''
        }`}
      >
        <div className="chat-prose space-y-2 text-[14px] leading-[1.7] text-slate-200 tabular-nums">
          {lines.map((line, idx) => {
            if (line.includes('[CRITICAL]')) {
              return (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border-l-2 border-rose-500 bg-rose-500/[0.08] px-3 py-2 text-[13px] text-rose-100"
                >
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  <span>{line.replace(/^-?\s*\[CRITICAL\]\s*/, '')}</span>
                </div>
              );
            }
            if (line.includes('[WARNING]')) {
              return (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border-l-2 border-amber-400 bg-amber-500/[0.08] px-3 py-2 text-[13px] text-amber-100"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{line.replace(/^-?\s*\[WARNING\]\s*/, '')}</span>
                </div>
              );
            }
            if (line.startsWith('[STATUS:')) {
              return (
                <p key={idx} className="font-medium text-slate-100">
                  {line.replace(/\[STATUS:[^\]]+\]\s*/, '')}
                </p>
              );
            }
            return <p key={idx}>{line}</p>;
          })}
        </div>

        {message.artifactId && (
          <div className="flex items-center border-t border-[#162830] pt-2.5">
            <button
              onClick={() => onOpenArtifact(message.artifactId!)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C8F904] px-3 py-1 text-[11px] font-bold text-[#081014] hover:brightness-110"
            >
              <FileText className="h-3 w-3" />
              Review Draft PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
