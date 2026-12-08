import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, FileText, CheckCircle2, CornerDownRight } from 'lucide-react';

interface Anomaly {
  anomalyType: string;
  severity: string;
  score: number;
  note: string;
}

interface Props {
  anomalies: Anomaly[];
  summary: any;
}

function getForensicGuidance(a: Anomaly, summary: any) {
  const tax = Math.round(summary.estimatedTaxIdr || 0).toLocaleString('id-ID');
  const save = Math.round(summary.offsetVsTaxSavingsIdr || 0).toLocaleString('id-ID');
  const excess = Number(summary.uncoveredExcessTco2E || 0).toLocaleString();

  if (a.anomalyType === 'ptbae_pu_cap_breach') {
    return {
      sourceRef: 'PT_Nusantara_Carbon_Audit_2031.pdf (p.1 Covenants) vs 2030 (p.2)',
      impact: `Rp ${tax} Carbon Tax exposure (UU HPP Pasal 13(8))`,
      primaryAction: `Purchase ${excess} tCO2e of SPE-GRK on IDXCarbon (~Rp 24,500/t) to flip FY 2031 Cap Covenant from Fail to Pass and save ~Rp ${save}.`,
      fallbackAction: `If IDXCarbon liquidity is unavailable before period close, provision Rp ${tax} in restated SG&A for DJP carbon tax remittance.`,
    };
  }
  if (a.anomalyType === 'fuel_to_output_linearity') {
    return {
      sourceRef: 'PT_Nusantara_Carbon_Audit_2031.pdf (p.3 Mix) vs 2030 (p.3 Mix)',
      impact: 'Unit A heat-rate drift (+8.9% YoY) drove 68% of the 5,230 tCO2e emission jump',
      primaryAction: 'Audit Unit A boiler heat-rate logs against 33,400 MWh output and shift peak load toward Unit B biomass co-firing (0.676 tCO2e/MWh).',
      fallbackAction: 'If coal quality variation caused the extra tonnage, attach the accredited lab NCV certificate to justify the intensity shift in SRN PPI.',
    };
  }
  return {
    sourceRef: 'PT_Nusantara_Carbon_Audit_2031.pdf | p.3 Restated Ledger',
    impact: 'Tier 2 default factor used; third-party lab NCV required for audit defense',
    primaryAction: 'Upload the accredited laboratory Net Calorific Value (NCV) certificate to replace supplier estimates.',
    fallbackAction: 'Keep the official Kementerian ESDM Tier 2 default factor and document the disclosure on p.1.',
  };
}

export const AuditFindingsSection: React.FC<Props> = ({ anomalies, summary }) => {
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning'>('all');
  const filtered = anomalies.filter((a) => (filter === 'all' ? true : a.severity === filter));

  return (
    <section id="audit-findings-section" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
            Forensic Audit Findings &amp; Recommended Actions ({filtered.length})
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Detailed discrepancy analysis, exact report citations, primary action steps, and fallback options.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[#162830] bg-[#081014] p-0.5 text-[11px]">
          {(['all', 'critical', 'warning'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 capitalize transition ${
                filter === f ? 'bg-[#1D323B] text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((a, i) => {
          const isCrit = a.severity === 'critical';
          const guide = getForensicGuidance(a, summary);
          return (
            <div
              key={i}
              className={`rounded-2xl border bg-[#0E1A1F] p-5 ${
                isCrit ? 'border-rose-500/35' : 'border-amber-400/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#162830] pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      isCrit ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-400/15 text-amber-300'
                    }`}
                  >
                    {isCrit ? <ShieldAlert className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {a.severity}
                  </span>
                  <span className="font-mono text-xs font-semibold text-white">{a.anomalyType}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#C8F904]/90">
                  <FileText className="h-3 w-3" />
                  {guide.sourceRef}
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">What We Found</div>
                  <p className="text-xs leading-relaxed text-slate-200">{a.note}</p>
                  <div className="rounded-lg bg-[#081014] px-3 py-2 text-[11px] text-slate-400">
                    <strong className="text-slate-200">Impact:</strong> {guide.impact}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[#162830] pt-3 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> Recommended Action
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">{guide.primaryAction}</p>
                  </div>

                  <div className="rounded-xl border border-[#162830] bg-[#0B1519] p-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <CornerDownRight className="h-3 w-3 text-amber-400" /> If Not Possible (Fallback Option)
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{guide.fallbackAction}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
