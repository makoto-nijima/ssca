import React, { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { discoverCountryApi, gqlRequest } from '../../lib/api';

interface CountrySuggestion {
  name: string;
  regulator: string;
  source_url: string;
  effective_year: number;
  summary: string;
  fields: { key: string; label: string; unit: string; required: boolean }[];
}

const QUICK_COUNTRIES = ['Singapore', 'Japan', 'South Korea', 'Germany', 'Australia', 'China', 'Malaysia'];

export const CountryDiscoveryTab: React.FC<{ onAdded: () => Promise<void> }> = ({ onAdded }) => {
  const [countryQuery, setCountryQuery] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [discoveryNote, setDiscoveryNote] = useState('');
  const [suggestions, setSuggestions] = useState<CountrySuggestion[]>([]);
  const [addingIdx, setAddingIdx] = useState<number | null>(null);

  const triggerDiscovery = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setCountryQuery(clean);
    setDiscovering(true);
    try {
      const res = await discoverCountryApi(clean);
      setDiscoveryNote(res.note || '');
      setSuggestions(res.suggestions || []);
    } finally {
      setDiscovering(false);
    }
  };

  const addDiscoveredSource = async (s: CountrySuggestion, idx: number) => {
    setAddingIdx(idx);
    try {
      const f0 = s.fields[0] || { key: 'intl_verified_tco2e', label: 'Verified Facility Emissions', unit: 'tCO2e' };
      await gqlRequest(
        `mutation AddStd($input: CustomStandardInput!) { addCustomKnowledgeSource(input: $input) { id } }`,
        {
          input: {
            name: s.name,
            region: countryQuery.trim() || 'International',
            country: countryQuery.trim() || 'International',
            regulator: s.regulator,
            sourceUrl: s.source_url,
            effectiveYear: s.effective_year,
            fieldKey: f0.key,
            fieldLabel: f0.label,
            fieldUnit: f0.unit,
            clauseCode: 'KB-AUTO',
            clauseSummary: s.summary,
          },
        }
      );
      await onAdded();
    } finally {
      setAddingIdx(null);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerDiscovery(countryQuery);
        }}
        className="flex items-center gap-2 rounded-xl border border-[#162830] bg-[#081014] px-3.5 py-2 focus-within:border-[#C8F904]/60"
      >
        <Search className="h-4 w-4 text-slate-500" />
        <input
          value={countryQuery}
          onChange={(e) => setCountryQuery(e.target.value)}
          placeholder="Enter any country name to discover official carbon tax & ETS credentials..."
          className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={discovering}
          className="inline-flex items-center gap-1 rounded-lg bg-[#C8F904] px-3 py-1.5 text-xs font-semibold text-[#081014] hover:brightness-110 disabled:opacity-50"
        >
          <Sparkles className="h-3 w-3" />
          {discovering ? 'Searching...' : 'Discover'}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-slate-500">Quick pick:</span>
        {QUICK_COUNTRIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => triggerDiscovery(c)}
            className="rounded-full border border-[#162830] bg-[#0E1A1F] px-3 py-1 text-[11px] text-slate-300 transition hover:border-[#C8F904]/50 hover:text-white"
          >
            {c}
          </button>
        ))}
      </div>

      {discoveryNote && <p className="text-xs text-[#C8F904]">{discoveryNote}</p>}

      <div className="space-y-2.5">
        {suggestions.map((s, idx) => (
          <div key={idx} className="flex items-start justify-between gap-4 rounded-xl border border-[#162830] bg-[#0E1A1F] p-4">
            <div>
              <h4 className="text-sm font-medium text-white">{s.name}</h4>
              <p className="text-[11px] text-slate-500">{s.regulator} | Effective {s.effective_year}</p>
              <p className="mt-1.5 text-xs text-slate-300">{s.summary}</p>
            </div>
            <button
              onClick={() => addDiscoveredSource(s, idx)}
              disabled={addingIdx === idx}
              className="shrink-0 rounded-lg bg-[#C8F904] px-3 py-1.5 text-xs font-semibold text-[#081014] hover:brightness-110"
            >
              {addingIdx === idx ? 'Adding...' : 'Add'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
