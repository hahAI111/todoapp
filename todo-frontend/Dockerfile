# ── 阶段 1: 构建 ─────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app

# 构建时的环境变量 (决定前端连哪个 API)
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL

COPY package*.json .npmrc ./
# 首次跑无 lock 文件, 用 npm install; 有 lock 后可以换回 npm ci
RUN npm install

COPY . .
RUN npm run build

# ── 阶段 2: 运行 (nginx 静态服务) ────────────
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# 默认 nginx 的 CMD 就是 nginx -g 'daemon off;'
