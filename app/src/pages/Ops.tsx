import { useState } from 'react';
import { Page } from '../components/Shell';
import { DataTable, Empty, Icon, Loading, cDate, useFilter } from '../components/ui';
import { api, patchCached, useTables } from '../lib/api';
import { date, ils, newest, type Row } from '../lib/format';

/** Open tasks / open errors with a check button that closes them through WF13. */
export function TaskList({ rows, table }: { rows: Row[]; table: 'Tasks' | 'ErrorLog' }) {
  const [busy, setBusy] = useState(''), [err, setErr] = useState('');
  const isErr = table === 'ErrorLog';
  if (!rows.length) return <ul className="tasks"><Empty>{isErr ? 'אין שגיאות פתוחות. הכול רץ תקין.' : 'אין משימות פתוחות.'}</Empty></ul>;
  async function close(r: Row) {
    setBusy(r.id); setErr('');
    try { await api({ action: 'update', table, id: r.id }); patchCached(table, r.id, { Status: isErr ? 'Resolved' : 'Done' }); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(''); }
  }
  return (
    <>
      {err && <div className="msg-err" role="alert">{err}</div>}
      <ul className="tasks">
        {rows.map(r => {
          const label = isErr ? 'סימון כטופלה' : 'סימון כבוצעה';
          return (
            <li key={r.id} className={busy === r.id ? 'leaving' : ''}>
              <button className={'check' + (busy === r.id ? ' done' : '')} disabled={!!busy} title={label} aria-label={`${label}: ${r.Title || r.Workflow}`} onClick={() => close(r)}>
                <Icon name="check" />
              </button>
              {isErr ? (
                <div className="t">{r.Workflow} · {r.Node}
                  <small dir="ltr" className="ltr-msg">{r.Message}</small>
                  <small>{date(r.createdTime)}{r.ExecutionUrl && <> · <a className="doc" href={r.ExecutionUrl} target="_blank" rel="noopener">פתיחה ב-n8n</a></>}</small>
                </div>
              ) : <div className="t">{r.Title}<small>נפתחה {date(r.createdTime)}</small></div>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function Tasks() {
  const { data, error, loading } = useTables('Tasks');
  const rows = [...(data?.Tasks ?? [])].sort(newest);
  const open = rows.filter(r => r.Status !== 'Done'), done = rows.filter(r => r.Status === 'Done');
  return (
    <Page title="משימות" sub="נפתחות אוטומטית כשמשהו דורש טיפול של אדם: ליד שענה, חשבונית שנדחתה, בקשה חריגה מלקוח">
      <Loading error={error} loading={loading} />
      {data && <>
        <section><h2>פתוחות ({open.length})</h2><TaskList rows={open} table="Tasks" /></section>
        <section className="gap"><h2>בוצעו ({done.length})</h2><DataTable rows={done} cols={[{ key: 'Title', label: 'משימה' }, cDate('createdTime', 'נפתחה')]} /></section>
      </>}
    </Page>
  );
}

export function Errors() {
  const { data, error, loading } = useTables('ErrorLog');
  const rows = [...(data?.ErrorLog ?? [])].sort(newest);
  const open = rows.filter(r => r.Status !== 'Resolved'), done = rows.filter(r => r.Status === 'Resolved');
  return (
    <Page title="יומן שגיאות" sub="כל כשל באוטומציה נרשם כאן אוטומטית (Error Workflow), ונשלחת התראה לבוט המנהל">
      <Loading error={error} loading={loading} />
      {data && <>
        <section><h2>פתוחות ({open.length})</h2><TaskList rows={open} table="ErrorLog" /></section>
        <section className="gap"><h2>טופלו ({done.length})</h2>
          <DataTable rows={done} cols={[{ key: 'Workflow', label: 'תהליך' }, { key: 'Node', label: 'צומת' },
            { key: 'Message', label: 'שגיאה', render: r => <span dir="ltr">{r.Message}</span> }, cDate('createdTime')]} /></section>
      </>}
    </Page>
  );
}

export function Products() {
  const { data, error, loading } = useTables('Products');
  const [q, setQ] = useState(''), [stock, setStock] = useState('');
  const rows = useFilter(data?.Products, q, '', ['Name', 'Category', 'Description'])
    .filter(p => !stock || (stock === 'in') === !!p.InStock)
    .sort((a, b) => String(a.Category).localeCompare(String(b.Category)) || String(a.Name).localeCompare(String(b.Name)));
  return (
    <Page title="מוצרים" sub="הקטלוג שממנו בוט הלקוחות עונה (נטען ל-Qdrant ב-WF7). מחירים כולל מע״מ"
      actions={<>
        <input type="search" placeholder="חיפוש" aria-label="חיפוש מוצר" value={q} onChange={e => setQ(e.target.value)} />
        <select aria-label="סינון לפי מלאי" value={stock} onChange={e => setStock(e.target.value)}>
          <option value="">כל המוצרים</option><option value="in">במלאי</option><option value="out">אזל</option>
        </select>
      </>}>
      <Loading error={error} loading={loading} />
      {data && <DataTable rows={rows} cols={[
        { key: 'Name', label: 'מוצר' }, { key: 'Category', label: 'קטגוריה' }, { key: 'Price', label: 'מחיר', money: true, render: r => ils(r.Price) },
        { key: 'InStock', label: 'מלאי', render: r => r.InStock ? <span className="led ok">במלאי</span> : <span className="led bad">אזל</span> },
        { key: 'Description', label: 'תיאור', render: r => <span className="wrap">{r.Description}</span> }]} />}
    </Page>
  );
}
