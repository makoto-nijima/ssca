import { create } from 'zustand';
import { gqlRequest, verifyArtifactApi } from '../lib/api';
import {
  ArtifactRecord,
  AutomationConclusion,
  AutomationEvent,
  ChecklistItem,
  Conversation,
  DocumentRecord,
  KnowledgeSource,
  McpConfig,
  PerformanceMetrics,
  ReportTemplate,
  WORKSPACE_QUERY,
} from './types';

export * from './types';

interface SscaState {
  sidebarOpen: boolean;
  sidebarPanel: 'checklist' | 'performance' | 'documents' | 'history';
  fullPagePreview: boolean;
  theme: 'dark' | 'light';
  voiceEnabled: boolean;
  micActive: boolean;
  volume: number;
  mcpModalOpen: boolean;
  knowledgeModalOpen: boolean;
  checkingActive: boolean;

  sectorId: string;
  linkedAutomationChatId: string | null;
  automationToolIds: string[];
  automationPreviewDocId: string | null;
  automationConclusion: AutomationConclusion | null;
  automationEvents: AutomationEvent[];

  performance: PerformanceMetrics | null;
  checklist: ChecklistItem[];
  documents: DocumentRecord[];
  knowledgeSources: KnowledgeSource[];
  conversations: Conversation[];
  activeConversationId: string | null;
  highlightMessageId: string | null;
  artifacts: ArtifactRecord[];
  activeArtifactId: string | null;
  templates: ReportTemplate[];
  activeTemplateId: string;
  mcpConfig: McpConfig;

  setSidebarOpen: (v: boolean) => void;
  setSidebarPanel: (p: 'checklist' | 'performance' | 'documents' | 'history') => void;
  setFullPagePreview: (v: boolean) => void;
  toggleTheme: () => void;
  setVoiceEnabled: (v: boolean) => void;
  setMicActive: (v: boolean) => void;
  setVolume: (v: number) => void;
  setMcpModalOpen: (v: boolean) => void;
  setKnowledgeModalOpen: (v: boolean) => void;
  setCheckingActive: (v: boolean) => void;
  setSector: (sectorId: string) => Promise<void>;
  verifyArtifact: (artifactId: string, officerName: string, notes?: string) => Promise<void>;
  setLinkedAutomationChatId: (id: string | null) => void;
  toggleAutomationTool: (toolId: string) => void;
  setAutomationPreviewDocId: (docId: string | null) => void;
  setAutomationConclusion: (c: AutomationConclusion | null) => void;
  evokeAutomationFromChat: (payload: {
    action: string;
    detail: string;
    addToolIds?: string[];
    docId?: string | null;
    filesProcessed?: number;
    tco2eAdded?: number;
    anomaliesFound?: number;
  }) => void;
  setActiveConversation: (convId: string | null, highlightMsgId?: string | null) => void;
  setActiveArtifact: (artId: string | null) => void;
  refreshWorkspace: () => Promise<void>;
}

let didInitialBootArtifact = false;

export const useSscaStore = create<SscaState>((set, get) => ({
  sidebarOpen: true,
  sidebarPanel: 'history',
  fullPagePreview: false,
  theme: 'dark',
  voiceEnabled: false,
  micActive: false,
  volume: 0.8,
  mcpModalOpen: false,
  knowledgeModalOpen: false,
  checkingActive: false,

  sectorId: 'pltu_batu_bara',
  linkedAutomationChatId: null,
  automationToolIds: ['excel', 'rapidocr', 'mindspore', 'carbon_engine', 'idxcarbon'],
  automationPreviewDocId: null,
  automationConclusion: null,
  automationEvents: [],

  performance: null,
  checklist: [],
  documents: [],
  knowledgeSources: [],
  conversations: [],
  activeConversationId: null,
  highlightMessageId: null,
  artifacts: [],
  activeArtifactId: null,
  templates: [],
  activeTemplateId: 'tpl_id_carbon_tax_mrv',
  mcpConfig: {
    connected: false,
    provider: 'gemini',
    endpointUrl: '',
    hasApiKey: false,
    localHandledCount: 0,
    totalTokensUsed: 0,
    totalTokensSaved: 0,
  },

  setSidebarOpen: (v) => set({ sidebarOpen: v }),
  setSidebarPanel: (p) => set({ sidebarPanel: p }),
  setFullPagePreview: (v) => set({ fullPagePreview: v }),
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('light-mode', next === 'light');
      return { theme: next };
    }),
  setVoiceEnabled: (v) => set({ voiceEnabled: v }),
  setMicActive: (v) => set({ micActive: v }),
  setVolume: (v) => set({ volume: v }),
  setMcpModalOpen: (v) => set({ mcpModalOpen: v }),
  setKnowledgeModalOpen: (v) => set({ knowledgeModalOpen: v }),
  setCheckingActive: (v) => set({ checkingActive: v }),
  setSector: async (sectorId) => {
    set({ sectorId });
    await gqlRequest(`mutation SetSector($sectorId: String!) { setSector(sectorId: $sectorId) }`, { sectorId });
    await get().refreshWorkspace();
  },
  verifyArtifact: async (artifactId, officerName, notes) => {
    const { useGovernanceStore } = await import('./useGovernanceStore');
    const actorId = useGovernanceStore.getState().governance?.active_user_id;
    await verifyArtifactApi(artifactId, officerName, notes, actorId);
    await get().refreshWorkspace();
    await useGovernanceStore.getState().refreshGovernance();
  },
  setLinkedAutomationChatId: (id) => set({ linkedAutomationChatId: id }),
  toggleAutomationTool: (toolId) =>
    set((s) => ({
      automationToolIds: s.automationToolIds.includes(toolId)
        ? s.automationToolIds.filter((x) => x !== toolId)
        : [...s.automationToolIds, toolId],
    })),
  setAutomationPreviewDocId: (docId) => set({ automationPreviewDocId: docId }),
  setAutomationConclusion: (c) => set({ automationConclusion: c }),
  evokeAutomationFromChat: ({
    action,
    detail,
    addToolIds = [],
    docId,
    filesProcessed,
    tco2eAdded,
    anomaliesFound,
  }) =>
    set((s) => {
      const nextTools = [...s.automationToolIds];
      for (const tid of addToolIds) {
        if (!nextTools.includes(tid)) nextTools.push(tid);
      }
      const ts = new Date().toLocaleTimeString();
      const ev: AutomationEvent = { id: `ev_${Date.now()}`, source: 'chat', action, detail, timestamp: ts };
      return {
        automationToolIds: nextTools,
        automationPreviewDocId: docId ?? s.automationPreviewDocId,
        automationEvents: [ev, ...s.automationEvents].slice(0, 12),
        automationConclusion: {
          filesProcessed: filesProcessed ?? s.automationConclusion?.filesProcessed ?? 1,
          tco2eAdded: tco2eAdded ?? s.automationConclusion?.tco2eAdded ?? 0,
          anomaliesFound: anomaliesFound ?? s.automationConclusion?.anomaliesFound ?? 0,
          toolsExecuted: nextTools,
          summaryText: detail,
          timestamp: ts,
          triggeredBy: 'chat',
        },
      };
    }),
  setActiveConversation: (convId, highlightMsgId = null) =>
    set({ activeConversationId: convId, highlightMessageId: highlightMsgId }),
  setActiveArtifact: (artId) => set({ activeArtifactId: artId, fullPagePreview: false }),

  refreshWorkspace: async () => {
    const data = await gqlRequest(WORKSPACE_QUERY);
    const curConv = get().activeConversationId;
    const curLinked = get().linkedAutomationChatId;
    const curArt = get().activeArtifactId;
    const convs: Conversation[] = data.conversations || [];
    const arts: ArtifactRecord[] = data.artifacts || [];
    const nextArt =
      !didInitialBootArtifact && !curArt && arts.length > 0 ? arts[0].id : curArt;
    didInitialBootArtifact = true;
    set({
      sectorId: data.sectorId || 'pltu_batu_bara',
      performance: data.workspacePerformance,
      checklist: data.checklistItems || [],
      documents: data.documents || [],
      knowledgeSources: data.knowledgeSources || [],
      conversations: convs,
      activeConversationId: curConv ?? (convs[0]?.id || null),
      linkedAutomationChatId: curLinked ?? (convs[0]?.id || null),
      artifacts: arts,
      activeArtifactId: nextArt,
      templates: data.reportTemplates || [],
      activeTemplateId: data.activeTemplateId || 'tpl_id_carbon_tax_mrv',
      mcpConfig: data.mcpConfig,
    });
  },
}));
