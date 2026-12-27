import Link from 'next/link'; import type { Metadata } from 'next'; import raw from '@/data/secrets.json'; import Safes, { type Safe } from '@/components/guide/Safes'; import MiniMap from '@/components/MiniMap'; import AdUnit from '@/components/AdUnit';
type I = { name: string; at: string; area: string; areaId: string; x: number; y: number; key: string; note: string }; const S = raw as unknown as Record<string, I[]> & { safes: (I & Safe)[] };
const eggs = S['easter-eggs']; const portal = eggs.filter((e) => /^\d\d\./.test(e.at)).sort((a, b) => a.at.localeCompare(b.at)); const rest = eggs.filter((e) => !portal.includes(e));
const groups = [...new Set(rest.map((e) => e.name.replace(/ \(.*/, '')))].map((n) => ({ n, l: rest.filter((e) => e.name.replace(/ \(.*/, '') === n) })).sort((a, b) => b.l.length - a.l.length);
export const metadata: Metadata = { title: 'GTA 6 secrets: easter eggs, safe codes and hidden places', description: `${eggs.length} GTA 6 easter egg locations, ${S.safes.length} safe codes, sunken treasure, rare animals and unique weapons, each with its spot on the map.`, alternates: { canonical: '/secrets' } };
const Rows = ({ l }: { l: I[] }) => <ul className="cols">{l.map((e) => <li key={e.key}><Link href={`/map?spot=${e.key}`}>{e.name}{e.at && `, ${e.at}`}</Link><span className="soft">{e.area}</span></li>)}</ul>;
export default function Page() {
  return <main className="page"><h1>Secrets</h1><p className="lede">The stuff that’s easy to drive past. Tap anything to see it on the map. Small spoilers ahead.</p>
    <nav className="jump" aria-label="On this page"><a href="#eggs">Easter eggs</a><a href="#portal">Vice City Portal</a><a href="#safes">Safe codes</a><a href="#treasure">Sunken treasure</a><a href="#odd">Odd places</a><a href="#animals">Animals and weapons</a></nav>
    <h2 id="eggs">Easter eggs</h2><ul className="eggs">{groups.map((g) => <li key={g.n}><MiniMap x={g.l[0].x} y={g.l[0].y} zoom={5} label={`${g.n}, ${g.l[0].area}`} /><h3>{g.n}</h3>{g.l.map((e) => <p key={e.key}><Link href={`/map?spot=${e.key}`}>{e.name !== g.n ? e.name.slice(g.n.length).replace(/[()]/g, '').trim() : e.at || 'Show the spot'}</Link><span className="soft">{e.area}</span></p>)}</li>)}</ul>
    <h2 id="portal">Vice City Portal</h2><p>Players have mapped twelve power substations, each marked with a letter, as part of this one. This is the order they’re numbered in.</p><ol className="cols" style={{ marginTop: 14 }}>{portal.map((e) => <li key={e.key}><Link href={`/map?spot=${e.key}`}>{Number(e.at.slice(0, 2))}. Substation {e.at.match(/\((.+)\)/)?.[1]}</Link><span className="soft">{e.area}</span></li>)}</ol>
    <AdUnit />
    <h2 id="safes">Safe codes</h2><p>{S.safes.length} safes with a code players have reported. Tap one to see which safe it opens.</p><Safes safes={S.safes.map(({ area, code, key }) => ({ area, code, key }))} />
    <h2 id="treasure">Sunken treasure</h2><p>Kenton’s seven wrecks.</p><div style={{ marginTop: 14 }}><Rows l={S['kenton-treasures']} /></div>
    <h2 id="odd">Odd places</h2><Rows l={S.sights} /><h3>Under water</h3><Rows l={S.underwater.filter((e) => !/^(Nuestra|Urca)/.test(e.name))} />
    <h2 id="animals">Animals and weapons</h2><Rows l={[...S['rare-animals'], ...S['unique-weapons']]} />
    <p className="fine">Spots come from players, through the GTAVIMap and GTA6Help open data. Some are approximate. <Link href="/credits">Credits</Link></p></main>;
}
