'use client';

import { useEffect, useState } from 'react';

/* Counts how many of a category the visitor has ticked on the map. */
export default function CollectiblesProgress({ slug, total }: { slug: string; total: number }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    try {
      const found = new Set<string>(JSON.parse(localStorage.getItem('leonida-found') ?? '[]'));
      if (!found.size) { setN(0); return; }
      fetch('/data/leonida-map.json')
        .then((r) => r.json())
        .then((d: { cats: { slug: string }[]; pts: (string | number)[][] }) => {
          const ci = d.cats.findIndex((c) => c.slug === slug);
          const count = d.pts.filter((p) => p[2] === ci && p[6] && found.has(p[6] as string)).length;
          if (!cancelled) setN(count);
        })
        .catch(() => {});
    } catch { setN(0); }
    return () => { cancelled = true; };
  }, [slug]);

  const pct = n === null ? 0 : Math.round((n / total) * 100);
  return (
    <div className="mt-2">
      <div className="h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-[var(--cyan)] transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-[10px] text-white/35">{n ?? 0}/{total} found</p>
    </div>
  );
}
