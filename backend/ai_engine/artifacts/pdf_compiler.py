import os
from datetime import datetime
from typing import Any, Dict, List

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

def compile_sop_pdf(
    output_path: str,
    title: str,
    template: Dict[str, Any],
    summary: Dict[str, Any],
    ledger: List[Dict[str, Any]],
    anomalies: List[Dict[str, Any]],
    active_standards: List[Dict[str, Any]],
    revision_notes: List[str] | None = None,
    verification_status: str = "pending_human_verification",
    verified_by: str = "",
) -> str:
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "SscaTitle", parent=styles["Heading1"], fontSize=15, textColor=colors.HexColor("#0E1A1F"), spaceAfter=4
    )
    is_verified = verification_status == "verified"
    badge_bg = colors.HexColor("#DCFCE7") if is_verified else colors.HexColor("#FEF3C7")
    badge_fg = colors.HexColor("#166534") if is_verified else colors.HexColor("#92400E")
    badge_text = (
        f"VERIFIED & LOCKED BY HUMAN COMPLIANCE OFFICER ({verified_by or 'Compliance Lead'})"
        if is_verified
        else "STATUS: PENDING HUMAN VERIFICATION - AI DRAFT (NOT FINAL FOR TAX FILING)"
    )

    sub_style = ParagraphStyle(
        "SscaSub", parent=styles["Normal"], fontSize=8.5, textColor=colors.HexColor("#4B5563"), spaceAfter=8
    )
    h2_style = ParagraphStyle(
        "SscaH2", parent=styles["Heading2"], fontSize=11, textColor=colors.HexColor("#0E1A1F"), spaceBefore=10, spaceAfter=4
    )
    body_style = ParagraphStyle(
        "SscaBody", parent=styles["Normal"], fontSize=9.2, leading=13, textColor=colors.HexColor("#1F2937"), spaceAfter=5
    )

    story = []
    story.append(Paragraph(title, title_style))
    story.append(
        Paragraph(
            f"Sector: {summary.get('sector_name', 'PLTU Batu Bara (Tier 1)')} | "
            f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')} | "
            f"Regulation: UU No. 7/2021 (UU HPP), Permen ESDM 16/2022, Permen LHK 21/2022",
            sub_style,
        )
    )

    banner = Table([[badge_text]], colWidths=[174 * mm])
    banner.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), badge_bg),
                ("TEXTCOLOR", (0, 0), (-1, -1), badge_fg),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("BOX", (0, 0), (-1, -1), 0.75, badge_fg),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(banner)
    story.append(Spacer(1, 6))

    kpi_rows = [
        ["Metric (UU HPP Cap-and-Tax)", "Verified Value", "Regulatory Reference"],
        ["Total Scope 1 + Scope 2 Emissions", f"{summary.get('total_tco2e', 0):,.2f} tCO2e", "SRN PPI / APPLE-Gatrik MRV"],
        ["Assigned PTBAE-PU Cap Ceiling", f"{summary.get('ptbae_pu_cap_tco2e', 0):,.2f} tCO2e", "Permen ESDM 16/2022 & Kepmen 14.K/2023"],
        ["Verified IDXCarbon Offsets (PTBAE/SPE-GRK)", f"{summary.get('idxcarbon_offset_tco2e', 0):,.2f} tCO2e", "POJK 14/2023 IDXCarbon"],
        ["Uncovered Excess Emissions", f"{summary.get('uncovered_excess_tco2e', 0):,.2f} tCO2e", "Subject to Carbon Tax"],
        ["Estimated Carbon Tax (Rp 30,000/tCO2e)", f"Rp {int(summary.get('estimated_tax_idr', 0)):,}", "UU No. 7/2021 Pasal 13(8)"],
    ]
    kpi_tbl = Table(kpi_rows, colWidths=[64 * mm, 46 * mm, 64 * mm])
    kpi_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E1A1F")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#C8F904")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(kpi_tbl)
    story.append(Spacer(1, 6))

    story.append(Paragraph("1. MindSpore Linearity & Tiered Anomaly Audit (Warning / Critical)", h2_style))
    if anomalies:
        for a in anomalies[:8]:
            sev = str(a.get("severity", "warning")).upper()
            story.append(Paragraph(f"<b>[{sev}]</b> {a.get('message', '')} <i>(Source: {a.get('source_file', 'MRV batch')})</i>", body_style))
    else:
        story.append(Paragraph("No Warning or Critical anomalies detected across ingested MRV documents.", body_style))

    story.append(Paragraph("2. Traceable MRV Carbon Ledger", h2_style))
    rows = [["Period", "Scope", "Category", "Quantity", "tCO2e", "Factor Citation"]]
    for row in ledger[:16]:
        rows.append(
            [
                str(row.get("period", "")),
                str(row.get("scope", "")).upper(),
                str(row.get("category", "")),
                f"{row.get('quantity', 0):,.1f} {row.get('unit', '')}",
                f"{row.get('tco2e', 0):,.2f}",
                str(row.get("factor_citation", ""))[:36],
            ]
        )
    if len(rows) == 1:
        rows.append(["[DATA MISSING]", "-", "-", "-", "0.00", "Upload MRV source files"])

    tbl = Table(rows, colWidths=[18 * mm, 16 * mm, 32 * mm, 28 * mm, 22 * mm, 58 * mm])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E1A1F")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#C8F904")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.8),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ]
        )
    )
    story.append(tbl)

    if revision_notes:
        story.append(Paragraph("3. Human Compliance Officer Spatial Review Notes", h2_style))
        for note in revision_notes:
            story.append(Paragraph(f"- {note}", body_style))

    story.append(Paragraph("4. Active Regulatory Credentials", h2_style))
    for std in active_standards[:8]:
        story.append(Paragraph(f"- <b>{std.get('name')}</b> ({std.get('regulator')}) - {std.get('source_url')}", body_style))

    doc.build(story)
    return output_path
