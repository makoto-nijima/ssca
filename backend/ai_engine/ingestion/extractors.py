import csv
import os
import zipfile
import xml.etree.ElementTree as ET
from typing import List, Tuple

import openpyxl
import pdfplumber
from pypdf import PdfReader

_ocr_engine = None

def _get_ocr():
    global _ocr_engine
    if _ocr_engine is None:
        from rapidocr_onnxruntime import RapidOCR
        _ocr_engine = RapidOCR()
    return _ocr_engine

def extract_text_from_file(file_path: str) -> Tuple[str, str]:
    ext = os.path.splitext(file_path)[1].lower()
    if ext in {".png", ".jpg", ".jpeg", ".bmp", ".webp", ".tiff"}:
        ocr = _get_ocr()
        result, _ = ocr(file_path)
        text = "\n".join([line[1] for line in (result or [])])
        return text, "image"

    if ext == ".pdf":
        chunks: List[str] = []
        try:
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    t = page.extract_text() or ""
                    if t.strip():
                        chunks.append(t)
                    for table in page.extract_tables() or []:
                        for row in table:
                            cleaned = [str(c).strip() for c in row if c is not None]
                            if cleaned:
                                chunks.append(" | ".join(cleaned))
        except Exception:
            reader = PdfReader(file_path)
            for page in reader.pages:
                chunks.append(page.extract_text() or "")
        return "\n".join(chunks), "pdf"

    if ext in {".xlsx", ".xlsm"}:
        wb = openpyxl.load_workbook(file_path, data_only=True)
        lines: List[str] = []
        for sheet in wb.sheetnames:
            ws = wb[sheet]
            lines.append(f"[Sheet: {sheet}]")
            for row in ws.iter_rows(values_only=True):
                vals = [str(v).strip() for v in row if v is not None and str(v).strip()]
                if vals:
                    lines.append(" | ".join(vals))
        return "\n".join(lines), "excel"

    if ext == ".csv":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            reader = csv.reader(f)
            return "\n".join([" | ".join(r) for r in reader if any(r)]), "csv"

    if ext == ".docx":
        try:
            with zipfile.ZipFile(file_path) as zf:
                xml_bytes = zf.read("word/document.xml")
            root = ET.fromstring(xml_bytes)
            paragraphs = []
            for p in root.iter():
                if p.tag.endswith("}p"):
                    texts = [t.text for t in p.iter() if t.tag.endswith("}t") and t.text]
                    if texts:
                        paragraphs.append("".join(texts))
            return "\n".join(paragraphs), "docx"
        except Exception:
            pass

    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read(), "text"
