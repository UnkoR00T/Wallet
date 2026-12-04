FROM node:24-slim AS build
RUN npm install -g bun
WORKDIR /app

# Dummy build-time values so SvelteKit env validation passes during build;
# override with real runtime env vars in Dokploy's Environment tab.
ENV DATABASE_URL=local.db \
    JWT_SECRET=build-placeholder-secret-min-16-chars \
    FINNHUB_API_KEY=build-placeholder-key \
    ORIGIN=https://xtb.rraix.com

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/scripts ./scripts
EXPOSE 3000
CMD ["sh", "-c", "node scripts/migrate.mjs && node build"]
