// ═══════════════════════════════════════════════════════════════
// main.tsx · React 入口
// ---------------------------------------------------------------
// index.html 里有 <div id="root"></div>,
// 这个文件把整个 React 应用 (<App/>) 挂到那个 div 上.
//
// index.html → <script src="/src/main.tsx"> → 执行到这里
// ═══════════════════════════════════════════════════════════════

import { StrictMode } from 'react';
// StrictMode: 开发模式下的严格检查, 会双重触发 useEffect 帮你发现 bug

import { createRoot } from 'react-dom/client';
// createRoot: React 18 的新 API, 把组件挂到 DOM 上

import App from './App';           // 主组件
import './index.css';               // 全局样式 (import 就会生效)

// 找到 index.html 里的 #root, 把 App 挂上去
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
