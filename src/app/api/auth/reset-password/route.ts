import { resetPasswordSchema } from '@/features/auth/schemas/reset-password';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { AuthError } from '@/lib/auth/errors';
import { authErrorResponse, clearSessionCookies, isSameOriginJson } from '@/lib/auth/session';
import { NextRequest, NextResponse } from 'next/server';

/** IAM-W1.2b: a reset signs out every session, this browser included. */
export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }
  const parsed = resetPasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input' }, { status: 422 });
  }
  try {
    await getAuthAdapter().resetPassword(parsed.data);
    const res = NextResponse.json({ ok: true });
    clearSessionCookies(res);
    return res;
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    throw error;
  }
}
