import { useEffect, useRef, useState } from 'react';
import { Icon, Modal } from './ui';

// Accessibility menu. Each option is a class on <html> (see the "a11y" block in styles.css),
// kept in localStorage so it survives a reload. Text size is a zoom step (0–3).
const TOGGLES = [
  ['contrast', 'ניגודיות גבוהה'],
  ['invert', 'ניגודיות הפוכה'],
  ['gray', 'גווני אפור'],
  ['light', 'רקע בהיר'],
  ['links', 'הדגשת קישורים'],
  ['font', 'גופן קריא'],
  ['still', 'עצירת אנימציות'],
  ['cursor', 'סמן גדול'],
] as const;
type Key = (typeof TOGGLES)[number][0];
type State = { size: number } & Partial<Record<Key, boolean>>;

const STORE_KEY = 'aierp_a11y';
const load = (): State => { try { return { size: 0, ...JSON.parse(localStorage[STORE_KEY] || '{}') }; } catch { return { size: 0 }; } };
const ZOOM = [1, 1.15, 1.3, 1.5];

export function A11yBar({ onStatement }: { onStatement: () => void }) {
  const [open, setOpen] = useState(false);
  const [s, set] = useState<State>(load);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    TOGGLES.forEach(([k]) => html.classList.toggle('a11y-' + k, !!s[k]));
    html.style.setProperty('--a11y-zoom', String(ZOOM[s.size]));
    localStorage[STORE_KEY] = JSON.stringify(s);
  }, [s]);
  // Settings belong to the store site only: clear them when leaving it.
  useEffect(() => () => {
    const html = document.documentElement;
    TOGGLES.forEach(([k]) => html.classList.remove('a11y-' + k));
    html.style.removeProperty('--a11y-zoom');
  }, []);
  useEffect(() => { if (open) panel.current?.querySelector('button')?.focus(); }, [open]);

  const close = () => { setOpen(false); btn.current?.focus(); };
  const toggle = (k: Key) => set(x => {
    const n = { ...x, [k]: !x[k] };
    // The colour modes replace each other.
    if (n[k] && ['contrast', 'invert', 'light'].includes(k)) (['contrast', 'invert', 'light'] as Key[]).filter(o => o !== k).forEach(o => (n[o] = false));
    return n;
  });

  return (
    <div className="a11y-root" onKeyDown={e => e.key === 'Escape' && open && close()}>
      <button ref={btn} className="a11y-fab" aria-expanded={open} aria-controls="a11y-panel" onClick={() => (open ? close() : setOpen(true))}>
        <Icon name="access" /><span className="sr">תפריט נגישות</span>
      </button>
      {open && (
        <div id="a11y-panel" ref={panel} className="a11y-panel" role="dialog" aria-labelledby="a11y-h">
          <div className="a11y-top">
            <h2 id="a11y-h">נגישות</h2>
            <button className="icon-btn" onClick={close} aria-label="סגירת תפריט הנגישות"><Icon name="close" /></button>
          </div>
          <div className="a11y-size" role="group" aria-label="גודל טקסט">
            <button onClick={() => set(x => ({ ...x, size: Math.max(0, x.size - 1) }))} disabled={!s.size}>הקטנת טקסט</button>
            <span aria-live="polite">{Math.round(ZOOM[s.size] * 100)}%</span>
            <button onClick={() => set(x => ({ ...x, size: Math.min(ZOOM.length - 1, x.size + 1) }))} disabled={s.size === ZOOM.length - 1}>הגדלת טקסט</button>
          </div>
          <div className="a11y-grid">
            {TOGGLES.map(([k, label]) => <button key={k} aria-pressed={!!s[k]} onClick={() => toggle(k)}>{label}</button>)}
          </div>
          <div className="a11y-foot">
            <button onClick={() => set({ size: 0 })}>איפוס הגדרות</button>
            <button onClick={() => { close(); onStatement(); }}>הצהרת נגישות</button>
          </div>
        </div>
      )}
    </div>
  );
}

type Contact = { phone: string; support: string; address: string };

// Content follows regulation 35 of the 2013 service-accessibility regulations:
// accessibility level, what was adjusted, known limitations, coordinator contact, last update.
export function A11yStatement({ open, onClose, contact }: { open: boolean; onClose: () => void; contact: Contact }) {
  return (
    <Modal open={open} onClose={onClose} wide>
      <article className="statement" aria-labelledby="st-h">
        <h3 id="st-h">הצהרת נגישות</h3>
        <p>איי.איי אלקטרוניקה רואה חשיבות במתן שירות שווה לכל הלקוחות, כולל אנשים עם מוגבלות. השקענו בהנגשת האתר כדי שכל אחד יוכל לגלוש בו, לחפש מוצרים ולפנות אלינו בקלות.</p>
        <h4>רמת הנגישות</h4>
        <p>האתר הותאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע״ג-2013, ולתקן הישראלי ת״י 5568, המבוסס על הנחיות WCAG 2.0 ברמה AA.</p>
        <h4>מה הותאם באתר</h4>
        <ul>
          <li>ניווט מלא במקלדת, עם סימון פוקוס ברור וקישור "דילוג לתוכן הראשי"</li>
          <li>מבנה כותרות ואזורים (ראש דף, ניווט, תוכן, כותרת תחתונה) שקוראי מסך מזהים</li>
          <li>תוויות לכל שדה בטופס והודעות שגיאה שמוקראות</li>
          <li>ניגודיות צבעים לפי התקן, ותמיכה בהגדרת "הפחתת תנועה" של מערכת ההפעלה</li>
          <li>התאמה למסכים קטנים ולהגדלת טקסט בדפדפן</li>
          <li>תפריט נגישות: גודל טקסט, ניגודיות גבוהה והפוכה, גווני אפור, רקע בהיר, הדגשת קישורים, גופן קריא, עצירת אנימציות וסמן גדול</li>
        </ul>
        <h4>מגבלות ידועות</h4>
        <ul>
          <li>דף התשלום נפתח במערכת חיצונית (טופס n8n), ועשוי לא לכלול את כל ההתאמות שבאתר.</li>
          <li>האיורים באתר הם קישוטיים ומוסתרים מקוראי מסך. פרטי המוצר מופיעים בטקסט.</li>
        </ul>
        <h4>נתקלתם בבעיה? דברו איתנו</h4>
        <p>אם משהו באתר לא נגיש לכם, נשמח לשמוע ולתקן. פנו לרכז הנגישות שלנו:</p>
        <ul>
          <li>טלפון: <a href={`tel:${contact.phone}`} dir="ltr">{contact.phone}</a> (א׳–ה׳ 9:00–18:00)</li>
          <li>מייל: <a href={`mailto:${contact.support}`}>{contact.support}</a></li>
          <li>כתובת: {contact.address}</li>
        </ul>
        <p>לפרטים על הסדרי הנגישות בחנות הפיזית אפשר לפנות לאותם פרטי קשר.</p>
        <p className="fine">ההצהרה עודכנה ב-7 בדצמבר 2026.</p>
        <div className="row"><button className="btn primary" onClick={onClose}>סגירה</button></div>
      </article>
    </Modal>
  );
}
