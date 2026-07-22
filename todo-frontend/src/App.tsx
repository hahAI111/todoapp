// ═══════════════════════════════════════════════════════════════
// App.tsx · Todo 主页面组件
// ---------------------------------------------------------------
// 这里是前端的核心. 用 React 写 Todo 界面, 用 axios 调后端 API.
// 数据流:
//   页面加载 → useEffect 触发 → axios.get('/api/todos') → setTodos → 渲染
//   用户点添加 → axios.post → 后端返回新 todo → setTodos → 重新渲染
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || '';

// ── 分类标签的固定列表 ───────────────────────────────────────
// 数据是常量, 不需要 useState (它不会变)
const TAGS = ['学习', '工作', '健康', '生活'] as const;
type Tag = typeof TAGS[number];   // TS 技巧: 类型自动推出 '学习' | '工作' | '健康' | '生活'

// ── Todo 的类型 ──────────────────────────────────────────────
interface Todo {
  id: number;
  title: string;
  done: boolean;
  createdAt: string;
  tag: Tag | null;    // ← 新增字段, 可以是 4 个标签之一或 null (没标签)
}

export default function App() {
  // ── 组件状态 ──────────────────────────────────────────────
  const [todos, setTodos]   = useState<Todo[]>([]);
  const [input, setInput]   = useState('');
  const [selectedTag, setSelectedTag] = useState<Tag>('学习');   // ← 新增: 添加时默认选"学习"
  const [filterTag, setFilterTag] = useState<Tag | '全部'>('全部'); // ← 新增: 筛选器状态
  const [loading, setLoading] = useState(true);
  const [err, setErr]       = useState('');

  // ── 从后端拉数据 ──────────────────────────────────────────
  const load = async () => {
    try {
      setErr('');
      const r = await axios.get<Todo[]>(`${API}/api/todos`);
      setTodos(r.data);
    } catch (e) {
      setErr('加载失败: ' + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ── 添加一条 todo (带 tag) ────────────────────────────────
  const add = async () => {
    const title = input.trim();
    if (!title) return;
    try {
      setErr('');
      const r = await axios.post<Todo>(`${API}/api/todos`, {
        title,
        tag: selectedTag,          // ← 新增: 发送选中的 tag
      });
      setTodos([r.data, ...todos]);
      setInput('');
    } catch (e) {
      setErr('新增失败: ' + (e as Error).message);
    }
  };

  const toggle = async (t: Todo) => {
    try {
      const r = await axios.patch<Todo>(`${API}/api/todos/${t.id}`, {
        done: !t.done
      });
      setTodos(todos.map(x => (x.id === t.id ? r.data : x)));
    } catch (e) {
      setErr('更新失败: ' + (e as Error).message);
    }
  };

  const del = async (id: number) => {
    try {
      await axios.delete(`${API}/api/todos/${id}`);
      setTodos(todos.filter(t => t.id !== id));
    } catch (e) {
      setErr('删除失败: ' + (e as Error).message);
    }
  };

  // ── 筛选后的 todo 列表 ────────────────────────────────────
  // 每次渲染时计算, 依赖 filterTag 和 todos
  const visibleTodos = filterTag === '全部'
    ? todos
    : todos.filter(t => t.tag === filterTag);

  return (
    <main>
      <h1>📝 Todo</h1>

      {err && <div className="err">{err}</div>}

      {/* ── 添加区: 输入 + 选分类 + 添加按钮 ─────────────── */}
      <div className="new">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && add()}
          placeholder="今天要做什么?"
          maxLength={200}
        />
        <select
          value={selectedTag}
          onChange={e => setSelectedTag(e.target.value as Tag)}
        >
          {TAGS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button onClick={add} disabled={!input.trim()}>
          添加
        </button>
      </div>

      {/* ── 筛选栏 ────────────────────────────────────────── */}
      <div className="filter">
        <span>筛选: </span>
        <button
          className={filterTag === '全部' ? 'active' : ''}
          onClick={() => setFilterTag('全部')}
        >
          全部 ({todos.length})
        </button>
        {TAGS.map(t => {
          const count = todos.filter(x => x.tag === t).length;
          return (
            <button
              key={t}
              className={filterTag === t ? 'active' : ''}
              onClick={() => setFilterTag(t)}
            >
              {t} ({count})
            </button>
          );
        })}
      </div>

      {/* ── 列表 ──────────────────────────────────────────── */}
      {loading ? (
        <div className="loading">加载中...</div>
      ) : visibleTodos.length === 0 ? (
        <div className="empty">
          {filterTag === '全部' ? '还没有待办, 加一个吧 ✨' : `没有 "${filterTag}" 分类的待办`}
        </div>
      ) : (
        <ul>
          {visibleTodos.map(t => (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => toggle(t)}
              />
              <span className="title">{t.title}</span>
              {/* 有 tag 就显示彩色小徽章 */}
              {t.tag && <span className={`tag tag-${t.tag}`}>{t.tag}</span>}
              <button className="del" onClick={() => del(t.id)}>
                删除
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
