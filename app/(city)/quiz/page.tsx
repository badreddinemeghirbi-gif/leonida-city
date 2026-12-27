import type { Metadata } from 'next'; import QuizPanel from '@/components/city/QuizPanel';
export const metadata: Metadata = { title: 'GTA 6 map quiz: find 5 places a day', description: 'How well do you know Leonida? Find five places on the GTA 6 map without labels. New places every day, plus unlimited practice rounds.', alternates: { canonical: '/quiz' } };
export default function Page() { return <QuizPanel />; }
