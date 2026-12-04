FROM oven/bun:latest AS build
WORKDIR /app

ENV DATABASE_URL=local.db \
    JWT_SECRET=build-placeholder-secret-min-16-chars \
    FINNHUB_API_KEY=build-placeholder-key \
    ORIGIN=https://xtb.rraix.com

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run --bun build

FROM oven/bun:latest
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/scripts ./scripts
EXPOSE 3001
CMD ["sh", "-c", "bun scripts/migrate.mjs && bun run ./build"]
