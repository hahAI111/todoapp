// ═══════════════════════════════════════════════════════════════
// vite.config.ts · 前端开发服务器 (Vite) 配置
// ---------------------------------------------------------------
// Vite 是干嘛的:
//   1. dev server: 你写 TSX, 它编译成浏览器能懂的 JS, 边写边看
//   2. build: 打包成生产用的静态文件 (放 dist/)
//   3. HMR: 改代码不用刷新页面, 组件热更新
//
// 这个文件只有一件核心的事: 配 /api 代理, 让前端能调后端
// ═══════════════════════════════════════════════════════════════

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';        // 让 Vite 认识 React 的 TSX

export default defineConfig({
  plugins: [react()],                             // 装 React 插件

  server: {
    port: 5173,                                   // dev server 监听端口

    // ── 关键配置: /api 代理 ────────────────────────────────
    // 浏览器发的请求原本是 http://localhost:5173/api/todos
    // Vite 看到 /api 开头, 帮你转到 http://localhost:8080/api/todos
    // 这样前端和后端"看起来同源", 避开 CORS 问题
    proxy: {
      '/api': 'http://localhost:8080'
    }
  }
});
