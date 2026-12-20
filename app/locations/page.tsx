import Link from 'next/link';
import type { Metadata } from 'next';
import rawLocations from '@/data/locations.json';
import type { Location } from '@/store/useStore';
import LocationsGrid from '@/components/LocationsGrid';

const locations = rawLocations as Location[];
const COUNTIES = ['Vice-Dale County', 'Mariana County', 'Kelly County', 'Lummox County', 'Leonard County'];

export const metadata: Metadata = {
  title: 'Leonida Districts — Every Neighbourhood in GTA 6',
  description: `All ${locations.length} districts of Leonida across its five counties, with what to find in each, safehouses, contacts and the missions that start there.`,
  alternates: { canonical: '/locations' },
};

export default function LocationsIndex() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-8">
      <header className="mb-10">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">Districts</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          Leonida is five counties and dozens of neighbourhoods. Each card below is drawn from real
          map data — every dot is a place you can visit.
        </p>
      </header>

      <h2 className="font-display mb-5 text-lg text-white">Featured</h2>
      <LocationsGrid featuredOnly />

      {COUNTIES.map((c) => {
        const list = locations.filter((l) => !l.featured && l.county === c);
        if (!list.length) return null;
        return (
          <section key={c} className="mt-14">
            <h2 className="font-display mb-5 text-lg text-white">
              {c} <span className="text-white/30">· {list.length}</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((l) => (
                <Link
                  key={l.id}
                  href={`/location/${l.id}`}
                  className="group flex items-center gap-3 rounded-lg border border-white/10 p-3 transition hover:border-[var(--cyan)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.footprint} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white group-hover:text-[var(--cyan)]">
                      {l.icon} {l.name}
                    </span>
                    <span className="text-[11px] text-white/35">
                      {l.total} spots{l.missions?.length ? ` · ${l.missions.length} missions` : ''}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
