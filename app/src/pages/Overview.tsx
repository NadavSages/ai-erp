import { Page } from '../components/Shell';
import { RevenueChart } from '../components/RevenueChart';
import { Loading, cStatus, DataTable } from '../components/ui';
import { TaskList } from './Ops';
import { ils, newest } from '../lib/format';
import { useTables } from '../lib/api';

export function Overview() {
  const { data, error, loading } = useTables('Invoices', 'Leads', 'Tasks', 'Products', 'Orders', 'ErrorLog');
  return (
    <Page title="סקירה" sub="מצב העסק כרגע">
      <Loading error={error} loading={loading} />
      {data && (() => {
        const issued = data.Invoices.filter(i => i.Status === 'Issued' || i.Status === 'Validated');
        const revenue = issued.reduce((s, i) => s + (Number(i.Total) || 0), 0);
        const vat = issued.reduce((s, i) => s + (Number(i.VatAmount) || 0), 0);
        const failed = data.Invoices.filter(i => i.Status === 'Error').length;
        const queued = data.Invoices.filter(i => i.Status === 'Queued').length;
        const open = data.Tasks.filter(t => t.Status !== 'Done').sort(newest);
        const toInvoice = data.Orders.filter(o => o.Status === 'New' || o.Status === 'Paid').length;
        const errors = data.ErrorLog.filter(e => e.Status !== 'Resolved').length;
        return (
          <>
            <div className="readout">
              <div><label>הכנסות כולל מע"מ</label><div className="main-num">{ils(revenue)}</div><div className="note">מ-{issued.length} חשבוניות שהופקו</div></div>
              <div><label>מע"מ לתשלום</label><div className="sub">{ils(vat)}</div></div>
              <div><label>בתור להפקה</label><div className="sub">{queued}</div><div className="note">חשבונית כל 10 שניות</div></div>
              <div><label>חשבוניות שנדחו</label><div className="sub">{failed}</div><div className="note">{failed ? 'נפתחה משימת תיקון' : 'הכול תקין'}</div></div>
            </div>
            <div className="strip">
              <a href="#/app/tasks"><b>{open.length}</b><span>משימות פתוחות</span></a>
              <a href="#/app/orders"><b>{toInvoice}</b><span>הזמנות שממתינות לחשבונית</span></a>
              <a href="#/app/leads"><b>{data.Leads.filter(l => l.Status === 'Replied').length}</b><span>לידים שענו מתוך {data.Leads.length}</span></a>
              <a href="#/app/errors"><b>{errors}</b><span>שגיאות אוטומציה פתוחות</span></a>
            </div>
            <RevenueChart invoices={issued} />
            <div className="cols">
              <section><h2>משימות פתוחות <a href="#/app/tasks">לכל המשימות</a></h2><TaskList rows={open.slice(0, 5)} table="Tasks" /></section>
              <section><h2>חשבוניות אחרונות <a href="#/app/invoices">לכל החשבוניות</a></h2>
                <DataTable rows={[...data.Invoices].sort(newest).slice(0, 6)} cols={[
                  { key: 'InvoiceNumber', label: 'מספר', render: r => r.InvoiceNumber || '—' },
                  { key: 'CustomerName', label: 'לקוח', render: r => r.CustomerName || r.CustomerId },
                  { key: 'Total', label: 'סה"כ', money: true, render: r => ils(r.Total ?? '') }, cStatus]} />
              </section>
            </div>
          </>
        );
      })()}
    </Page>
  );
}
