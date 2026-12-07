import { ils, type Row } from '../lib/format';

/** Revenue (Total of issued invoices) for the last 6 months; bars flow right→left like the page. */
export function RevenueChart({ invoices }: { invoices: Row[] }) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { y: d.getFullYear(), m: d.getMonth(), sum: 0 };
  });
  invoices.forEach(i => {
    const d = new Date(i.IssueDate || i.createdTime), b = months.find(x => x.y === d.getFullYear() && x.m === d.getMonth());
    if (b) b.sum += Number(i.Total) || 0;
  });
  const W = 720, H = 200, top = 22, base = H - 26, slot = W / 6, bw = 56;
  const max = Math.max(...months.map(b => b.sum)) || 1;
  const p = Math.pow(10, Math.floor(Math.log10(max))), nice = p * (max / p > 5 ? 10 : max / p > 2 ? 5 : 2);
  const y = (v: number) => base - (v / nice) * (base - top);
  const short = (n: number) => (n >= 1000 ? '₪' + (n / 1000).toLocaleString('he-IL', { maximumFractionDigits: 1 }) + 'K' : '₪' + Math.round(n));
  const best = months.reduce((a, b) => (b.sum > a.sum ? b : a));
  return (
    <section className="chart">
      <h2>הכנסות לפי חודש <small>כולל מע"מ, חשבוניות שהופקו בלבד. החודש הנוכחי בירוק.</small></h2>
      <svg viewBox={`0 0 ${W + 48} ${H}`} role="img" aria-label="הכנסות בששת החודשים האחרונים">
        {[0, 0.5, 1].map(f => (
          <g key={f}>
            <line className="grid" x1={0} x2={W} y1={y(nice * f)} y2={y(nice * f)} />
            <text x={W + 6} y={y(nice * f) + 4} textAnchor="start">{short(nice * f)}</text>
          </g>
        ))}
        {months.map((b, i) => {
          const cx = W - slot * (i + 0.5), h = base - y(b.sum), x = cx - bw / 2, r = Math.min(4, h), last = i === 5;
          const label = new Date(b.y, b.m, 1).toLocaleDateString('he-IL', { month: 'short' });
          const d = `M${x},${base} V${base - h + r} Q${x},${base - h} ${x + r},${base - h} H${x + bw - r} Q${x + bw},${base - h} ${x + bw},${base - h + r} V${base} Z`;
          return (
            <g key={i} className={'bar' + (last ? ' now' : '') + (b === best || last ? ' show' : '')} tabIndex={0} aria-label={`${label}: ${ils(b.sum)}`}>
              <title>{`${label} ${b.y}: ${ils(b.sum)}`}</title>
              <rect className="hit" x={cx - slot / 2} y={top - 18} width={slot} height={base - top + 18} />
              {h > 0 && <path d={d} />}
              <text className="val" x={cx} y={base - h - 7} textAnchor="middle">{short(b.sum)}</text>
              <text x={cx} y={H - 6} textAnchor="middle">{label}</text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
