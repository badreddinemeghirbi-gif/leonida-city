import type { Metadata } from 'next';
import MapPanel from '@/components/city/MapPanel';
export const metadata: Metadata = {
  title: 'GTA 6 interactive map: collectibles, cars, safes and shops',
  description: 'The whole GTA 6 map in 3D. Pick what you’re looking for, tap a spot for details, see what’s close by and mark what you’ve found.',
  alternates: { canonical: '/map' },
};
type P = { searchParams: Promise<{ cat?: string; spot?: string; area?: string }> };
export default async function Page({ searchParams }: P) { const q = await searchParams; return <MapPanel cat={q.cat ?? null} spot={q.spot ?? null} area={q.area ?? null} />; }
