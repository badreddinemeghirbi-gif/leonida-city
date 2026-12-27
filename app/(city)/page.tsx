import AdsenseScript from '@/components/AdsenseScript'; import Link from 'next/link'; import Search from '@/components/Search'; import RandomFind, { type Find } from '@/components/RandomFind'; import Progress from '@/components/Progress'; import SiteFooter from '@/components/SiteFooter'; import { districts } from '@/lib/places'; import { getArticles } from '@/lib/news';
import finds from '@/data/finds.json'; import missions from '@/data/missions.json'; import cheats from '@/data/cheats.json'; import weapons from '@/data/weapons.json'; import garage from '@/data/garage.json'; import secrets from '@/data/secrets.json'; import summary from '@/data/map-summary.json';
const things = summary.filter((g) => ['Collectibles', 'Collectible cards', 'Stunts and races'].includes(g.group)).flatMap((g) => g.cats).reduce((n, c) => n + c.count, 0); const f = (n: number) => n.toLocaleString('en');
const TILES: [string, string, string, string, string][] = [
  ['/map', 'Interactive map', 'Over 5,000 spots in 3D. Pick what you want, tap for details, mark what you’ve found.', '/stills/map.webp', 'a'],
  ['/missions', 'Missions', `All ${missions.missions.length} in order, with a spoiler guard`, '/stills/key-lento.webp', 'b'],
  ['/cheats', 'Cheat codes', `${cheats.codes.length} confirmed codes for PS5 and Xbox`, '/stills/downtown.webp', 'c'],
  ['/secrets', 'Secrets', `${secrets['easter-eggs'].length} easter eggs and ${secrets.safes.length} safe codes`, '/stills/peregrine-bay.webp', 'd'],
  ['/collectibles', 'Collectibles', `${f(things)} to find, by type`, '/stills/abismo-key.webp', 'e'],
  ['/garage', 'Rare cars', `${garage.standout.length} one-off cars and where they’re parked`, '/stills/stockyard.webp', 'f'],
  ['/weapons', 'Weapons', `${weapons.weapons.length} by class, unique ones included`, '/stills/port-vice-city.webp', 'g'],
];
export default function Home() {
  const ld = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Leonida City', url: 'https://leonida.city' }; const news = getArticles().slice(0, 3); const best = [...districts].sort((a, b) => b.total - a.total).slice(0, 14);
  return (<>
    <div className="front"><h1>GTA 6 map, guide and secrets</h1><Search /><p className="quick">Popular: <Link href="/secrets#safes">Safe codes</Link><Link href="/map?cat=stunt-jumps">Stunt jumps</Link><Link href="/map?cat=gun-stores">Gun stores</Link><Link href="/garage">Rare cars</Link><Link href="/map?cat=cocaine-flamingos">Flamingos</Link></p></div>
    <main className="below"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="wrap">
        <section className="sec"><h2 className="big">What do you need?</h2><ul className="tiles">{TILES.map(([h, t, d, i, k]) => <li key={h} className={`t-${k}`}><Link href={h}><img src={i} alt="" loading="lazy" /><b>{t}</b><span>{d}</span></Link></li>)}</ul></section>
        <section className="sec"><h2 className="big">Something you might have missed</h2><p className="sub">Easter eggs, rare cars, wrecks and strange places, picked at random.</p><RandomFind finds={finds as unknown as Find[]} /></section>
      </div>
      <section className="band"><img src="/stills/ocean-beach.webp" alt="" loading="lazy" /><div className="wrap"><h2 className="big">Fly over the whole state</h2><p>Twelve stops, one full day, from sunrise on Ocean Beach to midnight Downtown. It plays by itself.</p><Link className="btn" href="/tour">Start the tour</Link></div></section>
      <div className="wrap">
        <section className="duo"><div><h2 className="big">Your 100%</h2><p>Tick things off anywhere on the site and watch these fill up. No account needed.</p><Link className="btn-2" href="/progress">See everything</Link></div><Progress missions={missions.missions.length} /></section>
        <section className="sec rule"><div className="head"><h2 className="big">Districts</h2><Link href="/locations">All {districts.length}</Link></div><ul className="rail" tabIndex={0} aria-label="Districts">{best.map((d) => <li key={d.id}><Link href={`/location/${d.id}`}><img src={`/stills/${d.id}-s.webp`} alt="" width={640} height={360} loading="lazy" /><b>{d.name}</b><span>{f(d.total)} spots</span></Link></li>)}</ul></section>
        <section className="duo"><div><h2 className="big">Know the map?</h2><p>Five places, no labels. Tap where you think they are. New ones every day, and as many practice rounds as you like.</p><Link className="btn btn-cab" href="/quiz">Play today’s quiz</Link></div><div><h2 className="big">Latest</h2><ul className="rank" style={{ marginTop: 14 }}>{news.map((a) => <li key={a.slug}><Link href={`/news/${a.slug}`}>{a.title}</Link></li>)}<li><Link href="/forum">Talk about it in the forum</Link></li></ul></div></section>
      </div></main><SiteFooter /><AdsenseScript /></>);
}
