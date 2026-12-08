import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

interface Props {
  criticalCount: number;
  warningCount: number;
  estimatedTaxIdr: number;
  uncoveredExcessTco2e: number;
}

export const TopAuditBanner: React.FC<Props> = ({
  criticalCount,
  warningCount,
  estimatedTaxIdr,
  uncoveredExcessTco2e,
}) => {
  const hasCritical = criticalCount > 0;
  const fmtIdr = (v: number) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;

  return (
    <div
      className={`rounded-2xl border px-5 py-4 shadow-lg ${
        hasCritical
          ? 'border-rose-500/40 bg-gradient-to-r from-rose-500/14 via-rose-500/[0.06] to-[#0E1A1F]'
          : 'border-amber-400/35 bg-gradient-to-r from-amber-400/14 via-amber-400/[0.05] to-[#0E1A1F]'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            hasCritical ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-400/20 text-amber-300'
          }`}
        >
          {hasCritical ? <ShieldAlert className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        </div>
        <div>
          <span className="font-heading text-sm font-bold text-white">
            {hasCritical
              ? `${criticalCount} Critical & ${warningCount} Warning Audit Findings Require Review`
              : `${warningCount} Warning Findings Detected in MRV Inventory`}
          </span>
          <p className="mt-1 text-xs leading-relaxed text-slate-300 tabular-nums">
            {uncoveredExcessTco2e > 0
              ? `Current period exceeds assigned cap with ${uncoveredExcessTco2e.toLocaleString()} tCO2e uncovered after offsets, creating an estimated ${fmtIdr(estimatedTaxIdr)} carbon tax exposure. Review source citations and action plans below before sign-off.`
              : 'Review flagged data consistency checks and source citations below before locking your MRV report.'}
          </p>
        </div>
      </div>
    </div>
  );
};
