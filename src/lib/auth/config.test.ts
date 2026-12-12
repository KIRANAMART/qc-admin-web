import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAuthMode, safeNextPath } from './config';

describe('safeNextPath', () => {
  it.each([
    ['/dashboard/users', '/dashboard/users'],
    ['/dashboard/users?page=2', '/dashboard/users?page=2']
  ])('keeps in-app path %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '', null, undefined])(
    'falls back for unsafe value %s',
    (input) => {
      expect(safeNextPath(input)).toBe('/dashboard/overview');
    }
  );
});

describe('getAuthMode', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('defaults to mock', () => {
    vi.stubEnv('AUTH_MODE', undefined);
    expect(getAuthMode()).toBe('mock');
  });

  it('refuses mock in production', () => {
    vi.stubEnv('AUTH_MODE', 'mock');
    vi.stubEnv('APP_ENV', 'production');
    expect(() => getAuthMode()).toThrow(/not allowed/);
  });

  it('rejects unknown modes', () => {
    vi.stubEnv('AUTH_MODE', 'magic');
    expect(() => getAuthMode()).toThrow(/must be/);
  });
});
