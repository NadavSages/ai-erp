// The app talks to ONE endpoint: the n8n webhook (WF13). No Airtable/OpenAI tokens ever reach the browser.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { demoApi } from './demo';
import type { Row } from './format';

const WEBHOOK = import.meta.env.VITE_WEBHOOK_URL || 'https://n8n-ynoq.srv1955264.hstgr.cloud/webhook/ai-erp';
/** n8n origin, for the public store endpoints (lead webhook, checkout form). */
export const N8N = WEBHOOK.replace(/\/webhook\/.*$/, '');
const KEY = 'aierp_key';

let store: Record<string, string>;
try { localStorage.getItem('x'); store = localStorage as any; } catch { store = {}; } // sandboxed pages have no localStorage

// ---- access key (tiny external store so every component re-renders on change) ----
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getKey = () => store[KEY] || '';
export function setKey(k: string) { if (k) store[KEY] = k; else delete store[KEY]; Object.keys(cache).forEach(t => delete cache[t]); emit(); }
export const useKey = () => useSyncExternalStore(subscribe, getKey);
export const onAuthError: { open?: () => void } = {};

export const sessionId = store.aierp_session || (store.aierp_session = Date.now().toString(36) + Math.random().toString(36).slice(2));

export async function api(body: Record<string, unknown>): Promise<any> {
  const key = getKey();
  if (!key) return new Promise(r => setTimeout(() => r(structuredClone(demoApi(body))), 200));
  let res: Response;
  try {
    res = await fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key }, body: JSON.stringify(body) });
  } catch { throw new Error('אין חיבור לשרת n8n. בדקו את החיבור לאינטרנט ונסו שוב.'); }
  if (res.status === 401 || res.status === 403) { onAuthError.open?.(); throw new Error('מפתח הגישה שגוי. הזינו אותו מחדש.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || `השרת החזיר שגיאה (${res.status}).`);
  return data;
}

// ---- table cache: one Airtable read per table until "refresh" (free plan = 1,000 calls/month) ----
const cache: Record<string, Promise<Row[]>> = {};
const flatten = (r: any): Row => ({ id: r.id, createdTime: r.createdTime, ...(r.fields || r) });

function load(table: string, force = false) {
  if (!cache[table] || force) {
    cache[table] = api({ action: 'list', table }).then(d => (d.records || []).filter((r: any) => r.id).map(flatten));
    cache[table].catch(() => delete cache[table]);
  }
  return cache[table];
}
export function patchCached(table: string, id: string, fields: Partial<Row>) {
  cache[table]?.then(rows => { const r = rows.find(x => x.id === id); if (r) Object.assign(r, fields); emit(); });
}
export const refreshAll = () => { Object.keys(cache).forEach(t => delete cache[t]); emit(); };

/** Load several tables at once: { data: { Invoices: [...] }, error, loading, reload }. */
export function useTables<T extends string>(...tables: T[]) {
  const [state, setState] = useState<{ data?: Record<T, Row[]>; error?: string }>({});
  const key = useKey(), names = tables.join(',');
  const [tick, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick(t => t + 1)), []);
  const run = useCallback((force: boolean) => {
    let live = true;
    Promise.all(tables.map(t => load(t, force)))
      .then(all => live && setState({ data: Object.fromEntries(tables.map((t, i) => [t, all[i]])) as Record<T, Row[]> }))
      .catch(e => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [names, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => run(false), [run, tick]);
  return { ...state, loading: !state.data && !state.error, reload: () => { setState({}); run(true); } };
}
