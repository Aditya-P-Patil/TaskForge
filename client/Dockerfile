# syntax=docker/dockerfile:1

# --------------------------------------------------
# Stage 1: Build frontend
# --------------------------------------------------

FROM node:24-bookworm-slim AS build

WORKDIR /app

RUN npm install --global npm@11.19.0

COPY package.json package-lock.json ./

RUN npm ci --include=dev

COPY . .

ARG VITE_API_URL=/api

RUN VITE_API_URL="$VITE_API_URL" npm run build


# --------------------------------------------------
# Stage 2: Production runtime
# --------------------------------------------------

FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080