import type { Metadata } from 'next'; import TourPanel from '@/components/city/TourPanel'; import { stops } from '@/lib/tour';
export const metadata: Metadata = { title: 'Tour of Leonida: the GTA 6 map in 12 stops', description: 'Sit back and fly over the GTA 6 map, from sunrise on Ocean Beach to midnight Downtown, with what’s worth finding at each stop.', alternates: { canonical: '/tour' } };
export default function Page() { return <TourPanel stops={stops} />; }
