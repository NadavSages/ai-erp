import { describe, expect, it } from 'vitest';
import { parseItems, totals } from './format';
import { payroll } from '../pages/Payroll';

describe('invoice math (same rules as WF1)', () => {
  it('sums VAT-inclusive lines and extracts 18% VAT, rounded to agorot', () => {
    expect(totals([{ name: 'a', qty: 2, price: 99.99 }, { name: 'b', qty: 1, price: 0.05 }])).toEqual({ amount: 169.52, vat: 30.51, total: 200.03 });
  });
  it('reads Items JSON from Airtable and survives bad input', () => {
    expect(parseItems('[{"name":"x","qty":1,"price":5}]')).toHaveLength(1);
    expect(parseItems('not json')).toEqual([]);
    expect(parseItems(undefined)).toEqual([]);
  });
});

describe('payroll', () => {
  const emps = [{ id: 'e1', createdTime: '', Name: 'A', ChatId: '1', HourlyRate: 50, Active: true },
                { id: 'e2', createdTime: '', Name: 'B', ChatId: '2', HourlyRate: 40, Active: false }];
  const shift = (chat: string, iso: string, h: number, open = false) =>
    ({ id: chat + iso, createdTime: iso, ChatId: chat, ClockIn: iso, ...(open ? {} : { ClockOut: iso, Hours: h }) });
  const att = [shift('1', '2026-11-03T08:00:00Z', 8), shift('1', '2026-11-04T08:00:00Z', 7.5),
               shift('1', '2026-10-30T08:00:00Z', 9), shift('1', '2026-11-05T08:00:00Z', 0, true)];
  it('pays closed shifts of the chosen month only, hours × rate', () => {
    const p = payroll(emps, att, '2026-11');
    expect(p.totalHours).toBe(15.5);
    expect(p.totalPay).toBe(775);
    expect(p.rows.map(r => r.Name)).toEqual(['A']); // inactive B with no shifts is hidden
  });
});
