# 异象地牢 · Anomaly Dungeon

> **冲刺，是唯一的攻击。异象，是每一局的规则。**

一款以「冲刺即攻击」为核心的像素风 Roguelite。进入异象侵蚀的地牢，选择规则、触发联动，在五个 Boss 的三重阶段之间杀出重围。

当前仓库处于 **阶段 1：工程基线**。现在可以访问正式封面、打开勇者手册了解玩法；可战斗的纵向切片从阶段 2 开始接入。

## 当前进度

- [x] Vite 8 + React 19 + TypeScript + Phaser 3 工程骨架
- [x] 正式封面：原创像素地牢主视觉、粗描边标题、极简入口与 Phaser 粒子背景
- [x] 从封面说明图标打开的「勇者手册」玩法弹窗
- [x] 设计基线、素材计划与阶段计划
- [x] ESLint、Prettier、TypeScript strict、Vitest、Playwright
- [x] GitHub Actions 持续集成与 GitHub Pages 部署工作流
- [ ] 阶段 2：移动、冲刺、房间战斗与宝箱奖励纵向切片
- [ ] 阶段 3：完整异象、联动、特殊机制、Boss 与五套地牢主题

阶段 1 **不包含**可操作战斗；「进入地牢」按钮会明确提示战斗入口将在阶段 2 接入。

## 本地开发

环境要求：Node.js 24+、npm 11+。

```powershell
npm install
npm run dev
```

开发服务器挂载在 Vite 的仓库基础路径下：

`http://localhost:5173/Anomaly-Dungeon/`

常用命令：

| 命令                   | 作用                                  |
| ---------------------- | ------------------------------------- |
| `npm run dev`          | 启动 Vite 开发服务器                  |
| `npm run build`        | 类型检查并生成生产构建到 `dist/`      |
| `npm run preview`      | 在本地预览生产构建                    |
| `npm run lint`         | ESLint 检查                           |
| `npm run typecheck`    | TypeScript 严格类型检查               |
| `npm run test`         | Vitest 单元与组件测试                 |
| `npm run test:e2e`     | Playwright 桌面与手机视口端到端测试   |
| `npm run verify`       | 依次执行 lint、typecheck、test、build |
| `npm run format:check` | Prettier 格式检查                     |

本地运行 Playwright 测试前需要先构建一次，并准备可用浏览器。配置在本地默认使用已安装的 Microsoft Edge；CI 中安装 Chromium。

## 技术栈

- **Phaser 3**：后续负责场景、精灵、动画、碰撞、镜头、粒子和音频；阶段 1 已接入封面粒子背景。
- **React 19 + TypeScript**：负责封面、玩法说明、奖励选择等 DOM 界面层。
- **Vite 8**：开发、生产构建和 GitHub Pages 基础路径。
- **Vitest + Testing Library**：组件与规则层测试。
- **Playwright**：真实浏览器冒烟测试，覆盖桌面与 Pixel 7 视口。
- **GitHub Actions**：质量门禁与 Pages 构建产物上传。

设计原则：**规则核心与渲染层分离**。阶段 2 开始，伤害、成长系数、奖励分布、折返路径与异象联动都放在不依赖 Phaser 的纯 TypeScript 模块中，便于单元测试和数值模拟。

## 目录

```text
src/
  components/       React 地牢主视觉、封面与勇者手册组件
  game/             Phaser 封面场景与入口
  styles/           基础、封面、说明弹窗样式
tests/
  cover.test.tsx    Vitest 组件测试
  e2e/              Playwright 浏览器测试
docs/
  GAME_DESIGN.md    已确认的游戏设计基线
  ASSET_PLAN.md     像素素材来源、授权与改绘计划
  PHASE_PLAN.md     阶段划分和验收范围
public/             favicon 等静态资源
.github/workflows/  CI 与 Pages 部署
```

## GitHub Pages

仓库已包含 [Pages 部署工作流](.github/workflows/deploy.yml)。**Pages 的开关由仓库所有者手动开启**：

1. 打开仓库的 `Settings → Pages`；
2. 在 `Build and deployment` 中把 `Source` 设为 **GitHub Actions**；
3. 打开 `Actions → Deploy to GitHub Pages`，选择 `Run workflow`，或向 `main` 再推送一次。

启用后的目标地址：

`https://zjl-3.github.io/Anomaly-Dungeon/`

在 Pages 开启之前，部署工作流的 `deploy` 任务会按预期等待 Pages 配置；CI 质量检查仍会独立执行。

## 设计文档

- [游戏设计基线](docs/GAME_DESIGN.md)：核心循环、三选一宝箱、成长同步、异象与联动口径。
- [素材计划](docs/ASSET_PLAN.md)：候选 CC0 素材、改绘范围与署名原则。
- [阶段计划](docs/PHASE_PLAN.md)：阶段 1 验收、阶段 2 纵向切片范围与后续内容。
- [素材署名台账](ASSET_CREDITS.md)：当前素材来源与后续登记格式。

代码许可尚未确定，当前按 `UNLICENSED` 处理；素材引入前会在 `ASSET_CREDITS.md` 记录来源与授权。
