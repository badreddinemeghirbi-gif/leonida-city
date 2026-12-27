'use client';
import { useState } from 'react';
export type Weapon = { slug: string; name: string; class: string; unique: boolean; variantOf: string | null };
export default function WeaponList({ weapons }: { weapons: Weapon[] }) {
  const [q, setQ] = useState(''); const [u, setU] = useState(false); const s = q.trim().toLowerCase(); const list = weapons.filter((w) => (!u || w.unique) && (!s || w.name.toLowerCase().includes(s))); const name = new Map(weapons.map((w) => [w.slug, w.name]));
  return (<><div className="tools"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a weapon" aria-label="Find a weapon" /><button className="tab" aria-pressed={u} onClick={() => setU(!u)}>Unique only</button><span>{list.length} showing</span></div>
    {[...new Set(weapons.map((w) => w.class))].map((c) => { const l = list.filter((w) => w.class === c); return l.length ? <section key={c}><h2>{c}</h2><ul className="cols">{l.map((w) => <li key={w.slug} id={w.slug}><span>{w.name}</span>{w.unique && <span className="soft">{w.variantOf && name.get(w.variantOf) ? `Unique ${name.get(w.variantOf)}` : 'Unique'}</span>}</li>)}</ul></section> : null; })}</>);
}
