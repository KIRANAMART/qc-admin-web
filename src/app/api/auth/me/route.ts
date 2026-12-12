import { getCurrentUser } from '@/lib/auth/session';
import { NextResponse } from 'next/server';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ message: 'Unauthenticated' }, { status: 401 });
  }
  return NextResponse.json({ user }, { headers: { 'Cache-Control': 'no-store' } });
}
