import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { TOOL_CATALOG, TOOL_CATEGORIES } from './toolCatalog';

interface Props {
  open: boolean;
  activeToolIds: string[];
  onToggleTool: (id: string) => void;
  onClose: () => void;
}

export const AgentToolsSliderModal: React.FC<Props> = ({
  open,
  activeToolIds,
  onToggleTool,
  onClose,
}) => {
  const [category, setCategory] = useState<string>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () =>
      TOOL_CATALOG.filter((tool) => {
        if (category !== 'ALL' && tool.category !== category) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            tool.name.toLowerCase().includes(q) ||
            tool.category.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [category, query],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#1D323B] bg-[#0B1519] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#162830] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading text-sm font-semibold text-white">Agent Tools</h2>
            <span className="rounded-full bg-[#C8F904]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C8F904]">
              {activeToolIds.length} active
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-[#14252C] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 border-b border-[#162830] px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools..."
              className="w-full rounded-xl border border-[#1D323B] bg-[#081014] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#C8F904] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOOL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-medium transition ${
                  category === cat
                    ? 'bg-[#C8F904] font-semibold text-[#081014]'
                    : 'bg-[#0E1A1F] text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-5">
          {filtered.map((tool) => {
            const Icon = tool.icon;
            const enabled = activeToolIds.includes(tool.id);
            return (
              <div
                key={tool.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 transition ${
                  enabled
                    ? 'border-[#C8F904]/45 bg-[#C8F904]/[0.05]'
                    : 'border-[#162830] bg-[#0E1A1F]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${
                      enabled
                        ? 'bg-[#C8F904]/15 text-[#C8F904] ring-[#C8F904]/40'
                        : 'bg-[#081014] text-slate-400 ring-[#1D323B]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">{tool.name}</div>
                    <div className="truncate text-[10px] text-slate-500">{tool.category}</div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => onToggleTool(tool.id)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    enabled ? 'bg-[#C8F904]' : 'bg-[#1D323B]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                      enabled
                        ? 'translate-x-[18px] bg-[#081014]'
                        : 'translate-x-[3px] bg-slate-400'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
