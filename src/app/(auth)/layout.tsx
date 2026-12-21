import type { Metadata } from 'next';

// Public sign-in pages (IAM-W1): never indexed, one card on a brand panel.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className='bg-muted grid min-h-dvh lg:grid-cols-2'>
      <aside className='bg-primary text-primary-foreground hidden flex-col justify-between p-10 lg:flex'>
        <p className='text-lg font-semibold'>KiranaMart Admin</p>
        <p className='max-w-sm text-2xl font-semibold'>
          Run stores, orders and deliveries across every city from one place.
        </p>
        <p className='text-sm'>For KiranaMart staff only. Access is logged.</p>
      </aside>
      <main className='flex flex-col items-center justify-center gap-6 p-4 sm:p-8'>
        <p className='text-lg font-semibold lg:hidden'>KiranaMart Admin</p>
        <div className='bg-card text-card-foreground w-full max-w-md rounded-xl border p-6 shadow-sm sm:p-8'>
          {children}
        </div>
        <p className='text-muted-foreground text-center text-xs lg:hidden'>
          For KiranaMart staff only. Access is logged.
        </p>
      </main>
    </div>
  );
}
