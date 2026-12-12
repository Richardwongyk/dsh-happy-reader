# Happy Reader 待办与已知冲突

## 1. 官方右键/快捷键“复制”与 Markdown 复制拦截的冲突（0.3.5 已解决，v0.3.1 记录）

### 事实

- DSH 桌面端右键看到的“复制”是 **Electron 主进程原生菜单**：`lib/main.js` 的
  `webContents.on("context-menu")` 在 `selectionText` 非空时只加入
  `{ role: "copy" }`，再 `Menu.buildFromTemplate(...).popup({ window })`。
- 该原生菜单没有插件扩展点；客户端插件（渲染层）拿不到它，也不能往里面注册菜单项。
- DSH 另有可扩展的网页右键菜单（`contextMenu.content` / `ctx.contextMenus`），
  但它面向会话、工作区、标签页等带类型的目标，聊天文字右键不走它。
- Happy Reader 目前在 `document` 捕获阶段监听 `copy`：选区两端都在消息行
  `[data-chat-node-key]` 内且不在可编辑区时，改写为 Markdown 并 `preventDefault()`。
  因此官方右键“复制”和 Ctrl+C 在聊天正文里都会输出 Markdown（而不是官方纯文本）。
- 官方消息右上角的复制按钮走 `navigator.clipboard.writeText`，复制纯文本，
  不经过 DOM `copy` 事件，不受影响。
- 官方选区扩展点是 `conversation.chat.text-interaction`（`uiConversation.interactions`
  + keyed slot），官方目前只注册了 `message-quotes` 的“引用文本”动作；该槽位一次
  只展示一个动作，不是多按钮菜单。
- 官方文档要求：扩展点共享、用最弱机制、不要替换宿主行为；当前全局 copy 拦截
  属于强覆盖，不是官方扩展点。

### 可选方向

1. **官方路线**：移除全局 copy 拦截，注册 `conversation.chat.text-interaction`
   动作“复制为 Markdown”，把 Ctrl+C / 右键“复制”交还官方纯文本。
   代价：与“引用文本”争用同一个单动作面；Markdown 转换需要点击时自行读取
   `document.getSelection()`（官方只提供 `readText()` 纯文本）。
2. **仅键盘路径**：只对 Ctrl+C 改写，官方右键菜单复制保持纯文本。
   代价：需要 keydown 标记等启发式区分，不是官方 API，边界不完全可靠。
3. **显式配置**：增加“复制为 Markdown / 官方纯文本”设置，默认尊重官方，
   用户明确开启才拦截。仍是强覆盖，但行为透明。
4. **等待上游**：等 DSH 为主进程原生右键菜单提供插件 hook 后再加
   “复制为 Markdown”菜单项。当前 0.2.2 没有此接口。

### 结论

**已于 0.3.5 解决（2026-12-12）**：DSH 0.3 的官方选区胶囊提供了
`conversation.chat.selection-actions` 次级动作槽位，「复制为 Markdown」与官方
「引用文本」并排显示，不再争用主动作。插件已移除全局 `copy` 拦截，`Ctrl+C` /
右键复制恢复官方纯文本；键盘路径改为官方快捷键 `Ctrl/⌘+Alt+M`。以下历史方案保留备查。

在官方提供原生菜单 hook 之前，无法“在右键‘复制’旁边注册一项”。0.3.4 及更早版本保留
全局拦截作为功能实现，但这是已知偏差；0.3.5 起已按方向 1 交还官方。

## 2. 新功能候选（未实现）

### 2.1 官方代码围栏层

DSH 0.2.2-rc.2 新增 `conversation.chat.markdown.fence`（按小写语言 key 的 HOC slot）。
可评估的用途：

- Mermaid / ASCII 图渲染；
- 代码行号、自动换行开关；
- 按语言自定义代码块外观。

**复杂度警告**：如果层不渲染 `children`，而是把代码块换成 SVG/表格等 DOM，
我们的复制引擎就读不到原始 fence 源码与语言，只能复制渲染后的文字。要做这一层，
必须同时保留一份可复制的原始 `code`（例如隐藏的 `pre > code` 或 data 属性），
并为复制引擎补一条“从围栏层取源码”的路径。这是新增失败面，不急。

### 2.2 “复制为 Markdown”注册成官方选区动作

**已实现（0.3.5）**：官方 0.3 在选区胶囊里提供 `conversation.chat.selection-actions`
次级动作列表，不再与「引用文本」争用；插件注册 `dsh-happy-reader.copy`，转换引擎不变。
同时保留官方快捷键 `happyReader.copyMarkdown`（`Ctrl/⌘+Alt+M`）供键盘用户。

### 2.3 自动面板定位评估 CSS Anchor Positioning

rc.2 的菜单已改用 CSS Anchor Positioning。它适合“锚在按钮旁的弹出菜单”，而我们的
面板可自由拖动、拉高、记住绝对位置，仍以手动坐标为真源。可在“未拖动过”的自动模式
里做渐进增强，但必须保证拖动/保存位置优先，且旧引擎有回退；收益有限，先记下。

### 2.4 插件详情页与预览图

补 `docs/DETAIL.md`、功能截图/短动图，让官方插件管理器里的详情页更完整。属于发布
物料，不影响运行时代码。

### 2.5 设置入口整理（待评估）

当前官方「通用设置」里是两行全宽下拉（中文/西文），与浮动面板共用同一份状态。
可评估：

- 合并为一行“正文字体（中/西）”内联两个下拉，减少纵向占用；
- 行尾加“恢复官方”快捷操作；
- 是否值得把插件状态从 localStorage 迁到官方 `configForms`（跨端同步更好，
  但会引入官方配置 schema 的版本耦合）。

目前没有改动：两行与官方 FontFamilyRow 的 16px 行距/分隔线一致，功能与无障碍
都正常，先不为“看起来更官方”增加迁移风险。

0.3.5 全量审查结论：继续保留 localStorage。`configForms` 是 Host 级用户设置，需要
在宿主半边引入 schemastery Config schema 与包依赖；而面板位置、开合、快捷键提示
属于客户端 UI 状态，不适合 Host 同步。字体/主题的真实设置仍走官方 `theme` 服务。

### 2.6 Markdown 兼容修补（0.3.5-md 尝试，已撤回）

见 §3：Pandoc 风格 `$$` 公式块、`**` 开头/收尾不对称、`*` / `~~` 的同类问题、
实现方式、性能取舍与撤回原因都完整记录在那里。



## 3. Markdown 兼容修补（0.3.5-md 尝试，已撤回）

**状态**：2026-11-12 在 0.3.5-md 本机预览中实现并验证，随后按用户要求撤回。
本机已恢复 0.3.4（client sha256 `7f494d40…`），源码/测试/文档均回到 0.3.4；
0.3.5-md 预览的 client sha256 为 `001944dd…`。**0.3.5-md 代码未提交、未保留；
本节是唯一实现记录。** 以下保留完整实现、问题与取舍，便于以后重启。

### 3.1 问题 A：Pandoc 风格 `$$` 公式块

现象：

```markdown
$$\boxed{
\begin{aligned}
...
\end{aligned}}$$
```

DSH 显示为整段红色纯文本，后续正文、表格、其它公式也被吞掉。

根因（DSH 0.2.2-rc.2 实测）：

- DSH 只认两种 `$$` 形状：
  1. `$$` 独占一行 … `$$` 独占一行；
  2. 整条公式在同一行 `$$ … $$`。
- 上面这种“开栏 `$$` 与内容同行、闭栏 `$$` 贴在最后一行”的 Pandoc 风格，
  会被 `mathFlow` 当成“带 info 字符串的围栏”：开栏行剩余内容（如 `\boxed{`）
  被静默丢弃；闭栏又因为不是独占一行而永远找不到，于是把后续全部吞进一个
  `math` 节点。KaTeX 收到大段非公式文本后报错，整段染红。
- 这不是公式本身非法：把同样的 TeX 单独交给 KaTeX 0.18.7 可以正常渲染。

已撤回的实现 `normalizeTexBlocks(source)`：

- 只处理行首（0–3 空格）`$$` 开栏、且同一行还没有闭栏的块；
- 扫描后续行找到第一个 `$$`，跳过代码围栏内的 `$$`；
- 把开栏、正文、闭栏整理成各自独立行的形状；
- 正文顺序一字不改，只移动 `$$` 的换行位置；
- 跳过 fenced code、缩进代码、单行 `$$ … $$`、未闭合块；
- 幂等；CRLF 保留；
- 已验证截图中的完整 `\boxed{aligned}` 公式在归一化后由 KaTeX 0.18.7 正常渲染。

限制：

- 块引用 / 列表项里的 `$$`（`> $$a`、`- $$a`）未处理；
- 完全没有闭栏 `$$` 的块保持原样（仍会吞到文末）；
- 真正写错的 LaTeX（缺 `\end{aligned}`、未闭合括号、未知命令）不会自动修；
- 仍然只是解析前预处理，不是改 DSH 解析器。

### 3.2 问题 B：`**` 开头/收尾不对称

DSH 的 `cjkFriendlyStrong()` 只给“收尾”加了放宽：

```text
收尾 ** 前面是标点 && 后面是汉字 → 可以闭合
```

但开头没有对称规则。CommonMark 的基础 flanking 规则（DSH 也按这个走）是：

先把紧邻定界符的字符分类：

- 空白：空格、Tab、换行、行首、行尾；
- 标点：Unicode 标点（`“”`、`，。！？、；：` 等）；
- 其它：汉字、英文字母、数字。

`**` 能开始，满足任一：

1. 后面是“其它”；
2. 后面是标点，但前面是空白或标点。

`**` 能闭合，满足任一：

1. 前面是“其它”；
2. 前面是标点，但后面是空白或标点。

加粗额外有一条 DSH 收尾放宽（仅 run 长度 ≥2）：

```text
前面是标点 && 后面是汉字 → 可以闭合
```

典型失败：

```markdown
而是要求**“方程两边乘上每一块积木、再在全空间积分，结果相等”**：
```

- 开头：前面是“求”（其它），后面是 `“`（标点）→ 不能开始；
- 收尾：前面是 `”`（标点），后面是 `：`（标点）→ 能闭合；
- 但开头不成立，整对 `**` 原样显示。

已撤回的实现 `normalizeStrongPunctuation(source)`：

- 只扫描非代码、非数学块的单行；
- 先配对 `**...**`，避免把收尾当开头（这是第一版的真实 bug）；
- 开头：`**` 前是“其它”、后紧贴安全标点时，把开头标点挪到 `**` 外侧；
- 收尾：`**` 前是标点、后是“其它”时，把收尾标点挪到 `**` 外侧；
- 开头/收尾共用同一套 flanking 规则，不再依赖 DSH 的 `cjkStrongClose`；
- 成对引号/括号尽量两边一起挪；其它标点只挪对应一侧；
- 正文顺序不变，改变的只是标点属于粗体内部还是外部。

安全开头/收尾标点集合：

```text
“” 「」 『』 《》 〈〉 （） 【】 ‘’ "" ''
：，。！？、；…—·～
```

不碰的 Markdown 控制字符：

```text
#  -  +  >  |  /  [  ]  (  )  *  _  `  ~  \
```

原因：把它们挪到行首/行尾可能把普通文字变成标题、列表、链接、表格或代码。

限制：

- 只处理 `**`，未处理单星号 `*` 斜体；
- 未处理 `~~` 删除线；
- ASCII 的 `. , : ; ! ?` 等边界标点暂不处理，避免误伤文件名/路径/缩写；
- 行内代码、代码围栏、`$$` 块不动；
- 无配对/未闭合的 `**` 不动；
- `***`（粗斜叠加）不动；
- 仍是文本层预处理，不是解析器修补。

### 3.3 问题 C：`*` 斜体和 `~~` 删除线

同样会中招，而且没有 DSH 的 CJK 收尾放宽：

- `*` 斜体：和 `**` 共用星号 attention 规则；只有 run 长度 ≥2 才有
  `cjkStrongClose`，单星号没有。所以 `中文*“重点”*`、`*“重点”*后面`
  都可能失败。
- `~~` 删除线：GFM 自己的 tokenizer，`_open` / `_close` 完全按基础规则，
  没有任何 CJK 放宽；且开头/结尾波浪线数量必须相等。所以
  `中文~~“重点”~~`、`~~“重点”~~后面` 都可能失败。

本次按要求只修 `**`；`*` / `~~` 未实现。

### 3.4 接入方式（已撤回）

- `package.json` 的 `dsh.client.external` 声明
  `@deepseek-ai/dsh-client-ui-primitives`；
- 通过平台 seed 拿到与 DSH 聊天相同的 `MarkdownText` 组件；
- 替换 `MarkdownText.type`（React.memo 的内层函数），在解析前改 `text`；
- 这是非文档化契约；取不到模块、形状不符、赋值失败时静默 no-op；
- `ctx.effect` 卸载时还原；热重载时旧实例先拆除再重建。

兼容层结构：

```js
const MARKDOWN_FIXES = [
  { id: 'tex-blocks',        marker: '$$', apply: normalizeTexBlocks },
  { id: 'strong-boundaries', marker: '**', apply: normalizeStrongPunctuation },
]
```

- 两项独立，删掉一行即可停用一项；
- `normalizeMarkdown` 依次执行，某一项没有对应 marker 就直接跳过；
- 纯文本消息没有 `$$`、没有 `**` 时，一次 `indexOf` 直接放行，不建缓存；
- 流式阶段（`streaming === true`）完全不动；
- 定稿后第一次渲染归一化一次，结果放入 Map；
- 之后重绘只查表；Map 容量 200，超了淘汰最早一条；
- 不做持久化，不写回 session；重启后每条消息定稿首次渲染再处理一次。

验证：sim 152、真引擎 38、jsdom 63 全绿；截图中的公式与 `**` 句子都按预期修复。

### 3.5 为什么没有采用更彻底的方案

- **直接改 Markdown 解析器**：`parseGfmWithMath`、`cjkFriendlyStrong` 等都在
  DSH 前端 bundle 内部，没有导出；平台模块表里也没有 micromark。插件改不到。
- **官方 `conversation.chat.markdown.fence` 槽位**：只覆盖代码围栏，
  管不到行内 `**`，也管不到 `$$`。
- **替换整个 `assistant-step` 渲染器**：技术上可行，但槽位是“替换”不是“包装”，
  拿不到官方默认渲染器；要重写思维链、正文、图片、工具行、操作、滚动锚点、
  复制 DOM、KaTeX、文件引用等，投入产出失衡。
- **直接改 session 文件**：session 是带序号、替换关系、projection 缓存和校验的
  zstd JSONL；插件没有官方 assistant 消息编辑接口，硬改可能破坏历史、fork、
  搜索、同步和模型上下文。不做。
- **上游修**：最正确。建议 DSH 给 `cjkFriendlyStrong` 补对称开头规则，
  或提供 Markdown 扩展注册接口；公式块则支持 Pandoc 风格或提供 fence 规范化钩子。

### 3.6 以后若要重启

1. 先确认 DSH 版本与 `MarkdownText` / parser 形状是否仍一致；
2. 优先推动上游修；上游修好后不要再加兼容层；
3. 若仍需插件兜底，按 §3.4 的 `MARKDOWN_FIXES` 结构独立加入，
   并保留 §3.1–3.3 的测试样例与边界条件；
4. 不要改 session 文件；不要替换整个 assistant 渲染器，除非愿意承担重写成本。

## 4. 公式结构缓存（0.3.5-perf 实验，未发布）

**编号说明**：正式 0.3.5 是本次 DSH 0.3.0 官方接口迁移版（2026-12-12）。
本节与 §3 是它之前的两轮本机实验，均从未发布；为避免混淆，分别记为
`0.3.5-perf`（性能）与 `0.3.5-md`（Markdown）。

**状态（2026-11-13）**：已按用户要求撤回；当时本机回退 0.3.4。
0.3.5-perf 源码存档在 `tools/client-0.3.5-perf.js`
（sha256 `d5095639…`），未安装、未提交、未发布。用户实测反馈“没有变化、仍然
巨慢/卡死”；未收集到 `__dsrbPerf.snapshot()`，因此无法确认是宿主全量解码、
单条超大流式消息，还是历史页挂载。以下内容保留为经验记录，不再作为当前实现。

### 4.1 做了什么

DSH 的公式函数 `J2` 每次渲染都会：

`KaTeX.renderToString` → `DOMParser.parseFromString` → 递归 `Bb()` 把每个 DOM
节点映射成 React 元素。

v0.3.5-perf 的独立模块做了三层：

1. **HTML 缓存**：按 `displayMode + throwOnError + strict + output + TeX` 缓存
   `renderToString` 结果；带其它选项（macros 等）直接绕过，避免输出错配。
2. **根节点规格缓存**：只解析一次公式根节点，得到 `{ tag, props, inner }`；
   后续同一 HTML 直接复用。
3. **公式子树 memo**：把解析结果包装成一个合成节点，节点的 `localName` 是稳定
   的 memo 组件 `FormulaView`，`attributes` 里带 `spec`。官方 `Bb` 会把它映射成
   **1 个** React 元素；`spec` 引用不变时 React 直接跳过整棵 KaTeX 子树。
   子节点由浏览器 `innerHTML` 承担；根 class/style、MathML、`<annotation>` 原样保留。

上限：HTML 1200 条 / 6MB；spec 400 个；HTML 集合 3000 个。
诊断：`globalThis.__dsrbFormulaCache = {enabled,hits,misses,viewHits,viewMisses,size,chars}`。
取不到 vendor、import 失败、形状不符、赋值失败：静默 no-op；卸载时恢复原
`renderToString` / `parseFromString` 并删除诊断句柄。

### 4.2 聊天历史页上限（卡死缓解）

官方客户端的 `HISTORY_PAGE_OPTIONS` 允许 `maxMessages: 500`；超长轮次会把
500 条消息一次性交给渲染线程，是“彻底卡死”的主要来源。v0.3.5-perf 通过官方
`remote.session.follow/events` 的请求字段做一层客户端收紧：

- 只处理带 `turnWindow` 且 `minMessages <= 60` 的聊天历史页；
- `maxMessages` 上限 60，保留 `turnWindow.minTurns` 等其它字段；
- `loadThrough` 的 `minMessages: 200` 跳转页原样透传；
- 远端命名空间只读/代理忽略赋值时静默 no-op；卸载时恢复原方法；
- 诊断：`__dsrbPerf.historyClamp = { active, max }`。

这不是宿主缓存，也不减少全量日志解码；它减少的是“页面一次性挂载”的数量。
如果远端代理让赋值不可见，状态会显示未激活，需要换别的方案。

### 4.3 为什么移除了静态 content-visibility

此前 0.3.5-md 预览曾对 `[class*="_markdown_"]` 注入：

```css
content-visibility: auto;
contain-intrinsic-size: auto 320px;
```

移除原因：

- 它只跳过 style/layout/paint，**不减少 React / KaTeX 成本**，对“很多公式”帮助有限；
- 320px 是估值；未布局过的消息行会以估值参与官方 `data-chat-turn` 的二分定位，
  可能影响轮次导航、回到底部、加载更早的锚点；
- 社区 `dsh-scroll-boost` 已明确警告行高估值会破坏轮次几何；
- 更优雅的做法是把“跳过挂载”留给阅读视图/虚拟化，而不是在官方 Chat 里用假高度。

### 4.4 宿主侧：官方已有 prepared observation 缓存

`dsh-session-query` 的 `SessionObservationReader` 已经按
`persistence.identity + stat revision` 缓存冷读后的 prepared Session，
默认容量 5，LRU，lease 会 pin；重复打开同一会话不会重新解码日志。
社区 `dsh-better-chat-history` 包装的 `inspect/readFrom` 在 rc.2 JSONL 后端
并不存在；它的“冷读缓存”主要重复了官方已有能力。插件不再另做冷读缓存，
除非未来实测出容量 5 不够且官方配置不可调。

### 4.5 局限

- 公式首次编译仍要发生；同一公式的后续重渲染与跨消息复用已缓存；
- 合成节点依赖 rc.2 的 `J2`/`Bb` 形状；版本门只放行 0.2.2-rc.2 至 0.2.2.x，
  后续版本未验证不启用；失败时静默回退原生解析；
- 真正的“少挂载”仍需要阅读视图/虚拟化；历史页上限只把单页从 500 降到 60，
  单个超大 turn 仍可能包含 60 条重消息；
- 历史页收紧依赖远端命名空间可赋值；只读代理下会显示 `historyClamp.active=false`。

### 4.6 验证

- sim 140、真引擎 38、jsdom 63；
- 真引擎删除了原 E2c（静态 CV）并改为校验 `dsrb-perf` 不再存在；
- `tools/formula-cache-test.cjs`：命中、选项区分、未知选项旁路、抛错不缓存、
  容量上限、合成节点映射为单个 memo 元素、历史页收紧（60）与跳转页透传（500）；
- sim 新增 fake remote：验证聊天页收紧、`loadThrough` 页不被误收紧；
- 安装后刷新，在 devtools 看 `__dsrbBuild` / `__dsrbFormulaCache` /
  `__dsrbPerf.snapshot()`；`historyClamp.active` 应为 true；
- 真实公式会话重点检查：复制公式（TeX annotation 仍存在）、行内/块级公式
  的排版、滚动时轮次导航/回到底部是否正常。
