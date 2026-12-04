FROM node:24-slim AS build
RUN npm install -g bun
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
