import React, { useEffect, useState } from 'react';
import { Scale } from 'lucide-react';
import { gqlRequest } from '../lib/api';
import { useSscaStore } from '../store/useSscaStore';
import { TopAuditBanner } from '../components/analytics/TopAuditBanner';
import { AnalyticsChartsGrid } from '../components/analytics/AnalyticsChartsGrid';
import { DataLineageSection } from '../components/analytics/DataLineageSection';
import { AuditFindingsSection } from '../components/analytics/AuditFindingsSection';
import { CarbonLedgerTable } from '../components/analytics/CarbonLedgerTable';

const ANALYTICS_QUERY = `
  query AnalyticsView {
    analyticsOverview {
      totalAnomalies
      criticalAnomalies
      warningAnomalies
      summary {
        sectorId sectorName sectorTier totalTco2E scope1Tco2E scope2Tco2E
        ptbaePuCapTco2E idxcarbonOffsetTco2E grossExcessTco2E uncoveredExcessTco2E
        estimatedTaxIdr idxcarbonOffsetCostIdr offsetVsTaxSavingsIdr linearityScore
      }
      monthly { period scope1 scope2 capTco2E offsetTco2E }
      anomalies { anomalyType severity score note }
      ledger { id period scope category treatment quantity unit tco2E sourceDocId factorCitation }
    }
  }
`;

export const AnalyticsPage: React.FC = () => {
  const { sectorId, documents, knowledgeSources } = useSscaStore();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    gqlRequest(ANALYTICS_QUERY)
      .then((res) => setData(res.analyticsOverview))
      .catch(console.error);
  }, [sectorId, knowledgeSources.length]);

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center bg-[#0B1519] text-sm text-slate-500">
        Loading Carbon Accounting &amp; Audit Inventory...
      </div>
    );
  }

  const s = data.summary;
  const formatIdr = (v: number) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;
  const capPct = s.ptbaePuCapTco2E > 0 ? Math.round((s.totalTco2E / s.ptbaePuCapTco2E) * 1000) / 10 : 0;
  const linPct = Math.round(s.linearityScore * 100);
  const activeFrameworks = knowledgeSources.filter((k) => k.isActive);

  return (
    <div className="h-full overflow-y-auto bg-[#0B1519] px-7 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {(data.criticalAnomalies > 0 || data.warningAnomalies > 0) && (
          <TopAuditBanner
            criticalCount={data.criticalAnomalies}
            warningCount={data.warningAnomalies}
            estimatedTaxIdr={s.estimatedTaxIdr}
            uncoveredExcessTco2e={s.uncoveredExcessTco2E}
          />
        )}

        <div>
          <h1 className="font-heading text-xl font-semibold text-white">
            Carbon Accounting &amp; Audit Inventory
          </h1>
          {activeFrameworks.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {activeFrameworks.slice(0, 4).map((fw) => (
                <span
                  key={fw.id}
                  className="rounded-md border border-[#1D323B] bg-[#0E1A1F] px-2 py-0.5 text-[10px] font-medium text-slate-300"
                >
                  {fw.country}: {fw.name}
                </span>
              ))}
              {activeFrameworks.length > 4 && (
                <span className="font-mono text-[10px] text-slate-500">
                  +{activeFrameworks.length - 4} more active in Knowledge Bank
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 rounded-2xl border border-[#1D323B] bg-[#0E1A1F] p-5 shadow-[inset_0_1px_0_rgba(200,249,4,0.3)] lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">
                Total Scope 1 &amp; 2 vs. PTBAE-PU Cap
              </span>
              <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${capPct > 100 ? 'bg-rose-500/12 text-rose-400' : 'bg-emerald-500/12 text-emerald-400'}`}>
                {capPct}% of cap
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-3xl font-semibold tracking-tight text-white">
                {s.totalTco2E.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500">tCO2e</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#081014]">
              <div
                className={`h-full rounded-full ${capPct > 100 ? 'bg-gradient-to-r from-[#A3E635] to-rose-400' : 'bg-[#A3E635]'}`}
                style={{ width: `${Math.min(100, capPct)}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#162830] pt-3 font-mono text-[11px] text-slate-500 tabular-nums">
              <span>Cap {s.ptbaePuCapTco2E.toLocaleString()} t</span>
              <span>S1 {s.scope1Tco2E.toLocaleString()} t</span>
              <span className="text-sky-400">S2 {s.scope2Tco2E.toLocaleString()} t</span>
            </div>
          </div>

          <div className="col-span-12 rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">
                UU HPP Carbon Tax Exposure
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                Save {formatIdr(s.offsetVsTaxSavingsIdr)}
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-rose-400 tabular-nums">
              {formatIdr(s.estimatedTaxIdr)}
            </div>
            <div className="mt-3 border-t border-[#162830] pt-3 font-mono text-[11px] text-slate-500 tabular-nums">
              {s.uncoveredExcessTco2E.toLocaleString()} t uncovered x Rp 30,000/t | SPE-GRK: {s.idxcarbonOffsetTco2E.toLocaleString()} t
            </div>
          </div>

          <div className="col-span-12 rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5 lg:col-span-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">
                Linearity &amp; Audit
              </span>
              <Scale className="h-3.5 w-3.5 text-sky-400" />
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-white tabular-nums">
              {linPct}%
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-[#162830] pt-3 text-[11px] tabular-nums">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 font-mono text-rose-400">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> {data.criticalAnomalies} Crit
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 px-2 py-0.5 font-mono text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> {data.warningAnomalies} Warn
              </span>
            </div>
          </div>
        </div>

        <AnalyticsChartsGrid summary={s} monthly={data.monthly || []} />

        <DataLineageSection
          documents={documents}
          ledger={data.ledger || []}
          monthly={data.monthly || []}
        />

        <AuditFindingsSection anomalies={data.anomalies || []} summary={s} />

        <CarbonLedgerTable ledger={data.ledger || []} documents={documents} />
      </div>
    </div>
  );
};
