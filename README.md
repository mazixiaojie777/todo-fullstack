# 我的待办

这是一个帮我记录和管理待办事项的个人网站。

## 功能

- 输入任务标题，添加一条待办。
- 编辑任务标题或删除任务。
- 将任务标记为已完成，也可以改回未完成。
- 按「全部」「未完成」「已完成」筛选任务。
- 按标题搜索，查看完成进度。
- 修改标题时可以玩一局文字跑酷，也可以直接进入编辑。
- 可以撤销最近一次删除。恢复的任务保留原来的标题和完成状态，并获得新的编号。
- 刷新网页后，任务及其完成状态仍然保留。

## 本地运行

在项目根目录打开两个 PowerShell 窗口。需要 Python 3.13 和 Node.js 20.19.x 或 22.12 及以上版本。

**窗口一 · 启动 FastAPI**

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**窗口二 · 启动 React**

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 [待办网页](http://127.0.0.1:5173/)。Vite 将 `/todos` 转发给 FastAPI，FastAPI 第一次启动时会创建 `backend/todos.db`。数据库文件保存在本机，由 Git 忽略。

- [Swagger 接口测试页](http://127.0.0.1:8000/docs)
- [后端健康检查](http://127.0.0.1:8000/health)
- 根目录的 `index.html` 是第 2 天的独立练习。完整网站请用上面的命令启动。

## Todo API

| 方法和路径 | 用途 | 成功状态码 |
| --- | --- | --- |
| `GET /todos` | 读取任务列表 | `200` |
| `GET /todos/{id}` | 按编号读取一条任务 | `200` |
| `POST /todos` | 创建任务，默认未完成 | `201` |
| `PUT /todos/{id}` | 更新标题和完成状态 | `200` |
| `DELETE /todos/{id}` | 删除任务，响应体为空 | `204` |

## 验收标准

| 功能 | 初始状态 | 操作 | 预期结果 |
| --- | --- | --- | --- |
| 添加待办 | 列表里没有「复习 SQL」 | 输入标题，点击「添加任务」 | 新任务出现在未完成列表 |
| 改名和持久化 | 测试任务已勾选 | 修改标题，刷新后选择「全部」 | 新标题和勾选状态都保留 |
| 删除和撤销 | 列表里有一条测试任务 | 删除，确认消失，再点击「撤销删除」并刷新 | 用「全部」可以查到恢复的任务 |
| 搜索和筛选 | 同时有已完成和未完成任务 | 输入关键词并切换筛选 | 只显示同时符合关键词和状态的任务 |
| 输入验证 | 新增输入框为空 | 提交表单 | 提示输入标题，列表不变 |

在 `frontend` 目录运行 `npm.cmd run lint` 检查代码，运行 `npm.cmd run build` 验证构建。部署构建产物时，托管环境需要把 `/todos` 路由转发给 FastAPI。

## 技术栈

- 前端使用 HTML、CSS、JavaScript 和 React，通过 Vite 启动开发环境。
- 后端使用 Python 和 FastAPI。前端通过 HTTP API 读取和修改待办。
- SQLite 保存任务数据。
- Git 记录代码变更。
