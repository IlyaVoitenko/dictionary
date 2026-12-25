import { describe, expect, it, vi } from 'vitest';

// The helpers under test do not touch the request cookies or the database.
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
vi.mock('@/lib/server/db', () => ({ db: async () => ({ execute: async () => ({ rows: [] }) }) }));

const { hashPassword, parseCredentials, sameOrigin, verifyPassword } = await import('@/lib/server/auth');

describe('passwords', () => {
  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(hash).not.toContain('correct horse');
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
    expect(await verifyPassword('correct horse batterx', hash)).toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashPassword('same password')).not.toBe(await hashPassword('same password'));
  });

  it('rejects a malformed stored hash', async () => {
    expect(await verifyPassword('x', 'garbage')).toBe(false);
  });
});

describe('parseCredentials', () => {
  it('normalises the email', () => {
    expect(parseCredentials({ email: '  User@Example.COM ', password: 'longenough' })).toEqual({
      email: 'user@example.com',
      password: 'longenough',
    });
  });

  it('reports what is wrong as an error code', () => {
    expect(parseCredentials(null)).toBe('credentials_required');
    expect(parseCredentials({ email: 1, password: 'x' })).toBe('credentials_required');
    expect(parseCredentials({ email: 'not-an-email', password: 'longenough' })).toBe('invalid_email');
    expect(parseCredentials({ email: 'a@b.co', password: 'short' })).toBe('password_too_short');
    expect(parseCredentials({ email: 'a@b.co', password: 'x'.repeat(201) })).toBe('password_too_long');
  });
});

describe('sameOrigin', () => {
  const req = (headers: Record<string, string>) => new Request('http://localhost/api', { headers });

  it('accepts requests from the site itself or without an Origin', () => {
    expect(sameOrigin(req({ host: 'example.test' }))).toBe(true);
    expect(sameOrigin(req({ host: 'example.test', origin: 'https://example.test' }))).toBe(true);
  });

  it('rejects other sites and broken Origin values', () => {
    expect(sameOrigin(req({ host: 'example.test', origin: 'https://evil.example' }))).toBe(false);
    expect(sameOrigin(req({ host: 'example.test', origin: 'nonsense' }))).toBe(false);
  });
});
