# ── 阶段 1: 构建 ─────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app

# alpine 需要 openssl 让 Prisma 检测环境
RUN apk add --no-cache openssl

# 只 copy 依赖清单. .npmrc 有则用 (公司代理), 没有则走官方 registry (ACR 云端 build).
COPY package*.json ./
RUN npm install

# 再 copy 全部源码, 生成 Prisma Client (schema 里 binaryTargets 会下 linux-musl engine) + tsc 编译
COPY . .
RUN npx prisma generate
RUN npm run build

# ── 阶段 2: 运行(更小的镜像) ────────────────
FROM node:20-alpine
WORKDIR /app

# 运行时也要 openssl (Prisma migrate deploy 会用)
RUN apk add --no-cache openssl

# 只把生产依赖 + 构建产物 copy 过来
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=build /app/prisma ./prisma

# 让 node 用户能写 node_modules/@prisma/engines (prisma migrate 时可能要下)
RUN chown -R node:node /app

# 非 root 用户跑 (安全)
USER node

EXPOSE 8080

# 启动前先跑 migration, 再起服务
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
