import React from 'react';
import {
  FileSpreadsheet,
  FileText,
  Receipt,
  Cpu,
  Database,
  Globe,
  Gauge,
  Truck,
  MessageSquare,
  Mail,
  Webhook,
  Building2,
  Calculator,
  CheckCircle2,
  ScanLine,
} from 'lucide-react';

export interface AutomationRun {
  id: string;
  name: string;
  status: string;
  totalFiles: number;
  processedFiles: number;
  anomaliesFound: number;
  totalTco2EAdded: number;
  createdAt: string;
}

export interface ToolDef {
  id: string;
  name: string;
  category:
    | 'Spreadsheets & Docs'
    | 'Accounting & ERP'
    | 'Carbon & Registries'
    | 'OCR, Metering & Fleet'
    | 'Messaging & Output';
  role: string;
  icon: React.FC<{ className?: string }>;
}

export const TOOL_CATALOG: ToolDef[] = [
  { id: 'excel', name: 'Microsoft Excel', category: 'Spreadsheets & Docs', role: 'Multi-sheet fuel, CEMS & production MRV parser', icon: FileSpreadsheet },
  { id: 'google_sheets', name: 'Google Sheets', category: 'Spreadsheets & Docs', role: 'Live cloud spreadsheet sync & emission tables', icon: FileSpreadsheet },
  { id: 'google_docs', name: 'Google Docs', category: 'Spreadsheets & Docs', role: 'Draft MRV compliance narrative export', icon: FileText },
  { id: 'google_drive', name: 'Google Drive', category: 'Spreadsheets & Docs', role: 'Watch folder for incoming corporate MRV files', icon: Database },
  { id: 'onedrive', name: 'OneDrive / SharePoint', category: 'Spreadsheets & Docs', role: 'Enterprise invoice & utility bill archive', icon: Database },
  { id: 'airtable', name: 'Airtable', category: 'Spreadsheets & Docs', role: 'Structured coal supplier & lab NCV certificate base', icon: Database },
  { id: 'notion', name: 'Notion', category: 'Spreadsheets & Docs', role: 'Internal carbon tax compliance wiki sync', icon: FileText },

  { id: 'mekari_jurnal', name: 'Mekari Jurnal', category: 'Accounting & ERP', role: 'Indonesian corporate accounting & fuel spend feed', icon: Building2 },
  { id: 'accurate', name: 'Accurate Online', category: 'Accounting & ERP', role: 'Indonesian ledger & coal purchase invoice sync', icon: Building2 },
  { id: 'xero', name: 'Xero Accounting', category: 'Accounting & ERP', role: 'Corporate general ledger & utility bill sync', icon: Receipt },
  { id: 'quickbooks', name: 'QuickBooks Online', category: 'Accounting & ERP', role: 'Expense & fuel procurement carbon tracking', icon: Receipt },
  { id: 'sap_green', name: 'SAP Green Ledger', category: 'Accounting & ERP', role: 'Enterprise financial & carbon ERP sync', icon: Building2 },
  { id: 'odoo', name: 'Odoo ERP', category: 'Accounting & ERP', role: 'Open-source procurement & inventory feed', icon: Building2 },
  { id: 'zoho_books', name: 'Zoho Books', category: 'Accounting & ERP', role: 'Automated corporate invoice & vendor ledger', icon: Receipt },
  { id: 'apideck', name: 'Apideck Unified API', category: 'Accounting & ERP', role: 'Single bridge across 20+ accounting ERPs', icon: Webhook },

  { id: 'mindspore', name: 'MindSpore Brain', category: 'Carbon & Registries', role: 'Local MRV classifier & linearity anomaly autoencoder', icon: Cpu },
  { id: 'carbon_engine', name: 'Cap-and-Tax Engine', category: 'Carbon & Registries', role: 'UU HPP Rp 30,000/tCO2e & PTBAE-PU cap calculator', icon: Calculator },
  { id: 'idxcarbon', name: 'IDXCarbon (BEI)', category: 'Carbon & Registries', role: 'PTBAE-PU & SPE-GRK offset certificate verification', icon: CheckCircle2 },
  { id: 'apple_gatrik', name: 'ESDM APPLE-Gatrik', category: 'Carbon & Registries', role: 'Power plant emission cap & generation MRV sync', icon: CheckCircle2 },
  { id: 'srn_ppi', name: 'KLHK SRN PPI', category: 'Carbon & Registries', role: 'National carbon registry & double-counting check', icon: CheckCircle2 },
  { id: 'cems_telemetry', name: 'CEMS Stack Telemetry', category: 'OCR, Metering & Fleet', role: 'Continuous Emission Monitoring log ingestion', icon: Gauge },
  { id: 'siinas', name: 'Kemenperin SIINas', category: 'Carbon & Registries', role: 'Tier 2 industrial energy & emission export', icon: CheckCircle2 },
  { id: 'ojk_idx', name: 'OJK POJK 14/2023', category: 'Carbon & Registries', role: 'Carbon exchange compliance & disclosure pack', icon: CheckCircle2 },

  { id: 'rapidocr', name: 'RapidOCR (ONNX)', category: 'OCR, Metering & Fleet', role: 'Scanned receipt & invoice text extraction', icon: ScanLine },
  { id: 'pln_meter', name: 'PLN Smart Meter', category: 'OCR, Metering & Fleet', role: 'Automated Scope 2 kWh utility telemetry', icon: Gauge },
  { id: 'weighbridge', name: 'Coal Weighbridge Sensor', category: 'OCR, Metering & Fleet', role: 'Real-time coal intake mass telemetry feed', icon: Gauge },
  { id: 'fleet_gps', name: 'Fleet GPS Telematics', category: 'OCR, Metering & Fleet', role: 'Haulage ton-km & diesel fuel tracking', icon: Truck },

  { id: 'whatsapp', name: 'WhatsApp Business', category: 'Messaging & Output', role: 'Ingest field receipts & send anomaly alerts', icon: MessageSquare },
  { id: 'gmail', name: 'Gmail / SMTP', category: 'Messaging & Output', role: 'Auto-fetch PDF invoices & dispatch summaries', icon: Mail },
  { id: 'slack', name: 'Slack / Teams', category: 'Messaging & Output', role: 'Real-time ESG audit & anomaly notifications', icon: MessageSquare },
  { id: 'webhook', name: 'Custom Webhook', category: 'Messaging & Output', role: 'Push verified JSON ledger to external systems', icon: Webhook },
];

export const TOOL_CATEGORIES = [
  'ALL',
  'Spreadsheets & Docs',
  'Accounting & ERP',
  'Carbon & Registries',
  'OCR, Metering & Fleet',
  'Messaging & Output',
] as const;
