'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface Cheat {
  id: string;
  name: string;
  category: string;
  effect: string;
  code: string[];
  unlock: string | null;
  verified: boolean;
}

const ARROW: Record<string, string> = { UP: '↑', DOWN: '↓', LEFT: '←', RIGHT: '→' };

export default function CheatsBrowser({ categories, codes }: { categories: string[]; codes: Cheat[] }) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return codes.filter(
      (c) =>
        (category === 'All' || c.category === category) &&
        (!q || `${c.name} ${c.effect} ${c.unlock ?? ''}`.toLowerCase().includes(q))
    );
  }, [codes, category, query]);

  const copy = async (c: Cheat) => {
    try {
      await navigator.clipboard.writeText(c.code.map((k) => k[0] + k.slice(1).toLowerCase()).join(', '));
      setCopied(c.id);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* clipboard blocked */ }
  };

  const chip = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.15em] transition ${
      active ? 'border border-[var(--pink)] text-[var(--pink)]' : 'border border-white/12 text-white/45 hover:text-white'
    }`;

  return (
    <>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search cheats…"
        className="mb-4 w-full rounded-md border border-white/15 bg-black/60 px-4 py-3 text-sm text-white outline-none focus:border-[var(--cyan)]"
      />
      <div className="chip-row mb-6 flex flex-wrap gap-2">
        {['All', ...categories].map((c) => (
          <button key={c} onClick={() => setCategory(c)} className={chip(category === c)}>{c}</button>
        ))}
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((c) => (
            <motion.div
              key={c.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl border border-white/10 p-4 transition hover:border-[var(--cyan)]/50"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">{c.name}</h3>
                    <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white/40">
                      {c.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">{c.effect}</p>
                  <p className="mt-1 text-[11px] text-white/35">
                    🔓 {c.unlock ?? 'Unlock requirement: guides disagree'}
                  </p>
                </div>
                <button
                  onClick={() => copy(c)}
                  className="shrink-0 rounded-md border border-[var(--cyan)]/40 px-3 py-1.5 text-[11px] text-[var(--cyan)] transition hover:bg-[var(--cyan)]/10"
                >
                  {copied === c.id ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label={c.code.join(', ')}>
                {c.code.map((k, i) => (
                  <span
                    key={i}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--cyan)]/40 bg-black/60 text-base text-[var(--cyan)] shadow-[0_0_10px_rgba(0,255,255,0.15)]"
                  >
                    {ARROW[k]}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <p className="py-12 text-center text-sm text-white/35">Nothing matches that.</p>
        )}
      </div>
    </>
  );
}
