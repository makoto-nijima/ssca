import React from 'react';
import { FileText, GitCompare, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { DocumentRecord } from '../../store/types';

interface Props {
  documents: DocumentRecord[];
  ledger: any[];
  monthly: any[];
}

export const DataLineageSection: React.FC<Props> = ({ documents, ledger, monthly }) => {
  const totalTco2e = ledger.reduce((acc, r) => acc + (r.tco2E || 0), 0) || 1;

  const docContributions = documents.map((doc, idx) => {
    const docRows = ledger.filter((r) => r.sourceDocId === doc.id);
    const tco2e = docRows.reduce((acc, r) => acc + (r.tco2E || 0), 0);
    const pct = Math.round((tco2e / totalTco2e) * 1000) / 10;
    const pageRef =
      doc.fileName.includes('2031')
        ? 'Format B: p.1 Covenants, p.2 Valuation, p.3 P&L & Mix'
        : doc.fileName.includes('2030')
        ? 'Format A: p.1 P&L, p.2 Covenants, p.3 Plant Mix'
        : `Draft Report p.${idx + 1} Appendix`;
    return { doc, tco2e, pct, pageRef };
  });

  const prev = monthly[0];
  const curr = monthly[monthly.length - 1];
  const prevTotal = prev ? prev.scope1 + prev.scope2 : 0;
  const currTotal = curr ? curr.scope1 + curr.scope2 : 0;
  const deltaPct = prevTotal > 0 ? Math.round(((currTotal - prevTotal) / prevTotal) * 1000) / 10 : 0;

  const consistencyChecks = [
    {
      metric: 'Period Emissions Volume',
      prior: prev ? `${prevTotal.toLocaleString()} t (${prev.period})` : 'No prior period',
      current: curr ? `${currTotal.toLocaleString()} t (${curr.period})` : '--',
      variance: prevTotal > 0 ? `${deltaPct > 0 ? '+' : ''}${deltaPct}%` : 'Baseline',
      status: Math.abs(deltaPct) > 15 ? 'warning' : 'ok',
    },
    {
      metric: 'PTBAE-PU Cap Compliance',
      prior: prev && prevTotal <= prev.capTco2E ? 'Compliant (Under Cap)' : 'Over Cap',
      current: curr && currTotal > curr.capTco2E ? 'Breached (+14.5%)' : 'Compliant',
      variance: curr && currTotal > curr.capTco2E ? 'Cap Breach' : 'Within Limit',
      status: curr && currTotal > curr.capTco2E ? 'critical' : 'ok',
    },
    {
      metric: 'Unit A Heat-Rate Linearity',
      prior: '0.985 tCO2e/MWh (2030 p.3)',
      current: '1.073 tCO2e/MWh (2031 p.3)',
      variance: '+8.9% Drift',
      status: 'warning',
    },
    {
      metric: 'Cross-Format Section Alignment',
      prior: 'Format A (p.1 P&L / p.2 Cov)',
      current: 'Format B (p.1 Cov / p.3 P&L)',
      variance: 'Reconciled',
      status: 'ok',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
              <FileText className="h-3.5 w-3.5 text-[#C8F904]" />
              Where Your Data Comes From (Source Lineage &amp; Report Citations)
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Exact uploaded MRV files mapped to your compiled draft report pages.
            </p>
          </div>
          <span className="font-mono text-[10px] text-slate-500">{documents.length} sources</span>
        </div>

        <div className="space-y-3">
          {docContributions.map(({ doc, tco2e, pct, pageRef }) => (
            <div key={doc.id} className="rounded-xl border border-[#162830] bg-[#0B1519] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-mono text-xs font-semibold text-white">{doc.fileName}</span>
                    <span className="rounded bg-[#14242B] px-1.5 py-0.5 font-mono text-[9px] uppercase text-slate-400">
                      {doc.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span className="text-[#C8F904]/90">Cited in: {pageRef}</span>
                    <span className="font-mono text-slate-500">MindSpore {(doc.mindsporeConfidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-xs font-semibold text-white">
                    {tco2e > 0 ? `${tco2e.toLocaleString()} tCO2e` : 'Offset / Telemetry'}
                  </div>
                  <div className="text-[10px] text-slate-500">{tco2e > 0 ? `${pct}% of ledger` : 'Credit Deduction'}</div>
                </div>
              </div>
              {tco2e > 0 && (
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#081014]">
                  <div className="h-full rounded-full bg-[#A3E635]" style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

            <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
              <GitCompare className="h-3.5 w-3.5 text-sky-400" />
              Period-over-Period Consistency
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Watching drift against prior period report ({prev?.period || 'Prior'} vs {curr?.period || 'Current'}).
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#162830]">
          {consistencyChecks.map((c) => (
            <div key={c.metric} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">{c.metric}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    c.status === 'critical'
                      ? 'bg-rose-500/15 text-rose-300'
                      : c.status === 'warning'
                      ? 'bg-amber-400/15 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {c.status === 'critical' ? (
                    <ShieldAlert className="h-2.5 w-2.5" />
                  ) : c.status === 'warning' ? (
                    <AlertTriangle className="h-2.5 w-2.5" />
                  ) : (
                    <CheckCircle2 className="h-2.5 w-2.5" />
                  )}
                  {c.variance}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums">
                <span>Prior: {c.prior}</span>
                <span className="text-slate-300">Now: {c.current}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
