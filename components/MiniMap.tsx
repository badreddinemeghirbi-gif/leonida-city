/** A crop of the state map with a pin on it. World space: x −9000..3900, y −9200..9300. */
export default function MiniMap({ x, y, zoom = 5, label, sharp = false }: { x: number; y: number; zoom?: number; label: string; sharp?: boolean }) {
  const u = (x + 9000) / 12900, v = (9300 - y) / 18500;
  return (
    <span className="mini" role="img" aria-label={label}>
      <span className="mini-in" style={{ width: `${zoom * 100}%`, left: `calc(50% - ${u * zoom * 100}%)`, transform: `translateY(${-v * 100}%)` }}><img src={sharp ? '/geo/state-a.webp' : '/geo/mini.webp'} alt="" width={1400} height={2008} loading="lazy" /></span>
      <i />
    </span>
  );
}
