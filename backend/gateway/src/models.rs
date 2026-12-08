use async_graphql::{InputObject, SimpleObject};
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct FieldDefinition {
    pub key: String,
    pub label: String,
    pub unit: String,
    pub required: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct StandardClause {
    pub code: String,
    pub title: String,
    pub summary: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct KnowledgeSource {
    pub id: String,
    pub name: String,
    pub region: String,
    pub country: String,
    pub regulator: String,
    pub source_url: String,
    pub effective_year: i32,
    pub is_builtin: bool,
    pub is_active: bool,
    pub category: String,
    pub field_definitions: Vec<FieldDefinition>,
    pub clauses: Vec<StandardClause>,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct AnomalyFlag {
    #[serde(rename = "type")]
    pub anomaly_type: String,
    pub severity: String,
    pub score: f64,
    pub note: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct DocumentRecord {
    pub id: String,
    pub file_name: String,
    pub file_type: String,
    pub storage_path: String,
    pub category: String,
    pub status: String,
    pub mindspore_confidence: f64,
    pub matched_fields: Vec<String>,
    pub extracted_json: String,
    pub anomalies: Vec<AnomalyFlag>,
    pub uploaded_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct ChecklistItem {
    pub key: String,
    pub label: String,
    pub unit: String,
    pub required: bool,
    pub status: String,
    pub matched_doc_ids: Vec<String>,
    pub confidence: f64,
    pub source_standard_names: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct LedgerEntry {
    pub id: String,
    pub period: String,
    pub scope: String,
    pub category: String,
    pub treatment: String,
    pub quantity: f64,
    pub unit: String,
    pub tco2e: f64,
    pub avoided_tco2e: f64,
    pub cost_amount: f64,
    pub currency: String,
    pub source_doc_id: String,
    pub factor_id: String,
    pub factor_citation: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct ChatMessage {
    pub id: String,
    pub conversation_id: String,
    pub role: String,
    pub content: String,
    pub routed_via: String,
    pub tokens_used: i32,
    pub tokens_saved_est: i32,
    #[serde(default)]
    pub tools_used: Vec<String>,
    #[serde(default = "default_pending")]
    pub verification_status: String,
    pub artifact_id: Option<String>,
    pub created_at: String,
}

fn default_pending() -> String {
    "pending_human_verification".to_string()
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct Conversation {
    pub id: String,
    pub title: String,
    pub created_at: String,
    pub updated_at: String,
    pub messages: Vec<ChatMessage>,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct SpatialAnnotation {
    pub id: String,
    pub page: i32,
    pub x_pct: f64,
    pub y_pct: f64,
    pub w_pct: f64,
    pub h_pct: f64,
    pub comment: String,
    pub status: String,
    pub created_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct ArtifactRecord {
    pub id: String,
    pub conversation_id: String,
    pub title: String,
    pub template_id: String,
    pub version: i32,
    pub pdf_url: String,
    pub pdf_path: String,
    #[serde(default = "default_pending")]
    pub verification_status: String,
    pub verified_by: Option<String>,
    pub verified_at: Option<String>,
    pub verification_notes: Option<String>,
    pub created_at: String,
    pub annotations: Vec<SpatialAnnotation>,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct TemplateSection {
    pub slot_id: String,
    pub heading: String,
    pub slot_type: String,
    pub bound_field_keys: Vec<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct ReportTemplate {
    pub id: String,
    pub name: String,
    pub learned_from_doc_id: Option<String>,
    pub header_text: String,
    pub sections: Vec<TemplateSection>,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct McpConfig {
    pub connected: bool,
    pub provider: String,
    pub endpoint_url: String,
    pub has_api_key: bool,
    #[graphql(skip)]
    pub api_key: String,
    pub local_handled_count: i32,
    pub total_tokens_used: i32,
    pub total_tokens_saved: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct AutomationRun {
    pub id: String,
    pub name: String,
    pub status: String,
    pub total_files: i32,
    pub processed_files: i32,
    pub anomalies_found: i32,
    pub total_tco2e_added: f64,
    pub doc_ids: Vec<String>,
    pub created_at: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct PerformanceMetrics {
    pub readiness_score: f64,
    pub checklist_matched: i32,
    pub checklist_total: i32,
    pub checklist_pct: f64,
    pub local_processing_pct: f64,
    pub total_tokens_saved: i32,
    pub estimated_tax_idr: f64,
    pub critical_count: i32,
    pub warning_count: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct HistoryMatch {
    pub id: String,
    pub item_type: String,
    pub conversation_id: Option<String>,
    pub message_id: Option<String>,
    pub title: String,
    pub snippet: String,
    pub date: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct EmissionSummary {
    pub sector_id: String,
    pub sector_name: String,
    pub sector_tier: i32,
    pub total_tco2e: f64,
    pub scope1_tco2e: f64,
    pub scope2_tco2e: f64,
    pub ptbae_pu_cap_tco2e: f64,
    pub idxcarbon_offset_tco2e: f64,
    pub gross_excess_tco2e: f64,
    pub uncovered_excess_tco2e: f64,
    pub estimated_tax_idr: f64,
    pub idxcarbon_offset_cost_idr: f64,
    pub offset_vs_tax_savings_idr: f64,
    pub linearity_score: f64,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct MonthlyPoint {
    pub period: String,
    pub scope1: f64,
    pub scope2: f64,
    pub cap_tco2e: f64,
    pub offset_tco2e: f64,
}

#[derive(Clone, Debug, Serialize, Deserialize, SimpleObject)]
pub struct AnalyticsOverview {
    pub summary: EmissionSummary,
    pub monthly: Vec<MonthlyPoint>,
    pub ledger: Vec<LedgerEntry>,
    pub anomalies: Vec<AnomalyFlag>,
    pub total_anomalies: i32,
    pub critical_anomalies: i32,
    pub warning_anomalies: i32,
}

#[derive(Clone, Debug, Serialize, Deserialize, InputObject)]
pub struct CustomStandardInput {
    pub name: String,
    pub region: String,
    pub country: String,
    pub regulator: String,
    pub source_url: String,
    pub effective_year: i32,
    pub field_key: String,
    pub field_label: String,
    pub field_unit: String,
    pub clause_code: String,
    pub clause_summary: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, InputObject)]
pub struct McpConfigInput { pub provider: String, pub api_key: String, pub endpoint_url: Option<String> }

#[derive(Clone, Debug, Serialize, Deserialize, InputObject)]
pub struct AnnotationInput {
    pub page: i32,
    pub x_pct: f64,
    pub y_pct: f64,
    pub w_pct: f64,
    pub h_pct: f64,
    pub comment: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct AppStore {
    pub sector_id: String,
    pub knowledge_sources: Vec<KnowledgeSource>,
    pub documents: Vec<DocumentRecord>,
    pub ledger: Vec<LedgerEntry>,
    pub conversations: Vec<Conversation>,
    pub artifacts: Vec<ArtifactRecord>,
    pub templates: Vec<ReportTemplate>,
    pub active_template_id: String,
    pub mcp_config: McpConfig,
    pub automation_runs: Vec<AutomationRun>,
    pub readiness_score: f64,
    #[serde(default = "crate::governance_seed::default_governance_state")]
    pub governance: crate::governance_models::GovernanceState,
}
