'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/* ---------- data shape of /public/data/leonida-map.json ---------- */
type Pt = [number, number, number, number, number, string?, string?];
type MapData = {
  updated: string;
  bounds: [number, number, number, number];
  groups: { name: string; color: string }[];
  cats: { slug: string; name: string; g: number; n: number }[];
  names: string[];
  districts: [string, string, number, number, number][];
  pts: Pt[];
};

const FOUND_KEY = 'leonida-found';
const LANDMARKS = 'Landmarks';

function loadFound(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(FOUND_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}
function saveFound(s: Set<string>) {
  try {
    localStorage.setItem(FOUND_KEY, JSON.stringify([...s]));
  } catch {
    /* storage blocked */
  }
}

/* ---------- basemap tiles (public/tiles, built by scripts/build-map-tiles.py) ----------
   gtadb scheme: world -16384..16384 m, origin north-west, 2^(z+2) tiles per side. */
type TileIndex = { maxZoom: number; tiles: Record<string, string[]> };
const tileImgs = new Map<string, HTMLImageElement>();
const TILE_WORLD = 32768;

/* Pre-rendered glow sprites, one per colour — much cheaper than shadowBlur */
const spriteCache = new Map<string, HTMLCanvasElement>();
function sprite(color: string) {
  let c = spriteCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, color);
  grad.addColorStop(0.25, color + 'cc');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  spriteCache.set(color, c);
  return c;
}

export default function LeonidaMap({
  initialCat,
  initialDistrict,
}: {
  initialCat?: string;
  initialDistrict?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [data, setData] = useState<MapData | null>(null);
  const [tileIndex, setTileIndex] = useState<{ max: number; have: Record<number, Set<string>> } | null>(null);
  const [error, setError] = useState(false);

  /* view: world centre + pixels-per-metre */
  const view = useRef({ cx: 0, cy: 0, s: 0.05 });
  const size = useRef({ w: 800, h: 600, dpr: 1 });

  const [groupsOn, setGroupsOn] = useState<Set<number>>(new Set());
  const [onlyCat, setOnlyCat] = useState<number | null>(null);
  const [hideFound, setHideFound] = useState(false);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const [query, setQuery] = useState('');
  const [openGroup, setOpenGroup] = useState<number | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [, force] = useState(0);

  /* ---------- load ---------- */
  useEffect(() => {
    setFound(loadFound());
    fetch('/tiles/index.json')
      .then((r) => r.json())
      .then((t: TileIndex) =>
        setTileIndex({
          max: t.maxZoom,
          have: Object.fromEntries(Object.entries(t.tiles).map(([z, l]) => [Number(z), new Set(l)])),
        })
      )
      .catch(() => {});
    fetch('/data/leonida-map.json')
      .then((r) => r.json())
      .then((d: MapData) => {
        setData(d);
        setGroupsOn(new Set([d.groups.findIndex((g) => g.name === 'Collectibles')]));
        if (initialCat) {
          const ci = d.cats.findIndex((c) => c.slug === initialCat);
          if (ci >= 0) {
            setOnlyCat(ci);
            setOpenGroup(d.cats[ci].g);
          }
        }
      })
      .catch(() => setError(true));
  }, [initialCat]);

  const catGroup = useMemo(() => data?.cats.map((c) => c.g) ?? [], [data]);
  const landmarkG = useMemo(() => data?.groups.findIndex((g) => g.name === LANDMARKS) ?? -1, [data]);

  const isVisible = useCallback(
    (p: Pt) => {
      const g = catGroup[p[2]];
      if (g === landmarkG) return false;
      if (onlyCat !== null) return p[2] === onlyCat;
      if (!groupsOn.has(g)) return false;
      if (hideFound && p[6] && found.has(p[6])) return false;
      return true;
    },
    [catGroup, landmarkG, onlyCat, groupsOn, hideFound, found]
  );

  /* ---------- fit view ---------- */
  const fit = useCallback(
    (x0: number, y0: number, x1: number, y1: number, pad = 40) => {
      const { w, h } = size.current;
      view.current = {
        cx: (x0 + x1) / 2,
        cy: (y0 + y1) / 2,
        s: Math.min((w - pad * 2) / Math.max(x1 - x0, 200), (h - pad * 2) / Math.max(y1 - y0, 200)),
      };
      force((n) => n + 1);
    },
    []
  );

  const fitAll = useCallback(() => {
    if (!data) return;
    const [x0, y0, x1, y1] = data.bounds;
    fit(x0, y0, x1, y1, 20);
  }, [data, fit]);

  /* ---------- resize ---------- */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      size.current = { w: r.width, h: r.height, dpr: Math.min(window.devicePixelRatio || 1, 2) };
      const c = canvasRef.current!;
      c.width = r.width * size.current.dpr;
      c.height = r.height * size.current.dpr;
      force((n) => n + 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* first fit once data + size known */
  const fitted = useRef(false);
  useEffect(() => {
    if (!data || fitted.current || size.current.w < 10) return;
    fitted.current = true;
    if (initialDistrict) {
      const di = data.districts.findIndex(([, id]) => id === initialDistrict);
      const pts = data.pts.filter((p) => p[4] === di);
      if (pts.length) {
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        fit(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 60);
        return;
      }
    }
    fitAll();
  });

  /* ---------- projection ---------- */
  const toScreen = (x: number, y: number) => {
    const { cx, cy, s } = view.current;
    const { w, h } = size.current;
    return [w / 2 + (x - cx) * s, h / 2 - (y - cy) * s] as const;
  };
  const toWorld = (sx: number, sy: number) => {
    const { cx, cy, s } = view.current;
    const { w, h } = size.current;
    return [cx + (sx - w / 2) / s, cy - (sy - h / 2) / s] as const;
  };

  /* ---------- draw ---------- */
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !data) return;
    const ctx = c.getContext('2d')!;
    const { w, h, dpr } = size.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    /* basemap */
    ctx.fillStyle = '#080f26';
    ctx.fillRect(0, 0, w, h);
    if (tileIndex) {
      const want = Math.log2(32 * view.current.s * dpr);
      const zt = Math.max(0, Math.min(tileIndex.max, Math.round(want)));
      const drawLevel = (z: number) => {
        const n = 2 ** (z + 2);
        const tw = TILE_WORLD / n; // metres per tile
        const [wx0, wy0] = toWorld(0, 0);
        const [wx1, wy1] = toWorld(w, h);
        const tx0 = Math.max(0, Math.floor((wx0 + 16384) / tw));
        const tx1 = Math.min(n - 1, Math.floor((wx1 + 16384) / tw));
        const ty0 = Math.max(0, Math.floor((16384 - wy0) / tw));
        const ty1 = Math.min(n - 1, Math.floor((16384 - wy1) / tw));
        let complete = true;
        for (let ty = ty0; ty <= ty1; ty++) {
          for (let tx = tx0; tx <= tx1; tx++) {
            const key = `${ty}_${tx}`;
            if (!tileIndex.have[z]?.has(key)) continue;
            const id = `${z}/${key}`;
            let img = tileImgs.get(id);
            if (!img) {
              img = new Image();
              img.onload = () => force((k) => k + 1);
              img.src = `/tiles/${id}.webp`;
              tileImgs.set(id, img);
            }
            if (!img.complete || !img.naturalWidth) { complete = false; continue; }
            const [sx, sy] = toScreen(tx * tw - 16384, 16384 - ty * tw);
            const size = tw * view.current.s;
            ctx.drawImage(img, sx, sy, size + 0.5, size + 0.5);
          }
        }
        return complete;
      };
      // lower level first as a placeholder while sharper tiles stream in
      if (zt > 0) drawLevel(zt - 1);
      drawLevel(zt);
    }

    /* district labels */
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [name, , dx, dy, total] of data.districts) {
      /* the basemap has its own street-level labels once you zoom in */
      if (view.current.s > 0.11) break;
      if (view.current.s < 0.045 && total < 250) continue;
      const [sx, sy] = toScreen(dx, dy);
      if (sx < -80 || sy < -20 || sx > w + 80 || sy > h + 20) continue;
      ctx.font = `600 ${view.current.s > 0.12 ? 13 : 11}px Inter, system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(name.toUpperCase(), sx, sy);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(name.toUpperCase(), sx, sy);
    }

    /* glow layer */
    ctx.globalCompositeOperation = 'lighter';
    const gs = Math.max(6, Math.min(18, view.current.s * 160));
    for (const p of data.pts) {
      if (!isVisible(p)) continue;
      const [sx, sy] = toScreen(p[0], p[1]);
      if (sx < -gs || sy < -gs || sx > w + gs || sy > h + gs) continue;
      const done = p[6] && found.has(p[6]);
      ctx.globalAlpha = done ? 0.25 : 0.85;
      ctx.drawImage(sprite(data.groups[catGroup[p[2]]].color), sx - gs / 2, sy - gs / 2, gs, gs);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* selection ring */
    if (selected !== null) {
      const p = data.pts[selected];
      const [sx, sy] = toScreen(p[0], p[1]);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = data.groups[catGroup[p[2]]].color;
      ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.stroke();
    }
  });

  /* ---------- hit test ---------- */
  const pick = (sx: number, sy: number, radius = 12) => {
    if (!data) return null;
    let best = -1;
    let bd = radius * radius;
    data.pts.forEach((p, i) => {
      if (!isVisible(p)) return;
      const [px, py] = toScreen(p[0], p[1]);
      const d = (px - sx) ** 2 + (py - sy) ** 2;
      if (d < bd) { bd = d; best = i; }
    });
    return best >= 0 ? best : null;
  };

  /* ---------- pointer: pan, pinch, click ---------- */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: boolean; pinch?: number }>({ moved: false });

  const zoomAt = (sx: number, sy: number, k: number) => {
    const [wx, wy] = toWorld(sx, sy);
    const s = Math.max(0.01, Math.min(0.9, view.current.s * k));
    view.current.s = s;
    const [nx, ny] = toWorld(sx, sy);
    view.current.cx += wx - nx;
    view.current.cy += wy - ny;
    force((n) => n + 1);
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = c.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  });

  const local = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e: React.PointerEvent) => {
    canvasRef.current!.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    drag.current = { moved: false };
  };

  const onMove = (e: React.PointerEvent) => {
    const p = local(e);
    const prev = pointers.current.get(e.pointerId);
    if (!prev) {
      if (e.pointerType === 'mouse') {
        const i = pick(p.x, p.y, 9);
        setHover(i !== null ? { i, x: p.x, y: p.y } : null);
      }
      return;
    }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.entries()];
      const other = a[0] === e.pointerId ? b[1] : a[1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(p.x - other.x, p.y - other.y);
      if (before > 0) zoomAt((p.x + other.x) / 2, (p.y + other.y) / 2, after / before);
    } else {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.current.moved = true;
      view.current.cx -= dx / view.current.s;
      view.current.cy += dy / view.current.s;
      force((n) => n + 1);
    }
    pointers.current.set(e.pointerId, p);
  };

  const onUp = (e: React.PointerEvent) => {
    const p = local(e);
    const wasPinch = pointers.current.size > 1;
    pointers.current.delete(e.pointerId);
    if (!drag.current.moved && !wasPinch) {
      const i = pick(p.x, p.y, e.pointerType === 'mouse' ? 12 : 22);
      setSelected(i);
      if (i !== null) setPanelOpen(true);
    }
  };

  /* ---------- actions ---------- */
  const toggleFound = (id: string) => {
    setFound((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveFound(next);
      return next;
    });
  };

  const flyTo = (i: number) => {
    if (!data) return;
    const p = data.pts[i];
    view.current = { cx: p[0], cy: p[1], s: Math.max(view.current.s, 0.35) };
    const g = catGroup[p[2]];
    if (onlyCat !== null && onlyCat !== p[2]) setOnlyCat(null);
    if (g !== landmarkG && !groupsOn.has(g)) setGroupsOn((s) => new Set(s).add(g));
    setSelected(i);
    setQuery('');
    setPanelOpen(true);
    force((n) => n + 1);
  };

  /* ---------- search ---------- */
  const results = useMemo(() => {
    if (!data || query.trim().length < 2) return [];
    const q = query.toLowerCase();
    const out: number[] = [];
    for (let i = 0; i < data.pts.length && out.length < 25; i++) {
      const p = data.pts[i];
      const name = data.names[p[3]];
      if (!name) continue;
      const hay = `${name} ${data.cats[p[2]].name} ${p[4] >= 0 ? data.districts[p[4]][0] : ''} ${p[5] ?? ''}`.toLowerCase();
      if (hay.includes(q)) out.push(i);
    }
    return out;
  }, [data, query]);

  /* ---------- progress per category ---------- */
  const progress = useMemo(() => {
    const m = new Map<number, number>();
    if (!data) return m;
    for (const p of data.pts) if (p[6] && found.has(p[6])) m.set(p[2], (m.get(p[2]) ?? 0) + 1);
    return m;
  }, [data, found]);

  if (error) {
    return (
      <p className="rounded-xl border border-red-400/40 p-6 text-sm text-red-300">
        The map data didn&apos;t load. Refresh the page to try again.
      </p>
    );
  }

  const sel = selected !== null && data ? data.pts[selected] : null;
  const totalTrackable = data ? data.pts.filter((p) => p[6]).length : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* ---------- SIDEBAR ---------- */}
      <aside className="order-2 space-y-4 lg:order-1">
        <div className="relative">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 10,000+ places…"
            className="w-full rounded-md border border-white/15 bg-black/60 px-4 py-3 text-sm text-white outline-none focus:border-[var(--cyan)]"
          />
          {results.length > 0 && data && (
            <ul className="glass absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-md border border-white/15">
              {results.map((i) => {
                const p = data.pts[i];
                return (
                  <li key={i}>
                    <button
                      onClick={() => flyTo(i)}
                      className="block w-full px-3 py-2 text-left text-xs hover:bg-white/5"
                    >
                      <span className="text-white">{data.names[p[3]]}</span>
                      <span className="ml-2 text-white/35">
                        {data.cats[p[2]].name}
                        {p[4] >= 0 && ` · ${data.districts[p[4]][0]}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {data && (
          <div className="rounded-xl border border-white/10 p-3">
            <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-white/40">
              <span>Layers</span>
              <span className="text-[var(--cyan)]">
                {found.size}/{totalTrackable} found
              </span>
            </div>

            {onlyCat !== null && (
              <button
                onClick={() => setOnlyCat(null)}
                className="mb-2 w-full rounded-md border border-[var(--pink)]/60 px-3 py-2 text-left text-xs text-[var(--pink)]"
              >
                Showing only {data.cats[onlyCat].name} — show all ✕
              </button>
            )}

            <ul className="space-y-1">
              {data.groups.map((g, gi) => {
                if (g.name === LANDMARKS) return null;
                const on = groupsOn.has(gi);
                const cats = data.cats.map((c, ci) => ({ ...c, ci })).filter((c) => c.g === gi);
                const total = cats.reduce((n, c) => n + c.n, 0);
                return (
                  <li key={g.name}>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setGroupsOn((s) => {
                            const n = new Set(s);
                            if (n.has(gi)) n.delete(gi);
                            else n.add(gi);
                            return n;
                          })
                        }
                        className="flex flex-1 items-center gap-2 rounded px-2 py-1.5 text-left text-xs transition hover:bg-white/5"
                        style={{ opacity: on ? 1 : 0.35 }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: g.color, boxShadow: on ? `0 0 8px ${g.color}` : 'none' }}
                        />
                        <span className="flex-1 text-white/80">{g.name}</span>
                        <span className="text-white/30">{total}</span>
                      </button>
                      <button
                        onClick={() => setOpenGroup(openGroup === gi ? null : gi)}
                        aria-label={`Categories in ${g.name}`}
                        className="px-1 text-white/30 hover:text-white"
                      >
                        {openGroup === gi ? '−' : '+'}
                      </button>
                    </div>
                    {openGroup === gi && (
                      <ul className="mb-2 ml-6 mt-1 space-y-0.5">
                        {cats.map((c) => (
                          <li key={c.slug}>
                            <button
                              onClick={() => setOnlyCat(onlyCat === c.ci ? null : c.ci)}
                              className={`flex w-full justify-between rounded px-2 py-1 text-left text-[11px] transition hover:bg-white/5 ${
                                onlyCat === c.ci ? 'text-[var(--cyan)]' : 'text-white/55'
                              }`}
                            >
                              <span>{c.name}</span>
                              <span className="text-white/30">
                                {progress.get(c.ci) ?? 0}/{c.n}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>

            <label className="mt-3 flex cursor-pointer items-center gap-2 px-2 text-[11px] text-white/50">
              <input
                type="checkbox"
                checked={hideFound}
                onChange={(e) => setHideFound(e.target.checked)}
                className="accent-[var(--pink)]"
              />
              Hide what I&apos;ve found
            </label>
          </div>
        )}

        <p className="px-1 text-[10px] leading-relaxed text-white/30">
          Map: Yanis &amp; the GTA Mapping Community, GTA VI Map Tiles (CC BY 4.0, map.gtadb.org),
          recoloured. Locations: GTAVIMap by jeanropke, GTA VI Landmarks Data (CC BY 4.0) and
          GTA6Help (CC BY 4.0).{' '}
          <Link href="/credits" className="underline">
            Credits
          </Link>
        </p>
      </aside>

      {/* ---------- MAP ---------- */}
      <div className="order-1 lg:order-2">
        <div
          ref={wrapRef}
          className="neon-border relative h-[68vh] min-h-[420px] overflow-hidden rounded-xl bg-[#080f26]"
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full touch-none"
            style={{ cursor: hover ? 'pointer' : 'grab' }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
            onPointerLeave={() => setHover(null)}
          />

          <span className="pointer-events-none absolute bottom-1.5 right-2 z-10 text-[9px] text-white/40">
            Map: Yanis &amp; GTA Mapping Community · GTA VI Map Tiles (CC BY 4.0), map.gtadb.org · recoloured
          </span>

          {!data && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-display animate-pulse text-xs uppercase tracking-[0.4em] text-[var(--cyan)]">
                Loading Leonida
              </span>
            </div>
          )}

          {hover && data && (
            <div
              className="glass pointer-events-none absolute z-10 rounded-md border border-white/15 px-2.5 py-1.5 text-[11px]"
              style={{ left: hover.x + 14, top: hover.y + 10 }}
            >
              <span className="text-white">{data.names[data.pts[hover.i][3]] || data.cats[data.pts[hover.i][2]].name}</span>
              <span className="block text-white/40">{data.cats[data.pts[hover.i][2]].name}</span>
            </div>
          )}

          {/* zoom controls */}
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
            <button
              onClick={() => zoomAt(size.current.w / 2, size.current.h / 2, 1.6)}
              aria-label="Zoom in"
              className="glass h-9 w-9 rounded-md border border-white/15 text-sm text-white/70 transition hover:border-[var(--cyan)] hover:text-white"
            >
              +
            </button>
            <button
              onClick={() => zoomAt(size.current.w / 2, size.current.h / 2, 1 / 1.6)}
              aria-label="Zoom out"
              className="glass h-9 w-9 rounded-md border border-white/15 text-sm text-white/70 transition hover:border-[var(--cyan)] hover:text-white"
            >
              −
            </button>
            <button
              onClick={fitAll}
              aria-label="Fit Leonida"
              className="glass h-9 w-9 rounded-md border border-white/15 text-sm text-white/70 transition hover:border-[var(--cyan)] hover:text-white"
            >
              ⤢
            </button>
          </div>

          {/* selection panel */}
          {sel && data && panelOpen && (
            <div className="glass absolute bottom-3 left-3 right-3 z-10 rounded-xl border p-4 sm:right-auto sm:w-80"
              style={{ borderColor: data.groups[catGroup[sel[2]]].color + '88' }}
            >
              <button
                onClick={() => setPanelOpen(false)}
                aria-label="Close"
                className="absolute right-3 top-2 text-white/40 hover:text-white"
              >
                ✕
              </button>
              <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: data.groups[catGroup[sel[2]]].color }}>
                {data.cats[sel[2]].name}
              </p>
              <h3 className="mt-1 pr-6 text-base font-semibold text-white">
                {data.names[sel[3]] || data.cats[sel[2]].name}
              </h3>
              {sel[4] >= 0 && (
                <Link
                  href={`/location/${data.districts[sel[4]][1]}`}
                  className="mt-1 inline-block text-xs text-[var(--cyan)] underline"
                >
                  {data.districts[sel[4]][0]} guide →
                </Link>
              )}
              {sel[5] && <p className="mt-2 text-xs text-[var(--muted)]">{sel[5]}</p>}
              {sel[6] && (
                <button
                  onClick={() => toggleFound(sel[6]!)}
                  className={`mt-3 w-full rounded-md px-3 py-2 text-xs font-semibold transition ${
                    found.has(sel[6]) ? 'bg-[var(--cyan)] text-black' : 'btn-ghost'
                  }`}
                >
                  {found.has(sel[6]) ? '✓ Found' : 'Mark as found'}
                </button>
              )}
            </div>
          )}
        </div>
        <p className="mt-2 text-[11px] text-white/30">
          Drag to pan · scroll or pinch to zoom · tap a dot for details. Progress is saved in this browser.
        </p>
      </div>
    </div>
  );
}
