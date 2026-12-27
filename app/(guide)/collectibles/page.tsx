import Link from 'next/link'; import type { Metadata } from 'next'; import raw from '@/data/map-summary.json'; import Progress from '@/components/guide/Progress'; import AdUnit from '@/components/AdUnit';
const groups = (raw as { group: string; cats: { slug: string; name: string; count: number }[] }[]).filter((g) => g.group !== 'Landmarks');
const total = groups.filter((g) => ['Collectibles', 'Collectible cards', 'Stunts and races'].includes(g.group)).flatMap((g) => g.cats).reduce((n, c) => n + c.count, 0);
export const metadata: Metadata = { title: 'GTA 6 collectibles checklist with map locations', description: `${total.toLocaleString('en')} collectibles, cards, stunts and races mapped across Leonida. Open any type on the map and tick them off.`, alternates: { canonical: '/collectibles' } };
export default function Page() {
  return <main className="page"><h1>Collectibles</h1><p className="lede">{total.toLocaleString('en')} things to find, collect or jump over, and everything else worth marking. Pick one to see its spots on the map. What you mark as found shows up here.</p>
    {groups.map((g, i) => <section key={g.group}><h2>{g.group}</h2><ul className="cols">{g.cats.map((c) => <li key={c.slug}><Link href={`/map?cat=${c.slug}`}>{c.name}</Link><Progress slug={c.slug} total={c.count} /></li>)}</ul>{i === 1 && <AdUnit />}</section>)}
    <p className="fine">Counts are what players have mapped so far, from the GTA6Help open dataset. <Link href="/credits">Credits</Link></p></main>;
}
