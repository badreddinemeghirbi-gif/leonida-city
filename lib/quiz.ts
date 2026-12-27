import raw from '@/data/buildings.json';
import { districts } from '@/lib/places';
import { db } from '@/lib/turso';
import { checkName } from '@/lib/names';

export class Refused extends Error {}
export const ROUNDS = 5;
export const MAX = 1000;
/** Rounds from this number up are practice: any seed, never on the leaderboard. */
export const PRACTICE = 100000;
const FIRST = Date.UTC(2026, 11, 27);
const buildings = raw as unknown as [string, number, number, string][];

type Stop = { name: string; hint: string; x: number; y: number };
const LANDMARKS: [string, string][] = [
  ['Vercetti Estate', 'Starfish Island'], ['Vice City Hall', 'Peacock Bay'], ['Leonida State Prison', 'Kelly County'], ['Allied Crystal Stadium', 'Ambrosia'],
  ['Ambrosia Raceway Park', 'Ambrosia'], ['Crystal Beach Club', 'Washington Beach'], ['Vice Museum of Art', 'Washington Beach'], ['The Edwardian', 'Washington Beach'],
  ['Galina Ballet Opera House', 'Bayside'], ['Gemini Tower', 'Bayside'], ['Kensinger Tower', 'Downtown'], ['Lexicon Center', 'Downtown'], ['Heath Tower', 'Downtown'],
  ['Piker Financial Center', 'Downtown'], ['Vice City Casino', 'Vice-Dale County'], ['Leaf Links Golf Club', 'Leaf Links'], ['Watson Island Sea Port', 'Vice-Dale County'],
  ['Merlin\'s Palace Casino', 'Balsero'], ['St. Lucia Lighthouse', 'Millport'], ['King Gator Adventure Golf', 'Buckskin'], ['Kowaachobee Hotel & Casino', 'Buckskin'],
  ['Tisha-Wocka Flea Market', 'Tisha-Wocka'], ['Jason\'s House', 'Key Lento'], ['Brian\'s Boat Works & Marina', 'Key Lento'], ['The Rusty Anchor', 'Key Lento'],
  ['Mile Zero Air Station', 'Southwind'], ['Gellhorn Drive-In Theatre', 'Port Gellhorn'], ['Hank\'s Waffles', 'Port Gellhorn'], ['Red Raccoon Diner', 'Port Gellhorn'],
  ['Marshland Animal Park', 'Mariana County'], ['Presidential Bunker', 'Leonard County'], ['Cellerica Campus', 'Belville'], ['Cecilia Richardson\'s Mansion', 'Belville'],
  ['Capri City Jackals Stadium', 'Capri'], ['Capri Country Club', 'Capri'], ['King\'s Crown Hotel', 'Capri'], ['Evergreen Mall', 'Waning Sands'], ['Galaxy Mall', 'Waning Sands'],
  ['Spire Theatre', 'Little Cuba'], ['Matador Park', 'Little Cuba'], ['Opium Nights Hotel', 'Tequesta'], ['Neo Paloma Apartments', 'Tequesta'], ['Akio Hotel', 'Tequesta Retreat'],
  ['Fleeca Field', 'Rockridge'], ['The Hub Gallery', 'Stockyard'], ['Boone Speedway', 'Hamlet'], ['Vice City Oceanarium', 'Catalan Key'], ['Hillside Winery', 'Kelly County'],
  ['Dawson Dam', 'Lummox County'], ['VCIA Control Tower', 'Vice City International Airport'], ['Stick\'s Bar', 'Grayson'],
];
const PLACES: Stop[] = LANDMARKS.flatMap(([n, d]) => {
  const a = buildings.find((q) => q[0] === n && q[3] === d) ?? buildings.find((q) => q[0] === n);
  return a ? [{ name: a[0], hint: `It’s in ${a[3]}.`, x: a[1], y: a[2] }] : [];
});
const SKIP = new Set(['Vice-Dale County', 'Kelly County', 'Lummox County', 'Leonard County', 'Mariana County', 'Moreau']);
const AREAS: Stop[] = districts.filter((d) => !SKIP.has(d.name)).map((d) => ({ name: d.name, hint: `It’s in ${d.county}.`, x: d.game.x, y: d.game.y }));

const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const today = (now = Date.now()) => Math.floor((now - FIRST) / 86400000) + 1;
export const validRound = (n: number) => Number.isInteger(n) && ((n >= 1 && n <= today()) || (n >= PRACTICE && n < 2e9));

function stops(round: number): Stop[] {
  const r = rng(round * 7919 + 17);
  const take = <T,>(pool: T[], n: number) => { const p = [...pool]; const out: T[] = []; while (out.length < n && p.length) out.push(p.splice(Math.floor(r() * p.length), 1)[0]); return out; };
  return [...take(AREAS, 2), ...take(PLACES, 3)];
}
export const questions = (round: number) => stops(round).map((s) => ({ place: s.name, hint: s.hint }));
export function answer(round: number, i: number, x: number, y: number) {
  const s = stops(round)[i];
  if (!s || !Number.isFinite(x) || !Number.isFinite(y)) throw new Refused('That answer didn’t make sense.');
  const d = Math.hypot(s.x - x, s.y - y), free = i < 2 ? 350 : 120;
  return { x: s.x, y: s.y, metres: Math.round(d), points: d <= free ? MAX : Math.round(MAX * Math.exp(-(d - free) / 1500)) };
}

let ready: Promise<unknown> | null = null;
function schema() {
  if (!ready) ready = db().execute(`CREATE TABLE IF NOT EXISTS quiz_scores (id INTEGER PRIMARY KEY AUTOINCREMENT, day INTEGER NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, visitor TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')), UNIQUE(day, name))`).catch((e) => { ready = null; throw e; });
  return ready;
}
export async function board(day: number) {
  await schema();
  const [top, n] = await Promise.all([
    db().execute({ sql: `SELECT name, score FROM quiz_scores WHERE day = ? ORDER BY score DESC, id ASC LIMIT 10`, args: [day] }),
    db().execute({ sql: `SELECT COUNT(*) AS n FROM quiz_scores WHERE day = ?`, args: [day] }),
  ]);
  return { top: top.rows.map((r) => ({ name: String(r.name), score: Number(r.score) })), players: Number(n.rows[0]?.n ?? 0) };
}
export async function post(day: number, guesses: unknown, rawName: unknown, visitor: string) {
  if (day !== today() && day !== today() - 1) throw new Refused('That quiz is over. Play today’s.');
  if (!Array.isArray(guesses) || guesses.length !== ROUNDS) throw new Refused('Answer all five first.');
  const n = checkName(rawName); if (!n.ok) throw new Refused(n.error);
  const score = guesses.reduce((t: number, g, i) => t + answer(day, i, Number(g?.[0]), Number(g?.[1])).points, 0);
  await schema();
  const used = await db().execute({ sql: `SELECT COUNT(*) AS n FROM quiz_scores WHERE day = ? AND visitor = ?`, args: [day, visitor] });
  if (Number(used.rows[0]?.n) >= 6) throw new Refused('Too many scores from this connection today.');
  try { await db().execute({ sql: `INSERT INTO quiz_scores (day, name, score, visitor) VALUES (?,?,?,?)`, args: [day, n.name, score, visitor] }); }
  catch (e) { if (String(e).includes('UNIQUE')) throw new Refused('That name is already on today’s board. Try another.'); throw e; }
  const rank = await db().execute({ sql: `SELECT COUNT(*) AS n FROM quiz_scores WHERE day = ? AND score > ?`, args: [day, score] });
  return { score, rank: Number(rank.rows[0]?.n) + 1, ...(await board(day)) };
}
