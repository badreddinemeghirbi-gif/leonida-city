import type { NextConfig } from 'next';

/* Pages from earlier versions of the site keep working through permanent redirects. */
const MOVED: Record<string, string> = {
  '/location/downtown-vice-city': '/location/downtown', '/location/little-havana': '/location/little-cuba', '/location/escobar-international': '/location/vice-city-international-airport', '/location/viceport-harbor': '/location/port-vice-city',
  '/location/prawn-island': '/locations', '/location/the-malls': '/locations', '/location/vice-point': '/locations', '/location/rockstar-island': '/locations',
  '/gallery': '/tour', '/news/gta-6-release-date-tracker': '/news', '/news/what-rockstar-has-confirmed': '/news',
};
const keep = (s: number) => [{ key: 'Cache-Control', value: `public, max-age=${s}, stale-while-revalidate=604800` }];
const nextConfig: NextConfig = {
  async redirects() { return Object.entries(MOVED).map(([source, destination]) => ({ source, destination, permanent: true })); },
  async headers() { return [{ source: '/geo/:f*', headers: keep(86400) }, { source: '/stills/:f*', headers: keep(604800) }, { source: '/data/:f*', headers: keep(3600) }]; },
};
export default nextConfig;
