# Carbon Reporting and Cap-and-Tax Methodology

**[Home](../README.md)** | **[Architecture](architecture.md)** | **[AI Service](ai.md)** | **Carbon Reporting** | **[API](api.md)**

---

## Executive Summary

Under global greenhouse gas accounting frameworks such as the [GHG Protocol Corporate Standard](https://ghgprotocol.org/corporate-standard), industrial operators must maintain an auditable trail connecting raw fuel purchases, electricity consumption, process emissions, and retired carbon credits. As mandatory Cap-and-Tax and emissions trading programs expand globally, manual spreadsheet reconciliation creates direct financial risk: outdated emission factors, transcription errors, and reordered annual financial reports routinely hide cap breaches until after filing deadlines pass.

SSCA automates end-to-end **Measurement, Reporting, and Verification (MRV)** and Cap-and-Tax accounting across any jurisdiction. Users can add or upload their own country's regulatory standards inside the **Knowledge Bank**, while the default workspace ships with a complete working reference example modeled on Indonesia's carbon pricing framework.

![Carbon Reporting and Cap-and-Tax Flowchart](images/carbon-mrv-flow.svg)

![FY 2030 vs FY 2031 Emissions Cap and Settlement Comparison](images/plot-emissions-cap.png)

---

## Extensible Knowledge Bank and Reference Example

SSCA separates compliance checklists and calculation rules from application code. Out of the box, the platform loads a five-regulation reference example (`backend/ai_engine/knowledge/standards_seed.json`) modeled on Indonesia's phased Cap-and-Tax framework, including [UU No. 7 Tahun 2021 (UU HPP)](https://peraturan.bpk.go.id/Details/185162/uu-no-7-tahun-2021) at a minimum carbon tax rate of Rp 30,000 per tCO2e, [SRN PPI](https://srn.menlhk.go.id/) registry verification, `PTBAE-PU` emission ceilings, and [IDXCarbon](https://www.idxcarbon.co.id/) offset trading.

Organizations operating in any jurisdiction can open the **Knowledge Bank** modal, enter a country or regulatory framework in **AI Country Discovery**, and activate official carbon tax or emissions trading standards in one click, or upload custom corporate policies. Active standards immediately update both the MRV checklist and the framework tags in Analytics.

![Knowledge Bank and Country Discovery Modal](images/knowledge-modal.png)

---

## Cap-and-Tax Calculation Logic

Under Cap-and-Tax regimes, facilities do not pay tax on gross emissions automatically. Financial liability applies only to emissions exceeding the assigned emission ceiling that remain uncovered by verified carbon offsets. All calculations run deterministically inside `backend/ai_engine/agent_tools/cap_tax_calculator.py`:

```text
Scope 1 Fuel Emissions (tCO2e) = (Fuel Tonnes * Net Calorific Value GJ/t * Emission Factor kgCO2/GJ) / 1000
Scope 2 Grid Emissions (tCO2e) = Purchased Electricity MWh * Regional Grid Emission Factor
Gross Excess (tCO2e)           = max(0, Total Scope 1 and 2 - Assigned Emission Cap)
Uncovered Excess (tCO2e)       = max(0, Gross Excess - Verified Carbon Offsets)
Carbon Tax Exposure            = Uncovered Excess * Statutory Carbon Tax Rate
```

SSCA also evaluates settlement economics by comparing direct carbon tax remittance against purchasing verified offset certificates on a carbon exchange, quantifying both single-period cash savings and multi-year Net Present Value (NPV) and Internal Rate of Return (IRR).

---

## Cross-Format Messy Data Reconciliation: FY 2030 vs. FY 2031 Case Study

Real enterprises rarely store compliance evidence in clean, uniform templates. Activity data is scattered across fuel invoices, scanned lab certificates, CEMS CSVs, spreadsheets, and annual financial PDFs whose layouts change across fiscal years. To prove messy cross-format reconciliation, the default workspace includes two corporate carbon finance workbooks (`PT_Nusantara_Carbon_Finance_2030.pdf` and `PT_Nusantara_Carbon_Audit_2031.pdf`) with intentionally different page orderings, tracked under Git-style revision history (`a1f40b9` to `c7a91e2`) and an open Change Request (`CR #2`) for Admin approval.

| Dimension | FY 2030 Baseline (`Format A`) | FY 2031 Audit (`Format B`) | Reconciled Variance and Impact |
| :--- | :--- | :--- | :--- |
| **Document Layout** | Page 1: Income Statement, Page 2: Covenants, Page 3: Plant Mix | Page 1: Covenants & Offset Floor, Page 2: 2030-2037F Valuation, Page 3: Restated P&L & Mix | Sections automatically cross-mapped (`2031 p.1 <-> 2030 p.2`, `2031 p.3 <-> 2030 p.1 & p.3`) |
| **Total Emissions vs. Cap** | `38,420 tCO2e` vs. `39,500 tCO2e` cap (`Pass`, 1,080 t headroom) | `43,650 tCO2e` vs. `39,500 tCO2e` cap (`Fail`, 4,150 t gross excess) | Emissions rose `13.6%` YoY; covenant flipped from `Pass` to `Fail` |
| **Unit A Intensity Drift** | `0.985 tCO2e/MWh` (31,200 MWh) | `1.073 tCO2e/MWh` (33,400 MWh) | `8.9%` heat-rate drift drove 68% of the excess emission jump |
| **Financial Settlement** | `Rp 0` tax liability | `2,150 t` uncovered after `2,000 t` SPE-GRK (`Rp 64.5M` tax vs. `Rp 52.7M` offset) | Purchasing SPE-GRK restores `Pass`, saves `Rp 11.8M` in FY 2031, and yields `Rp 54.2M` 8-year NPV (`14.8%` IRR) |

![Accounting and Compliance Audit Analytics](images/analytics-page.png)

In the Analytics workspace, SSCA presents this reconciled dataset with a prominent top audit alert banner, four dark-teal and electric-lime charts, a dedicated **"Where Your Data Comes From"** source-lineage and period-over-period consistency panel, audit findings containing both primary recommended actions and fallback options, and a full searchable accounting carbon inventory ledger.

---

## Continue Reading

* [System Architecture](architecture.md)
* [AI Service and Agent Tools](ai.md)
* [API Reference and Event Topology](api.md)
