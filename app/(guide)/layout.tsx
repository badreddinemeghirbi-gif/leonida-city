import AdsenseScript from '@/components/AdsenseScript';
import SiteNav from '@/components/SiteNav';
import SiteFooter from '@/components/SiteFooter';
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<><SiteNav />{children}<SiteFooter /><AdsenseScript /></>);
}
