import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

// Define the base Next.js configuration
const baseConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.slingacademy.com',
        port: ''
      }
    ]
  },
  transpilePackages: ['geist'],
  // Our own CLAUDE.md is written in KAN-23; don't let Next generate AGENTS.md
  agentRules: false,
  // forbidden() + forbidden.tsx give a real HTTP 403 for pages a role may not open (KAN-57)
  experimental: {
    authInterrupts: true,
    // A product photo is up to 10 MB (KAN-375); proxy.ts cuts larger bodies off, and form data adds a little.
    proxyClientMaxBodySize: '11mb'
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  }
};

let configWithPlugins = baseConfig;

// Conditionally enable Sentry configuration
if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    org: process.env.NEXT_PUBLIC_SENTRY_ORG,
    project: process.env.NEXT_PUBLIC_SENTRY_PROJECT,
    // Only print logs for uploading source maps in CI
    silent: !process.env.CI,

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
    tunnelRoute: '/monitoring',

    // Disable Sentry telemetry
    telemetry: false,

    // Annotate React components for readable breadcrumbs and replays (webpack and Turbopack)
    reactComponentAnnotation: {
      enabled: true
    },

    // Strip Sentry SDK debug logging from the bundle
    bundleSizeOptimizations: {
      excludeDebugStatements: true
    },

    // Disable source map upload when org/project are not configured
    sourcemaps: {
      disable: !process.env.NEXT_PUBLIC_SENTRY_ORG || !process.env.NEXT_PUBLIC_SENTRY_PROJECT
    }
  });
}

const nextConfig = configWithPlugins;
export default nextConfig;
