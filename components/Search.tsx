'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

type Row = [string, string, string, string, number];
let store: Promise<Row[]> | null = null;
const load = () => (store ??= fetch('/data/search.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).catch((e) => { store = null; throw e; }));
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase();
const ORDER = ['Page', 'Map layer', 'Cheat', 'Mission', 'Rare car', 'Wanted car', 'District', 'Weapon', 'Easter egg', 'Place'];

export default function Search({ auto = false, onGo, placeholder = 'Search a mission, car, cheat or shop' }: { auto?: boolean; onGo?: () => void; placeholder?: string }) {
  const router = useRouter(); const id = useId(); const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]); const [q, setQ] = useState(''); const [hi, setHi] = useState(0); const [err, setErr] = useState(false);
  const wake = () => { if (!rows.length) load().then((r) => { setRows(r); setErr(false); }).catch(() => setErr(true)); };
  useEffect(() => { if (auto) { input.current?.focus(); wake(); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [auto]);
  const s = plain(q.trim());
  const hits = useMemo(() => {
    if (s.length < 2) return []; const w = s.split(/\s+/); const out: [number, Row][] = [];
    for (const r of rows) {
      const n = plain(r[1]); if (r[0] === 'Mission' && r[4] > 2 && s.length < 6) continue; /* later chapters only show up for people who know the name */
      const all = `${n} ${plain(r[2])}`; if (!w.every((k) => all.includes(k))) continue;
      out.push([(n === s ? 0 : n.startsWith(s) ? 10 : n.includes(' ' + s) ? 20 : n.includes(s) ? 30 : 50) + ORDER.indexOf(r[0]), r]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1][1].length - b[1][1].length).slice(0, 9).map((x) => x[1]);
  }, [rows, s]);
  const go = (r: Row) => { setQ(''); input.current?.blur(); onGo?.(); router.push(r[3]); };
  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (hits[hi]) go(hits[hi]); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3a7 7 0 105 12l5 5 1.500-1.500-5-5A7 7 0 0010 3zm0 2.200a4.800 4.800 0 110 9.600 4.800 4.800 0 010-9.600z" /></svg>
      <input ref={input} value={q} onFocus={wake} onChange={(e) => { setQ(e.target.value); setHi(0); wake(); }} placeholder={placeholder} aria-label="Search the whole site" autoComplete="off" enterKeyHint="go" role="combobox" aria-expanded={s.length > 1} aria-controls={id} aria-activedescendant={hits[hi] ? `${id}-${hi}` : undefined}
        onKeyDown={(e) => { const n = Math.max(1, hits.length); if (e.key === 'ArrowDown') { e.preventDefault(); setHi((hi + 1) % n); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((hi - 1 + n) % n); } else if (e.key === 'Escape') { if (q) setQ(''); else onGo?.(); } }} />
      {s.length > 1 && (
        <ul id={id} role="listbox" className="hits">
          {hits.map((r, i) => <li key={r[3] + r[1] + i} id={`${id}-${i}`} role="option" aria-selected={i === hi}><button type="button" tabIndex={-1} className={i === hi ? 'on' : ''} onMouseEnter={() => setHi(i)} onClick={() => go(r)}><b>{r[1]}</b><span>{r[2]}</span><em>{r[0]}</em></button></li>)}
          {!hits.length && <li className="none">{err ? 'Search didn’t load. Check your connection and type again.' : rows.length ? 'Nothing by that name. Try one word, like “safe” or “Buffalo”.' : 'Searching'}</li>}
        </ul>
      )}
    </form>
  );
}
