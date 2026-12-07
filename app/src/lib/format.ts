export type Row = { id: string; createdTime: string; [field: string]: any };
export type Item = { name: string; qty: number; price: number };

const ILS = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' });
export const ils = (n: unknown) => (n == null || n === '' ? '' : ILS.format(Number(n)));
export const date = (s?: string) => (s ? new Date(s).toLocaleDateString('en-GB', { timeZone: 'Asia/Jerusalem' }) : '');
export const hm = (s?: string) =>
  s ? new Date(s).toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
export const hrs = (n: number) => (Math.round(n * 100) / 100).toLocaleString('he-IL');
export const ym = (s: string | Date) => { const d = new Date(s); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
export const monthLabel = (m: string) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo - 1, 1).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }); };
export const newest = (a: Row, b: Row) => String(b.IssueDate || b.OrderDate || b.createdTime).localeCompare(String(a.IssueDate || a.OrderDate || a.createdTime));

/** Items is JSON text in Airtable: [{name, qty, price}], price per unit incl. VAT. Bad JSON → []. */
export function parseItems(v: unknown): Item[] {
  if (Array.isArray(v)) return v;
  try { const a = JSON.parse(String(v ?? '')); return Array.isArray(a) ? a : []; } catch { return []; }
}

export const VAT = 0.18;
export const money2 = (n: number) => Math.round(n * 100) / 100;
/** Same math as WF1: prices include VAT. total = Σ qty×price, vat = total×18/118, amount = total − vat. */
export function totals(items: Item[]) {
  const total = money2(items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0));
  const vat = money2(total * VAT / (1 + VAT));
  return { amount: money2(total - vat), vat, total };
}

export const STATUS: Record<string, [string, 'ok' | 'warn' | 'bad' | 'info' | 'off']> = {
  Queued: ['בתור להפקה', 'info'], Validated: ['אומתה', 'info'], Issued: ['הופקה', 'ok'], Error: ['שגיאה', 'bad'],
  New: ['חדש', 'info'], Duplicate: ['כפול', 'off'], Contacted: ['נשלח מייל', 'warn'], Replied: ['ענה', 'ok'],
  Open: ['פתוחה', 'warn'], Done: ['בוצעה', 'ok'], Resolved: ['טופלה', 'ok'],
  Paid: ['שולמה', 'info'], Invoiced: ['הופקה חשבונית', 'ok'], Cancelled: ['בוטלה', 'off'],
};
export const DOC_TYPE: Record<string, string> = { TaxInvoice: 'חשבונית מס', TaxInvoiceReceipt: 'חשבונית מס-קבלה' };
