# SSCA - Sustainable Supply Chain AI Advisor

> Agentic AI platform for Corporate Carbon Accounting, MRV, and Cap-and-Tax Compliance | MindSpore 2.11 CPU | Rust Axum and GraphQL | Executable Agent Tools | Two-Step Human Verification | Huawei ICT Competition 2025-2026.

**[Architecture](docs/architecture.md)** | **[AI Service](docs/ai.md)** | **[Carbon Reporting](docs/carbon-reporting.md)** | **[API](docs/api.md)**

<p align="center">
  <img src="docs/images/main-page.png" width="100%" alt="SSCA Main Workspace">
</p>

---

## Overview

Global carbon pricing instruments now span 75 active jurisdictions covering roughly 24% of global greenhouse gas emissions and $104 billion in annual revenue according to the [World Bank Carbon Pricing Dashboard](https://carbonpricingdashboard.worldbank.org/). Despite binding financial liability, corporate compliance teams still reconcile disconnected fuel invoices, laboratory calorific certificates, continuous emission monitoring logs, and carbon offset receipts inside error-prone spreadsheets.

SSCA is an **Agentic AI Web Platform** built to reconcile messy, scattered corporate sustainability files (fuel invoices, lab certificates, emission logs, spreadsheets, and reordered annual PDFs) into an auditable Measurement, Reporting, and Verification (MRV) and Cap-and-Tax ledger. Users can load or upload any jurisdiction's regulatory standards inside the **Knowledge Bank**, while the default workspace ships with a working reference example modeled on Indonesia's carbon tax framework ([UU No. 7 Tahun 2021](https://peraturan.bpk.go.id/Details/185162/uu-no-7-tahun-2021)) and two differently formatted corporate carbon finance workbooks (`FY 2030` and `FY 2031`).

Access is **invite-only** with two dedicated role portals behind a single sign-in screen. **Members** work inside the operational portal (AI Chat, Analytics, Agent Tools, and Team Progress) where they upload scattered files, run local [MindSpore 2.11](https://www.mindspore.cn/en) extraction and anomaly checks, and open Git-style **Change Requests** with field-level diffs. **Admins** sign in to a dedicated **Admin Control Portal** to invite members by email, monitor live team activity and project progress, review diffs, approve or revert document revisions, tag immutable filing releases, and perform final Step 2 verification lock.

---

## Quickstart

Start the services from the project root and open `http://127.0.0.1:5173`:

| Step | Service | Port | Command |
| :--- | :--- | :---: | :--- |
| 1 | MongoDB and Valkey *(optional; falls back to local JSON)* | `:27017`, `:6379` | `docker compose up -d` |
| 2 | Python AI Service | `:8001` | `cd backend/ai_engine && .\.venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8001` |
| 3 | Rust Gateway | `:8080` | `cd backend/gateway && cargo run` |
| 4 | React Frontend | `:5173` | `cd frontend && npx vite --host 127.0.0.1 --port 5173` |

### Demo Sign-In Accounts

The Sign-In screen (`http://127.0.0.1:5173`) enforces invite-only access. Use one of the preloaded accounts below (or click the quick-fill buttons on the login form):

| Portal / Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin Portal** (`admin`) | `raka.pratama@nusantara-energy.co.id` | `admin123` | Create and merge projects, assign teams, invite members by email, approve per-project Change Requests, revert revisions, tag releases, lock Step 2 filings |
| **Member Portal - Team 1** (`auditor`) | `siti.rahayu@nusantara-energy.co.id` | `member123` | Assigned to Project 1 (`PRJ-1`): AI Chat, Analytics, Agent Tools, Team Progress, upload files, propose Change Requests |
| **Member Portal - Team 2** (`auditor`) | `hendra.wijaya@nusantara-energy.co.id` | `member123` | Assigned to Project 2 (`PRJ-2`): isolated view of Team 2 Supply Chain MRV project, progress, and Change Requests |
| **Member Portal - Team 1** (`viewer`) | `budi.santoso@external-verifier.org` | `member123` | Read-only assurance access across Analytics and Project 1 Team Progress and revision history |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Zustand, `react-pdf`, Recharts |
| **Gateway** | Rust, Axum 0.8, Tokio, `async-graphql`, SSE |
| **AI Service** | Python 3.12, FastAPI, MindSpore 2.11 CPU, RapidOCR, `pdfplumber`, `openpyxl`, ReportLab |
| **Knowledge Bank** | Extensible regulatory module with AI Country Discovery and custom source uploads (preloaded with Indonesia as a reference example) |
| **Storage** | MongoDB 7.0, Valkey 8.0 (with local JSON fallback) |
| **Cloud Scaling** | [Huawei Cloud ModelArts](https://www.huaweicloud.com/intl/en-us/product/modelarts.html) *(planned for further development)* |

---

## Documentation

* [System Architecture](docs/architecture.md)
* [AI Service and Agent Tools](docs/ai.md)
* [Carbon Reporting and Cap-and-Tax Methodology](docs/carbon-reporting.md)
* [API Reference and Event Topology](docs/api.md)
