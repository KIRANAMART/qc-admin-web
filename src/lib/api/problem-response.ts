/** An error of our own server in the backend's shape (problem+json, KAN-72), so ApiError reads both. */
export function problemResponse(
  status: number,
  code: string,
  detail: string,
  { requestId, headers }: { requestId?: string | null; headers?: Record<string, string> } = {}
): Response {
  return Response.json(
    { status, code, detail, ...(requestId ? { request_id: requestId } : {}) },
    {
      status,
      headers: {
        'Content-Type': 'application/problem+json',
        'Cache-Control': 'no-store',
        ...headers
      }
    }
  );
}
