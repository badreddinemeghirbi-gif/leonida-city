import type { Metadata } from 'next';
import raw from '@/data/weapons.json';
import WeaponsBrowser, { type Weapon } from '@/components/WeaponsBrowser';
import AdUnit from '@/components/AdUnit';

const data = raw as { updated: string; weapons: Weapon[] };

export const metadata: Metadata = {
  title: `GTA 6 Weapons List — All ${data.weapons.length} Guns, Melee & Unique Weapons`,
  description: 'Every weapon in GTA 6 by class — pistols, SMGs, rifles, shotguns, melee and the unique one-off variants.',
  alternates: { canonical: '/weapons' },
};

export default function WeaponsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-8">
      <header className="mb-8">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">Armory</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          {data.weapons.length} weapons in Leonida, sorted by class. A weapon is listed only when
          Rockstar names it or at least two independent outlets do. Hunt down the unique ones on the{' '}
          <a href="/map?cat=unique-weapons" className="text-[var(--cyan)] underline">map</a>.
        </p>
      </header>
      <WeaponsBrowser weapons={data.weapons} />
      <AdUnit slot="0000000010" format="horizontal" minHeight={90} />
      <p className="mt-10 text-xs text-white/35">
        Weapon list: GTA6Help (gta6help.com/weapons/data), CC BY 4.0 — trimmed to name, class and
        source count. Updated {data.updated}. <a href="/credits" className="underline">Credits</a>
      </p>
    </div>
  );
}
