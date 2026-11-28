# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
WORKDIR /app

FROM base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci --include=dev

FROM dependencies AS build
COPY . .
RUN node ace.js build

FROM base AS production
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3333
COPY --from=build /app/build ./
RUN npm ci --omit=dev && npm cache clean --force \
    && mkdir -p storage/avatars storage/course-covers storage/lesson-images
EXPOSE 3333
CMD ["node", "bin/server.js"]
