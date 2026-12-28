# 异象地牢 · Anomaly Dungeon

> **冲刺，是唯一的攻击。异象，是每一局的规则。**

一款以「冲刺即攻击」为核心的像素风 Roguelite。进入异象侵蚀的地牢，选择规则、触发联动，在五个 Boss 的三重阶段之间杀出重围。

当前仓库已进入 **阶段 2：可玩纵向切片**。点击封面「开始游戏」即可进入深渊熔窟，完成移动、冲刺、清房、开箱三选一、Boss 三阶段与特殊机制宝箱的完整一轮体验。

线上试玩：`https://zjl-3.github.io/Anomaly-Dungeon/`

## 当前进度

- [x] Vite 8 + React 19 + TypeScript + Phaser 3 工程骨架
- [x] 正式封面：原创像素地牢主视觉、粗描边标题、极简入口与 Phaser 粒子背景
- [x] 从封面说明图标打开的「勇者手册」玩法弹窗
- [x] 设计基线、素材计划与阶段计划
- [x] ESLint、Prettier、TypeScript strict、Vitest、Playwright
- [x] GitHub Actions 持续集成与 GitHub Pages 部署工作流
- [x] 阶段 2：可玩纵向切片（深渊熔窟 · 首个 Boss · 异象宝箱与特殊机制宝箱）
- [ ] 阶段 3：完整异象、联动、特殊机制、Boss 与五套地牢主题

阶段 2 已实现的范围：

- 俯视角移动；移动时主角切换侧向像素姿态，停下恢复正面朝向；
- 主动冲刺基础距离 180，冲刺中及结束后约 1 秒无敌；命中、受击、冲刺充能与自动回复；
- 战斗内场扩大到 832×352，给多弹幕留出更多走位空间；
- 获得异象后冲刺留下对应配色的残影拖尾，收集 5 种以上异象后转为彩虹拖尾；
- 深渊熔窟主题地牢、玩家像素角色、巡逻怪、余烬术士和三维形态的「深渊之主」；
- 8 种可升级异象：回声、爆冲、双冲、长冲、地雷、折返、磁力、链冲；
- 3 条联动：时间回环、磁爆、超长双冲；
- 3 种特殊机制：蓄能、守护、肉盾；Boss 宝箱支持升级已有机制或替换为新机制；
- 清房后出现异象宝箱，开箱进入三选一；选中可取消，确认后生效；
- Boss 66% / 33% 阶段锁血，阶段外观与弹幕同步切换；
- 房间之间与进入第一间前的冲刺进度条过渡。

完整版设计中的其余 Boss 主题、全部 22 种异象、诅咒与五套地牢美术仍在阶段 3。

## 操作

- 桌面：`WASD` / 方向键移动；角色移动时侧身，停止时面朝屏幕；`空格` 或鼠标左键冲刺；宝箱出现后点击画面或按 `E` 开启。
- 触屏：左半屏任意位置按下拖动生成动态摇杆；右半屏点击或右下角「冲」按钮冲刺；宝箱出现后点击画面开启。
- 异象 / 特殊机制选择：点击卡牌选中，再点一次或点「取消选择」可取消；点击确认按钮生效。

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

- **Phaser 3**：负责封面粒子、实战场景、程序化像素精灵、碰撞、镜头、粒子与 HUD。
- **React 19 + TypeScript**：负责封面、玩法说明、冲刺进度条、奖励三选一、结算等 DOM 界面层。
- **Vite 8**：开发、生产构建和 GitHub Pages 基础路径。
- **Vitest + Testing Library**：组件与规则层测试。
- **Playwright**：真实浏览器冒烟测试，覆盖桌面与 Pixel 7 视口。
- **GitHub Actions**：质量门禁与 Pages 构建产物上传。

设计原则：**规则核心与渲染层分离**。伤害、成长系数、奖励分布、折返路径与异象联动都在 `src/game/core/` 的纯 TypeScript 模块里，不依赖 Phaser，便于单元测试和数值模拟。

## 目录

```text
src/
  components/       React 封面、玩法说明、冲刺过渡、三选一与结算界面
  game/core/        纯规则：异象、战斗、战力快照、奖励、特殊机制
  game/             Phaser 封面背景、实战场景与程序化像素美术
  styles/           基础、封面、说明弹窗样式
tests/
  adventure.test.ts 规则层测试
  reward.test.tsx   异象三选一交互测试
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

- [游戏设计基线](docs/GAME_DESIGN.md)：核心循环、三选一宝箱、成长同步、异象与联动口径；阶段 2 实现范围见文末。
- [素材计划](docs/ASSET_PLAN.md)：候选 CC0 素材、改绘范围与署名原则。
- [阶段计划](docs/PHASE_PLAN.md)：阶段 1 验收、阶段 2 纵向切片范围与后续内容。
- [素材署名台账](ASSET_CREDITS.md)：当前素材来源与后续登记格式。

代码许可尚未确定，当前按 `UNLICENSED` 处理；素材引入前会在 `ASSET_CREDITS.md` 记录来源与授权。
