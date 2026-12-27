'use client';
import Link from 'next/link'; import { useState } from 'react';
export type Safe = { area: string; code: string; key: string };
export default function Safes({ safes }: { safes: Safe[] }) {
  const [a, setA] = useState('All areas'); const areas = [...new Set(safes.map((s) => s.area))];
  return <><div className="tools"><select className="tab" value={a} onChange={(e) => setA(e.target.value)} aria-label="Area"><option>All areas</option>{areas.map((x) => <option key={x}>{x}</option>)}</select></div><ul className="codes">{safes.filter((s) => a === 'All areas' || s.area === a).map((s) => <li key={s.key}><Link href={`/map?spot=${s.key}`}><b>{s.code}</b><span>{s.area}</span></Link></li>)}</ul></>;
}
