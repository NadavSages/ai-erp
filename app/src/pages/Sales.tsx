import { useMemo, useState } from 'react';
import { Page } from '../components/Shell';
import { DataTable, Loading, Modal, StatusSelect, cDate, cMoney, cStatus, useFilter, Led } from '../components/ui';
import { api, refreshAll, useTables } from '../lib/api';
import { DOC_TYPE, date, ils, newest, parseItems, totals, type Item, type Row } from '../lib/format';

const itemsText = (r: Row) => parseItems(r.Items).map(i => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ');
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); // yyyy-mm-dd

function ItemsTable({ items }: { items: Item[] }) {
  const t = totals(items);
  return (
    <table className="items">
      <thead><tr><th>פריט</th><th>כמות</th><th>מחיר ליחידה כולל מע"מ</th><th>סה"כ כולל מע"מ</th></tr></thead>
      <tbody>{items.map((i, k) => <tr key={k}><td>{i.name}</td><td>{i.qty}</td><td>{ils(i.price)}</td><td>{ils(i.qty * i.price)}</td></tr>)}</tbody>
      <tfoot>
        <tr><td colSpan={3}>סכום לפני מע"מ</td><td>{ils(t.amount)}</td></tr>
        <tr><td colSpan={3}>מע"מ 18%</td><td>{ils(t.vat)}</td></tr>
        <tr className="sum"><td colSpan={3}>לתשלום</td><td>{ils(t.total)}</td></tr>
      </tfoot>
    </table>
  );
}

// ---------------- customers ----------------
export function Customers() {
  const { data, error, loading } = useTables('Customers', 'Orders', 'Invoices');
  const [q, setQ] = useState(''), [sel, setSel] = useState<Row | null>(null);
  const stats = useMemo(() => {
    const m: Record<string, { orders: number; revenue: number }> = {};
    data?.Orders.forEach(o => { (m[o.CustomerId] ??= { orders: 0, revenue: 0 }).orders++; });
    data?.Invoices.filter(i => i.Status === 'Issued').forEach(i => { (m[i.CustomerId] ??= { orders: 0, revenue: 0 }).revenue += Number(i.Total) || 0; });
    return m;
  }, [data]);
  const rows = useFilter(data?.Customers, q, '', ['Name', 'CustomerId', 'Email', 'City', 'Phone']).sort((a, b) => String(a.CustomerId).localeCompare(String(b.CustomerId)));
  return (
    <Page title="לקוחות" sub="מזהה הלקוח (CUST-xxx) מחבר בין הזמנות, חשבוניות ובוט השירות"
      actions={<input type="search" placeholder="חיפוש" aria-label="חיפוש לקוח" value={q} onChange={e => setQ(e.target.value)} />}>
      <Loading error={error} loading={loading} />
      {data && <DataTable rows={rows} onRow={setSel} cols={[
        { key: 'CustomerId', label: 'מזהה' }, { key: 'Name', label: 'שם' }, { key: 'City', label: 'עיר' },
        { key: 'Email', label: 'אימייל', render: r => <span dir="ltr">{r.Email}</span> },
        { key: 'BusinessId', label: 'ח.פ / ע.מ', render: r => r.BusinessId || 'פרטי' },
        { key: 'orders', label: 'הזמנות', render: r => stats[r.CustomerId]?.orders ?? 0 },
        { key: 'revenue', label: 'הכנסות', money: true, render: r => ils(stats[r.CustomerId]?.revenue ?? 0) }]} />}
      <Modal open={!!sel} onClose={() => setSel(null)} wide>
        {sel && data && <>
          <h3>{sel.Name} <span className="dim">{sel.CustomerId}</span></h3>
          <p><span dir="ltr">{sel.Email}</span> · <span dir="ltr">{sel.Phone}</span> · {sel.City}{sel.BusinessId && ` · ח.פ ${sel.BusinessId}`}</p>
          <h4>הזמנות</h4>
          <DataTable rows={data.Orders.filter(o => o.CustomerId === sel.CustomerId).sort(newest)} empty="אין הזמנות."
            cols={[{ key: 'OrderNumber', label: 'הזמנה' }, cDate('OrderDate'), { key: 'Items', label: 'פריטים', render: itemsText }, cMoney('Amount', 'לפני מע"מ'), cStatus]} />
          <h4>חשבוניות</h4>
          <DataTable rows={data.Invoices.filter(i => i.CustomerId === sel.CustomerId).sort(newest)} empty="אין חשבוניות."
            cols={[{ key: 'InvoiceNumber', label: 'מספר', render: r => r.InvoiceNumber || '—' }, cDate('IssueDate'), cMoney('Total', 'סה"כ'), cStatus, { key: 'PdfUrl', label: 'מסמך', render: Pdf }]} />
          <div className="row"><button className="btn" onClick={() => setSel(null)}>סגירה</button></div>
        </>}
      </Modal>
    </Page>
  );
}

const Pdf = (r: Row) => r.PdfUrl ? <a className="doc" href={r.PdfUrl} target="_blank" rel="noopener" onClick={e => { if (r.PdfUrl === '#demo-pdf') { e.preventDefault(); alert('במצב הדגמה אין מסמך אמיתי. בנתונים האמיתיים זה קישור ל-PDF בגוגל דרייב.'); } }}>PDF</a> : '';

// ---------------- orders ----------------
export function Orders() {
  const { data, error, loading } = useTables('Orders', 'Customers', 'Products');
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [sel, setSel] = useState<Row | null>(null), [inv, setInv] = useState<Row | null>(null);
  const name = (id: string) => data?.Customers.find(c => c.CustomerId === id)?.Name ?? id;
  const rows = useFilter(data?.Orders, q, st, ['OrderNumber', 'CustomerId', 'Items']).sort(newest);
  return (
    <Page title="הזמנות" sub="הזמנות מדף התשלום (WF19) ומהטלפון. הזמנה ששולמה מקבלת חשבונית מס-קבלה אוטומטית"
      actions={<>
        <input type="search" placeholder="חיפוש" aria-label="חיפוש הזמנה" value={q} onChange={e => setQ(e.target.value)} />
        {data && <StatusSelect rows={data.Orders} value={st} onChange={setSt} />}
      </>}>
      <Loading error={error} loading={loading} />
      {data && <DataTable rows={rows} onRow={setSel} cols={[
        { key: 'OrderNumber', label: 'הזמנה' }, cDate('OrderDate'), { key: 'CustomerId', label: 'לקוח', render: r => name(r.CustomerId) },
        { key: 'Items', label: 'פריטים', render: r => <span className="wrap">{itemsText(r)}</span> }, cMoney('Amount', 'לפני מע"מ'), cStatus]} />}
      <Modal open={!!sel} onClose={() => setSel(null)} wide>
        {sel && <>
          <h3>הזמנה {sel.OrderNumber} <Led s={sel.Status} /></h3>
          <p>{name(sel.CustomerId)} ({sel.CustomerId}) · {date(sel.OrderDate)}</p>
          <ItemsTable items={parseItems(sel.Items)} />
          <div className="row">
            {(sel.Status === 'New' || sel.Status === 'Paid') && <button className="btn primary" onClick={() => { setInv(sel); setSel(null); }}>הפקת חשבונית להזמנה</button>}
            <button className="btn" onClick={() => setSel(null)}>סגירה</button>
          </div>
        </>}
      </Modal>
      {data && <NewInvoice open={!!inv} onClose={() => setInv(null)} order={inv} customers={data.Customers} products={data.Products} />}
    </Page>
  );
}

// ---------------- invoices ----------------
export function Invoices() {
  const { data, error, loading } = useTables('Invoices', 'Customers', 'Products');
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [sel, setSel] = useState<Row | null>(null), [create, setCreate] = useState(false);
  const rows = useFilter(data?.Invoices, q, st, ['InvoiceNumber', 'CustomerId', 'CustomerName', 'OrderNumber']).sort(newest);
  return (
    <Page title="חשבוניות" sub="כל חשבונית עוברת תור → אימות ומספור (WF1) → מסמך PDF בדרייב ומייל ללקוח (WF8)"
      actions={<>
        <input type="search" placeholder="חיפוש" aria-label="חיפוש חשבונית" value={q} onChange={e => setQ(e.target.value)} />
        {data && <StatusSelect rows={data.Invoices} value={st} onChange={setSt} />}
        <button className="btn primary" onClick={() => setCreate(true)} disabled={!data}>חשבונית חדשה</button>
      </>}>
      <Loading error={error} loading={loading} />
      {data && <>
        <DataTable rows={rows} onRow={setSel} cols={[
          { key: 'InvoiceNumber', label: 'מספר', render: r => r.InvoiceNumber || '—' }, cDate('IssueDate'),
          { key: 'CustomerName', label: 'לקוח', render: r => r.CustomerName || r.CustomerId },
          { key: 'DocType', label: 'סוג', render: r => DOC_TYPE[r.DocType] ?? '' },
          cMoney('Amount', 'לפני מע"מ'), cMoney('VatAmount', 'מע"מ'), cMoney('Total', 'סה"כ'), cStatus, { key: 'PdfUrl', label: 'מסמך', render: Pdf }]} />
        <p className="count">מוצגות {rows.length} מתוך {data.Invoices.length} חשבוניות</p>
        <NewInvoice open={create} onClose={() => setCreate(false)} customers={data.Customers} products={data.Products} />
      </>}
      <Modal open={!!sel} onClose={() => setSel(null)} wide>
        {sel && <>
          <h3>{DOC_TYPE[sel.DocType] ?? 'חשבונית'} {sel.InvoiceNumber || ''} <Led s={sel.Status} /></h3>
          <p>{sel.CustomerName || sel.CustomerId} · {date(sel.IssueDate)}{sel.OrderNumber && ` · הזמנה ${sel.OrderNumber}`}</p>
          {sel.Status === 'Error' && <div className="msg-err">החשבונית נדחתה באימות (WF1) ולא קיבלה מספר. נפתחה משימת תיקון ברשימת המשימות.</div>}
          <ItemsTable items={parseItems(sel.Items)} />
          <div className="row">{sel.PdfUrl && Pdf(sel)}<button className="btn push" onClick={() => setSel(null)}>סגירה</button></div>
        </>}
      </Modal>
    </Page>
  );
}

function NewInvoice({ open, onClose, order, customers, products }: { open: boolean; onClose: () => void; order?: Row | null; customers: Row[]; products: Row[] }) {
  return <Modal open={open} onClose={onClose} wide>{open && <InvoiceForm onClose={onClose} order={order} customers={customers} products={products} />}</Modal>;
}

function InvoiceForm({ onClose, order, customers, products }: { onClose: () => void; order?: Row | null; customers: Row[]; products: Row[] }) {
  const [customer, setCustomer] = useState(order?.CustomerId ?? '');
  const [issueDate, setIssueDate] = useState(today());
  const [paid, setPaid] = useState(order ? order.Status === 'Paid' : false);
  const [lines, setLines] = useState<Item[]>(order ? parseItems(order.Items) : [{ name: '', qty: 1, price: 0 }]);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState('');
  const t = totals(lines);
  const set = (k: number, patch: Partial<Item>) => setLines(ls => ls.map((l, i) => (i === k ? { ...l, ...patch } : l)));
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const items = lines.filter(l => l.name);
    if (!items.length) return setErr('צריך לפחות פריט אחד.');
    setBusy(true);
    try {
      const r = await api({ action: 'create', table: 'Invoices', fields: { CustomerId: customer, IssueDate: issueDate, Paid: paid, Items: items,
        ...(order && { OrderNumber: order.OrderNumber, OrderId: order.id }) } });
      setDone(`החשבונית נכנסה לתור${r.ahead ? ` (${r.ahead} לפניה)` : ''}. המערכת תאמת אותה, תיתן מספר רץ, תפיק PDF ותשלח ללקוח במייל. הסטטוס יתעדכן תוך כמה שניות; לחצו "רענון" כדי לראות.`);
      refreshAll();
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  }
  if (done) return <><h3>נשלח להפקה</h3><div className="msg-ok">{done}</div><div className="row"><button className="btn primary" onClick={onClose}>סגירה</button></div></>;
  return (
    <form onSubmit={submit}>
      <h3>{order ? `חשבונית להזמנה ${order.OrderNumber}` : 'חשבונית חדשה'}</h3>
      <p>החשבונית נכנסת לתור ההפקה. האימות (לקוח קיים, פריטים, מחירים) והמספור נעשים בשרת, לא בדפדפן.</p>
      <div className="form-grid">
        <label>לקוח
          <select required value={customer} onChange={e => setCustomer(e.target.value)} disabled={!!order}>
            <option value="" disabled>בחירת לקוח</option>
            {customers.map(c => <option key={c.id} value={c.CustomerId}>{c.Name} ({c.CustomerId})</option>)}
          </select>
        </label>
        <label>תאריך<input type="date" required value={issueDate} onChange={e => setIssueDate(e.target.value)} /></label>
        <label className="inline"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} /> שולם (חשבונית מס-קבלה)</label>
      </div>
      <fieldset>
        <legend>פריטים <small>מחיר ליחידה כולל מע"מ</small></legend>
        {lines.map((l, k) => (
          <div className="line" key={k}>
            <select aria-label={`מוצר ${k + 1}`} value={l.name} onChange={e => { const p = products.find(x => x.Name === e.target.value); set(k, { name: e.target.value, price: p ? Number(p.Price) : l.price }); }}>
              <option value="">בחירת מוצר</option>
              {l.name && !products.some(p => p.Name === l.name) && <option value={l.name}>{l.name}</option>}
              {products.map(p => <option key={p.id} value={p.Name}>{p.Name}{p.InStock ? '' : ' (אזל)'}</option>)}
            </select>
            <input aria-label={`כמות ${k + 1}`} type="number" min={1} step={1} value={l.qty} onChange={e => set(k, { qty: Number(e.target.value) })} />
            <input aria-label={`מחיר ${k + 1}`} type="number" min={0.01} step={0.01} value={l.price} onChange={e => set(k, { price: Number(e.target.value) })} />
            <span className="money">{ils(l.qty * l.price)}</span>
            <button type="button" className="btn small" aria-label={`הסרת שורה ${k + 1}`} onClick={() => setLines(ls => ls.filter((_, i) => i !== k))} disabled={lines.length === 1}>הסרה</button>
          </div>
        ))}
        <button type="button" className="btn small" onClick={() => setLines(ls => [...ls, { name: '', qty: 1, price: 0 }])}>הוספת שורה</button>
      </fieldset>
      <p className="totals">לפני מע"מ {ils(t.amount)} · מע"מ {ils(t.vat)} · <b>לתשלום {ils(t.total)}</b></p>
      {err && <div className="msg-err" role="alert">{err}</div>}
      <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'שולח…' : 'שליחה להפקה'}</button><button type="button" className="btn" onClick={onClose}>ביטול</button></div>
    </form>
  );
}

// ---------------- leads: board by status ----------------
const STAGES: [string, string, string][] = [
  ['New', 'חדשים', 'נקלטו ונבדקו לכפילות (WF2). סוכן המכירות ישלח להם מייל'],
  ['Contacted', 'נשלח מייל', 'מייל אישי מהסוכן (WF3). מחכים לתשובה'],
  ['Replied', 'ענו', 'הסוכן ענה אוטומטית (WF4b) ונפתחה משימה להתקשר'],
  ['Duplicate', 'כפולים', 'מייל שכבר קיים במערכת. לא נשלח מייל שני'],
];

export function Leads() {
  const { data, error, loading } = useTables('Leads');
  const [q, setQ] = useState(''), [create, setCreate] = useState(false);
  const rows = useFilter(data?.Leads, q, '', ['Name', 'Email', 'Company']).sort(newest);
  return (
    <Page title="לידים" sub="מאתר החנות (WF21), מטופס צרו קשר (WF18) או ידנית. סוכן המכירות מטפל בהם מכאן"
      actions={<>
        <input type="search" placeholder="חיפוש" aria-label="חיפוש ליד" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn primary" onClick={() => setCreate(true)}>ליד חדש</button>
      </>}>
      <Loading error={error} loading={loading} />
      {data && (
        <div className="board">
          {STAGES.map(([s, label, hint]) => {
            const col = rows.filter(r => (r.Status || 'New') === s);
            return (
              <section key={s} className="lane" aria-label={label}>
                <h2><Led s={s} /> <span className="n">{col.length}</span></h2>
                <p className="hint">{hint}</p>
                {col.map(r => (
                  <article key={r.id} className="card">
                    <b>{r.Name}</b>{r.Company && <span>{r.Company}</span>}
                    <small dir="ltr">{r.Email}</small><small>{date(r.createdTime)}</small>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
      <Modal open={create} onClose={() => setCreate(false)}><NewLead onClose={() => setCreate(false)} /></Modal>
    </Page>
  );
}

function NewLead({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api({ action: 'create', table: 'Leads', fields: Object.fromEntries(new FormData(e.currentTarget)) }); refreshAll(); onClose(); }
    catch (e: any) { setErr(e.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit}>
      <h3>ליד חדש</h3>
      <p>המערכת בודקת שהמייל לא קיים כבר. ליד חדש יקבל מייל אישי מסוכן המכירות.</p>
      <label>שם<input name="Name" required placeholder="ישראל ישראלי" /></label>
      <label>אימייל<input name="Email" type="email" dir="ltr" required placeholder="name@company.co.il" /></label>
      <label>חברה<input name="Company" placeholder="שם החברה" /></label>
      {err && <div className="msg-err" role="alert">{err}</div>}
      <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'שומר…' : 'שמירה'}</button><button type="button" className="btn" onClick={onClose}>ביטול</button></div>
    </form>
  );
}
