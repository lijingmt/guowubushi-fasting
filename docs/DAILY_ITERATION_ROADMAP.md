# 《过午不食 / NoonFast》每日无限迭代与全链路发布路线图

> 本文档驱动每日一次的自动化打磨、测试、双端打包、App Store Connect / Google Play 提审与 `205` 官网（`https://guowubushi.net/`）同步闭环。每次每日任务执行时，先读本文件与 `docs/DAILY_ITERATION_LOG.md`，每次精选 **1 个高价值、可完整闭环验收** 的改进项推进，确保每日版本稳步逼近精品极限状态。

---

## 一、优先迭代队列（Prioritized Daily Backlog）

- [x] **Day 1 — 听经播放器倍速（`0.8x / 1.0x / 1.25x`）与独立睡前定时渐弱停止** *(已完成 `v1.0.62` Build 49)*
  - 在 `src/services/meditationScriptureAudio.ts`、`src/utils/meditationScriptures.ts`、`src/components/MeditationConfigSheets.tsx` 与 `src/screens/MeditationScreen.tsx` 接入 `setRateAsync(rate, true)` 倍速控制与独立睡眠定时（15 / 30 / 45 / 60 分钟或「播完本遍后渐弱停止」），支持不开启打坐倒计时单独听经安眠。
- [ ] **Day 2 — iOS 锁屏与 AirPods 上/下切经控制 & 封面展示**
  - 升级 `ios/app/GuowuNowPlaying.swift` 与 `src/services/nowPlaying.ts` / `meditationScriptureAudio.ts`，注册 `MPRemoteCommandCenter` 的 `nextTrackCommand` / `previousTrackCommand` 并配置 `MPMediaItemPropertyArtwork`，实现锁屏与耳机线控切换佛道经典并触发 ≥80% 结算落盘。
- [ ] **Day 3 — 伴读经文随音频进度自动滚动高亮与点击跳读**
  - 升级 `src/components/ScriptureReaderModal.tsx` 与 `src/services/meditationScriptureAudio.ts`，按当前曲目播放进度高亮正在诵读段落并自动平滑滚动，同时支持点选段落跳转对应时间戳（不虚增连续收听百分比）。
- [ ] **Day 4 — 商店数据反馈驱动 & 零隐私风险匿名功能热度计数（可选）**
  - 利用每日自动拉取的 App Store Connect Analytics / 评价 / 崩溃报告动态排序迭代权重；可在获用户同意或完全匿名聚合前提下，仅统计页面点击与功能开关热度（严禁采集任何健康指标、睡眠、心率、体重、饮食与隐私笔记），让功能排序真正由真实手机端使用数据驱动。
- [ ] **Day 5 — 自定义「早晚课播单（Playlist）」与单经遍数设置（1 / 3 / 7 遍）**
  - 允许用户编排个人早课/晚课经典序列（如《心经》×1 + 《大悲咒》×3 + 《清静经》×1），按设定遍数播完自动衔接下一部经典并累计各部 ≥80% 次数统计。
- [ ] **Day 6 — 听完经典弹出「今日一偈 / 白话心要卡」与可分享金句海报**
  - 为全 18 部佛道经典补充精炼白话导读与核心一句心要；当单遍听经达 ≥80% 里程碑或手动点阅时呈现精美宋瓷金句导读卡并支持一键保存/分享。
- [ ] **Day 7 — Apple Health 双向闭环与经期（`menstrualFlow`）本地自动护航**
  - 扩展 `ios/app/GuowuHealthKit.swift` 与 `src/services/nativeHealth.ts`：回写体重（`bodyMass`）与每日饮水（`dietaryWater`），本机只读经期记录并温和提示启用女性生理期保护模式（严格 100% 本地，零云端传输）。
- [ ] **Day 8 — iOS 17+ 交互式桌面小组件（`AppIntent`）与 Siri 快捷指令基础入口**
  - 在 `ios/GuowuWidget/GuowuWidget.swift` 中引入 `AppIntent`，支持桌面小组件直接点击「+250ml 温水/电解质」「开始/结束断食」，并提供基础 Siri App Shortcuts。
- [ ] **Day 9 — Android 原生 Health Connect（谷歌健康）接入（100% 本地零云端）**
  - 在 `android/app/src/main/java/com/guowu/fasting/` 新增 `GuowuHealthConnectModule.kt`，本机只读睡眠、步数、体重、静息心率与 HRV 并桥接至 `src/services/nativeHealth.ts` 与 `RhythmCoachCard`。
- [ ] **Day 10 — Android 桌面小组件（断食环进度与今日节律状态）**
  - 在 Android 原生新增轻量 Glance/AppWidget 桌面小组件，实时展示断食计时阶段与今日打卡状态。
- [ ] **Day 11 — Apple Watch 坐禅心率降幅反馈卡与核心短经离线腕上循环**
  - 在 `ios/GuowuWatch/` 中统计坐禅前后心率降幅并展示结语卡片，同时支持腕上离线轻声循环核心短经（《南无阿弥陀佛》）。
- [ ] **Day 12 — 按 Onboarding Persona 动态精简主导航 Tab**
  - 结合 `src/navigation/Tabs.tsx` 与设置页开关：世俗现代用户第 3 Tab 默认展示「饮食/趋势」，将《参同契》收纳进探索页；东方禅修用户默认保持「参同契」，随时可双向切换。
- [ ] **Day 13 — 14 天「过午稳态养成课」循序渐进微引导系统**
  - 对标 Waking Up / Simple，构建 14 天渐进式双轨微课卡（世俗科学代谢 vs 东方禅意养生），每日 1 条可执行微习惯 + 生理依据。
- [ ] **Day 14 — 破断食第一餐食谱深度化（24 节气配餐卡 + 常见中餐/素斋快搜库）**
  - 在 `src/screens/MealsScreen.tsx` 与营养工具模块扩展常见中餐、轻食、素斋检索数据库与破断食食谱配比（蛋白/膳食纤维/升糖提示）。

---

## 二、无限持续打磨巡检轮转（Day 15+ Continuous Polish Rotation）

当上方主队列全部勾选 `[x]` 后，系统不停止，而是进入 **无限 5 主题轮转打磨**（每轮开始前先检索最近日志并结合竞品动态追加具体子项）：

1. **主题 A｜15 语言与全终端适配巡检**：检查 15 语种零 CJK 泄漏、文本截断、`375pt` 窄屏、iPhone Duo 单双屏布局与横竖切换细节。
2. **主题 B｜超大型页面拆解与性能压测优化**：渐进拆分 `MeditationScreen.tsx`、`SettingsScreen.tsx`、`StatsScreen.tsx`，优化启动速度、FlatList/Animated 帧率与内存占用。
3. **主题 C｜UI 视觉、暗黑模式与音触质感打磨**：审计亮/暗 4 套东方主题色对比度、按钮热区、微动效、木鱼/经文音量淡入淡出过渡。
4. **主题 D｜竞品新品与用户高频痛点动态立项**：结合 Zero / Simple / Fastic / Insight Timer / Waking Up / 小睡眠 最新动态，提炼 1 个高 ROI 新能力写入 Backlog 并落地。
5. **主题 E｜官网（`guowubushi.net`）与商店转化资产升级**：同步更新 `website/index.html` 新功能亮点、FAQ 与更新日志，按需优化商店 Promotional Text / 描述。

---

## 三、每日发布 6 项强制门禁（Mandatory Quality & Store Safety Gates）

每次执行每日迭代与发版（**专注手机端：iOS + Android + Apple Watch + 205 官网，暂不涉及 macOS**），必须依次满足以下全部门禁：

0. **Gate 0 — 商店数据反馈驱动门禁（每天最先执行）**
   - 先运行 `node /usr/local/games/guowubushi/.agents/skills/guowubushi-full-release/scripts/asc-fetch-insights.mjs` 读取 App Store Connect `ONGOING` 报表、用户星级评论、`perfPowerMetrics` 与最新构建 `diagnosticSignatures`。
   - 若发现新增崩溃签名、启动性能回退或用户集中吐槽 Bug/需求，**自动将其插队到当日最优先开发项**。

1. **Gate 1 — 代码、本地化与回归压测门禁**
   - 必须为当日改动补充对应的测试断言到 `scripts/verify-and-stress.ts`。
   - `npm run typecheck`（`tsc --noEmit`）退出码 `0`。
   - `npx --yes tsx scripts/verify-and-stress.ts` 全部测试用例 **100% PASS**。
   - 修改 iOS Plist 时必须运行 `plutil -lint ios/app/Info.plist`。
   - 所有健康指标严格保持 **100% 本地存储**，严禁写入云端同步逻辑。
2. **Gate 2 — 双端产物合规与零包体膨胀门禁**
   - Android 构建前清理陈旧 JS Bundle 缓存（`android/app/build/generated/res/createBundleReleaseJsAndAssets` 等），随后执行：
     - Google Play 包：`./gradlew bundleRelease -PenableGooglePlayBilling=true`
     - 官网直下包：`./gradlew assembleRelease -PenableGooglePlayBilling=false`
   - 必须通过 `bash /usr/local/games/guowubushi/.agents/skills/google-play-paid-android/scripts/verify-play-aab.sh`（Play Billing `>= 8.0.0`），并确认 `.aab` 内置 `.mp3` 数量维持基线（`141`，绝不把远端按需经文静默打进安装包）。
3. **Gate 3 — Apple App Store Connect 审核保护门禁（最高优先级）**
   - 每次提审或打包前 **必须先运行**：
     `node /usr/local/games/guowubushi/.agents/skills/guowubushi-full-release/scripts/asc-submit.mjs status`
   - 若 Apple 当前版本处于 **`IN_REVIEW` 或 `WAITING_FOR_REVIEW`**：**严禁取消或强行替换正在审核中的版本**！正常保留代码/文档更新并推送 Git，可照常完成 Google Play 与 Server `205` 发布（或生成本地 iOS `.xcarchive` 验证编译），并在 `DAILY_ITERATION_LOG.md` 记为 `ASC_DEFERRED_IN_REVIEW`，待苹果放行后的下一日周期顺延提交新版。
   - 若 Apple 状态为 **`REJECTED` / `DEVELOPER_REJECTED`**：将该拒审原因作为当日 **最高优先级任务** 优先修复并重提。
   - 若 Apple 状态为 **`READY_FOR_SALE` 或无在审版本阻塞**：升级版本号（`node scripts/bump-version.js patch` 并同步 `src/screens/SettingsScreen.tsx` 兜底版本号与 `website/index.html`），使用 `xcodebuild archive` + `ExportOptions-app-store-upload.plist` 直传（禁止 `altool`），用单次 `schedule`（~90s）等待 `VALID` 后调用 `asc-submit.mjs` 提审。
4. **Gate 4 — Google Play Console 生产轨门禁**
   - 归档 `/Users/jingli/Documents/过午不食app/guowubushi-<V>.{aab,apk}` 与 `mapping-v<V>.txt` 后，通过 `node /usr/local/games/guowubushi/.agents/skills/guowubushi-full-release/scripts/play-upload-aab.mjs --track production` 上传至 Google Play 生产轨（`--version-code` 递增自 `android/app/build.gradle`）。
5. **Gate 5 — 205 官网（`https://guowubushi.net/`）同步门禁**
   - 严格按 `/usr/local/games/guowubushi/.agents/skills/guowubushi-full-release/references/server-205-and-qr.md` 同步 `download/guowubushi-<V>.apk`、`download/app-release.apk`、根目录 `app-release.apk`、`qr-android.png` 与 `index.html`（含 `?v=<V>` 防缓存串及版本文字），校验 SHA-256、`HTTP/2 200` 与 `swift` Vision 二维码解码。
6. **Gate 6 — 物理 iPhone 尽力安装 & Git 卫生门禁**
   - 运行 `xcrun devicectl list devices`；若 iPhone（`00008140-000E2D593410801C`）在线，安装导出的 Development `.ipa`。
   - 严禁提交密钥（`.p8` / `google-play-sa.json` / `openai_api_key`）、构建产物（`build/` / `.aab` / `.apk` / `.ipa`）。每次结尾更新 `DAILY_ITERATION_LOG.md`，提交推送 `GuowuBushiFasting` 至 `origin main` 并更新外层父仓库子模块指针。
