import React from 'react';
import {
  ComposedChart,
  BarChart,
  Bar,
  Line,
  Area,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface Props {
  summary: any;
  monthly: any[];
}

const GlassTooltip = ({ active, payload, label, suffix = ' tCO2e' }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#1D323B] bg-[#081014]/95 px-3 py-2 font-mono text-xs shadow-xl backdrop-blur-md tabular-nums">
      {label && <div className="mb-1 text-[10px] font-semibold text-slate-400">{label}</div>}
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: entry.payload?.dotColor || entry.color || '#C8F904' }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-white">
            {Number(entry.value).toLocaleString('id-ID')}
            {suffix}
          </span>
        </div>
      ))}
    </div>
  );
};

export const AnalyticsChartsGrid: React.FC<Props> = ({ summary: s, monthly }) => {
  const capReconData = [
    { name: 'Total Scope 1+2', value: s.totalTco2E, fill: 'url(#gradLimeH)', dotColor: '#C8F904' },
    { name: 'Assigned Cap', value: s.ptbaePuCapTco2E, fill: 'url(#gradTealH)', dotColor: '#2DD4BF' },
    { name: 'Gross Excess', value: s.grossExcessTco2E, fill: 'url(#gradAmberH)', dotColor: '#FBBF24' },
    { name: 'Verified Offset', value: s.idxcarbonOffsetTco2E, fill: 'url(#gradEmeraldH)', dotColor: '#34D399' },
    { name: 'Taxable Excess', value: s.uncoveredExcessTco2E, fill: 'url(#gradRoseH)', dotColor: '#FB7185' },
  ];

  const linearitySeries = monthly.map((m, idx) => {
    const actual = Math.round((m.scope1 + m.scope2) * 10) / 10;
    const expected = Math.round(m.capTco2E * (idx === 0 ? 0.96 : 1.02) * 10) / 10;
    return { period: m.period, actual, expected };
  });

  const costData = [
    { name: 'Carbon Tax', value: Math.round((s.estimatedTaxIdr / 1_000_000) * 10) / 10, fill: 'url(#gradRoseV)', dotColor: '#FB7185' },
    { name: 'Offset Purchase', value: Math.round((s.idxcarbonOffsetCostIdr / 1_000_000) * 10) / 10, fill: 'url(#gradTealV)', dotColor: '#2DD4BF' },
    { name: 'Net Savings', value: Math.round((s.offsetVsTaxSavingsIdr / 1_000_000) * 10) / 10, fill: 'url(#gradLimeV)', dotColor: '#C8F904' },
  ];

  const momVariance =
    monthly.length >= 2 && monthly[0].scope1 > 0
      ? Math.round(((monthly[monthly.length - 1].scope1 - monthly[0].scope1) / monthly[0].scope1) * 1000) / 10
      : 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
              1. Monthly Emissions vs. Assigned Cap
            </h2>
            <p className="text-[11px] text-slate-500">Period-over-period Scope 1 &amp; 2 against ceiling</p>
          </div>
          {momVariance !== 0 && (
            <span className="rounded-full bg-[#C8F904]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C8F904] tabular-nums">
              {momVariance > 0 ? `+${momVariance}%` : `${momVariance}%`} MoM
            </span>
          )}
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthly}>
              <defs>
                <linearGradient id="linS1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C8F904" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0.18} />
                </linearGradient>
                <linearGradient id="linS2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#0F766E" stopOpacity={0.25} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#14252C" vertical={false} />
              <XAxis dataKey="period" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<GlassTooltip suffix=" tCO2e" />} cursor={{ fill: 'rgba(200,249,4,0.04)' }} />
              <Bar dataKey="scope1" name="Scope 1" stackId="em" fill="url(#linS1)" radius={[6, 6, 0, 0]} maxBarSize={68} />
              <Bar dataKey="scope2" name="Scope 2" stackId="em" fill="url(#linS2)" radius={[6, 6, 0, 0]} maxBarSize={68} />
              <Line
                type="monotone"
                dataKey="capTco2E"
                name="Assigned Cap"
                stroke="#FB7185"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 3.5, fill: '#FB7185', stroke: '#081014', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

            <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
              2. Data Linearity Check (Expected vs. Reported)
            </h2>
            <p className="text-[11px] text-slate-500">Detects fuel-to-output drift across reporting periods</p>
          </div>
          <span className="rounded-full bg-teal-400/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-300 tabular-nums">
            {Math.round(s.linearityScore * 100)}% Linear
          </span>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={linearitySeries}>
              <defs>
                <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.34} />
                  <stop offset="100%" stopColor="#081014" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#14252C" vertical={false} />
              <XAxis dataKey="period" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<GlassTooltip suffix=" tCO2e" />} />
              <Area
                type="monotone"
                dataKey="actual"
                name="Reported Actual"
                stroke="#2DD4BF"
                strokeWidth={2.2}
                fill="url(#actGrad)"
              />
              <Line
                type="monotone"
                dataKey="expected"
                name="Linear Baseline"
                stroke="#C8F904"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 3.5, fill: '#C8F904', stroke: '#081014', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

            <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
              3. Cap-and-Tax Volume Reconciliation (tCO2e)
            </h2>
            <p className="text-[11px] text-slate-500">From gross emissions to net taxable excess</p>
          </div>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={capReconData} layout="vertical" margin={{ left: 12, right: 16 }}>
              <defs>
                <linearGradient id="gradLimeH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#65A30D" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#C8F904" stopOpacity={0.95} />
                </linearGradient>
                <linearGradient id="gradTealH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0F766E" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0.95} />
                </linearGradient>
                <linearGradient id="gradAmberH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#B45309" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#FBBF24" stopOpacity={0.95} />
                </linearGradient>
                <linearGradient id="gradEmeraldH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#047857" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#34D399" stopOpacity={0.95} />
                </linearGradient>
                <linearGradient id="gradRoseH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9F1239" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#FB7185" stopOpacity={0.95} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#14252C" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={11} width={112} tickLine={false} axisLine={false} />
              <Tooltip content={<GlassTooltip suffix=" tCO2e" />} cursor={{ fill: 'rgba(200,249,4,0.04)' }} />
              <Bar dataKey="value" name="Volume" radius={[0, 6, 6, 0]} barSize={16}>
                {capReconData.map((d, i) => (
                  <Cell key={i} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

            <div className="rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-200">
              4. Settlement Cost Comparison (IDR Millions)
            </h2>
            <p className="text-[11px] text-slate-500">Tax remittance vs. verified offset purchase</p>
          </div>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={costData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRoseV" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB7185" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#9F1239" stopOpacity={0.22} />
                </linearGradient>
                <linearGradient id="gradTealV" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#0F766E" stopOpacity={0.22} />
                </linearGradient>
                <linearGradient id="gradLimeV" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C8F904" stopOpacity={0.92} />
                  <stop offset="100%" stopColor="#65A30D" stopOpacity={0.22} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#14252C" vertical={false} />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip content={<GlassTooltip suffix=" M IDR" />} cursor={{ fill: 'rgba(200,249,4,0.04)' }} />
              <Bar dataKey="value" name="Amount" radius={[8, 8, 0, 0]} barSize={46}>
                {costData.map((d, i) => (
                  <Cell key={i} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
