// Demo mode: no access key → realistic sample data that lives only in this browser tab.
import { totals, type Item, type Row } from './format';

const at = (mAgo: number, day: number, hour = 10) => {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - mAgo); d.setDate(Math.min(day, 28)); d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const day = (iso: string) => iso.slice(0, 10);
const rec = (p: string, rows: any[][], keys: string[]): Row[] =>
  rows.map((r, i) => ({ id: p + i, createdTime: at(r[0], r[1]), ...Object.fromEntries(keys.map((k, j) => [k, r[j + 2]])) }));

const PRODUCTS = rec('demoP', [
  [5, 1, 'iPhone 16 128GB', 'סמארטפונים', 3990, true, 'מסך 6.1, מצלמה 48MP, אחריות יבואן רשמי'],
  [5, 1, 'Samsung Galaxy S25 128GB', 'סמארטפונים', 3490, true, 'מסך 6.2 AMOLED, Galaxy AI'],
  [5, 1, 'Lenovo IdeaPad Slim 5 14"', 'מחשבים ניידים', 3290, true, '16GB, SSD 512GB, משקל 1.4 ק״ג'],
  [5, 1, 'Apple iPad 11" Wi-Fi 128GB', 'טאבלטים', 1890, false, 'מסך Liquid Retina 11 אינץ׳'],
  [5, 1, 'Sony WH-1000XM5', 'אודיו', 1290, true, 'אוזניות קשת עם סינון רעשים'],
  [5, 1, 'JBL Tune Buds 2', 'אודיו', 349, true, 'אוזניות אלחוטיות עם ביטול רעשים'],
  [5, 1, 'Apple Watch SE 44mm', 'מכשירים לבישים', 1190, true, 'GPS, מעקב כושר ושינה'],
  [5, 1, 'TP-Link Deco X50 (2 יחידות)', 'ציוד רשת', 749, true, 'מערכת Mesh Wi-Fi 6 לבית'],
  [5, 1, 'Anker מטען 65W USB-C', 'אביזרים', 189, true, 'מטען GaN קומפקטי, 2 יציאות'],
  [5, 1, 'PlayStation 5 Slim', 'גיימינג', 2290, false, 'כונן דיסקים, 1TB'],
], ['Name', 'Category', 'Price', 'InStock', 'Description']);

const CUSTOMERS = rec('demoC', [
  [6, 1, 'שגיא אדריכלים בע"מ', 'CUST-101', 'office@sagi-arch.co.il', '03-6201234', '514233871', 'תל אביב'],
  [6, 2, 'מרפאת שיניים לוי', 'CUST-102', 'clinic@levi-dent.co.il', '04-8123456', '036123475', 'חיפה'],
  [6, 3, 'סטודיו ברק', 'CUST-103', 'hello@barak.studio', '052-7712345', '', 'ירושלים'],
  [6, 4, 'מזרחי שיווק', 'CUST-104', 'avi@mizrahi.co.il', '054-3321987', '515998720', 'ראשון לציון'],
  [6, 5, 'נועה פרץ', 'CUST-105', 'noa.peretz@gmail.com', '050-1234567', '', 'באר שבע'],
  [6, 6, 'חדד דיגיטל', 'CUST-106', 'omer@hadad.dev', '053-9876543', '516004418', 'נתניה'],
], ['Name', 'CustomerId', 'Email', 'Phone', 'BusinessId', 'City']);
const nameOf = (id: string) => CUSTOMERS.find(c => c.CustomerId === id)?.Name ?? '';

// [monthsAgo, day, customer, [[productIndex, qty]...], status]
const SALES: [number, number, string, [number, number][], string][] = [
  [5, 4, 'CUST-101', [[0, 1], [6, 1]], 'Issued'], [5, 19, 'CUST-104', [[2, 1], [3, 1]], 'Issued'],
  [4, 7, 'CUST-102', [[0, 1]], 'Issued'], [4, 22, 'CUST-101', [[1, 2], [5, 2]], 'Issued'],
  [3, 3, 'CUST-103', [[0, 1], [4, 1], [6, 1]], 'Issued'], [3, 15, 'CUST-106', [[4, 2]], 'Issued'],
  [2, 6, 'CUST-102', [[2, 2], [3, 1]], 'Issued'], [2, 14, 'CUST-105', [[0, 1]], 'Issued'], [2, 27, 'CUST-104', [[6, 3]], 'Issued'],
  [1, 9, 'CUST-101', [[0, 2], [5, 2]], 'Issued'], [1, 23, 'CUST-103', [[1, 1], [4, 1]], 'Issued'],
  [0, 1, 'CUST-106', [[3, 1], [6, 1]], 'Issued'], [0, 2, 'CUST-105', [[4, 1]], 'Queued'],
];
const items = (lines: [number, number][]): Item[] => lines.map(([p, qty]) => ({ name: PRODUCTS[p].Name, qty, price: PRODUCTS[p].Price }));

const ORDERS: Row[] = SALES.map(([m, d, c, lines, s], i) => {
  const it = items(lines);
  return { id: 'demoO' + i, createdTime: at(m, d, 9), OrderNumber: 'ORD-' + String(i + 1).padStart(4, '0'), CustomerId: c,
    Items: JSON.stringify(it), Amount: totals(it).amount, Status: s === 'Issued' ? 'Invoiced' : 'Paid', OrderDate: day(at(m, d, 9)) };
});
ORDERS.push({ id: 'demoOnew', createdTime: at(0, 2, 15), OrderNumber: 'ORD-0014', CustomerId: 'CUST-102',
  Items: JSON.stringify(items([[1, 1]])), Amount: totals(items([[1, 1]])).amount, Status: 'New', OrderDate: day(at(0, 2, 15)) });

let invSeq = 0;
const INVOICES: Row[] = SALES.map(([m, d, c, lines, s], i) => {
  const it = items(lines), t = totals(it), issued = s === 'Issued';
  return { id: 'demoI' + i, createdTime: at(m, d, 10), CustomerId: c, CustomerName: nameOf(c), OrderNumber: ORDERS[i].OrderNumber,
    Items: JSON.stringify(it), IssueDate: day(at(m, d, 10)), DocType: 'TaxInvoiceReceipt', Paid: true, Status: s,
    ...(issued ? { InvoiceNumber: 'INV-' + String(++invSeq).padStart(5, '0'), Amount: t.amount, VatAmount: t.vat, Total: t.total, PdfUrl: '#demo-pdf' } : { Amount: t.amount }) };
});
INVOICES.push({ id: 'demoIerr', createdTime: at(0, 2, 11), CustomerId: 'CUST-999', Items: '[{"name":"שירות התקנה","qty":1,"price":-50}]',
  IssueDate: day(at(0, 2, 11)), DocType: 'TaxInvoice', Status: 'Error' });

function attendance() {
  const emps: [string, string, string, number][] = [['אורי כהן', '1000000001', 'מוכר', 42], ['שירה לוי', '1000000002', 'מחסן ומשלוחים', 38], ['אלון דהן', '1000000003', 'טכנאי', 55]];
  const Attendance: Row[] = [];
  emps.forEach(([name, chat], k) => [1, 0].forEach(mAgo => {
    const days = mAgo ? 14 : Math.min(new Date().getDate() - 1, 4);
    for (let d = 1; d <= days; d++) {
      const inT = new Date(); inT.setDate(1); inT.setMonth(inT.getMonth() - mAgo); inT.setDate(d + (d > 5 ? 2 : 0)); inT.setHours(7 + k, (d * 7) % 30, 0, 0);
      const h = 7 + ((d * (k + 2)) % 5) * 0.5 + (d % (k + 2) ? 0 : k * 0.5), outT = new Date(inT.getTime() + h * 36e5);
      Attendance.push({ id: `demoA${k}-${mAgo}-${d}`, createdTime: inT.toISOString(), Employee: name, ChatId: chat, ClockIn: inT.toISOString(), ClockOut: outT.toISOString(), Hours: h });
    }
  }));
  const now = new Date(); now.setHours(now.getHours() - 3);
  Attendance.push({ id: 'demoAopen', createdTime: now.toISOString(), Employee: 'אלון דהן', ChatId: '1000000003', ClockIn: now.toISOString() });
  return { Attendance, Employees: emps.map(([Name, ChatId, Role, HourlyRate], i) => ({ id: 'demoEmp' + i, createdTime: '', Name, ChatId, Role, HourlyRate, Active: true })) };
}

export const DEMO: Record<string, Row[]> = {
  Invoices: INVOICES, Orders: ORDERS, Customers: CUSTOMERS, Products: PRODUCTS,
  Leads: rec('demoL', [[1, 3, 'רונית שגיא', 'ronit@sagi.co.il', 'שגיא אדריכלים', 'Replied'], [1, 12, 'אבי מזרחי', 'avi@mizrahi.co.il', 'מזרחי שיווק', 'Contacted'],
    [0, 1, 'מיכל ברק', 'michal@barak.co.il', 'ברק סטודיו', 'Contacted'], [0, 1, 'עומר חדד', 'omer@hadad.dev', 'חדד דיגיטל', 'New'],
    [0, 2, 'דנה אלון', 'dana@alon-law.co.il', 'אלון משרד עורכי דין', 'New'], [0, 2, 'מיכל ברק', 'Michal@Barak.co.il', '', 'Duplicate']], ['Name', 'Email', 'Company', 'Status']),
  Tasks: rec('demoT', [[0, 1, 'ליד חם: רונית שגיא (שגיא אדריכלים) ענתה למייל. הסוכן כבר שלח תשובה אוטומטית — להתקשר ולסגור עסקה', 'Open'],
    [0, 2, 'חשבונית ללקוח CUST-999 נדחתה: לקוח לא קיים ומחיר שלילי — לבדוק ולהזין מחדש', 'Open'], [1, 20, 'לחדש מלאי: מסך Dell 27 אינץ׳ אזל', 'Open'],
    [2, 8, 'לחזור לליד אבי מזרחי', 'Done']], ['Title', 'Status']),
  ErrorLog: rec('demoE', [[0, 1, 'WF8 — הפקת מסמך חשבונית', 'העלאת PDF לדרייב', 'The service was not able to process your request (503)', '', 'Open'],
    [1, 18, 'WF4b — סוכן מכירות: מענה AI', 'OpenAI Chat Model', 'Rate limit reached for requests', '', 'Resolved']], ['Workflow', 'Node', 'Message', 'ExecutionUrl', 'Status']),
  ...attendance(),
};

export function demoApi(b: any): any {
  const rows = DEMO[b.table];
  if (b.action === 'list') return { records: rows };
  if (b.action === 'update') { const r = rows.find(x => x.id === b.id); if (r) r.Status = b.table === 'ErrorLog' ? 'Resolved' : 'Done'; return { ok: true }; }
  if (b.action === 'create' && b.table === 'Invoices') {
    const f = b.fields, it: Item[] = f.Items, t = totals(it);
    const ok = CUSTOMERS.some(c => c.CustomerId === f.CustomerId) && it.length && it.every(i => i.qty > 0 && i.price > 0);
    rows.push({ id: 'demoN' + Date.now(), createdTime: new Date().toISOString(), CustomerId: f.CustomerId, CustomerName: nameOf(f.CustomerId),
      Items: JSON.stringify(it), IssueDate: f.IssueDate, DocType: f.Paid ? 'TaxInvoiceReceipt' : 'TaxInvoice', Paid: f.Paid,
      ...(ok ? { InvoiceNumber: 'INV-' + String(++invSeq).padStart(5, '0'), Amount: t.amount, VatAmount: t.vat, Total: t.total, Status: 'Issued', PdfUrl: '#demo-pdf' } : { Status: 'Error' }) });
    return { ok: true, queued: true, ahead: 0 };
  }
  if (b.action === 'create' && b.table === 'Leads') {
    const f = b.fields, dup = rows.some(l => String(l.Email).toLowerCase() === String(f.Email).toLowerCase());
    rows.push({ id: 'demoN' + Date.now(), createdTime: new Date().toISOString(), ...f, Status: dup ? 'Duplicate' : 'New' });
    return { ok: true };
  }
  return { ok: true, reply: 'במצב הדגמה העוזר לא מחובר לנתונים. כדי לשאול את סוכן ה-AI על הנתונים האמיתיים, הזינו מפתח גישה (כפתור "מפתח גישה" בתפריט).' };
}
