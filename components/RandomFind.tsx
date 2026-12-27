'use client';
import Link from 'next/link'; import { useEffect, useState } from 'react'; import MiniMap from './MiniMap';
export type Find = [string, string, string, number, number, string, string]; /* kind, name, area, x, y, key, note */
export default function RandomFind({ finds }: { finds: Find[] }) {
  const [i, setI] = useState(0); const [n, setN] = useState(0);
  useEffect(() => setI(Math.floor(Math.random() * finds.length)), [finds.length]);
  const f = finds[i]; const next = () => { let k = i; while (k === i) k = Math.floor(Math.random() * finds.length); setI(k); setN(n + 1); };
  return (
    <div className="find">
      <MiniMap key={f[5]} x={f[3]} y={f[4]} zoom={4} sharp label={`${f[1]} on the map, ${f[2]}`} />
      <div aria-live="polite"><p className="find-kind">{f[0]}</p><h3>{f[1]}</h3><p>{f[2]}{f[6] && `. ${f[6]}`}</p><div className="row"><button className="btn" onClick={next}>Show me another</button><Link className="btn-2" href={`/map?spot=${f[5]}`}>Open on the map</Link></div><p className="dim2">{finds.length} finds in here{n > 2 ? `. You’ve seen ${n + 1}.` : '.'}</p></div>
    </div>
  );
}
