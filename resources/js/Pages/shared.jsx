import { useState } from 'react';
import { ChefHat } from 'lucide-react';

export function Logo({ restaurantName, light }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
      <span className="logo-tile"><ChefHat size={22} /></span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 800, fontSize: 18, lineHeight: 1.1 }}>TableGo</span>
        {restaurantName ? (
          <span style={{ display: 'block', fontSize: 12.5, color: light ? '#c9ccd4' : 'var(--dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 170 }}>{restaurantName}</span>
        ) : null}
      </span>
    </span>
  );
}

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const toggle = () => {
    const next = !dark; setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try { localStorage.setItem('tablego-theme', next ? 'dark' : 'light'); } catch (e) {}
  };
  return [dark, toggle];
}

export const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
export const rpShort = (n) => {
  n = Number(n || 0);
  if (n >= 1000000) return 'Rp' + (n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + 'jt';
  if (n >= 1000) return Math.round(n / 1000) + 'rb';
  return 'Rp' + n;
};

export const STATUS = {
  new: { label: 'New', cls: 'pill-lime' },
  cooking: { label: 'Cooking', cls: 'pill-lav' },
  completed: { label: 'Completed', cls: 'pill-black' },
  cancelled: { label: 'Cancelled', cls: 'pill-soft' },
};

export function StatusPill({ status }) {
  const s = STATUS[status] || STATUS.new;
  return <span className={'pill ' + s.cls}>{s.label}</span>;
}

export const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content
  || document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] && decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)[1]);
