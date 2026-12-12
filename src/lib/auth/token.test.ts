import { describe, expect, it } from 'vitest';
import { signToken, verifyToken, type TokenPayload } from './token';

const future = () => Math.floor(Date.now() / 1000) + 60;
const payload = (overrides: Partial<TokenPayload> = {}): TokenPayload => ({
  sub: 'user-1',
  typ: 'access',
  exp: future(),
  jti: 'abc',
  ...overrides
});

describe('signed session tokens', () => {
  it('verifies a token it signed', async () => {
    const token = await signToken(payload());
    expect((await verifyToken(token, 'access'))?.sub).toBe('user-1');
  });

  it('rejects a tampered token', async () => {
    const token = await signToken(payload());
    const [body, sig] = token.split('.');
    const forged = `${body.slice(0, -2)}xx.${sig}`;
    expect(await verifyToken(forged, 'access')).toBeNull();
  });

  it('rejects an expired token', async () => {
    const token = await signToken(payload({ exp: Math.floor(Date.now() / 1000) - 1 }));
    expect(await verifyToken(token, 'access')).toBeNull();
  });

  it('rejects a refresh token used as an access token', async () => {
    const token = await signToken(payload({ typ: 'refresh' }));
    expect(await verifyToken(token, 'access')).toBeNull();
  });

  it('rejects garbage', async () => {
    expect(await verifyToken('not-a-token', 'access')).toBeNull();
  });
});
