# 足球射门3D · 决胜一脚

小红书小工具（离线 H5 + Three.js）。明亮白昼球场，手指按住足球向上滑动射门：滑动方向决定左右，滑动距离决定力量。守门员会巡游和扑救，射进死角双倍分，连进 3 球起每球额外 +50，20 关限时挑战。

## 目录结构

```
index.html      界面与样式（无内联脚本，无外链资源）
app.js          游戏逻辑：场景 / 玩法 / 关卡 / 平台能力
three.min.js    Three.js r128（包内经典脚本，全局 THREE）
assets/         bgm.wav（循环背景音乐）、gold.wav、hit.wav、miss.wav
release/        上架素材：icon-1024.png、cover-1080x1440.jpg、封面底图
```

## 玩法与计分

| 项 | 规则 |
| --- | --- |
| 出手 | 按住球向上滑，滑得越远力量越大；左右滑动决定方向 |
| 计时 | 每关限时（60 → 36 秒），从第一脚射门开始倒计时 |
| 普通进球 | 100 分 |
| 死角（左右上角） | 200 分 |
| 连进 | 连进 3 球起每球 +50；被扑出或射偏则连进清零 |
| 通关 | 单局分数 ≥ 关卡目标分即通关，解锁下一关 |
| 入口 | 直接进入当前进度那一关，其余页面（选关 / 排行 / 关注 / 赞赏 / 结算）都在后面 |

## 20 关难度曲线

每关由 5 个参数控制：`time` 限时、`target` 目标分、`keeperAmp` 巡游幅度、`keeperSpeed` 巡游速度、`dive` 扑救横移速度、`saveW` 扑救判定宽度、`spotZ` 射门点离门距离。第 1 关守门员慢、射门点近（目标 400 分）；第 20 关 36 秒要 1300 分，守门员几乎不停。

## 平台能力（均按「客户端版本 + 方法」双重检测，不可用时只降级不阻塞玩法）

| 能力 | 调用 | 降级 |
| --- | --- | --- |
| 关卡进度 / 最高分 | `getStorage` / `setStorage` | 浏览器 localStorage 兜底 |
| 关注引导 | `share({type:'card'})` | 提示在 App 内打开 |
| 分享笔记 | 本地画 900×1200 战绩海报 → `writeTempFile` → `postNote` | 回退卡片分享 |
| 赞赏 | `rewardAuthor`（9.53.3+） | 入口隐藏 |
| 排行榜 | `submitScore` / `getRankList` / `getMyRank`（9.51.0+） | 面板提示不支持 |
| 触感反馈 | `vibrateShort`（9.50.0+） | 静默跳过 |

## 场景（明亮化重做 + 观感升级）

- 白天球场：天空渐变、6 级看台（座椅贴图）、760 颗点阵观众、四角灯柱
- 草皮：噪点贴图 + 割草条纹 + 门线 / 禁区线 / 罚球弧 / 点球点
- 球门：白色门柱横梁 + 方格网贴图（后网 / 顶网 / 左右侧网）+ 死角金色光斑提示
- 足球：等距柱面投影逐像素算 12 块正五边形贴图（经典黑白球）+ 随高度变化的地面阴影；判定后继续飞——进球撞网减速下坠，被扑出时被手掌弹向侧前方，落地带弹跳
- 守门员：身高约 6 头身的比例（髋高 0.92、腿长 0.92）；短发 + 刘海、眉眼鼻嘴耳；长袖球衣带袖口、收腰、领口、胸前号码 1；球裤到膝上带裤边；球袜带黄边；球鞋有鞋面 / 鞋头 / 白色鞋底；手套带指垫与拇指；脚下软阴影
- 守门员：多关节骨架（骨盆 → 转体 → 腰椎 → 颈头，肩肘 / 髋膝各自独立），扑救动作由 7 组关键帧 + smoothstep 插值驱动：守门员站姿张手屈膝 → 蓄力下蹲 → 蹬地起跳（后腿蹬直、前腿收）→ 滞空成弧线（腰椎侧弯、双腿先收后展）→ 落地缓冲（躯干贴地、膝肘折叠、扬起草屑）→ 起身回位。左右扑用同一组关键帧镜像，头部全程盯球；出脚瞬间预判球到门线的落点（带 ±0.8 读球误差）朝落点横移、到位即停，按来球高度切换高/低扑姿态；明显打飞的球只做象征性小步；判定用手骨位置 + 身体范围
- 球门后方整排广告牌（决胜一脚 / 死角双倍 / 连进加成）

## 调试

`index.html?debug=1` 下可用：
`__dbg()`、`__shoot(dx,dy)`、`__reset()`、`__end()`、`__start(id)`、`__levels()`、`__openResult(bool)`、`__poster()`（返回海报 dataURL）、`__unlockAll()`、`__setScore(v)`；动作调试：`__pose(p,dir)` 冻结到扑救第 p 帧（dir 为 ±1 镜像）、`__unpose()`、`__grab()` 返回当前画面 dataURL、`__pauseLoop(true)` + `__sim(steps,dt)` 用固定步长推进世界（逐帧对动作做确定性验证）。

## 线上状态

- appId `6b30c571261c1b00159ec5e5`｜线上 `1.0.0`：**已发布**（2026-12-27 15:59 审核通过）
- `1.0.1`：审核中 → 已被 1.0.2 顶替（history 显示 auditStatus 5）
- `1.0.2`：**审核中**（2026-12-27 20:22 提交），= 1.0.1 全部改动 + 背景音乐换成 CC0 曲目
- 1.0.0 送审包 md5 `020a41d927d9d490ed82f1082d8a7236`（`football-3d-minitool-v1.0.0.zip`，379 039 B）
- 1.0.1 送审包 md5 `aebb853d38d2ea83c867d82db668551d`（528 650 B）
- 1.0.2 送审包 md5 `ef7fc1176e972521a6f542f9ce549f2e`（830 509 B，fileId `red_app/zNY0UyMhih7cGiDpTEASIl0woPWAQnk1PJa95MVZ3ZROJNw.zip`）
- 当前工作区代码包 md5 `aebb853d38d2ea83c867d82db668551d`（528 650 B，第十轮让守门员会预判，待发 1.0.1）
- 名称：足球射门3D ｜ 简介：上滑射门，20关限时挑战
- 类目：休闲玩法；免费；排行榜已开启（含头像昵称授权）；赞赏已开启（谢谢你的喜欢）
- 预览码：`预览码-足球-v1.0.1.png`（appId `6b30f56f261c1b00159ec9fc`，v1.0.1 含外部守门员模型 + 会预判扑救 + 经典足球）
- 背景音乐已换成 CC0 曲目（见下）

## 仓库

- GitHub：https://github.com/ccxcccx/football-game （默认分支 `main`，含源码、`assets/` 音效、`release/` 图标与封面）
- 本地 `master` 推送方式：`git push origin master:main`

## 第三方素材

| 素材 | 来源 | 许可 |
| --- | --- | --- |
| 守门员模型 `source/keeper.glb` → 打包时转成 `assets/keeper-model.js`（base64） | Goalkeeper by Polyfork（https://polyfork.dev/asset/goalkeeper-10017a） | CC BY 4.0（见 `source/keeper-LICENSE.txt`，游戏内已标注来源） |
| `three.min.js` | three.js r128 | MIT |
| `gltfloader.js` | three.js r128 examples | MIT |
| 音效 `assets/hit.wav` `gold.wav` `miss.wav` | 本项目程序合成 | 自制 |
| 背景音乐 `assets/bgm.mp3` | Beach Sports Theme (Loop) by Cal McEachern（Trex0n）· OpenGameArt（https://opengameart.org/content/beach-sports-theme-loop） | CC0（已在内置字幕署名） |

守门员模型加载失败时会自动退回内置的程序化角色（`buildKeeper()`），玩法不受影响。

> 小红书代码包只允许 jpg/css/aac/gif/svg/png/js/webp/wav/woff/mp4/mp3/jpeg/json/html/woff2/m4a，
> 所以模型不能直接放 `.glb`：先 base64 进 `assets/keeper-model.js`，运行时 `GLTFLoader.parse()` 解析。
