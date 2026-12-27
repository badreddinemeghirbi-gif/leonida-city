'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Search from './Search';

const LINKS: [string, string][] = [['/map', 'Map'], ['/guide', 'Guide'], ['/secrets', 'Secrets'], ['/tour', 'Tour'], ['/quiz', 'Quiz'], ['/progress', 'My progress'], ['/forum', 'Forum']];
const GUIDE = ['/guide', '/missions', '/cheats', '/collectibles', '/garage', '/weapons', '/locations', '/location'];

export default function SiteNav({ over = false }: { over?: boolean }) {
  const path = usePathname(); const [open, setOpen] = useState(false); const dlg = useRef<HTMLDialogElement>(null); const [find, setFind] = useState(false);
  useEffect(() => { setOpen(false); setFind(false); }, [path]);
  useEffect(() => { const d = dlg.current; if (!d) return; if (find && !d.open) d.showModal(); if (!find && d.open) d.close(); }, [find]);
  useEffect(() => { const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) { e.preventDefault(); setFind(true); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const on = (h: string) => (h === '/guide' ? GUIDE.some((g) => path === g || path.startsWith(g + '/')) : path === h || path.startsWith(h + '/'));
  return (
    <header className={over ? 'nav nav-over' : 'nav'}>
      <Link href="/" className="mark" aria-label="Leonida City, home">Leonida City</Link>
      <nav id="nav-links" className={open ? 'nav-links open' : 'nav-links'} aria-label="Main">{LINKS.map(([h, t]) => <Link key={h} href={h} aria-current={on(h) ? 'page' : undefined}>{t}</Link>)}</nav>
      <div className="nav-end">
        <button className="nav-find" onClick={() => setFind(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3a7 7 0 105 12l5 5 1.500-1.500-5-5A7 7 0 0010 3zm0 2.200a4.800 4.800 0 110 9.600 4.800 4.800 0 010-9.600z" /></svg>Search</button>
        <button className="nav-toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      </div>
      <dialog ref={dlg} className="finder" aria-label="Search" onClose={() => setFind(false)} onClick={(e) => { if (e.target === dlg.current) setFind(false); }}>{find && <><Search auto onGo={() => setFind(false)} /><button className="link" onClick={() => setFind(false)}>Close search</button></>}</dialog>
    </header>
  );
}
