import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, getKey, onAuthError, refreshAll, sessionId, setKey, useKey } from '../lib/api';
import { Icon, Modal } from './ui';

export const NAV: [path: string, label: string, icon: string][] = [
  ['/app', 'סקירה', 'dash'], ['/app/customers', 'לקוחות', 'users'], ['/app/orders', 'הזמנות', 'cart'],
  ['/app/invoices', 'חשבוניות', 'inv'], ['/app/leads', 'לידים', 'lead'], ['/app/products', 'מוצרים', 'prod'],
  ['/app/tasks', 'משימות', 'task'], ['/app/payroll', 'נוכחות ושכר', 'clock'], ['/app/errors', 'יומן שגיאות', 'alert'],
];

export function Page({ title, sub, actions, children }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode }) {
  useEffect(() => { document.title = `${title} · AI-ERP`; }, [title]);
  return (
    <>
      <header className="page-head">
        <h1>{title}{sub && <small>{sub}</small>}</h1>
        {actions}
        <button className="btn" onClick={refreshAll} title="טעינה מחדש מהשרת">רענון</button>
      </header>
      {children}
    </>
  );
}

export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const key = useKey();
  const [chat, setChat] = useState(false), [settings, setSettings] = useState(false);
  useEffect(() => { onAuthError.open = () => setSettings(true); }, []);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { mainRef.current?.focus({ preventScroll: true }); mainRef.current?.scrollTo(0, 0); }, [path]);
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); mainRef.current?.focus(); }}>דילוג לתוכן</a>
      <nav aria-label="ניווט ראשי">
        <a className="brand" href="#/"><span className="logo-mark" aria-hidden="true" /><div><b>AI-ERP</b><span>איי.איי אלקטרוניקה</span></div></a>
        {NAV.map(([p, label, icon]) => (
          <a key={p} href={'#' + p} className={path === p ? 'on' : ''} aria-current={path === p ? 'page' : undefined}><Icon name={icon} />{label}</a>
        ))}
        <span className="grow" />
        <div className="foot">
          <button onClick={() => setChat(c => !c)} aria-expanded={chat}><Icon name="chat" />עוזר AI</button>
          <button onClick={() => setSettings(true)}><Icon name="key" />{key ? 'מחובר לנתונים' : 'מפתח גישה'}</button>
          <a href="#/"><Icon name="info" />על המערכת</a>
        </div>
      </nav>
      <main id="main" ref={mainRef} tabIndex={-1}>
        {!key && (
          <div className="demo">מצב הדגמה: נתוני דוגמה שנשמרים רק בדפדפן הזה.
            <button className="btn small" onClick={() => setSettings(true)}>חיבור לנתונים האמיתיים</button></div>
        )}
        {children}
      </main>
      {chat && <Chat onClose={() => setChat(false)} />}
      <Settings open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}

function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [v, setV] = useState('');
  useEffect(() => { if (open) setV(getKey()); }, [open]);
  return (
    <Modal open={open} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); setKey(v.trim()); onClose(); }}>
        <h3>מפתח גישה</h3>
        <p>האפליקציה מתחברת רק לשרת n8n של העסק. המפתח נשמר בדפדפן הזה בלבד, ואין בה שום מפתח של Airtable או OpenAI.</p>
        <label>מפתח (x-api-key)<input type="password" dir="ltr" autoComplete="off" required value={v} onChange={e => setV(e.target.value)} /></label>
        <div className="row">
          <button className="btn primary">שמירה וחיבור</button>
          <button type="button" className="btn" onClick={onClose}>ביטול</button>
          <button type="button" className="btn push" onClick={() => { setKey(''); onClose(); }}>מעבר למצב הדגמה</button>
        </div>
      </form>
    </Modal>
  );
}

const HINTS = ['מה ההכנסות החודש?', 'אילו משימות פתוחות?', 'מי מהלידים ענה?', 'אילו מוצרים אזלו?'];

function Chat({ onClose }: { onClose: () => void }) {
  const [msgs, setMsgs] = useState<{ t: string; me?: boolean; fail?: boolean }[]>([{ t: 'אפשר לשאול על הכנסות, חשבוניות, לידים, משימות ומלאי. התשובות מגיעות מהנתונים במערכת.' }]);
  const [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight); }, [msgs]);
  async function ask(message: string) {
    if (!message.trim() || busy) return;
    setText(''); setBusy(true);
    setMsgs(m => [...m, { t: message, me: true }]);
    try { const r = await api({ action: 'chat', message, sessionId }); setMsgs(m => [...m, { t: r.reply || 'לא התקבלה תשובה.' }]); }
    catch (e: any) { setMsgs(m => [...m, { t: e.message, fail: true }]); }
    finally { setBusy(false); }
  }
  return (
    <aside className="chat" aria-label="עוזר AI">
      <header><h2>עוזר AI<small>סוכן n8n עם גישת קריאה לנתונים</small></h2><button className="btn small" onClick={onClose}>סגירה</button></header>
      <div className="msgs" ref={list} aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={'bubble ' + (m.me ? 'me' : 'bot') + (m.fail ? ' fail' : '')}>{m.t}</div>)}
        {busy && <div className="bubble bot dim">בודק בנתונים…</div>}
      </div>
      <div className="hints">{HINTS.map(h => <button key={h} onClick={() => ask(h)} disabled={busy}>{h}</button>)}</div>
      <form onSubmit={e => { e.preventDefault(); ask(text); }}>
        <input ref={input} value={text} onChange={e => setText(e.target.value)} placeholder="כתוב שאלה" autoComplete="off" aria-label="שאלה לעוזר" />
        <button className="btn primary" disabled={busy}>שליחה</button>
      </form>
    </aside>
  );
}

