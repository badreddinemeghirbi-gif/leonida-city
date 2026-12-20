import type { Metadata } from 'next';
import LeonidaMap from '@/components/LeonidaMap';
import AdUnit from '@/components/AdUnit';

export const metadata: Metadata = {
  title: 'GTA 6 Interactive Map — Every Collectible, Safe & Shop in Leonida',
  description:
    'Free GTA 6 map of Leonida with 10,000+ real locations: collectibles, safes with codes, stunt jumps, stores and landmarks. Track what you have found, no account needed.',
  alternates: { canonical: '/map' },
};

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; d?: string }>;
}) {
  const { cat, d } = await searchParams;

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-20 pt-8 sm:px-8">
      <header className="mb-6">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">Leonida Live Map</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
          Over ten thousand real places across Leonida. Collectibles show by default — switch on more layers, search for anything, tap a dot for details (safe codes included) and
          tick things off as you find them.
        </p>
      </header>

      <LeonidaMap initialCat={cat} initialDistrict={d} />

      <AdUnit slot="0000000002" format="horizontal" minHeight={90} />
    </div>
  );
}
