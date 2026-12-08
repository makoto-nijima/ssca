import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Flame,
  Gauge,
  ShieldCheck,
  Receipt,
  Layers,
  Upload,
  Loader2,
  Link2,
} from 'lucide-react';
import { DocumentRecord } from '../../store/types';
import { uploadFilesApi } from '../../lib/api';
import { ClassifierVisual, FileRelation, FileRelationGraph } from './FileRelationGraph';

interface Props {
  documents: DocumentRecord[];
  onRefreshWorkspace: () => Promise<void>;
}

const getClassifierVisual = (category: string): ClassifierVisual => {
  const c = category.toLowerCase();
  if (c.includes('coal') || c.includes('fuel')) {
    return {
      label: 'Fuel & Combustion',
      icon: Flame,
      badgeCls: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
      pinColor: '#fbbf24',
    };
  }
  if (c.includes('cems') || c.includes('meter') || c.includes('telemetry')) {
    return {
      label: 'CEMS Telemetry',
      icon: Gauge,
      badgeCls: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
      pinColor: '#38bdf8',
    };
  }
  if (c.includes('offset') || c.includes('spe') || c.includes('idx') || c.includes('cert')) {
    return {
      label: 'Carbon Offset Cert',
      icon: ShieldCheck,
      badgeCls: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
      pinColor: '#34d399',
    };
  }
  if (c.includes('invoice') || c.includes('bill') || c.includes('erp')) {
    return {
      label: 'Financial Ledger',
      icon: Receipt,
      badgeCls: 'border-violet-400/30 bg-violet-400/10 text-violet-300',
      pinColor: '#a78bfa',
    };
  }
  return {
    label: category.replace(/_/g, ' '),
    icon: Layers,
    badgeCls: 'border-[#1D323B] bg-[#081014] text-slate-300',
    pinColor: '#C8F904',
  };
};

export const AutoFileManagerSection: React.FC<Props> = ({
  documents,
  onRefreshWorkspace,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const relations = useMemo<FileRelation[]>(() => {
    const links: FileRelation[] = [];
    for (let i = 0; i < documents.length; i++) {
      for (let j = i + 1; j < documents.length; j++) {
        const a = documents[i];
        const b = documents[j];
        const sharedFields = (a.matchedFields || []).filter((f) =>
          (b.matchedFields || []).includes(f),
        );
        const aPeriod = a.uploadedAt?.slice(0, 7);
        const bPeriod = b.uploadedAt?.slice(0, 7);
        let linkKey = '';
        if (sharedFields.length > 0) {
          linkKey = sharedFields[0].replace(/_/g, ' ');
        } else if (
          (a.category.includes('coal') && b.category.includes('cems')) ||
          (b.category.includes('coal') && a.category.includes('cems'))
        ) {
          linkKey = 'fuel -> stack emissions';
        } else if (
          (a.category.includes('cems') && b.category.includes('offset')) ||
          (b.category.includes('cems') && a.category.includes('offset'))
        ) {
          linkKey = 'excess cap -> offset credit';
        } else if (
          (a.category.includes('coal') && b.category.includes('offset')) ||
          (b.category.includes('coal') && a.category.includes('offset'))
        ) {
          linkKey = 'scope 1 -> net settlement';
        } else if (aPeriod && aPeriod === bPeriod) {
          linkKey = `period ${aPeriod}`;
        }
        if (linkKey) {
          links.push({ id: `${a.id}_${b.id}`, from: a, to: b, linkKey });
        }
      }
    }
    return links;
  }, [documents]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      await uploadFilesApi(files);
      await onRefreshWorkspace();
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#162830] bg-[#0E1A1F] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-heading text-sm font-semibold text-white">
            Classified Files &amp; Connected Data
          </h2>
          <span className="rounded-full bg-[#081014] px-2 py-0.5 font-mono text-[10px] text-slate-400 ring-1 ring-[#1D323B]">
            {documents.length} files
          </span>
          {selectedDocId && (
            <button
              type="button"
              onClick={() => setSelectedDocId(null)}
              className="text-[11px] text-[#C8F904] hover:underline"
            >
              Show all links
            </button>
          )}
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".csv,.xlsx,.xls,.pdf,.txt,.json,.png,.jpg,.jpeg"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8F904] px-3.5 py-2 text-xs font-bold text-[#081014] transition hover:brightness-110 disabled:opacity-50"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {uploading ? 'Classifying...' : 'Add File'}
          </button>
        </div>
      </div>

      <FileRelationGraph
        documents={documents}
        relations={relations}
        selectedDocId={selectedDocId}
        onSelectDoc={setSelectedDocId}
        getClassifierVisual={getClassifierVisual}
      />

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
        {documents.map((doc) => {
          const vis = getClassifierVisual(doc.category);
          const ClassifierIcon = vis.icon;
          const isSelected = selectedDocId === doc.id;
          const relCount = relations.filter(
            (r) => r.from.id === doc.id || r.to.id === doc.id,
          ).length;

          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => setSelectedDocId(isSelected ? null : doc.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                isSelected
                  ? 'border-[#C8F904] bg-[#C8F904]/[0.06]'
                  : 'border-[#162830] bg-[#081014]/75 hover:border-[#243E4A]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                <span className="truncate font-mono text-[11px] font-medium text-white" title={doc.fileName}>
                  {doc.fileName}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${vis.badgeCls}`}
                >
                  <ClassifierIcon className="h-3 w-3" />
                  {vis.label}
                </span>
                <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-slate-400">
                  <Link2 className="h-3 w-3 text-[#C8F904]" />
                  {relCount}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
