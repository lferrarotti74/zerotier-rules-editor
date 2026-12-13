# Stage 1: build the frontend
FROM node:24-alpine3.24 AS frontend-builder
ARG CACHEBUST=1
WORKDIR /app/frontend
# Pick up Alpine and npm security fixes
RUN apk upgrade --no-cache && npm install -g npm@latest
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: runtime
FROM node:24-alpine3.24
ARG CACHEBUST=1
WORKDIR /app
RUN apk upgrade --no-cache && npm install -g npm@latest
COPY backend/package.json backend/package-lock.json ./
# npm is only needed to install: removing it drops its vulnerabilities from the image
RUN npm ci --omit=dev && npm uninstall -g npm
COPY backend/server.js backend/rule-compiler.js ./
COPY --from=frontend-builder /app/frontend/dist ./public
COPY LICENSE THIRD_PARTY_NOTICES.md ./
COPY licenses/ ./licenses/

ENV NODE_ENV=production PORT=5000
EXPOSE 5000
USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider "http://localhost:${PORT}/health" || exit 1

CMD ["node", "server.js"]
