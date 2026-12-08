pub mod artifacts;
pub mod chat;
pub mod governance_projects;
pub mod governance_prs;
pub mod governance_team;
pub mod governance_transfers;
pub mod knowledge;
pub mod upload;

use crate::graphql::SscaSchema;
use crate::store::SharedState;

#[derive(Clone)]
pub struct RouterState {
    pub shared: SharedState,
    pub schema: SscaSchema,
}
