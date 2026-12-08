import React, { useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Maximize2, Minimize2, PanelRightClose, Download, GitCommit } from 'lucide-react';
import { ArtifactRecord, SpatialAnnotation, useSscaStore } from '../../store/useSscaStore';
import { useGovernanceStore } from '../../store/useGovernanceStore';
import { gqlRequest, sendChatApi } from '../../lib/api';
import { ActivePopoverState, SpatialAnnotationOverlay } from './SpatialAnnotationOverlay';
import { HumanVerificationBar } from './HumanVerificationBar';
import { RevisionGraphPanel } from '../governance/RevisionGraphPanel';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export const SpatialPdfPreview: React.FC<{ artifact: ArtifactRecord }> = ({ artifact }) => {
  const {
    fullPagePreview,
    setFullPagePreview,
    setActiveArtifact,
    activeConversationId,
    refreshWorkspace,
  } = useSscaStore();

  const [numPages, setNumPages] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [showHistory, setShowHistory] = useState(false);
  const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [activePopover, setActivePopover] = useState<ActivePopoverState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const governance = useGovernanceStore((s) => s.governance);
  const revisions = governance?.revisions ?? [];

  const overlayRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const getRelativePct = (e: React.MouseEvent) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
      e.preventDefault();
      const pt = getRelativePct(e);
      dragStartRef.current = pt;
      setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
      setActivePopover(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragStartRef.current) return;
    const cur = getRelativePct(e);
    const start = dragStartRef.current;
    setDraftBox({
      x: Math.min(start.x, cur.x),
      y: Math.min(start.y, cur.y),
      w: Math.abs(cur.x - start.x),
      h: Math.abs(cur.y - start.y),
    });
  };

  const handleMouseUp = () => {
    if (!dragStartRef.current || !draftBox) return;
    dragStartRef.current = null;
    if (draftBox.w > 2 && draftBox.h > 1.5) {
      setActivePopover({
        xPct: draftBox.x,
        yPct: draftBox.y,
        wPct: draftBox.w,
        hPct: draftBox.h,
        comment: '',
      });
    }
    setDraftBox(null);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePopover || !activePopover.comment.trim()) return;
    setSubmitting(true);
    try {
      if (activePopover.id) {
        await gqlRequest(
          `mutation UpdateAnn($artifactId: String!, $annotationId: String!, $comment: String!) {
            updateSpatialAnnotation(artifactId: $artifactId, annotationId: $annotationId, comment: $comment) { id }
          }`,
          { artifactId: artifact.id, annotationId: activePopover.id, comment: activePopover.comment }
        );
      } else {
        await gqlRequest(
          `mutation AddAnn($artifactId: String!, $input: AnnotationInput!) {
            addSpatialAnnotation(artifactId: $artifactId, input: $input) { id }
          }`,
          {
            artifactId: artifact.id,
            input: {
              page: pageNumber,
              xPct: activePopover.xPct,
              yPct: activePopover.yPct,
              wPct: activePopover.wPct,
              hPct: activePopover.hPct,
              comment: activePopover.comment,
            },
          }
        );
      }

      const regionDesc = `Page ${pageNumber} [x:${activePopover.xPct.toFixed(1)}%, y:${activePopover.yPct.toFixed(1)}%, w:${activePopover.wPct.toFixed(1)}%, h:${activePopover.hPct.toFixed(1)}%]`;
      await sendChatApi({
        conversation_id: activeConversationId,
        prompt: activePopover.comment,
        region_context: regionDesc,
        artifact_id: artifact.id,
      });

      setActivePopover(null);
      await refreshWorkspace();
    } finally {
      setSubmitting(false);
    }
  };

  const openExistingAnnotation = (ann: SpatialAnnotation, e: React.MouseEvent) => {
    e.stopPropagation();
    setActivePopover({
      id: ann.id,
      xPct: ann.xPct,
      yPct: ann.yPct,
      wPct: ann.wPct,
      hPct: ann.hPct,
      comment: ann.comment,
    });
  };

  const pageAnnotations = (artifact.annotations || []).filter((a) => a.page === pageNumber);

  return (
    <div className="flex h-full flex-col bg-[#0B1519]">
      <div className="flex items-center justify-between border-b border-[#1D323B] bg-[#0E1A1F] px-3 py-2">
        <div className="min-w-0">
          <div className="truncate font-heading text-xs font-bold text-white">{artifact.title}</div>
          <div className="text-[10px] text-slate-400">
            Right-click &amp; drag (or Shift + drag) on PDF to highlight and add region comments
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowHistory((v) => !v)}
            title="Toggle Git Revision History"
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-mono transition ${
              showHistory
                ? 'border-[#C8F904] bg-[#C8F904]/15 text-[#C8F904]'
                : 'border-[#27424D] text-slate-300 hover:border-[#C8F904] hover:text-[#C8F904]'
            }`}
          >
            <GitCommit className="h-3.5 w-3.5" />
            v{artifact.version}
          </button>

          <a
            href={artifact.pdfUrl}
            download={`${artifact.id}.pdf`}
            title="Download PDF"
            className="rounded-lg border border-[#27424D] p-1.5 text-slate-300 hover:border-[#C8F904] hover:text-[#C8F904]"
          >
            <Download className="h-3.5 w-3.5" />
          </a>

          <button
            onClick={() => setFullPagePreview(!fullPagePreview)}
            title="Full-Page Preview"
            className="rounded-lg border border-[#27424D] p-1.5 text-slate-300 hover:border-[#C8F904] hover:text-[#C8F904]"
          >
            {fullPagePreview ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            onClick={() => setActiveArtifact(null)}
            title="Close Preview Panel"
            className="rounded-lg border border-[#27424D] p-1.5 text-slate-300 hover:border-[#C8F904] hover:text-[#C8F904]"
          >
            <PanelRightClose className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <HumanVerificationBar artifact={artifact} />

      {showHistory ? (
        <div className="flex-1 overflow-auto p-4">
          <RevisionGraphPanel revisions={revisions} targetId={artifact.id} compact />
        </div>
      ) : (
      <div className="flex flex-1 flex-col items-center overflow-auto p-4">
        <div
          ref={overlayRef}
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className="relative inline-block select-none bg-white shadow-2xl"
        >
          <Document
            file={artifact.pdfUrl}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            loading={
              <div className="flex h-[680px] w-[500px] items-center justify-center bg-[#0E1A1F] text-xs text-slate-400">
                Rendering Draft MRV PDF...
              </div>
            }
          >
            <Page
              pageNumber={pageNumber}
              width={fullPagePreview ? 740 : 500}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
          </Document>

          <SpatialAnnotationOverlay
            annotations={pageAnnotations}
            draftBox={draftBox}
            activePopover={activePopover}
            submitting={submitting}
            onOpenAnnotation={openExistingAnnotation}
            onChangeComment={(c) => activePopover && setActivePopover({ ...activePopover, comment: c })}
            onClosePopover={() => setActivePopover(null)}
            onSubmitComment={handleSubmitComment}
          />
        </div>

        {numPages > 1 && (
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-300">
            <button
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => p - 1)}
              className="rounded border border-[#27424D] px-2.5 py-1 disabled:opacity-40"
            >
              Prev
            </button>
            <span>Page {pageNumber} / {numPages}</span>
            <button
              disabled={pageNumber >= numPages}
              onClick={() => setPageNumber((p) => p + 1)}
              className="rounded border border-[#27424D] px-2.5 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
      )}
    </div>
  );
};
