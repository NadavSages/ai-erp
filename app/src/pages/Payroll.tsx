import { useState } from 'react';
import { Page } from '../components/Shell';
import { DataTable, Loading } from '../components/ui';
import { useTables } from '../lib/api';
import { hm, hrs, ils, monthLabel, ym, type Row } from '../lib/format';

/** Gross pay per employee for one month: closed shifts × hourly rate. Exported for the self-check test. */
export function payroll(emps: Row[], att: Row[], month: string) {
  const inMonth = att.filter(a => a.ClockIn && a.ClockOut && ym(a.ClockIn) === month).sort((a, b) => String(b.ClockIn).localeCompare(String(a.ClockIn)));
  const rows = emps.map((e): Row => {
    const mine = inMonth.filter(a => String(a.ChatId) === String(e.ChatId));
    const hours = mine.reduce((s, a) => s + (Number(a.Hours) || 0), 0);
    return { ...e, shifts: mine.length, hours, pay: hours * (Number(e.HourlyRate) || 0) };
  }).filter(r => r.Active || r.shifts).sort((a, b) => b.pay - a.pay);
  return { inMonth, rows, totalPay: rows.reduce((s, r) => s + r.pay, 0), totalHours: rows.reduce((s, r) => s + r.hours, 0) };
}

export function Payroll() {
  const { data, error, loading } = useTables('Employees', 'Attendance');
  const [pick, setPick] = useState('');
  return (
    <Page title="נוכחות ושכר" sub="עובדים מחתימים כניסה ויציאה בבוט הטלגרם של העובדים (WF20). השכר = שעות × תעריף שעתי">
      <Loading error={error} loading={loading} />
      {data && (() => {
        const att = data.Attendance;
        const months = [...new Set(att.filter(a => a.ClockOut).map(a => ym(a.ClockIn)))].sort().reverse();
        const month = months.includes(pick) ? pick : months[0] || ym(new Date());
        const { inMonth, rows, totalPay, totalHours } = payroll(data.Employees, att, month);
        const onShift = att.filter(a => a.ClockIn && !a.ClockOut);
        return (
          <>
            <p><label>חודש: <select value={month} onChange={e => setPick(e.target.value)}>
              {months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select></label></p>
            <div className="readout three">
              <div><label>עלות שכר ב{monthLabel(month)}</label><div className="main-num">{ils(totalPay)}</div><div className="note">ברוטו לפי שעות × תעריף, לפני ניכויים</div></div>
              <div><label>שעות עבודה</label><div className="sub">{hrs(totalHours)}</div><div className="note">ב-{inMonth.length} משמרות</div></div>
              <div><label>במשמרת עכשיו</label><div className="sub">{onShift.length}</div><div className="note">{onShift.map(a => a.Employee).join(', ') || 'אף אחד'}</div></div>
            </div>
            <section><h2>שכר לפי עובד</h2>
              <DataTable rows={rows} cols={[{ key: 'Name', label: 'עובד' }, { key: 'Role', label: 'תפקיד' }, { key: 'shifts', label: 'משמרות' },
                { key: 'hours', label: 'שעות', render: r => hrs(r.hours) }, { key: 'HourlyRate', label: 'תעריף', money: true, render: r => ils(r.HourlyRate) },
                { key: 'pay', label: 'שכר ברוטו', money: true, render: r => <b>{ils(r.pay)}</b> }]} /></section>
            {onShift.length > 0 && <section className="gap"><h2>משמרות פתוחות</h2>
              <DataTable rows={onShift} cols={[{ key: 'Employee', label: 'עובד' }, { key: 'ClockIn', label: 'כניסה', render: r => hm(r.ClockIn) }]} /></section>}
            <section className="gap"><h2>יומן משמרות ({inMonth.length})</h2>
              <DataTable rows={inMonth} empty="אין משמרות בחודש הזה." cols={[{ key: 'Employee', label: 'עובד' }, { key: 'ClockIn', label: 'כניסה', render: r => hm(r.ClockIn) },
                { key: 'ClockOut', label: 'יציאה', render: r => hm(r.ClockOut) }, { key: 'Hours', label: 'שעות', render: r => hrs(Number(r.Hours) || 0) }]} /></section>
          </>
        );
      })()}
    </Page>
  );
}
