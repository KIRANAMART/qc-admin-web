import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { enabledReleases } from '@/config/features';
import { buildNav } from '@/lib/rbac/access';

export const metadata: Metadata = {
  title: 'KiranaMart Admin',
  description: 'KiranaMart admin portal',
  robots: {
    index: false,
    follow: false
  }
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // The proxy only checks that a session cookie exists; here the token itself is verified.
  // An invalid token goes through the refresh route, which rotates it or clears the
  // cookies and ends at /login (so /login never bounces back here with a bad cookie).
  const user = await getCurrentUser();
  if (!user) redirect('/api/auth/refresh?next=/dashboard/overview');

  // Built on the server from the module registry: links the user may not open are never sent.
  const navGroups = buildNav(user.permissions, enabledReleases());

  // Persisting the sidebar state in the cookie.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';
  return (
    <KBar navGroups={navGroups}>
      {/* Fixed-height shell: the sidebar sits on the --sidebar canvas and the page is an
          inset panel with a single scroller, so nothing needs calc(100vh - header) maths.
          The 2.375rem icon rail leaves 12px either side of the 32px icons. */}
      <SidebarProvider
        defaultOpen={defaultOpen}
        className='h-dvh'
        style={{ '--sidebar-width-icon': '2.375rem' } as CSSProperties}
      >
        <a
          href='#main-content'
          className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
        >
          Skip to content
        </a>
        <AppSidebar navGroups={navGroups} />
        <SidebarInset
          id='main-content'
          tabIndex={-1}
          // Collapsed, the icon rail box is 2px wider than its spacer: a 2px margin (not the
          // default 8px) leaves the same 8px gap on both sides of the rail
          className='md:ring-foreground/10 min-h-0 min-w-0 overflow-hidden outline-none md:ring-1 md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-0.5'
        >
          <Header />
          <InfobarProvider defaultOpen={false} className='min-h-0'>
            <div
              data-slot='page-scroller'
              className='flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto'
            >
              {children}
            </div>
            <InfoSidebar side='right' />
          </InfobarProvider>
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}
