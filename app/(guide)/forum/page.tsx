import type { Metadata } from 'next'; import ForumFeed from '@/components/ForumFeed'; import { stats } from '@/lib/forum';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Forum', description: 'Talk GTA 6 with other people who live here.', alternates: { canonical: '/forum' }, robots: { index: false, follow: false } };
export default async function Page() { const c = await stats().catch(() => null); return <main className="page"><h1>Forum</h1><p className="lede">Theories, finds, arguments.{c && c.posts > 0 ? ` ${c.posts} posts from ${c.members} people so far.` : ''} Keep it civil, no spam, no doxxing, and tag leaks as Leaks.</p><ForumFeed /></main>; }
