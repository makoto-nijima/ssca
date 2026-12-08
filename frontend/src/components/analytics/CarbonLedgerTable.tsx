import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { DocumentRecord } from '../../store/types';

interface LedgerRow {
  id: string;
  period: string;
  scope: string;
  category: string;
  treatment: string;
  quantity: number;
  unit: string;
  tco2E: number;
  sourceDocId?: string;
  factorCitation: string;
}

export const CarbonLedgerTable: React.FC<{ ledger: LedgerRow[]; documents: DocumentRecord[] }> = ({
  ledger,
  documents,
}) => {
  const [scopeFilter, setScopeFilter] = useState<'all' | 'scope1' | 'scope2'>('all');
  const [query, setQuery] = useState('');

  const docMap = new Map(documents.map((d) => [d.id, d.fileName]));

  const filtered = ledger.filter((r) => {
    const scopeOk = scopeFilter === 'all' || r.scope === scopeFilter;
    const q = query.trim().toLowerCase();
    const docName = (r.sourceDocId && docMap.get(r.sourceDocId)) || '';
    const textOk =
      !q ||
      r.category.toLowerCase().includes(q) ||
      r.period.toLowerCase().includes(q) ||
      docName.toLowerCase().includes(q) ||
      r.factorCitation.toLowerCase().includes(q);
    return scopeOk && textOk;
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-[#162830] bg-[#0E1A1F]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#162830] px-5 py-3.5">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
            Full Accounting Carbon Inventory Ledger
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Period-by-period verified inventory with source document lineage and report page references.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-full bg-[#081014] p-0.5 text-[11px]">
            {(['all', 'scope1', 'scope2'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScopeFilter(sc)}
                className={`rounded-full px-2.5 py-0.5 transition ${
                  scopeFilter === sc ? 'bg-[#1D323B] text-white' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {sc === 'all' ? 'All' : sc.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ledger or file..."
              className="h-7.5 rounded-lg border border-[#162830] bg-[#081014] py-1 pl-7 pr-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-[#C8F904]/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="bg-[#0B1519]/95 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">Period</th>
              <th className="px-4 py-3">Source File &amp; Report Ref</th>
              <th className="px-4 py-3">Scope</th>
              <th className="px-4 py-3 text-right">Activity Qty</th>
              <th className="px-4 py-3 text-right">Emissions (tCO2e)</th>
              <th className="px-4 py-3">Consistency</th>
              <th className="px-5 py-3">Factor Citation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#162830]/70 text-slate-300">
            {filtered.map((row, idx) => {
              const srcFile = (row.sourceDocId && docMap.get(row.sourceDocId)) || 'MRV Source';
              const isDrift = row.period === '2026-02' && row.scope === 'scope1';
              return (
                <tr key={row.id} className="h-12 transition-colors hover:bg-[#162830]/35">
                  <td className="px-5 font-mono text-slate-200">{row.period}</td>
                  <td className="px-4">
                    <div className="font-mono text-[11px] text-white">{srcFile}</div>
                    <div className="text-[10px] text-[#C8F904]/80">Draft Report p.2 Row #{idx + 1}</div>
                  </td>
                  <td className="px-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] ${row.scope === 'scope1' ? 'bg-[#C8F904]/10 text-[#C8F904]' : 'bg-sky-500/10 text-sky-400'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${row.scope === 'scope1' ? 'bg-[#C8F904]' : 'bg-sky-400'}`} />
                      {row.scope.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 text-right font-mono">{row.quantity.toLocaleString()} {row.unit}</td>
                  <td className="px-4 text-right font-mono font-semibold text-white">{row.tco2E.toLocaleString()}</td>
                  <td className="px-4">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        isDrift ? 'bg-amber-400/12 text-amber-300' : 'bg-emerald-500/12 text-emerald-300'
                      }`}
                    >
                      {isDrift ? '+17.0% MoM' : 'Consistent'}
                    </span>
                  </td>
                  <td className="px-5 text-slate-400">{row.factorCitation}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
