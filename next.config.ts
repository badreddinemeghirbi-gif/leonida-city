import type { NextConfig } from 'next';

/* Old pre-release location pages that don't exist in the final game, or were
   renamed. Permanent redirects keep their search ranking. */
const OLD_LOCATIONS: Record<string, string> = {
  'downtown-vice-city': '/location/downtown',
  'little-havana': '/location/little-cuba',
  'escobar-international': '/location/vice-city-international-airport',
  'viceport-harbor': '/location/port-vice-city',
  'prawn-island': '/locations',
  'the-malls': '/locations',
  'vice-point': '/locations',
  'rockstar-island': '/locations',
};

const nextConfig: NextConfig = {
  images: {
    qualities: [70, 72, 75],
  },
  async redirects() {
    return Object.entries(OLD_LOCATIONS).map(([from, to]) => ({
      source: `/location/${from}`,
      destination: to,
      permanent: true,
    }));
  },
  async headers() {
    return [
      {
        source: '/data/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
      {
        source: '/districts/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
    ];
  },
};

export default nextConfig;
