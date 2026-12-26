# 版本记录

版本策略：插件版本与 DSH 客户端版本绑定。`package.json.engines.dsh` 是唯一硬门槛：
DSH profile 启动预检会在客户端加载前禁用不满足范围的行（预发布版也参与匹配）。
上界只用于拦截**下一个大版本**（当前为 `<0.5.0-0`），同一 0.4 线的后续 DSH 预发布版和补丁版
不会被挡，避免每次 DSH 小更新都要求插件同步发版；只有大版本存在明确破坏性变更时才收紧
或调整上界。旧的 DSH 用户继续装旧的插件版本，不追求“一个版本通吃”。注意：npm 已发布的
manifest 不可改写——0.3.6 / 0.3.7 发布时上界为 `<0.5.0-0`，无法追溯给旧版本写入更窄上限；
其中 0.3.7 未包含 alpha.2 布局类名，DSH 0.4.0-alpha.2 用户需升级到 0.3.8。

| 插件版本 | DSH 范围 | 状态 |
|---|---|---|
| 0.3.8 | `>=0.3.0-rc.1 <0.5.0-0` | 2026-12-26 适配 DSH 0.4.0-alpha.2（全屏补偿双布局类名、Markdown 复制与并发加固）；已发布 npm / 已推送 GitHub（tag v0.3.8） |
| 0.3.7 | `>=0.3.0-rc.1 <0.5.0-0` | 2026-12-25 修复 0.3.6 隐藏上边栏默认快捷键丢失（已发布 npm / GitHub，tag v0.3.7；范围不可追溯修改） |
| 0.3.6 | `>=0.3.0-rc.1 <0.5.0-0` | 2026-12-25 适配 DSH 0.4.0-alpha.1（已发布 npm / 已推送 GitHub，tag v0.3.6；范围不可追溯修改） |
| 0.3.5 | `>=0.3.0-rc.1 <0.4.0-0` | 2026-12-12 已发布 |
| 0.3.4 | `>=0.2.2-rc.2 <0.2.3` | 2026-11-12 已发布；0.2.2 用户继续使用 |
| 0.3.3 / 0.3.2 | DSH 0.2.2-rc.1 / rc.2 | 已发布 |
| 0.3.0 / 0.3.1 | DSH 0.2.2-rc.1 | 已发布 |
| 0.2.0 – 0.2.7 | DSH 0.2.2 早期 | 已发布，保留 tag |

## 0.3.8（2026-12-26 适配 DSH 0.4.0-alpha.2）

- `engines.dsh` 保持 `>=0.3.0-rc.1 <0.5.0-0`：放行 DSH 0.3.x 与 0.4.x 全系（含 0.4.0-alpha.1、
  0.4.0-alpha.2 及同一 0.4 线的后续预发布/补丁版本）；上界只挡下一个大版本 0.5，不因 DSH 小版本
  更新而拒绝加载。已发布的 0.3.6 / 0.3.7 manifest 不可改写，无法追溯给它们写入更窄上限。
- 不同 DSH 0.4.0-alpha.2 构建的 ui-layout CSS Module 哈希不一致：桌面安装包（构建早于
  npm 重新打包）仍是 `mP3x-q_*`，npm 0.4.0-alpha.2 客户端包为 `pI_x6G_*`。全屏补偿样式
  `FS_CSS` 对 frame / frame::before / centerCol / sidebarCol / handle 同时覆盖两套类名，
  兼容 0.3.x、0.4.0-alpha.1、0.4.0-alpha.2 的桌面构建与 npm 包。
- 修复 alpha.2 主题 token 兼容细节：行距倍率现同时覆盖带 fallback 的表格/小字简写
  （如 `calc(22px + var(--dsh-content-font-delta-secondary,0px))`）与独立的 `*-line-height`
  token，此前 alpha.2 表格行高不会随行距设置缩放；同步修正 README 的 Web 默认快捷键说明。
- 修复复制为 Markdown 对 alpha.2 宽松任务列表（checkbox 在首段 `<p>` 内）丢 `[x]/[ ]` 状态：
  克隆时把 checkbox 提到 li 首子节点并展开首段内联内容，紧凑/宽松列表输出一致；含真实换行
  文本节点的宽松列表也保留同项 `[x]/[ ]` 与文本。
- 通读 alpha.2 Markdown 渲染源码（`@deepseek-ai/dsh-client-ui-primitives`）后补齐复制还原：
  - 行内代码里的 HTTP URL（渲染为 `<code><a href><svg/></a></code>`）只输出纯 `` `https://…` ``，
    不再产生反引号内嵌套 `[url](url)`；行内代码忽略链接图标 SVG / `aria-hidden` 节点。
  - 文件链接按钮（`<button class=…_fileLink>`，无 `href`）与图片（本地路径被改写为
    `dsh-app://…/api/file?…`、加载失败或降级的 `span` 只显示 alt）通过官方 DOM 节点元数据
    `Symbol(dsh.markdownNodeMeta)` 还原为 `[文本](原路径#行号)` / `![alt](原地址)`；克隆前把
    元数据暂存到临时属性、同步恢复，元数据缺失时回退 DOM 属性，图片部分选区按整图处理。
  - 围栏代码优先使用官方围栏元数据原始语言（如 `c++`，不被横幅小写截断值覆盖）；
    `<br>` + 换行文本输出标准硬换行，不增加空行。
- 并发 / 生命周期加固：
  - 全屏：请求挂起期间取消（迟到成功自动补退出）、退出挂起期间再点进入（退出完成后按最新
    意图补进）、卸载后迟到成功自动退出、卸载后迟到拒绝不再告警或改写已拆除 DOM；相关
    回调统一按请求代号/生命周期收尾。
  - 复制为 Markdown：选区动作在剪贴板写入在途忽略重复点击；写入完成后若选区已变化则不误清
    新选区、不关闭胶囊，插件已停用/重挂则不操作旧胶囊；动作与快捷键共享在途写入保护。
  - 官方宽度手柄松手提交的 0ms 定时器在重新按下/取消/卸载时清理，避免迟到回调干扰新拖动。
- 对照 alpha.2 实际客户端包与桌面安装包核对其余接口一致：宽度三变量/手柄/变体、composer seat、
  `header[data-window-drag] > [data-conversation-header-leading]`、chat/text-interaction
  锚点、代码块横幅与 language span、KaTeX annotation、selection-actions owner props、
  theme/locale/slots/settings order、sessions.list 快照订阅、shortcuts 校验与官方默认键位。
- 真机 0.4.0-alpha.2 复核：用户桌面主窗口 Aa 正常；同版本隔离桌面实例/无窗口 Web 实例插件页
  显示 Happy Reader 0.3.8「运行中」；无窗口 host + headless 页面验证隐藏输入框/上边栏、字号同步、
  宽度扩展与自动还原、全屏补偿计算值（`mP3x-q_*` 与 `pI_x6G_*` 两套）通过；codex alpha.26、
  workbuddy 5.43.5、qoder 0.7.0、archify 1.2.0 宿主组件均 active，设置页 Qoder / WorkBuddy /
  Codex Connect 分区正常渲染。
- 测试：sim 144 项（含全屏并发 4 项）、真引擎 40 项（E4b/E4c 并发复制，fail=0）、jsdom 79 项全绿。
- 发布：已发布 npm `dsh-happy-reader@0.3.8`（latest，shasum `6a3419b8…`，包内 client sha256 `4c0dffb8…`），
  推送 GitHub `main` 与 tag `v0.3.8`；已在 npm deprecate 0.3.6 / 0.3.7 提示升级到 0.3.8。

## 0.3.7（2026-12-25 修复快捷键冲突）

- 修复 0.3.6 桌面端“隐藏上边栏”默认快捷键丢失：0.3.6 为三个命令都补了
  `web:macos` / `web:windows` 默认键位，其中 `KeyT + primary+alt` 与官方
  `browser.new`（新建浏览器标签）的 Web 默认键位重叠。官方 `shortcuts.register`
  会同时校验所有 `runtime:platform` 的默认键位，冲突时整条注册抛错并回退到
  `defaults: {}`，把桌面端默认键位一并清掉了。
- 修复：`happyReader.hideTop` 不再声明 Web 默认键位（桌面三端仍为 `Ctrl/⌘+Alt+T`）；
  `hideComposer`（`KeyI`）与 `copyMarkdown`（`KeyM`）保留 Web 默认（与官方现有
  默认键位无冲突；`web:linux` 按平台规则省略即不绑定）。
- 冲突回退加固：整组默认键位注册失败时，先仅保留当前运行端（存在 `data-platform`
  为 desktop，否则 web）的默认键位重试，仍失败才退回未绑定，避免其它运行端的冲突
  拖累当前端桌面快捷键。
- sim 新增两条断言（隐藏上边栏不声明 Web 默认 / 跨运行端冲突时保留当前端默认），共 140 项。

## 0.3.6（2026-12-24 适配 DSH 0.4.0-alpha.1）

- `engines.dsh` 放宽为 `>=0.3.0-rc.1 <0.5.0-0`：同一份客户端兼容 DSH 0.3.0-rc.1+
  与 0.4.0-alpha.1+（DSH 0.4 的 profile 预检要求显式范围，`<0.4.0-0` 会直接拒绝加载）。
- 对照 0.4 升级指南逐项核对：插件没有使用 `remote.*` / `connection.authentication` /
  `uiSession.sessionStatus` 等关联服务点键，没有 `ctx.on/once` 第三参布尔值，
  也没有被移除的 `agentCarrier` / `parentAgentOptionsForDelegation` /
  `agent/request-error` / `agent-tool-presentation` 等接口；`dsh.client.inject`
  声明的 10 个官方包在 0.4.0-alpha.1 中全部存在。
- 0.4.0-alpha.1 实测（隔离 Web profile，加载与桌面 profile 相同的行配置）：
  `shell.overlay` / `settings.general.item` / `conversation.chat.selection-actions`
  槽位与 `[data-conversation-content]`、`[data-composer-seat]`、
  `[data-conversation-header-leading]`、`[data-chat-node-key]`、
  `[data-text-interaction-source]`、`[data-width-handle]` 锚点均存在；
  FAB/面板、选区「复制为 Markdown」及剪贴板内容、隐藏输入框、隐藏上边栏、
  内容宽度、正文字号同步全部正常，控制台无插件告警。
- 安装形态：通过官方 profile bundle（`dsh.bundle.patch` + `dsh.profile.bundles`
  的本地 `link:` 依赖）安装，可在官方插件列表中显示与管理；不再手写 `file:` 行。
- 按 0.4 API 文档彻底适配客户端接口（同一份代码继续兼容 0.3.x）：
  - 宽度：`[data-conversation-content]` 优先取主 occurrence（跳过
    `data-conversation-variant="embedded"`）；扩展宽度同时写
    `--dsh-chat-content-width` 与 0.4 的 `--dsh-chat-content-width-resolved`
    （composer 最大宽与停靠会话面板的 end-reserve/inset 都从后者推导），
    所有清理路径（自动、回到官方范围、交还官方手柄、卸载）同步清两份。
  - 全屏（按 0.4 桌面端真实全屏链路重写同步逻辑）：0.4 桌面端由 preload 把原生窗口全屏
    镜像到 `html[data-fullscreen="true"]`（主进程 enter/leave-full-screen 经 IPC 发送），
    Electron 44 下 requestFullscreen 走原生窗口全屏，fullscreenchange / fullscreenElement
    可能不出现。现以 fullscreenElement 为主、`html[data-fullscreen="true"]` 为辅判定全屏，
    监听 fullscreenchange + MutationObserver（观察 data-fullscreen）+ Fullscreen API
    返回的 Promise（含只挂 .catch 的旧式 thenable）多路校正开关与补偿标记；0.4 的
    ui-layout / dockkit / ui-primitives 据它收起标题条预留与浮层顶距（原生全屏已写时
    不重复接管，退出/卸载只撤销自己写的）；侧栏收起判据改为 `[data-sidebar-collapsed]`
    存在性；全屏态下 Esc 让给浏览器退出全屏；全屏目标态与真实态一致时不再调用
    Fullscreen API（避免非全屏下 `exitFullscreen()` 的无谓拒绝告警）。针对 0.4 桌面端
    罕见的“原生窗口已全屏但 DOM 无 fullscreenElement”（窗口失焦/隐藏时请求全屏，
    `exitFullscreen()` 会以 Document not active 拒绝）：退出时先补一次 requestFullscreen
    让 DOM 全屏对齐，再 exitFullscreen。
  - 主题：以 `active.id|colorScheme` + `preference` 跟踪主题/明暗切换并作废排印 token
    缓存（不使用 0.4 的 `revision`：它在字号/字体变化时也会递增，会无谓重扫全部样式表）。
  - 选区动作：点击时先用官方 owner 的 `readText()` 判当前选区是否仍有效，无效静默让行；
    按钮文案优先官方 slot locale 的 `t`，热重载空窗期回退本实例绑定。
  - 设置行：`.dsrb-set-row:last-child` 不再自画底线——0.4 官方设置页在每条注册项的最后
    一个 DOM 根上统一画分割线，避免双线；注册顺序 11.5 仍紧随官方 `font-size`（order 11）。
  - 0.4 实测（真机页面的 Web 同源实例）：官方主题样式可被排印覆盖层读取（260 个
    `data-plugin` 样式节点中命中），行距覆盖真实生效（消息段落 line-height 28.8px → 33.6px），
    中英分设字体虚拟字族生效，宽度三变量（user/content/resolved）写入与清理一致，
    复制、隐藏输入区/上边栏正常；sim 139、真引擎 38、jsdom 64 全绿。
  - 真机 0.4.0-alpha.1 桌面端复核：插件页显示 Happy Reader（zh/en 元数据 + SVG 图标）、
    设置页通用组三行字体项标题正常且无双重分割线；全屏开关进入/退出与 Esc 回位正常
    （全屏中 frame padding-top 0px、侧栏标题条预留 40px、overlay 顶距 20px，退出后全部还原）；
    面板、隐藏输入框/上边栏、宽度（含 resolved）与字号字体同步均生效，控制台无插件告警。
  - 定稿复核（bug/性能/精简）：
    - 修复滑杆从官方范围拖到扩展宽度后未持久化原官方宽度（重开/停用会还原成 peg 值）。
    - 面板定位避让系统按钮条改用统一全屏判据（覆盖 0.4 桌面端仅 data-fullscreen 的原生全屏）。
    - 设置页字体行自定义输入在失焦残留时由 render 自动复位。
    - `writeState` 相同 JSON 不重复写 localStorage；`rememberOfficialWidthBeforeExt` 只在值变化时落盘。
    - 自动宽度且面板关闭时 window resize 跳过宽度复核（省 DOM 查询与存储读写）；宽度监听 /
      列观察器按需挂载，并补非浏览器环境的空实现兜底；已失去 fullscreenElement 时不再调用
      `exitFullscreen()`。
    - 统一 Esc 的编辑区/浮层判据与选区/公式辅助函数（公式判空更稳健），删除无用类名与冗余代码，
      精简注释（`lib/client.js` 减少约 130 行）。sim 139（新增扩展宽度原值落盘、拖动 Aa 后 resize 位置断言）。
  - 对照 0.4 官方文档复核（dsh-doc + client-modules / ui-slots / ui-renderer / ui-theme /
    locale / shortcuts / settings-general / message-quotes / ui-layout / ui-conversation /
    session-controller / host-plugin / plugin-details / artwork / v0.3.0-rc.1→v0.4.0-alpha.1 升级指南）：
    - 修复拖动 Aa 后窗口 resize 会跳回旧位置/默认右下角（拖动结束未同步内存坐标）。
    - 快捷键默认键位补齐 `web:macos` / `web:windows`（与 desktop 相同；`web:linux` 按官方
      平台允许规则省略即不绑定），并核对 6 个 runtime:platform、resolve / modals / regions 契约。
    - 图标按 artwork 规范重绘：36×36 透明、无底块/文本/样式/脚本，浅深底色均可读；
      locale 中英文 `meta.description` 补充触发入口与路径（右下角 Aa、设置 → 通用设置 → 常规 /
      Settings → General → Preferences、选区「复制为 Markdown」），符合 plugin-details 规范。
    - 其余核对一致：模块清单/惰性加载、slots 注册与释放、locale register/bind 与 locale/change、
      theme getTheme/theme/change/setFontSize/setFontFamily、selection-actions owner props、
      settings.general.item order（0/10/11）、[data-conversation-variant] 与宽度变量、
      sessions.list snapshot store；升级指南不涉及本插件使用的客户端接口。

## 0.3.5（2026-12-12 发布）

- 适配 DSH 0.3.0-rc.1：`engines.dsh` 改为 `>=0.3.0-rc.1 <0.4.0-0`；0.2.2 用户保留 0.3.4。
- 复制为 Markdown 改用官方选区交互：注册 `conversation.chat.selection-actions`
  次级动作，与官方「引用文本」并排显示；**不再拦截全局 `copy`**。新增官方快捷键
  `Ctrl/⌘+Alt+M`（`happyReader.copyMarkdown`）。
- 移除自写运行时版本闸门；兼容性只由官方 `engines.dsh` / profile 预检负责。
- 移除无槽位时直挂 `document.body` 的旧回退；0.3.0 的 slot 服务为必需。
- `dsh.client.inject` 声明所用的官方包：ui-renderer / ui-layout / settings-general /
  ui-conversation / ui-chat / message-quotes / locale / ui-theme / session-controller /
  shortcuts。
- 功能不变：隐藏输入区/上边栏、字号 10–40、字体、内容宽度、全屏、面板、设置行。
- 性能/正确性：宽度变量改为与官方同一节点（`[data-conversation-content]`），修复范围宽度
  可能被官方内联值覆盖；自动宽度上限对齐官方 880。滑杆拖动只改视觉、松手落盘；
  宽度回显用 rAF 合并，列观察用 ResizeObserver 的 borderBoxSize，减少 offsetWidth 布局；
  插件停用/扩展交还时恢复官方键与变量。
- 二次复核：宽度漂移修复与滑杆共用 `applyWidthState` 一条路径（删除重复分支），
  `refreshWidthTargets` 在刚应用过状态时跳过重复归位；停用时按“是否记下过官方原值”
  还原，而不是只看 `widthExt`。
- 第三轮独立复核：官方原值持久化到状态，冷启动后停用插件也能还原（不再落到 peg 值）；
  修正 `adoptOfficialWidthOnStart` 里三处 `target.column`（默认参数下会抛错）；旧状态升级到
  扩展态时也记原值；去掉 `watchedContentWidth` / `widthRowMin` / `entry.target` 冗余判断；
  启动只应用一次宽度；真机确认行距仍按官方简写 token 生效（24px → 33.6px @1.4）。
- 清理：复制边界优先官方 `data-text-interaction-source`；主题/字体缓存每次 apply 重置；
  移除旧版单参 `setFontSize` / `fontSize` 快照分支；字体/样式写入去重，字体样式层初始
  禁用避免启动闪变；移除过期功能编号与冗余回退。
- 编号说明：此前的 0.3.5-md（Markdown 兼容）与 0.3.5-perf（性能）都是未发布、
  未采用的本机实验；正式 0.3.5 是本次 DSH 0.3.0 官方接口迁移版。

## 0.3.4（2026-11-12 发布）

- 适配 DSH 0.2.2-rc.2；`engines.dsh` 收紧到 `>=0.2.2-rc.2 <0.2.3`，并加运行时版本闸门。
- 默认快捷键改为 `Ctrl/⌘+Alt+I`（隐藏输入框）/ `Ctrl/⌘+Alt+T`（隐藏上边栏）。
- 复制监听先看 `e.defaultPrevented`：官方或其它插件先处理时主动让行。
- macOS：面板与 Aa 加 `data-window-drag-exclude`（单个按钮不需要
  `data-window-drag-controls`；仅基础声明，未实机验证）。
- 面板稳定性：最大化/还原/全屏切换时只按新视口夹取当前落点，不再重跑自动候选；
  拖动 Aa 不再带着已打开的面板一起移动；未拖动过的 Aa 在窗口变化后仍按右下 16px 锚定。

## 0.3.3

- 修复混合选区被整段退回原生：代码块↔列表/正文、表头↔列表、正文↔表格边界、表格↔表格。
- 首尾代码块补语言；边界表补完整表头/整行；有序列表中段续接真实序号；
  嵌套列表子项不再输出 `-   -`；任务项 checkbox 状态补回。
- 代码横幅/复制按钮的 UI 选区交还原生复制。

## 0.3.2

- 通过官方 `ctx.shortcuts` 注册“隐藏输入框 / 隐藏上边栏”，面板显示官方键帽提示。
- 隐藏输入区改用 `visibility:hidden` 预防聚焦，官方“引用文本”不再带动会话滚动。
- 代码围栏从 DSH 横幅读取语言；表格/列表结构补全；浅色主题面板白底深字。
- 面板高度锁定、滚动区顶部跳过 `scrollHeight` 读取、宽度观察器延后一帧。

## 0.3.1

- 修复行内代码选区复制外壳（`Elf64_Rela` 不再被转义成 `Elf64\_Rela`）。
- 记录官方原生右键“复制”与全局 copy 拦截的冲突（见 TODO）。

## 0.3.0

- 界面迁移到官方 `shell.overlay` / `settings.general.item` 槽位；文案走官方 locale；
  开关符合 `role="switch"`；取色只用官方主题变量。
- 正文字体三组可折叠卡片（正文/代码/终端），中英分设字体，官方代码/终端字体与字号同步。
- 官方「通用设置」增加中文/西文两行正文字体；浮动面板与设置页双向同步。
- 宽度扩展、全屏补偿、引用滚动修复、热重载清理与禁用即恢复。

## 0.2.0 – 0.2.7

公开版本重命名后的迭代：面板开关与底部设置栏、滚动条贴右缘、隐藏上边栏收敛为
会话头正向判据、行距/字距、面板拖动/拉高、失败回退与安装/卸载清理。逐版本提交见
GitHub tag `v0.2.0` – `v0.2.7`。
