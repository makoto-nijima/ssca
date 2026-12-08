import { useState } from 'react';
import { X, GitPullRequest, Sparkles } from 'lucide-react';
import { useGovernanceStore } from '../../store/useGovernanceStore';
import { useSscaStore } from '../../store/useSscaStore';
import type { FieldDiff } from '../../store/governanceTypes';

const PRESETS: Array<{
  label: string;
  change_type: 'update' | 'fix';
  title: string;
  description: string;
  diffs: FieldDiff[];
}> = [
  {
    label: 'Fix Unit A Calorific Lab Factor',
    change_type: 'fix',
    title: 'Update Unit A coal net calorific value from Q4 lab certificate',
    description: 'Replaces estimated 19.4 GJ/t with certified lab NCV 19.8 GJ/t to eliminate heat-rate warning.',
    diffs: [
      {
        field_key: 'coal_ncv_gj_t',
        field_label: 'Unit A Coal NCV',
        before_value: '19.40',
        after_value: '19.80',
        unit: 'GJ/t',
        source_ref: 'Q4 Certified Lab Calorific Certificate',
      },
    ],
  },
  {
    label: 'Update Grid Emission Factor',
    change_type: 'update',
    title: 'Align Scope 2 electricity factor with updated regional grid bulletin',
    description: 'Updates regional Scope 2 grid factor from 0.870 to 0.842 tCO2e/MWh for FY 2031 reconciliation.',
    diffs: [
      {
        field_key: 'grid_ef',
        field_label: 'Scope 2 Grid Factor',
        before_value: '0.870',
        after_value: '0.842',
        unit: 'tCO2e/MWh',
        source_ref: 'Regional Grid Emission Bulletin FY 2031',
      },
    ],
  },
];

export function OpenChangeRequestModal() {
  const { openCrModal, setOpenCrModal, createChangeRequest, loading } = useGovernanceStore();
  const artifacts = useSscaStore((s) => s.artifacts);
  const defaultArt = artifacts[0];

  const [targetId, setTargetId] = useState(defaultArt?.id ?? 'art_nusantara_2031');
  const [changeType, setChangeType] = useState<'update' | 'fix'>('fix');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fieldLabel, setFieldLabel] = useState('Unit A Coal NCV');
  const [beforeVal, setBeforeVal] = useState('19.40');
  const [afterVal, setAfterVal] = useState('19.80');
  const [unit, setUnit] = useState('GJ/t');
  const [sourceRef, setSourceRef] = useState('Q4 Lab Certificate');
  const [err, setErr] = useState<string | null>(null);

  if (!openCrModal) return null;

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setChangeType(p.change_type);
    setTitle(p.title);
    setDescription(p.description);
    const d = p.diffs[0];
    setFieldLabel(d.field_label);
    setBeforeVal(d.before_value);
    setAfterVal(d.after_value);
    setUnit(d.unit);
    setSourceRef(d.source_ref);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const chosen = artifacts.find((a) => a.id === targetId) ?? defaultArt;
    try {
      await createChangeRequest({
        target_id: chosen?.id ?? targetId,
        target_title: chosen?.title ?? 'PT_Nusantara_Carbon_Audit_2031.pdf',
        title,
        description,
        change_type: changeType,
        diffs: [
          {
            field_key: fieldLabel.toLowerCase().replace(/\s+/g, '_'),
            field_label: fieldLabel,
            before_value: beforeVal,
            after_value: afterVal,
            unit,
            source_ref: sourceRef,
          },
        ],
      });
      setTitle('');
      setDescription('');
    } catch (ex) {
      setErr(String(ex));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#08161a] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <GitPullRequest className="h-4 w-4 text-[#C8F904]" />
            <h2 className="text-sm font-semibold text-white">Open Document Change Request (PR)</h2>
          </div>
          <button onClick={() => setOpenCrModal(false)} className="text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#C8F904]" /> Quick Presets:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:border-[#C8F904]/40"
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-[11px] text-slate-400">Target Document</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1f24] px-2.5 py-1.5 text-white"
              >
                {artifacts.map((a) => (
                  <option key={a.id} value={a.id}>{a.title} (v{a.version})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Change Type</label>
              <select
                value={changeType}
                onChange={(e) => setChangeType(e.target.value as 'update' | 'fix')}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1f24] px-2.5 py-1.5 text-white"
              >
                <option value="fix">fix (correction)</option>
                <option value="update">update (new data)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400">Commit / Change Request Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Fix Unit A calorific factor from Q4 lab report"
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1f24] px-3 py-1.5 text-white"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400">Audit Rationale</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why this update is required for Admin review..."
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d1f24] px-3 py-1.5 text-white"
            />
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Proposed Field Diff
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} placeholder="Field Label" className="rounded-lg border border-white/10 bg-[#0d1f24] px-2.5 py-1.5 text-white" />
              <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit" className="rounded-lg border border-white/10 bg-[#0d1f24] px-2.5 py-1.5 text-white" />
              <input value={beforeVal} onChange={(e) => setBeforeVal(e.target.value)} placeholder="Before Value" className="rounded-lg border border-rose-500/30 bg-rose-500/5 px-2.5 py-1.5 text-rose-200 font-mono" />
              <input value={afterVal} onChange={(e) => setAfterVal(e.target.value)} placeholder="After Value" className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-2.5 py-1.5 text-emerald-200 font-mono" />
            </div>
            <input value={sourceRef} onChange={(e) => setSourceRef(e.target.value)} placeholder="Evidence / Source Citation" className="w-full rounded-lg border border-white/10 bg-[#0d1f24] px-2.5 py-1.5 text-white" />
          </div>

          {err && <div className="text-xs text-rose-400">{err}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenCrModal(false)} className="rounded-lg border border-white/10 px-3 py-1.5 text-slate-300 hover:bg-white/5">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#C8F904] px-4 py-1.5 font-bold text-[#071317] hover:bg-[#d8ff38] disabled:opacity-50"
            >
              Submit for Admin Approval
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
