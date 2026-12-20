import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import rawLocations from '@/data/locations.json';
import rawMissions from '@/data/missions.json';
import type { Location } from '@/store/useStore';
import LocationMedia from '@/components/LocationMedia';
import AskRicoCTA from '@/components/AskRicoCTA';
import AdUnit from '@/components/AdUnit';

const locations = rawLocations as Location[];
const missions = (rawMissions as { missions: { id: string; number: number; name: string; chapter: number; character: string; startsAt: string }[] }).missions;

const GROUP_COLORS: Record<string, string> = {
  Collectibles: '#FF1493', 'Collectible cards': '#ff7ad9', Activities: '#00FFFF', 'Stunts and races': '#b44dff',
  Crime: '#ff4d4d', 'Cars and travel': '#ffd166', 'Shops and services': '#4dff9a', 'Food and drink': '#ff9f43',
  'Clothing and shoe stores': '#7aa7ff', Landmarks: '#5b6b8f',
};
const HL_LABELS: [string, string][] = [
  ['safehouses', '🏠 Safehouses'], ['contacts', '📞 Contacts'], ['sights', '👁 Sights'],
  ['vehicles', '🚗 Standout vehicles'], ['weapons', '🔫 Unique weapons'], ['compounds', '💊 Criminal compounds'],
  ['gunstores', '🎯 Gun stores'], ['modshops', '🔧 Mod shops'], ['garages', '🅿️ Garages'],
  ['marinas', '⚓ Marinas'], ['airports', '✈️ Airfields'], ['services', '🚓 Police & hospitals'],
  ['carmeets', '🏎 Car meets'], ['golf', '⛳ Golf'],
];

export function generateStaticParams() {
  return locations.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const loc = locations.find((l) => l.id === id);
  if (!loc) return {};
  return {
    title: `${loc.name} — GTA 6 District Guide`,
    description: loc.fullDescription.slice(0, 158),
    alternates: { canonical: `/location/${loc.id}` },
    openGraph: {
      title: `${loc.name} — LEONIDA.CITY`,
      description: loc.lore,
      url: `/location/${loc.id}`,
      ...(loc.heroImage && { images: [{ url: loc.heroImage, alt: loc.name }] }),
    },
  };
}

export default async function LocationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loc = locations.find((l) => l.id === id);
  if (!loc) notFound();

  const here = missions.filter((m) => loc.missions?.includes(m.id));
  const idx = locations.findIndex((l) => l.id === loc.id);
  const prev = locations[(idx - 1 + locations.length) % locations.length];
  const next = locations[(idx + 1) % locations.length];
  const nearby = locations
    .filter((l) => l.id !== loc.id && l.game && loc.game)
    .sort((a, b) => Math.hypot(a.game!.x - loc.game!.x, a.game!.y - loc.game!.y) - Math.hypot(b.game!.x - loc.game!.x, b.game!.y - loc.game!.y))
    .slice(0, 3);
  const stats = Object.entries(loc.stats ?? {}).filter((e): e is [string, number] => e[0] !== 'Landmarks' && typeof e[1] === 'number');
  const maxStat = Math.max(1, ...stats.map(([, n]) => n));

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-8">
      <Link href="/locations" className="text-xs uppercase tracking-[0.2em] text-white/40 transition hover:text-[var(--cyan)]">
        ← All districts
      </Link>

      <header className="mb-8 mt-6">
        <span className="text-xs uppercase tracking-[0.25em] text-white/35">
          {loc.parent && loc.parent !== 'Countryside' ? `${loc.parent} · ` : ''}{loc.county}
        </span>
        <h1 className="font-display mt-2 text-3xl font-bold sm:text-5xl" style={{ color: loc.borderColor, textShadow: `0 0 20px ${loc.borderColor}77` }}>
          {loc.icon} {loc.name}
        </h1>
      </header>

      {loc.heroImage && loc.heroVideo ? (
        <LocationMedia location={loc} />
      ) : loc.heroImage ? (
        <div className="relative mb-10 aspect-video overflow-hidden rounded-xl border border-white/10">
          <Image src={loc.heroImage} alt={loc.name} fill priority sizes="768px" quality={72} className="object-cover" />
        </div>
      ) : null}

      <div className="mb-10 grid gap-4 sm:grid-cols-[1fr_200px]">
        <p className="text-sm leading-relaxed text-[var(--muted)]">{loc.fullDescription}</p>
        <Link href={`/map?d=${loc.id}`} className="group relative block overflow-hidden rounded-lg border border-white/10 hover:border-[var(--cyan)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={loc.footprint} alt={`${loc.name} footprint`} className="w-full" />
          <span className="absolute bottom-1.5 right-2 text-[10px] text-[var(--cyan)] group-hover:underline">Open on map →</span>
        </Link>
      </div>

      {stats.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display mb-4 text-lg text-white">What&apos;s here</h2>
          <div className="space-y-2">
            {stats.map(([g, n]) => (
              <div key={g} className="flex items-center gap-3 text-xs">
                <span className="w-40 shrink-0 text-white/60">{g}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full" style={{ width: `${(n / maxStat) * 100}%`, background: GROUP_COLORS[g], boxShadow: `0 0 8px ${GROUP_COLORS[g]}` }} />
                </div>
                <span className="w-8 text-right text-white/50">{n}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {HL_LABELS.some(([k]) => loc.highlights?.[k]?.length) && (
        <section className="mb-10 grid gap-4 sm:grid-cols-2">
          {HL_LABELS.filter(([k]) => loc.highlights?.[k]?.length).map(([k, label]) => (
            <div key={k} className="rounded-lg border border-white/10 p-4">
              <p className="mb-2 text-[11px] uppercase tracking-[0.15em] text-white/45">{label}</p>
              <ul className="space-y-1 text-sm text-white/80">
                {(loc.highlights?.[k] ?? []).map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          ))}
        </section>
      )}

      <AdUnit slot="0000000004" format="horizontal" minHeight={90} />

      {here.length > 0 && (
        <section className="mb-10 mt-10">
          <h2 className="font-display mb-4 text-lg text-white">Missions that start here</h2>
          <ul className="space-y-2">
            {here.map((m) => (
              <li key={m.id}>
                <Link href={`/missions#${m.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2.5 text-sm transition hover:border-[var(--cyan)]">
                  <span className="text-white">
                    <span className="mr-2 text-white/30">{String(m.number).padStart(2, '0')}</span>
                    {m.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-white/35">Ch. {m.chapter} · {m.character}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AskRicoCTA name={loc.name} accent={loc.borderColor} />

      <nav className="mt-12 flex items-stretch gap-4">
        {[prev, next].map((l, i) => (
          <Link key={l.id} href={`/location/${l.id}`} className={`flex-1 rounded-lg border border-white/10 p-4 transition hover:border-[var(--cyan)] ${i ? 'text-right' : ''}`}>
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">{i ? 'Next →' : '← Previous'}</span>
            <p className="mt-1 text-sm font-semibold text-white">{l.icon} {l.name}</p>
          </Link>
        ))}
      </nav>

      <h2 className="font-display mt-14 text-lg text-white">Nearby</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {nearby.map((o) => (
          <Link key={o.id} href={`/location/${o.id}`} className="group overflow-hidden rounded-lg border border-white/10 transition hover:border-[var(--cyan)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.footprint} alt="" loading="lazy" className="w-full" />
            <p className="p-3 text-sm font-semibold text-white group-hover:text-[var(--cyan)]">{o.icon} {o.name}</p>
          </Link>
        ))}
      </div>

      <p className="mt-12 text-[11px] leading-relaxed text-white/30">
        Counts and places from the GTA6Help open dataset (GTAVIMap, GTA VI Landmarks Data, GTA6Help).
        Artwork is original and AI-generated. <Link href="/credits" className="underline">Credits</Link>
      </p>
    </div>
  );
}
