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
CMD ["sh", "-c", "bun scripts/migrate.mjs && bun ./build/index.js"]
