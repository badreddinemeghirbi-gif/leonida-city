'use client';
import { useEffect, useRef } from 'react';
const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT, SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT;
/** One responsive ad. Renders nothing until both the client ID and a real slot ID are set. */
export default function AdUnit() {
  const done = useRef(false);
  useEffect(() => { if (!CLIENT || !SLOT || done.current) return; done.current = true; try { const w = window as unknown as { adsbygoogle?: unknown[] }; (w.adsbygoogle = w.adsbygoogle || []).push({}); } catch {} }, []);
  if (!CLIENT || !SLOT) return null;
  return <div className="ad"><ins className="adsbygoogle" style={{ display: 'block' }} data-ad-client={CLIENT} data-ad-slot={SLOT} data-ad-format="auto" data-full-width-responsive="true" /></div>;
}
