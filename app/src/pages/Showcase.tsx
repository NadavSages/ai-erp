import { useEffect, useState } from 'react';
import { DashMock, InvoiceMock, PhoneChat, useInView } from '../components/Mockups';
import { Icon } from '../components/ui';
import { AGENTS, ARCH, ERRORS, JOURNEY, WORKFLOWS } from '../lib/content';

const STEP_ICONS = ['cart', 'queue', 'shield', 'inv', 'mail'];
const TOOLS = ['n8n', 'OpenAI', 'Airtable', 'Postgres', 'Qdrant', 'Telegram', 'Gmail', 'Google Drive'];

const FEATURES: { icon: string; tint: string; title: string; text: string; href: string }[] = [
  { icon: 'inv', tint: 'peach', title: 'חשבוניות שמפיקות את עצמן', text: 'אימות, מספור, מע"מ, PDF בדרייב ומייל ללקוח. מתוך הזמנה ששולמה או בכמה קליקים.', href: '#/app/invoices' },
  { icon: 'lead', tint: 'sky', title: 'לידים שלא נופלים בין הכיסאות', text: 'בדיקת כפילות, מייל ראשון אישי, ותשובה אוטומטית כשהליד עונה. לבעלים נשאר רק להתקשר.', href: '#/app/leads' },
  { icon: 'chat', tint: 'mint', title: 'שירות לקוחות 24/7', text: 'בוט שעונה מהמדיניות והקטלוג, מזהה לקוח, ושואל את הבעלים כשצריך החלטה.', href: '#agents' },
  { icon: 'clock', tint: 'lilac', title: 'שעון נוכחות ושכר', text: 'העובדים מחתימים כניסה ויציאה בטלגרם, והמערכת מחשבת שעות ושכר לכל חודש.', href: '#/app/payroll' },
];

export function Showcase() {
  const [agent, setAgent] = useState(AGENTS[0].id);
  const [journeyRef, journeyOn] = useInView<HTMLOListElement>();
  const [agentsRef, agentsOn] = useInView<HTMLDivElement>();
  useEffect(() => { document.title = 'AI-ERP · איי.איי אלקטרוניקה'; }, []);
  const a = AGENTS.find(x => x.id === agent)!;
  const scrollTo = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
  return (
    <div className="landing">
      <header className="topbar">
        <a className="logo" href="#/"><span className="logo-mark" aria-hidden="true" />AI-ERP<small>איי.איי אלקטרוניקה</small></a>
        <nav aria-label="ניווט בדף">
          <a href="#how" onClick={scrollTo('how')}>איך זה עובד</a>
          <a href="#agents" onClick={scrollTo('agents')}>הסוכנים</a>
          <a href="#arch" onClick={scrollTo('arch')}>מאחורי הקלעים</a>
          <a href="#/shop">אתר החנות</a>
        </nav>
        <a className="btn primary" href="#/app">כניסה למערכת</a>
      </header>

      <section className="hero2">
        <div className="hero-copy">
          <p className="pill"><span className="led-dot ok pulse" />פרויקט גמר · AI ואוטומציות · ג׳ון ברייס</p>
          <h1>החנות רצה. הניירת עושה את עצמה.</h1>
          <p className="lede">AI-ERP לאיי.איי אלקטרוניקה: חשבוניות, לידים, שירות לקוחות ושעון נוכחות שרצים על n8n עם סוכני AI. בעל העסק מאשר חריגות מהטלפון, וכל השאר קורה לבד.</p>
          <div className="row">
            <a className="btn primary big" href="#/app">לנסות את המערכת</a>
            <a className="btn big" href="#agents" onClick={scrollTo('agents')}>לראות את הבוט עונה</a>
          </div>
          <p className="fine">בלי הרשמה: המערכת עולה במצב הדגמה עם נתוני דוגמה.</p>
        </div>
        <div className="hero-art">
          <div className="blob" aria-hidden="true" />
          <DashMock />
          <PhoneChat title="איי.איי אלקטרוניקה" sub="בוט שירות · מחובר" chat={AGENTS[0].chat.slice(0, 4)} loop />
          <InvoiceMock />
          <div className="toast t1" aria-hidden="true"><span className="led-dot ok" />ליד חם: רונית ענתה למייל</div>
          <div className="toast t2" aria-hidden="true"><span className="led-dot info" />בוקר טוב אורי! נרשמה כניסה 08:02</div>
        </div>
      </section>

      <div className="tools" aria-label="בנוי עם"><span>בנוי עם</span>{TOOLS.map(t => <b key={t}>{t}</b>)}</div>

      <section id="how" className="sec">
        <h2>מהזמנה ועד מייל ללקוח, בלי ידיים</h2>
        <p className="sec-lede">ככה חשבונית עוברת במערכת. כל שלב הוא תהליך n8n נפרד, ואם משהו נכשל בדרך, הוא נרשם ומקבל משימת תיקון.</p>
        <ol className={'steps' + (journeyOn ? ' on' : '')} ref={journeyRef}>
          {JOURNEY.map(([t, wf, text], i) => (
            <li key={t} style={{ '--i': i } as React.CSSProperties}>
              <span className="step-badge"><Icon name={STEP_ICONS[i]} /></span>
              <b>{t}</b><code>{wf}</code><p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="sec">
        <h2>מה המערכת עושה בשבילך</h2>
        <div className="features">
          {FEATURES.map(f => (
            <a key={f.title} href={f.href} className={'feature tint-' + f.tint} onClick={f.href.startsWith('#agents') ? scrollTo('agents') : undefined}>
              <span className="feature-icon"><Icon name={f.icon} /></span>
              <h3>{f.title}</h3><p>{f.text}</p>
            </a>
          ))}
        </div>
      </section>

      <section id="agents" className="sec agents-sec">
        <h2>חמישה סוכנים, כל אחד בערוץ שלו</h2>
        <div className="agents2" ref={agentsRef}>
          <div role="tablist" aria-label="סוכנים" className="agent-tabs">
            {AGENTS.map(x => (
              <button key={x.id} role="tab" aria-selected={x.id === agent} aria-controls="agent-panel" onClick={() => setAgent(x.id)}>
                <b>{x.name}</b><small>{x.where}</small>
              </button>
            ))}
          </div>
          <div id="agent-panel" role="tabpanel" className="agent-panel2">
            <p>{a.what}</p>
            <PhoneChat key={a.id} title={a.name} sub={a.where} chat={a.chat} play={agentsOn} />
          </div>
        </div>
      </section>

      <section id="arch" className="sec">
        <h2>מאחורי הקלעים</h2>
        <div className="arch2">
          {ARCH.map(([t, items], i) => (
            <div key={t} className={'arch-col c' + i}><h3>{t}</h3><ul>{items.map(x => <li key={x}>{x}</li>)}</ul></div>
          ))}
        </div>
        <p className="fine">האפליקציה לא מחזיקה שום טוקן של Airtable או OpenAI. היא מדברת רק עם webhook אחד ב-n8n, עם מפתח גישה ורשימה סגורה של פעולות.</p>
      </section>

      <section className="sec">
        <h2>מה קורה כשמשהו נכשל</h2>
        <div className="errors2">{ERRORS.map(([t, d]) => <div key={t}><span className="err-icon"><Icon name="shield" /></span><h3>{t}</h3><p>{d}</p></div>)}</div>
      </section>

      <section className="sec">
        <h2>20 תהליכים ב-n8n</h2>
        <div className="wf-grid2">
          {['חשבוניות', 'מכירות', 'סוכנים', 'תשתית'].map(g => (
            <div key={g}><h3>{g}</h3><ul>{WORKFLOWS.filter(w => w[2] === g).map(([id, name]) => <li key={id}><code>{id}</code>{name}</li>)}</ul></div>
          ))}
        </div>
        <p className="fine">קובצי ה-JSON של כל התהליכים נמצאים בתיקייה workflows בריפו, ואפשר לייבא אותם ל-n8n.</p>
      </section>

      <section className="cta-band">
        <h2>רוצים לראות את זה עובד?</h2>
        <p>המערכת המלאה פתוחה במצב הדגמה: לקוחות, הזמנות, חשבוניות, לידים, שכר ועוזר AI.</p>
        <a className="btn primary big" href="#/app">כניסה למערכת</a>
      </section>
      <footer className="landing-foot">React + TypeScript · n8n · Airtable · Postgres · Qdrant · OpenAI</footer>
    </div>
  );
}
