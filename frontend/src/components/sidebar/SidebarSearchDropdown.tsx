import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MessageSquare, FileText } from 'lucide-react';
import { gqlRequest } from '../../lib/api';

interface HistoryMatch {
  id: string;
  itemType: string;
  conversationId?: string | null;
  messageId?: string | null;
  title: string;
  snippet: string;
  date: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSelectChat: (convId: string, msgId: string | null) => void;
  onSelectDocsPanel: () => void;
}

export const SidebarSearchDropdown: React.FC<Props> = ({
  open,
  onClose,
  onSelectChat,
  onSelectDocsPanel,
}) => {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [matches, setMatches] = useState<HistoryMatch[]>([]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      try {
        const data = await gqlRequest<{ searchHistory: HistoryMatch[] }>(
          `query SearchHist($keyword: String!, $limit: Int) {
            searchHistory(keyword: $keyword, limit: $limit) {
              id itemType conversationId messageId title snippet date
            }
          }`,
          { keyword: searchText, limit: 6 }
        );
        setMatches(data.searchHistory || []);
      } catch {
        setMatches([]);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [open, searchText]);

  const openMatch = (m: HistoryMatch) => {
    onClose();
    if (m.itemType === 'chat' && m.conversationId) {
      onSelectChat(m.conversationId, m.messageId || null);
      navigate('/');
    } else {
      onSelectDocsPanel();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && matches.length > 0) {
      e.preventDefault();
      const firstChat = matches.find((m) => m.itemType === 'chat') || matches[0];
      openMatch(firstChat);
    }
  };

  return (
    <div
      className={`grid transition-all duration-250 ease-out ${
        open
          ? 'grid-rows-[1fr] opacity-100 border-b border-[#1D323B]'
          : 'grid-rows-[0fr] opacity-0 border-b-0 pointer-events-none'
      }`}
    >
      <div className="overflow-hidden bg-[#0E1A1F]">
        <div className="p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search chats or files..."
              className="w-full rounded-lg border border-[#27424D] bg-[#081014] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder-slate-500 focus:border-[#C8F904] focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-56 divide-y divide-[#1D323B]/70 overflow-y-auto border-t border-[#1D323B]">
          {matches.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-slate-500">
              No matching records found.
            </div>
          ) : (
            matches.map((m) => (
              <button
                key={m.id}
                onClick={() => openMatch(m)}
                className="flex w-full items-start gap-2 px-3 py-2 text-left transition hover:bg-[#14242B]"
              >
                {m.itemType === 'chat' ? (
                  <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8F904]" />
                ) : (
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-100">{m.title}</span>
                    <span className="shrink-0 text-[10px] text-slate-500">{m.date.slice(0, 10)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-slate-400">{m.snippet}</p>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-end border-t border-[#1D323B] bg-[#081014] px-3 py-1.5">
          <Link
            to="/history"
            onClick={onClose}
            className="rounded px-2 py-0.5 text-xs font-bold tracking-widest text-[#C8F904] hover:bg-[#14242B]"
            title="Open full history archive"
          >
            ...
          </Link>
        </div>
      </div>
    </div>
  );
};
