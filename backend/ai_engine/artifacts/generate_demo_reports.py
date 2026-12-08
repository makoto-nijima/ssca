"""Generate two mid-market corporate carbon finance PDF reports (FY 2030 & FY 2031)
with financial-model styling and distinct page ordering across periods.
"""
import os
import shutil
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Table,
    TableStyle,
    Paragraph,
    Spacer,
    PageBreak,
)

INK_BLACK = colors.HexColor("#111827")
INK_MUTED = colors.HexColor("#4B5563")
INPUT_GREEN = colors.HexColor("#15803D")
RULE_DARK = colors.HexColor("#1F2937")
RULE_LIGHT = colors.HexColor("#D1D5DB")
PASS_BG = colors.HexColor("#BBF7D0")
PASS_TXT = colors.HexColor("#14532D")
FAIL_BG = colors.HexColor("#FECDD3")
FAIL_TXT = colors.HexColor("#881337")
CREAM_BG = colors.HexColor("#FEF3C7")
CYAN_BG = colors.HexColor("#38BDF8")
LIME_BG = colors.HexColor("#A3E635")
YELLOW_BG = colors.HexColor("#FDE047")

TITLE_STYLE = ParagraphStyle("FinTitle", fontName="Helvetica-Bold", fontSize=11, leading=14, textColor=INK_BLACK)
SUB_STYLE = ParagraphStyle("FinSub", fontName="Helvetica-Oblique", fontSize=8, leading=11, textColor=INK_MUTED)
SEC_STYLE = ParagraphStyle("FinSec", fontName="Helvetica-Bold", fontSize=8.5, leading=12, textColor=INK_BLACK, spaceBefore=8, spaceAfter=4)
NOTE_STYLE = ParagraphStyle("FinNote", fontName="Helvetica-Oblique", fontSize=7.5, leading=10.5, textColor=INK_MUTED, spaceBefore=4)

def fin_table(data, col_widths, extra_styles=None):
    base = [
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
        ("ALIGN", (0, 0), (0, -1), "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 3.2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.2),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("LINEBELOW", (0, 0), (-1, 0), 1.0, RULE_DARK),
    ]
    if extra_styles:
        base.extend(extra_styles)
    t = Table(data, colWidths=col_widths)
    t.setStyle(TableStyle(base))
    return t

def build_income_statement_block(year_label, rev_d, rev_r, rev_prev, fuel_d, fuel_r, fuel_prev, carbon_adj):
    gp_d, gp_r, gp_p = rev_d - fuel_d, rev_r - fuel_r, rev_prev - fuel_prev
    sga_d, sga_r, sga_p = 31200, 31200 + carbon_adj, 28900
    ebitda_d, ebitda_r, ebitda_p = gp_d - sga_d, gp_r - sga_r, gp_p - sga_p
    dep = 11400
    ebit_d, ebit_r, ebit_p = ebitda_d - dep, ebitda_r - dep, ebitda_p - dep
    tax_d, tax_r, tax_p = round(ebit_d * 0.22), round(ebit_r * 0.22), round(ebit_p * 0.22)
    ni_d, ni_r, ni_p = ebit_d - tax_d, ebit_r - tax_r, ebit_p - tax_p
    fmt = lambda v: f"({abs(v):,})" if v < 0 else f"{v:,}"
    rows = [
        ["INCOME STATEMENT (IDR MILLIONS)", f"FY {year_label} (draft)", "Carbon Adj.", f"FY {year_label} (restated)", f"Prior FY"],
        ["Power & Steam Revenue", fmt(rev_d), "-", fmt(rev_r), fmt(rev_prev)],
        ["Direct Fuel & Coal Cost", fmt(-fuel_d), "-", fmt(-fuel_r), fmt(-fuel_prev)],
        ["Gross Profit", fmt(gp_d), "-", fmt(gp_r), fmt(gp_p)],
        ["Gross Margin %", f"{gp_d/rev_d*100:.1f}%", "", f"{gp_r/rev_r*100:.1f}%", f"{gp_p/rev_prev*100:.1f}%"],
        ["Plant O&M and Carbon Compliance SG&A", fmt(-sga_d), fmt(-carbon_adj), fmt(-sga_r), fmt(-sga_p)],
        ["EBITDA", fmt(ebitda_d), fmt(-carbon_adj), fmt(ebitda_r), fmt(ebitda_p)],
        ["Depreciation & Amortization", fmt(-dep), "-", fmt(-dep), fmt(-dep)],
        ["Operating Income (EBIT)", fmt(ebit_d), fmt(-carbon_adj), fmt(ebit_r), fmt(ebit_p)],
        ["Corporate Income Tax (22%)", fmt(-tax_d), fmt(round(carbon_adj * 0.22)), fmt(-tax_r), fmt(-tax_p)],
        ["Net Income", fmt(ni_d), fmt(-round(carbon_adj * 0.78)), fmt(ni_r), fmt(ni_p)],
    ]
    styles = [
        ("TEXTCOLOR", (1, 1), (1, 2), INPUT_GREEN),
        ("TEXTCOLOR", (4, 1), (4, 2), INPUT_GREEN),
        ("TEXTCOLOR", (2, 5), (2, 5), INPUT_GREEN),
        ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
        ("LINEABOVE", (1, 3), (-1, 3), 0.6, RULE_DARK),
        ("FONTNAME", (0, 6), (-1, 6), "Helvetica-Bold"),
        ("LINEABOVE", (1, 6), (-1, 6), 0.6, RULE_DARK),
        ("FONTNAME", (0, 8), (-1, 8), "Helvetica-Bold"),
        ("LINEABOVE", (1, 8), (-1, 8), 0.6, RULE_DARK),
        ("FONTNAME", (0, 10), (-1, 10), "Helvetica-Bold"),
        ("LINEABOVE", (1, 10), (-1, 10), 0.8, RULE_DARK),
        ("LINEBELOW", (1, 10), (-1, 10), 1.4, RULE_DARK),
    ]
    return fin_table(rows, [84 * mm, 36 * mm, 32 * mm, 42 * mm, 36 * mm], styles)

def build_covenants_block(is_2031: bool):
    if not is_2031:
        rows = [
            ["CAP-AND-TAX COVENANT TESTS (FY 2030)", "FY 2030 (draft)", "FY 2030 (restated)", "Pro Forma (+SPE-GRK)"],
            ["Total Scope 1 & 2 Emissions (tCO2e)", "38,420", "38,420", "38,420"],
            ["Assigned PTBAE-PU Cap Ceiling (tCO2e)", "39,500", "39,500", "39,500"],
            ["Cap Utilization Ratio (max 1.00x)", "0.97x", "0.97x", "0.97x"],
            ["Cap Compliance Test", "Pass", "Pass", "Pass"],
            ["Headroom Before Carbon Tax (tCO2e)", "1,080", "1,080", "1,080"],
            ["Intensity Ratio (tCO2e / MWh, max 0.911)", "0.892", "0.892", "0.892"],
            ["Intensity Benchmark Test", "Pass", "Pass", "Pass"],
        ]
        styles = [
            ("TEXTCOLOR", (1, 1), (-1, 2), INPUT_GREEN),
            ("BACKGROUND", (1, 3), (-1, 3), CREAM_BG),
            ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
            ("BACKGROUND", (1, 4), (-1, 4), PASS_BG),
            ("TEXTCOLOR", (1, 4), (-1, 4), PASS_TXT),
            ("BACKGROUND", (1, 7), (-1, 7), PASS_BG),
            ("TEXTCOLOR", (1, 7), (-1, 7), PASS_TXT),
        ]
        return fin_table(rows, [94 * mm, 44 * mm, 46 * mm, 46 * mm], styles)

    rows = [
        ["CAP-AND-TAX COVENANT TESTS (FY 2031)", "FY 2031 (draft)", "FY 2031 (restated)", "Uncovered (No Offset)", "Pro Forma (IDXCarbon)"],
        ["Total Scope 1 & 2 Emissions (tCO2e)", "43,650", "43,650", "43,650", "43,650"],
        ["Assigned PTBAE-PU Cap + Offset (tCO2e)", "39,500", "41,500", "39,500", "43,650"],
        ["Cap Utilization Ratio (max 1.00x)", "1.11x", "1.05x", "1.11x", "1.00x"],
        ["Cap Compliance Test (UU HPP)", "Fail", "Fail", "Fail", "Pass"],
        ["Headroom / (Deficit) tCO2e", "(4,150)", "(2,150)", "(4,150)", "0"],
        ["Carbon Tax Liability (IDR Millions)", "124.5", "64.5", "124.5", "0.0"],
        ["Intensity Ratio (tCO2e / MWh, max 0.911)", "0.971", "0.971", "0.971", "0.924"],
        ["Intensity Benchmark Test", "Fail", "Fail", "Fail", "Pass"],
    ]
    styles = [
        ("TEXTCOLOR", (1, 1), (-1, 2), INPUT_GREEN),
        ("BACKGROUND", (1, 3), (-1, 3), CREAM_BG),
        ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
        ("BACKGROUND", (1, 4), (3, 4), FAIL_BG),
        ("TEXTCOLOR", (1, 4), (3, 4), FAIL_TXT),
        ("BACKGROUND", (4, 4), (4, 4), PASS_BG),
        ("TEXTCOLOR", (4, 4), (4, 4), PASS_TXT),
        ("BACKGROUND", (1, 8), (3, 8), FAIL_BG),
        ("TEXTCOLOR", (1, 8), (3, 8), FAIL_TXT),
        ("BACKGROUND", (4, 8), (4, 8), PASS_BG),
        ("TEXTCOLOR", (4, 8), (4, 8), PASS_TXT),
    ]
    return fin_table(rows, [82 * mm, 34 * mm, 38 * mm, 38 * mm, 38 * mm], styles)

def build_unit_mix_block(is_2031: bool):
    rows = [
        ["PLANT SEGMENT MIX & INTENSITY VARIANCE", "Unit A 2030A", "Unit B 2030A", "Unit A 2031A", "Unit B 2031A"],
        ["Gross Power Generation (MWh)", "31,200", "11,850", "33,400", "11,560"],
        ["Direct Coal / Biomass Fuel Cost (IDR M)", "81,400", "25,700", "94,200", "27,650"],
        ["Emission Intensity (tCO2e / MWh)", "0.985", "0.649", "1.073", "0.676"],
        ["Fuel Cost per MWh (IDR M)", "2.61", "2.17", "2.82", "2.39"],
        ["Unit Contribution Margin %", "39.8%", "44.5%", "37.2%", "42.9%"],
    ] if is_2031 else [
        ["PLANT SEGMENT MIX (FY 2030 BASELINE)", "Unit A (Coal)", "Unit B (Co-Fire)", "Combined Total"],
        ["Gross Power Generation (MWh)", "31,200", "11,850", "43,050"],
        ["Share of Total Output %", "72.5%", "27.5%", "100.0%"],
        ["Scope 1 & 2 Emissions (tCO2e)", "30,732", "7,688", "38,420"],
        ["Emission Intensity (tCO2e / MWh)", "0.985", "0.649", "0.892"],
        ["Unit Contribution Margin %", "39.8%", "44.5%", "41.1%"],
    ]
    styles = [
        ("TEXTCOLOR", (1, 1), (-1, 2), INPUT_GREEN),
        ("BACKGROUND", (1, 3), (-1, 3), YELLOW_BG),
        ("BACKGROUND", (1, 5), (-1, 5), LIME_BG),
        ("FONTNAME", (0, 5), (-1, 5), "Helvetica-Bold"),
    ]
    widths = [86 * mm, 36 * mm, 36 * mm, 36 * mm, 36 * mm] if is_2031 else [94 * mm, 45 * mm, 45 * mm, 46 * mm]
    return fin_table(rows, widths, styles)

def build_valuation_2031_block():
    rows = [
        ["CARBON OFFSET STRATEGY: NPV & SENSITIVITY", "2030A", "2031A", "2032F", "2033F", "2034F", "2035F", "2036F", "2037F"],
        ["Projected Excess Above Cap (tCO2e)", "0", "2,150", "2,400", "2,650", "2,100", "1,650", "1,100", "650"],
        ["Direct Carbon Tax @ Rp 30k/t (IDR M)", "0.0", "64.5", "72.0", "79.5", "63.0", "49.5", "33.0", "19.5"],
        ["IDXCarbon SPE-GRK @ Rp 24.5k/t (IDR M)", "0.0", "52.7", "58.8", "64.9", "51.5", "40.4", "27.0", "15.9"],
        ["Annual Cash Savings vs. Tax (IDR M)", "0.0", "11.8", "13.2", "14.6", "11.5", "9.1", "6.0", "3.6"],
    ]
    styles = [
        ("TEXTCOLOR", (1, 1), (-1, 1), INPUT_GREEN),
        ("BACKGROUND", (2, 4), (-1, 4), CYAN_BG),
        ("FONTNAME", (0, 4), (-1, 4), "Helvetica-Bold"),
        ("LINEBELOW", (1, 4), (-1, 4), 1.4, RULE_DARK),
    ]
    return fin_table(rows, [78 * mm] + [19 * mm] * 8, styles)

def build_offset_floor_table():
    rows = [
        ["OFFSET BUFFER POLICY (FY 2031)", "1.00x Cap", "1.05x Cap", "1.10x Cap", "1.15x Cap"],
        ["Required SPE-GRK Credits (tCO2e)", "2,150", "4,125", "6,100", "8,075"],
        ["Estimated IDXCarbon Cash Outlay (IDR M)", "52.7", "101.1", "149.5", "197.8"],
        ["Tax Exposure After Settlement (IDR M)", "0.0", "0.0", "0.0", "0.0"],
        ["Compliance Buffer Above Breach (tCO2e)", "0", "1,975", "3,950", "5,925"],
    ]
    styles = [
        ("TEXTCOLOR", (1, 1), (-1, 2), INPUT_GREEN),
        ("BACKGROUND", (1, 1), (1, 4), CREAM_BG),
        ("FONTNAME", (0, 2), (-1, 2), "Helvetica-Bold"),
    ]
    return fin_table(rows, [86 * mm, 36 * mm, 36 * mm, 36 * mm, 36 * mm], styles)

def generate_pdf(path: str, is_2031: bool):
    doc = SimpleDocTemplate(path, pagesize=landscape(A4), leftMargin=22 * mm, rightMargin=22 * mm, topMargin=16 * mm, bottomMargin=14 * mm)
    story = []
    if not is_2031:
        story += [
            Paragraph("PT NUSANTARA ENERGI SENTOSA | FY 2030 CARBON FINANCE REPORT (FORMAT A)", TITLE_STYLE),
            Paragraph("All monetary figures in IDR Millions unless stated | Reporting Period: Jan-Dec 2030 | Page 1: Restated Income Statement", SUB_STYLE),
            Spacer(1, 8),
            build_income_statement_block("2030", 184500, 184500, 171200, 107100, 107100, 99400, 0),
            Paragraph("Reading: FY 2030 closed cleanly under the 39,500 tCO2e PTBAE-PU ceiling (38,420 tCO2e actual), requiring zero carbon tax restatement.", NOTE_STYLE),
            PageBreak(),
            Paragraph("PT NUSANTARA ENERGI SENTOSA | FY 2030 CAP-AND-TAX COVENANTS", TITLE_STYLE),
            Paragraph("Page 2: Compliance Covenant Tests under UU No. 7/2021 and Permen ESDM 16/2022", SUB_STYLE),
            Spacer(1, 8),
            build_covenants_block(False),
            Paragraph("Reading: Both cap utilization (0.97x) and intensity (0.892 tCO2e/MWh) pass with 1,080 tCO2e headroom.", NOTE_STYLE),
            PageBreak(),
            Paragraph("PT NUSANTARA ENERGI SENTOSA | FY 2030 PLANT SEGMENT MIX", TITLE_STYLE),
            Paragraph("Page 3: Unit A (Coal Steam) vs. Unit B (Biomass Co-Firing) Baseline Intensity", SUB_STYLE),
            Spacer(1, 8),
            build_unit_mix_block(False),
            Paragraph("Reading: Unit B co-firing delivered 34% lower emission intensity than Unit A, anchoring the 2030 baseline.", NOTE_STYLE),
        ]
    else:
        story += [
            Paragraph("PT NUSANTARA ENERGI SENTOSA | FY 2031 CARBON AUDIT & RESTATEMENT (FORMAT B)", TITLE_STYLE),
            Paragraph("All monetary figures in IDR Millions unless stated | Reporting Period: Jan-Dec 2031 | Page 1: Covenant Tests & Offset Liquidity Floor", SUB_STYLE),
            Spacer(1, 8),
            build_covenants_block(True),
            Paragraph("Reading: Cap utilization breaches 1.00x (1.05x after 2,000 t SPE-GRK). Purchasing 2,150 t additional SPE-GRK on IDXCarbon restores a Pass and avoids Rp 64.5M tax.", NOTE_STYLE),
            Spacer(1, 10),
            Paragraph("B. OFFSET LIQUIDITY SENSITIVITY AT EACH COMPLIANCE FLOOR (FY 2031)", SEC_STYLE),
            build_offset_floor_table(),
            PageBreak(),
            Paragraph("PT NUSANTARA ENERGI SENTOSA | MULTI-YEAR CARBON VALUATION & IRR (2030A-2037F)", TITLE_STYLE),
            Paragraph("Page 2: 8-Year Carbon Tax vs. IDXCarbon SPE-GRK Strategy Sensitivity (NPV: Rp 54.2M | IRR: 14.8% | Break-even: Rp 24,500/t)", SUB_STYLE),
            Spacer(1, 8),
            build_valuation_2031_block(),
            Paragraph("Reading: Cumulative 2031-2037 savings from structured SPE-GRK procurement total Rp 69.8M (NPV Rp 54.2M at 9.5% WACC, IRR 14.8%).", NOTE_STYLE),
            PageBreak(),
            Paragraph("PT NUSANTARA ENERGI SENTOSA | RESTATED INCOME STATEMENT & UNIT VARIANCE (FY 2031 vs. FY 2030)", TITLE_STYLE),
            Paragraph("Page 3: Reconciled Financial Impact & Plant Segment Emission Drift (Note: Reordered vs. FY 2030 Format A)", SUB_STYLE),
            Spacer(1, 8),
            build_income_statement_block("2031", 206200, 206200, 184500, 121850, 121850, 107100, 65),
            Spacer(1, 8),
            build_unit_mix_block(True),
            Paragraph("Reading: Unit A heat-rate drifted +8.9% YoY (0.985 -> 1.073 tCO2e/MWh), driving 68% of the 5,230 tCO2e emission jump despite higher revenue.", NOTE_STYLE),
        ]
    doc.build(story)

if __name__ == "__main__":
    os.makedirs("d:/ssca/storage/uploads", exist_ok=True)
    os.makedirs("d:/ssca/storage/artifacts", exist_ok=True)
    p2030 = "d:/ssca/storage/uploads/PT_Nusantara_Carbon_Finance_2030.pdf"
    p2031 = "d:/ssca/storage/uploads/PT_Nusantara_Carbon_Audit_2031.pdf"
    generate_pdf(p2030, is_2031=False)
    generate_pdf(p2031, is_2031=True)
    shutil.copyfile(p2031, "d:/ssca/storage/artifacts/art_nusantara_2031.pdf")
    print("Generated:", p2030)
    print("Generated:", p2031)
    print("Copied artifact: d:/ssca/storage/artifacts/art_nusantara_2031.pdf")
