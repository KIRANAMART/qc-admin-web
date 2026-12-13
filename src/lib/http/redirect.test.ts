import { describe, expect, it } from 'vitest';
import { redirectTo } from './redirect';

describe('redirectTo', () => {
  it('sends a relative Location so the browser keeps its own host and port', () => {
    const res = redirectTo('/login?next=%2Fdashboard%2Forders');
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('/login?next=%2Fdashboard%2Forders');
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'dashboard'])(
    'refuses %s',
    (path) => {
      expect(() => redirectTo(path)).toThrow();
    }
  );
});
