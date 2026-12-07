// Illustrations built in code: a phone running a bot conversation, a mini dashboard and an invoice.
import { useEffect, useRef, useState } from 'react';
import type { Msg } from '../lib/content';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** true once the element has scrolled into view (stays true). */
export function useInView<T extends Element>(margin = '-10% 0px') {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: margin });
    io.observe(el); return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}

/** Counts from 0 to `to` once `run` turns true. */
export function useCountUp(to: number, run: boolean, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (reduced()) { setV(to); return; }
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to, run, ms]);
  return v;
}

/** A phone that plays a conversation message by message, with a typing indicator before bot replies. */
export function PhoneChat({ title, sub, chat, play = true, loop = false }: { title: string; sub: string; chat: Msg[]; play?: boolean; loop?: boolean }) {
  const [n, setN] = useState(0), [typing, setTyping] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { setN(0); }, [chat]);
  useEffect(() => {
    if (!play) return;
    if (reduced()) { setN(chat.length); return; }
    if (n >= chat.length) { if (!loop) return; const t = setTimeout(() => setN(0), 4000); return () => clearTimeout(t); }
    const next = chat[n], isBot = next[0] !== 'u';
    const t1 = setTimeout(() => setTyping(isBot), n ? 500 : 300);
    const t2 = setTimeout(() => { setTyping(false); setN(n + 1); }, (n ? 500 : 300) + (isBot ? 1100 : 700));
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [n, play, chat, loop]);
  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight, behavior: 'smooth' }); }, [n, typing]);
  return (
    <div className="phone-mock" role="img" aria-label={`שיחה לדוגמה: ${title}`}>
      <div className="phone-top"><span className="avatar" aria-hidden="true">AI</span><div><b>{title}</b><small>{typing ? 'מקליד…' : sub}</small></div></div>
      <div className="phone-body" ref={body}>
        {chat.slice(0, n).map(([who, text], i) => <div key={i} className={'pb ' + (who === 'u' ? 'pb-me' : who === 'b' ? 'pb-bot' : 'pb-sys')}>{text}</div>)}
        {typing && <div className="pb pb-bot typing" aria-hidden="true"><i /><i /><i /></div>}
      </div>
      <div className="phone-input" aria-hidden="true"><span>הודעה</span><i /></div>
    </div>
  );
}

const BARS = [42, 58, 51, 64, 88, 72];

/** Mini dashboard window: revenue counts up and the bars grow when it comes into view. */
export function DashMock() {
  const [ref, seen] = useInView<HTMLDivElement>('0px');
  const v = useCountUp(34031.2, seen);
  return (
    <div className={'dash-mock' + (seen ? ' on' : '')} ref={ref} aria-hidden="true">
      <div className="dm-bar"><i /><i /><i /><span>AI-ERP · סקירה</span></div>
      <div className="dm-body">
        <div className="dm-num"><small>הכנסות כולל מע"מ</small><b>₪{v.toLocaleString('he-IL', { maximumFractionDigits: 0 })}</b></div>
        <div className="dm-chart">{BARS.map((h, i) => <span key={i} style={{ height: h + '%', transitionDelay: i * 90 + 'ms' }} className={i === 5 ? 'now' : ''} />)}</div>
        <div className="dm-rows">
          <span><i className="led-dot ok" />INV-00013 · סטודיו ברק<em>₪890.90</em></span>
          <span><i className="led-dot info" />INV-00014 · בתור להפקה<em>₪585.00</em></span>
        </div>
      </div>
    </div>
  );
}

/** A paper invoice with a "sent" stamp. */
export function InvoiceMock() {
  return (
    <div className="inv-mock" aria-hidden="true">
      <div className="im-head"><b>חשבונית מס-קבלה</b><span>INV-00013</span></div>
      <div className="im-line"><span>מדפסת HP LaserJet Pro</span><span>₪755.00</span></div>
      <div className="im-line"><span>מע"מ 18%</span><span>₪135.90</span></div>
      <div className="im-total"><span>לתשלום</span><b>₪890.90</b></div>
      <div className="im-stamp">נשלחה במייל ✓</div>
    </div>
  );
}
