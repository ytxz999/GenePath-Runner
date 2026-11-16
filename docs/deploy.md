# 部署与在线演示

这个项目有两种"线上"形态，用途不同，别混用。

## 1. 只读静态快照（已上线，零成本）

地址：<https://ytxz999.github.io/GenePath-Runner/>

- 托管在 GitHub Pages，纯静态文件，由 `.github/workflows/pages.yml` 在 `main` 更新后自动发布；
- 内容 = 真实前端 + `web/demo/fixtures/` 里的 API 快照；
- 只能看、不能提交，页面底部有常驻提示条；
- 适合放进简历/README，让面试官三秒内看到界面和真实结果。

刷新快照：本地跑几次分析 → `democtl capture` → 提交 `web/demo/fixtures`，CI 自动重新发布。

## 2. 真实后端实例（需要你自己的账号）

静态快照跑不了 Go 服务。要让别人真正提交分析，需要一台能跑容器的机器。仓库里的 `Dockerfile` 已经是多阶段构建、非 root、带 `HEALTHCHECK`，任何支持 Docker 的平台都能用：

```bash
docker build -t genepath:0.4.0 .
docker run --rm -p 8080:8080 \
  -v "$PWD/data:/data" \
  -e GENEPATH_ADDR=0.0.0.0:8080 \
  -e GENEPATH_DB=/data/genepath.db \
  -e GENEPATH_ARTIFACTS=/data/artifacts \
  genepath:0.4.0
```

三个必须注意的点：

1. **持久磁盘**：SQLite 数据库和 `artifacts/` 必须落在持久卷上，否则重启即清空；
2. **端口绑定**：容器内要监听 `0.0.0.0`，不能是 `127.0.0.1`；
3. **上游限流**：g:Profiler 对匿名调用有速率限制，公开演示容易被刷。若要长期公开，建议加一层访问口令或限制并发（项目目前没有鉴权，`docs/testing.md` 的"已知限制"里也写了）。

### Render

仓库根目录的 `render.yaml` 是一个 Blueprint 草稿（**未在 Render 上跑过验证**，首次部署请以平台 UI 为准）：

1. Render → New → Blueprint → 选这个仓库；
2. 平台会读取 `render.yaml`，创建一个 Docker Web Service + 1 GB 磁盘；
3. 部署完成后把 URL 填回 README 的"在线演示"一节。

### Fly.io

```bash
fly launch --dockerfile Dockerfile --no-deploy
fly volumes create genepath_data --size 1
# fly.toml 里挂载 [mounts] source="genepath_data" destination="/data"
fly secrets set GENEPATH_DB=/data/genepath.db GENEPATH_ARTIFACTS=/data/artifacts
fly deploy
```

### Hugging Face Spaces（Docker SDK）

新建 Space → SDK 选 Docker → 把本仓库 push 进去。Space 的只读文件系统意味着数据库要写到 `/data`（付费持久卷）或接受"每次重启清空"——后者只适合演示界面，不适合展示可复现性。

## 3. 本地演示（最稳）

```bash
go build -o bin/genepath ./cmd/server
./bin/genepath -addr 127.0.0.1:8080 -db data/genepath.db
```

打开 <http://127.0.0.1:8080>，粘贴基因、提交、等 1～3 秒看结果。这条路径是唯一**完全验证过**的。
