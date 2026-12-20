'use client';

import { useMemo, useState } from 'react';

export interface Weapon {
  slug: string;
  name: string;
  class: string;
  unique: boolean;
  variantOf: string | null;
  confidence: string;
  sources: number;
}

export default function WeaponsBrowser({ weapons }: { weapons: Weapon[] }) {
  const classes = useMemo(() => [...new Set(weapons.map((w) => w.class))], [weapons]);
  const [cls, setCls] = useState('All');
  const [uniqueOnly, setUniqueOnly] = useState(false);
  const [q, setQ] = useState('');

  const list = weapons.filter(
    (w) =>
      (cls === 'All' || w.class === cls) &&
      (!uniqueOnly || w.unique) &&
      (!q || w.name.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={`Search ${weapons.length} weapons…`}
        className="mb-4 w-full rounded-md border border-white/15 bg-black/60 px-4 py-3 text-sm text-white outline-none focus:border-[var(--cyan)]"
      />
      <div className="chip-row mb-4 flex flex-wrap gap-2">
        {['All', ...classes].map((c) => (
          <button
            key={c}
            onClick={() => setCls(c)}
            className={`rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.15em] transition ${
              cls === c ? 'border border-[var(--cyan)] text-[var(--cyan)]' : 'border border-white/12 text-white/45 hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <label className="mb-6 flex cursor-pointer items-center gap-2 text-xs text-white/50">
        <input type="checkbox" checked={uniqueOnly} onChange={(e) => setUniqueOnly(e.target.checked)} className="accent-[var(--pink)]" />
        Unique one-off weapons only
      </label>

      <p className="mb-3 text-xs text-white/35">{list.length} weapons</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((w) => (
          <div key={w.slug} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{w.name}</p>
              <p className="text-[10px] uppercase tracking-wider text-white/35">{w.class}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {w.unique && (
                <span className="rounded-full border border-[var(--pink)]/60 px-2 py-0.5 text-[10px] uppercase text-[var(--pink)]">
                  Unique
                </span>
              )}
              <span
                title={w.confidence === 'confirmed' ? 'Named by Rockstar' : `Named by ${w.sources} independent outlets`}
                className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] uppercase text-white/40"
              >
                {w.confidence === 'confirmed' ? 'Official' : `${w.sources} sources`}
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
