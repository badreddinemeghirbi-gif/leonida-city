import SiteNav from '@/components/SiteNav'; import SiteFooter from '@/components/SiteFooter';
export default function NotFound() { return <><SiteNav /><main className="page"><h1>Wrong turn</h1><p className="lede">There’s nothing at this address. The page may have moved when the city was rebuilt.</p><p><a className="btn" href="/">Back to the city</a></p></main><SiteFooter /></>; }
