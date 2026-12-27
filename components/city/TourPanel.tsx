'use client';
import Link from 'next/link'; import { useCallback, useEffect, useState } from 'react'; import { useCity } from './CityShell'; import type { Stop } from '@/lib/tour';
const HOLD = 13000;
export default function TourPanel({ stops }: { stops: Stop[] }) {
  const { city, ready, setLabels, setLight } = useCity(); const [i, setI] = useState(0); const [play, setPlay] = useState(true); const s = stops[i];
  const go = useCallback((n: number) => setI((n + stops.length) % stops.length), [stops.length]);
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) setPlay(false); }, []);
  useEffect(() => { setLabels(false, [{ id: 't', x: s.view.x, y: s.view.y, h: 130, text: s.name, kind: 'pin' }]); }, [s, setLabels]);
  useEffect(() => {
    if (!city || !ready) return; setLight(s.light); const wide = innerWidth > 860; const t = (s.view.turn * Math.PI) / 180; const side = wide ? s.view.dist * 0.14 : 0, back = wide ? 0 : s.view.dist * 0.2;
    city.drift = 0; city.flyTo({ ...s.view, x: s.view.x - Math.cos(t) * side - Math.sin(t) * back, y: s.view.y + Math.sin(t) * side - Math.cos(t) * back }, 3200, () => { city.drift = 1.1; });
    return () => { city.drift = 0; };
  }, [city, ready, s, setLight]);
  useEffect(() => { if (!play || !ready) return; const t = setTimeout(() => go(i + 1), HOLD); return () => clearTimeout(t); }, [play, ready, i, go]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (/INPUT|BUTTON/.test((e.target as HTMLElement).tagName) && e.key === ' ') return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); if (e.key === ' ') { e.preventDefault(); setPlay((p) => !p); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [i, go]);
  return (
    <section className="tour" aria-label="Tour of Leonida">
      <ol className="tour-bar">{stops.map((q, k) => <li key={q.id}><button aria-label={`Stop ${k + 1}, ${q.name}`} aria-current={k === i} onClick={() => go(k)}><i className={k < i ? 'full' : k === i ? (play && ready ? 'run' : 'full') : ''} key={`${k}-${i}-${play}`} style={{ animationDuration: `${HOLD}ms` }} /></button></li>)}</ol>
      <p className="dim">Stop {i + 1} of {stops.length}, {s.county}</p>
      <h1>{s.name}</h1><p>{s.line}</p>
      <ul className="tour-facts">{s.facts.map(([n, c]) => <li key={n}><b>{c}</b>{n}</li>)}</ul>
      {s.cars.length > 0 && <p className="tour-x"><b>Rare cars here:</b> {s.cars.join(', ')}</p>}
      {s.secret && <p className="tour-x"><b>Easter egg:</b> {s.secret}</p>}
      <div className="row"><button className="btn-2" onClick={() => go(i - 1)}>Back</button><button className="btn-2" onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Play'}</button><button className="btn" onClick={() => go(i + 1)}>Next stop</button></div>
      <p className="tour-links"><Link href={`/location/${s.id}`}>Everything in {s.name}</Link><Link href={`/map?area=${s.id}`}>Open on the map</Link></p>
    </section>
  );
}
