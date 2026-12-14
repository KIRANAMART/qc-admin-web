# syntax=docker/dockerfile:1.7
# Admin web image (KAN-60). Build:
#   DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-admin-web:local .
# The GitHub Packages token (~/.npmrc) is mounted only while `pnpm install` runs, so it
# never ends up in an image layer, the build cache or the repo.

ARG NODE_VERSION=22-alpine

# 1. Dependencies (cached until package.json / pnpm-lock.yaml change)
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml .npmrc ./
# --ignore-scripts: skips husky's "prepare" (no .git in the image) and other install scripts.
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    pnpm install --frozen-lockfile --ignore-scripts

# 2. Production build (Next "standalone" output, see next.config.ts)
FROM node:${NODE_VERSION} AS build
WORKDIR /app
RUN corepack enable
ENV NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=true \
    # Sentry stays off until an org/project and DSN exist (no source map upload, no client SDK).
    NEXT_PUBLIC_SENTRY_DISABLED=true
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# 3. Runtime: only the standalone server, static assets, public files and Node.
#    Runs as the non-root "node" user.
FROM node:${NODE_VERSION} AS run
# KAN-28: the runtime only needs `node`. Remove npm, npx and corepack (unused at runtime; the bundled
# npm carries its own CVEs, e.g. a critical in cross-spawn, which the image scan would flag).
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# Everything environment-specific is set at runtime (docker run -e / Helm values), never baked in:
# AUTH_MODE, APP_ENV, AUTH_SESSION_SECRET, ADMIN_API_URL, FEATURE_R2, MOCK_ADMIN_* (see .env.example).
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1
CMD ["node", "server.js"]
