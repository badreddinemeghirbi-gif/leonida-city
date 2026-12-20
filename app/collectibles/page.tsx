import Link from 'next/link';
import type { Metadata } from 'next';
import raw from '@/data/map-summary.json';
import CollectiblesProgress from '@/components/CollectiblesProgress';
import AdUnit from '@/components/AdUnit';

type Group = { group: string; color: string; cats: { slug: string; name: string; count: number }[] };
const groups = (raw as Group[]).filter((g) => g.group !== 'Landmarks');
const TRACKED = ['Collectibles', 'Collectible cards', 'Stunts and races'];
const total = groups.filter((g) => TRACKED.includes(g.group)).flatMap((g) => g.cats).reduce((n, c) => n + c.count, 0);

export const metadata: Metadata = {
  title: 'GTA 6 Collectibles — Every Card, Flamingo, Meteorite & Stunt Jump',
  description: `A checklist of every GTA 6 collectible and activity in Leonida — ${total.toLocaleString()} to find — with live locations on the map.`,
  alternates: { canonical: '/collectibles' },
};

export default function CollectiblesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-8">
      <header className="mb-8">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">100% Checklist</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          Every category of thing to find, collect or complete in Leonida. Open any of them on the
          map, tick them off as you go, and your progress shows up here.
        </p>
      </header>

      {groups.map((g, i) => (
        <section key={g.group} className="mb-12">
          <h2 className="font-display mb-4 flex items-center gap-3 text-lg text-white">
            <span className="h-3 w-3 rounded-full" style={{ background: g.color, boxShadow: `0 0 10px ${g.color}` }} />
            {g.group}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.cats.map((c) => (
              <Link
                key={c.slug}
                href={`/map?cat=${c.slug}`}
                className="group rounded-lg border border-white/10 p-4 transition hover:border-[var(--cyan)]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-white group-hover:text-[var(--cyan)]">{c.name}</span>
                  <span className="font-display text-lg" style={{ color: g.color }}>{c.count}</span>
                </div>
                <CollectiblesProgress slug={c.slug} total={c.count} />
              </Link>
            ))}
          </div>
          {i === 1 && <AdUnit slot="0000000012" format="horizontal" minHeight={90} />}
        </section>
      ))}

      <p className="text-xs text-white/35">
        Counts come from the GTA6Help open dataset (GTAVIMap, GTA VI Landmarks Data, GTA6Help).
        Collectible totals reflect what has been mapped so far. <Link href="/credits" className="underline">Credits</Link>
      </p>
    </div>
  );
}
