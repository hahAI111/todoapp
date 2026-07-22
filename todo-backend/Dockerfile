# ── 阶段 1: 构建 ─────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app

# 先只 copy 依赖清单 + npm 配置(走公司代理), 利用 Docker 层缓存
COPY package*.json .npmrc ./
# 首次跑无 lock 文件, 用 npm install; 有 lock 后可以换回 npm ci 更快
RUN npm install

# 再 copy 全部源码, 生成 Prisma Client + tsc 编译
COPY . .
RUN npx prisma generate
RUN npm run build

# ── 阶段 2: 运行(更小的镜像) ────────────────
FROM node:20-alpine
WORKDIR /app

# 只把生产依赖 + 构建产物 copy 过来
COPY package*.json .npmrc ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=build /app/prisma ./prisma

# 非 root 用户跑
USER node

EXPOSE 8080

# 启动前先跑 migration, 再起服务
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
