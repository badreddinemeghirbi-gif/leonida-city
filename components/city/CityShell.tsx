'use client';

import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { City, Label } from '@/lib/city/engine';
import SiteNav from '../SiteNav';

type Tap = { px: number; py: number; ground: { x: number; y: number } | null };
export type MapDistrict = [string, string, number, number, number]; /* name, id, x, y, spots */
type Ctx = {
  city: City | null; ready: boolean; failed: boolean; districts: MapDistrict[];
  tapRef: React.RefObject<((t: Tap) => void) | null>;
  hoverRef: React.RefObject<((px: number, py: number) => string | null) | null>;
  setLabels: (districts: boolean, extra?: Label[]) => void;
  setLight: (m: number) => void; light: number;
};
const C = createContext<Ctx | null>(null);
export const useCity = () => { const c = useContext(C); if (!c) throw new Error('useCity outside the city'); return c; };
export const DAY = 640, SUNSET = 1176, NIGHT = 1290;
const BIG = new Set(['downtown', 'ocean-beach', 'vice-city-international-airport', 'port-gellhorn', 'ambrosia', 'key-lento', 'hamlet', 'waning-sands', 'capri', 'washington-beach', 'starfish-island', 'tequesta', 'rockridge', 'little-cuba']);

export default function CityShell({ children }: { children: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null);
  const [city, setCity] = useState<City | null>(null); const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const [districts, setDistricts] = useState<MapDistrict[]>([]); const [shown, setShown] = useState<{ d: boolean; extra: Label[] }>({ d: false, extra: [] });
  const [light, setLightState] = useState(SUNSET);
  const tapRef = useRef<((t: Tap) => void) | null>(null), hoverRef = useRef<((px: number, py: number) => string | null) | null>(null);
  const path = usePathname(); const front = path === '/'; const first = useRef(front);
  const setLabels = useCallback((d: boolean, extra: Label[] = []) => setShown({ d, extra }), []);
  const setLight = useCallback((m: number) => setLightState(m), []);

  useEffect(() => {
    let c: City | null = null, off = false;
    (async () => {
      try {
        const [{ City, VIEWS }, data] = await Promise.all([import('@/lib/city/engine'), fetch('/data/leonida-map.json').then((r) => r.json())]);
        if (off || !host.current || !labels.current) return;
        c = new City(host.current, labels.current); c.minutes = SUNSET;
        const tall = c.camera.aspect < 0.8; c.setView(first.current ? (tall ? VIEWS.arriveTall : VIEWS.arrive) : VIEWS.state);
        await c.load(); if (off) { c.dispose(); return; }
        await document.fonts.ready; c.setSign(getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif');
        c.start(); setDistricts(data.districts); setCity(c); setReady(true); (window as unknown as { __city?: City }).__city = c;
      } catch (e) { console.error(e); if (!off) setFailed(true); }
    })();
    return () => { off = true; c?.dispose(); };
  }, []);

  /* fade between times of day instead of jumping */
  useEffect(() => {
    if (!city) return; const a = city.minutes ?? light; let raf = 0, t0 = 0;
    const run = (n: number) => { t0 ||= n; const p = Math.min(1, (n - t0) / 1100); city.minutes = a + (light - a) * p * p * (3 - 2 * p); if (p < 1) raf = requestAnimationFrame(run); };
    raf = requestAnimationFrame(run); return () => cancelAnimationFrame(raf);
  }, [city, light]);

  useEffect(() => { if (!city || !host.current) return; const o = new IntersectionObserver(([e]) => (e.isIntersecting ? city.start() : city.stop()), { threshold: 0.02 }); o.observe(host.current); return () => o.disconnect(); }, [city]);

  useEffect(() => {
    if (!city) return; const out: Label[] = [...shown.extra];
    if (shown.d) for (const d of [...districts].sort((a, b) => Number(BIG.has(b[1])) - Number(BIG.has(a[1])))) if (!/County$/.test(d[0])) out.push({ id: d[1], x: d[2], y: d[3], h: 190, text: d[0], kind: 'district', min: BIG.has(d[1]) ? 1200 : 900, max: BIG.has(d[1]) ? 40000 : 12000 });
    city.setLabels(out);
  }, [city, districts, shown]);

  /* the front page shows the city as a moving picture; the map pages hand over the controls */
  useEffect(() => { if (!city) return; city.setInteractive(!front); if (front) { setLabels(false); setLight(SUNSET); city.reset(first.current ? 0 : 2400); city.drift = 0.3; first.current = false; } else city.drift = 0; }, [city, front, setLabels, setLight]);
  useEffect(() => {
    if (!city) return; city.onTap = (t) => tapRef.current?.(t);
    city.onMove = (x, y) => { const el = tip.current; if (!el) return; const t = hoverRef.current?.(x, y); el.style.opacity = t ? '1' : '0'; if (host.current) host.current.style.cursor = t ? 'pointer' : ''; if (t) { el.textContent = t; el.style.transform = `translate(${Math.min(x + 16, innerWidth - 260)}px,${y + 16}px)`; } };
  }, [city]);

  return (
    <C.Provider value={{ city, ready, failed, districts, tapRef, hoverRef, setLabels, setLight, light }}>
      <div className={front ? 'stage stage-front' : 'stage'}>
        <div ref={host} className="stage-canvas" data-ready={ready} />
        <div ref={labels} className="stage-labels" aria-hidden="true" />
        <div ref={tip} className="stage-tip" aria-hidden="true" />
        <SiteNav over />
        {!front && !ready && !failed && <p className="stage-wait" role="status">Loading the map</p>}
        {!front && failed && <p className="stage-wait" role="status">This browser can’t draw the 3D map. The <a href="/guide">guide</a> works everywhere.</p>}
        {path === '/map' && <LightSwitch light={light} setLight={setLight} />}
      </div>
      {children}
    </C.Provider>
  );
}
function LightSwitch({ light, setLight }: { light: number; setLight: (m: number) => void }) {
  return <div className="light" role="group" aria-label="Time of day">{([[DAY, 'Day'], [SUNSET, 'Sunset'], [NIGHT, 'Night']] as const).map(([m, t]) => <button key={t} aria-pressed={light === m} onClick={() => setLight(m)}>{t}</button>)}</div>;
}
