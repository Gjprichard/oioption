# syntax=docker/dockerfile:1
# ======================================================================
# Landing Website Frontend Dockerfile
# ======================================================================

# 阶段 1: 构建
FROM node:20-alpine AS builder

WORKDIR /app

# 安装依赖
COPY package*.json ./
RUN npm ci

# 复制源代码
COPY . .

ARG NEXT_PUBLIC_SITE_URL=https://oioption.com
ARG NEXT_PUBLIC_PRIMARY_DOMAIN=oioption.com
ARG NEXT_PUBLIC_BACKUP_DOMAIN=heidegger.it.com
ARG NEXT_PUBLIC_BACKUP_SITE_URL=https://heidegger.it.com
ARG RELEASE_GIT_SHA=unknown
ARG RELEASE_BUILD_DATE=unknown
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_PRIMARY_DOMAIN=$NEXT_PUBLIC_PRIMARY_DOMAIN
ENV NEXT_PUBLIC_BACKUP_DOMAIN=$NEXT_PUBLIC_BACKUP_DOMAIN
ENV NEXT_PUBLIC_BACKUP_SITE_URL=$NEXT_PUBLIC_BACKUP_SITE_URL
ENV APP_RELEASE_GIT_SHA=$RELEASE_GIT_SHA
ENV APP_RELEASE_BUILD_DATE=$RELEASE_BUILD_DATE

# 正式部署将 .env.local 临时挂载给 Next.js，不写入镜像层。
RUN --mount=type=secret,id=landing_frontend_env,target=/app/.env.local,required=false npm run build

# 阶段 2: 运行
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ARG RELEASE_GIT_SHA=unknown
ARG RELEASE_BUILD_DATE=unknown
LABEL org.opencontainers.image.revision=$RELEASE_GIT_SHA
LABEL org.opencontainers.image.created=$RELEASE_BUILD_DATE
LABEL org.opencontainers.image.title="oioption-landing-frontend"
ENV APP_RELEASE_GIT_SHA=$RELEASE_GIT_SHA
ENV APP_RELEASE_BUILD_DATE=$RELEASE_BUILD_DATE

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制构建产物
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
