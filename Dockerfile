FROM oven/bun:latest AS build
WORKDIR /app

ARG DATABASE_URL
ARG JWT_SECRET
ARG FINNHUB_API_KEY
ARG ORIGIN

ENV DATABASE_URL=$DATABASE_URL \
    JWT_SECRET=$JWT_SECRET \
    FINNHUB_API_KEY=$FINNHUB_API_KEY \
    ORIGIN=$ORIGIN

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
CMD ["sh", "-c", "bun scripts/drizzle.mjs && bun ./build/index.js"]
