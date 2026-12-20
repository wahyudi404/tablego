import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  BarChart3, ChefHat, Clock, Download, ExternalLink, LayoutGrid, LogOut, Moon,
  Pencil, Plus, QrCode, Receipt, Settings, Sun, Trash2, UtensilsCrossed, X,
} from 'lucide-react';
import { Logo, StatusPill, rp, rpShort, useTheme } from './shared';
import { downloadA4Sheet, downloadTableCard, tableUrl } from './qrCard';

const NAV = [
  ['dashboard', 'Dashboard', LayoutGrid, '/admin'],
  ['orders', 'Orders', Receipt, '/admin/orders'],
  ['menu', 'Menu', UtensilsCrossed, '/admin/menu'],
  ['tables', 'Tables & QR', QrCode, '/admin/tables'],
  ['reports', 'Reports', BarChart3, '/admin/reports'],
  ['settings', 'Settings', Settings, '/admin/settings'],
];
const TITLES = {
  dashboard: ['Dashboard', (r) => 'A quick look at ' + r.name + ' today.'],
  orders: ['Orders', () => 'Orders coming in from the tables.'],
  menu: ['Menu', () => 'Dishes and drinks guests can order.'],
  tables: ['Tables & QR', () => 'Print a QR card for every table.'],
  reports: ['Reports', (r) => 'Sales summary for ' + r.name + '.'],
  settings: ['Settings', () => 'Restaurant profile and staff accounts.'],
};

function Bars({ days, height }) {
  const max = Math.max(1, ...days.map((d) => d.revenue));
  return (
    <div className="bars" style={height ? { height } : null}>
      {days.map((d, i) => (
        <div key={i} className="bar-col">
          <span className="bar-val">{d.revenue ? rpShort(d.revenue) : ''}</span>
          <div className="bar-track">
            <div className={'bar-fill' + (d.is_today ? ' today' : '')} style={{ height: (d.revenue / max * 100) + '%' }} />
          </div>
          <span className="bar-day">{d.label}</span>
          {d.orders !== undefined ? <span className="bar-day">{d.orders} orders</span> : null}
        </div>
      ))}
    </div>
  );
}

function LineChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const pts = days.map((d, i) => [20 + i * 46, 92 - (d.revenue / max) * 74]);
  return (
    <svg viewBox="0 0 320 118" style={{ width: '100%', height: 104 }} aria-hidden="true">
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#14161a" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#14161a" />)}
      {days.map((d, i) => (
        <text key={i} x={pts[i][0]} y="114" textAnchor="middle" fontSize="11" fontWeight="600" fill="rgba(20,22,26,.65)">{d.label}</text>
      ))}
    </svg>
  );
}

function Donut({ completed, cooking, fresh }) {
  const total = completed + cooking + fresh;
  const pct = total ? Math.round(completed / total * 100) : 0;
  const r = 52, c = 2 * Math.PI * r;
  const seg = (n) => (total ? n / total * c : 0);
  return (
    <div style={{ position: 'relative', width: 150, height: 150, margin: '6px auto' }}>
      <svg viewBox="0 0 140 140" style={{ width: 150, height: 150, transform: 'rotate(-90deg)' }}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--lime-soft)" strokeWidth="17" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--lav)" strokeWidth="17"
          strokeDasharray={seg(cooking) + ' ' + c} strokeDashoffset={-seg(completed)} />
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--black)" strokeWidth="17"
          strokeDasharray={seg(completed) + ' ' + c} />
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--lime)" strokeWidth="17"
          strokeDasharray={seg(fresh) + ' ' + c} strokeDashoffset={-(seg(completed) + seg(cooking))} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 30, fontWeight: 800 }}>{pct}%</span>
        <span className="muted" style={{ fontSize: 12.5 }}>completed</span>
      </div>
    </div>
  );
}

function OrderCard({ order, compact }) {
  const next = { new: ['cooking', 'Start cooking'], cooking: ['completed', 'Complete'] }[order.status];
  const setStatus = (status) => router.post('/admin/orders/' + order.id + '/status', { status }, { preserveScroll: true });
  return (
    <article className="card" style={{ padding: compact ? 18 : 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontWeight: 800 }}>{order.code} · {order.table_name}</div>
          <div className="muted" style={{ fontSize: 13 }}>{order.customer_name}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 800 }}>{rp(order.total)}</div>
          <StatusPill status={order.status} />
        </div>
      </div>
      <div style={{ marginTop: 10 }}>
        {order.items.map((i) => (
          <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, padding: '2px 0' }}>
            <span>{i.qty} × {i.name}{i.note ? <span className="muted"> · {i.note}</span> : null}</span>
            <span className="muted">{rp(i.qty * i.price)}</span>
          </div>
        ))}
      </div>
      {(next || order.status === 'new' || order.status === 'cooking') ? (
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          {next ? <button type="button" className="btn btn-lime" style={{ flex: 1, padding: '10px 14px' }} onClick={() => setStatus(next[0])}>{next[1]}</button> : null}
          <button type="button" className="btn btn-ghost" style={{ padding: '10px 16px' }} onClick={() => setStatus('cancelled')}>Cancel</button>
        </div>
      ) : null}
    </article>
  );
}

function Dashboard({ stats, orders }) {
  const last7Revenue = stats.last7.reduce((s, d) => s + d.revenue, 0);
  const last7Orders = stats.last7.reduce((s, d) => s + d.orders, 0);
  const catMax = Math.max(1, ...stats.category_sales.map((c) => Number(c.revenue)));
  const catColors = ['var(--lime)', 'var(--lav)', 'var(--black)', 'var(--lime)'];
  const waiting = orders.filter((o) => o.status === 'new' || o.status === 'cooking');
  return (
    <div className="bento">
      <section className="card card-lime span4">
        <div className="card-head">
          <h2 className="card-title"><Receipt size={16} /> Orders today</h2>
          <span className="pill pill-white">Today</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className="big-num">{stats.today_orders}</span>
          <span className="pill pill-white">{rp(stats.today_revenue)} revenue</span>
        </div>
        <p style={{ fontSize: 13.5, fontWeight: 600, opacity: .75 }}>
          {stats.today_new} new · {stats.today_cooking} cooking · {stats.today_completed} completed
        </p>
        <LineChart days={stats.last7} />
      </section>

      <section className="card span4">
        <div className="card-head">
          <h2 className="card-title"><Clock size={16} /> Order status today</h2>
          <span className="pill pill-soft">Today</span>
        </div>
        <Donut completed={stats.today_completed} cooking={stats.today_cooking} fresh={stats.today_new} />
        {[['New', stats.today_new, 'var(--lime)'], ['Cooking', stats.today_cooking, 'var(--lav)'], ['Completed', stats.today_completed, 'var(--black)']].map(([label, n, color]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '4px 0' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }} />{label}
            </span>
            <strong>{n}</strong>
          </div>
        ))}
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
          {stats.today_cancelled ? stats.today_cancelled + ' order(s) cancelled today.' : 'No orders cancelled today.'}
        </p>
      </section>

      <div className="span4" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="card card-lav" style={{ flex: 1 }}>
          <div className="card-head">
            <h2 className="card-title"><Receipt size={16} /> Revenue, last 7 days</h2>
            <span className="pill pill-white">7 days</span>
          </div>
          <div className="big-num" style={{ fontSize: 34 }}>{rp(last7Revenue)}</div>
          <p className="muted" style={{ fontSize: 13.5, margin: '8px 0 14px' }}>
            {last7Orders} orders · average {rp(Math.round(last7Revenue / 7))} per day
          </p>
          <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
            {stats.last7.map((d, i) => (
              <span key={i} style={{ flex: 1, height: 6, borderRadius: 999, background: d.revenue ? 'var(--black)' : 'rgba(20,22,26,.18)' }} />
            ))}
          </div>
          <Link href="/admin/reports" className="btn btn-ghost" style={{ padding: '9px 18px' }}>View reports →</Link>
        </section>
        <div className="split-half">
          <section className="card card-black" style={{ padding: 18 }}>
            <h2 className="card-title" style={{ fontSize: 14 }}><ChefHat size={15} /> New</h2>
            <div className="big-num" style={{ color: 'var(--lime)', fontSize: 36, margin: '8px 0 4px' }}>{stats.active_new}</div>
            <p style={{ fontSize: 12.5, opacity: .75, margin: 0 }}>orders waiting to be cooked</p>
          </section>
          <section className="card" style={{ padding: 18 }}>
            <h2 className="card-title" style={{ fontSize: 14 }}><Clock size={15} /> Cooking</h2>
            <div className="big-num" style={{ fontSize: 36, margin: '8px 0 4px' }}>{stats.active_cooking}</div>
            <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>orders in the kitchen now</p>
          </section>
        </div>
      </div>

      <section className="card span4">
        <div className="card-head">
          <h2 className="card-title"><BarChart3 size={16} /> Sales, last 7 days</h2>
          <span className="pill pill-soft">7 days</span>
        </div>
        <Bars days={stats.last7.map((d) => ({ ...d, orders: undefined }))} />
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Revenue per day, cancelled orders excluded.</p>
      </section>

      <section className="card span4">
        <div className="card-head">
          <h2 className="card-title"><UtensilsCrossed size={16} /> Sales by category</h2>
        </div>
        {stats.category_sales.length ? stats.category_sales.map((c, i) => (
          <div key={c.name} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
              <strong>{c.name}</strong>
              <span className="muted">{c.qty} items · {rp(c.revenue)}</span>
            </div>
            <div className="progress"><div style={{ width: (Number(c.revenue) / catMax * 100) + '%', background: catColors[i % catColors.length] }} /></div>
          </div>
        )) : <p className="muted" style={{ fontSize: 14 }}>No sales yet this week.</p>}
        {stats.category_sales.length ? (
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
            {stats.category_sales.reduce((s, c) => s + Number(c.qty), 0)} items sold this week
          </p>
        ) : null}
      </section>

      <section className="card span4">
        <div className="card-head">
          <h2 className="card-title"><Receipt size={16} /> Needs attention</h2>
          <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Kitchen queue</span>
        </div>
        {waiting.length ? waiting.slice(0, 3).map((o) => (
          <div key={o.id} className="order-row">
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{o.table_name} · {o.customer_name}</div>
              <div className="muted" style={{ fontSize: 13 }}>{o.items.reduce((s, i) => s + i.qty, 0)} items · {rp(o.total)}</div>
            </div>
            <StatusPill status={o.status} />
          </div>
        )) : (
          <div style={{ background: 'var(--lime-soft)', borderRadius: 18, padding: 18 }}>
            <div style={{ fontWeight: 800 }}>Queue is clear</div>
            <p className="muted" style={{ fontSize: 13.5, margin: '4px 0 0' }}>Every order is done. New orders will show up here.</p>
          </div>
        )}
      </section>

      <section className="card span12">
        <div className="card-head">
          <h2 className="card-title"><Clock size={16} /> Recent orders</h2>
          <Link href="/admin/orders" className="muted" style={{ fontSize: 13.5, fontWeight: 700 }}>All orders</Link>
        </div>
        {orders.length ? orders.slice(0, 5).map((o) => (
          <div key={o.id} className="order-row">
            <div>
              <div style={{ fontWeight: 800, fontSize: 14.5 }}>{o.code} · {o.table_name}</div>
              <div className="muted" style={{ fontSize: 13 }}>{o.customer_name} · {o.items.reduce((s, i) => s + i.qty, 0)} items</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 800 }}>{rp(o.total)}</div>
              <StatusPill status={o.status} />
            </div>
          </div>
        )) : <p className="muted" style={{ fontSize: 14, margin: 0 }}>No orders yet. Share the table QR cards to get started.</p>}
      </section>
    </div>
  );
}

function Orders({ ordersPage, orderFilter }) {
  const shown = ordersPage?.data || [];
  const go = (url) => { if (url) router.get(url, {}, { preserveScroll: true }); };
  return (
    <>
      <div className="filter-row">
        {[['active', 'Active'], ['new', 'New'], ['cooking', 'Cooking'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['all', 'All']].map(([key, label]) => (
          <button key={key} type="button" className={'filter-pill' + (orderFilter === key ? ' active' : '')}
            onClick={() => router.get('/admin/orders', { status: key }, { preserveScroll: true })}>{label}</button>
        ))}
      </div>
      {shown.length ? (
        <div className="table-grid">{shown.map((o) => <OrderCard key={o.id} order={o} />)}</div>
      ) : <section className="card"><p className="muted" style={{ margin: 0 }}>No orders here yet.</p></section>}
      {ordersPage && ordersPage.total > 20 ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 20 }}>
          <button type="button" className="btn btn-ghost" disabled={!ordersPage.prev_page_url}
            onClick={() => go(ordersPage.prev_page_url)}>Previous</button>
          <span className="muted" style={{ fontSize: 13.5, fontWeight: 700 }}>
            Page {ordersPage.current_page} of {ordersPage.last_page}
          </span>
          <button type="button" className="btn btn-ghost" disabled={!ordersPage.next_page_url}
            onClick={() => go(ordersPage.next_page_url)}>Next</button>
        </div>
      ) : null}
    </>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-head">
          <h2 className="card-title" style={{ fontSize: 18 }}>{title}</h2>
          <button type="button" className="icon-circle" style={{ width: 36, height: 36 }} onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function MenuAdmin({ categories }) {
  const [itemForm, setItemForm] = useState(null);
  const [catName, setCatName] = useState('');
  const saveItem = (e) => {
    e.preventDefault();
    const data = { ...itemForm, price: Number(itemForm.price), available: !!itemForm.available };
    if (itemForm.id) router.put('/admin/menu-items/' + itemForm.id, data, { onSuccess: () => setItemForm(null), preserveScroll: true });
    else router.post('/admin/menu-items', data, { onSuccess: () => setItemForm(null), preserveScroll: true });
  };
  return (
    <>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
        <button type="button" className="btn btn-black" disabled={!categories.length}
          onClick={() => setItemForm({ category_id: categories[0]?.id, name: '', description: '', price: '', image_url: '', available: true })}>
          <Plus size={16} /> Add dish
        </button>
        <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); router.post('/admin/categories', { name: catName }, { onSuccess: () => setCatName(''), preserveScroll: true }); }}>
          <input className="field" style={{ width: 190 }} placeholder="New category" value={catName} onChange={(e) => setCatName(e.target.value)} />
          <button type="submit" className="btn btn-ghost" disabled={!catName.trim()}>Add category</button>
        </form>
      </div>
      {categories.map((c) => (
        <section key={c.id} style={{ marginBottom: 26 }}>
          <div className="card-head">
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{c.name}</h2>
            <button type="button" className="icon-circle" style={{ width: 36, height: 36 }} aria-label={'Delete ' + c.name}
              onClick={() => { if (confirm('Delete category ' + c.name + ' and its dishes?')) router.delete('/admin/categories/' + c.id, { preserveScroll: true }); }}>
              <Trash2 size={15} />
            </button>
          </div>
          <div className="menu-grid">
            {c.items.map((item) => (
              <article key={item.id} className="dish" style={{ opacity: item.available ? 1 : .6 }}>
                {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" /> : <div style={{ height: 150, background: 'var(--lav-soft)' }} />}
                <div className="dish-body">
                  <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>{item.name}</h3>
                  {item.description ? <p className="muted" style={{ margin: 0, fontSize: 13 }}>{item.description}</p> : null}
                  <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
                    <span style={{ fontWeight: 800 }}>{rp(item.price)}</span>
                    <span style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-circle" style={{ width: 36, height: 36 }} aria-label="Edit" onClick={() => setItemForm({ ...item, image_url: item.image_url || '', description: item.description || '' })}><Pencil size={15} /></button>
                      <button type="button" className="icon-circle" style={{ width: 36, height: 36 }} aria-label="Delete"
                        onClick={() => { if (confirm('Delete ' + item.name + '?')) router.delete('/admin/menu-items/' + item.id, { preserveScroll: true }); }}><Trash2 size={15} /></button>
                    </span>
                  </div>
                  {!item.available ? <span className="pill pill-soft" style={{ alignSelf: 'flex-start' }}>Sold out</span> : null}
                </div>
              </article>
            ))}
          </div>
          {!c.items.length ? <p className="muted" style={{ fontSize: 14 }}>No dishes in this category yet.</p> : null}
        </section>
      ))}
      {!categories.length ? <section className="card"><p className="muted" style={{ margin: 0 }}>Start by adding a category, then add your dishes.</p></section> : null}
      {itemForm ? (
        <Modal title={itemForm.id ? 'Edit dish' : 'Add dish'} onClose={() => setItemForm(null)}>
          <form onSubmit={saveItem} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div><label className="flabel">Name</label>
              <input className="field" required value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} /></div>
            <div><label className="flabel">Category</label>
              <select className="field" value={itemForm.category_id} onChange={(e) => setItemForm({ ...itemForm, category_id: Number(e.target.value) })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
            <div><label className="flabel">Description</label>
              <input className="field" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} /></div>
            <div><label className="flabel">Price (Rp)</label>
              <input className="field" type="number" min="0" required value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} /></div>
            <div><label className="flabel">Photo URL</label>
              <input className="field" type="url" placeholder="https://…" value={itemForm.image_url} onChange={(e) => setItemForm({ ...itemForm, image_url: e.target.value })} /></div>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, fontWeight: 600 }}>
              <input type="checkbox" checked={!!itemForm.available} onChange={(e) => setItemForm({ ...itemForm, available: e.target.checked })} />
              Available to order
            </label>
            <button type="submit" className="btn btn-black" style={{ padding: 13 }}>Save dish</button>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

function QrImage({ code }) {
  const ref = useRef(null);
  useEffect(() => {
    QRCode.toCanvas(ref.current, tableUrl(code), { width: 288, margin: 1, color: { dark: '#14161a', light: '#ffffff' } })
      .then(() => { if (ref.current) { ref.current.style.width = '144px'; ref.current.style.height = '144px'; } })
      .catch(() => {});
  }, [code]);
  return <canvas ref={ref} width={288} height={288} />;
}

function QrCardPreview({ table, restaurant }) {
  return (
    <div className="qr-preview">
      <span className="qr-rest">{restaurant.name}</span>
      <div className="qr-title">Order Here</div>
      <p className="qr-sub">Scan the QR to view the menu &amp; order</p>
      <div><span className="qr-frame"><QrImage code={table.code} /></span></div>
      <span className="qr-table">{table.name}</span>
      <div className="qr-steps">
        <span className="qr-step"><i style={{ background: '#c8f04b' }}>1</i>Scan QR</span>
        <span className="qr-step"><i style={{ background: '#b7a6f5' }}>2</i>Choose dishes</span>
        <span className="qr-step"><i style={{ background: '#ffffff' }}>3</i>Order served</span>
      </div>
      <p className="qr-foot">Pay at the cashier · TableGo</p>
    </div>
  );
}

function TablesAdmin({ tables, restaurant }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', seats: 4 });
  const [editing, setEditing] = useState(null);
  return (
    <>
      <div className="qr-actions">
        {tables.length ? (
          <button type="button" className="btn btn-lime" onClick={() => downloadA4Sheet(restaurant.name, tables)}>
            <Download size={16} /> Download all cards
          </button>
        ) : null}
        <button type="button" className="btn btn-black" onClick={() => { setForm({ name: '', seats: 4 }); setAdding(true); }}>
          <Plus size={16} /> Add table
        </button>
      </div>
      <div className="qr-grid">
        {tables.map((t) => (
          <article key={t.id} className="qr-card">
            <h3>{t.name}</h3>
            <p className="qr-meta">{t.seats ?? 4} seats · code {t.code}</p>
            <QrCardPreview table={t} restaurant={restaurant} />
            <div className="qr-btns">
              <button type="button" className="btn btn-lime" onClick={() => downloadTableCard(restaurant.name, t)}>
                <Download size={15} /> Download card
              </button>
              <a className="btn btn-black" href={'/?meja=' + t.code} target="_blank" rel="noreferrer">Open menu</a>
            </div>
            <div className="qr-icons">
              <button type="button" className="icon-circle" aria-label="Edit table" onClick={() => setEditing({ ...t, seats: t.seats ?? 4 })}><Pencil size={15} /></button>
              <button type="button" className="icon-circle" aria-label="Delete table"
                onClick={() => { if (confirm('Delete ' + t.name + '?')) router.delete('/admin/tables/' + t.id, { preserveScroll: true }); }}><Trash2 size={15} /></button>
            </div>
          </article>
        ))}
      </div>
      {!tables.length ? <section className="card"><p className="muted" style={{ margin: 0 }}>No tables yet. Add your first table to get its QR card.</p></section> : null}
      {adding ? (
        <Modal title="Add table" onClose={() => setAdding(false)}>
          <form onSubmit={(e) => { e.preventDefault(); router.post('/admin/tables', form, { onSuccess: () => setAdding(false), preserveScroll: true }); }}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div><label className="flabel">Table name</label>
              <input className="field" required placeholder="Table 9" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="flabel">Seats</label>
              <input className="field" type="number" min="1" max="20" required value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} /></div>
            <button type="submit" className="btn btn-black" style={{ padding: 13 }}>Add table</button>
          </form>
        </Modal>
      ) : null}
      {editing ? (
        <Modal title="Edit table" onClose={() => setEditing(null)}>
          <form onSubmit={(e) => { e.preventDefault(); router.put('/admin/tables/' + editing.id, { name: editing.name, seats: editing.seats }, { onSuccess: () => setEditing(null), preserveScroll: true }); }}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div><label className="flabel">Table name</label>
              <input className="field" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div><label className="flabel">Seats</label>
              <input className="field" type="number" min="1" max="20" required value={editing.seats} onChange={(e) => setEditing({ ...editing, seats: e.target.value })} /></div>
            <button type="submit" className="btn btn-black" style={{ padding: 13 }}>Save table</button>
          </form>
        </Modal>
      ) : null}
    </>
  );
}

function Reports({ stats }) {
  const bestMax = Math.max(1, ...stats.best_sellers.map((b) => Number(b.qty)));
  return (
    <div className="bento">
      <section className="card span8">
        <div className="card-head">
          <h2 className="card-title"><BarChart3 size={16} /> Sales this week</h2>
          <span className="pill pill-soft">{rp(stats.week_revenue)} · {stats.week_orders} orders</span>
        </div>
        <Bars days={stats.week_days} height={190} />
      </section>
      <section className="card span4">
        <div className="card-head">
          <h2 className="card-title"><UtensilsCrossed size={16} /> Best sellers this week</h2>
        </div>
        {stats.best_sellers.length ? stats.best_sellers.map((b, i) => (
          <div key={b.name} style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 6 }}>
              <strong>{i + 1}. {b.name}</strong>
              <span className="muted">{b.qty} sold · {rp(b.revenue)}</span>
            </div>
            <div className="progress"><div style={{ width: (Number(b.qty) / bestMax * 100) + '%', background: i === 0 ? 'var(--lime)' : 'var(--lav)' }} /></div>
          </div>
        )) : <p className="muted" style={{ fontSize: 14, margin: 0 }}>No sales yet this week.</p>}
      </section>
      <section className="card card-lav span4">
        <h2 className="card-title"><Receipt size={16} /> Revenue this week</h2>
        <div className="big-num" style={{ fontSize: 34, marginTop: 12 }}>{rp(stats.week_revenue)}</div>
        <p className="muted" style={{ fontSize: 13.5, marginBottom: 0 }}>{stats.week_orders} orders so far</p>
      </section>
      <section className="card span8">
        <div className="card-head"><h2 className="card-title"><UtensilsCrossed size={16} /> Sales by category</h2></div>
        {stats.category_sales.length ? stats.category_sales.map((c) => (
          <div key={c.name} className="order-row">
            <strong style={{ fontSize: 14.5 }}>{c.name}</strong>
            <span className="muted" style={{ fontSize: 14 }}>{c.qty} items · {rp(c.revenue)}</span>
          </div>
        )) : <p className="muted" style={{ fontSize: 14, margin: 0 }}>No sales yet this week.</p>}
      </section>
    </div>
  );
}

function SettingsAdmin({ restaurant, accounts, user }) {
  const profile = useForm({
    restaurant_name: restaurant.name, restaurant_tagline: restaurant.tagline || '',
    restaurant_cover_url: restaurant.cover_url || '', restaurant_address: restaurant.address || '',
    restaurant_phone: restaurant.phone || '',
  });
  const account = useForm({ name: '', username: '', role: 'cashier', password: '' });
  const password = useForm({ current_password: '', password: '', password_confirmation: '' });
  const isAdmin = user.role === 'admin';
  return (
    <div className="bento">
      <section className="card span6">
        <h2 className="card-title" style={{ fontSize: 17, marginBottom: 16 }}>Restaurant profile</h2>
        <form onSubmit={(e) => { e.preventDefault(); profile.put('/admin/settings', { preserveScroll: true }); }}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="flabel">Restaurant name</label>
            <input className="field" disabled={!isAdmin} value={profile.data.restaurant_name} onChange={(e) => profile.setData('restaurant_name', e.target.value)} /></div>
          <div><label className="flabel">Tagline</label>
            <input className="field" disabled={!isAdmin} value={profile.data.restaurant_tagline} onChange={(e) => profile.setData('restaurant_tagline', e.target.value)} /></div>
          <div><label className="flabel">Cover photo URL</label>
            <input className="field" type="url" disabled={!isAdmin} placeholder="https://…" value={profile.data.restaurant_cover_url} onChange={(e) => profile.setData('restaurant_cover_url', e.target.value)} /></div>
          <div className="split-half">
            <div><label className="flabel">Address</label>
              <input className="field" disabled={!isAdmin} value={profile.data.restaurant_address} onChange={(e) => profile.setData('restaurant_address', e.target.value)} /></div>
            <div><label className="flabel">Phone</label>
              <input className="field" disabled={!isAdmin} value={profile.data.restaurant_phone} onChange={(e) => profile.setData('restaurant_phone', e.target.value)} /></div>
          </div>
          {isAdmin ? <button type="submit" className="btn btn-black" disabled={profile.processing} style={{ padding: 13 }}>Save profile</button> : null}
        </form>
      </section>
      <div className="span6" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="card">
          <h2 className="card-title" style={{ fontSize: 17, marginBottom: 8 }}>Staff accounts</h2>
          {accounts.map((a) => (
            <div key={a.id} className="order-row">
              <div>
                <div style={{ fontWeight: 800, fontSize: 14.5 }}>{a.name}</div>
                <div className="muted" style={{ fontSize: 13 }}>@{a.username}</div>
              </div>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="pill pill-soft">{a.role}</span>
                {isAdmin && a.id !== undefined && a.username !== user.username ? (
                  <button type="button" className="icon-circle" style={{ width: 34, height: 34 }} aria-label="Delete account"
                    onClick={() => { if (confirm('Delete account @' + a.username + '?')) router.delete('/admin/accounts/' + a.id, { preserveScroll: true }); }}>
                    <Trash2 size={14} />
                  </button>
                ) : null}
              </span>
            </div>
          ))}
          {isAdmin ? (
            <form onSubmit={(e) => { e.preventDefault(); account.post('/admin/accounts', { preserveScroll: true, onSuccess: () => account.reset() }); }}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
              <div className="split-half">
                <input className="field" placeholder="Name" required value={account.data.name} onChange={(e) => account.setData('name', e.target.value)} />
                <input className="field" placeholder="Username" required value={account.data.username} onChange={(e) => account.setData('username', e.target.value)} />
              </div>
              <div className="split-half">
                <select className="field" value={account.data.role} onChange={(e) => account.setData('role', e.target.value)}>
                  <option value="cashier">Cashier</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="admin">Admin</option>
                </select>
                <input className="field" type="password" placeholder="Password" required value={account.data.password} onChange={(e) => account.setData('password', e.target.value)} />
              </div>
              <button type="submit" className="btn btn-lime" disabled={account.processing}>Add account</button>
            </form>
          ) : null}
        </section>
        <section className="card">
          <h2 className="card-title" style={{ fontSize: 17, marginBottom: 16 }}>Change my password</h2>
          <form onSubmit={(e) => { e.preventDefault(); password.put('/admin/password', { preserveScroll: true, onSuccess: () => password.reset() }); }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input className="field" type="password" placeholder="Current password" required value={password.data.current_password} onChange={(e) => password.setData('current_password', e.target.value)} />
            <div className="split-half">
              <input className="field" type="password" placeholder="New password" required value={password.data.password} onChange={(e) => password.setData('password', e.target.value)} />
              <input className="field" type="password" placeholder="Repeat new password" required value={password.data.password_confirmation} onChange={(e) => password.setData('password_confirmation', e.target.value)} />
            </div>
            <button type="submit" className="btn btn-black" disabled={password.processing}>Change password</button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function Admin(props) {
  const { section, user, restaurant, stats, orders, orders_page, order_filter, categories, tables, accounts } = props;
  const [dark, toggleTheme] = useTheme();
  const [title, subtitle] = TITLES[section] || TITLES.dashboard;
  useEffect(() => {
    const id = setInterval(() => router.reload({ preserveScroll: true, preserveState: true }), 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <Logo restaurantName={restaurant.name} light />
        </div>
        <nav>
          {NAV.map(([key, label, Icon, href]) => (
            <Link key={key} href={href} className={'side-link' + (section === key ? ' active' : '')}>
              <Icon size={18} /> {label}
              {key === 'orders' && stats.active_new > 0 ? (
                <span className="pill pill-lime" style={{ marginLeft: 'auto', padding: '1px 9px' }}>{stats.active_new}</span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div style={{ marginTop: 'auto', padding: '0 8px', fontSize: 12.5, color: '#9aa1ad' }}>
          {user.name} · {user.username}
        </div>
      </aside>
      <main className="admin-main">
        <div className="admin-head">
          <div>
            <h1>{title}</h1>
            <p>{subtitle(restaurant)}</p>
          </div>
          <div className="head-icons">
            <a className="icon-circle" href="/" target="_blank" rel="noreferrer" aria-label="View customer home" title="View customer home">
              <ExternalLink size={18} />
            </a>
            <button type="button" className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode" title="Dark mode">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button type="button" className="icon-circle" onClick={() => router.post('/logout')} aria-label="Sign out" title="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
        {section === 'dashboard' ? <Dashboard stats={stats} orders={orders} /> : null}
        {section === 'orders' ? <Orders ordersPage={orders_page} orderFilter={order_filter} /> : null}
        {section === 'menu' ? <MenuAdmin categories={categories} /> : null}
        {section === 'tables' ? <TablesAdmin tables={tables} restaurant={restaurant} /> : null}
        {section === 'reports' ? <Reports stats={stats} /> : null}
        {section === 'settings' ? <SettingsAdmin restaurant={restaurant} accounts={accounts} user={user} /> : null}
      </main>
      <nav className="bottom-nav">
        {NAV.map(([key, label, Icon, href]) => (
          <Link key={key} href={href} className={section === key ? 'active' : ''}>
            <Icon size={19} />{label.replace(' & QR', '')}
          </Link>
        ))}
      </nav>
    </div>
  );
}
