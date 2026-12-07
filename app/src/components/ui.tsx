import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { STATUS, date, ils, type Row } from '../lib/format';

// ---- hash router: #/app/invoices → "/app/invoices" (works on GitHub Pages with no server rewrites) ----
const onHash = (l: () => void) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l); };
export const usePath = () => useSyncExternalStore(onHash, () => location.hash.slice(1) || '/');
export const go = (path: string) => { location.hash = path; };

export const Led = ({ s }: { s?: string }) =>
  s ? <span className={'led ' + (STATUS[s]?.[1] ?? '')}>{STATUS[s]?.[0] ?? s}</span> : null;

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;

export function Icon({ name }: { name: string }) {
  return <svg aria-hidden="true"><use href={'#i-' + name} /></svg>;
}

export type Col = { key: string; label: string; money?: boolean; render?: (r: Row) => ReactNode };
export const cDate = (key: string, label = 'תאריך'): Col => ({ key, label, render: r => date(r[key]) });
export const cMoney = (key: string, label: string): Col => ({ key, label, money: true, render: r => ils(r[key]) });
export const cStatus: Col = { key: 'Status', label: 'סטטוס', render: r => <Led s={r.Status} /> };

export function DataTable({ cols, rows, empty = 'אין כאן רשומות עדיין.', onRow }: { cols: Col[]; rows: Row[]; empty?: string; onRow?: (r: Row) => void }) {
  if (!rows.length) return <div className="table-wrap"><Empty>{empty}</Empty></div>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className={onRow ? 'clickable' : ''} onClick={onRow && (() => onRow(r))}
                tabIndex={onRow ? 0 : undefined} onKeyDown={onRow && (e => e.key === 'Enter' && onRow(r))}>
              {cols.map(c => <td key={c.key} className={c.money ? 'money' : ''}>{c.render ? c.render(r) : String(r[c.key] ?? '')}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Native <dialog>: focus trap, Esc and backdrop for free. */
export function Modal({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} className={wide ? 'wide' : ''} onClose={onClose} onClick={e => e.target === ref.current && onClose()}>{open && children}</dialog>;
}

export function Loading({ error, loading }: { error?: string; loading: boolean }) {
  if (error) return <div className="msg-err" role="alert">{error}</div>;
  if (loading) return <Empty>טוען נתונים…</Empty>;
  return null;
}

/** Search box + status filter used by every list page. */
export function useFilter(rows: Row[] | undefined, q: string, status: string, keys: string[]) {
  const t = q.trim().toLowerCase();
  return (rows ?? []).filter(r => (!status || r.Status === status) && (!t || keys.some(k => String(r[k] ?? '').toLowerCase().includes(t))));
}
export function StatusSelect({ rows, value, onChange }: { rows: Row[]; value: string; onChange: (v: string) => void }) {
  const all = [...new Set(rows.map(r => r.Status).filter(Boolean))];
  if (!all.length) return null;
  return (
    <select aria-label="סינון לפי סטטוס" value={value} onChange={e => onChange(e.target.value)}>
      <option value="">כל הסטטוסים</option>
      {all.map(s => <option key={s} value={s}>{STATUS[s]?.[0] ?? s}</option>)}
    </select>
  );
}
