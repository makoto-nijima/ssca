use axum::{extract::State, http::StatusCode, Json};
use serde::Deserialize;

use crate::routes::RouterState;

#[derive(Deserialize)]
pub struct DiscoverCountryPayload {
    pub country: String,
}

pub async fn discover_country_handler(
    State(rs): State<RouterState>,
    Json(req): Json<DiscoverCountryPayload>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let resp = rs
        .shared
        .http
        .post(format!("{}/knowledge/discover-country", rs.shared.ai_engine_url))
        .json(&serde_json::json!({ "country": req.country }))
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("AI engine unreachable: {e}")))?;

    let val: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, format!("Invalid discovery JSON: {e}")))?;
    Ok(Json(val))
}
