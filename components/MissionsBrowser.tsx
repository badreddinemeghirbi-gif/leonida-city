'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';

export interface Chapter { n: number; name: string; hub: string }
export interface Mission {
  id: string;
  number: number;
  name: string;
  chapter: number;
  character: string;
  startsAt: string;
  district: string | null;
}
export interface Strangers { character: string; chapter: number; note: string | null; missions: string[] }

const DONE_KEY = 'leonida-missions-done';
const SHIELD_KEY = 'leonida-spoiler-shield';

function who(c: string) {
  if (c.startsWith('Jason') && !c.includes('Lucia')) return { label: c, color: '#00FFFF' };
  if (c.startsWith('Lucia') && !c.includes('Jason')) return { label: c, color: '#FF1493' };
  return { label: c, color: '#b44dff' };
}

export default function MissionsBrowser({
  chapters,
  missions,
  strangers,
}: {
  chapters: Chapter[];
  missions: Mission[];
  strangers: Strangers[];
}) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [shield, setShield] = useState(1);
  const [query, setQuery] = useState('');
  const [character, setCharacter] = useState<'All' | 'Jason' | 'Lucia' | 'Both'>('All');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const d = new Set<string>(JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]'));
      setDone(d);
      const saved = Number(localStorage.getItem(SHIELD_KEY));
      const furthest = Math.max(0, ...missions.filter((m) => d.has(m.id)).map((m) => m.chapter));
      setShield(saved >= 1 && saved <= 6 ? saved : Math.min(5, Math.max(1, furthest)));
    } catch {
      /* storage blocked */
    }
    setHydrated(true);
  }, [missions]);

  const persist = (d: Set<string>) => {
    try { localStorage.setItem(DONE_KEY, JSON.stringify([...d])); } catch {}
  };
  const toggle = (id: string) => {
    setDone((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      persist(n);
      return n;
    });
  };
  const setShieldSaved = (v: number) => {
    setShield(v);
    try { localStorage.setItem(SHIELD_KEY, String(v)); } catch {}
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return missions.filter((m) => {
      if (character !== 'All') {
        if (character === 'Both' && !(m.character === 'Both' || m.character.includes('→'))) return false;
        if (character !== 'Both' && !m.character.includes(character)) return false;
      }
      if (q && !`${m.name} ${m.startsAt} ${m.character}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [missions, query, character]);

  const pct = Math.round((done.size / missions.length) * 100);

  const chip = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.15em] transition ${
      active
        ? 'border border-[var(--cyan)] text-[var(--cyan)] shadow-[0_0_14px_rgba(0,255,255,0.3)]'
        : 'border border-white/12 text-white/45 hover:text-white'
    }`;

  return (
    <>
      {/* ---------- PROGRESS ---------- */}
      <div className="glass mb-6 rounded-xl border border-white/12 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-white/40">Your story progress</p>
            <p className="font-display mt-1 text-3xl font-bold text-white">
              {hydrated ? done.size : 0}
              <span className="text-lg text-white/30"> / {missions.length}</span>
            </p>
          </div>
          <label className="text-xs text-white/50">
            Spoiler shield — show up to{' '}
            <select
              value={shield}
              onChange={(e) => setShieldSaved(Number(e.target.value))}
              className="ml-1 rounded border border-white/20 bg-black px-2 py-1 text-xs text-white"
            >
              {chapters.map((c) => (
                <option key={c.n} value={c.n}>Chapter {c.n}</option>
              ))}
              <option value={6}>Everything</option>
            </select>
          </label>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--pink), var(--cyan))' }}
            animate={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-white/35">Tick missions as you finish them. Saved in this browser only.</p>
      </div>

      {/* ---------- FILTERS ---------- */}
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search missions or places…"
        className="mb-4 w-full rounded-md border border-white/15 bg-black/60 px-4 py-3 text-sm text-white outline-none focus:border-[var(--cyan)]"
      />
      <div className="chip-row mb-8 flex flex-wrap gap-2">
        {(['All', 'Jason', 'Lucia', 'Both'] as const).map((c) => (
          <button key={c} onClick={() => setCharacter(c)} className={chip(character === c)}>
            {c === 'Both' ? 'Jason & Lucia' : c}
          </button>
        ))}
      </div>

      {/* ---------- CHAPTERS ---------- */}
      <div className="space-y-10">
        {chapters.map((ch) => {
          const list = filtered.filter((m) => m.chapter === ch.n);
          const all = missions.filter((m) => m.chapter === ch.n);
          const chDone = all.filter((m) => done.has(m.id)).length;
          const hidden = ch.n > shield;
          if (!list.length) return null;

          return (
            <section key={ch.n} id={`chapter-${ch.n}`}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2">
                <h2 className="font-display text-lg text-white">
                  <span className="text-white/30">Chapter {ch.n} · </span>
                  {hidden ? '••••••••' : ch.name}
                </h2>
                <span className="text-xs text-white/40">
                  {ch.hub} · {chDone}/{all.length}
                </span>
              </div>

              {hidden ? (
                <button
                  onClick={() => setShieldSaved(ch.n)}
                  className="w-full rounded-lg border border-dashed border-white/15 p-6 text-sm text-white/40 transition hover:border-[var(--pink)] hover:text-white"
                >
                  🙈 {all.length} missions hidden to avoid spoilers — reveal Chapter {ch.n}
                </button>
              ) : (
                <ol className="space-y-2">
                  {list.map((m) => {
                    const w = who(m.character);
                    const isDone = done.has(m.id);
                    return (
                      <li
                        key={m.id}
                        id={m.id}
                        className={`flex items-center gap-3 rounded-lg border p-3 transition ${
                          isDone ? 'border-white/5 bg-white/[0.02] opacity-60' : 'border-white/10 hover:border-white/25'
                        }`}
                      >
                        <button
                          onClick={() => toggle(m.id)}
                          aria-label={isDone ? `Mark ${m.name} as not done` : `Mark ${m.name} as done`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs transition"
                          style={{
                            borderColor: isDone ? 'var(--cyan)' : 'rgba(255,255,255,0.25)',
                            background: isDone ? 'var(--cyan)' : 'transparent',
                            color: '#000',
                          }}
                        >
                          {isDone && '✓'}
                        </button>
                        <span className="font-display w-7 shrink-0 text-xs text-white/25">
                          {String(m.number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-semibold ${isDone ? 'text-white/60 line-through' : 'text-white'}`}>
                            {m.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-white/40">
                            {m.district ? (
                              <Link href={`/location/${m.district}`} className="hover:text-[var(--cyan)]">
                                📍 {m.startsAt}
                              </Link>
                            ) : (
                              <>📍 {m.startsAt}</>
                            )}
                          </p>
                        </div>
                        <span
                          className="hidden shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wider sm:inline"
                          style={{ borderColor: w.color + '66', color: w.color }}
                        >
                          {w.label}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>

      {/* ---------- STRANGERS & FREAKS ---------- */}
      <section className="mt-16">
        <h2 className="font-display text-xl text-white">Strangers &amp; side jobs</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Optional jobs from Leonida&apos;s locals, grouped by who hands them out and the chapter they open up in.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {strangers.map((s) => {
            const hidden = s.chapter > shield;
            return (
              <div key={s.character} className="rounded-lg border border-white/10 p-4">
                <div className="flex items-baseline justify-between">
                  <p className="font-semibold text-white">{s.character}</p>
                  <span className="text-[10px] uppercase tracking-wider text-white/35">
                    Ch. {s.chapter}{s.note ? ` · ${s.note}` : ''}
                  </span>
                </div>
                <ul className={`mt-2 space-y-1 text-xs text-[var(--muted)] ${hidden ? 'select-none blur-sm' : ''}`}>
                  {s.missions.map((m) => (
                    <li key={m}>• {m}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
