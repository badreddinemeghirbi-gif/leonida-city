import type { Metadata } from 'next';
import raw from '@/data/cheats.json';
import CheatsBrowser, { type Cheat } from '@/components/CheatsBrowser';
import AdUnit from '@/components/AdUnit';

const data = raw as { lastUpdated: string; total: number; categories: string[]; codes: Cheat[] };

export const metadata: Metadata = {
  title: `GTA 6 Cheat Codes — ${data.codes.length} Confirmed Codes for PS5 & Xbox`,
  description:
    'Every GTA 6 cheat code confirmed by at least two independent guides, with the D-pad input, what it does and how to unlock it. PS5 and Xbox Series X|S.',
  alternates: { canonical: '/cheats' },
};

const STEPS = [
  'Finish the main story. Cheats do nothing before the final mission.',
  'Complete that cheat’s own unlock task — each code has one.',
  'Be in free roam, then press Up on the D-pad to bring up the phone.',
  'Hold L1 + R1 (PS5) or LB + RB (Xbox) and keep holding.',
  'Enter the D-pad sequence. A sound and message confirm it.',
];

export default function CheatsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-8">
      <header className="mb-8">
        <h1 className="font-display neon-gradient text-3xl font-bold sm:text-5xl">Cheat Codes</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          GTA VI has {data.total} cheats. {data.codes.length} codes are known so far — each one listed
          here was printed identically by at least two independent guides. The rest are still being
          cracked; this page grows as they are.
        </p>
      </header>

      <section className="glass mb-8 rounded-xl border border-[var(--cyan)]/30 p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.2em] text-[var(--cyan)]">How to enter a cheat</h2>
        <ol className="mt-3 space-y-2 text-sm text-[var(--muted)]">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="font-display text-[var(--pink)]">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-md border border-amber-400/30 bg-amber-400/5 p-3 text-xs text-amber-200/80">
          ⚠ Any cheat switches off saving and trophies/achievements for the rest of that session.
          Save first. Reloading your save brings both back.
        </p>
      </section>

      <CheatsBrowser categories={data.categories} codes={data.codes} />

      <AdUnit slot="0000000005" format="horizontal" minHeight={90} />

      <p className="mt-10 text-xs leading-relaxed text-white/35">
        PC players: GTA VI is on PS5 and Xbox Series X|S only for now. The D-pad codes are identical on
        both consoles. Updated {data.lastUpdated}.
      </p>
    </div>
  );
}
