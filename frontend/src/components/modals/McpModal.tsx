import React, { useState } from 'react';
import { X, Cpu, Eye, EyeOff } from 'lucide-react';
import { useSscaStore } from '../../store/useSscaStore';
import { gqlRequest } from '../../lib/api';

const PROVIDERS = [
  { id: 'gemini', name: 'Google Gemini', desc: 'Gemini Flash / Pro tiered routing' },
  { id: 'openai', name: 'OpenAI / ChatGPT', desc: 'GPT-4o / OpenAI-compatible API' },
  { id: 'claude', name: 'Anthropic Claude', desc: 'Claude Haiku / Sonnet via MCP' },
  { id: 'custom_mcp', name: 'Custom MCP Server', desc: 'Self-hosted or enterprise endpoint' },
];

export const McpModal: React.FC = () => {
  const { mcpModalOpen, setMcpModalOpen, mcpConfig, refreshWorkspace } = useSscaStore();
  const [provider, setProvider] = useState(mcpConfig.provider || 'gemini');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [endpointUrl, setEndpointUrl] = useState(mcpConfig.endpointUrl || '');
  const [saving, setSaving] = useState(false);

  if (!mcpModalOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await gqlRequest(
        `mutation SaveMcp($input: McpConfigInput!) {
          updateMcpConfig(input: $input) { connected provider hasApiKey }
        }`,
        { input: { provider, apiKey, endpointUrl: endpointUrl || null } }
      );
      await refreshWorkspace();
      setMcpModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081014]/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#162830] bg-[#0B1519] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#162830] px-5 py-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#C8F904]" />
            <h2 className="font-heading text-sm font-semibold text-white">MCP &amp; AI Provider</h2>
          </div>
          <button onClick={() => setMcpModalOpen(false)} className="rounded-lg p-1 text-slate-500 hover:bg-[#162830] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="space-y-4 p-5">
            <p className="text-xs leading-relaxed text-slate-400">
              MindSpore executes MRV classification, linearity checks, and UU HPP Cap-and-Tax math locally. Connect an external provider for draft narrative synthesis.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {PROVIDERS.map((p) => {
                const selected = provider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProvider(p.id)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[#C8F904] bg-[#C8F904]/[0.05]'
                        : 'border-[#162830] bg-[#0E1A1F] hover:border-[#1D323B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{p.name}</span>
                      <span
                        className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                          selected ? 'border-[#C8F904]' : 'border-slate-600'
                        }`}
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-[#C8F904]" />}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{p.desc}</p>
                  </button>
                );
              })}
            </div>

            {provider === 'custom_mcp' && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">Custom MCP Endpoint URL</label>
                <input
                  type="url"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  placeholder="https://your-mcp-endpoint/v1/chat/completions"
                  className="w-full rounded-xl border border-[#162830] bg-[#081014] px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-[#C8F904] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                API Key (optional for local MindSpore mode)
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Paste API key or leave blank for local engine"
                  className="w-full rounded-xl border border-[#162830] bg-[#081014] py-2 pl-3 pr-9 font-mono text-xs text-white placeholder-slate-600 focus:border-[#C8F904] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#162830] bg-[#081014] px-5 py-3">
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8F904]" />
              <span>{mcpConfig.localHandledCount} local ops</span>
              <span className="text-slate-600">|</span>
              <span className="text-[#C8F904]">{mcpConfig.totalTokensSaved.toLocaleString()} saved</span>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#C8F904] px-4 py-1.5 text-xs font-semibold text-[#081014] hover:brightness-110 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Connection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
