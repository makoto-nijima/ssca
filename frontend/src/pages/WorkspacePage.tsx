import React from 'react';
import { LeftSidebar } from '../components/layout/LeftSidebar';
import { ChatPane } from '../components/workspace/ChatPane';
import { SpatialPdfPreview } from '../components/workspace/SpatialPdfPreview';
import { useSscaStore } from '../store/useSscaStore';

export const WorkspacePage: React.FC = () => {
  const { artifacts, activeArtifactId, fullPagePreview } = useSscaStore();
  const activeArtifact = artifacts.find((a) => a.id === activeArtifactId) || null;

  return (
    <div className="flex flex-1 overflow-hidden">
      <LeftSidebar />

      <main className="flex flex-1 overflow-hidden">
        {activeArtifact ? (
          fullPagePreview ? (
            <div className="h-full w-full">
              <SpatialPdfPreview artifact={activeArtifact} />
            </div>
          ) : (
            <div className="grid h-full w-full grid-cols-1 lg:grid-cols-2">
              <div className="h-full overflow-hidden">
                <ChatPane />
              </div>
              <div className="h-full overflow-hidden border-l border-[#162830]">
                <SpatialPdfPreview artifact={activeArtifact} />
              </div>
            </div>
          )
        ) : (
          <ChatPane />
        )}
      </main>
    </div>
  );
};
