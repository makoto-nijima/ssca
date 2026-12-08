export interface ChecklistItem {
  key: string;
  label: string;
  unit: string;
  required: boolean;
  status: 'missing' | 'checking' | 'matched';
  matchedDocIds: string[];
  confidence: number;
  sourceStandardNames: string[];
}

export interface DocumentRecord {
  id: string;
  fileName: string;
  fileType: string;
  category: string;
  status: string;
  mindsporeConfidence: number;
  matchedFields: string[];
  extractedJson: string;
  anomalies: { anomalyType: string; severity: string; score: number; note: string }[];
  uploadedAt: string;
}

export interface KnowledgeSource {
  id: string;
  name: string;
  region: string;
  country: string;
  regulator: string;
  sourceUrl: string;
  effectiveYear: number;
  isBuiltin: boolean;
  isActive: boolean;
  category: string;
  fieldDefinitions: { key: string; label: string; unit: string; required: boolean }[];
  clauses: { code: string; title: string; summary: string }[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  routedVia: string;
  tokensUsed: number;
  tokensSavedEst: number;
  toolsUsed?: string[];
  verificationStatus?: string;
  artifactId?: string | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface SpatialAnnotation {
  id: string;
  page: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  comment: string;
  status: string;
  createdAt: string;
}

export interface ArtifactRecord {
  id: string;
  conversationId: string;
  title: string;
  templateId: string;
  version: number;
  pdfUrl: string;
  verificationStatus: 'pending_human_verification' | 'verified' | string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  verificationNotes?: string | null;
  createdAt: string;
  annotations: SpatialAnnotation[];
}

export interface ReportTemplate {
  id: string;
  name: string;
  learnedFromDocId?: string | null;
  headerText: string;
  sections: { slotId: string; heading: string; slotType: string }[];
}

export interface McpConfig {
  connected: boolean;
  provider: string;
  endpointUrl: string;
  hasApiKey: boolean;
  localHandledCount: number;
  totalTokensUsed: number;
  totalTokensSaved: number;
}

export interface PerformanceMetrics {
  readinessScore: number;
  checklistMatched: number;
  checklistTotal: number;
  checklistPct: number;
  localProcessingPct: number;
  totalTokensSaved: number;
  estimatedTaxIdr: number;
  criticalCount: number;
  warningCount: number;
}

export interface AutomationConclusion {
  filesProcessed: number;
  tco2eAdded: number;
  anomaliesFound: number;
  toolsExecuted: string[];
  summaryText: string;
  timestamp: string;
  triggeredBy: 'automation' | 'chat';
}

export interface AutomationEvent {
  id: string;
  source: 'chat' | 'automation';
  action: string;
  detail: string;
  timestamp: string;
}

export const SECTOR_OPTIONS = [
  { id: 'pltu_batu_bara', label: 'Tier 1: PLTU Batu Bara (Cap-and-Tax)', tier: 1 },
  { id: 'industri_semen', label: 'Tier 2: Industri Semen', tier: 2 },
  { id: 'industri_baja_logam', label: 'Tier 2: Industri Baja & Logam', tier: 2 },
  { id: 'industri_pulp_kertas', label: 'Tier 2: Industri Pulp & Kertas', tier: 2 },
  { id: 'industri_petrokimia_migas', label: 'Tier 2: Petrokimia & Kilang Migas', tier: 2 },
  { id: 'transportasi_komersial', label: 'Tier 2: Transportasi & Komersial', tier: 2 },
];

export const WORKSPACE_QUERY = `
  query WorkspaceBoot {
    sectorId
    workspacePerformance {
      readinessScore checklistMatched checklistTotal checklistPct localProcessingPct totalTokensSaved estimatedTaxIdr criticalCount warningCount
    }
    checklistItems {
      key label unit required status matchedDocIds confidence sourceStandardNames
    }
    documents {
      id fileName fileType category status mindsporeConfidence matchedFields extractedJson uploadedAt
      anomalies { anomalyType severity score note }
    }
    knowledgeSources {
      id name region country regulator sourceUrl effectiveYear isBuiltin isActive category
      fieldDefinitions { key label unit required }
      clauses { code title summary }
    }
    conversations {
      id title createdAt updatedAt
      messages { id conversationId role content routedVia tokensUsed tokensSavedEst toolsUsed verificationStatus artifactId createdAt }
    }
    artifacts {
      id conversationId title templateId version pdfUrl verificationStatus verifiedBy verifiedAt verificationNotes createdAt
      annotations { id page xPct yPct wPct hPct comment status createdAt }
    }
    reportTemplates {
      id name learnedFromDocId headerText
      sections { slotId heading slotType }
    }
    activeTemplateId
    mcpConfig {
      connected provider endpointUrl hasApiKey localHandledCount totalTokensUsed totalTokensSaved
    }
  }
`;
