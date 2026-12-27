import Link from 'next/link'; import { notFound } from 'next/navigation'; import type { Metadata } from 'next';
import { districts } from '@/lib/places'; import rawM from '@/data/missions.json'; import MiniMap from '@/components/MiniMap'; import AdUnit from '@/components/AdUnit';
type P = { params: Promise<{ id: string }> };
const missions = rawM.missions as { id: string; number: number; name: string; chapter: number }[];
const KIND: Record<string, string> = { vehicles: 'Standout cars', gunstores: 'Gun stores', garages: 'Garages', compounds: 'Compounds', modshops: 'Mod shops', sights: 'Sights', airports: 'Airports', marinas: 'Marinas', services: 'Police, hospitals and prisons', carmeets: 'Car meets', contacts: 'Contacts', safehouses: 'Safehouses', golf: 'Golf', weapons: 'Unique weapons' };
export const dynamicParams = false; export const generateStaticParams = () => districts.map((d) => ({ id: d.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const id = (await params).id; const d = districts.find((x) => x.id === id); if (!d) return {}; return { title: `${d.name} in GTA 6: missions, cars, shops and collectibles`, description: `What’s in ${d.name}, ${d.county}: ${d.topCategories.slice(0, 4).map((c) => `${c.name.toLowerCase()} (${c.count})`).join(', ')}.`, alternates: { canonical: `/location/${id}` }, openGraph: { images: [`/stills/${id}.webp`] } }; }
export default async function Page({ params }: P) {
  const id = (await params).id; const i = districts.findIndex((x) => x.id === id); if (i < 0) notFound(); const d = districts[i];
  const ms = (d.missions ?? []).map((m) => missions.find((x) => x.id === m)).filter((m) => !!m); const safe = ms.filter((m) => m.chapter < 3), later = ms.length - safe.length;
  const near = districts.filter((x) => x.id !== id).map((x) => ({ x, m: Math.hypot(x.game.x - d.game.x, x.game.y - d.game.y) })).sort((a, b) => a.m - b.m).slice(0, 4);
  return (<><div className="hero"><img src={`/stills/${id}.webp`} alt={`${d.name} on our 3D map`} width={1600} height={800} /><h1>{d.name}</h1></div>
    <main className="page"><div className="with-map"><div><p className="lede">{d.parent ? `Part of ${d.parent}, ${d.county}. ` : d.county === d.name ? 'The open country between the named towns. ' : `In ${d.county}. `}Players have mapped {d.total.toLocaleString('en')} spots here.{d.topCategories[1] ? ` The most common are ${d.topCategories.slice(0, 2).map((c) => c.name.toLowerCase()).join(', then ')}.` : ''}</p>
      <Link className="btn" href={`/map?area=${id}`}>Open {d.name} on the map</Link></div><MiniMap x={d.game.x} y={d.game.y} zoom={3} label={`${d.name} on the state map`} /></div>
      <h2>What’s here</h2><div className="facts">{d.topCategories.map((c) => <div key={c.name}><span>{c.name}</span><b>{c.count}</b></div>)}</div>
      {ms.length > 0 && <><h2>Missions that start here</h2><ul className="cols">{safe.map((m) => <li key={m.id}><span>{m.name}</span><span className="soft">Chapter {m.chapter}</span></li>)}{later > 0 && <li><Link href="/missions">{later} more from later chapters</Link><span className="soft">Spoilers</span></li>}</ul></>}
      <AdUnit />
      {d.highlights && Object.entries(d.highlights).filter(([k, v]) => KIND[k] && v?.length).map(([k, v]) => <section key={k}><h3>{KIND[k]}</h3><p>{v!.join(', ')}</p></section>)}
      <h2>Next door</h2><ul className="cols">{near.map(({ x, m }) => <li key={x.id}><Link href={`/location/${x.id}`}>{x.name}</Link><span className="soft">{(m / 1000).toFixed(1)} km</span></li>)}</ul></main></>);
}
