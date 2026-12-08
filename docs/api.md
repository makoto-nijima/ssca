# API Reference and Event Topology

**[Home](../README.md)** | **[Architecture](architecture.md)** | **[AI Service](ai.md)** | **[Carbon Reporting](carbon-reporting.md)** | **API**

---

## Executive Summary

SSCA exposes a strongly typed API surface mediated by the **Rust Core Gateway** (`http://127.0.0.1:8080`) using [Axum 0.8](https://docs.rs/axum/latest/axum/) and [async-graphql](https://async-graphql.github.io/async-graphql/en/index.html). Combining GraphQL for structured workspace state, multipart REST for file ingestion and binary PDF streaming, and Server-Sent Events (SSE) for real-time checklist progress eliminates polling overhead while keeping every state transition auditable.

![SSCA API Request and Event Sequence Topology](images/api-sequence.svg)

---

## Rust Core Gateway Endpoints (`:8080`)

All external browser traffic terminates at `backend/gateway/src/main.rs` and its modular route handlers under `backend/gateway/src/routes/`.

| Route | Handler Module | Purpose and Governance Behavior |
| :--- | :--- | :--- |
| `GET /health` | `main.rs` | Liveness probe returning `{ "status": "ok", "service": "ssca-rust-gateway" }` |
| `POST /graphql` | `graphql.rs` | Typed GraphQL queries and mutations for workspace boot, analytics, knowledge sources, and annotations |
| `GET /api/events` | `main.rs` | Real-time SSE stream broadcasting `checklist:checking` and `checklist:updated` with 15-second keep-alive |
| `POST /api/upload` | `routes/upload.rs` | Multipart upload for PDF, CSV, Excel, DOCX, and images; invokes `/ingest`, updates ledger rows and anomalies |
| `POST /api/chat` | `routes/chat.rs` | Executes local agent tools via `/chat`, records conversation turns, and triggers draft PDF compilation |
| `POST /api/artifacts/generate` | `routes/artifacts.rs` | Compiles a draft MRV PDF stamped `pending_human_verification` |
| `POST /api/artifacts/{id}/verify` | `routes/artifacts.rs` | **Step 2 Verification Lock:** records officer name and notes, marks artifact `verified`, and recompiles signed PDF |
| `GET /api/artifacts/{id}/pdf` | `routes/artifacts.rs` | Streams compiled PDF bytes (`Content-Type: application/pdf`) to the right-side preview window |
| `GET /api/documents/{id}/file` | `routes/artifacts.rs` | Serves original uploaded source files inline for traceability checks |
| `POST /api/knowledge/discover-country` | `routes/knowledge.rs` | Proxies Knowledge Bank country discovery queries to the Python AI service |
| `POST /api/governance/login` | `routes/governance_team.rs` | Invite-only email and password sign-in returning authenticated `TeamMember` and `GovernanceState` (`403` if uninvited, `401` on invalid password) |
| `GET /api/governance/state` | `routes/governance_team.rs` | Returns workspace members, filing milestones, Change Requests, revision commit history, activity feed, and release tags |
| `POST /api/governance/invite` | `routes/governance_team.rs` | Admin-only email invitation endpoint (`403` for non-admins); creates a pending workspace invite |
| `POST /api/governance/invite/{id}/accept` | `routes/governance_team.rs` | Activates a pending email invitation and logs onboarding activity |
| `POST /api/governance/change-requests` | `routes/governance_prs.rs` | Contributor or Admin endpoint to open a document update or fix Change Request with field-level diffs |
| `POST /api/governance/change-requests/{id}/review` | `routes/governance_prs.rs` | Admin-only review endpoint (`approve_merge`, `request_changes`, `reject`) that appends a commit hash on merge |
| `POST /api/governance/revisions/{hash}/revert` | `routes/governance_prs.rs` | Admin-only non-destructive rollback that creates a new revert commit with inverted field diffs |
| `POST /api/governance/releases` | `routes/governance_team.rs` | Admin-only endpoint to create an immutable filing release tag pinned to the latest commit hash |
| `POST /api/governance/projects` | `routes/governance_projects.rs` | Admin-only endpoint to create a new compliance project and assign a team name |
| `POST /api/governance/projects/merge` | `routes/governance_projects.rs` | Admin-only endpoint to merge selected or all active projects into one consolidated project with a merge commit |
| `POST /api/governance/projects/transfer` | `routes/governance_transfers.rs` | Admin-only endpoint that sends a pending email team transfer request without moving the member immediately |
| `POST /api/governance/projects/transfer/{id}/respond` | `routes/governance_transfers.rs` | Member approval or decline endpoint; approving automatically removes the member from their previous active team and joins the target project |

---

## GraphQL Schema Contract

Defined in `backend/gateway/src/graphql.rs`, `async-graphql` automatically camelCases numeric fields (for example `tco2e` exposes as `tco2E` and `source_doc_id` as `sourceDocId`).

| Operation Type | Field Name | Arguments | Returned Data or State Mutation |
| :--- | :--- | :--- | :--- |
| **Query** | `workspacePerformance` | none | Readiness score, checklist completion, token savings, estimated tax exposure, critical and warning counts |
| **Query** | `analyticsOverview` | none | Cap-and-Tax summary KPIs, period trajectory vs. emission cap, tiered anomalies, and source-linked carbon ledger |
| **Query** | `documents` | none | Uploaded `DocumentRecord` inventory with MindSpore classification confidence, matched fields, and anomalies |
| **Query** | `knowledgeSources` | `region`, `activeOnly` | Active regulatory standards, reference examples, and user-added Knowledge Bank sources |
| **Query** | `conversations` | none | Audit chat threads with `toolsUsed`, `verificationStatus`, and linked `artifactId` references |
| **Query** | `artifacts` | none | Draft and verified PDF artifacts including `verificationStatus`, `verifiedBy`, and spatial annotations |
| **Mutation** | `toggleKnowledgeSource` | `id`, `active` | Activates or deactivates a regulatory standard and recalculates checklist and Analytics frameworks |
| **Mutation** | `addCustomKnowledgeSource` | `input` | Registers a user-supplied or AI-discovered national regulatory framework into the Knowledge Bank |
| **Mutation** | `addSpatialAnnotation` | `artifactId`, `input` | Persists a percentage-bound PDF region comment box tied to a specific page |
| **Mutation** | `deleteDocument` | `id` | Removes an uploaded file, prunes linked ledger rows, and recalculates net exposure |

---

## Internal AI Service Endpoints (`:8001`)

The Rust Gateway communicates over localhost with the FastAPI service (`backend/ai_engine/main.py`), isolating Python model execution from public HTTP traffic.

| Endpoint | Contract Role |
| :--- | :--- |
| `GET /health` | Reports MindSpore CPU readiness, active model checkpoint paths, and training metrics |
| `POST /ingest` | Runs extraction, numeric normalization, MindSpore classification, linearity verification, and tiered anomaly auditing |
| `POST /chat` | Executes deterministic compliance tools and routes optional narrative output through the MCP router |
| `POST /compile-pdf` | Generates ReportLab corporate carbon finance PDFs stamped `pending_human_verification` or `verified` |
| `POST /knowledge/discover-country` | Returns structured national carbon tax, ETS, and registry metadata for any requested country |

![Automation Calendar and Connected File Relations](images/automation-page.png)

---

## Core Data Models

Workspace contracts are defined once in `backend/gateway/src/models.rs` and mirrored in `frontend/src/store/types.ts`. Key structures include `DocumentRecord` (with `mindspore_confidence`, `matched_fields`, and `anomalies`), `AnomalyFlag` (strictly `warning` or `critical`), `LedgerEntry` (with `source_doc_id` and `factor_citation`), `ArtifactRecord` (carrying `verification_status`, `verified_by`, `verified_at`, and `SpatialAnnotation` coordinates), and `AnalyticsOverview`.

---

## Continue Reading

* [System Architecture](architecture.md)
* [AI Service and Agent Tools](ai.md)
* [Carbon Reporting and Cap-and-Tax Methodology](carbon-reporting.md)
