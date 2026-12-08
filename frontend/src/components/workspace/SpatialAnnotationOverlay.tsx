import React from 'react';
import { X, Send } from 'lucide-react';
import { SpatialAnnotation } from '../../store/types';

export interface ActivePopoverState {
  id?: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  comment: string;
}

interface Props {
  annotations: SpatialAnnotation[];
  draftBox: { x: number; y: number; w: number; h: number } | null;
  activePopover: ActivePopoverState | null;
  submitting: boolean;
  onOpenAnnotation: (ann: SpatialAnnotation, e: React.MouseEvent) => void;
  onChangeComment: (v: string) => void;
  onClosePopover: () => void;
  onSubmitComment: (e: React.FormEvent) => void;
}

export const SpatialAnnotationOverlay: React.FC<Props> = ({
  annotations,
  draftBox,
  activePopover,
  submitting,
  onOpenAnnotation,
  onChangeComment,
  onClosePopover,
  onSubmitComment,
}) => (
  <>
    {annotations.map((ann) => (
      <div
        key={ann.id}
        onClick={(e) => onOpenAnnotation(ann, e)}
        title="Click to open comment"
        style={{
          left: `${ann.xPct}%`,
          top: `${ann.yPct}%`,
          width: `${ann.wPct}%`,
          height: `${ann.hPct}%`,
          backgroundColor: 'rgba(59, 130, 246, 0.24)',
          border: '1px solid #000000',
        }}
        className="absolute cursor-pointer transition hover:bg-blue-500/35"
      />
    ))}

    {draftBox && (
      <div
        style={{
          left: `${draftBox.x}%`,
          top: `${draftBox.y}%`,
          width: `${draftBox.w}%`,
          height: `${draftBox.h}%`,
          backgroundColor: 'rgba(59, 130, 246, 0.24)',
          border: '1px solid #000000',
        }}
        className="pointer-events-none absolute"
      />
    )}

    {activePopover && (
      <>
        <div
          style={{
            left: `${activePopover.xPct}%`,
            top: `${activePopover.yPct}%`,
            width: `${activePopover.wPct}%`,
            height: `${activePopover.hPct}%`,
            backgroundColor: 'rgba(59, 130, 246, 0.28)',
            border: '1px solid #000000',
          }}
          className="pointer-events-none absolute"
        />
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: `${Math.min(62, activePopover.xPct + activePopover.wPct + 1)}%`,
            top: `${Math.min(72, activePopover.yPct)}%`,
          }}
          className="panel-fade-in absolute z-30 w-60 rounded-xl border border-[#27424D] bg-[#0E1A1F] p-3 text-slate-100 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-heading text-xs font-bold text-[#C8F904]">Comments</span>
            <button type="button" onClick={onClosePopover} className="text-slate-400 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <form onSubmit={onSubmitComment} className="space-y-2">
            <textarea
              autoFocus
              rows={3}
              value={activePopover.comment}
              onChange={(e) => onChangeComment(e.target.value)}
              placeholder="Specify revision for this region..."
              className="w-full rounded-lg border border-[#27424D] bg-[#081014] p-2 text-xs text-white placeholder-slate-500 focus:border-[#C8F904] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#C8F904] py-1.5 text-xs font-bold text-[#0E1A1F] hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              {submitting ? 'Revising...' : 'Submit Comment'}
            </button>
          </form>
        </div>
      </>
    )}
  </>
);
