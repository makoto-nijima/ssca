import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronRight, ArrowLeft } from 'lucide-react';
import { gqlRequest } from '../lib/api';
import { useSscaStore } from '../store/useSscaStore';

interface HistoryItem {
  id: string;
  itemType: string;
  conversationId?: string | null;
  messageId?: string | null;
  title: string;
  snippet: string;
  date: string;
}

export const FullHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveConversation, setSidebarPanel } = useSscaStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'chat' | 'file'>('all');
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    gqlRequest<{ searchHistory: HistoryItem[] }>(
      `query FullHist($kw: String!) {
        searchHistory(keyword: $kw, limit: 100) { id itemType conversationId messageId title snippet date }
      }`,
      { kw: query }
    )
      .then((res) => setItems(res.searchHistory || []))
      .catch(() => setItems([]));
  }, [query]);

  const filtered = items.filter((i) => (filter === 'all' ? true : i.itemType === filter));

  const openItem = (item: HistoryItem) => {
    if (item.itemType === 'chat' && item.conversationId) {
      setActiveConversation(item.conversationId, item.messageId || null);
    } else {
      setSidebarPanel('documents');
    }
    navigate('/');
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0B1519] px-7 py-7">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => navigate('/')}
              className="mb-2 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Chat
            </button>
            <h1 className="font-heading text-xl font-semibold text-white">Audit &amp; MRV Archive</h1>
            <p className="mt-0.5 text-xs text-slate-400">
              Complete timeline of corporate carbon tax audit sessions and uploaded MRV files.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(['all', 'chat', 'file'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                  filter === f
                    ? 'border-[#C8F904]/40 bg-[#C8F904]/15 text-[#C8F904]'
                    : 'border-[#162830] bg-[#0E1A1F] text-slate-400 hover:text-slate-200'
                }`}
              >
                {f === 'all' ? 'All' : f === 'chat' ? 'Audits' : 'MRV Files'}
              </button>
            ))}
          </div>

          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search archive..."
              className="w-full rounded-xl border border-[#162830] bg-[#081014] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#C8F904]/50 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#162830] bg-[#0E1A1F]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No matching archive entries.</div>
          ) : (
            <div className="divide-y divide-[#162830]">
              {filtered.map((item) => (
                <button
                  key={`${item.itemType}_${item.id}`}
                  type="button"
                  onClick={() => openItem(item)}
                  className="flex h-14 w-full items-center gap-3.5 px-4 text-left transition hover:bg-[#162830]/45"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      item.itemType === 'chat' ? 'bg-[#C8F904]' : 'bg-sky-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-white">{item.title}</div>
                    <div className="truncate text-[11px] text-slate-500">{item.snippet}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#081014] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    {item.itemType}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">{item.date}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
