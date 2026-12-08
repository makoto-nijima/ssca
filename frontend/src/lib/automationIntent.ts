export function detectAutomationTrigger(prompt: string): { matchedTools: string[] } | null {
  const low = prompt.toLowerCase();
  const isAutomationIntent =
    /(automate|automation|sync|spreadsheet|excel|google sheets|google docs|invoice|receipt|xero|quickbooks|mekari|jurnal|accurate|sap|climatiq|whatsapp|slack|webhook)/.test(
      low
    );
  if (!isAutomationIntent) return null;

  const toolKeywords: [string, string][] = [
    ['excel', 'excel'],
    ['google sheets', 'google_sheets'],
    ['google docs', 'google_docs'],
    ['google drive', 'google_drive'],
    ['mekari', 'mekari_jurnal'],
    ['jurnal', 'mekari_jurnal'],
    ['accurate', 'accurate'],
    ['xero', 'xero'],
    ['quickbooks', 'quickbooks'],
    ['sap', 'sap_green'],
    ['odoo', 'odoo'],
    ['climatiq', 'climatiq'],
    ['idxcarbon', 'idxcarbon'],
    ['spe-grk', 'idxcarbon'],
    ['apple-gatrik', 'apple_gatrik'],
    ['ptbae', 'apple_gatrik'],
    ['srn ppi', 'srn_ppi'],
    ['cems', 'cems_telemetry'],
    ['siinas', 'siinas'],
    ['whatsapp', 'whatsapp'],
    ['slack', 'slack'],
    ['gmail', 'gmail'],
    ['webhook', 'webhook'],
  ];

  const matchedTools = toolKeywords
    .filter(([kw]) => low.includes(kw))
    .map(([, id]) => id);
  return { matchedTools };
}
