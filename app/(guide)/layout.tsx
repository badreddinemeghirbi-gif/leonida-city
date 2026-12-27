import Script from 'next/script';
import SiteNav from '@/components/SiteNav';
import SiteFooter from '@/components/SiteFooter';
const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<><SiteNav />{children}<SiteFooter />{CLIENT && <Script async strategy="afterInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`} crossOrigin="anonymous" />}</>);
}
