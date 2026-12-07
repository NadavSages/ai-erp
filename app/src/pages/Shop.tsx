import { useEffect, useMemo, useState } from 'react';
import { A11yBar, A11yStatement } from '../components/A11y';
import { Icon, Modal } from '../components/ui';
import { N8N } from '../lib/api';
import { money2, VAT } from '../lib/format';

// Static copy of the Airtable Products table: the public site makes zero Airtable calls.
// Names must match Products.Name exactly, since the checkout form (WF19) looks the price up by name.
// Products.Price includes VAT (same as the invoice, WF1), so the site shows it as is.
type P = { name: string; cat: string; price: number; stock: boolean; desc: string; brand: string };
const CATALOG: P[] = [
  { name: 'iPhone 16 128GB', brand: 'Apple', cat: 'סמארטפונים', price: 3990, stock: true, desc: 'שבב A18, מסך 6.1 אינץ׳, אחריות יבואן רשמי.' },
  { name: 'Samsung Galaxy S25 128GB', brand: 'Samsung', cat: 'סמארטפונים', price: 3490, stock: true, desc: 'מסך 6.2 אינץ׳, מצלמה 50MP, אחריות יבואן רשמי שנתיים.' },
  { name: 'Lenovo IdeaPad Slim 5 14"', brand: 'Lenovo', cat: 'מחשבים ניידים', price: 3290, stock: true, desc: 'Ryzen 7, ‏16GB RAM, ‏SSD 512GB, משקל 1.4 ק"ג.' },
  { name: 'Apple iPad 11" Wi-Fi 128GB', brand: 'Apple', cat: 'טאבלטים', price: 1890, stock: false, desc: 'מסך 11 אינץ׳, תומך Apple Pencil, סוללה ליום שלם.' },
  { name: 'Sony WH-1000XM5', brand: 'Sony', cat: 'אודיו', price: 1290, stock: true, desc: 'Over-Ear עם סינון רעשים אקטיבי, עד 30 שעות סוללה.' },
  { name: 'JBL Tune Buds 2', brand: 'JBL', cat: 'אודיו', price: 349, stock: true, desc: 'In-Ear אלחוטיות, Bluetooth 5.3, עמידות IP54.' },
  { name: 'Apple Watch SE 44mm', brand: 'Apple', cat: 'מכשירים לבישים', price: 1190, stock: true, desc: 'מעקב כושר ושינה, זיהוי נפילה.' },
  { name: 'TP-Link Deco X50 (2 יחידות)', brand: 'TP-Link', cat: 'ציוד רשת', price: 749, stock: true, desc: 'Mesh WiFi 6, כיסוי של עד 300 מ"ר.' },
  { name: 'Anker מטען 65W USB-C', brand: 'Anker', cat: 'אביזרים', price: 189, stock: true, desc: 'מטען GaN קומפקטי, ‏2×USB-C ו-USB-A.' },
  { name: 'PlayStation 5 Slim', brand: 'Sony', cat: 'גיימינג', price: 2290, stock: false, desc: 'עם כונן, כולל בקר DualSense.' },
];
const CATS = [...new Set(CATALOG.map(p => p.cat))];
const BRANDS = [...new Set(CATALOG.map(p => p.brand))];

const STORE = { phone: '03-555-1234', support: 'support@ai-electronics.co.il', sales: 'sales@ai-electronics.co.il', address: 'רחוב הברזל 30, תל אביב' };
const FREE_SHIP = 499;

const gross = (p: P) => p.price;
const fmt = (n: number) => '₪' + n.toLocaleString('he-IL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const payUrl = (name: string) => `${N8N}/form/ai-erp-pay?product=${encodeURIComponent(name)}`;

// Two-tone line drawings, one per category (white fill + ink stroke on a tinted tile).
const ART: Record<string, [string, React.ReactNode]> = {
  'סמארטפונים': ['sky', <><rect className="f" x="34" y="10" width="32" height="60" rx="7" /><rect className="a" x="38" y="18" width="24" height="40" rx="2" /><path d="M45 14h10" /><circle cx="50" cy="64" r="2" /></>],
  'מחשבים ניידים': ['mint', <><rect className="f" x="22" y="18" width="56" height="36" rx="3" /><rect className="a" x="27" y="23" width="46" height="26" rx="1" /><path className="f" d="M14 58h72l-5 7H19z" /></>],
  'טאבלטים': ['lilac', <><rect className="f" x="25" y="12" width="50" height="58" rx="7" /><rect className="a" x="30" y="18" width="40" height="44" rx="2" /><circle cx="50" cy="66" r="1.8" /></>],
  'אודיו': ['peach', <><path d="M26 50V42a24 24 0 0 1 48 0v8" /><rect className="a" x="19" y="46" width="14" height="22" rx="6" /><rect className="a" x="67" y="46" width="14" height="22" rx="6" /></>],
  'מכשירים לבישים': ['rose', <><path className="f" d="M40 26l2-13h16l2 13M40 56l2 13h16l2-13" /><rect className="f" x="33" y="25" width="34" height="32" rx="9" /><circle className="a" cx="50" cy="41" r="9" /><path d="M50 36v5l3 2" /></>],
  'ציוד רשת': ['sky', <><path className="f" d="M34 62h32l-4-40H38z" /><circle className="a" cx="50" cy="52" r="3" /><path d="M30 20a28 28 0 0 1 40 0M37 27a18 18 0 0 1 26 0" /></>],
  'אביזרים': ['mint', <><rect className="f" x="33" y="24" width="34" height="38" rx="7" /><path d="M43 14v10M57 14v10M50 62v10" /><path className="a" d="m53 32-8 11h9l-8 11" /></>],
  'גיימינג': ['lilac', <><path className="f" d="M30 32h40a12 12 0 0 1 12 13l-1 10a7 7 0 0 1-12 4l-6-7H37l-6 7a7 7 0 0 1-12-4l-1-10a12 12 0 0 1 12-13z" /><path d="M34 39v9M29.5 43.5h9" /><circle className="a" cx="63" cy="41" r="2.6" /><circle className="a" cx="69" cy="47" r="2.6" /></>],
};
function Art({ cat, className = '' }: { cat: string; className?: string }) {
  const [tint, d] = ART[cat];
  return <div className={`p-art tint-${tint} ${className}`} aria-hidden="true"><svg viewBox="0 0 100 80">{d}</svg></div>;
}

type Sort = 'rec' | 'low' | 'high';

export function Shop() {
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('rec');
  const [open, setOpen] = useState<P | null>(null);
  const [statement, setStatement] = useState(false);
  useEffect(() => { document.title = 'איי.איי אלקטרוניקה · חנות אלקטרוניקה בתל אביב'; }, []);

  const scroll = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); scroll(id); };
  const pick = (c: string) => (e?: React.MouseEvent) => { e?.preventDefault(); setCat(c); setQ(''); scroll('catalog'); };

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const l = CATALOG.filter(p => (!cat || p.cat === cat) && (!t || `${p.name} ${p.brand} ${p.cat} ${p.desc}`.toLowerCase().includes(t)));
    if (sort !== 'rec') l.sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price));
    return l;
  }, [cat, q, sort]);

  return (
    <div className="landing shop">
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>דילוג לתוכן הראשי</a>
      <p className="announce">משלוח חינם עד הבית בהזמנה מעל {fmt(FREE_SHIP)} · איסוף עצמי חינם מהחנות ב{STORE.address}</p>

      <header className="shop-head">
        <div className="shop-head-row">
          <a className="logo" href="#/shop"><span className="logo-mark" aria-hidden="true" />איי.איי<small>אלקטרוניקה</small></a>
          <form className="search" role="search" onSubmit={e => { e.preventDefault(); scroll('catalog'); }}>
            <label className="sr" htmlFor="shop-q">חיפוש מוצר</label>
            <input id="shop-q" type="search" placeholder="מה מחפשים? iPhone, אוזניות, ראוטר…" value={q} onChange={e => { setQ(e.target.value); setCat(''); }} />
            <button aria-label="חיפוש"><Icon name="search" /></button>
          </form>
          <a className="head-phone" href={`tel:${STORE.phone}`}><Icon name="phone" /><span><b dir="ltr">{STORE.phone}</b><small>א׳–ה׳ 9:00–18:00</small></span></a>
        </div>
        <nav className="cat-nav" aria-label="קטגוריות">
          <a href="#catalog" aria-current={!cat && !q ? 'true' : undefined} onClick={pick('')}>כל המוצרים</a>
          {CATS.map(c => <a key={c} href="#catalog" aria-current={cat === c ? 'true' : undefined} onClick={pick(c)}>{c}</a>)}
          <a className="b2b" href="#b2b" onClick={go('b2b')}>לעסקים</a>
        </nav>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="promo" aria-label="מבצעים">
          <div className="promo-main">
            <div>
              <p className="promo-tag">חדש במלאי</p>
              <h1>הסמארטפונים החדשים, ישר מהיבואן הרשמי</h1>
              <p>במלאי עכשיו: iPhone 16, Galaxy S25. עד 12 תשלומים ללא ריבית, משלוח חינם עד הבית וחשבונית מס-קבלה במייל דקה אחרי התשלום.</p>
              <a className="btn big amber" href="#catalog" onClick={pick('סמארטפונים')}>לכל הסמארטפונים</a>
            </div>
            <div className="promo-art" aria-hidden="true">
              <Art cat="סמארטפונים" className="pa1" />
              <Art cat="מכשירים לבישים" className="pa2" />
              <Art cat="אודיו" className="pa3" />
            </div>
          </div>
          <a className="promo-side tint-peach" href="#catalog" onClick={pick('אודיו')}>
            <span><b>שקט בדרכים</b>אוזניות עם סינון רעשים, מ-{fmt(gross(CATALOG[5]))}</span><Art cat="אודיו" />
          </a>
          <a className="promo-side tint-sky" href="#catalog" onClick={pick('ציוד רשת')}>
            <span><b>WiFi בכל החדרים</b>מערכות Mesh לבית ולמשרד</span><Art cat="ציוד רשת" />
          </a>
        </section>

        <ul className="trust" aria-label="למה לקנות אצלנו">
          <li><Icon name="truck" /><span><b>משלוח חינם מעל {fmt(FREE_SHIP)}</b>1–3 ימי עסקים במרכז</span></li>
          <li><Icon name="store" /><span><b>איסוף עצמי חינם</b>מוכן תוך 2–4 שעות</span></li>
          <li><Icon name="card" /><span><b>12 תשלומים ללא ריבית</b>בהזמנה מעל ₪300</span></li>
          <li><Icon name="shield" /><span><b>אחריות יבואן רשמי</b>רק מוצרים מקוריים וחדשים</span></li>
        </ul>

        <section id="catalog" className="sec catalog" aria-labelledby="catalog-h">
          <div className="cat-head">
            <h2 id="catalog-h">{q ? `תוצאות עבור "${q}"` : cat || 'כל המוצרים'}</h2>
            <p className="count" role="status">{list.length} מוצרים</p>
            <label className="sort">מיון
              <select value={sort} onChange={e => setSort(e.target.value as Sort)}>
                <option value="rec">מומלץ</option><option value="low">מחיר: מהנמוך לגבוה</option><option value="high">מחיר: מהגבוה לנמוך</option>
              </select>
            </label>
          </div>
          {list.length ? (
            <ul className="p-grid">
              {list.map(p => (
                <li key={p.name} className="p-card">
                  {!p.stock && <span className="badge">אזל במלאי</span>}
                  {p.stock && gross(p) >= FREE_SHIP && <span className="badge ship">משלוח חינם</span>}
                  <Art cat={p.cat} />
                  <small>{p.brand} · {p.cat}</small>
                  <h3><button className="p-link" onClick={() => setOpen(p)}>{p.name}</button></h3>
                  <p>{p.desc}</p>
                  <div className="p-foot">
                    <span className="p-price">{fmt(gross(p))}<small>כולל מע״מ</small></span>
                    {p.stock
                      ? <a className="btn primary small" href={payUrl(p.name)} target="_blank" rel="noopener" aria-label={`לקנייה: ${p.name} (נפתח בחלון חדש)`}>לקנייה</a>
                      : <a className="btn small" href="#b2b" onClick={go('b2b')} aria-label={`עדכנו אותי כש-${p.name} חוזר למלאי`}>עדכנו אותי</a>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="no-results"><p>לא מצאנו מוצר שמתאים לחיפוש.</p><button className="btn" onClick={() => { setQ(''); setCat(''); }}>להצגת כל המוצרים</button></div>
          )}
          <p className="fine">דף התשלום הוא דמו של פרויקט: לא נגבה כסף ולא מתבקשים פרטי כרטיס. ההזמנה והחשבונית נוצרות באמת.</p>
        </section>

        <section className="brands" aria-label="מותגים">
          <h2 className="sr">המותגים שלנו</h2>
          <ul>{BRANDS.map(b => <li key={b}>{b}</li>)}</ul>
        </section>

        <section id="b2b" className="sec"><LeadForm /></section>

        <section id="faq" className="sec faq" aria-labelledby="faq-h">
          <h2 id="faq-h">שאלות נפוצות</h2>
          <div>
            {FAQ.map(([id, t, a]) => <details key={id} id={id}><summary>{t}</summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="sec visit" aria-labelledby="visit-h">
          <div>
            <h2 id="visit-h">בואו לחנות</h2>
            <p>{STORE.address}. אפשר לראות מוצרים, לקבל ייעוץ ולאסוף הזמנות מהאתר.</p>
          </div>
          <dl className="hours">
            <dt>א׳–ה׳</dt><dd>9:00–18:00</dd>
            <dt>ו׳ וערבי חג</dt><dd>9:00–13:00</dd>
            <dt>שבת וחגים</dt><dd>סגור</dd>
          </dl>
        </section>
      </main>

      <footer className="shop-foot">
        <div className="foot-cols">
          <div>
            <a className="logo" href="#/shop"><span className="logo-mark" aria-hidden="true" />איי.איי<small>אלקטרוניקה</small></a>
            <p>חנות אלקטרוניקה ללקוחות פרטיים ועסקיים. מוצרים מקוריים וחדשים בלבד, עם אחריות יבואן רשמי.</p>
            <p>איי.איי אלקטרוניקה בע״מ · ח.פ 515-678-923</p>
          </div>
          <nav aria-label="קטגוריות בתחתית הדף">
            <h2>קנייה</h2>
            <ul>{CATS.slice(0, 6).map(c => <li key={c}><a href="#catalog" onClick={pick(c)}>{c}</a></li>)}</ul>
          </nav>
          <nav aria-label="שירות לקוחות">
            <h2>שירות לקוחות</h2>
            <ul>{FAQ.map(([id, , , label]) => <li key={id}><a href={'#' + id} onClick={e => { e.preventDefault(); const d = document.getElementById(id) as HTMLDetailsElement; d.open = true; d.scrollIntoView({ behavior: 'smooth' }); d.querySelector('summary')?.focus(); }}>{label}</a></li>)}</ul>
          </nav>
          <div>
            <h2>צרו קשר</h2>
            <ul>
              <li><a href={`tel:${STORE.phone}`} dir="ltr">{STORE.phone}</a></li>
              <li><a href={`mailto:${STORE.support}`}>{STORE.support}</a></li>
              <li><a href={`mailto:${STORE.sales}`}>{STORE.sales}</a></li>
              <li>{STORE.address}</li>
            </ul>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© 2026 איי.איי אלקטרוניקה</span>
          <button className="linkish" onClick={() => setStatement(true)}>הצהרת נגישות</button>
          <span>חנות דמו בפרויקט גמר · <a href="#/">המערכת שמנהלת אותה</a></span>
        </div>
      </footer>

      <ProductDialog p={open} onClose={() => setOpen(null)} onAsk={() => { setOpen(null); scroll('b2b'); }} />
      <A11yStatement open={statement} onClose={() => setStatement(false)} contact={STORE} />
      <A11yBar onStatement={() => setStatement(true)} />
    </div>
  );
}

// [anchor id, question, answer, footer label] — paraphrased from docs/ai-electronics-faq.md
const FAQ: [string, string, string, string][] = [
  ['faq-ship', 'כמה עולה משלוח?', `שליח עד הבית 39 ₪, נקודת איסוף או לוקר 25 ₪, אקספרס במרכז 69 ₪ ואיסוף עצמי מהחנות חינם. בהזמנה מעל ${FREE_SHIP} ₪ כולל מע״מ, שליח עד הבית חינם לכל הארץ.`, 'משלוחים'],
  ['faq-time', 'תוך כמה זמן ההזמנה מגיעה?', 'גוש דן והמרכז 1–3 ימי עסקים, הערים הגדולות 2–4, פריפריה 3–5, אילת ויישובים מבודדים 4–6. הזמנה ששולמה עד 14:00 ביום עסקים יוצאת באותו יום.', 'זמני אספקה'],
  ['faq-return', 'אפשר להחזיר מוצר?', 'כן. אפשר לבטל עסקה מרחוק תוך 14 ימים מקבלת המוצר. בביטול בגלל חרטה נגבים דמי ביטול של 5% או 100 ₪, הנמוך מביניהם. מוצר פגום או שונה ממה שהוזמן מוחלף או מוחזר במלואו.', 'החזרות וביטולים'],
  ['faq-warranty', 'איזו אחריות יש על המוצרים?', 'כל המוצרים מגיעים עם אחריות יבואן רשמי בישראל, שנספרת מיום הרכישה לפי החשבונית. היא מכסה פגמי ייצור ותקלות בשימוש סביר, ולא נזק, אובדן או גניבה.', 'אחריות'],
  ['faq-pay', 'אפשר לשלם בתשלומים?', 'כן. בהזמנה מעל 300 ₪ אפשר עד 12 תשלומים ללא ריבית בכרטיס אשראי. חשבונית מס-קבלה נשלחת למייל מיד אחרי התשלום.', 'תשלומים וחשבוניות'],
];

function ProductDialog({ p, onClose, onAsk }: { p: P | null; onClose: () => void; onAsk: () => void }) {
  return (
    <Modal open={!!p} onClose={onClose} wide>
      {p && (
        <div className="pd" aria-labelledby="pd-h">
          <Art cat={p.cat} />
          <div>
            <small>{p.brand} · {p.cat}</small>
            <h3 id="pd-h">{p.name}</h3>
            <p>{p.desc}</p>
            <p className="pd-price">{fmt(gross(p))}<small>כולל מע״מ · {fmt(money2(p.price / (1 + VAT)))} לפני מע״מ</small></p>
            <ul className="pd-perks">
              <li><Icon name={p.stock ? 'check' : 'clock'} />{p.stock ? 'במלאי, יוצא תוך יום עסקים' : 'אזל במלאי כרגע'}</li>
              <li><Icon name="truck" />{gross(p) >= FREE_SHIP ? 'משלוח חינם עד הבית' : `משלוח 39 ₪, חינם מעל ${fmt(FREE_SHIP)}`}</li>
              {gross(p) >= 300 && <li><Icon name="card" />עד 12 תשלומים ללא ריבית</li>}
              <li><Icon name="shield" />אחריות יבואן רשמי</li>
            </ul>
            <div className="row">
              {p.stock && <a className="btn primary big" href={payUrl(p.name)} target="_blank" rel="noopener">לקנייה<span className="sr"> (נפתח בחלון חדש)</span></a>}
              <button className="btn big" onClick={onAsk}>{p.stock ? 'שאלה על המוצר' : 'עדכנו אותי כשחוזר'}</button>
              <button className="btn big" onClick={onClose}>סגירה</button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function LeadForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setState('sending');
    try {
      const res = await fetch(`${N8N}/webhook/ai-erp-lead`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      setState(res.ok ? 'sent' : 'error');
    } catch { setState('error'); }
  }
  if (state === 'sent') return (
    <div className="lead-box done" role="status">
      <h2>קיבלנו את הפרטים</h2>
      <p>מייל עם הצעה ראשונה בדרך אליכם. אפשר פשוט להשיב לו עם שאלות או כמויות.</p>
    </div>
  );
  return (
    <form className="lead-box" onSubmit={submit} aria-labelledby="lead-h">
      <div>
        <h2 id="lead-h">הצעת מחיר לעסקים ולכמויות</h2>
        <p>צריכים כמה מחשבים למשרד, או רוצים לדעת מתי מוצר חוזר למלאי? השאירו שם ומייל, והצעה מותאמת תגיע אליכם במייל.</p>
        <p className="lead-alt">או ישירות: <a href={`mailto:${STORE.sales}`}>{STORE.sales}</a></p>
      </div>
      <div className="lead-fields">
        <label>שם מלא <span aria-hidden="true">*</span><input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
        <label>מייל <span aria-hidden="true">*</span><input name="email" type="email" required maxLength={150} autoComplete="email" dir="ltr" /></label>
        <label><span>חברה <small>(לא חובה)</small></span><input name="company" maxLength={100} autoComplete="organization" /></label>
        {/* Honeypot: hidden from people, bots fill it, WF21 rejects. */}
        <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <p className="req-note">שדות עם * הם שדות חובה.</p>
        <button className="btn big amber" disabled={state === 'sending'}>{state === 'sending' ? 'שולח…' : 'שליחת פרטים'}</button>
        {state === 'error' && <p className="err" role="alert">השליחה לא עברה. בדקו שהמייל תקין ונסו שוב.</p>}
      </div>
    </form>
  );
}
