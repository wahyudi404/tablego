import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowRight, ChefHat, Eye, EyeOff, Moon, QrCode, Sun, UtensilsCrossed } from 'lucide-react';
import { Logo, useTheme } from './shared';

export default function Login({ restaurantName, errors }) {
  const [dark, toggleTheme] = useTheme();
  const [show, setShow] = useState(false);
  const form = useForm({ username: '', password: '' });
  const submit = (e) => { e.preventDefault(); form.post('/login'); };
  return (
    <div className="login-wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0' }}>
        <Logo restaurantName={null} />
        <button type="button" className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode" title="Dark mode">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      <div className="login-grid">
        <section className="card card-lime" style={{ padding: 28 }}>
          <span className="pill pill-white">{restaurantName || 'Dapur Nusantara'}</span>
          <h1 style={{ fontSize: 'clamp(30px,4vw,36px)', fontWeight: 800, lineHeight: 1.15, margin: '16px 0 8px' }}>
            Orders from every table, in one place.
          </h1>
          <p style={{ fontSize: 14, fontWeight: 500, opacity: .8, margin: 0, lineHeight: 1.6 }}>
            Guests scan the table QR and order from their phone. Your kitchen and cashier see every order as it comes in.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 24 }}>
            {[[QrCode, 'Table QR', 'scan and order'], [ChefHat, 'Kitchen', 'live order queue'], [UtensilsCrossed, 'Menu', 'easy to manage']].map(([Icon, t, s]) => (
              <div key={t} className="hero-tile">
                <Icon size={19} style={{ margin: '0 auto 4px' }} />
                <div style={{ fontSize: 14, fontWeight: 800 }}>{t}</div>
                <div style={{ fontSize: 12, opacity: .75 }}>{s}</div>
              </div>
            ))}
          </div>
        </section>
        <section className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 6px' }}>Staff sign in</h2>
          <p className="muted" style={{ fontSize: 14, margin: '0 0 22px' }}>Sign in to manage orders, menu, and tables.</p>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="flabel" htmlFor="username">Username</label>
              <input id="username" className="field" placeholder="Your username" autoComplete="username"
                value={form.data.username} onChange={(e) => form.setData('username', e.target.value)} />
            </div>
            <div>
              <label className="flabel" htmlFor="password">Password</label>
              <div style={{ position: 'relative' }}>
                <input id="password" className="field" type={show ? 'text' : 'password'} placeholder="Your password" autoComplete="current-password"
                  value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} />
                <button type="button" onClick={() => setShow(!show)} aria-label="Show password"
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 0, background: 'transparent', color: 'var(--dim)', display: 'flex' }}>
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {errors?.username ? <p style={{ color: '#dc2626', fontSize: 13.5, fontWeight: 600, margin: 0 }}>{errors.username}</p> : null}
            <button className="btn btn-black" type="submit" disabled={form.processing} style={{ width: '100%', padding: 14 }}>
              Sign in <ArrowRight size={17} />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
