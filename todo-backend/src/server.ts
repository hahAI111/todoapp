// ═══════════════════════════════════════════════════════════════
// server.ts · 后端主程序
// ---------------------------------------------------------------
// 这个文件启动一个 HTTP 服务, 监听 8080 端口,
// 提供 /api/todos 系列接口 + /healthz /readyz 健康检查.
// 数据库用 Prisma 操作 PostgreSQL.
//
// Day 20-21: 集成 Application Insights, 自动追踪每个请求 + Prisma SQL
// ═══════════════════════════════════════════════════════════════

// ── Application Insights (必须在其他 import 之前初始化, 才能自动 instrument!) ──
// 只要设置 APPLICATIONINSIGHTS_CONNECTION_STRING 环境变量, SDK 自动上报:
//   - HTTP 请求 (每个 /api/todos 请求)
//   - HTTP 依赖 (调用外部 API)
//   - 数据库调用 (Prisma → postgres)
//   - 异常
//   - 自定义指标
if (process.env.APPLICATIONINSIGHTS_CONNECTION_STRING) {
  const appInsights = require('applicationinsights');
  appInsights
    .setup(process.env.APPLICATIONINSIGHTS_CONNECTION_STRING)
    .setAutoCollectRequests(true)
    .setAutoCollectPerformance(true, true)
    .setAutoCollectExceptions(true)
    .setAutoCollectDependencies(true)     // 关键: 自动追踪 Prisma → postgres
    .setAutoCollectConsole(true, true)    // console.log 也上报
    .setSendLiveMetrics(true)
    .start();
  console.log('Application Insights started');
}

// ── 依赖导入 ──────────────────────────────────────────────────
import express, { Request, Response, NextFunction } from 'express';
// express: 最流行的 Node HTTP 框架, 帮你解析路由、请求体、响应

import cors from 'cors';
// cors: 允许浏览器跨域调用本 API
// (前端 5173 端口, 后端 8080 端口, 严格意义算不同源, 要开 CORS)

import { PrismaClient } from '@prisma/client';
// PrismaClient: 由 prisma generate 自动生成的类, 用它做数据库操作
// (对应 prisma/schema.prisma 里定义的表)

// ── 初始化 ────────────────────────────────────────────────────
const app = express();                                    // 创建一个 express 应用
const prisma = new PrismaClient();                        // 连数据库 (从 DATABASE_URL 环境变量拿地址)
const PORT = Number(process.env.PORT || 8080);            // 端口, 默认 8080

// ── 中间件 (每个请求都先过这里) ──────────────────────────────
app.use(cors());                                          // 允许所有源跨域 (学习用简单粗暴)
app.use(express.json({ limit: '10kb' }));                 // 把请求体的 JSON 解析成 req.body 对象

// 简单请求日志: 每来一个请求打印一行
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(JSON.stringify({
    ts: new Date().toISOString(),                         // 时间戳
    method: req.method,                                   // GET / POST / ...
    path: req.path                                        // 请求路径
  }));
  next();                                                 // 调 next() 让请求继续往下走
});

// ── 健康检查端点 ──────────────────────────────────────────────
// livenessProbe 用: 只测进程活着, 不查依赖
app.get('/healthz', (_req, res) => res.send('ok'));

// readinessProbe 用: 查依赖 (数据库), 数据库挂了就返 503
app.get('/readyz', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;                     // 跑一个最简 SQL 测试连接
    res.send('ok');
  } catch {
    res.status(503).send('db down');
  }
});

// ── 业务 API: 列所有 todo ─────────────────────────────────────
// GET /api/todos  →  返回所有 todo (按创建时间倒序)
app.get('/api/todos', async (_req, res) => {
  const todos = await prisma.todo.findMany({
    orderBy: { createdAt: 'desc' }                        // 最新的在最上面
  });
  res.json(todos);                                        // 转成 JSON 返回给前端
});

// ── 业务 API: 新建 todo ───────────────────────────────────────
// POST /api/todos  Body: { title: "买菜", tag?: "生活" }
app.post('/api/todos', async (req, res) => {
  const { title, tag } = req.body as { title?: string; tag?: string };

  // 参数校验: title 必须存在, 是字符串, 长度不超过 200
  if (!title || typeof title !== 'string' || title.length > 200) {
    return res.status(400).json({ error: 'title must be 1-200 chars' });
  }
  // tag 是可选的; 如果给了, 必须是字符串且 <= 50 字符
  if (tag !== undefined && (typeof tag !== 'string' || tag.length > 50)) {
    return res.status(400).json({ error: 'tag must be a string <= 50 chars' });
  }

  const todo = await prisma.todo.create({
    data: {
      title: title.trim(),
      done: false,
      ...(tag ? { tag: tag.trim() } : {})   // 有 tag 才写入, 没有就用数据库默认 (null)
    }
  });
  res.status(201).json(todo);                             // 201 = Created
});

// ── 业务 API: 更新 todo (勾选 / 改标题 / 改标签) ─────────────
// PATCH /api/todos/:id  Body: { done?: bool, title?: string, tag?: string | null }
app.patch('/api/todos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'bad id' });

  const { done, title, tag } = req.body as {
    done?: boolean;
    title?: string;
    tag?: string | null;
  };

  try {
    const todo = await prisma.todo.update({
      where: { id },
      data: {
        // 只更新传进来的字段, 没传的保持不变
        ...(typeof done === 'boolean' ? { done } : {}),
        ...(typeof title === 'string' && title.length <= 200 ? { title } : {}),
        // tag 特殊: 传 null = 清除标签; 传字符串 = 改标签; 不传 = 保持不变
        ...(tag === null ? { tag: null } : {}),
        ...(typeof tag === 'string' && tag.length <= 50 ? { tag: tag.trim() } : {})
      }
    });
    res.json(todo);
  } catch {
    // Prisma 找不到 id 会抛错, 转成 404 返回
    res.status(404).json({ error: 'not found' });
  }
});

// ── 业务 API: 删除 todo ──────────────────────────────────────
// DELETE /api/todos/:id
app.delete('/api/todos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'bad id' });
  try {
    await prisma.todo.delete({ where: { id } });
    res.status(204).send();                               // 204 = No Content, 无 body
  } catch {
    res.status(404).json({ error: 'not found' });
  }
});

// ── 错误兜底 ─────────────────────────────────────────────────
// 上面任何路由抛了错都会到这里, 保底返 500
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'internal error' });
});

// ── 启动 HTTP 服务 ───────────────────────────────────────────
const server = app.listen(PORT, () => {
  console.log(`API listening on :${PORT}`);
});

// ── 优雅退出 (给 K8s 滚动更新用的) ─────────────────────────
// 收到 SIGTERM 信号 (K8s 停 Pod 时发这个), 别硬关, 先处理完手上的请求
let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;                               // 防止重复触发
  shuttingDown = true;
  console.log(`${signal} received, shutting down...`);

  server.close(async () => {                              // 停止接新连接, 等已有的处理完
    await prisma.$disconnect();                           // 断开数据库连接池
    process.exit(0);
  });

  // 兜底: 15 秒后强退, 防止卡住不结束
  setTimeout(() => process.exit(1), 15000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));         // K8s 停 Pod 发的
process.on('SIGINT',  () => shutdown('SIGINT'));          // Ctrl+C 发的
