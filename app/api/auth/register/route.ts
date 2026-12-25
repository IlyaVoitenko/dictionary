import { randomUUID } from 'node:crypto';
import {
  clientIp,
  fail,
  hashPassword,
  json,
  limited,
  parseCredentials,
  sameOrigin,
  signupOpen,
  startSession,
} from '@/lib/server/auth';
import { db } from '@/lib/server/db';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'rejected');
  if (!(await signupOpen())) return fail(403, 'signup_closed');
  const creds = parseCredentials(await req.json().catch(() => null));
  if (typeof creds === 'string') return fail(400, creds);
  if (await limited(`reg:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
    return fail(429, 'too_many_attempts');
  }

  const id = randomUUID();
  const pass = await hashPassword(creds.password);
  try {
    await (await db()).execute({
      sql: 'INSERT INTO users (id, email, pass, created_at) VALUES (?, ?, ?, ?)',
      args: [id, creds.email, pass, Date.now()],
    });
  } catch {
    return fail(409, 'email_taken');
  }
  await startSession(id);
  return json({ user: { id, email: creds.email } });
}
