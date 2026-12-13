import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { isSameOriginJson } from './session';

// Next builds req.url from the listen address in Docker (0.0.0.0:3000), not from the browser URL.
function post(headers: Record<string, string>) {
  return new NextRequest('http://0.0.0.0:3000/api/auth/login', { method: 'POST', headers });
}

const json = { 'content-type': 'application/json' };

describe('isSameOriginJson', () => {
  it('accepts JSON from the host the browser used, whatever address Next listens on', () => {
    expect(
      isSameOriginJson(post({ ...json, host: 'localhost:3100', origin: 'http://localhost:3100' }))
    ).toBe(true);
  });

  it('uses X-Forwarded-Host behind an ingress', () => {
    const req = post({
      ...json,
      host: 'qc-admin-web:3000',
      'x-forwarded-host': 'admin.dev.example.test',
      origin: 'https://admin.dev.example.test'
    });
    expect(isSameOriginJson(req)).toBe(true);
  });

  it('rejects another origin', () => {
    expect(
      isSameOriginJson(post({ ...json, host: 'localhost:3100', origin: 'https://evil.example' }))
    ).toBe(false);
  });

  it('rejects a missing or broken Origin', () => {
    expect(isSameOriginJson(post({ ...json, host: 'localhost:3100' }))).toBe(false);
    expect(isSameOriginJson(post({ ...json, host: 'localhost:3100', origin: 'null' }))).toBe(false);
  });

  it('rejects a non-JSON body (a cross-site HTML form)', () => {
    const req = post({
      'content-type': 'application/x-www-form-urlencoded',
      host: 'localhost:3100',
      origin: 'http://localhost:3100'
    });
    expect(isSameOriginJson(req)).toBe(false);
  });
});
