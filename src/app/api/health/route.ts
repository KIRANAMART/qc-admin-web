// Liveness/readiness probe for the Docker HEALTHCHECK and Kubernetes (KAN-60).
// Public (src/proxy.ts lets it through without a session), never cached, no backend call:
// it only says "this Node process can serve requests".
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
}
