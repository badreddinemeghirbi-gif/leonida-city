import { NextResponse } from 'next/server';
import { answer, board, post, PRACTICE, questions, Refused, today, validRound } from '@/lib/quiz';
import { visitorCode } from '@/lib/turso';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const q = Number(new URL(req.url).searchParams.get('round')); const round = validRound(q) ? q : today();
  const b = round < PRACTICE ? await board(round).catch(() => ({ top: [], players: 0 })) : { top: [], players: 0 };
  return NextResponse.json({ round, questions: questions(round), ...b }, { headers: { 'Cache-Control': 'no-store' } });
}
export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => ({})); const round = Number(b.round);
    if (!validRound(round)) throw new Refused('That quiz doesn’t exist.');
    if (b.guesses) return NextResponse.json(await post(round, b.guesses, b.name, visitorCode(req)));
    return NextResponse.json(answer(round, Number(b.i), Number(b.x), Number(b.y)));
  } catch (e) {
    if (e instanceof Refused) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error('[quiz]', e); return NextResponse.json({ error: 'The quiz isn’t answering. Try again in a minute.' }, { status: 503 });
  }
}
