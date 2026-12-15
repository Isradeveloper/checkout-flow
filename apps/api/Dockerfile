# syntax=docker/dockerfile:1

FROM node:26-alpine AS base
RUN apk add --no-cache openssl libc6-compat
RUN npm install -g pnpm@12.29.0
WORKDIR /repo

# ── deps ────────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY packages/catalog/package.json packages/catalog/package.json
COPY packages/validation/package.json packages/validation/package.json
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ── build ───────────────────────────────────────────────────────────────
FROM deps AS build
COPY apps/api apps/api
COPY packages packages
RUN pnpm --filter api exec prisma generate --schema prisma/schema.prisma
RUN pnpm --filter api build

# ── runtime ─────────────────────────────────────────────────────────────
FROM deps AS runtime
WORKDIR /repo
ENV NODE_ENV=production

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY packages/catalog/package.json packages/catalog/package.json
COPY packages/validation/package.json packages/validation/package.json
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --prod --filter api... \
    && pnpm --filter api add tsx --save-dev --ignore-scripts=false 2>/dev/null || true
RUN npm install -g tsx@4.23.15

COPY --from=build /repo/apps/api/dist apps/api/dist
COPY --from=build /repo/apps/api/src/generated apps/api/src/generated
COPY --from=build /repo/apps/api/prisma apps/api/prisma
COPY --from=build /repo/apps/api/prisma7.config.ts apps/api/prisma7.config.ts
COPY --from=build /repo/packages packages

EXPOSE 3000
WORKDIR /repo/apps/api
CMD ["node", "--import", "tsx", "dist/main.js"]
