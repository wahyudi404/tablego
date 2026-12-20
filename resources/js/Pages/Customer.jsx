import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Minus, Moon, Plus, Receipt, Sun, X } from 'lucide-react';
import { Logo, StatusPill, rp, useTheme } from './shared';

export default function Customer({ restaurant, categories, tables, lockedTable }) {
  const [dark, toggleTheme] = useTheme();
  const locked = useMemo(() => tables.find((t) => t.code === lockedTable) || null, [tables, lockedTable]);
  const [table, setTable] = useState(() => locked || null);
  const [cat, setCat] = useState('all');
  const [cart, setCart] = useState({}); // id -> {qty, note}
  const [name, setName] = useState('');
  const [checkout, setCheckout] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { if (locked) setTable(locked); }, [locked]);

  // Always open the customer home from the top so the header and hero
  // are never clipped by a restored scroll position.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('tg-last-order') || 'null'); } catch (e) {}
    if (!saved?.trackToken) return;
    let alive = true;
    const load = () => fetch('/track/' + saved.trackToken, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null)).then((o) => { if (alive && o) setLastOrder(o); }).catch(() => {});
    load();
    const id = setInterval(load, 4000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const items = useMemo(() => categories.flatMap((c) => c.items.map((i) => ({ ...i, categoryName: c.name }))), [categories]);
  const visible = items.filter((i) => cat === 'all' || i.category_id === cat);
  const lines = Object.entries(cart).filter(([, v]) => v.qty > 0)
    .map(([id, v]) => ({ item: items.find((i) => i.id === Number(id)), ...v })).filter((l) => l.item);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.item.price, 0);

  const setQty = (item, qty) => setCart((c) => ({ ...c, [item.id]: { qty: Math.max(0, qty), note: c[item.id]?.note || '' } }));
  const setNote = (item, note) => setCart((c) => ({ ...c, [item.id]: { qty: c[item.id]?.qty || 0, note } }));

  const submit = async () => {
    if (!table || !name.trim() || !lines.length) return;
    setSending(true); setError('');
    try {
      const token = decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] || '');
      const res = await fetch('/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': token },
        body: JSON.stringify({
          table_code: table.code, customer_name: name.trim(),
          items: lines.map((l) => ({ menu_item_id: l.item.id, qty: l.qty, note: l.note || null })),
        }),
      });
      if (!res.ok) throw new Error('failed');
      const order = await res.json();
      try { localStorage.setItem('tg-last-order', JSON.stringify({ orderId: order.id, tableCode: order.table_code, trackToken: order.track_token })); } catch (e) {}
      setLastOrder(order); setCart({}); setCheckout(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError('Your order could not be sent. Please try again.');
    } finally { setSending(false); }
  };

  return (
    <div className="cust-wrap">
      <header className="cust-head">
        <Logo restaurantName={restaurant.name} />
        <button type="button" className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode" title="Dark mode">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      <section className="hero">
        {restaurant.cover_url ? <img src={restaurant.cover_url} alt="" /> : null}
        <div className="hero-body">
          <span className="pill pill-lime">{restaurant.name}</span>
          <h1 style={{ fontSize: 'clamp(28px,5vw,40px)', fontWeight: 800, margin: '12px 0 6px', letterSpacing: '-.02em' }}>Order from your table</h1>
          <p style={{ margin: 0, opacity: .85, fontSize: 14.5 }}>{restaurant.tagline}</p>
          {table ? (
            <p style={{ marginTop: 16 }}>
              <span className="pill pill-white">You are at {table.name}</span>
              {!locked ? (
                <button type="button" onClick={() => setTable(null)} style={{ marginLeft: 10, background: 'transparent', border: 0, color: '#fff', fontWeight: 700, fontSize: 13.5, textDecoration: 'underline' }}>Change table</button>
              ) : null}
            </p>
          ) : null}
        </div>
      </section>

      {lastOrder ? (
        <section className="card" style={{ marginTop: 16, padding: 20 }}>
          <div className="card-head" style={{ marginBottom: 8 }}>
            <h2 className="card-title"><Receipt size={17} /> Your last order</h2>
            <StatusPill status={lastOrder.status} />
          </div>
          <p className="muted" style={{ margin: '0 0 8px', fontSize: 13.5 }}>
            {lastOrder.code} · {lastOrder.table_name} · {lastOrder.customer_name}
          </p>
          {lastOrder.items.map((i) => (
            <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '3px 0' }}>
              <span>{i.qty} × {i.name}{i.note ? <span className="muted"> · {i.note}</span> : null}</span>
              <span style={{ fontWeight: 700 }}>{rp(i.qty * i.price)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--line)', marginTop: 10, paddingTop: 10, fontWeight: 800 }}>
            <span>Total · pay at the cashier</span><span>{rp(lastOrder.total)}</span>
          </div>
          <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, margin: '10px 0 0' }}>
            <Clock size={14} />
            {lastOrder.status === 'new' && 'Your order is in. The kitchen will start on it soon.'}
            {lastOrder.status === 'cooking' && 'Your order is being cooked.'}
            {lastOrder.status === 'completed' && 'Your order is ready. Enjoy your meal!'}
            {lastOrder.status === 'cancelled' && 'This order was cancelled. Please ask our staff if you need help.'}
          </p>
        </section>
      ) : null}

      {!table ? (
        <section style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Choose your table</h2>
          <p className="muted" style={{ fontSize: 14, margin: '6px 0 0' }}>Pick the table you are sitting at to see the menu.</p>
          <div className="table-pick">
            {tables.map((t) => (
              <button key={t.id} type="button" onClick={() => setTable(t)}>{t.name}</button>
            ))}
          </div>
          {!tables.length ? <p className="muted" style={{ marginTop: 16 }}>No tables yet. Please ask our staff.</p> : null}
        </section>
      ) : (
        <>
          <div className="cat-row">
            <button type="button" className={'filter-pill' + (cat === 'all' ? ' active' : '')} onClick={() => setCat('all')}>All</button>
            {categories.map((c) => (
              <button key={c.id} type="button" className={'filter-pill' + (cat === c.id ? ' active' : '')} onClick={() => setCat(c.id)}>{c.name}</button>
            ))}
          </div>
          <div className="dish-grid">
            {visible.map((item) => {
              const qty = cart[item.id]?.qty || 0;
              return (
                <article key={item.id} className="dish" style={{ opacity: item.available ? 1 : .55 }}>
                  {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" /> : <div className="dish-photo-empty" />}
                  <div className="dish-body">
                    <span className="pill pill-soft dish-badge" style={{ alignSelf: 'flex-start' }}>{item.categoryName}</span>
                    <h3 className="dish-name">{item.name}</h3>
                    <p className="muted dish-desc">{item.description || ''}</p>
                    <div className="dish-foot">
                      <span style={{ fontWeight: 800 }}>{rp(item.price)}</span>
                      {!item.available ? <span className="pill pill-soft">Sold out</span> : qty === 0 ? (
                        <button type="button" className="btn btn-lime" style={{ padding: '8px 16px' }} onClick={() => setQty(item, 1)}>
                          <Plus size={15} /> Add
                        </button>
                      ) : (
                        <span className="qty-ctl">
                          <button type="button" aria-label="Less" onClick={() => setQty(item, qty - 1)}><Minus size={15} /></button>
                          <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 800, fontSize: 14 }}>{qty}</span>
                          <button type="button" className="add" aria-label="More" onClick={() => setQty(item, qty + 1)}><Plus size={15} /></button>
                        </span>
                      )}
                    </div>
                    <div className="dish-note">
                      {qty > 0 ? (
                        <input className="field" style={{ padding: '8px 12px', fontSize: 13 }} placeholder="Add a note"
                          value={cart[item.id]?.note || ''} onChange={(e) => setNote(item, e.target.value)} />
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {!visible.length ? <p className="muted" style={{ marginTop: 20 }}>The menu is being prepared. Please check back soon.</p> : null}
        </>
      )}

      {count > 0 && table ? (
        <div className="cart-bar">
          <span style={{ fontSize: 14, fontWeight: 700 }}>{count} item{count > 1 ? 's' : ''} · {rp(total)}</span>
          <button type="button" className="btn btn-lime" onClick={() => setCheckout(true)}>Review order</button>
        </div>
      ) : null}

      {checkout ? (
        <div className="modal-back" onClick={() => setCheckout(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-head">
              <h2 className="card-title" style={{ fontSize: 18 }}>Your order · {table?.name}</h2>
              <button type="button" className="icon-circle" style={{ width: 36, height: 36 }} onClick={() => setCheckout(false)} aria-label="Close"><X size={16} /></button>
            </div>
            {lines.map((l) => (
              <div key={l.item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '5px 0' }}>
                <span>{l.qty} × {l.item.name}{l.note ? <span className="muted"> · {l.note}</span> : null}</span>
                <span style={{ fontWeight: 700 }}>{rp(l.qty * l.item.price)}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--line)', marginTop: 10, paddingTop: 10, fontWeight: 800 }}>
              <span>Total</span><span>{rp(total)}</span>
            </div>
            <p className="muted" style={{ fontSize: 13 }}>Pay at the cashier after your meal.</p>
            <label className="flabel" htmlFor="cust-name">Your name</label>
            <input id="cust-name" className="field" placeholder="e.g. Budi" value={name} onChange={(e) => setName(e.target.value)} />
            {error ? <p style={{ color: '#dc2626', fontSize: 13.5, fontWeight: 600 }}>{error}</p> : null}
            <button type="button" className="btn btn-black" style={{ width: '100%', marginTop: 16, padding: 14 }}
              disabled={!name.trim() || sending} onClick={submit}>
              <Check size={17} /> {sending ? 'Sending…' : 'Send order'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
