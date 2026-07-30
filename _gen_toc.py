import re
import html as html_mod

p = '00_learning_map.html'
with open(p, 'r', encoding='utf-8') as f:
    s = f.read()

# 1. 幂等: 删掉之前生成的 (如果有)
s = re.sub(r'<!-- === AUTO-TOC START ===.*?<!-- === AUTO-TOC END === -->\n?', '', s, flags=re.DOTALL)
s = re.sub(r'<!-- === STUDY PLAN START ===.*?<!-- === STUDY PLAN END === -->\n?', '', s, flags=re.DOTALL)
# 移除脚本重跑时可能重复加的 id (清 sec-\d+ 和带字母后缀的 sec-\d+[a-z])
s = re.sub(r'\s+id="sec-\d+[a-z]?"', '', s)

# 2. 给所有 h2/h3 加 id (从 001 开始编号)
count = {'n': 0}
def add_id(m):
    tag, attrs, text = m.group(1), (m.group(2) or ''), m.group(3)
    if 'id=' in attrs:
        return m.group(0)
    count['n'] += 1
    slug = f"sec-{count['n']:03d}"
    return f'<{tag}{attrs} id="{slug}">{text}</{tag}>'

s = re.sub(r'<(h2|h3)([^>]*?)>(.*?)</\1>', add_id, s, flags=re.DOTALL)

# 3. 抽取 TOC (清洗成纯文本 + HTML 转义, 避免破坏 markup)
def clean_text(raw):
    # 先去掉所有 HTML 标签
    txt = re.sub(r'<[^>]+>', '', raw)
    # 归一化空白
    txt = re.sub(r'\s+', ' ', txt).strip()
    # 转义 HTML 特殊字符, 保证嵌入 <li> 时不破坏 markup
    return html_mod.escape(txt, quote=True)

items = []
for m in re.finditer(r'<(h2|h3)([^>]*?)\sid="(sec-\d+[a-z]?)"[^>]*>(.*?)</\1>', s, re.DOTALL):
    lvl, slug, raw = m.group(1), m.group(3), m.group(4)
    text = clean_text(raw)
    if not text:
        continue
    items.append((lvl, slug, text))

# 4. 生成 TOC HTML
toc = ['<!-- === AUTO-TOC START === -->',
       '<nav class="auto-toc" style="background:#fff;border:2px solid #0078d4;padding:20px 26px;border-radius:8px;margin:24px 0;">',
       '<h3 style="margin-top:0;border:none;color:#0078d4;">目录 (自动生成 · 全文导航)</h3>',
       '<div style="columns:2;column-gap:28px;">',
       '<ul style="list-style:none;padding-left:0;margin:0;font-size:.94em;line-height:1.9;">']
for lvl, slug, text in items:
    indent = '' if lvl == 'h2' else '&nbsp;&nbsp;&nbsp;&nbsp;'
    style = 'font-weight:700;color:#005a9e;' if lvl == 'h2' else 'color:#333;'
    toc.append(f'<li style="{style}">{indent}<a href="#{slug}" style="text-decoration:none;color:inherit;">{text}</a></li>')
toc += ['</ul>', '</div>', '</nav>', '<!-- === AUTO-TOC END === -->']
toc_html = '\n'.join(toc)

# 5. 学习计划
plan_html = """<!-- === STUDY PLAN START === -->
<section id="study-plan" style="background:#fff;border:2px solid #107c10;padding:22px 28px;border-radius:8px;margin:24px 0;box-shadow:0 3px 12px rgba(16,124,16,.1);">
<h2 style="background:#107c10;color:#fff;padding:10px 18px;border-radius:4px;margin:-22px -28px 20px;">完整学习计划 · 从 0 到能上线</h2>

<div style="background:#f5f0fa;border-left:6px solid #5c2d91;padding:14px 18px;margin-bottom:20px;border-radius:0 4px 4px 0;">
<strong>目标</strong>: 掌握完整交付一个 Todo App 的能力 - 从写代码到上线云端, 涉及前端 / 后端 / 数据库 / 容器 / Kubernetes / CI/CD / 监控.
</div>

<h3>Week 1 · 打通全栈本地环境</h3>
<table style="width:100%;border-collapse:collapse;margin:12px 0;">
<tr style="background:#f6f8fa;"><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">天</th><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">目标</th><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">产出</th></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 1</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">环境自检 + 本地跑通 Todo App (postgres + node + react)</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 2</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">读 server.ts 和 App.tsx 的注释; 用 F12 Network 观察请求</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 3</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">加一个 "分类标签" 字段: schema → migrate → server.ts → App.tsx 全套改</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 4</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">前端加 tag 筛选栏 (顺手做完)</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 5</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">git init + 提交项目到 GitHub</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 6</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">熟悉 20 个 Linux 常用命令</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 7</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">Docker 基础概念 + 常用命令</td><td style="border:1px solid #e1e4e8;padding:8px 12px;color:#107c10;font-weight:600;">✅ 已完成 · Week 1 收官! 🎉</td></tr>
</table>

<h3>Week 2 · Kubernetes 基础 (本地 minikube)</h3>
<table style="width:100%;border-collapse:collapse;margin:12px 0;">
<tr style="background:#f6f8fa;"><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">天</th><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">目标</th></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 8</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">装 minikube, 跑一个 nginx pod, 理解 pod / service / deployment</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 9-10</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">Todo 镜像本地构建, kubectl apply 部署到 minikube</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 11</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">加 Ingress, 让浏览器不用端口转发直接访问</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 12</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">加探针 + 资源限制, 试着杀 pod 看会不会自愈</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 13-14</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">HPA 自动扩缩 + NetworkPolicy 隔离 + 用 kubectl 排查问题</td></tr>
</table>

<h3>Week 3 · 上 Azure AKS · 云上跑</h3>
<table style="width:100%;border-collapse:collapse;margin:12px 0;">
<tr style="background:#f6f8fa;"><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">天</th><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">目标</th></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 15</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">建 AKS 集群 + ACR (镜像仓库)</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 16</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">用 az acr build 云端构建镜像 (绕开公司 npm 代理坑)</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 17</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">YAML 里镜像地址改成 ACR 的, kubectl apply 部署</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 18</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">配 Ingress + 域名 + Let's Encrypt HTTPS</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 19</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">改后端连 Azure Database for PostgreSQL (托管 DB)</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 20-21</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">配 Azure Monitor 看指标 + Application Insights 看请求追踪</td></tr>
</table>

<h3>Week 4 · CI/CD + 运维</h3>
<table style="width:100%;border-collapse:collapse;margin:12px 0;">
<tr style="background:#f6f8fa;"><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">天</th><th style="border:1px solid #e1e4e8;padding:8px 12px;text-align:left;">目标</th></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 22-23</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">GitHub Actions: push main 自动构建 + 部署到 AKS</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 24-25</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">加压测 (k6 / hey), 观察 HPA 扩容</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 26</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">模拟故障: 杀数据库看应用怎么反应</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 27</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">改进: 加缓存 (Redis) + 加异步任务 (Service Bus)</td></tr>
<tr><td style="border:1px solid #e1e4e8;padding:8px 12px;">Day 28</td><td style="border:1px solid #e1e4e8;padding:8px 12px;">写完整复盘: 学到什么 + 踩过哪些坑 + 下一步</td></tr>
</table>

<div style="background:#fff8c5;border:1px solid #d4a017;padding:14px 18px;margin:16px 0;border-radius:6px;">
<strong>提示</strong>: 不用死板按天走. 顺就跳跳看, 卡就多花一天. 目标是<strong>每一步跑通 + 能讲清原理</strong>, 不是赶进度.
</div>

<div style="background:#eaf5ff;border-left:6px solid #0078d4;padding:14px 18px;margin:16px 0;border-radius:0 4px 4px 0;">
<strong>4 周后你会具备的能力</strong>:
<ul style="margin:8px 0 0 20px;padding:0;">
<li>本地开发 3 个进程的全栈应用</li>
<li>用 Docker 打包应用</li>
<li>在 Kubernetes 上部署 + 排查问题</li>
<li>写 K8s YAML (Deployment / Service / Ingress / HPA / NetworkPolicy)</li>
<li>用 Azure AKS + ACR + Application Insights</li>
<li>写 CI/CD 自动化流水线</li>
<li>做压测 + 观察指标 + 排查故障</li>
</ul>
</div>

</section>
<!-- === STUDY PLAN END === -->
"""

# 6. 在 </header> 后面插入 学习计划 + 目录
s = s.replace('</header>\n', '</header>\n\n' + plan_html + '\n' + toc_html + '\n', 1)

with open(p, 'w', encoding='utf-8') as f:
    f.write(s)

print(f'完成. 为 {len(items)} 个标题生成锚点; 插入学习计划 + 目录')
