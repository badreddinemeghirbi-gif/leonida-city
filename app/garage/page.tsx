import Link from 'next/link';
import type { Metadata } from 'next';
import raw from '@/data/garage.json';
import AdUnit from '@/components/AdUnit';

type Car = { name: string; for: string | null; district: string; districtId: string | null; cat: string; id: string };
const data = raw as { standout: Car[]; wishlist: Car[]; garages: Car[]; modshops: Car[]; spray: Car[] };

export const metadata: Metadata = {
  title: 'GTA 6 Rare Cars — Standout Vehicle Locations & Randy/Moses Wish Lists',
  description: `Where to find all ${data.standout.length} standout vehicles in GTA 6, plus every car Randy, Moses and Wyman ask for, garages, mod shops and Pay 'n' Spray.`,
  alternates: { canonical: '/garage' },
};

function Where({ c }: { c: Car }) {
  return c.districtId ? (
    <Link href={`/location/${c.districtId}`} className="text-white/40 hover:text-[var(--cyan)]">{c.district}</Link>
  ) : (
    <span className="text-white/30">{c.district || 'Leonida'}</span>
  );
}

function Section({ title, intro, cars, cat, showFor }: { title: string; intro: string; cars: Car[]; cat: string; showFor?: boolean }) {
  return (
    <section className="mt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl text-white">{title} <span className="text-white/30">({cars.length})</span></h2>
          <p className="mt-1 text-sm text-[var(--muted)]">{intro}</p>
        </div>
        <Link href={`/map?cat=${cat}`} className="btn-ghost rounded-md px-4 py-2 text-[11px]">Show on map →</Link>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {cars.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm">
            <span className="min-w-0 truncate text-white">
              {showFor && c.for && <span className="mr-2 text-[10px] uppercase tracking-wider text-[var(--pink)]">{c.for}</span>}
              {c.name}
            </span>
            <span className="shrink-0 text-xs"><Where c={c} /></span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function GaragePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-8">
      <header className="mb-4">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">The Garage</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          The one-of-a-kind rides parked around Leonida, the cars your contacts want stolen, and
          everywhere you can store, tune or respray them.
        </p>
      </header>
      <Section title="Standout vehicles" intro="Unique custom vehicles with fixed spawn spots." cars={data.standout} cat="standout-vehicles" />
      <Section title="Wish lists" intro="Cars Randy, Moses and Wyman ask you to bring in." cars={data.wishlist} cat={data.wishlist[0]?.cat ?? ''} showFor />
      <AdUnit slot="0000000011" format="horizontal" minHeight={90} />
      <Section title="Garages" intro="Places to store what you take." cars={data.garages} cat={data.garages[0]?.cat ?? ''} />
      <Section title="Mod shops" intro="Upgrades, paint and wheels." cars={data.modshops} cat={data.modshops[0]?.cat ?? ''} />
      <Section title="Pay 'n' Spray" intro="Lose the heat with a fresh coat." cars={data.spray} cat={data.spray[0]?.cat ?? ''} />
      <p className="mt-12 text-xs text-white/35">
        Locations: GTAVIMap by jeanropke, via the GTA6Help open dataset. <Link href="/credits" className="underline">Credits</Link>
      </p>
    </div>
  );
}
