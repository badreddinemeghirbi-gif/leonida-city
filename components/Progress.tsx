'use client';
import Link from 'next/link'; import { useEffect, useState } from 'react';
type Data = { cats: { slug: string; name: string; g: number; n: number }[]; pts: (string | number)[][] };
const read = (k: string) => { try { return new Set<string>(JSON.parse(localStorage.getItem(k) ?? '[]')); } catch { return new Set<string>(); } };
export default function Progress({ missions, full = false }: { missions: number; full?: boolean }) {
  const [m, setM] = useState(0); const [rows, setRows] = useState<{ slug: string; name: string; g: number; n: number; d: number }[] | null>(null);
  useEffect(() => { setM(read('leonida-missions-done').size); const f = read('leonida-found'); fetch('/data/leonida-map.json').then((r) => r.json()).then((d: Data) => { const c = new Map<number, number>(); for (const p of d.pts) if (p[6] && f.has(String(p[6]))) c.set(Number(p[2]), (c.get(Number(p[2])) ?? 0) + 1); setRows(d.cats.map((x, i) => ({ ...x, d: c.get(i) ?? 0 }))); }).catch(() => {}); }, []);
  const sum = (g: number) => (rows ?? []).filter((r) => r.g === g).reduce((a, r) => [a[0] + r.d, a[1] + r.n], [0, 0]);
  const bars: [string, string, number, number][] = [['Story missions', '/missions', m, missions], ['Collectibles', '/collectibles', ...(sum(0) as [number, number])], ['Card sets', '/collectibles', ...(sum(1) as [number, number])], ['Stunts and races', '/collectibles', ...(sum(3) as [number, number])], ['Rare cars seen', '/garage', rows?.find((r) => r.slug === 'standout-vehicles')?.d ?? 0, rows?.find((r) => r.slug === 'standout-vehicles')?.n ?? 68]];
  const Bar = ({ t, h, d, n }: { t: string; h: string; d: number; n: number }) => <li><Link href={h}>{t}</Link><span>{d.toLocaleString('en')} of {n.toLocaleString('en')}</span><progress value={d} max={n || 1} aria-label={t} /></li>;
  return (<>
    <ul className="bars">{bars.map(([t, h, d, n]) => <Bar key={t} t={t} h={h} d={d} n={n} />)}</ul>
    {full && rows && <><h2>Type by type</h2><ul className="bars two">{rows.filter((r) => r.g === 0 || r.g === 1 || r.g === 3).map((r) => <Bar key={r.slug} t={r.name} h={`/map?cat=${r.slug}`} d={r.d} n={r.n} />)}</ul></>}
  </>);
}
