mod governance_models;
mod governance_seed;
mod graphql;
mod models;
mod queries;
mod routes;
mod seed;
mod store;

use std::convert::Infallible;
use std::net::SocketAddr;
use std::time::Duration;

use async_graphql::{EmptySubscription, Schema};
use async_graphql_axum::{GraphQLRequest, GraphQLResponse};
use axum::{
    extract::State,
    response::sse::{Event, KeepAlive, Sse},
    routing::{get, post},
    Json, Router,
};
use futures_util::stream::Stream;
use tokio_stream::wrappers::BroadcastStream;
use tokio_stream::StreamExt;
use tower_http::cors::{Any, CorsLayer};

use crate::graphql::{MutationRoot, QueryRoot};
use crate::routes::{
    artifacts::{
        generate_artifact_handler, serve_artifact_pdf, serve_document_file, verify_artifact_handler,
    },
    chat::chat_handler,
    governance_projects::{create_project_handler, merge_projects_handler},
    governance_prs::{
        create_change_request_handler, revert_revision_handler, review_change_request_handler,
    },
    governance_team::{
        accept_invite_handler, create_release_handler, get_governance_state, invite_member_handler,
        login_handler, switch_user_handler,
    },
    governance_transfers::{request_transfer_handler, respond_transfer_handler},
    knowledge::discover_country_handler,
    upload::upload_document,
    RouterState,
};
use crate::store::SharedState;

async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "status": "ok", "service": "ssca-rust-gateway" }))
}

async fn graphql_handler(State(rs): State<RouterState>, req: GraphQLRequest) -> GraphQLResponse {
    rs.schema.execute(req.into_inner()).await.into()
}

async fn sse_events(
    State(rs): State<RouterState>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let rx = rs.shared.events_tx.subscribe();
    let stream = BroadcastStream::new(rx).filter_map(|msg| match msg {
        Ok(data) => Some(Ok(Event::default().data(data))),
        Err(_) => None,
    });
    Sse::new(stream).keep_alive(KeepAlive::new().interval(Duration::from_secs(15)))
}

#[tokio::main]
async fn main() {
    let shared = SharedState::init();
    let schema = Schema::build(QueryRoot, MutationRoot, EmptySubscription)
        .data(shared.clone())
        .finish();
    let router_state = RouterState { shared, schema };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/health", get(health))
        .route("/graphql", post(graphql_handler))
        .route("/api/events", get(sse_events))
        .route("/api/upload", post(upload_document))
        .route("/api/chat", post(chat_handler))
        .route("/api/artifacts/generate", post(generate_artifact_handler))
        .route("/api/artifacts/{id}/verify", post(verify_artifact_handler))
        .route("/api/artifacts/{id}/pdf", get(serve_artifact_pdf))
        .route("/api/documents/{id}/file", get(serve_document_file))
        .route("/api/knowledge/discover-country", post(discover_country_handler))
        .route("/api/governance/state", get(get_governance_state))
        .route("/api/governance/login", post(login_handler))
        .route("/api/governance/switch-user", post(switch_user_handler))
        .route("/api/governance/invite", post(invite_member_handler))
        .route("/api/governance/invite/{id}/accept", post(accept_invite_handler))
        .route("/api/governance/change-requests", post(create_change_request_handler))
        .route("/api/governance/change-requests/{id}/review", post(review_change_request_handler))
        .route("/api/governance/revisions/{hash}/revert", post(revert_revision_handler))
        .route("/api/governance/releases", post(create_release_handler))
        .route("/api/governance/projects", post(create_project_handler))
        .route("/api/governance/projects/merge", post(merge_projects_handler))
        .route("/api/governance/projects/transfer", post(request_transfer_handler))
        .route("/api/governance/projects/transfer/{id}/respond", post(respond_transfer_handler))
        .layer(cors)
        .with_state(router_state);

    let addr = SocketAddr::from(([127, 0, 0, 1], 8080));
    println!("SSCA Rust Core Gateway listening on http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
