use std::fs;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};

use crate::models::AppStore;
use crate::seed::default_seed_store;

pub use crate::queries::{
    compute_analytics, compute_checklist, compute_performance, compute_summary,
    search_history_items,
};

#[derive(Clone)]
pub struct SharedState {
    pub store: Arc<RwLock<AppStore>>,
    pub events_tx: broadcast::Sender<String>,
    pub ai_engine_url: String,
    pub storage_dir: PathBuf,
    pub http: reqwest::Client,
}

impl SharedState {
    pub fn init() -> Self {
        let storage_dir = PathBuf::from(
            std::env::var("STORAGE_DIR").unwrap_or_else(|_| "d:/ssca/storage".to_string()),
        );
        let _ = fs::create_dir_all(storage_dir.join("uploads"));
        let _ = fs::create_dir_all(storage_dir.join("artifacts"));

        let state_file = storage_dir.join("state.json");
        let app_store = if state_file.exists() {
            fs::read_to_string(&state_file)
                .ok()
                .and_then(|s| serde_json::from_str::<AppStore>(&s).ok())
                .unwrap_or_else(default_seed_store)
        } else {
            let seeded = default_seed_store();
            if let Ok(json) = serde_json::to_string_pretty(&seeded) {
                let _ = fs::write(&state_file, json);
            }
            seeded
        };

        let (events_tx, _) = broadcast::channel(128);
        let ai_engine_url = std::env::var("AI_ENGINE_URL")
            .unwrap_or_else(|_| "http://127.0.0.1:8001".to_string());

        Self {
            store: Arc::new(RwLock::new(app_store)),
            events_tx,
            ai_engine_url,
            storage_dir,
            http: reqwest::Client::new(),
        }
    }

    pub async fn persist(&self) {
        let guard = self.store.read().await;
        if let Ok(json) = serde_json::to_string_pretty(&*guard) {
            let _ = fs::write(self.storage_dir.join("state.json"), json);
        }
    }

    pub fn emit_event(&self, event_type: &str, payload: serde_json::Value) {
        let msg = serde_json::json!({ "type": event_type, "payload": payload }).to_string();
        let _ = self.events_tx.send(msg);
    }
}
