'use client';
import { useEffect, useMemo, useState } from 'react';
export type Mission = { id: string; number: number; name: string; chapter: number; character: string; startsAt: string; district: string | null };
type Chapter = { n: number; name: string; hub: string }; type Stranger = { character: string; chapter: number; note: string | null; missions: string[] };
const DONE = 'leonida-missions-done', SHIELD = 'leonida-spoiler-shield';
export default function MissionList({ chapters, missions, strangers }: { chapters: Chapter[]; missions: Mission[]; strangers: Stranger[] }) {
  const [done, setDone] = useState<Set<string>>(new Set()); const [open, setOpen] = useState(1); const [q, setQ] = useState('');
  useEffect(() => { try { const d = new Set<string>(JSON.parse(localStorage.getItem(DONE) ?? '[]')); setDone(d); const s = Number(localStorage.getItem(SHIELD)); const far = Math.max(1, ...missions.filter((m) => d.has(m.id)).map((m) => m.chapter)); setOpen(s >= 1 && s <= 5 ? Math.max(s, 1) : far); } catch {}
    const h = missions.find((m) => '#' + m.id === location.hash); if (h) { setOpen((o) => Math.max(o, h.chapter)); setTimeout(() => document.getElementById(h.id)?.scrollIntoView({ block: 'center' }), 60); } }, [missions]);
  const tick = (id: string) => setDone((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); try { localStorage.setItem(DONE, JSON.stringify([...n])); } catch {} return n; });
  const lift = (n: number) => { setOpen(n); try { localStorage.setItem(SHIELD, String(n)); } catch {} };
  const s = q.trim().toLowerCase(); const list = useMemo(() => missions.filter((m) => !s || `${m.name} ${m.startsAt} ${m.character}`.toLowerCase().includes(s)), [missions, s]);
  return (
    <>
      <div className="tools"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a mission" aria-label="Find a mission" /><span>{done.size} of {missions.length} done</span>{open > 1 && <button className="link" onClick={() => lift(1)}>Cover later chapters again</button>}</div>
      {chapters.map((c) => {
        const rows = list.filter((m) => m.chapter === c.n); const hidden = c.n > open; if (s && !hidden && !rows.length) return null; const st = strangers.filter((x) => x.chapter === c.n);
        return (
          <section key={c.n}>
            <h2>Chapter {c.n}{hidden ? '' : `: ${c.name}`}</h2>
            {hidden ? <div className="veil"><p>{missions.filter((m) => m.chapter === c.n).length} missions, covered so nothing gets spoiled.</p><button className="btn-2" onClick={() => lift(c.n)}>Show chapter {c.n}</button></div> : (<>
              <ol className="rows">{rows.map((m) => <li key={m.id} id={m.id} className={done.has(m.id) ? 'm done' : 'm'}><input type="checkbox" checked={done.has(m.id)} onChange={() => tick(m.id)} aria-label={`${m.name} done`} /><span className="n">{m.number}</span><b>{m.name}</b><span className="soft">{m.district ? <a href={`/map?area=${m.district}`}>{m.startsAt}</a> : m.startsAt}</span><span className="soft">{m.character}</span></li>)}</ol>
              {!s && st.length > 0 && <><h3>Strangers</h3><ul className="cols">{st.map((x) => <li key={x.character}><b>{x.character}</b><span className="soft">{x.missions.join(', ')}</span></li>)}</ul></>}
            </>)}
          </section>
        );
      })}
    </>
  );
}
