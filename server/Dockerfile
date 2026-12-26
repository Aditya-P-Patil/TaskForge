# syntax=docker/dockerfile:1


# Stage 1: Base environment

FROM node:24-bookworm-slim AS base

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        openssl \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*


# Stage 2: Build environment

FROM base AS build

RUN npm install --global npm@11.19.0

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        python3 \
        make \
        g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./

COPY prisma.config.ts ./

COPY prisma ./prisma

RUN DATABASE_URL=postgresql://unused:unused@127.0.0.1:5432/unused \
    npm ci --include=dev

COPY tsconfig.json ./

COPY src ./src

RUN DATABASE_URL=postgresql://unused:unused@127.0.0.1:5432/unused \
    npm run build


# Stage 3: Database migration image

FROM build AS migration

USER node

CMD ["npm", "run", "db:deploy"]


# Stage 4: Production dependencies

FROM build AS production-dependencies

RUN npm prune --omit=dev


# Stage 5: Runtime image

FROM base AS runtime

ENV NODE_ENV=production

ENV PORT=5000

COPY --from=production-dependencies /app/node_modules ./node_modules

COPY --from=build /app/package.json ./package.json

COPY --from=build /app/dist ./dist

USER node

EXPOSE 5000

CMD ["node", "dist/server.js"]