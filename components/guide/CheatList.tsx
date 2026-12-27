'use client';
import { useState } from 'react';
export type Cheat = { id: string; name: string; category: string; effect: string; code: string[]; unlock: string | null };
const TURN: Record<string, number> = { UP: 0, RIGHT: 90, DOWN: 180, LEFT: 270 };
export default function CheatList({ codes, categories }: { codes: Cheat[]; categories: string[] }) {
  const [cat, setCat] = useState('All'); const list = codes.filter((c) => cat === 'All' || c.category === cat); const used = categories.filter((k) => codes.some((c) => c.category === k));
  return (<>
    <div className="tools">{['All', ...used].map((c) => <button key={c} className="tab" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
    <ul className="rows">{list.map((c) => <li key={c.id} id={c.id} className="c"><div><b>{c.name}</b><span className="soft">{c.effect}</span>{c.unlock && <span className="soft">To unlock: {c.unlock}</span>}</div><div className="pad" role="img" aria-label={c.code.join(', ').toLowerCase()}>{c.code.map((d, i) => <i key={i}><svg viewBox="0 0 18 18" style={{ transform: `rotate(${TURN[d] ?? 0}deg)` }}><path d="M9 2l6 7h-4v7H7V9H3z" /></svg></i>)}</div></li>)}</ul>
  </>);
}
