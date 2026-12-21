import Link from 'next/link';

export function BackToSignIn() {
  return (
    <p className='text-center text-sm'>
      <Link href='/login' className='text-primary font-medium underline-offset-4 hover:underline'>
        Back to sign in
      </Link>
    </p>
  );
}
