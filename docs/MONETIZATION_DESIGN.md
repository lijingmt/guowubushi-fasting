# 《过午不食》商业化与内购系统设计方案（月卡 / 年卡 + 随喜奉茶）

> **文档状态**：设计归档（待 `v1.0.39` 过审后按本方案执行，当前不修改代码、不提交内购）  
> **核心定位**：不设终身买断、零开屏广告、核心功能永久免费、100% 中国大陆 App Store 合规

---

## 一、设计原则与“零心理负债”架构

1. **为什么取消“终身买断”，仅保留「月卡 + 年卡 + 随喜奉茶」**
   - **契约时间边界清晰**：订阅按月或按年服务，开发维护 1 个月/1 年即交付对应周期价值，从根本上避免独立开发者背负“终身更新”或未来下线停服带来的心理负债。
   - **优雅停服/停更退路**：若未来决定停止维护或下架，只需提前停止新订阅入口并关闭后续周期续费；已付费用户仍可在当期剩余有效期（最多 ≤ 1 年）内完整使用全本地离线功能，无需面对“终身版才买几个月就停更”的口碑争议。
   - **高性价比克制锚点**：将年卡控制在 **¥48/年（折合 ¥4/月）** 的轻压力价位，既能覆盖苹果开发者年费（$99）、域名与实时服务器成本，又比海外同类动辄 ¥500+/年的产品更贴合东方禅意产品气质。

2. **产品底线**
   - **基础核心永久免费**：过午打卡、日晷罗盘、单次断食计时与补录、饮食/饮水、15 分钟抗饿冲浪、本地 JSON 完整备份恢复、匿名同修排行与结伴 **100% 永久免费**。
   - **零广告骚扰**：严禁接入开屏摇一摇或信息流广告，不破坏静心修行心流与商店口碑。
   - **中国区合规底线**：全部付费严格走 Apple StoreKit 2（IAP），**禁止**放置微信/支付宝收款码或外链打赏页面；不触碰免费文本 UGC 或 AI/AIGC 合规红线。

---

## 二、App Store Connect 商品矩阵与定价设计

> ⚠️ **ID 避坑提醒**：`com.guowu.fasting.pro.lifetime` 曾作为草稿创建后已删除，根据 Apple 规则已删除的 `productId` 无法复用；正式实施时严格使用下表新 ID。  
> ⚠️ **文案长度硬约束**：App Store Connect API 要求每个内购本地化 `description` **≤ 55 字符**（中/英文均需严格校验）。

### 1. 自动续期订阅组（Subscription Group）
- **订阅组名称**：`guowu_pro`（对外展示名：`清修 Pro` / `Guowu Pro`）

| 档位 | Product ID | 周期 | 中国区定价 | 海外参考 | 7天免费试用 | 角色定位 | `zh-Hans` 描述（≤55字） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **月卡** | `com.guowu.fasting.pro.monthly` | 1 个月 | **¥12 / 月** | ~$1.99 / mo | 无（锚定月费基线） | 短期体验 / 价格锚点 | `月度会员：解锁美学皮肤、节气日签、双轨混音与30/90日深析` |
| **年卡** | `com.guowu.fasting.pro.yearly` | 1 年 | **¥48 / 年** | ~$6.99 / yr | **推荐开启（新用户7天试用）** | **转化主力（省 67%）** | `年度会员：解锁全部皮肤日签、混音、深度统计与无限暂停券` |

### 2. 消耗型赞赏（Consumable，不锁定任何功能）
- 定位：「随喜奉茶 / 赞赏作者」，纯自愿支持独立开发与无广告开源初心。

| 档位 | Product ID | 类型 | 中国区定价 | 海外参考 | `zh-Hans` 展示名 | `zh-Hans` 描述（≤55字） |
| --- | --- | --- | --- | --- | --- | --- |
| **一杯清茶** | `com.guowu.fasting.tip.tea6` | `CONSUMABLE` | **¥6** | ~$0.99 | `一杯清茶 · 随喜赞赏` | `请独立开发者喝一杯清茶，支持《过午不食》持续打磨更新。` |
| **一壶好茶** | `com.guowu.fasting.tip.tea18` | `CONSUMABLE` | **¥18** | ~$2.99 | `一壶好茶 · 随喜赞赏` | `请开发者喝一壶好茶，感谢您对清净无广告项目的支持。` |
| **一席茶礼** | `com.guowu.fasting.tip.tea68` | `CONSUMABLE` | **¥68** | ~$9.99 | `一席茶礼 · 慷慨护持` | `诚挚感谢您的慷慨赞赏，助力《过午不食》长久陪伴同修。` |

---

## 三、免费版 vs「清修 Pro」精确功能边界

原则：**“打卡自律与数据主权永久免费；高情绪价值美学、深度复盘与无限容错进 Pro”**。所有 Pro 功能均为**纯本地实现、零边际服务器成本**。

| 功能模块 | 免费版（永久免费） | 清修 Pro（月卡 ¥12 / 年卡 ¥48） |
| --- | --- | --- |
| **每日过午打卡 & 日晷罗盘** | 完整可用（含宽限期 & 每周弹性排班） | 完整可用 |
| **单次断食计时 / 回溯 / 补录** | 完整可用 | 完整可用 |
| **抗饿急救冲浪（15分钟）** | 完整可用（4-4-6 呼吸 + 雨声 + 古钟） | 完整可用 |
| **饮食 / 饮水 / 24节气复食指南** | 完整可用 | 完整可用 |
| **本地 JSON 完整备份与导入** | 完整可用（确保用户随时带走全部数据） | 完整可用 |
| **护航暂停券（保连胜）** | **每月免费 1 次**（1/3/7天任选，足够应急） | **每月无限次**（差旅/生理期/社交随心调养） |
| **东方美学主题皮肤** | 经典「宣纸竹青」& 深夜禅模式 | **额外解锁 3 套**：宋瓷天青、敦煌泥金、水墨清秋（兼容深/浅色） |
| **24 节气日签海报** | 素雅宣纸基础模板 | **4 套限定模板**（素雅宣纸、宋瓷青釉、朱砂泥金、暗夜墨金）+ 名山印章全自由搭配 |
| **打坐白噪音** | 单音轨无损循环（无/雨/潮/虫/鸟） | **双轨自定义混音台**（主音+环境副音叠播 + 独立音量调节 `30%/50%/75%`） |
| **四维身心 & 腰围统计** | 近 **7 日** 均值与断食对比 | **近 30 日 / 90 日** 深度趋势均值与长期身体反馈对比 |
| **未来规划增值** | — | 苹果 iCloud 加密自动同步、iOS 桌面小组件/锁屏实时活动扩展样式 |

> **关键保护机制**：订阅过期后，仅关闭上述 Pro 专属皮肤/长周期视图锁定并平滑回落默认主题，**绝不删除或锁死**用户已记录的任何历史打卡、腰围、身心体感、饮食或导出备份权利。

---

## 四、「随喜奉茶」人性化轻触达与仪式感设计

为避免“埋太深没人看见”与“弹窗骚扰引起反感”，采用 **“情绪感恩峰值轻入口 + 温暖茶印回响”**：

1. **克制触达位置（仅页面内嵌静默文字链接，绝不强弹购买弹窗）**
   - **黄金点 1（夜间克制省钱瞬间）**：在 `HungerRescueModal` 成功熬过 15 分钟冲浪后的完成总结区底部，展示极轻一行提示：*“又安稳守住一次深夜节律。如觉有帮助，可随喜请开发者喝杯清茶 →”*
   - **黄金点 2（连胜成就时刻）**：用户达成 `7 / 21 / 30` 天连续打卡或解锁新里程碑时，卡片底部留轻触入口。
   - **黄金点 3（打坐余韵瞬间）**：`MeditationScreen` 结束敲钟后的平静结算区。
   - **常驻入口**：[SettingsScreen.tsx](file:///usr/local/games/guowubushi/GuowuBushiFasting/src/screens/SettingsScreen.tsx) 我的页面「清修 Pro 与随喜奉茶」专区。
2. **心理回响（不锁功能的荣誉仪式感）**
   - 用户任选 `¥6 / ¥18 / ¥68` 完成奉茶后，弹出素雅感谢茶笺，同时在「我的修行档案」解锁一枚低调的朱砂荣誉小印（例如 **「清茶知音」 / 「同修护持」**），并记录累计奉茶次数。

---

## 五、App Store 审核（Guideline 3.1.1 / 3.1.2）合规清单

1. **订阅页（Paywall Modal）必须同屏包含**：
   - 订阅名称（`清修 Pro`）、明确时长（`1个月` / `1年`）；
   - 由 StoreKit 实时返回的本地化价格（年卡旁可标“约 ¥4/月”）；
   - 清晰的自动续费说明文案：*“确认购买将通过您的 Apple ID 账户扣款；订阅到期前 24 小时会自动续费，可随时前往系统「设置 → Apple ID → 订阅」管理或取消。”*；
   - 显著可点的 **「恢复购买（Restore Purchases）」** 按钮；
   - 可点击的 **《隐私政策》** 与 **《使用条款（EULA）》**（使用苹果标准 EULA 链接 `https://www.apple.com/legal/internet-services/itunes/dev/stdeula/`）。
2. **随喜奉茶页必须明确标注**：
   - *“纯属自愿支持独立开发，不解锁任何隐藏付费功能，核心功能永久免费。”*
3. **提审必传审核资料**：
   - 首次随新版本（如 `v1.0.40`）提交 IAP/订阅审核时，必须同步在 App Store Connect 为 **5 个商品逐一上传审核截图（Review Screenshot）与测试备注（Review Notes）**，且版本提交时需把 IAP/订阅关联到同一待审版本号下（避免出现“Build 过了但内购还在 Developer Action Needed”的漏审情况）。

---

## 六、技术实现架构方案（零第三方 SDK）

### 1. Native iOS StoreKit 2 桥接层
不引入 RevenueCat 等重型第三方包，直接用 Swift 编写精简原生模块：
- `ios/app/GuowuStoreKit.swift`（`@objc(GuowuStoreKit)`）+ `ios/app/GuowuStoreKitBridge.m` + `ios/app/app-Bridging-Header.h`
- 暴露 4 个异步方法 + 1 个后台监听：
  - `fetchProducts(productIds)`：通过 `Product.products(for:)` 拉取实时本地化价格 `displayPrice`、试用优惠 `subscription?.introductoryOffer`；
  - `purchase(productId)`：调用 `product.purchase()`，验签 `VerificationResult.verified`，完成后立即 `await transaction.finish()`；
  - `getCurrentEntitlements()` & `restorePurchases()`：调用 `AppStore.sync()` 并扫描 `Transaction.currentEntitlements`（过滤 `revocationDate != nil`）；
  - **`Transaction.updates` 后台监听 task**：自动感知自动续期成功、家庭共享授权、Ask to Buy 家长审批通过及退款撤销（Refund/Revocation），通过 `RCTEventEmitter` 或下次切回前台静默刷新通知 JS 层实时同步权益状态。

### 2. JS 业务与权益层
- `src/utils/proCatalog.ts`：纯 TS 常量表（产品 ID、降级兜底价格、3 套 Pro 皮肤元数据、4 套日签模板元数据，可在 Node 压测中直接导入）。
- `src/services/iap.ts`：封装 `NativeModules.GuowuStoreKit`、本地状态缓存 `@guowu_pro_state` 与优雅降级（Android/Web 下返回可用性状态，不报错崩溃）。
- `src/theme/colors.ts` & `src/context/AppContext.tsx`：提供 `isProUnlocked`、`isProStoreVisible`、`openProStore()`、`purchaseSubscription()`、`purchaseTeaTip()`、`restorePurchases()`，以及实时切肤 `getThemeColors(scheme, proSkin, isProUnlocked)`。
- `src/components/ProStoreModal.tsx`：全屏东方禅意订阅与奉茶弹窗（年卡默认高亮 + 月卡切换 + 权益清单 + 奉茶 3 档 + 恢复购买 + 条款外链）。

### 3. Android 端平滑兼容策略
- Phase 1 先在 iOS 跑通全套 StoreKit 2；Android 端保留随喜心意展示与全部功能免费使用，隐藏 iOS 专有 `Apple ID 订阅/恢复购买` 按钮，避免在无 Play Billing 环境下点击失效引发差评；待 Google Play 规模起来后再择机接入 Google Play Billing。

### 4. Connect API 自动化辅助脚本规划
在 `.agents/skills/guowubushi-full-release/scripts/` 后续新增脚本时需包含：
- 自动创建 Subscription Group（`POST /v1/subscriptionGroups`）与订阅（`POST /v1/subscriptions`）；
- 创建消耗型内购（`POST /v2/inAppPurchases`）与本地化描述（严格检验 `description.length <= 55`）；
- 匹配 CHN 人民币基准价位 `pricePoints`（¥12 / ¥48 / ¥6 / ¥18 / ¥68）并设置价格表；
- 支持自动上传对应审核截图与版本关联检查。

---

## 七、上线前准备与分阶段执行计划

### 阶段 0：上线前人工检查（仅 1 步需你本人确认）
- 登录 App Store Connect → **「商务（Business）」**：确认 **《付费 App 协议（Paid Apps Agreement）》**、收款银行账户、税务表格均已签妥并显示为 **「有效（Active）」**。

### 阶段 1：`v1.0.40` 全链路开发与沙盒验收（待 `1.0.39` 过审后启动）
1. 通过 Connect API 一键创建 `guowu_pro`（月卡 ¥12 / 年卡 ¥48）与 3 档随喜奉茶（¥6 / ¥18 / ¥68）并完成定价与中英文描述；
2. 落地 Swift StoreKit 2 模块 + Pro 真实权益（皮肤 / 4套日签 / 双轨混音 / 30-90日统计 / 无限暂停券 / 奉茶茶印）；
3. 新增单元测试纳入 `scripts/verify-and-stress.ts`；
4. 使用 **Xcode StoreKit Configuration** 本地测试 + **TestFlight 沙盒账号** 实测月卡/年卡购买、7 天试用、过期回落、恢复购买与奉茶消耗流程；
5. 截取合规审核截图并绑定至 `1.0.40` 一并送审。

### 阶段 2：上线 30 天数据复盘
- 根据实际转化率与反馈评估：是否需要微调年卡/月卡价位、调整 7 天试用文案，或拓展「iCloud 自动备份 / 桌面小组件」进入 Pro。

---

## 八、界面交互与视觉线框设计（Wireframe + 精确文案）

### 1. `ProStoreModal` 页面布局结构（手机与折叠屏通用居中弹窗）

```text
+----------------------------------------------------+
|  [✕]              清修 Pro · 支持与进阶             |
|                                                    |
|  🪷 「核心打卡与数据永久免费，感谢支持无广告清修」     |
|                                                    |
|  +----------------------+  +--------------------+  |
|  | 推荐 · 省 67%        |  |                    |  |
|  | 年度清修 Pro         |  | 月度清修 Pro        |  |
|  | ¥48 / 年             |  | ¥12 / 月           |  |
|  | 折合 ¥4 / 月 · 7天试用|  | 按月灵活随用随停    |  |
|  +----------------------+  +--------------------+  |
|                                                    |
|  [✓ 已解锁 / 订阅含以下 5 项本地专属体验]           |
|  • 🎨 宋瓷天青 / 敦煌泥金 / 水墨清秋东方美学皮肤     |
|  • 🏮 4 套 24 节气限定日签模板 + 全部名山印章        |
|  • 🌧️ 打坐白噪音双轨自定义混音台（独立音量调节）     |
|  • 📊 近 30 日 / 90 日身心体感与腰围深度趋势对比     |
|  • 🛡️ 护航暂停券每月不限次数（免费版每月含 1 次）    |
|                                                    |
|  [         开启 7 天免费试用（后 ¥48/年）         ] |
|  [ 恢复购买 ]                                      |
|                                                    |
|  ─── 🍵 随喜奉茶 · 感谢陪伴（不锁任何功能）───     |
|  +------------+  +------------+  +------------+    |
|  | 🍵 一杯清茶 |  | 🫖 一壶好茶 |  | 🏮 一席茶礼 |    |
|  |    ¥6      |  |    ¥18     |  |    ¥68     |    |
|  +------------+  +------------+  +------------+    |
|                                                    |
|  《隐私政策》 · 《使用条款(EULA)》 · 自动续费说明     |
+----------------------------------------------------+
```

### 2. 5 处功能锁态「克制引导」文案规范（先试看预览，绝不强弹）

| 触发位置 | 交互方式 | 锁定状态温和提示文案（中文 / English） |
| --- | --- | --- |
| **设置 → 东方美学皮肤** | 免费用户点选宋瓷/敦煌/水墨皮肤标签 | 底部提示条 + 打开 Pro 弹窗：`「宋瓷天青」等 3 套东方美学皮肤属于清修 Pro 订阅体验` / `3 Oriental themes are included in Guowu Pro` |
| **首页日签预览 → 风格条** | 点选第 2~4 套海报风格 | 弹窗上方轻提示：`切换「暗夜墨金」等 3 套节气限定日签需清修 Pro` / `Unlock 3 additional Zen poster themes with Pro` |
| **静心打坐 → 双轨环境音** | 主音轨可免费切换；点开「第二环境音叠播」开关 | `白噪音双轨混音台（如雨声 + 古刹虫鸣）为清修 Pro 专属` / `Dual-track ambient sound mixer requires Guowu Pro` |
| **统计页 → 身心状态** | `7日` 默认直接展示；点击 `30日` / `90日` 按钮 | `近 30 / 90 日深度身心与腰围趋势对比为清修 Pro 功能` / `30 & 90-day wellness trends require Guowu Pro` |
| **日晷罗盘 → 护航暂停券** | 本月第 1 次点击免费直接激活；第 2 次以上触发 | 温和弹窗说明：`本月免费护航暂停券已使用 1 次，升级清修 Pro 可每月不限次数守护连胜` |

### 3. 「随喜奉茶」轻触达文案与「感谢茶笺」仪式感

- **轻触达入口文字**（只在卡片底部放安静的一行灰字/淡金字链接）：
  1. 抗饿冲浪完成总结页底部：`“又平稳守住一次夜间节律。若《过午不食》帮到了你，欢迎随喜奉茶 →”`
  2. 连胜达成 7 / 21 / 30 天纪念提示下方：`“自律省下的每一餐都在回馈身体。支持无广告独立开发 · 随喜奉茶 →”`
  3. 打坐古钟敲响完成页底部：`“静坐圆满，愿今日心安身轻。请作者喝杯清茶 →”`
- **感谢茶笺弹窗**（消耗型赞赏支付成功后立刻展示）：
  - 标题：`🍵 感恩奉茶`
  - 正文：`已收到你的「一杯清茶 / 一壶好茶 / 一席茶礼」心意。所有核心功能永远免费且绝无广告，这枚「清茶知音」荣誉小印已在你的修行档案亮起。`
  - 成就小印：在「我的修行档案」右上角显示一枚 `🍵 清茶知音` 朱砂小印（累计赞赏次数记录在本地，可于设置页自愿保留）。

---

## 九、法务与契约文案模板（零心理负债 + 优雅停更退路）

> 以下文案兼顾 Apple Guideline 3.1.2 强制要求与“不做终身承诺”的契约保护，可直接复制用于 `ProStoreModal` 与《隐私/条款页》。

### 1. 中文版《订阅与服务说明》（直接展示在购买页底部可滚动区域）
> **清修 Pro 自动续期订阅说明**
> - **服务范围与周期**：清修 Pro 按 **1 个月（¥12/月）** 或 **1 年（¥48/年）** 周期提供当前版本的本地进阶功能使用权，**不包含且不承诺“终身买断”或永久云端服务**。
> - **扣款与续期**：确认订阅（或免费试用结束前）将通过您的 Apple ID 账户扣款。订阅期结束前 24 小时内系统将自动按当期价格续费。
> - **取消方式**：可随时在 iPhone「设置 → Apple ID → 订阅」中关闭自动续费（需至少在当前周期结束前 24 小时操作），取消后在当前已付费周期结束前仍可正常使用 Pro 体验。
> - **停更或下架处理**：若未来本应用停止版本维护或从商店下架，我们将提前关闭新订阅与后续周期自动续期，您在已付费当期内的所有本地 Pro 体验及完整个人数据导出权不受任何影响，随时可降级为免费版并保留全部历史记录。

### 2. English Subscription Notice（For Global Regions）
> **Guowu Pro Auto-Renewable Subscription Terms**
> - Subscription unlocks current local Pro features for the selected billing period (**1 Month** or **1 Year**) with no lifetime guarantee or perpetual server obligation.
> - Payment is charged to your Apple ID account at confirmation (or after any 7-day free trial). Subscription renews automatically unless cancelled at least 24 hours before the end of the current period.
> - Manage or cancel anytime in iPhone **Settings → Apple ID → Subscriptions**. If the app is discontinued in the future, auto-renewal will be stopped and your paid period + full local data remain usable and exportable.

### 3. 《随喜奉茶说明》
> - 「随喜奉茶」为纯自愿赞赏行为，不锁定亦不解锁任何软件功能；核心功能始终向所有用户免费开放。消耗型赞赏付款与退款均由 Apple App Store 按其统一政策处理。

---

## 十、App Store Connect 字段与提审资料速查表

> 严格控制所有 `description ≤ 55` 字符，避免触发 Connect API `ENTITY_ERROR.ATTRIBUTE.INVALID.TOO_LONG`。

| Product ID | 类型 | zh-Hans 名称 | zh-Hans 简介（实测字数） | en-US Name | en-US Description（实测字数） | 基准价(CHN) |
| --- | --- | --- | --- | --- | --- | --- |
| `com.guowu.fasting.pro.monthly` | Auto-Renewable | `清修 Pro 月卡` | `月度会员：解锁美学皮肤、节气日签与双轨混音。`（22字） | `Guowu Pro Monthly` | `Monthly access to skins, posters & sound mixer.`（47 chars） | `¥12` |
| `com.guowu.fasting.pro.yearly` | Auto-Renewable | `清修 Pro 年卡` | `年度会员：解锁全部皮肤日签、深析与无限暂停券。`（23字） | `Guowu Pro Yearly` | `Yearly access to all Pro themes, stats & pass.`（46 chars） | `¥48` |
| `com.guowu.fasting.tip.tea6` | Consumable | `一杯清茶 · 随喜赞赏` | `请独立开发者喝一杯清茶，支持《过午不食》更新。`（23字） | `Cup of Tea Tip` | `Buy the indie developer a cup of tea.`（37 chars） | `¥6` |
| `com.guowu.fasting.tip.tea18` | Consumable | `一壶好茶 · 随喜赞赏` | `请开发者喝一壶好茶，支持清净无广告开源项目。`（22字） | `Pot of Tea Tip` | `Treat the developer to a pot of tea.`（36 chars） | `¥18` |
| `com.guowu.fasting.tip.tea68` | Consumable | `一席茶礼 · 慷慨护持` | `诚挚感谢您的慷慨赞赏，助力《过午不食》长久陪伴。`（24字） | `Tea Ceremony Gift` | `Generous supporter tip for Guowu Fasting.`（41 chars） | `¥68` |

### 审核截图与审核备注准备规范
1. **审核截图（每个商品必须上传 1 张）**：
   - 使用连接好的 iPhone 真机或模拟器打开 `ProStoreModal` 完整界面截图（推荐 iPhone 6.7"/6.9" 尺寸，确保价格、周期、恢复购买按钮、自动续费条款清晰可见）。
2. **Review Notes（附带审核说明）**：
   - 订阅组注明：*“Core fasting tracker, timers, and data backup are 100% free. Subscription unlocks local themes, dual-track ambient sound mixer, 30/90-day charts, and unlimited Pause Pass. Consumable tea tips are purely voluntary donations without gating any feature.”*

---

## 十一、StoreKit 2 异常与边界 QA 验收用例表

| # | 测试场景 | 验证操作（StoreKit Config / TestFlight 沙盒） | 预期验收结果 |
| --- | --- | --- | --- |
| 1 | 正常购买月卡 / 年卡 | 点击订阅并完成 Face ID / 沙盒确认 | 返回 `purchased`，`await transaction.finish()` 完成，界面即刻解锁 Pro 皮肤与 30/90 日统计 |
| 2 | 7 天免费试用购买 | 新沙盒账号点击年卡 7 天试用 | StoreKit 面板正确显示前 7 天 ¥0、之后 ¥48/年，完成后 `isProUnlocked === true` |
| 3 | 用户主动取消购买 | 弹出 Apple Pay 确认框后点取消 | 静默返回 `cancelled`，**不**弹错误报错框干扰情绪 |
| 4 | 到期未续费平滑回落 | 沙盒订阅过期后冷启动 App | `Transaction.currentEntitlements` 不再返回有效订阅；自动切回默认皮肤与 7 日统计，**历史数据与 JSON 备份 100% 完好** |
| 5 | 退款撤销（Revocation） | StoreKit 本地测试退款或在沙盒触发 Refund | `revocationDate != nil` 被过滤，`Transaction.updates` 或下次启动立即回收 Pro 状态 |
| 6 | 换机 / 重装恢复购买 | 删除重装 App 后点击「恢复购买」 | 调用 `AppStore.sync()` 并重新扫描 `currentEntitlements`，立即恢复有效订阅状态；无有效订阅时提示清晰 |
| 7 | 断网离线使用 | 关闭 Wi-Fi 与蜂窝后打开已订阅的 App | 读取本地缓存并结合设备离线验签，Pro 皮肤/混音/统计在飞行模式下照常可用 |
| 8 | 随喜奉茶连续点击 | 连买两次 ¥6 清茶或取消一次 | 两次均正常消耗入账，`teaTipsCount` 精准 +1；取消时不增加计数、不弹错误 |
