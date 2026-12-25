import { currentUser, json, signupOpen } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await currentUser();
  return json({ user, signup: user ? false : await signupOpen() });
}
