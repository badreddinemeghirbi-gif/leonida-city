'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DAY, useCity } from './CityShell';

type Pt = [number, number, number, number, number, string?, string?];
type Data = { groups: { name: string }[]; cats: { slug: string; name: string; g: number; n: number }[]; names: string[]; districts: [string, string, number, number, number][]; pts: Pt[] };
const FOUND = 'leonida-found';
const PAINT = ['#FF7A6E', '#FF9DBB', '#3CCFC9', '#FFC145', '#F0605A', '#F4F1E6', '#7CC4EA', '#F7A35C', '#B4D65C', '#C3D0D0'];
const PRESETS: [string, string, string[]][] = [
  ['Highlights', 'The best of everything', ['easter-eggs', 'standout-vehicles', 'unique-weapons', 'sights', 'safehouses', 'race-challenges', 'mini-golf', 'golf', 'rare-animals', 'criminal-compounds']],
  ['Collectibles', 'Flamingos, meteorites, doubloons and more', ['murals', 'ahol-street-art', 'book-swaps', 'cocaine-flamingos', 'doubloons', 'kenton-treasures', 'luxury-watches', 'reading', 'meditations', 'meteorites', 'scoop-containers', 'style-magazines', 'tattoo-magazines', 'underwater', 'playlists', 'waink-scans']],
  ['Cars', 'Rare cars, garages, mod shops', ['standout-vehicles', 'contact-cars', 'garages', 'mod-shops', 'pay-n-spray', 'car-meets']],
  ['Money', 'Safes, banks, stores to hit', ['safes', 'banks', 'jewelry-stores', 'pawn-shops', 'payday-loans', 'towable-atms']],
  ['Guns', 'Gun stores, ranges, unique weapons', ['gun-stores', 'shooting-ranges', 'unique-weapons']],
  ['Stunts', 'Jumps, knife flights, races', ['base-jumps', 'knife-flights', 'race-challenges', 'races', 'stunt-jumps', 'drone-races', 'under-the-bridge']],
  ['Clothes', 'Every kind of clothes shop, tattoos, hair', ['casual-street', 'footwear', 'formal', 'souvenir-swimwear', 'sportswear', 'thrift', 'tattoos', 'barbers']],
  ['Things to do', 'Pool, golf, fishing, arcades', ['arcade', 'basketball', 'fishing', 'golf', 'gyms', 'mini-golf', 'pool', 'random-events']],
];
const metres = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);

export default function MapPanel({ cat, spot, area }: { cat: string | null; spot: string | null; area: string | null }) {
  const { city, ready, setLabels, setLight, tapRef, hoverRef } = useCity();
  const [data, setData] = useState<Data | null>(null); const [on, setOn] = useState<Set<number>>(new Set()); const [found, setFound] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<number | null>(null); const [hide, setHide] = useState(false); const [q, setQ] = useState(''); const [open, setOpen] = useState(true); const [all, setAll] = useState(false); const [err, setErr] = useState(false); const [note, setNote] = useState('');
  const wide = () => innerWidth > 860; const flown = useRef(false);

  useEffect(() => { setLight(DAY); if (!wide()) setOpen(false); try { setFound(new Set(JSON.parse(localStorage.getItem(FOUND) ?? '[]'))); } catch {} }, [setLight]);
  useEffect(() => { fetch('/data/leonida-map.json').then((r) => r.json()).then(setData).catch(() => setErr(true)); }, []);
  const slugs = useCallback((d: Data, l: string[]) => new Set(l.map((s) => d.cats.findIndex((c) => c.slug === s)).filter((i) => i >= 0)), []);
  const title = useCallback((d: Data, i: number) => { const p = d.pts[i]; return (d.names[p[3]] || d.cats[p[2]].name).replace(/^"|"$/g, ''); }, []);

  /* what the address bar asks for */
  useEffect(() => {
    if (!data || !city || !ready) return; const st = () => city.flyTo({ x: wide() ? -4200 : -2500, y: 100, dist: wide() ? 29500 : 33000, tilt: 8, turn: 0 }, 2000);
    if (spot) { const i = data.pts.findIndex((p, k) => p[6] === spot || String(k) === spot); if (i >= 0) { setOn((o) => new Set([...o, data.pts[i][2]])); if (sel !== i) { setSel(i); fly(i); } flown.current = true; return; } }
    if (area) { const d = data.districts.find((x) => x[1] === area); if (d) { setOn(slugs(data, PRESETS[0][2])); city.flyTo({ x: d[2] - (wide() ? 500 : 0), y: d[3], dist: 2700, tilt: 34, turn: 0 }, 2200); flown.current = true; return; } }
    setOn(slugs(data, cat ? [cat] : PRESETS[0][2])); setSel(null); st();
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [data, city, ready, cat, spot, area]);

  const fly = (i: number) => { if (!data || !city) return; const p = data.pts[i]; const dist = Math.min(1500, Math.max(700, city.distance())); city.flyTo({ x: p[0] - (wide() ? dist * 0.12 : 0), y: p[1] - (wide() ? 0 : dist * 0.24), dist, tilt: 48 }, 1600); };
  const pick = (i: number) => { setSel(i); setNote(''); if (data) { setOn((o) => (o.has(data.pts[i][2]) ? o : new Set([...o, data.pts[i][2]]))); history.replaceState(null, '', `/map?spot=${data.pts[i][6] || i}`); } fly(i); };
  const close = () => { setSel(null); history.replaceState(null, '', '/map'); };

  const shown = useMemo(() => { if (!data) return []; const out: number[] = []; data.pts.forEach((p, i) => { if (on.has(p[2]) && !(hide && p[6] && found.has(p[6]))) out.push(i); }); return out; }, [data, on, hide, found]);
  useEffect(() => { if (!city || !ready || !data) return; city.setDots(shown.map((i) => { const p = data.pts[i], g = data.cats[p[2]].g; return { x: p[0], y: p[1], color: PAINT[g], glyph: g, on: !!p[6] && found.has(p[6]) }; })); }, [city, ready, data, shown, found]);
  useEffect(() => () => city?.setDots([]), [city]);

  useEffect(() => {
    if (!city || !data) return;
    const at = (px: number, py: number) => { let best = -1, bd = 24; for (const i of shown) { const p = data.pts[i]; const s = city.project(p[0], p[1], city.elevAt(p[0], p[1]) + 14); if (!s) continue; const d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = i; } } return best; };
    tapRef.current = (t) => { const i = at(t.px, t.py); if (i >= 0) pick(i); else if (t.ground && city.distance() > 7000) city.flyTo({ x: t.ground.x, y: t.ground.y, dist: 4200, tilt: 30 }, 1300); else close(); };
    hoverRef.current = (x, y) => { const i = at(x, y); return i >= 0 ? title(data, i) : null; };
    return () => { tapRef.current = null; hoverRef.current = null; };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [city, data, shown, tapRef, hoverRef]);
  useEffect(() => { const p = data && sel !== null ? data.pts[sel] : null; setLabels(true, p && data ? [{ id: 's', x: p[0], y: p[1], h: (city?.elevAt(p[0], p[1]) ?? 0) + 46, text: title(data, sel!), kind: 'pin' }] : []); }, [sel, data, city, setLabels, title]);

  const near = useMemo(() => {
    if (!data || sel === null) return []; const p = data.pts[sel]; const best = new Map<number, [number, number]>();
    data.pts.forEach((o, i) => { const c = data.cats[o[2]]; if (i === sel || o[2] === p[2] || c.slug === 'landmark-unnamed' || c.slug === 'landmark-real' || c.slug === 'bus-stops' || c.slug === 'ev-chargers') return; const d = Math.hypot(o[0] - p[0], o[1] - p[1]); const b = best.get(o[2]); if (d < 1500 && (!b || d < b[1])) best.set(o[2], [i, d]); });
    return [...best.values()].sort((a, b) => a[1] - b[1]).slice(0, 5);
  }, [data, sel]);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!data || s.length < 2) return []; const seen = new Set<string>(); const out: number[] = [];
    for (let i = 0; i < data.pts.length && out.length < 12; i++) { const n = title(data, i); if (data.cats[data.pts[i][2]].slug === 'landmark-unnamed' || !n.toLowerCase().includes(s) || seen.has(n)) continue; seen.add(n); out.push(i); }
    return out;
  }, [q, data, title]);
  const toggle = (l: number[], want: boolean) => setOn((o) => { const n = new Set(o); l.forEach((i) => (want ? n.add(i) : n.delete(i))); return n; });
  const mark = (id: string) => setFound((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); try { localStorage.setItem(FOUND, JSON.stringify([...n])); } catch {} return n; });
  const same = (l: string[]) => { if (!data) return false; const s = slugs(data, l); return s.size === on.size && [...s].every((i) => on.has(i)); };
  const p = data && sel !== null ? data.pts[sel] : null; const s = q.trim().toLowerCase();
  const legend = data ? [...new Set([...on].map((i) => data.cats[i].g))].sort((a, b) => a - b) : [];

  return (
    <>
      <aside className={open ? 'layers' : 'layers shut'} aria-label="What to show">
        <button className="layers-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide panel' : 'Choose what to show'}</button>
        {open && (
          <div className="layers-in">
            <h1>What are you looking for?</h1>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name of a place or thing" aria-label="Find on the map" />
            {err && <p className="err">The map data didn’t load. Reload the page to try again.</p>}
            {s.length > 1 ? (
              <ul className="found">{hits.map((i) => <li key={i}><button onClick={() => { pick(i); if (!wide()) setOpen(false); }}><b>{title(data!, i)}</b><span>{data!.cats[data!.pts[i][2]].name}{data!.pts[i][4] >= 0 ? `, ${data!.districts[data!.pts[i][4]][0]}` : ''}</span></button></li>)}{!hits.length && <li>Nothing by that name on the map.</li>}</ul>
            ) : data && (<>
              <div className="presets">{PRESETS.map(([t, d, l]) => <button key={t} aria-pressed={same(l)} onClick={() => { setOn(slugs(data, l)); setSel(null); if (!wide()) setOpen(false); }}><b>{t}</b><span>{d}</span></button>)}</div>
              <button className="link more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Close the full list' : `Choose from all ${data.cats.filter((c) => !c.slug.startsWith('landmark')).length} types`}</button>
              {all && data.groups.map((g, gi) => { const cats = data.cats.map((c, i) => ({ ...c, i })).filter((c) => c.g === gi && !c.slug.startsWith('landmark')); const full = cats.every((c) => on.has(c.i)); return (
                <section key={g.name}><h2><i style={{ background: PAINT[gi] }} />{g.name}<button onClick={() => toggle(cats.map((c) => c.i), !full)}>{full ? 'None' : 'All'}</button></h2><ul>{cats.map((c) => <li key={c.slug}><label><input type="checkbox" checked={on.has(c.i)} onChange={() => toggle([c.i], !on.has(c.i))} /><span>{c.name}</span><em>{c.n}</em></label></li>)}</ul></section>); })}
            </>)}
            <label className="check"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Hide what I’ve found{found.size ? ` (${found.size})` : ''}</label>
          </div>
        )}
      </aside>
      {p && data ? (
        <aside className="spot" aria-label={title(data, sel!)}>
          <button className="spot-x" onClick={close}>Close</button>
          <h2>{title(data, sel!)}</h2>
          <p><i style={{ background: PAINT[data.cats[p[2]].g] }} />{data.cats[p[2]].name}{p[4] >= 0 && <> in <Link href={`/location/${data.districts[p[4]][1]}`}>{data.districts[p[4]][0]}</Link></>}</p>
          {p[5] && <p className="spot-note">{p[5]}</p>}
          <div className="row">{p[6] && <button className="btn" onClick={() => mark(p[6]!)}>{found.has(p[6]) ? 'Found. Undo?' : 'Mark as found'}</button>}<button className="btn-2" onClick={async () => { const u = `${location.origin}/map?spot=${p[6] || sel}`; try { await navigator.clipboard.writeText(u); setNote('Link copied'); } catch { setNote(u); } }}>{note || 'Copy link'}</button></div>
          {near.length > 0 && <><h3>Close by</h3><ul>{near.map(([i, d]) => <li key={i}><button onClick={() => pick(i)}><i style={{ background: PAINT[data.cats[data.pts[i][2]].g] }} /><b>{title(data, i)}</b><span>{metres(d)}</span></button></li>)}</ul></>}
        </aside>
      ) : data && <p className={open ? 'legend with-panel' : 'legend'}>{legend.map((g) => <span key={g}><i style={{ background: PAINT[g] }} />{data.groups[g].name}</span>)}<b>{shown.length.toLocaleString('en')} places. Tap one for details.</b></p>}
    </>
  );
}
