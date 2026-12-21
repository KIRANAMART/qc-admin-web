import { forgotPasswordSchema } from '@/features/auth/schemas/forgot-password';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { AuthError } from '@/lib/auth/errors';
import { authErrorResponse, isSameOriginJson } from '@/lib/auth/session';
import { NextRequest, NextResponse } from 'next/server';

/** IAM-W1.2a: always 202 for a valid email, whether or not the account exists. */
export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }
  const parsed = forgotPasswordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input' }, { status: 422 });
  }
  try {
    await getAuthAdapter().forgotPassword(parsed.data.email);
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch (error) {
    if (error instanceof AuthError) return authErrorResponse(error);
    throw error;
  }
}
