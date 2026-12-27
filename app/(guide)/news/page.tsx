import Link from 'next/link'; import type { Metadata } from 'next'; import { getArticles } from '@/lib/news';
export const metadata: Metadata = { title: 'News from Leonida', description: 'What’s new in GTA 6 and on Leonida City.', alternates: { canonical: '/news' } };
const day = (s: string) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export default function Page() { return <main className="page"><h1>News</h1><p className="lede">What’s changed in the game and in this city.</p><ul className="news">{getArticles().map((a) => <li key={a.slug}><Link href={`/news/${a.slug}`}><time dateTime={a.date}>{day(a.date)}</time><div><b>{a.title}</b><span>{a.excerpt}</span></div></Link></li>)}</ul></main>; }
