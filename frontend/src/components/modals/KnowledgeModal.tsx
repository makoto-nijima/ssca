import React, { useState } from 'react';
import { X, BookOpen, ExternalLink, Globe, Plus, Upload } from 'lucide-react';
import { useSscaStore } from '../../store/useSscaStore';
import { gqlRequest, uploadFilesApi } from '../../lib/api';
import { CountryDiscoveryTab } from './CountryDiscoveryTab';

export const KnowledgeModal: React.FC = () => {
  const { knowledgeModalOpen, setKnowledgeModalOpen, knowledgeSources, refreshWorkspace } = useSscaStore();
  const [tab, setTab] = useState<'indonesia' | 'discover' | 'custom'>('indonesia');
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    country: '',
    regulator: '',
    sourceUrl: 'https://',
    effectiveYear: 2025,
    fieldKey: 'custom_verified_tco2e',
    fieldLabel: 'Verified Facility Carbon Emissions',
    fieldUnit: 'tCO2e',
    clauseCode: 'NAT-1',
    clauseSummary: '',
  });

  if (!knowledgeModalOpen) return null;

  const toggleSource = async (id: string, active: boolean) => {
    await gqlRequest(
      `mutation ToggleSrc($id: String!, $active: Boolean!) { toggleKnowledgeSource(id: $id, active: $active) { id isActive } }`,
      { id, active }
    );
    await refreshWorkspace();
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await gqlRequest(
      `mutation AddStd($input: CustomStandardInput!) { addCustomKnowledgeSource(input: $input) { id } }`,
      { input: { ...form, region: form.country || 'International' } }
    );
    await refreshWorkspace();
    setTab('indonesia');
  };

  const handleLearnTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadFilesApi([file], true);
      await refreshWorkspace();
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081014]/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#162830] bg-[#0B1519] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#162830] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-[#C8F904]" />
            <div>
              <h2 className="font-heading text-sm font-semibold text-white">
                Knowledge Bank &amp; Regulatory Credentials
              </h2>
              <p className="text-[11px] text-slate-500">
                Indonesia-first Carbon Tax engine with AI Country Discovery for international frameworks.
              </p>
            </div>
          </div>
          <button onClick={() => setKnowledgeModalOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-[#162830] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[#162830] px-6 py-3">
          <div className="inline-flex items-center gap-1 rounded-full border border-[#162830] bg-[#081014] p-1">
            <button
              onClick={() => setTab('indonesia')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                tab === 'indonesia' ? 'bg-[#1D323B] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Credentials ({knowledgeSources.length})
            </button>
            <button
              onClick={() => setTab('discover')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                tab === 'discover' ? 'bg-[#1D323B] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="h-3 w-3 text-[#C8F904]" />
              AI Country Discovery
            </button>
            <button
              onClick={() => setTab('custom')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                tab === 'custom' ? 'bg-[#1D323B] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Plus className="h-3 w-3" />
              Custom / Template
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'indonesia' && (
            <div className="space-y-2.5">
              {knowledgeSources.map((src) => (
                <div
                  key={src.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-[#162830] bg-[#0E1A1F] px-4 py-3.5 transition hover:border-[#1D323B]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#081014] px-1.5 py-0.5 font-mono text-[10px] text-[#C8F904]">
                        {src.country} | {src.effectiveYear}
                      </span>
                      <span className="text-[11px] text-slate-500">{src.regulator}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-medium text-white">{src.name}</h3>
                    {src.clauses[0] && (
                      <p className="mt-1 line-clamp-1 text-xs text-slate-400">{src.clauses[0].summary}</p>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-[11px]">
                      <span className="font-mono text-slate-500">{src.fieldDefinitions.length} checklist fields</span>
                      <a href={src.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#C8F904]/90 hover:underline">
                        Official source <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={src.isActive}
                    onClick={() => toggleSource(src.id, !src.isActive)}
                    className={`relative mt-1 h-5 w-9 shrink-0 rounded-full transition-colors ${
                      src.isActive ? 'bg-[#C8F904]' : 'bg-[#162830]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-[#081014] transition-transform ${
                        src.isActive ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'discover' && (
            <CountryDiscoveryTab
              onAdded={async () => {
                await refreshWorkspace();
                setTab('indonesia');
              }}
            />
          )}

          {tab === 'custom' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <form onSubmit={handleAddCustom} className="space-y-2.5 rounded-xl border border-[#162830] bg-[#0E1A1F] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Register Custom Credential</h3>
                <input required placeholder="Credential / Regulation Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#162830] bg-[#081014] px-3 py-2 text-xs text-white focus:border-[#C8F904]/50 focus:outline-none" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="rounded-lg border border-[#162830] bg-[#081014] px-3 py-2 text-xs text-white focus:border-[#C8F904]/50 focus:outline-none" />
                  <input placeholder="Regulator" value={form.regulator} onChange={(e) => setForm({ ...form, regulator: e.target.value })} className="rounded-lg border border-[#162830] bg-[#081014] px-3 py-2 text-xs text-white focus:border-[#C8F904]/50 focus:outline-none" />
                </div>
                <input placeholder="Official Source URL" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} className="w-full rounded-lg border border-[#162830] bg-[#081014] px-3 py-2 text-xs text-white focus:border-[#C8F904]/50 focus:outline-none" />
                <textarea rows={2} placeholder="Rule summary" value={form.clauseSummary} onChange={(e) => setForm({ ...form, clauseSummary: e.target.value })} className="w-full rounded-lg border border-[#162830] bg-[#081014] px-3 py-2 text-xs text-white focus:border-[#C8F904]/50 focus:outline-none" />
                <button type="submit" className="w-full rounded-lg bg-[#C8F904] py-2 text-xs font-semibold text-[#081014]">
                  Save Credential
                </button>
              </form>

              <div className="flex flex-col justify-between rounded-xl border border-[#162830] bg-[#0E1A1F] p-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Learn Corporate Report Template</h3>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Upload a previous MRV or SRN PPI PDF/DOCX report. SSCA learns its section headings and tables automatically.
                  </p>
                </div>
                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#1D323B] bg-[#081014] p-6 text-center transition hover:border-[#C8F904]/60">
                  <Upload className="mb-2 h-5 w-5 text-[#C8F904]" />
                  <span className="text-xs font-medium text-slate-200">{uploading ? 'Extracting Template...' : 'Upload PDF or DOCX'}</span>
                  <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleLearnTemplateUpload} />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
