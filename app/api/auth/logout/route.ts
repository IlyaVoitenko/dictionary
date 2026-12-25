import { endSession, fail, json, sameOrigin } from '@/lib/server/auth';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'rejected');
  await endSession();
  return json({ ok: true });
}
