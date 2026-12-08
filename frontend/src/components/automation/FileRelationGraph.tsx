import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, RotateCcw } from 'lucide-react';
import { DocumentRecord } from '../../store/types';

export interface ClassifierVisual {
  label: string;
  icon: React.FC<{ className?: string }>;
  badgeCls: string;
  pinColor: string;
}

export interface FileRelation {
  id: string;
  from: DocumentRecord;
  to: DocumentRecord;
  linkKey: string;
}

interface Props {
  documents: DocumentRecord[];
  relations: FileRelation[];
  selectedDocId: string | null;
  onSelectDoc: (id: string | null) => void;
  getClassifierVisual: (category: string) => ClassifierVisual;
}

const NODE_W = 236;
const NODE_H = 74;
const BOARD_H = 330;

function computeInitialPositions(docs: DocumentRecord[], width: number) {
  const map: Record<string, { x: number; y: number }> = {};
  const n = docs.length;
  if (n === 0) return map;
  const cx = width / 2;
  const cy = BOARD_H / 2;

  if (n === 1) {
    map[docs[0].id] = { x: cx - NODE_W / 2, y: cy - NODE_H / 2 };
    return map;
  }
  if (n === 2) {
    map[docs[0].id] = { x: Math.max(24, cx - 280), y: cy - NODE_H / 2 };
    map[docs[1].id] = { x: Math.min(width - NODE_W - 24, cx + 44), y: cy - NODE_H / 2 };
    return map;
  }
  if (n === 3) {
    map[docs[0].id] = { x: Math.max(28, width * 0.06), y: 42 };
    map[docs[1].id] = { x: Math.min(width - NODE_W - 28, width * 0.94 - NODE_W), y: 42 };
    map[docs[2].id] = { x: cx - NODE_W / 2, y: BOARD_H - NODE_H - 34 };
    return map;
  }

  const rx = Math.max(180, width * 0.36);
  const ry = Math.max(85, BOARD_H * 0.33);
  docs.forEach((doc, i) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    map[doc.id] = {
      x: Math.max(16, Math.min(width - NODE_W - 16, cx + Math.cos(angle) * rx - NODE_W / 2)),
      y: Math.max(16, Math.min(BOARD_H - NODE_H - 16, cy + Math.sin(angle) * ry - NODE_H / 2)),
    };
  });
  return map;
}

export const FileRelationGraph: React.FC<Props> = ({
  documents,
  relations,
  selectedDocId,
  onSelectDoc,
  getClassifierVisual,
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const [boardW, setBoardW] = useState(960);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [hoveredDocId, setHoveredDocId] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{ id: string; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const updateWidth = () => {
      if (boardRef.current) {
        const w = Math.max(640, boardRef.current.clientWidth);
        setBoardW(w);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    setPositions((prev) => {
      const defaults = computeInitialPositions(documents, boardW);
      const next: Record<string, { x: number; y: number }> = {};
      for (const doc of documents) {
        next[doc.id] = prev[doc.id] || defaults[doc.id];
      }
      return next;
    });
  }, [documents, boardW]);

  const activeFocusId = hoveredDocId || selectedDocId;

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nx = Math.max(12, Math.min(rect.width - NODE_W - 12, e.clientX - rect.left - dragging.ox));
    const ny = Math.max(12, Math.min(BOARD_H - NODE_H - 12, e.clientY - rect.top - dragging.oy));
    setPositions((prev) => ({ ...prev, [dragging.id]: { x: nx, y: ny } }));
  };

  const resetLayout = () => {
    setPositions(computeInitialPositions(documents, boardW));
  };

  const renderedStrings = useMemo(() => {
    return relations
      .map((rel, idx) => {
        const p1 = positions[rel.from.id];
        const p2 = positions[rel.to.id];
        if (!p1 || !p2) return null;

        const x1 = p1.x + NODE_W / 2;
        const y1 = p1.y + NODE_H / 2;
        const x2 = p2.x + NODE_W / 2;
        const y2 = p2.y + NODE_H / 2;

        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy) || 1;
        const curveSign = idx % 2 === 0 ? 1 : -1;
        const bend = Math.min(48, dist * 0.14) * curveSign;
        const mx = (x1 + x2) / 2 - (dy / dist) * bend;
        const my = (y1 + y2) / 2 + (dx / dist) * bend + 10;

        const path = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
        const lx = 0.25 * x1 + 0.5 * mx + 0.25 * x2;
        const ly = 0.25 * y1 + 0.5 * my + 0.25 * y2;

        const isHighlighted =
          !activeFocusId || rel.from.id === activeFocusId || rel.to.id === activeFocusId;
        const strokeColor = getClassifierVisual(rel.from.category).pinColor;

        return { rel, path, lx, ly, isHighlighted, strokeColor };
      })
      .filter(Boolean) as { rel: FileRelation; path: string; lx: number; ly: number; isHighlighted: boolean; strokeColor: string }[];
  }, [relations, positions, activeFocusId, getClassifierVisual]);

  return (
    <div
      ref={boardRef}
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDragging(null)}
      onPointerLeave={() => setDragging(null)}
      className="relative w-full select-none overflow-hidden rounded-2xl border border-[#162830] bg-[#081014]"
      style={{
        height: BOARD_H,
        backgroundImage: 'radial-gradient(rgba(200, 249, 4, 0.12) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <button
        type="button"
        onClick={resetLayout}
        className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-lg border border-[#1D323B] bg-[#0E1A1F]/90 px-2.5 py-1 text-[10px] font-medium text-slate-300 backdrop-blur transition hover:border-[#C8F904]/60 hover:text-[#C8F904]"
      >
        <RotateCcw className="h-3 w-3" />
        Reset
      </button>

      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <filter id="stringGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {renderedStrings.map(({ rel, path, lx, ly, isHighlighted, strokeColor }) => (
          <g key={rel.id} opacity={isHighlighted ? 1 : 0.16} style={{ transition: 'opacity 180ms ease' }}>
            <path
              d={path}
              fill="none"
              stroke={isHighlighted ? '#C8F904' : strokeColor}
              strokeWidth={isHighlighted ? 3.5 : 2}
              strokeOpacity={0.22}
              filter="url(#stringGlow)"
            />
            <path
              d={path}
              fill="none"
              stroke={isHighlighted ? '#C8F904' : strokeColor}
              strokeWidth={isHighlighted ? 1.8 : 1.2}
              strokeDasharray={isHighlighted ? 'none' : '4 4'}
            />
            {isHighlighted && (
              <circle r="3" fill="#C8F904">
                <animateMotion dur="3.2s" repeatCount="indefinite" path={path} />
              </circle>
            )}
            <g transform={`translate(${lx}, ${ly})`}>
              <title>{rel.linkKey}</title>
              <circle r={13} fill="#0B1519" stroke={isHighlighted ? '#C8F904' : '#1D323B'} strokeWidth={1.25} />
              {rel.linkKey.includes('fuel') ? (
                <path d="M -3 1 L 0 -5 L 0 -1 L 3 -1 L 0 5 L 0 1 Z" fill="none" stroke={isHighlighted ? '#C8F904' : '#94a3b8'} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
              ) : rel.linkKey.includes('offset') || rel.linkKey.includes('settlement') ? (
                <path d="M -4 -3 L 0 -5 L 4 -3 V 1 C 4 3.5 0 5.5 0 5.5 C 0 5.5 -4 3.5 -4 1 Z" fill="none" stroke={isHighlighted ? '#C8F904' : '#94a3b8'} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <g fill="none" stroke={isHighlighted ? '#C8F904' : '#94a3b8'} strokeWidth={1.3} strokeLinecap="round">
                  <path d="M -2 2 L 2 -2" />
                  <path d="M -4.5 1.5 A 2.5 2.5 0 0 1 -1.5 -1.5" />
                  <path d="M 1.5 1.5 A 2.5 2.5 0 0 1 4.5 -1.5" />
                </g>
              )}
            </g>
          </g>
        ))}
      </svg>

      {documents.map((doc) => {
        const pos = positions[doc.id];
        if (!pos) return null;
        const vis = getClassifierVisual(doc.category);
        const ClassifierIcon = vis.icon;
        const isSelected = selectedDocId === doc.id;
        const isConnected =
          !activeFocusId ||
          doc.id === activeFocusId ||
          relations.some(
            (r) =>
              (r.from.id === activeFocusId && r.to.id === doc.id) ||
              (r.to.id === activeFocusId && r.from.id === doc.id),
          );

        return (
          <div
            key={doc.id}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setDragging({ id: doc.id, ox: e.clientX - rect.left, oy: e.clientY - rect.top });
            }}
            onClick={() => onSelectDoc(isSelected ? null : doc.id)}
            onMouseEnter={() => setHoveredDocId(doc.id)}
            onMouseLeave={() => setHoveredDocId(null)}
            style={{
              left: pos.x,
              top: pos.y,
              width: NODE_W,
              height: NODE_H,
              opacity: isConnected ? 1 : 0.35,
            }}
            className={`absolute z-10 flex cursor-grab flex-col justify-between rounded-xl border bg-[#0E1A1F]/95 px-3.5 py-2.5 shadow-lg backdrop-blur transition-colors active:cursor-grabbing ${
              isSelected
                ? 'border-[#C8F904] ring-1 ring-[#C8F904]/40'
                : 'border-[#1D323B] hover:border-[#C8F904]/60'
            }`}
          >
            <span
              className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#081014] shadow"
              style={{ backgroundColor: vis.pinColor }}
            />

            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 shrink-0 text-slate-300" />
              <span className="truncate font-mono text-[11px] font-medium text-white" title={doc.fileName}>
                {doc.fileName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${vis.badgeCls}`}
              >
                <ClassifierIcon className="h-3 w-3" />
                {vis.label}
              </span>
              <span className="font-mono text-[9px] text-slate-500">drag</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
