/* Player names shown in public. Keeps obvious abuse, links and staff impersonation out. */
const BLOCK = ['nigg', 'nigr', 'fagg', 'fagot', 'kike', 'spic', 'chink', 'tranny', 'retard', 'rape', 'rapist', 'hitler', 'nazi', 'kkk', 'pedo', 'cunt', 'fuck', 'shit', 'bitch', 'whore', 'slut', 'porn', 'cock', 'pussy', 'penis', 'vagina', 'dick', 'isis'];
const RESERVED = ['admin', 'moderator', 'rockstar', 'taketwo', 'leonidacity', 'official', 'support'];
const SWAP: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };

export function checkName(input: unknown): { ok: true; name: string } | { ok: false; error: string } {
  const name = String(input ?? '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return { ok: false, error: 'Your name needs at least 2 characters.' };
  if (name.length > 18) return { ok: false, error: 'Keep your name to 18 characters.' };
  if (!/^[\p{L}\p{N} _.'-]+$/u.test(name) || !/[\p{L}\p{N}]/u.test(name)) return { ok: false, error: 'Use letters, numbers, spaces and . _ - only.' };
  if (/\.(com|net|org|gg|io|ru|xyz|city)\b/i.test(name)) return { ok: false, error: 'Links can’t be used as a name.' };
  const flat = [...name.toLowerCase()].map((c) => SWAP[c] ?? c).join('').replace(/[^\p{L}]/gu, '');
  if (BLOCK.some((b) => flat.includes(b)) || RESERVED.some((b) => flat.includes(b))) return { ok: false, error: 'That name can’t go on the board. Try another.' };
  return { ok: true, name };
}
