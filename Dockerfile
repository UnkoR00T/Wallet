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
