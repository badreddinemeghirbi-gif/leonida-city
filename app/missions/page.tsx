import type { Metadata } from 'next';
import rawMissions from '@/data/missions.json';
import MissionsBrowser, { type Chapter, type Mission, type Strangers } from '@/components/MissionsBrowser';
import AdUnit from '@/components/AdUnit';

const data = rawMissions as {
  lastUpdated: string;
  chapters: Chapter[];
  missions: Mission[];
  strangers: Strangers[];
};

export const metadata: Metadata = {
  title: 'GTA 6 Missions List — All 91 Story Missions in Order + Tracker',
  description:
    'Every GTA 6 story mission in order across all 5 chapters, who you play and where each one starts — with a spoiler shield and a progress tracker.',
  alternates: { canonical: '/missions' },
};

export default function MissionsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'GTA 6 story missions',
    numberOfItems: data.missions.length,
    itemListElement: data.missions.map((m) => ({ '@type': 'ListItem', position: m.number, name: m.name })),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="mb-8">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">Missions</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          All {data.missions.length} story missions across five chapters — who you play as and where each
          job starts. Later chapters stay hidden until you ask for them, so nothing gets spoiled.
        </p>
      </header>

      <MissionsBrowser chapters={data.chapters} missions={data.missions} strangers={data.strangers} />

      <AdUnit slot="0000000009" format="horizontal" minHeight={90} />

      <section className="mt-12 space-y-3 text-xs leading-relaxed text-white/40">
        <p>
          Order follows the community-agreed story sequence; a few missions in Chapters 3 and 4 open
          up in parallel, so your playthrough may run them in a slightly different order. Starting
          points were cross-checked between independent guides. Updated {data.lastUpdated}.
        </p>
      </section>
    </div>
  );
}
