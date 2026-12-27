import Script from 'next/script';
const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
/** The AdSense tag. Goes on the front page and every reading page; the map, tour and quiz leave it out. */
export default function AdsenseScript() {
  if (!CLIENT) return null;
  return <Script id="adsense" async strategy="afterInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`} crossOrigin="anonymous" />;
}
