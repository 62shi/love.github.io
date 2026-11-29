# 🤍 字卡 · 传讯　v28

纯静态、无后端、无第三方接口、无 API Key、不联网取内容的传讯字卡网站。**TA 说出的每一句、发的每一张图，只能从本机 `cards / emoji / sticker / media` 等已保存库里按 `id` 整条取出**；不拼接、不截词重组、不模板填充、不随机造字。数据只存在这台设备的 `localStorage`（配置/索引）与 `IndexedDB`（图片/语音等大文件）。

> 部署、公网链接、下载页由人工完成，本仓库不含任何编造的 URL。

---

## 1 · 交付文件清单

| 文件 | 说明 |
| --- | --- |
| `index.html` | 唯一入口；CSP 硬约束（`connect-src 'none'`、`script-src 'self'`）；12 个 js/css 资源 URL 全部带 `?v=28` |
| `css/app.css` | ins / 小红书风：奶油底、大圆角、细描边、柔和阴影、克制动效 |
| `css/themes.css` | 日夜五态（日间 / 夜间 / 傍晚 / 黄昏 / 雨天）全站统一变量；色调叠加在背景图之上，不替换背景图 |
| `js/core.js` | 闭包内 `state`、`sessionKey` 双保险、`openSession` 顺序、`teardown` 六件事、scoped 定时器、导航栈、FAB、事件委托、IndexedDB、导出/导入 |
| `js/seed.js` | 默认值表、本地库、整条抽取引擎 `A.pick / A.taSay`、内置字体、组件清单 |
| `js/consent.js` | 同意引擎状态机（`pending → approved\|rejected\|auto_approved\|expired → decided`）、0.6 矩阵 |
| `js/home.js` | 主页 1/2、顶部三块、8 格网格、五态、情话 / 心情 / 经期 / 在一起的日子、主页未读 |
| `js/chat.js` | 联系人、私聊、群聊、`ᕑᗢᓫ` 八宫格、禁言、主动消息补投、消息类型 |
| `js/moments.js` | 朋友圈：全局一份、三视图、整条抽取、三方互通、软删、可移动 ← / ＋ |
| `js/extras.js` | 游戏、音乐 / 一起听、信箱、钱包、决定、分享、转账红包、重要日、心情手账、消息统计、悬浮播放器 |
| `js/settings.js` | 设置重排、统一形态八要素、默认值表、数据管理、字体、气泡 CSS 白名单、昵称头像库、回应 / 内容库 |
| `js/selftest.js` | 6 条不串台自检 + 无 AI 自检 + 0.3 验收，页面内可运行 |
| `js/app.js` | 启动装配；`?selftest=1` / `?check=1` 为交付前体检钩子 |
| `preview.html` | 六界面整体风格预览页（本地静态） |
| `assets/preview.png` | 整体风格与功能预览图 |
| `README.md` | 本文件 |
| `字卡网站-v28.zip` | 完整打包，zip 内版本与上述一致 |

## 2 · 部署（人工完成）

1. 把本目录所有文件（或解压 `字卡网站-v28.zip`）上传到一个 GitHub 仓库，保持 `css/`、`js/`、`assets/` 目录结构。
2. 仓库 **Settings → Pages → Build and deployment → Deploy from a branch → main / root → Save**。
3. 入口网址模板（占位符请替换为自己的）：`https://<用户名>.github.io/<仓库名>/?app=1&v=28`
   - 网址末尾带 `&v=28`；每个 js/css 资源 URL 都单独带 `?v=28`（不只加在网址末尾）。
4. 可用 `?panel=xxx&v=28` 直接打开某个全屏面板（`home / chat / moments / grid / settings / game / music / wallet / mailbox / diary / anniversary / stats / selftest` 等）；`preview.html` 一次预览六个界面。

## 3 · 0.1 无 AI：可验收的工程约束

| 约束 | 落地方式 | 自检结果 |
| --- | --- | --- |
| 无 `fetch(` / XHR / WebSocket / 生成式接口 | `index.html` CSP：`connect-src 'none'`、`script-src 'self'`、`object-src 'none'`、`base-uri 'none'`；源码扫描 0 处 | ✅ |
| `Math.random()` 只抽索引 / 掷概率 | 全站仅 `core.js` 的 `A.randomIndex(n)`、`A.chance(p)` 两处（另有 `uid` 用 `randomIndex`） | ✅ |
| TA 的每句话整条按 id 取出 | 唯一出口 `A.taSay(key)` → `A.pick(kind,cid)` → `text = rec.text`，同时写入 `source:{lib,id,text}` | ✅ 100/100 条命中库原文 |
| 点「来源」可见 | 消息气泡下「来源」→ 显示所属库、记录 id、原文；朋友圈 / 信箱同样可查 | ✅ |
| 库为空明确提示 | 「暂无可用字卡，请先添加」，不编一句 | ✅ |
| 跨域取内容请求 | `performance.getEntriesByType('resource')` 统计 | ✅ 0 条 |

## 4 · 0.2 不串台：强制数据模型（键名照抄）

```
state.active   = { type:'private'|'group'|'none', cid, gid, key:'p:<cid>'|'g:<gid>' }
state.contacts : { [cid]: Contact }        state.groups : { [gid]: Group }
state.threads  : { private:{ [cid]: Message[] }, group:{ [gid]: Message[] } }
state.ui       : { [sessionKey]: { draft, scrollTop, unread, countdowns[], consentQueue[] } }
Message        = { id, ownerKey, senderId, type, text, timestamp, ... }   // ownerKey 必填
sessionKey     = type==='private' ? 'p:'+cid : 'g:'+gid
```

存储键一律带 owner：`thread:p:<cid>` / `thread:g:<gid>` / `ui:<sessionKey>` / `consent:<sessionKey>` / `p:<cid>`（联系人私有字段）/ `g:<gid>` / `global.*`（共用库，每条带 `scope` 与 `visibleTo[]`）。**无单个 `messages` 大 key，消息数组不挂 `window`，`state` 完全在闭包内**。

- 写入前 `msg.ownerKey === key` 校验，不匹配拒绝并报错；渲染前再 `filter(m => m.ownerKey === key)`。
- `openSession` 顺序固定：`teardown(oldKey)` → 设 `active` → `loadUI(newKey)` → `renderThread(newKey)`。
- `teardown` 六件事：清该 key 定时器 / 放弃未完成回调 / 草稿存 `ui[key].draft`（含 caret）/ 清空输入框 / 清该 key 未读角标 / 解绑旧监听（全局改用带 `data-key` 的事件委托）。
- 所有异步回调捕获 `sessionKey`，执行时 `if (key !== state.active.key) { 只落库 + 累加未读，绝不改当前 DOM }`。
- 群系统消息 `ownerKey='g:<gid>'`，永不写入任何私聊线程。
- 朋友圈内容全局一份 `global.moments[]`，每条带 `authorId + momentId`；点赞 / 评论 / 回复带 `momentId`。

## 5 · 0.4 用到的默认值表（48 项，全部可在设置里改）

「来源 = 规格」表示这版规格已定死的值；「来源 = 本次」表示规格未定、由本次设定并报备的值。**没有自行拍板后不报的数值。**

| 设置项 | 键 | 默认值 | 控件 | 生效范围 | 来源 |
| --- | --- | --- | --- | --- | --- |
| 默认停主页 | `homePage` | 1 | select | 全局 | 规格 |
| 组件缩放 | `widgetScale` | 0.92 | range | 全局 | 规格 |
| 组件圆角 | `widgetRadius` | 18px | range | 全局 | 规格 |
| 组件间距 | `widgetGap` | 12px | range | 全局 | 规格 |
| 组件透明度 | `widgetOpacity` | 1 | range | 全局 | 规格 |
| 主页文字大小 | `widgetFontSize` | 14px | range | 全局 | 规格 |
| 组件文字缩放 | `widgetFontScale` | 1 | range | 全局 | 规格 |
| 主页文字颜色 | `widgetFontColor` | （空） | color | 全局 | 规格 |
| 整体相对参考图下移 | `widgetOffsetY` | 16px | range | 全局 | 规格 |
| 顶部三块高度 | `trioHeight` | 112px | range | 全局 | 本次 |
| 日夜五态 | `dayNight` | day | select | 全局 | 规格 |
| 全站字体 | `fontFamily` | system | select | 全局 | 规格 |
| 情话来源小字比例 | `quoteSourceRatio` | 0.6 | range | 全局 | 规格 |
| 经期周期 | `periodCycle` | 28天 | range | 全局 | 规格 |
| 同意限时 | `consentLimitMin` | 6分钟 | range | 全局 | 规格 |
| 禁言最长时长 | `muteMaxMin` | 30分钟 | range | 全局 | 规格 |
| 解除申请冷却 | `muteCooldownSec` | 30秒 | range | 全局 | 规格 |
| 头像连发间隔 | `avatarGapSec` | 60秒 | range | 全局 | 规格 |
| 始终显示头像 | `alwaysShowAvatar` | 0 | switch | 全局 | 规格 |
| 回前台单次补投上限 | `proactiveMax` | 20条 | range | 全局 | 规格 |
| 模拟离开时长 | `proactiveWindowMin` | 10分钟 | range | 全局 | 本次 |
| 主动消息概率 | `proactiveChance` | 0.35 | range | 全局 | 本次 |
| 回信最短延迟 | `mailDelayMinH` | 10小时 | range | 全局 | 规格 |
| 回信最长延迟 | `mailDelayMaxH` | 24小时 | range | 全局 | 规格 |
| 回信最少句数 | `mailSentencesMin` | 8句 | range | 全局 | 规格 |
| 回信最多句数 | `mailSentencesMax` | 12句 | range | 全局 | 规格 |
| 回来单次最多补信 | `mailMaxPerReturn` | 3封 | range | 全局 | 规格 |
| 语音时长上限 | `voiceMaxSec` | 60秒 | range | 全局 | 规格 |
| 输入框距底部距离 | `inputBottomGap` | 10px | range | 全局 | 规格 |
| 输入框高度 | `inputHeight` | 40px | range | 全局 | 本次 |
| 金额下限 | `transferMin` | 0.01¥ | range | 全局 | 规格 |
| 金额上限 | `transferMax` | 99999¥ | range | 全局 | 规格 |
| 群成员上限 | `groupMemberMax` | 20人 | range | 全局 | 规格 |
| 悬浮音乐播放器 | `musicFloating` | 1 | switch | 全局 | 规格 |
| 通知权限 | `notifyPerm` | default | select | 全局 | 规格 |
| 未读框长度系数 | `unreadBoxScale` | 1 | range | 全局 | 本次 |
| 同意队列容量 | `consentQueueMax` | 20条 | range | 全局 | 本次 |
| 朋友圈按版本号增量重绘 | `momentsVersionCheck` | 1 | switch | 全局 | 规格 |
| 自定义气泡 CSS | `bubbleCss` | （空） | textarea | 全局 | 规格 |
| 朋友圈默认视图 | `momentsView` | all | select | 全局 | 本次 |
| 八宫格 ← 语义 | `gridBack` | prev | select | 全局 | 规格 |
| 切后台暂停一起听计时 | `musicAutoPause` | 1 | switch | 全局 | 规格 |
| 消息搜索范围 | `searchScope` | current | select | 全局 | 规格 |
| 主题主色 | `themeAccent` | （空）= 默认粉 #EE7A93 | color | 全局 | 本次 |
| 主页背景（两页各自可换） | `bgHome` | （空） | list | 全局 | 本次 |
| 聊天背景 | `bgChat` | （空） | list | 全局 | 本次 |
| 群聊背景 | `bgGroup` | （空） | list | 按群 | 本次 |
| 私聊背景 | `chatBg` | （空） | list | 按联系人 | 本次 |

其余非数值默认：起始日 = 首次使用日（本地 00:00）；距离占位 =「距离」；状态 =「在线」；情话 / 心情空态 =「还没选 / 未设置」；货币符号 = ¥；昵称库 / 头像库 / 朋友圈 = 新建联系人时各自一份空库；日夜默认日间。

## 6 · 交付前自检结果（真实运行，非声明）

以无头 Chromium 加载 `index.html?app=1&selftest=1&v=28` 实跑，结果 `9/9 通过`；另以 `?check=1` 逐个渲染 **27 个面板，0 异常**。站内「设置 → 交付自检」可随时重跑，结果落盘。

| # | 操作 | 期望 | 结果 |
| --- | --- | --- | --- |
| 1 | 建 A、B；A 发「苹果」，B 发「香蕉」；点 B | 只显示香蕉；刷新仍是；再点 A 只显示苹果 | ✅ B=[香蕉]，落盘 1 条，A=[苹果] |
| 2 | 群里发一条，回任意私聊 | 私聊看不到，也不出现群系统消息 | ✅ 私聊均带 `p:` ownerKey，跨会话写入被拒 |
| 3 | 在 A 发起同意申请，立刻切到 B | B 不显示倒计时/待同意；超时结果只落 A | ✅ B 待同意=false，A 结果=true，B 结果=false |
| 4 | 在 A 禁言，切到 B 再切回 | B 无禁言标识；回 A 倒计时按剩余时间接着走 | ✅ `endsAt` 未重置，剩余 1分59秒 |
| 5 | A 输入框打到一半切 B 再切回 | B 输入框空；A 草稿与光标位置不变 | ✅ B 空，A 草稿「打到一半」caret=4 |
| 6 | 删除联系人 A | B 的会话/统计/主页情话/朋友圈不出现 A；A 数据进回收站 | ✅ 槽位置空、动态软删、统计有效会话不含 A |
| 7 | 随机发 100 条消息 | 每条都能在本地库里查到原文 id | ✅ 100/100 命中，跨域请求 0 条 |
| 8 | 清空字卡库后再让 TA 说 | 明确提示，不编一句 | ✅ 返回 null，只显示「暂无可用字卡，请先添加」 |
| 9 | 0.3 落盘检查 | 键名带 owner、无 `messages` 大 key、刷新仍在 | ✅ 会话键均带 `p:/g:` 前缀 |

源码级检查：全站 `fetch(` / `XMLHttpRequest` / `WebSocket` / `EventSource` / 生成式接口 **0 处**；`Math.random` 仅 `core.js` 两处；12 个 js/css 资源 URL 全部 `?v=28`。

## 7 · 0.3 逐项验收（可复述操作）

| 功能 | 操作 | 可见结果 / 落盘 / 刷新仍在 / 空态提示 |
| --- | --- | --- |
| 两个主页 | 左右滑动 → 圆点第 2 个亮 → 刷新 | 停原页；`global.homePage` |
| 组件规格 | 设置 → 组件与主页 → 拖任一滑块 | 实时预览立即变化；`global.widget*`；刷新保留 |
| 今日情话 | 主页小工具 → 添加情话 → 让他们选 | 显示原文 + 60% 来源小字；库空提示「暂无可用」 |
| 日夜五态 | 设置 → 日夜 → 点任一款 | 主页 / 聊天 / 朋友圈 / 设置颜色一起变 |
| 字体 | 设置 → 背景字体 → 选字体 / 上传照片 | 全站文字同变；照片给出「取主色 → 推荐一款」记录 |
| 私聊 | 聊天 → 点第 2 位 → 发消息 | 只显示该会话消息；草稿按会话独立 |
| 私聊禁言 | 主页 2 → 禁言 → 私聊 → 禁言 | 倒计时标识只在该私聊、可移动、每秒刷新；切走不串 |
| 八宫格 | 聊天页「发送图片」左边 `ᕑᗢᓫ` | 8 项一致；可移动 ← 回到进入前会话 |
| 群聊 | 群聊 → 新建 → 拉人 / 改群名 | 结果以群系统消息出现在该群，私聊看不到 |
| 删群 | 群设置 → ① 直接删 / ② 等同意 | 二次确认；软删进回收站；主页【群名】未读清理 |
| 朋友圈 | 主页 / 八宫格 → 朋友圈 → 点可移动 ← | 直接回主页 1，第一个圆点亮；＋ 发表后刷新仍在 |
| 转账 / 红包 | 八宫格 → 转账 → 填金额 | 钱包立刻多一条流水；未领取不计入；金额非法红字提示 |
| 决定 | 八宫格 → 决定 → 不给选项 → 梦角填好 | 回答从回应库整条取一条并标注来源，回到发起会话 |
| 游戏 | 游戏 → 粘贴链接邀请 → 结束并记分 | 玩过游戏多一条、游戏时长累加、刷新仍在 |
| 音乐 | 音乐 → 粘贴平台分享页 / `.mp3` 直链 | 前者提示「请用直链」；后者立刻能播、可加入歌单 |
| 信箱 | 信箱 → 模拟过了一天 | 收到回信，每句点「来源」都能查到库里原文 id |
| 消息统计 | 设置 → 消息统计 → 切「全部会话」 | 结果按会话分组标注，不混排；无词云 |
| 数据管理 | 设置 → 数据管理 → 导出 / 导入 | 确认 + 结果提示（成功 / 失败条数）；导入前自动备份；删除二次确认 |
| 气泡 CSS | 输入 `<script>` 或 `@import` | 红色提示并拒绝保存；合法 CSS 即时预览 |

## 8 · 导航 / 返回语义（0.7 · 0.11）

统一 `navStack[]`，每个全屏面板带 `backTarget`；接管 `popstate`（浏览器 / 安卓物理返回键）；多层弹层一次退一层。

| 语义 | 行为 |
| --- | --- |
| 朋友圈可移动 ← | **回主页 1**（`scrollLeft=0` + 第一个圆点亮，不掉回八宫格） |
| 八宫格可移动 ← | 返回上一层（进入前的那个会话） |
| 群聊可移动 ← | 退出直接回主页 1 并重置分页；无「退出群聊」按钮 |
| 其余面板 ← | 返回上一层；固定 ← 保持不受影响 |
| FAB | 位置存相对屏幕比例 + 边界钳制；`touch-action:none` + 点击兜底 |

## 9 · 版本与资源（0.9）

`index.html` 中 12 个资源 URL：`css/app.css?v=28`、`css/themes.css?v=28`、`js/core.js?v=28`、`js/seed.js?v=28`、`js/consent.js?v=28`、`js/home.js?v=28`、`js/chat.js?v=28`、`js/moments.js?v=28`、`js/extras.js?v=28`、`js/settings.js?v=28`、`js/selftest.js?v=28`、`js/app.js?v=28`。zip 内版本一致；入口网址末尾 `&v=28`。

## 10 · 明确降级 / 未实现（不留死按钮）

- **视频通话**：纯静态做不到真实音视频传输，仅界面占位，点了给明确提示。
- **不实现**：按功能占用面板、单独导出某一类数据、导入进度条、词云、测试功能、「高级功能」分类、抉择 / 运势·占卜、重新放手引导、声明与致谢、批量发送、一起听独立第二套数据、自动记分、「我的账号 / 他的账号」。
- **可选优化项默认都不加**：已读、正在输入、长按菜单、Story 心情环、九宫格配图、组件拖动排序、月度统计、三套配色、减少动效。（引用回复、撤回、搜索作为规格 2 / 10 章已定功能已实现。）
- **字体上传**：只做「取主色 → 从内置字体里推荐最接近一款」并生成记录，不承诺造字库。
- **分享**：不自动抓封面、不嵌入网页；打不开时显示纯文字卡片。
- **音频 / 分享链接**：由用户手动粘贴；站点自身不发起任何请求。

## 11 · 时间与前台规则（0.5）

时间戳一律 `Date.now()` 绝对毫秒；定时器存 `endsAt`，回前台按 `endsAt - now` 补算，切后台不重复触发、不丢事件；「已用时」= `now - startedAt`，「倒计时」= `max(0, endsAt - now)`；天数按本地 00:00；一起听 / 游戏时长只累计前台可见期间，暂停不计。
