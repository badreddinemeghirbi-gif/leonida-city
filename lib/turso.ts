import { createClient, type Client } from '@libsql/client';
import { createHash, randomBytes } from 'crypto';

let client: Client | null = null;
export function db(): Client {
  if (!client) client = createClient({ url: process.env.TURSO_DATABASE_URL ?? '', authToken: process.env.TURSO_AUTH_TOKEN });
  return client;
}
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(24).toString('base64url');

/** A one-way code for today's visitor. The salt changes daily, so it can't be
    joined up across days, and the address itself is never stored. */
export function visitorCode(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
  return sha(`${ip}|${new Date().toISOString().slice(0, 10)}|${process.env.AUTH_SECRET ?? 'leonida'}`).slice(0, 24);
}
