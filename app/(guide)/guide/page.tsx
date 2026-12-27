import Link from 'next/link'; import type { Metadata } from 'next';
import missions from '@/data/missions.json'; import cheats from '@/data/cheats.json'; import weapons from '@/data/weapons.json'; import garage from '@/data/garage.json'; import summary from '@/data/map-summary.json'; import secrets from '@/data/secrets.json'; import { districts } from '@/lib/places';
export const metadata: Metadata = { title: 'GTA 6 guide: missions, cheats, collectibles, cars and weapons', description: 'Everything on the site for people playing GTA 6, in one list.', alternates: { canonical: '/guide' } };
const things = summary.filter((g) => ['Collectibles', 'Collectible cards', 'Stunts and races'].includes(g.group)).flatMap((g) => g.cats).reduce((n, c) => n + c.count, 0);
const ROWS: [string, string, string, number][] = [
  ['/missions', 'Missions', 'Story order, who you play and where each job starts. Later chapters stay covered.', missions.missions.length],
  ['/cheats', 'Cheats', 'Button inputs for PS5 and Xbox, with what each one takes to unlock.', cheats.codes.length],
  ['/secrets', 'Secrets', 'Easter eggs, safe codes, sunken treasure and odd places.', secrets['easter-eggs'].length + secrets.safes.length],
  ['/collectibles', 'Collectibles', 'Every type of thing to find, linked to its spots on the map.', things],
  ['/garage', 'Cars', 'One-off cars with fixed spots, wish lists, garages and mod shops.', garage.standout.length + garage.wishlist.length],
  ['/weapons', 'Weapons', 'By class, with the unique versions called out.', weapons.weapons.length],
  ['/locations', 'Districts', 'What’s worth doing in each part of the state.', districts.length],
];
export default function Page() { return <main className="page"><h1>Guide</h1><p className="lede">For when you’re stuck, or two flamingos short of a hundred percent.</p><ul className="index">{ROWS.map(([h, t, d, n]) => <li key={h}><Link href={h}><b>{t}</b><span>{d}</span><em>{n.toLocaleString('en')}</em></Link></li>)}</ul></main>; }
