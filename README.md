# Todo App · Fullstack + AKS Learning Project

一个用来把 **前端 / 后端 / 容器 / K8s / CI/CD / 监控** 全流程跑一遍的学习项目。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React + Vite + TypeScript + Nginx |
| 后端 | Node.js + Express + Prisma |
| 数据库 | PostgreSQL 16 |
| 容器 | Docker + docker-compose |
| 编排 | Azure Kubernetes Service (AKS) |
| 镜像仓库 | Azure Container Registry (ACR) |
| CI/CD | GitHub Actions |
| Ingress | NGINX Ingress Controller |

## 快速开始 (本地跑)

```bash
# 1. 装好 Docker Desktop
# 2. 在项目根目录:
docker compose up --build

# 3. 打开:
#    前端: http://localhost:5173
#    后端: http://localhost:8080/api/todos
#    健康检查: http://localhost:8080/healthz
```

第一次启动约 3-5 分钟(拉镜像 + 装依赖 + 构建)。之后启停很快。

## 目录结构

```
fullstack-lab/
├── docker-compose.yml       ← 一键跑本地全套
├── README.md
├── .gitignore
├── .github/workflows/
│   └── deploy.yml           ← GitHub Actions CI/CD
├── todo-backend/            ← Node + Express + Prisma
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/server.ts
│   └── prisma/schema.prisma
├── todo-frontend/           ← React + Vite + TS
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       └── App.tsx
└── k8s/                     ← 9 个 YAML, 一键部署 AKS
    ├── 01-namespace.yaml
    ├── 02-configmap.yaml
    ├── 03-secret.yaml
    ├── 04-postgres.yaml
    ├── 05-backend-deployment.yaml
    ├── 06-frontend-deployment.yaml
    ├── 07-ingress.yaml
    ├── 08-hpa.yaml
    └── 09-networkpolicy.yaml
```

## 本地开发 (不走 docker)

### 后端
```bash
cd todo-backend
npm install
# 启动一个本地 postgres (或用 docker compose up db)
DATABASE_URL="postgresql://postgres:dev@localhost:5432/todo" npx prisma migrate dev
DATABASE_URL="postgresql://postgres:dev@localhost:5432/todo" npm run dev
# 后端在 http://localhost:8080
```

### 前端
```bash
cd todo-frontend
npm install
npm run dev
# 前端在 http://localhost:5173
```

## 部署到 AKS

### 一次性准备
```bash
# 变量
RG=rg-todo-learn
LOC=eastasia
CLUSTER=aks-todo
ACR=todoacr$RANDOM   # 记住这个名字, 后面 YAML 里要用

# 建资源组
az group create -n $RG -l $LOC

# 建 ACR
az acr create -g $RG -n $ACR --sku Basic

# 建 AKS (free tier, 学习用)
az aks create -g $RG -n $CLUSTER \
  --tier free \
  --node-count 2 --node-vm-size Standard_B2s \
  --enable-managed-identity \
  --network-plugin azure --network-plugin-mode overlay --network-dataplane cilium \
  --attach-acr $ACR \
  --generate-ssh-keys

# 拿 kubeconfig
az aks get-credentials -g $RG -n $CLUSTER

# 装 Ingress Controller
kubectl create ns ingress-nginx
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm install nginx ingress-nginx/ingress-nginx -n ingress-nginx
```

### 构建 + 推镜像
```bash
# 用 ACR 云端构建 (不需要本地 docker)
az acr build -r $ACR -t todo-backend:v1  ./todo-backend
az acr build -r $ACR -t todo-frontend:v1 ./todo-frontend
```

### 修改 YAML 里的 ACR 名字
```bash
# k8s/05-backend-deployment.yaml 和 06-frontend-deployment.yaml 里的
# image: REPLACE_ACR.azurecr.io/xxx:v1
# 把 REPLACE_ACR 换成你的 $ACR
```

### 部署
```bash
kubectl apply -f k8s/
kubectl get all -n todo
```

### 拿到公网 IP
```bash
kubectl get svc -n ingress-nginx
# 找 EXTERNAL-IP 一列, 就是你的公网入口
# 把它加到你的 DNS 或者直接 curl -H "Host: todo.example.com" http://<IP>/
```

## 常用调试命令

```bash
# 看某 Pod 日志
kubectl logs -f -n todo deploy/backend

# 进 Pod
kubectl exec -it -n todo deploy/backend -- sh

# 本地转发 (不用暴露公网就能访问)
kubectl port-forward -n todo svc/backend 8080:80

# 看事件时间线
kubectl get events -n todo --sort-by='.lastTimestamp'

# 看资源使用
kubectl top pods -n todo

# 手动扩缩
kubectl scale deploy/backend --replicas=5 -n todo

# 滚动重启
kubectl rollout restart deploy/backend -n todo

# 回滚
kubectl rollout undo deploy/backend -n todo
```

## 清理

```bash
# 只删 K8s 资源
kubectl delete -f k8s/

# 删整个资源组 (省钱)
az group delete -n $RG --yes --no-wait
```

## 学习顺序建议

1. **先本地跑通**: `docker compose up`, 打开浏览器加两个 Todo, 感受一下
2. **看代码**: 后端 `src/server.ts`, 前端 `src/App.tsx`, 半小时能读完
3. **改 Dockerfile**: 试着改一行看构建有没有变化
4. **上 AKS**: 按上面步骤部署, 遇到问题查 `kubectl describe pod` 和 `kubectl logs`
5. **加功能**: 加个"分类标签"字段, 从 schema → API → UI 全套改一遍
6. **加监控**: 开 Container Insights, 用 KQL 查日志
# todoapp
# todoapp
