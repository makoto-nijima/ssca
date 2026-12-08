use async_graphql::{Context, EmptySubscription, Object, Schema};
use chrono::Utc;
use uuid::Uuid;

use crate::models::{
    AnalyticsOverview, AnnotationInput, ArtifactRecord, AutomationRun, ChecklistItem, Conversation,
    CustomStandardInput, DocumentRecord, FieldDefinition, HistoryMatch, KnowledgeSource, McpConfig,
    McpConfigInput, PerformanceMetrics, ReportTemplate, SpatialAnnotation, StandardClause,
};
use crate::store::{
    compute_analytics, compute_checklist, compute_performance, search_history_items, SharedState,
};

pub type SscaSchema = Schema<QueryRoot, MutationRoot, EmptySubscription>;

pub struct QueryRoot;

#[Object]
impl QueryRoot {
    async fn sector_id(&self, ctx: &Context<'_>) -> String {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.sector_id.clone()
    }

    async fn workspace_performance(&self, ctx: &Context<'_>) -> PerformanceMetrics {
        let state = ctx.data_unchecked::<SharedState>();
        let store = state.store.read().await;
        compute_performance(&store)
    }

    async fn checklist_items(&self, ctx: &Context<'_>) -> Vec<ChecklistItem> {
        let state = ctx.data_unchecked::<SharedState>();
        let store = state.store.read().await;
        compute_checklist(&store)
    }

    async fn documents(&self, ctx: &Context<'_>) -> Vec<DocumentRecord> {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.documents.clone()
    }

    async fn knowledge_sources(
        &self,
        ctx: &Context<'_>,
        region: Option<String>,
        active_only: Option<bool>,
    ) -> Vec<KnowledgeSource> {
        let state = ctx.data_unchecked::<SharedState>();
        let store = state.store.read().await;
        store
            .knowledge_sources
            .iter()
            .filter(|s| {
                let r_ok = match &region {
                    Some(r) if !r.is_empty() && r != "ALL" => s.region.eq_ignore_ascii_case(r),
                    _ => true,
                };
                let a_ok = if active_only.unwrap_or(false) { s.is_active } else { true };
                r_ok && a_ok
            })
            .cloned()
            .collect()
    }

    async fn analytics_overview(&self, ctx: &Context<'_>) -> AnalyticsOverview {
        let state = ctx.data_unchecked::<SharedState>();
        let store = state.store.read().await;
        compute_analytics(&store)
    }

    async fn search_history(
        &self,
        ctx: &Context<'_>,
        keyword: String,
        limit: Option<i32>,
    ) -> Vec<HistoryMatch> {
        let state = ctx.data_unchecked::<SharedState>();
        let store = state.store.read().await;
        search_history_items(&store, &keyword, limit.unwrap_or(20).max(1) as usize)
    }

    async fn conversations(&self, ctx: &Context<'_>) -> Vec<Conversation> {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.conversations.clone()
    }

    async fn artifacts(&self, ctx: &Context<'_>) -> Vec<ArtifactRecord> {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.artifacts.clone()
    }

    async fn report_templates(&self, ctx: &Context<'_>) -> Vec<ReportTemplate> {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.templates.clone()
    }

    async fn active_template_id(&self, ctx: &Context<'_>) -> String {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.active_template_id.clone()
    }

    async fn mcp_config(&self, ctx: &Context<'_>) -> McpConfig {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.mcp_config.clone()
    }

    async fn automation_runs(&self, ctx: &Context<'_>) -> Vec<AutomationRun> {
        let state = ctx.data_unchecked::<SharedState>();
        state.store.read().await.automation_runs.clone()
    }
}

pub struct MutationRoot;

#[Object]
impl MutationRoot {
    async fn set_sector(&self, ctx: &Context<'_>, sector_id: String) -> String {
        let state = ctx.data_unchecked::<SharedState>();
        {
            let mut store = state.store.write().await;
            store.sector_id = sector_id.clone();
        }
        state.persist().await;
        sector_id
    }

    async fn toggle_knowledge_source(
        &self,
        ctx: &Context<'_>,
        id: String,
        active: bool,
    ) -> Option<KnowledgeSource> {
        let state = ctx.data_unchecked::<SharedState>();
        let updated = {
            let mut store = state.store.write().await;
            let mut out = None;
            for src in &mut store.knowledge_sources {
                if src.id == id {
                    src.is_active = active;
                    out = Some(src.clone());
                    break;
                }
            }
            out
        };
        state.persist().await;
        state.emit_event("checklist:updated", serde_json::json!({ "source_id": id, "active": active }));
        updated
    }

    async fn add_custom_knowledge_source(
        &self,
        ctx: &Context<'_>,
        input: CustomStandardInput,
    ) -> KnowledgeSource {
        let state = ctx.data_unchecked::<SharedState>();
        let new_src = KnowledgeSource {
            id: format!("kb_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()),
            name: input.name,
            region: input.region,
            country: input.country,
            regulator: input.regulator,
            source_url: input.source_url,
            effective_year: input.effective_year,
            is_builtin: false,
            is_active: true,
            category: "Knowledge Bank Credential".to_string(),
            field_definitions: vec![FieldDefinition {
                key: input.field_key,
                label: input.field_label,
                unit: input.field_unit,
                required: true,
            }],
            clauses: vec![StandardClause {
                code: input.clause_code,
                title: "Registered Credential Rule".to_string(),
                summary: input.clause_summary,
            }],
        };
        {
            let mut store = state.store.write().await;
            store.knowledge_sources.push(new_src.clone());
        }
        state.persist().await;
        state.emit_event("checklist:updated", serde_json::json!({ "custom_added": new_src.id }));
        new_src
    }

    async fn update_mcp_config(&self, ctx: &Context<'_>, input: McpConfigInput) -> McpConfig {
        let state = ctx.data_unchecked::<SharedState>();
        let cfg = {
            let mut store = state.store.write().await;
            store.mcp_config.connected = true;
            store.mcp_config.provider = input.provider;
            store.mcp_config.endpoint_url = input.endpoint_url.unwrap_or_default();
            store.mcp_config.has_api_key = !input.api_key.trim().is_empty();
            store.mcp_config.api_key = input.api_key;
            store.mcp_config.clone()
        };
        state.persist().await;
        cfg
    }

    async fn set_active_template(&self, ctx: &Context<'_>, template_id: String) -> String {
        let state = ctx.data_unchecked::<SharedState>();
        {
            let mut store = state.store.write().await;
            store.active_template_id = template_id.clone();
        }
        state.persist().await;
        template_id
    }

    async fn add_spatial_annotation(
        &self,
        ctx: &Context<'_>,
        artifact_id: String,
        input: AnnotationInput,
    ) -> Option<SpatialAnnotation> {
        let state = ctx.data_unchecked::<SharedState>();
        let ann = SpatialAnnotation {
            id: format!("ann_{}", Uuid::new_v4().to_string().chars().take(8).collect::<String>()),
            page: input.page,
            x_pct: input.x_pct,
            y_pct: input.y_pct,
            w_pct: input.w_pct,
            h_pct: input.h_pct,
            comment: input.comment,
            status: "open".to_string(),
            created_at: Utc::now().to_rfc3339(),
        };
        let mut found = false;
        {
            let mut store = state.store.write().await;
            for art in &mut store.artifacts {
                if art.id == artifact_id {
                    art.annotations.push(ann.clone());
                    found = true;
                    break;
                }
            }
        }
        if found {
            state.persist().await;
            Some(ann)
        } else {
            None
        }
    }

    async fn update_spatial_annotation(
        &self,
        ctx: &Context<'_>,
        artifact_id: String,
        annotation_id: String,
        comment: String,
    ) -> Option<SpatialAnnotation> {
        let state = ctx.data_unchecked::<SharedState>();
        let mut updated = None;
        {
            let mut store = state.store.write().await;
            for art in &mut store.artifacts {
                if art.id == artifact_id {
                    for ann in &mut art.annotations {
                        if ann.id == annotation_id {
                            ann.comment = comment.clone();
                            updated = Some(ann.clone());
                            break;
                        }
                    }
                }
            }
        }
        if updated.is_some() {
            state.persist().await;
        }
        updated
    }

    async fn delete_document(&self, ctx: &Context<'_>, id: String) -> bool {
        let state = ctx.data_unchecked::<SharedState>();
        let removed = {
            let mut store = state.store.write().await;
            let before = store.documents.len();
            store.documents.retain(|d| d.id != id);
            store.ledger.retain(|l| l.source_doc_id != id);
            store.documents.len() < before
        };
        if removed {
            state.persist().await;
            state.emit_event("checklist:updated", serde_json::json!({ "deleted_doc_id": id }));
        }
        removed
    }
}
