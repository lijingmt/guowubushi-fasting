# 《过午不食 / NoonFast》每日无限迭代与全链路发布路线图

> 本文档驱动由用户协同推进的定期打磨、测试、双端打包、App Store Connect / Google Play 提审与 `205` 官网（`https://guowubushi.net/`）同步闭环。专注手机端（**iOS + Android + Apple Watch**），健康指标坚持 **100% 本地、零云端上传**。（注：自动定时循环任务已按用户要求关闭，由人工确认协同推进。）

---

## 产品创新原则（Benchmark Parity + Wow-Factor Principle）

- **竞品体验逼近**：凡属头部竞品（Zero / Simple / Fastic / Insight Timer / Waking Up / 潮汐 / 小睡眠）已验证的顺滑体验（倍速、定时、锁屏切经、交互小组件、渐进课程、食物库等），工程完成度与手感绝不输于竞品。
- **独立独创灵魂**：绝不沦为竞品功能堆砌复刻品。每次迭代必须追问“**竞品为什么没有想到、用户第一次打开会不会眼前一亮**”，围绕东方断食心法、宋瓷美学、呼吸木鱼、饥饿渡化、经句朱批与零云端身心共振，打造只有《过午不食 / NoonFast》才有的惊艳心流瞬间。

---

## 一、优先迭代队列（Prioritized Daily Backlog）

- [x] **Day 1 — 听经播放器倍速（`0.8x / 1.0x / 1.25x`）与独立睡前定时渐弱停止** *(已完成 `v1.0.62` Build 49)*
  - 接入 `setRateAsync(rate, true)` 倍速控制与独立睡眠定时（播完本遍 / 15–60 分钟，结束前 8 秒平滑渐弱停音），≥80% 听经覆盖统计自动兼容倍速。
- [x] **Day 2 — iOS 锁屏与 AirPods 上/下切经控制 & 宋瓷朱印封面展示** *(已完成 `v1.0.63` Build 50)*
  - 在 `ios/app/GuowuNowPlaying.swift` 与 `src/services/meditationScriptureAudio.ts` 注册 `nextTrackCommand` / `previousTrackCommand`，自动生成宋瓷青绿/道风金框朱印专辑封面，切经前自动落盘 ≥80% 收听统计且保留睡前定时。
- [x] **Day 3（独创 #1）— 「听经伴读·经卷朱批跟随 + 经句札记 + 圆满朱印一偈」** *(已完成 `v1.0.64` Build 51)*
  - 在 `ScriptureReaderModal.tsx` 实现音频播放时段落随进度自动高亮滚屏与点选段落跳读（不虚增 ≥80% 连续统计），点击经句可「朱笔圈点」收入本机经句札记，单遍达 ≥80% 弹出盖有宋瓷朱印的「今夕受持一偈」金句分享海报（`ScriptureVerseSealModal.tsx`）。
- [x] **Day 4（独创 #2）— 「一炷沉香·无字极简禅钟模式（Incense Burn Focus）」** *(已完成 `v1.0.64` Build 51)*
  - `IncenseBurnTimer.tsx` 用动态燃香与袅袅青烟替代冷硬数字倒计时，随静坐时长缓缓燃尽、香灰轻落，轻触香炉浮现余时，一键切换传统数字禅钟 / 一炷沉香。
- [x] **Day 5（独创 #3）— 「过午饥饿波·化饿为禅 2 分钟渡化仪式（Craving Wave Alchemist）」** *(已完成 `v1.0.64` Build 51)*
  - 在 `HungerRescueModal.tsx` 新增 `2分钟化饿定心`（`zen2m`）模式，搭配自动《太上老君说常清静经》安住与 15 分钟经典浪潮模式自由切换。
- [x] **Day 6（独创 #4）— 「身心三才共振镜（Mind-Body Resonance Mirror，100% 本机计算）」** *(已完成 `v1.0.64` Build 51)*
  - `mindBodyResonance.ts` + `MindBodyResonanceCard.tsx` 完全在本机关联近 14–21 天的「断食时长 × 打坐/听经 × 本机睡眠/HRV/静息心率」，零云端绝对隐私。
- [x] **Day 7（独创 #5）— 「早晚课功课播单 + 7/21/108 遍发愿圆满环（Personal Liturgy & Vow Ring）」** *(已完成 `v1.0.64` Build 51)*
  - `scriptureLiturgy.ts` + `ScriptureStatsModal.tsx` + `startLiturgyPlayback` 支持编排早课定慧/晚课清静/过午定心播单自动流转，并立下 7 / 21 / 108 遍发愿成就环。
- [x] **Day 8（独创 #6）— 「掌心微触木鱼随呼吸共振（Breath-Locked Haptic Mokugyo）」** *(已完成 `v1.0.64` Build 51)*
  - `breathHapticPattern.ts` 支持 `4-4-6 静息木鱼` 与 `4-7-8 安眠共振` 双节奏切换，依托 Taptic Engine 闭眼随息入定。
- [x] **Day 9 — Apple Health 双向闭环与经期（`menstrualFlow`）本地自动护航** *(已完成 `v1.0.64` Build 51)*
  - `GuowuHealthKit.swift` 回写体重（`saveWeightKg`）与每日饮水（`saveWaterMl`），本机只读经期（`menstrualFlow`）自动触发 `localHealthAdvisor` 温柔恢复护航窗（100% 本地，零云端）。
- [x] **Day 10 — iOS 17+ 交互式桌面小组件（`AppIntent`）与 Siri 快捷指令基础入口** *(已完成 `v1.0.64` Build 51)*
  - `GuowuWidget.swift` 新增 `GuowuQuickWaterIntent`（+250ml 温水）、`GuowuToggleFastIntent`（开/关断食）与 `GuowuAppShortcuts`，经 `drainPendingWidgetActions` 前台闭环同步。
- [x] **Day 11 — Android 原生 Health Connect（谷歌健康）接入 & 桌面小组件** *(已完成 `v1.0.64` Build 51)*
  - 新增 `GuowuHealthConnectModule.kt`（本机权限联动跳转）与 `GuowuFastingWidgetProvider.kt` 桌面小组件。
- [x] **Day 12 — Apple Watch 坐禅心率降幅反馈卡与核心短经腕上离线循环** *(已完成 `v1.0.64` Build 51)*
  - `MeditationWorkoutManager.swift` + `ActiveMeditationView.swift` 记录 `startHeartRate -> endHeartRate` 降幅反馈；`WatchAudioManager.swift` 支持 `.amitabhaChant` 腕上离线缓存循环。
- [x] **Day 13 — 按 Persona 动态精简主导航 Tab + 14 天「过午稳态」微课引导** *(已完成 `v1.0.64` Build 51)*
  - `Tabs.tsx` + `SettingsScreen.tsx` 支持 `auto / cantongqi / meals` 动态第 3 页签切换；`fourteenDayCourse.ts` + `HomeScreen.tsx` 推出 14 天渐进微课卡片。
- [x] **Day 14 — 破断食第一餐食谱深度化（24 节气配餐 + 中餐/素斋快搜库）** *(已完成 `v1.0.64` Build 51)*
  - `refeedFoodLibrary.ts` + `MealsScreen.tsx` 推出 16 道常见中餐/素斋/汤饮快搜库与 4 季破断食推荐，一键计入餐食记录。

---

## 二、无限持续打磨巡检轮转（Day 15+ Continuous Polish Rotation）

当上方队列全部勾选 `[x]` 后，不停止迭代，自动进入 **无限 5 主题轮转打磨（每轮必含竞品对标拆解 + 1 个独创微惊喜）**：

1. **主题 A｜15 语言与全终端适配巡检**：检查 15 语种零 CJK 泄漏、文本截断、`375pt` 窄屏与 iPhone Duo 单双屏适配。
2. **主题 B｜超大型页面模块化拆解与性能压测优化**：渐进拆分 `MeditationScreen.tsx` / `SettingsScreen.tsx` / `StatsScreen.tsx`，优化动画帧率与内存。
3. **主题 C｜UI 视觉、暗黑模式与音触交互微创新**：审计 4 套东方皮肤对比度、微动效、音触质感并落地 1 个小巧惊艳细节。
4. **主题 D｜竞品新品与商店洞察动态立项**：结合头部竞品新动向 + `asc-fetch-insights.mjs` 用户反馈，持续立项新独创功能加入 Backlog。
5. **主题 E｜205 官网（`guowubushi.net`）与商店转化升级**：同步官网亮点展示、FAQ 与更新日志。

---

## 三、每日发布 7 项强制门禁（Mandatory Quality & Store Safety Gates）

每次执行每日迭代与发版（**专注手机端：iOS + Android + Apple Watch + 205 官网，暂不发布 macOS**），必须依次满足：

0. **Gate 0 — 商店数据反馈驱动门禁（每天最先执行）**
   - 先运行 `node /usr/local/games/guowubushi/.agents/skills/guowubushi-full-release/scripts/asc-fetch-insights.mjs` 读取 App Store Connect `ONGOING` 报表、用户星级评论、`perfPowerMetrics` 与最新构建 `diagnosticSignatures`。
   - 若发现新增崩溃签名、启动性能回退或用户集中吐槽痛点，**自动插队至当日最高优先级修复**。
1. **Gate 1 — 代码、本地化与回归压测门禁**
   - 为当日改动在 `scripts/verify-and-stress.ts` 补齐断言，`npm run typecheck`（`tsc --noEmit`）`0` 错误、`verify-and-stress.ts` **100% PASS**；改 Plist 须过 `plutil -lint ios/app/Info.plist`。
   - 所有健康指标严格 **100% 本机存储**，绝不上云。
2. **Gate 2 — 双端包体合规与零膨胀门禁**
   - Android 清理陈旧 JS Bundle 缓存后分别打 Google Play `.aab`（`-PenableGooglePlayBilling=true`）与官网 `.apk`（`-PenableGooglePlayBilling=false`），过 `verify-play-aab.sh`（Play Billing `>= 8.0.0`）且 `.aab` 内置 `.mp3` 维持基线 `141`。
3. **Gate 3 — Apple App Store Connect 审核保护门禁（最高红线）**
   - 运行 `asc-submit.mjs status`；**只要看到 `IN_REVIEW` 或 `WAITING_FOR_REVIEW`，绝不取消、绝不覆盖、绝不提审苹果**（记为 `ASC_DEFERRED_IN_REVIEW` 顺延）。仅在无在审阻塞时直传提审或优先修复 `REJECTED`。
4. **Gate 4 — Google Play 生产轨门禁**
   - 归档至 `/Users/jingli/Documents/过午不食app/` 后通过 `play-upload-aab.mjs --track production` 上传并提交。
5. **Gate 5 — 205 官网（`https://guowubushi.net/`）同步门禁**
   - 按 `server-205-and-qr.md` 同步新版 `.apk`、`qr-android.png`、`index.html`（含 `?v=<V>`），验收 SHA-256、`HTTP/2 200` 与 Swift Vision 二维码解码。
6. **Gate 6 — 物理 iPhone 尽力装包 & Git 卫生门禁**
   - 若 iPhone（`00008140-000E2D593410801C`）在线则安装 dev `.ipa`；仅提交干净源码/文档/官网/iOS 文件（不 `git add android/...`、不提交构建包与密钥），更新 `DAILY_ITERATION_LOG.md` 并推送 `origin main`。
