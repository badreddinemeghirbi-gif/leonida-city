'use client';
import { useEffect, useState } from 'react';
let load: Promise<Map<string, number>> | null = null;
const count = () => (load ??= (async () => { const m = new Map<string, number>(); const f = new Set<string>(JSON.parse(localStorage.getItem('leonida-found') ?? '[]')); if (!f.size) return m; const d = await (await fetch('/data/leonida-map.json')).json(); for (const p of d.pts) if (p[6] && f.has(p[6])) { const s = d.cats[p[2]].slug; m.set(s, (m.get(s) ?? 0) + 1); } return m; })());
export default function Progress({ slug, total }: { slug: string; total: number }) { const [n, setN] = useState(0); useEffect(() => { count().then((m) => setN(m.get(slug) ?? 0)).catch(() => {}); }, [slug]); return <span className="soft">{n ? `${n} of ${total}` : total}</span>; }
