FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy source
COPY . .

# Production: system-frontend is served at /app/ by nginx
# basePath makes Next.js handle all routes under /app/*
ARG NEXT_PUBLIC_BASE_PATH=/app
ARG NEXT_PUBLIC_API_BASE=/app/api
ARG NEXT_PUBLIC_LANDING_API_URL=/api/v1
ARG NEXT_PUBLIC_LANDING_URL=https://oioption.com
ARG NEXT_PUBLIC_PRIMARY_DOMAIN=oioption.com
ARG NEXT_PUBLIC_BACKUP_DOMAIN=heidegger.it.com
ARG SYSTEM_BACKEND_URL=http://system-backend:8001
ARG TRADING_ENGINE_URL=http://api-gateway:8002
ARG LANDING_BACKEND_URL=http://landing-backend:8000
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown
ARG RELEASE_GIT_SHA=$VCS_REF
ARG RELEASE_BUILD_DATE=$BUILD_DATE
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH
ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE
ENV NEXT_PUBLIC_LANDING_API_URL=$NEXT_PUBLIC_LANDING_API_URL
ENV NEXT_PUBLIC_LANDING_URL=$NEXT_PUBLIC_LANDING_URL
ENV NEXT_PUBLIC_PRIMARY_DOMAIN=$NEXT_PUBLIC_PRIMARY_DOMAIN
ENV NEXT_PUBLIC_BACKUP_DOMAIN=$NEXT_PUBLIC_BACKUP_DOMAIN
ENV SYSTEM_BACKEND_URL=$SYSTEM_BACKEND_URL
ENV TRADING_ENGINE_URL=$TRADING_ENGINE_URL
ENV LANDING_BACKEND_URL=$LANDING_BACKEND_URL
ENV APP_RELEASE_GIT_SHA=$RELEASE_GIT_SHA
ENV APP_RELEASE_BUILD_DATE=$RELEASE_BUILD_DATE

# Build
RUN npm run build

# Production image
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Keep the standalone runtime aligned with the build-time public config.
# Next standalone still reads the serialized runtime config when matching
# basePath routes such as /app/dashboard behind nginx.
ARG NEXT_PUBLIC_BASE_PATH=/app
ARG NEXT_PUBLIC_API_BASE=/app/api
ARG NEXT_PUBLIC_LANDING_API_URL=/api/v1
ARG NEXT_PUBLIC_LANDING_URL=https://oioption.com
ARG NEXT_PUBLIC_PRIMARY_DOMAIN=oioption.com
ARG NEXT_PUBLIC_BACKUP_DOMAIN=heidegger.it.com
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown
ARG RELEASE_GIT_SHA=$VCS_REF
ARG RELEASE_BUILD_DATE=$BUILD_DATE
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH
ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE
ENV NEXT_PUBLIC_LANDING_API_URL=$NEXT_PUBLIC_LANDING_API_URL
ENV NEXT_PUBLIC_LANDING_URL=$NEXT_PUBLIC_LANDING_URL
ENV NEXT_PUBLIC_PRIMARY_DOMAIN=$NEXT_PUBLIC_PRIMARY_DOMAIN
ENV NEXT_PUBLIC_BACKUP_DOMAIN=$NEXT_PUBLIC_BACKUP_DOMAIN
LABEL org.opencontainers.image.revision=$RELEASE_GIT_SHA
LABEL org.opencontainers.image.created=$RELEASE_BUILD_DATE
LABEL org.opencontainers.image.title="oioption-system-frontend"
ENV APP_RELEASE_GIT_SHA=$RELEASE_GIT_SHA
ENV APP_RELEASE_BUILD_DATE=$RELEASE_BUILD_DATE

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

USER nextjs

EXPOSE 3001

ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
