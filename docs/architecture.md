# System Architecture

**[Home](../README.md)** | **Architecture** | **[AI Service](ai.md)** | **[Carbon Reporting](carbon-reporting.md)** | **[API](api.md)**

---

## Executive Summary

Corporate carbon compliance has moved from voluntary ESG disclosures into financially binding tax and cap-and-trade regimes. According to the [World Bank State and Trends of Carbon Pricing 2024](https://carbonpricingdashboard.worldbank.org/), 75 carbon pricing instruments now operate worldwide, covering roughly 24% of global greenhouse gas emissions and generating a record $104 billion in annual revenue. As mandatory emissions verification expands across jurisdictions, compliance teams face strict audit requirements and direct financial penalties for undeclared or miscalculated emissions.

Most enterprises still reconcile fuel invoices, continuous emission monitoring logs, laboratory calorific certificates, and carbon offset receipts inside disconnected spreadsheets. SSCA replaces that manual workflow with a three-tier **Agentic AI Web Platform** built to run completely on a standard 16 GB RAM CPU workstation while preserving a clean scaling path to [Huawei Cloud ModelArts](https://www.huaweicloud.com/intl/en-us/product/modelarts.html).

![SSCA System Architecture](images/system-architecture.svg)

---

## Multi-Zone Topology and Design Rationale

SSCA separates presentation, governance orchestration, and neural computation into three independent local processes so heavy document ingestion never stalls the interface and statutory compliance rules stay deterministic.

| Zone | Stack and Port | Architectural Responsibility | Local Memory Footprint |
| :--- | :--- | :--- | :---: |
| **Presentation Tier** (`frontend/`) | React 18, Vite, TypeScript, Tailwind CSS, Zustand (`:5173`) | Invite-only Sign-In (`LoginPage`), Member Portal (Chat, right-side PDF preview with revision history, Analytics, Agent Tools, Team Progress), and dedicated Admin Control Portal (`AdminDashboardPage`) | ~250 MB |
| **Core Gateway** (`backend/gateway/`) | Rust 1.100, Axum 0.8, Tokio, `async-graphql` (`:8080`) | Unified GraphQL and REST API, invite-only RBAC login, Git-style Change Request and revision endpoints, multipart ingestion proxy, 15-second SSE event stream, and state persistence | ~20 to 35 MB |
| **AI Service** (`backend/ai_engine/`) | Python 3.12, FastAPI, [MindSpore 2.11 CPU](https://www.mindspore.cn/en), RapidOCR, ReportLab (`:8001`) | Messy multi-format document extraction and normalization, 3 local ML checkpoints, deterministic Cap-and-Tax agent tools, financial carbon PDF compilation, and token-saving MCP routing | ~0.9 to 1.4 GB |

The React frontend (`frontend/src/`) separates authentication and role views cleanly in one application. Unauthenticated visitors land on a centered sign-in screen (`LoginPage.tsx`). Signing in as an **Auditor** opens four operational tabs: **Chat** (`WorkspacePage.tsx`) with right-side `react-pdf` preview and commit history (`SpatialPdfPreview.tsx`), **Analytics** (`AnalyticsPage.tsx`) with carbon inventory ledgers and four charts, **Agent Tools** (`AutomationPage.tsx`) with the compliance calendar and draggable string-linked file graph (`FileRelationGraph.tsx`), and **Team Progress** (`GovernancePage.tsx`) scoped strictly to their assigned project and team. Signing in as a **Viewer** routes directly to **Analytics** with read-only access across **Analytics** and **Team Progress** (hiding Chat and Agent Tools). Signing in as an **Admin** opens the dedicated **Admin Control Portal** (`AdminDashboardPage.tsx`) for creating and merging projects, requesting email-approved team transfers (which automatically remove the member from their previous team on approval), monitoring live team activity, reviewing per-project Change Request tabs, reverting revisions, and tagging immutable filing releases.

![Invite-Only Sign-In Screen](images/login-page.png)

![SSCA Member Workspace and Right-Side PDF Preview](images/main-page.png)

![SSCA Admin Control Portal](images/admin-portal.png)

---

## Mandatory Two-Step Verification and Git-Style Team Governance

Because carbon tax declarations carry direct legal and financial liability, SSCA enforces invite-only role access and a Git-inspired review gate inside the Rust Core Gateway (`governance_models.rs`, `routes/governance_team.rs`, `routes/governance_prs.rs`, and `routes/artifacts.rs`). In **Step 1 (Member Preparation and Change Requests)**, invited members upload scattered multi-format files, run local MindSpore extraction and deterministic audits, review draft PDFs stamped `pending_human_verification`, and submit **Change Requests** carrying structured before-and-after field diffs. In **Step 2 (Admin Review and Verification Lock)**, only an authenticated **Admin** can merge Change Requests into the commit log, trigger non-destructive rollbacks (`revert`), tag immutable filing releases, and execute final sign-off through `POST /api/artifacts/{id}/verify`. Non-admin requests to administrative endpoints return `403 Forbidden`.

![End-to-End Process Flowchart](images/flowchart-bw.svg)

---

## Storage Resilience and Huawei Cloud ModelArts Scaling

For production deployments, `docker-compose.yml` provisions **MongoDB 7.0** (`:27017`) for durable document and ledger records alongside **Valkey 8.0** (`:6379`) for session caching. When container infrastructure is offline during local evaluation or edge deployment, `SharedState` (`backend/gateway/src/store.rs`) transparently persists the entire workspace behind an in-memory `RwLock<AppStore>` to `storage/state.json` and `storage/artifacts/`.

Beyond the competition prototype, migrating local neural workloads to [Huawei Cloud ModelArts](https://www.huaweicloud.com/intl/en-us/product/modelarts.html) requires zero changes to the React frontend or Rust Gateway. Because all three MindSpore networks sit behind FastAPI contracts in `backend/ai_engine/main.py`, `train.py` scales directly onto **ModelArts Ascend NPU Training Jobs**, local `.ckpt` checkpoints move into **ModelArts Model Management** as versioned `.mindir` artifacts, and local inference swaps cleanly to **ModelArts Real-Time HTTPS Services**.

| Local Prototype Component | Huawei Cloud ModelArts Target | Production Benefit |
| :--- | :--- | :--- |
| `mindspore_brain/train.py` (CPU) | **ModelArts Training Jobs (Ascend NPU)** | Multi-facility retraining across thousands of industrial MRV filings |
| `mindspore_brain/weights/*.ckpt` | **ModelArts Model Management** | Versioned `.ckpt` and `.mindir` lineage with evaluation gating |
| `mindspore_brain/inference.py` | **ModelArts Real-Time Inference** | Auto-scaling HTTPS scoring without altering gateway or UI contracts |

---

## Continue Reading

* [AI Service and Agent Tools](ai.md)
* [Carbon Reporting and Cap-and-Tax Methodology](carbon-reporting.md)
* [API Reference and Event Topology](api.md)
