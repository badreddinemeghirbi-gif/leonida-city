import type { Metadata } from 'next';
import PageShell from '@/components/PageShell';

export const metadata: Metadata = {
  title: 'Data Credits',
  description: 'Where the map, weapon, mission and cheat data on LEONIDA.CITY comes from, and under which licences.',
  alternates: { canonical: '/credits' },
};

export default function CreditsPage() {
  return (
    <PageShell title="Data credits" subtitle="The open data this site is built on, and who to thank for it.">
      <h2>Basemap</h2>
      <p>
        The map itself is the <strong>GTA VI community map by Yanis and the GTA Mapping Community</strong>,
        served as <strong>GTA VI Map Tiles (CC BY 4.0)</strong> by{' '}
        <a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer">map.gtadb.org</a>{' '}
        (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">licence</a>).
        <strong> Changes we made:</strong> recoloured to a dark neon style, removed the legend and
        credits panel, re-encoded as WebP. The script that does this is in the site&apos;s repository.
      </p>

      <h2>Map locations</h2>
      <p>
        The live map, district guides, garage and checklist use the{' '}
        <a href="https://gta6help.com/map/data/" target="_blank" rel="noopener noreferrer">GTA6Help open dataset</a>{' '}
        (snapshot of 7 December 2026), which combines three sources:
      </p>
      <ul>
        <li>
          <strong>Location data: GTAVIMap by jeanropke</strong> (
          <a href="https://jeanropke.github.io/GTAVIMap/" target="_blank" rel="noopener noreferrer">jeanropke.github.io/GTAVIMap</a>
          ) — collectibles, activities, crime, shops and travel. Reused under GTAVIMap&apos;s terms, subject to the rights of the game&apos;s owners.
        </li>
        <li>
          <strong>GTA VI Landmarks Data</strong> (
          <a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer">map.gtadb.org</a>
          ), licensed{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> — buildings, landmarks and districts.
        </li>
        <li>
          <strong>Map data: GTA6Help</strong> (
          <a href="https://gta6help.com/map/data/" target="_blank" rel="noopener noreferrer">gta6help.com/map/data</a>
          ), licensed CC BY 4.0 — clothing stores, car meets and other places, plus category groupings.
        </li>
      </ul>
      <p>
        <strong>Changes we made:</strong> recoloured and re-rendered every point on our own map;
        dropped links, screenshots and most fields; grouped places into districts by their nearest
        landmark; generated the district outline images and the district descriptions from the counts.
      </p>

      <h2>Weapons</h2>
      <p>
        GTA 6 weapon list: GTA6Help (
        <a href="https://gta6help.com/weapons/data/" target="_blank" rel="noopener noreferrer">gta6help.com/weapons/data</a>
        ), CC BY 4.0. Trimmed to name, class, unique flag and number of sources.
      </p>

      <h2>Missions and cheats</h2>
      <p>
        Mission names, order and starting points, and cheat codes, are facts compiled by us and
        cross-checked between independent published guides. A cheat code is listed only when at
        least two guides print the identical sequence.
      </p>

      <h2>The game</h2>
      <p>
        Grand Theft Auto VI, Leonida, Vice City and every name, brand and place in the game belong to
        Rockstar Games and Take-Two Interactive. This is an unofficial fan site. None of the data
        licences above grant any right in the game itself.
      </p>
    </PageShell>
  );
}
