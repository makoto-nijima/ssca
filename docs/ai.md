# AI Service and Agent Tools

**[Home](../README.md)** | **[Architecture](architecture.md)** | **AI Service** | **[Carbon Reporting](carbon-reporting.md)** | **[API](api.md)**

---

## Executive Summary

Asking a general-purpose large language model to read raw corporate invoices and estimate tax exposure directly introduces two severe failure modes: numerical hallucination and excessive cloud token cost. SSCA solves both by pairing three locally trained [MindSpore 2.11](https://www.mindspore.cn/en) neural networks with deterministic Python compliance tools. Every extraction, linearity check, anomaly classification, and tax calculation executes locally in `PYNATIVE_MODE` on CPU with verifiable mathematical precision, reserving optional cloud LLMs solely for executive narrative synthesis on compact verified JSON slices.

![MindSpore 2.11 Software Architecture](images/ai-pipeline.svg)

![MindSpore Autoencoder Thresholds and Token Savings](images/plot-token-benchmark.png)

---

## MindSpore 2.11 Model Architecture and Local Benchmarks

The inference module (`backend/ai_engine/mindspore_brain/models.py` and `train.py`) runs three compact models loaded from trained `.ckpt` checkpoints at service startup. Together they occupy less than 1.4 GB of system RAM and complete full multi-document scoring in milliseconds on standard laptop CPUs.

| Model (`models.py`) | Checkpoint (`weights/`) | Network Topology | Training Configuration | Verified Local Metrics |
| :--- | :--- | :--- | :--- | :--- |
| `DocumentChecklistClassifier` | `doc_classifier.ckpt` | `Dense(24, 64), ReLU, Dropout(0.15), Dense(64, 32), ReLU, Dense(32, 6)` | Adam (`lr=0.01`, 120 epochs), CrossEntropy | Accuracy: `1.0000`, Loss: `0.00000` |
| `LinearityAnomalyAutoencoder` | `anomaly_detector.ckpt` | Encoder `8-16-4`, Decoder `4-16-8` (ReLU) | Adam (`lr=0.01`, 180 epochs), MSE | MSE: `0.00535`, p95: `0.011505` |
| `TaxReadinessScorer` | `readiness_scorer.ckpt` | `Dense(6, 32), ReLU, Dense(32, 16), ReLU, Dense(16, 1), Sigmoid` | Adam (`lr=0.01`, 150 epochs), MSE | MSE: `0.00004` |

When a file enters the ingestion pipeline, `DocumentChecklistClassifier` maps its 24-dimensional lexical and structural feature vector into six operational classes (`coal_fuel_invoice`, `lab_calorific_certificate`, `cems_emission_log`, `electricity_grid_bill`, `production_output_sheet`, and `idxcarbon_offset_cert`) while automatically detecting the facility's industrial sector internally without manual dropdowns. Next, `LinearityAnomalyAutoencoder` reconstructs an 8-dimensional operational ratio vector (`coal_norm`, `ncv_norm`, `mwh_norm`, `cems_norm`, `cap_ratio`, `offset_ratio`, `tco2e_per_mwh`, `coal_per_mwh`), flagging reconstruction errors above `1.4 * p95` as `warning` and above `2.5 * p95` as `critical`. Finally, `TaxReadinessScorer` outputs a calibrated `[0, 100%]` audit readiness score.

---

## Deterministic Executable Agent Tools

All financial and regulatory logic executes as auditable Python functions under `backend/ai_engine/agent_tools/` so compliance officers can reproduce every figure line by line.

| Tool Module | Executable Function | Operational Role |
| :--- | :--- | :--- |
| `linearity_verifier.py` | `verify_data_linearity` | Verifies mathematical and physical linearity across reporting periods, including fuel-to-MWh ratios, stoichiometric NCV vs. stack telemetry, and calorific bounds |
| `anomaly_auditor.py` | `run_tiered_anomaly_audit` | Categorizes every missing lab certificate, unit mismatch, heat-rate drift, or emission cap breach strictly as `warning` or `critical` with source citations |
| `cap_tax_calculator.py` | `compute_cap_and_tax` | Reconciles Scope 1 and 2 emissions against assigned emission caps, deducts verified carbon offsets, and compares carbon tax liability against market offset purchase costs |
| `country_discovery.py` | `discover_country_credentials` | Queries official national carbon pricing, ETS, and registry frameworks for any country requested inside the Knowledge Bank |

---

## Multi-Format Ingestion and Token-Saving MCP Router

Corporate evidence rarely arrives in uniform templates. `backend/ai_engine/ingestion/extractors.py` and `normalizer.py` parse PDFs via `pdfplumber` with `pypdf` fallback, scanned invoices and lab certificates via [RapidOCR (ONNX Runtime)](https://github.com/RapidAI/RapidOCR), spreadsheets via `openpyxl` and `csv`, and Word documents via direct XML extraction. `normalize_sme_attributes` resolves both dot-thousand (`1.850.000,50`) and comma-thousand (`1,850,000.50`) numeric formats, catches unit mismatches (`kg` vs `tonnes`, `kcal/kg` vs `GJ/t`), and aligns reordered financial report sections across years.

In `backend/ai_engine/mcp_router/router.py`, SSCA enforces a local-first routing policy. Routine audits run completely offline at zero cloud token cost. When an organization connects an optional external LLM provider (`gemini`, `openai`, `claude`, or a custom MCP endpoint), the router transmits only a compact verified JSON summary rather than raw multi-page documents, reducing context token consumption by over 85% while keeping raw financial invoices inside the local perimeter.

![MCP Provider Configuration Modal](images/mcp-modal.png)

---

## Continue Reading

* [System Architecture](architecture.md)
* [Carbon Reporting and Cap-and-Tax Methodology](carbon-reporting.md)
* [API Reference and Event Topology](api.md)
