import Link from 'next/link';

const STATS = [
  { n: '10,254', label: 'places mapped', href: '/map' },
  { n: '91', label: 'story missions', href: '/missions' },
  { n: '20', label: 'cheat codes', href: '/cheats' },
  { n: '185', label: 'weapons', href: '/weapons' },
];

const TOOLS = [
  { href: '/map', icon: '🗺️', title: 'Live Map', text: 'Every collectible, safe and shop — tick them off as you go.' },
  { href: '/missions', icon: '🎬', title: 'Mission Tracker', text: 'All 5 chapters in order, with a spoiler shield.' },
  { href: '/collectibles', icon: '✅', title: '100% Checklist', text: 'Cards, flamingos, meteorites, stunt jumps and more.' },
  { href: '/cheats', icon: '🎮', title: 'Cheat Codes', text: 'Confirmed D-pad codes and how to unlock each one.' },
  { href: '/garage', icon: '🚗', title: 'The Garage', text: 'Standout cars and every vehicle Randy and Moses want.' },
  { href: '/weapons', icon: '🔫', title: 'Armory', text: 'Every gun by class, plus the unique one-offs.' },
];

export default function HomeHero() {
  return (
    <section className="scanlines relative mt-4 overflow-hidden rounded-2xl border border-white/10 px-5 py-12 text-center sm:px-10 sm:py-16">
      <p className="text-[10px] uppercase tracking-[0.4em] text-[var(--cyan)]">GTA VI · out now on PS5 &amp; Xbox Series X|S</p>
      <h1 className="font-display neon-gradient mt-4 text-4xl font-bold sm:text-6xl">Welcome to Leonida</h1>
      <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
        A free companion built on real game data. Find everything, track your progress, skip the spoilers.
      </p>

      <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map((s) => (
          <Link key={s.label} href={s.href} className="glass rounded-xl border border-white/10 p-4 transition hover:border-[var(--cyan)]">
            <span className="font-display neon-text-cyan block text-2xl font-bold sm:text-3xl">{s.n}</span>
            <span className="mt-1 block text-[10px] uppercase tracking-[0.2em] text-white/45">{s.label}</span>
          </Link>
        ))}
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <Link key={t.href} href={t.href} className="group rounded-xl border border-white/10 bg-black/40 p-5 transition hover:border-[var(--pink)] hover:shadow-[0_0_24px_rgba(255,20,147,0.2)]">
            <span className="text-2xl">{t.icon}</span>
            <h2 className="font-display mt-2 text-base text-white group-hover:text-[var(--pink)]">{t.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{t.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
