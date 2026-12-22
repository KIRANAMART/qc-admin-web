import { z } from 'zod';
import { STORE_PERMISSIONS } from '@/features/stores/lib/permissions';
import { latitude, longitude, parsePoint } from '@/features/maps/lib/coordinates';
import { addressSearchProvider } from '@/features/maps/lib/address-search';
import { AddressSearchError } from '@/features/maps/lib/address-search/types';
import { problemResponse } from '@/lib/api/problem-response';
import { getCurrentUser } from '@/lib/auth/session';
import { can } from '@/lib/rbac/can';
import { addressSearchLimiter } from '@/lib/security/rate-limit';

const querySchema = z.object({
  q: z.string().trim().min(3).max(200),
  lat: latitude.optional(),
  lng: longitude.optional()
});

/**
 * GET /api/maps/address-search?q=&lat=&lng= (KAN-268): addresses for the store form. Here and not
 * in the browser, because the Google key for it is secret. lat/lng = city centre, near it comes first.
 */
export async function GET(req: Request): Promise<Response> {
  const requestId = req.headers.get('x-request-id');
  const problem = (status: number, code: string, detail: string, retryAfter?: number) =>
    problemResponse(status, code, detail, {
      requestId,
      headers: retryAfter ? { 'Retry-After': String(retryAfter) } : undefined
    });

  const user = await getCurrentUser();
  if (!user)
    return problem(401, 'UNAUTHENTICATED', 'Your session has ended. Please sign in again.');
  if (![STORE_PERMISSIONS.create, STORE_PERMISSIONS.edit].some((p) => can(user.permissions, p))) {
    return problem(403, 'FORBIDDEN', "You don't have access to this.");
  }

  const provider = addressSearchProvider();
  if (!provider) return problem(404, 'NOT_FOUND', 'Address search is switched off.');

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return problem(400, 'VALIDATION_FAILED', 'Enter 3 to 200 letters.');
  const { q, lat = '', lng = '' } = parsed.data;

  const limit = addressSearchLimiter.hit(user.id);
  if (!limit.allowed) {
    const detail = 'Too many searches. Wait a minute, or place the pin by hand.';
    return problem(429, 'RATE_LIMITED', detail, limit.retryAfter);
  }

  try {
    const data = await provider.search(q, parsePoint({ latitude: lat, longitude: lng }));
    return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (!(error instanceof AddressSearchError)) throw error;
    console.error('address search failed:', error.message, 'request', requestId);
    const detail = "Address search isn't working right now. Place the pin by hand.";
    return problem(502, 'ADDRESS_SEARCH_UNAVAILABLE', detail);
  }
}
