'use client';
import { useCallback, useEffect, useRef, useState } from 'react'; import { DAY, useCity } from './CityShell';
type Q = { place: string; hint: string }; type A = { x: number; y: number; metres: number; points: number }; type Board = { top: { name: string; score: number }[]; players: number };
type Saved = { round: number; guesses: [number, number][]; answers: A[]; rank?: number; name?: string };
const KEY = 'leonida-quiz'; const far = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);
export default function QuizPanel() {
  const { city, ready, setLabels, setLight, tapRef } = useCity();
  const [qs, setQs] = useState<Q[]>([]); const [board, setBoard] = useState<Board>({ top: [], players: 0 }); const [step, setStep] = useState<'intro' | 'ask' | 'reveal' | 'done'>('intro');
  const [pin, setPin] = useState<[number, number] | null>(null); const [s, setS] = useState<Saved>({ round: 0, guesses: [], answers: [] }); const [hint, setHint] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [who, setWho] = useState(''); const [note, setNote] = useState('');
  const now = useRef(step); useEffect(() => { now.current = step; }, [step]);
  const practice = s.round >= 100000; const i = step === 'reveal' ? s.answers.length - 1 : s.answers.length; const q = qs[i], last = s.answers[s.answers.length - 1]; const total = s.answers.reduce((t, a) => t + a.points, 0);
  const load = useCallback(async (round?: number) => {
    setErr(''); setPin(null); setHint(false);
    try { const r = await fetch(`/api/quiz${round ? `?round=${round}` : ''}`); if (!r.ok) throw new Error(); const d = await r.json(); setQs(d.questions); setBoard({ top: d.top, players: d.players }); let sv: Saved = { round: d.round, guesses: [], answers: [] }; if (!round) try { const j = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (j?.round === d.round) sv = j; } catch {} setS(sv); setStep(round ? 'ask' : sv.answers.length === 5 ? 'done' : 'intro'); }
    catch { setErr('The quiz didn’t load. Reload the page to try again.'); }
  }, []);
  useEffect(() => { setLight(DAY); load(); try { setWho(localStorage.getItem('leonida-name') ?? ''); } catch {} }, [load, setLight]);
  const save = (n: Saved) => { setS(n); if (n.round < 100000) try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} };
  const over = useCallback(() => city?.flyTo({ x: innerWidth > 860 ? -4200 : -2500, y: innerWidth > 860 ? 100 : -2900, dist: innerWidth > 860 ? 29500 : 33000, tilt: 8, turn: 0 }, 1500), [city]);
  useEffect(() => { if (ready) over(); }, [ready, over]);
  useEffect(() => { tapRef.current = (t) => { if (now.current === 'ask' && t.ground) setPin([Math.round(t.ground.x), Math.round(t.ground.y)]); }; return () => { tapRef.current = null; }; }, [tapRef]);
  useEffect(() => {
    if (!city || !ready) return; const e = (x: number, y: number) => city.elevAt(x, y) + 30;
    if (step === 'ask') { setLabels(false, pin ? [{ id: 'p', x: pin[0], y: pin[1], h: e(...pin), text: 'Your answer', kind: 'pin' }] : []); city.setDots(pin ? [{ x: pin[0], y: pin[1], color: '#FFC145' }] : []); city.setRoute(null); }
    else if (step === 'reveal' && last) { const g = s.guesses[s.guesses.length - 1]; setLabels(false, [{ id: 'a', x: last.x, y: last.y, h: e(last.x, last.y), text: q?.place ?? '', kind: 'home' }]); city.setDots([{ x: g[0], y: g[1], color: '#FFC145' }, { x: last.x, y: last.y, color: '#12B5B0' }]); city.setRoute([g, [last.x, last.y]]); city.flyTo({ x: (g[0] + last.x) / 2, y: (g[1] + last.y) / 2, dist: Math.max(1500, Math.min(24000, last.metres * 3)), tilt: 42 }, 1600); }
    else { setLabels(false); city.setDots(step === 'done' ? s.answers.map((a) => ({ x: a.x, y: a.y, color: '#12B5B0' })) : []); city.setRoute(null); }
  }, [city, ready, step, pin, last, q, s, setLabels]);
  useEffect(() => () => { city?.setDots([]); city?.setRoute(null); }, [city]);
  const send = async (b: object) => { const r = await fetch('/api/quiz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); const d = await r.json(); if (!r.ok) throw new Error(d.error); return d; };
  const answer = async () => { if (!pin || busy) return; setBusy(true); setErr(''); try { const d = await send({ round: s.round, i, x: pin[0], y: pin[1] }); save({ ...s, guesses: [...s.guesses, pin], answers: [...s.answers, d] }); setStep('reveal'); } catch (e) { setErr(e instanceof Error && e.message ? e.message : 'The quiz isn’t answering. Try again.'); } setBusy(false); };
  const next = () => { setPin(null); setHint(false); setStep(s.answers.length === 5 ? 'done' : 'ask'); over(); };
  const post = async (e: React.FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); setErr(''); try { const d = await send({ round: s.round, guesses: s.guesses, name: who }); setBoard({ top: d.top, players: d.players }); save({ ...s, rank: d.rank, name: who.trim() }); try { localStorage.setItem('leonida-name', who.trim()); } catch {} } catch (x) { setErr(x instanceof Error && x.message ? x.message : 'That didn’t post. Try again.'); } setBusy(false); };
  const again = () => { load(100000 + Math.floor(Math.random() * 1e9)); over(); };
  const share = async () => { const t = `Leonida map quiz ${s.round}: ${total.toLocaleString('en')} of 5,000\n${s.answers.map((a, k) => `${k + 1}. ${a.points}`).join('\n')}\n${location.origin}/quiz`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); setNote('Copied'); } } catch {} };
  return (
    <section className="cab" aria-label="Map quiz">
      {step === 'intro' && <><h1>How well do you know the map?</h1><p>Five places, no labels. Tap where you think each one is. The closer you are, the more points you get. New places every day.</p><button className="btn btn-cab" disabled={!qs.length || !ready} onClick={() => setStep('ask')}>{s.answers.length ? `Carry on at question ${s.answers.length + 1}` : 'Start'}</button>{board.players > 0 && <p className="dim">{board.players} {board.players === 1 ? 'person has' : 'people have'} played today. Best score {board.top[0].score.toLocaleString('en')}.</p>}</>}
      {(step === 'ask' || step === 'reveal') && <div className="meter"><span>{practice ? 'Practice, question' : 'Question'} {i + 1} of 5</span><b>{total.toLocaleString('en')}</b></div>}
      {step === 'ask' && q && <><p className="says">Where is {q.place}?</p><p className="dim">{hint ? q.hint : <button className="link" onClick={() => setHint(true)}>Give me a hint</button>}</p><button className="btn btn-cab" onClick={answer} disabled={!pin || busy}>{pin ? (busy ? 'Checking' : 'That’s my answer') : 'Tap the map'}</button></>}
      {step === 'reveal' && last && <><p className="tip">{last.points}</p><p>{last.points === 1000 ? `Spot on. That’s ${q?.place}.` : `${q?.place} is ${far(last.metres)} from where you tapped.`}</p><button className="btn btn-cab" onClick={next}>{s.answers.length === 5 ? 'See my score' : 'Next question'}</button></>}
      {step === 'done' && <><h1>{total.toLocaleString('en')} points</h1><p>{practice ? 'out of 5,000. Practice rounds don’t count for the board.' : s.rank ? `You’re number ${s.rank} of ${board.players} today.` : 'out of 5,000. Add your name to today’s board.'}</p>
        <ol className="legs">{s.answers.map((a, k) => <li key={k}><span>{qs[k]?.place}</span><b>{a.points}</b></li>)}</ol>
        {!practice && !s.rank && <form className="post" onSubmit={post}><input value={who} onChange={(e) => setWho(e.target.value)} minLength={2} maxLength={18} required placeholder="Your name" aria-label="Your name" /><button className="btn btn-cab" disabled={busy}>Post score</button></form>}
        {!practice && board.top.length > 0 && <ol className="top">{board.top.map((t, k) => <li key={t.name} className={t.name === s.name ? 'me' : ''}><i>{k + 1}</i><span>{t.name}</span><b>{t.score.toLocaleString('en')}</b></li>)}</ol>}
        <div className="row"><button className="btn btn-cab" onClick={again}>Play a new round</button><button className="btn-2" onClick={share}>{note || 'Share'}</button></div></>}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}
