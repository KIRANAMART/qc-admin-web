import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import ThemeProvider from '@/components/themes/theme-provider';
import { tokens } from '@kiranamart/tokens';
import type { Metadata, Viewport } from 'next';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
// Fonts named in @kiranamart/tokens (Plus Jakarta Sans + Noto Sans Devanagari for Hindi).
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/noto-sans-devanagari';
import '../styles/globals.css';

// Browser bar colour follows the token background of each mode.
const META_THEME_COLORS = {
  light: tokens.colors.light.background,
  dark: tokens.colors.dark.background
};

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_APP_URL
    ? { metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL) }
    : {}),
  title: {
    default: 'KiranaMart Admin',
    template: '%s | KiranaMart Admin'
  },
  description: 'Admin portal for KiranaMart staff: catalogue, stores, orders, payments and users.',
  openGraph: {
    title: 'KiranaMart Admin',
    description:
      'Admin portal for KiranaMart staff: catalogue, stores, orders, payments and users.',
    siteName: 'KiranaMart Admin',
    type: 'website',
    images: [
      {
        url: '/shadcn-dashboard.png',
        width: 3200,
        height: 1600,
        alt: 'Shadcn Dashboard overview page'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KiranaMart Admin',
    description:
      'Admin portal for KiranaMart staff: catalogue, stores, orders, payments and users.',
    images: ['/shadcn-dashboard.png']
  }
};

export const viewport: Viewport = {
  themeColor: META_THEME_COLORS.light
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en' suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                // Set meta theme color
                if (localStorage.theme === 'dark' || ((!('theme' in localStorage) || localStorage.theme === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `
          }}
        />
      </head>
      <body className='bg-background overflow-x-hidden overscroll-none font-sans antialiased'>
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <NuqsAdapter>
          <ThemeProvider
            attribute='class'
            defaultTheme='system'
            enableSystem
            disableTransitionOnChange
            enableColorScheme
          >
            <Providers>
              <Toaster />
              {children}
            </Providers>
          </ThemeProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}
