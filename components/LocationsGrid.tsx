import Image from 'next/image';
import Link from 'next/link';
import rawLocations from '@/data/locations.json';
import type { Location } from '@/store/useStore';

const locations = rawLocations as Location[];

export default function LocationsGrid({ limit, featuredOnly }: { limit?: number; featuredOnly?: boolean }) {
  let list = featuredOnly ? locations.filter((l) => l.featured) : locations;
  if (limit) list = list.slice(0, limit);

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((loc, i) => {
        const isSvg = loc.cardThumbnail.endsWith('.svg');
        return (
          <Link
            key={loc.id}
            href={`/location/${loc.id}`}
            className="group overflow-hidden rounded-xl border border-white/10 transition duration-300 hover:border-[var(--cyan)] hover:shadow-[0_0_24px_rgba(0,255,255,0.25)]"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-[#05030a]">
              {isSvg ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={loc.cardThumbnail}
                  alt={`${loc.name} on the Leonida map`}
                  loading={i < 3 ? 'eager' : 'lazy'}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <Image
                  src={loc.cardThumbnail}
                  alt={loc.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  priority={i < 3}
                  quality={70}
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              {typeof loc.total === 'number' && (
                <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] text-white/70">
                  {loc.total} spots
                </span>
              )}
            </div>
            <div className="p-4">
              <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">
                {loc.parent && loc.parent !== 'Countryside' ? `${loc.parent} · ` : ''}{loc.county}
              </span>
              <h3 className="font-display mt-1 text-base font-bold" style={{ color: loc.borderColor }}>
                {loc.icon} {loc.name}
              </h3>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">{loc.lore}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
