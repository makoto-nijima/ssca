use std::collections::HashMap;

use crate::models::{
    AnalyticsOverview, AnomalyFlag, AppStore, ChecklistItem, EmissionSummary, HistoryMatch,
    MonthlyPoint, PerformanceMetrics,
};

pub fn sector_meta(sector_id: &str) -> (&'static str, i32, f64) {
    match sector_id {
        "industri_semen" => ("Industri Semen (Tier 2 Expansion)", 2, 0.78),
        "industri_baja_logam" => ("Industri Baja dan Logam (Tier 2 Expansion)", 2, 1.65),
        "industri_pulp_kertas" => ("Industri Pulp dan Kertas (Tier 2 Expansion)", 2, 0.68),
        "industri_petrokimia_migas" => ("Industri Petrokimia & Kilang Migas (Tier 2 Expansion)", 2, 1.25),
        "transportasi_komersial" => ("Transportasi & Komersial Skala Besar (Tier 2 Expansion)", 2, 0.85),
        _ => ("PLTU Batu Bara (Tier 1 Priority - Cap-and-Tax)", 1, 0.911),
    }
}

pub fn compute_checklist(store: &AppStore) -> Vec<ChecklistItem> {
    let mut map: HashMap<String, ChecklistItem> = HashMap::new();
    for src in &store.knowledge_sources {
        if !src.is_active {
            continue;
        }
        for f in &src.field_definitions {
            let entry = map.entry(f.key.clone()).or_insert(ChecklistItem {
                key: f.key.clone(),
                label: f.label.clone(),
                unit: f.unit.clone(),
                required: f.required,
                status: "missing".to_string(),
                matched_doc_ids: vec![],
                confidence: 0.0,
                source_standard_names: vec![],
            });
            if !entry.source_standard_names.contains(&src.name) {
                entry.source_standard_names.push(src.name.clone());
            }
        }
    }

    for doc in &store.documents {
        for field_key in &doc.matched_fields {
            if let Some(item) = map.get_mut(field_key) {
                item.status = "matched".to_string();
                if !item.matched_doc_ids.contains(&doc.id) {
                    item.matched_doc_ids.push(doc.id.clone());
                }
                if doc.mindspore_confidence > item.confidence {
                    item.confidence = doc.mindspore_confidence;
                }
            }
        }
    }

    let mut list: Vec<ChecklistItem> = map.into_values().collect();
    list.sort_by(|a, b| b.required.cmp(&a.required).then(a.label.cmp(&b.label)));
    list
}

pub fn compute_summary(store: &AppStore) -> EmissionSummary {
    let (sector_name, sector_tier, _cap_intensity) = sector_meta(&store.sector_id);
    let mut s1 = 0.0;
    let mut s2 = 0.0;
    let mut periods = std::collections::HashSet::new();

    for e in &store.ledger {
        periods.insert(e.period.clone());
        match e.scope.as_str() {
            "scope1" => s1 += e.tco2e,
            "scope2" => s2 += e.tco2e,
            _ => s1 += e.tco2e,
        }
    }

    let mut monthly_cap = 0.0;
    let mut idx_offset = 0.0;
    for d in &store.documents {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(&d.extracted_json) {
            if let Some(c) = v.get("ptbae_pu_cap_tco2e").and_then(|x| x.as_f64()) {
                if c > monthly_cap {
                    monthly_cap = c;
                }
            }
            if let Some(o) = v.get("idxcarbon_offset_tco2e").and_then(|x| x.as_f64()) {
                idx_offset += o;
            }
        }
    }

    let period_count = periods.len().max(1) as f64;
    let total_cap = if monthly_cap > 0.0 {
        (monthly_cap * period_count * 100.0).round() / 100.0
    } else {
        ((s1 + s2) * 0.94 * 100.0).round() / 100.0
    };

    let total = ((s1 + s2) * 100.0).round() / 100.0;
    let gross_excess = ((total - total_cap).max(0.0) * 100.0).round() / 100.0;
    let uncovered = ((gross_excess - idx_offset).max(0.0) * 100.0).round() / 100.0;
    let tax_idr = (uncovered * 30_000.0).round();
    let offset_cost_idr = (uncovered * 24_500.0).round();
    let savings_idr = (tax_idr - offset_cost_idr).max(0.0);

    let crit_count = store
        .documents
        .iter()
        .flat_map(|d| d.anomalies.iter())
        .filter(|a| a.severity == "critical")
        .count();
    let warn_count = store
        .documents
        .iter()
        .flat_map(|d| d.anomalies.iter())
        .filter(|a| a.severity == "warning")
        .count();
    let linearity = (1.0 - (crit_count as f64 * 0.14) - (warn_count as f64 * 0.05)).clamp(0.42, 0.99);

    EmissionSummary {
        sector_id: store.sector_id.clone(),
        sector_name: sector_name.to_string(),
        sector_tier,
        total_tco2e: total,
        scope1_tco2e: (s1 * 100.0).round() / 100.0,
        scope2_tco2e: (s2 * 100.0).round() / 100.0,
        ptbae_pu_cap_tco2e: total_cap,
        idxcarbon_offset_tco2e: (idx_offset * 100.0).round() / 100.0,
        gross_excess_tco2e: gross_excess,
        uncovered_excess_tco2e: uncovered,
        estimated_tax_idr: tax_idr,
        idxcarbon_offset_cost_idr: offset_cost_idr,
        offset_vs_tax_savings_idr: savings_idr,
        linearity_score: (linearity * 1000.0).round() / 1000.0,
    }
}

pub fn compute_analytics(store: &AppStore) -> AnalyticsOverview {
    let summary = compute_summary(store);
    let mut by_month: HashMap<String, MonthlyPoint> = HashMap::new();
    let period_count = {
        let s: std::collections::HashSet<&String> = store.ledger.iter().map(|e| &e.period).collect();
        s.len().max(1) as f64
    };
    let monthly_cap = (summary.ptbae_pu_cap_tco2e / period_count * 100.0).round() / 100.0;
    let monthly_offset = (summary.idxcarbon_offset_tco2e / period_count * 100.0).round() / 100.0;

    for e in &store.ledger {
        let pt = by_month.entry(e.period.clone()).or_insert(MonthlyPoint {
            period: e.period.clone(),
            scope1: 0.0,
            scope2: 0.0,
            cap_tco2e: monthly_cap,
            offset_tco2e: monthly_offset,
        });
        match e.scope.as_str() {
            "scope1" => pt.scope1 = ((pt.scope1 + e.tco2e) * 100.0).round() / 100.0,
            "scope2" => pt.scope2 = ((pt.scope2 + e.tco2e) * 100.0).round() / 100.0,
            _ => pt.scope1 = ((pt.scope1 + e.tco2e) * 100.0).round() / 100.0,
        }
    }

    let mut monthly: Vec<MonthlyPoint> = by_month.into_values().collect();
    monthly.sort_by(|a, b| a.period.cmp(&b.period));

    let anomalies: Vec<AnomalyFlag> = store
        .documents
        .iter()
        .flat_map(|d| d.anomalies.clone())
        .collect();
    let critical_anomalies = anomalies.iter().filter(|a| a.severity == "critical").count() as i32;
    let warning_anomalies = anomalies.iter().filter(|a| a.severity == "warning").count() as i32;

    AnalyticsOverview {
        summary,
        monthly,
        ledger: store.ledger.clone(),
        total_anomalies: anomalies.len() as i32,
        critical_anomalies,
        warning_anomalies,
        anomalies,
    }
}

pub fn compute_performance(store: &AppStore) -> PerformanceMetrics {
    let checklist = compute_checklist(store);
    let summary = compute_summary(store);
    let total = checklist.len() as i32;
    let matched = checklist.iter().filter(|c| c.status == "matched").count() as i32;
    let pct = if total > 0 {
        ((matched as f64 / total as f64) * 1000.0).round() / 10.0
    } else {
        0.0
    };
    let crit = store
        .documents
        .iter()
        .flat_map(|d| d.anomalies.iter())
        .filter(|a| a.severity == "critical")
        .count() as i32;
    let warn = store
        .documents
        .iter()
        .flat_map(|d| d.anomalies.iter())
        .filter(|a| a.severity == "warning")
        .count() as i32;
    let local_pct = if store.mcp_config.total_tokens_used == 0 {
        96.0
    } else {
        let saved = store.mcp_config.total_tokens_saved as f64;
        let used = store.mcp_config.total_tokens_used as f64;
        ((saved / (saved + used)) * 1000.0).round() / 10.0
    };
    PerformanceMetrics {
        readiness_score: ((pct * 0.55 + summary.linearity_score * 100.0 * 0.45) * 10.0).round() / 10.0,
        checklist_matched: matched,
        checklist_total: total,
        checklist_pct: pct,
        local_processing_pct: local_pct,
        total_tokens_saved: store.mcp_config.total_tokens_saved,
        estimated_tax_idr: summary.estimated_tax_idr,
        critical_count: crit,
        warning_count: warn,
    }
}

pub fn search_history_items(store: &AppStore, keyword: &str, limit: usize) -> Vec<HistoryMatch> {
    let q = keyword.trim().to_lowercase();
    let mut results = Vec::new();

    for conv in &store.conversations {
        for msg in &conv.messages {
            let matches_q = q.is_empty()
                || msg.content.to_lowercase().contains(&q)
                || conv.title.to_lowercase().contains(&q);
            if matches_q {
                results.push(HistoryMatch {
                    id: msg.id.clone(),
                    item_type: "chat".to_string(),
                    conversation_id: Some(conv.id.clone()),
                    message_id: Some(msg.id.clone()),
                    title: conv.title.clone(),
                    snippet: msg.content.chars().take(120).collect(),
                    date: msg.created_at.chars().take(10).collect(),
                });
            }
        }
    }

    for doc in &store.documents {
        let matches_q = q.is_empty()
            || doc.file_name.to_lowercase().contains(&q)
            || doc.category.to_lowercase().contains(&q)
            || doc.extracted_json.to_lowercase().contains(&q);
        if matches_q {
            results.push(HistoryMatch {
                id: doc.id.clone(),
                item_type: "file".to_string(),
                conversation_id: None,
                message_id: None,
                title: doc.file_name.clone(),
                snippet: format!("{} ({:.0}% MindSpore)", doc.category, doc.mindspore_confidence * 100.0),
                date: doc.uploaded_at.clone(),
            });
        }
    }

    results.truncate(limit);
    results
}
