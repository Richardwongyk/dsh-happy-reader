// dsh-happy-reader 浏览器半边（官方 __ModuleLoader__ 客户端插件包）。
// 功能：隐藏输入区/上边栏、字号字体、内容宽度、全屏、行距字距、可拖动面板、复制为 Markdown。
// 约定：UI 走官方槽位/token/locale；字号字体走 theme 服务；复制走官方选区动作；turndown/gfm 内联在文件尾。
window.__ModuleLoader__.load({
  id: 'dsh-happy-reader',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports

    // 常量
    const VERSION = '0.3.8'
    const INSTANCE_TOKEN = {}
    const GROUPS_VERSION = 3
    const STATE_KEY = 'dsh.reader-boost.v1'
    const FAB_ID = 'dsrb-fab'
    const PANEL_ID = 'dsrb-panel'
    const STYLE_ID = 'dsrb-style'
    const HIDE_STYLE_ID = 'dsrb-hide-composer'
    const HIDE_TOP_STYLE_ID = 'dsrb-hide-top'
    const FONT_STYLE_ID = 'dsrb-font-scale'
    const FONT_PICK_STYLE_ID = 'dsrb-font-pick'
    const FS_STYLE_ID = 'dsrb-fullscreen'
    const FAB_SIZE = 40
    const PANEL_WIDTH = 280
    const PANEL_MAX_H = 560 // 高度上限，超出在面板内滚动
    const PANEL_MIN_H = 180
    const BORDER_Y = 2 // 面板上下边框总高

    // 与官方 ConversationWidthControls 同一套宽度约定
    const WIDTH_PREF_KEY = 'dsh.conversation.contentWidth'
    const CONTENT_MIN = 640
    const CONTENT_EDGE_BUDGET = 176

    // 官方字号范围：text 10–22（超出由缩放层补齐）、code 10–16、terminal 10–20
    const FONT_MIN = 10
    const FONT_MAX = 40
    const FONT_OFFICIAL_MAX = 22
    const CODE_FONT_MIN = 10
    const CODE_FONT_MAX = 16
    const TERMINAL_FONT_MIN = 10
    const TERMINAL_FONT_MAX = 20

    // 行距 1–2.2×，字距 -1–3px（0.1 步进，边界值即恢复默认）
    const LINEH_MIN = 1
    const LINEH_MAX = 2.2
    const LETTERSP_MIN = -1
    const LETTERSP_MAX = 3

    // 官方正文字号变量（ui-layout 写在 body 内联样式）
    const CONTENT_FONT_SIZE_VARIABLE = '--dsh-content-font-size'
    // 样式
    const CSS = `
.dsrb-slot-host{pointer-events:none}
/* 表单控件默认不继承字体：统一继承宿主/面板字体 */
.dsrb-panel button,.dsrb-panel input,.dsrb-panel select,.dsrb-settings select{font-family:inherit}
.dsrb-fab{position:fixed;box-sizing:border-box;width:40px;height:40px;border-radius:12px;
  border:1px solid var(--dsw-alias-border-l3,rgba(128,128,128,.35));
  background:var(--dsw-alias-button-floating-fill,rgba(28,28,30,.85));
  color:var(--dsw-alias-label-primary,#f5f5f5);
  font:600 15px/1 system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;align-items:center;
  justify-content:center;cursor:grab;user-select:none;-webkit-user-select:none;pointer-events:auto;
  box-shadow:var(--dsw-elevation-panel,0 4px 14px rgba(0,0,0,.28));backdrop-filter:blur(6px)}
.dsrb-fab:hover{background:var(--dsw-alias-button-floating-hover,rgba(40,40,42,.92))}
.dsrb-fab:active{cursor:grabbing}
.dsrb-panel{position:fixed;width:${PANEL_WIDTH}px;padding:0;border-radius:var(--dsw-radius-lg,16px);
  max-height:calc(100vh - 18px);display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;
  border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));
  background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2,rgba(28,28,30,.96)));
  color:var(--dsw-alias-label-primary,#ececec);
  font:13px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;
  box-shadow:var(--dsw-elevation-prominent,var(--dsw-elevation-panel,0 8px 28px rgba(0,0,0,.38)));backdrop-filter:blur(8px)}
/* 横向内边距放在滚动区：面板零内边距，滚动条才能贴住面板右缘 */
.dsrb-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 14px}
.dsrb-body::-webkit-scrollbar{width:8px}
.dsrb-body::-webkit-scrollbar-thumb{background:transparent;border-radius:4px;transition:background .15s}
.dsrb-body:hover::-webkit-scrollbar-thumb{background:var(--dsw-alias-scrollbar-bg-l2,rgba(128,128,128,.45))}
.dsrb-body:hover::-webkit-scrollbar-thumb:hover{background:var(--dsw-alias-scrollbar-hover-l2,rgba(128,128,128,.65))}
.dsrb-body::-webkit-scrollbar-track{background:transparent}
@media (hover:none){.dsrb-body::-webkit-scrollbar-thumb{background:var(--dsw-alias-scrollbar-bg-l2,rgba(128,128,128,.45))}}
.dsrb-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 4px;cursor:grab}
.dsrb-head:active{cursor:grabbing}
.dsrb-resize{flex:none;height:10px;cursor:ns-resize;border-radius:0 0 var(--dsw-radius-lg,16px) var(--dsw-radius-lg,16px)}
.dsrb-resize-top{flex:none;height:10px;cursor:ns-resize;border-radius:var(--dsw-radius-lg,16px) var(--dsw-radius-lg,16px) 0 0}
.dsrb-resize:hover,.dsrb-resize-top:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.07))}
.dsrb-head h4{margin:0;font-size:14px;font-weight:600}
.dsrb-headHint{font-size:11.5px;color:var(--dsw-alias-label-tertiary,#8d8d8d);margin-left:auto;margin-right:8px;white-space:nowrap}
.dsrb-x{width:22px;height:22px;padding:0;border-radius:6px;
  border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));
  background:transparent;color:var(--dsw-alias-label-secondary,#ddd);font-size:13px;line-height:1;cursor:pointer}
.dsrb-x:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.16))}
.dsrb-row{display:flex;align-items:flex-start;gap:10px;padding:8px 0;
  border-top:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.14))}
/* 点击行：悬停底色铺满整行 */
.dsrb-row-click{margin:0 -14px;padding:8px 14px;border-radius:8px;cursor:pointer;transition:background .12s,border-color .12s}
.dsrb-row-click:hover,.dsrb-row-click:focus-within{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.045));border-top-color:transparent}
.dsrb-rowMain{flex:1;min-width:0;position:relative}
.dsrb-rowTitle{font-weight:600}
.dsrb-rowTitle b{color:var(--dsw-alias-label-primary,#fff);font-weight:600}
/* 快捷键提示叠在标题行右侧，不占布局宽度 */
.dsrb-keys{position:absolute;top:1px;right:0;display:inline-flex;align-items:center;gap:2px;max-width:60%;color:var(--dsw-alias-label-tertiary,#8d8d8d);
  font-size:12px;line-height:16px;white-space:nowrap;overflow:hidden;opacity:0;pointer-events:none;transition:opacity .12s}
.dsrb-key{display:inline-flex;align-items:center;justify-content:center;padding:0;border:0;background:transparent;font:inherit}
.dsrb-keySeparator{font:inherit;color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary,#8d8d8d))}
.dsrb-row-click:hover .dsrb-keys,.dsrb-row-click:focus-within .dsrb-keys{opacity:1}
@media (hover:none){.dsrb-row-click .dsrb-keys{opacity:1}}
.dsrb-rowSub{color:var(--dsw-alias-label-secondary,#9a9a9a);font-size:12px;margin-top:2px}
/* 开关：对齐官方 role=switch 视觉 */
.dsrb-switch{position:relative;flex:none;width:36px;height:20px;padding:2px;box-sizing:border-box;
  margin-top:1px;cursor:pointer;border-radius:999px;background:var(--dsw-alias-border-l3,rgba(120,120,120,.35));
  transition:background .12s}
.dsrb-switch input{position:absolute;inset:0;opacity:0;margin:0;pointer-events:none}
.dsrb-switch span{position:absolute;inset:0;border-radius:999px;pointer-events:none}
.dsrb-switch span:after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;
  border-radius:50%;background:var(--dsw-alias-switch-thumb,#fff);transition:transform .12s}
.dsrb-switch input:checked+span:after{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground,#fff)}
.dsrb-switch:has(input:checked){background:var(--dsw-alias-brand-primary,#2f7af0)}
.dsrb-switch:has(input:focus-visible){outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f7af0));outline-offset:2px}
.dsrb-stepper{flex:none;display:flex;gap:6px;align-items:center}
.dsrb-stepper button{width:30px;height:30px;border-radius:8px;
  border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));background:transparent;
  color:var(--dsw-alias-label-primary,#eee);font-size:14px;line-height:1;cursor:pointer}
.dsrb-stepper button:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.14))}
.dsrb-stepper button:disabled{opacity:.45;cursor:default}
.dsrb-widthRow{display:flex;align-items:center;gap:8px;margin-top:7px}
.dsrb-widthRow input[type=range]{flex:1;min-width:0;accent-color:var(--dsw-alias-brand-primary,#2f7af0)}
.dsrb-widthRow button{flex:none;height:24px;padding:0 10px;border-radius:8px;
  border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));background:transparent;
  color:var(--dsw-alias-label-primary,#eee);font-size:12px;cursor:pointer}
.dsrb-widthRow button:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.14))}
.dsrb-widthRow button:disabled{opacity:.45;cursor:default}
.dsrb-select{box-sizing:border-box;width:100%;margin-top:7px;height:30px;padding:0 8px;border-radius:8px;
  border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));
  background:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.06));color:var(--dsw-alias-label-primary,#eee);
  font-size:12px;cursor:pointer}
.dsrb-select:focus{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f7af0));outline-offset:-2px}
.dsrb-select option{background:var(--dsw-alias-bg-layer-3,#1c1c1e);color:var(--dsw-alias-label-primary,#eee)}
.dsrb-pair{display:flex;gap:8px;margin-top:7px}
.dsrb-pairCol{flex:1;min-width:0}
.dsrb-mini{font-size:11px;color:var(--dsw-alias-label-secondary,#9a9a9a);margin-bottom:3px}
.dsrb-pairCol .dsrb-select{margin-top:0}
/* 字体设置折叠组：标题行整条可点 */
.dsrb-group{display:flex;flex-direction:column;margin:6px 0;border:1px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,rgba(128,128,128,.22)));
  border-radius:var(--dsw-radius-md,12px);overflow:hidden;
  background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#232324));
  /* color-mix 不受支持时保留上一行 */background:color-mix(in srgb,var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#232324)) 78%,transparent)}
.dsrb-groupHead{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;padding:10px 12px;border:0;background:transparent;
  color:inherit;font:inherit;text-align:left;cursor:pointer}
.dsrb-groupHead:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.045))}
.dsrb-groupHead:focus-visible,.dsrb-fab:focus-visible,.dsrb-x:focus-visible,.dsrb-stepper button:focus-visible,.dsrb-widthRow button:focus-visible{
  outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f7af0));outline-offset:-2px}
.dsrb-groupBody .dsrb-row{padding:8px 12px}
.dsrb-groupTitle{flex:1;min-width:0;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dsrb-groupSub{flex:none;max-width:55%;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-secondary,#9a9a9a);font-size:12px;white-space:nowrap}
.dsrb-chevron{flex:none;width:20px;height:20px;position:relative;color:var(--dsw-alias-label-tertiary,#8d8d8d)}
.dsrb-chevron:before{content:'';position:absolute;left:5px;top:5px;width:6px;height:6px;
  border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;
  transform:rotate(45deg);transition:transform var(--ds-transition-duration-fast,.1s) var(--ds-ease-in-out,ease)}
.dsrb-groupHead[aria-expanded="true"] .dsrb-chevron:before{transform:rotate(-135deg);top:8px}
.dsrb-groupBody{display:flex;flex-direction:column}
.dsrb-input{width:100%;margin-top:7px;height:30px;padding:0 8px;box-sizing:border-box;border-radius:8px;
  border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));
  background:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.06));color:var(--dsw-alias-label-primary,#eee);
  font-size:12px}
.dsrb-input:focus{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f7af0));outline-offset:-2px}
/* 官方通用设置内的字体行 */
.dsrb-settings{width:100%}
/* 选区胶囊次级动作按钮（28px 行高） */
.dsrb-sel-action{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-primary,#1f1f1f);
  font:inherit;font-size:13px;line-height:28px;padding:0 10px;border-radius:8px;cursor:pointer;white-space:nowrap}
.dsrb-sel-action:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.14))}
.dsrb-sel-action:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f7af0));outline-offset:0}
.dsrb-set-row{padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:8px}
/* 官方设置页在每条注册项最后画分割线：最后一行不再自画底线 */
.dsrb-set-row:last-child{border-bottom:0}
.dsrb-set-title{color:var(--dsw-alias-label-primary);font-size:14px;font-weight:400;line-height:22px}
.dsrb-set-desc{color:var(--dsw-alias-label-tertiary);font-size:12px;font-weight:400;line-height:18px}
.dsrb-set-select{box-sizing:border-box;width:100%;height:36px;padding:0 10px;border-radius:var(--dsw-radius-md,12px);
  border:1px solid transparent;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-module-platform,rgba(128,128,128,.12)));
  color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.4;font-family:inherit;cursor:pointer}
.dsrb-set-select:focus{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#2f7af0));outline-offset:-2px}
.dsrb-set-select option{background:var(--dsw-alias-bg-layer-3,#1c1c1e);color:var(--dsw-alias-label-primary,#eee)}
`
    // 隐藏输入区：保留几何（height:0 而非 display:none，官方滚动锚定依赖它）；
    // visibility:hidden 让隐藏的输入区无法被聚焦（官方“引用文本”仍能写入草稿，但不会为了露出 0 高光标而滚动会话）。
    const HIDE_CSS = '[data-composer-seat]{height:0!important;min-height:0!important;overflow:hidden!important;visibility:hidden!important}'
    // 隐藏上边栏：只认官方 conversation.header 槽位宿主；排除对话框内的头部。
    const HIDE_TOP_CSS = 'header[data-window-drag]:has(> [data-conversation-header-leading]):not([role="dialog"] *){display:none!important}'
    // 字号缩放层（仅在需要缩放时启用，官方内联值保留在其下）。
    const FONT_CSS = `body{--dsh-content-font-size:calc(var(--dsrb-font-base,14px)*var(--dsrb-font-scale,1))!important}`
    // 全屏补偿：清掉 40px 标题条预留，但不能归零 --dsh-windows-titlebar-height（悬浮按钮定位基准）。
    // 布局类名带构建哈希，不同 0.4.0-alpha.2 构建可能不同：桌面安装包为 .mP3x-q_*，npm 客户端包为 .pI_x6G_*；两套并列覆盖。
    const FS_CSS = [
      // 镜像官方 html[data-windows-titlebar][data-fullscreen] 的顶距变量
      'html[data-windows-titlebar][data-dsrb-fullscreen]{--dsh-frame-overlay-top:20px;--dsh-frame-chrome-top:0px}',
      'html[data-dsrb-fullscreen] .mP3x-q_frame,html[data-dsrb-fullscreen] .pI_x6G_frame{padding-top:0!important}',
      'html[data-dsrb-fullscreen] .mP3x-q_frame::before,html[data-dsrb-fullscreen] .pI_x6G_frame::before{height:0!important}',
      // 侧栏收起（0.4 以存在性判据兼容布尔值写法）：内容列左上圆角归零
      'html[data-dsrb-fullscreen]:has([data-sidebar-collapsed]) .mP3x-q_centerCol,html[data-dsrb-fullscreen]:has([data-sidebar-collapsed]) .pI_x6G_centerCol{border-radius:0!important}',
      // 侧栏展开：侧栏列自留 40px 顶部，悬浮按钮下方内容与窗口态对齐
      'html[data-dsrb-fullscreen] .mP3x-q_sidebarCol,html[data-dsrb-fullscreen] .pI_x6G_sidebarCol{padding-top:var(--dsh-windows-titlebar-height)}',
      'html[data-dsrb-fullscreen] .mP3x-q_handle,html[data-dsrb-fullscreen] .pI_x6G_handle{top:0!important}',
      // 全屏隐藏 preload 的“应用/编辑”菜单（不影响 Esc 退出）
      'html[data-dsrb-fullscreen] [data-windows-menu]{display:none!important}'
    ].join('')
    const FS_ATTR = 'data-dsrb-fullscreen'

    // 状态存取（state / officialDragging 由 mount 注入，工厂层辅助函数共享）
    let state = {}
    let officialDragging = false
    function readState() {
      try {
        const raw = localStorage.getItem(STATE_KEY)
        const value = raw ? JSON.parse(raw) : null
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
      } catch {
        return {}
      }
    }
    function writeState(patch) {
      try {
        const raw = JSON.stringify(Object.assign(readState(), patch))
        if (raw !== localStorage.getItem(STATE_KEY)) localStorage.setItem(STATE_KEY, raw)
      } catch { /* 存储不可用时忽略 */ }
    }
    function clampPos(x, y, w, h) {
      const maxX = Math.max(4, window.innerWidth - w - 4)
      const maxY = Math.max(4, window.innerHeight - h - 4)
      return [Math.min(Math.max(4, x), maxX), Math.min(Math.max(4, y), maxY)]
    }

    // 字体候选（names 供 local() 引用；bold 为真粗体面名）
    const TEXT_FONTS_CJK = [
      { id: 'yahei', label: '微软雅黑', name: 'Microsoft YaHei', names: ['Microsoft YaHei', '微软雅黑'], bold: ['Microsoft YaHei Bold', 'Microsoft YaHei-Bold'] },
      { id: 'simsun', label: '宋体', name: 'SimSun', names: ['SimSun', '宋体'] },
      { id: 'simhei', label: '黑体', name: 'SimHei', names: ['SimHei', '黑体'] },
      { id: 'kaiti', label: '楷体', name: 'KaiTi', names: ['KaiTi', '楷体'] },
      { id: 'fangsong', label: '仿宋', name: 'FangSong', names: ['FangSong', '仿宋'] },
      { id: 'dengxian', label: '等线', name: 'DengXian', names: ['DengXian', '等线'], bold: ['DengXian Bold', 'DengXian-Bold'] },
      { id: 'youyuan', label: '幼圆', name: 'YouYuan', names: ['YouYuan', '幼圆'] },
      { id: 'stzhongsong', label: '华文中宋', name: 'STZhongsong', names: ['STZhongsong', '华文中宋'] },
      { id: 'stkaiti', label: '华文楷体', name: 'STKaiti', names: ['STKaiti', '华文楷体'] },
      { id: 'stfangsong', label: '华文仿宋', name: 'STFangsong', names: ['STFangsong', '华文仿宋'] },
    ]
    const TEXT_FONTS_LATIN = [
      { id: 'georgia', label: 'Georgia', name: 'Georgia', names: ['Georgia'], bold: ['Georgia Bold', 'Georgia-Bold'] },
      { id: 'times', label: 'Times New Roman', name: 'Times New Roman', names: ['Times New Roman'], bold: ['Times New Roman Bold', 'Times New Roman-Bold'] },
      { id: 'garamond', label: 'Garamond', name: 'Garamond', names: ['Garamond'], bold: ['Garamond Bold', 'Garamond-Bold'] },
      { id: 'bookantiqua', label: 'Book Antiqua', name: 'Book Antiqua', names: ['Book Antiqua'], bold: ['Book Antiqua Bold', 'Book Antiqua-Bold'] },
      { id: 'segoe', label: 'Segoe UI', name: 'Segoe UI', names: ['Segoe UI'], bold: ['Segoe UI Bold', 'Segoe UI-Bold'] },
      { id: 'arial', label: 'Arial', name: 'Arial', names: ['Arial'], bold: ['Arial Bold', 'Arial-Bold'] },
    ]
    // 中英分字区间：共享符号（引号/破折号）由排在前面的西文面接住；区间外落回官方栈
    const LATIN_RANGE = 'U+0020-024F, U+1E00-1EFF, U+2010-201F'
    const CJK_RANGE =
      'U+2010-201F, U+2026, U+2E80-2EFF, U+3000-303F, U+3040-30FF, U+3200-33FF, U+3400-4DBF, ' +
      'U+4E00-9FFF, U+F900-FAFF, U+FE30-FE4F, U+FF00-FFEF, U+20000-2A6DF, U+2A700-2EBEF'
    /** 虚拟字族 @font-face：有真粗体面名才写 500–900 规则，否则只留 400 面（Chromium 才会合成粗体）。 */
    function faceCss(family, entry, range) {
      const src = (list) => list.map((n) => 'local("' + n + '")').join(',')
      let out = '@font-face{font-family:"' + family + '";src:' + src(entry.names) + ';unicode-range:' + range + ';}'
      if (entry.bold && entry.bold.length) {
        out += '\n@font-face{font-family:"' + family + '";font-weight:500 900;src:' +
          src(entry.bold) + ',' + src(entry.names) + ';unicode-range:' + range + ';}'
      }
      return out
    }
    // 代码字体候选（仅列本机已装；选中后经官方 setFontFamily('code') 写入）
    const CODE_FONTS = [
      { id: 'consolas', label: 'Consolas', name: 'Consolas' },
      { id: 'cascadia', label: 'Cascadia Code', name: 'Cascadia Code' },
      { id: 'cascadiamono', label: 'Cascadia Mono', name: 'Cascadia Mono' },
      { id: 'courier', label: 'Courier New', name: 'Courier New' },
      { id: 'nsimsun', label: '新宋体', name: 'NSimSun' },
      { id: 'firacode', label: 'Fira Code', name: 'Fira Code' },
      { id: 'jetbrains', label: 'JetBrains Mono', name: 'JetBrains Mono' },
      { id: 'sourcecode', label: 'Source Code Pro', name: 'Source Code Pro' },
    ]
    let fontDetectCtx = null
    // canvas 字宽比对（不用 document.fonts.check：Chromium 对未装字体名恒返回 true）
    function fontAvailable(name) {
      try {
        if (!fontDetectCtx) fontDetectCtx = document.createElement('canvas').getContext('2d')
        const ctx = fontDetectCtx
        if (!ctx) return true // 检测不可用时不隐藏候选
        const TEXT = '字wmWMiIl0O8#@我'
        const width = (font) => {
          ctx.font = font
          return ctx.measureText(TEXT).width
        }
        const quoted = '"' + name + '"'
        return (
          width('32px ' + quoted + ', monospace') !== width('32px monospace') ||
          width('32px ' + quoted + ', sans-serif') !== width('32px sans-serif') ||
          width('32px ' + quoted + ', serif') !== width('32px serif')
        )
      } catch {
        return true
      }
    }
    /** 候选与官方字族表首个名字是否同一字体（英文名 / 本地化名都认）。 */
    function fontMatches(f, first) {
      const want = String(first || '').toLowerCase()
      if (!want) return false
      if (f.name.toLowerCase() === want) return true
      return (f.names || []).some((n) => String(n).toLowerCase() === want)
    }
    function fontChoice(list, id) {
      if (!id) return null
      for (const f of list) if (f.id === id) return f
      return null
    }
    // 官方排印 token（--dsw-font-* / --ds-font-*）读一次缓存；主题未就绪时返回 null，由有限重试兜底。
    let themeFontDecls = null
    let lastThemePreference
    let lastThemeActiveKey
    function readThemeFontDecls() {
      if (themeFontDecls) return themeFontDecls
      const decls = new Map()
      for (const node of document.querySelectorAll('style')) {
        const text = node.textContent || ''
        if (text.indexOf('--dsw-font') === -1 && text.indexOf('--ds-font') === -1) continue
        if (node.id && node.id.indexOf('dsrb-') === 0) continue // 不扫自家样式
        for (const m of text.matchAll(/(--d(?:sw|s)-font[a-z0-9-]+)\s*:\s*([^;{}]+)/g)) {
          decls.set(m[1], m[2].trim())
        }
      }
      if (!decls.get('--dsw-font-family') || !decls.get('--ds-font-family-code')) return null
      themeFontDecls = decls
      return decls
    }
    /** 生成消息行（[data-chat-node-key]）的排印覆盖 CSS；无设置或主题未就绪返回 null。 */
    function buildFontPickCss() {
      const decls = readThemeFontDecls()
      if (!decls) return null
      const cjk = fontChoice(TEXT_FONTS_CJK, state.textFontCjk)
      const lat = fontChoice(TEXT_FONTS_LATIN, state.textFontLatin)
      const lineH = typeof state.lineHeight === 'number' ? state.lineHeight : null
      const letterSp = typeof state.letterSpacing === 'number' ? state.letterSpacing : null
      if (!cjk && !lat && lineH === null && letterSp === null) return null
      const offText = decls.get('--dsw-font-family')
      // 虚拟字族按 西文→中文 排序：共享区间由西文面优先接住
      const faces = []
      const famNames = []
      if (lat) { faces.push(faceCss('dsrb-text-latin', lat, LATIN_RANGE)); famNames.push('"dsrb-text-latin"') }
      if (cjk) { faces.push(faceCss('dsrb-text-cjk', cjk, CJK_RANGE)); famNames.push('"dsrb-text-cjk"') }
      const fam = famNames.length ? 'var(--dsrb-family)' : offText
      const parts = []
      if (famNames.length) {
        // 虚拟字族在前（按区间分流），官方原栈殿后兜底
        parts.push('--dsrb-family:' + famNames.join(', ') + ', ' + offText)
        parts.push('--dsw-font-family:' + fam)
        parts.push('font-family:var(--dsrb-family)') // 无自身字族的后代（如用户气泡正文）继承拿到
      }
      for (const [name, value] of decls) {
        if (name === '--dsw-font-family' || name === '--ds-font-family-code') continue
        let next = value
        if (famNames.length && next.indexOf('var(--dsw-font-family)') !== -1) next = next.split('var(--dsw-font-family)').join(fam)
        // 行距：官方行高 token 有 calc(content/code delta) 与纯 px 两种写法；
        // 0.4.0-alpha.2 的表格 token 带 fallback（var(--dsh-…font-delta-secondary,0px)），同样要放大。
        if (lineH !== null) {
          if (/-line-height$/.test(name)) {
            // 独立行高 token（部分组件直接消费）：纯 px 或 calc(...)
            const trimmed = next.trim()
            const pure = /^(\d+(?:\.\d+)?)px$/.exec(trimmed)
            const calc = /^calc\((.+)\)$/.exec(trimmed)
            if (pure) next = Math.round(Number(pure[1]) * lineH * 2) / 2 + 'px'
            else if (calc) next = 'calc((' + calc[1] + ') * ' + lineH + ')'
          } else {
            next = next
              .replace(
                /(\/\s*)calc\((\d+(?:\.\d+)?)px \+ (var\(--dsh-[a-z0-9-]*font-delta[a-z0-9-]*(?:\s*,\s*[^)]+)?\))\)/g,
                (m, lead, n, expr) => lead + 'calc((' + n + 'px + ' + expr + ') * ' + lineH + ')',
              )
              .replace(/(\/\s*)(\d+(?:\.\d+)?)px/g, (m, lead, n) => lead + Math.round(Number(n) * lineH * 2) / 2 + 'px')
          }
        }
        if (next !== value) parts.push(name + ':' + next)
      }
      if (letterSp !== null) parts.push('letter-spacing:' + letterSp + 'px')
      return faces.join('\n') + '\n[data-chat-node-key]{' + parts.join(';') + '}'
    }

    // 官方宽度：与 ConversationWidthControls 同一套读写；变量必须写在 [data-conversation-content] 自身
    let officialWidthBeforeExt
    function readWidthPreference() {
      try {
        const raw = localStorage.getItem(WIDTH_PREF_KEY)
        if (raw === null) return null
        const value = Number(raw)
        return Number.isFinite(value) && value > 0 ? Math.max(CONTENT_MIN, Math.round(value)) : null
      } catch {
        return null
      }
    }
    function writeWidthPreference(px) {
      try {
        const value = String(px)
        if (localStorage.getItem(WIDTH_PREF_KEY) !== value) localStorage.setItem(WIDTH_PREF_KEY, value)
      } catch { /* 存储不可用时只影响持久化 */ }
    }
    function clearWidthPreference() {
      try { localStorage.removeItem(WIDTH_PREF_KEY) } catch { /* 同上 */ }
    }
    function setStyleProperty(node, name, value) {
      if (node && node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value)
    }
    function removeStyleProperty(node, name) {
      if (node && node.style.getPropertyValue(name)) node.style.removeProperty(name)
    }
    /** 扩展宽度会把官方键 peg 到上限；记下原值（persist=false 仅记内存），插件停用时还原。 */
    function rememberOfficialWidthBeforeExt(persist = true) {
      if (officialWidthBeforeExt === undefined) officialWidthBeforeExt = readWidthPreference()
      if (persist && state.widthOfficialBeforeExt !== officialWidthBeforeExt) {
        state.widthOfficialBeforeExt = officialWidthBeforeExt
        writeState({ widthOfficialBeforeExt: officialWidthBeforeExt })
      }
    }
    function restoreOfficialWidthAfterExt() {
      if (officialWidthBeforeExt === undefined) return
      const previous = officialWidthBeforeExt
      officialWidthBeforeExt = undefined
      state.widthOfficialBeforeExt = undefined
      writeState({ widthOfficialBeforeExt: undefined })
      if (previous === null) clearWidthPreference()
      else writeWidthPreference(previous)
      const t = widthTargets()
      if (!t) return
      if (previous === null) removeStyleProperty(t.container, '--dsh-chat-user-width')
      else {
        const width = Math.min(Math.max(previous, CONTENT_MIN), officialMaxFor(t.column))
        setStyleProperty(t.container, '--dsh-chat-user-width', width + 'px')
      }
    }
    function officialMaxFor(column) {
      return Math.max(CONTENT_MIN, Math.round(column - CONTENT_EDGE_BUDGET))
    }
    function extCapFor(column) {
      return Math.max(CONTENT_MIN, Math.round(column))
    }
    function resolveAutoWidth(column) {
      return Math.max(680, Math.min(column * 0.64, 880))
    }
    function widthTargets() {
      // 0.4 可能同时存在主/嵌入式 occurrence（embedded 宽度自限）：只读写主节点
      const container = document.querySelector('[data-conversation-content]:not([data-conversation-variant="embedded"])') ||
        document.querySelector('[data-conversation-content]')
      if (!container) return null
      return { container, column: container.offsetWidth }
    }
    /** 清掉插件写的两个宽度覆盖变量（0.4 的 end-reserve 推导读 resolved）。 */
    function clearWidthOverrides(container) {
      removeStyleProperty(container, '--dsh-chat-content-width')
      removeStyleProperty(container, '--dsh-chat-content-width-resolved')
    }
    /** 记录当前宽度是否为插件扩展（persist=false 仅改内存，松手/提交时再落盘）。 */
    function markWidthExt(on, persist = true) {
      if (!on && persist) {
        officialWidthBeforeExt = undefined
        state.widthOfficialBeforeExt = undefined
      }
      state.widthExt = on
      if (!persist) return
      if (on) {
        const patch = { widthExt: true }
        if (officialWidthBeforeExt !== undefined) patch.widthOfficialBeforeExt = officialWidthBeforeExt
        writeState(patch)
      } else {
        writeState({ widthExt: false, widthOfficialBeforeExt: undefined })
      }
    }
    /** 应用当前宽度状态；clearAuto=仅用户点“自动”时清官方键，persist=false=滑杆拖动中只改视觉。 */
    function applyWidthState(clearAuto, persist = true, t = null) {
      const target = t || widthTargets()
      if (!target) return
      const { container, column } = target
      if (!(column > 0)) return // 会话尚未排版
      const omax = officialMaxFor(column)
      const cap = extCapFor(column)
      const px = state.widthPx
      if (px == null) {
        if (clearAuto) {
          clearWidthPreference()
          removeStyleProperty(container, '--dsh-chat-user-width')
        } else if (readWidthPreference() == null) {
          removeStyleProperty(container, '--dsh-chat-user-width')
        }
        clearWidthOverrides(container)
        markWidthExt(false, persist)
      } else if (px <= omax) {
        clearWidthOverrides(container)
        if (persist) writeWidthPreference(px)
        setStyleProperty(container, '--dsh-chat-user-width', px + 'px')
        markWidthExt(false, persist)
      } else {
        rememberOfficialWidthBeforeExt(persist)
        if (persist) writeWidthPreference(omax)
        setStyleProperty(container, '--dsh-chat-user-width', omax + 'px')
        const extWidth = Math.min(px, cap) + 'px'
        // 0.4 也从 resolved 推导 composer 宽与停靠面板 inset：两份一起写
        setStyleProperty(container, '--dsh-chat-content-width', extWidth)
        setStyleProperty(container, '--dsh-chat-content-width-resolved', extWidth)
        markWidthExt(true, persist)
      }
    }
    function currentWidthInfo(t = null) {
      const target = t || widthTargets()
      if (!target || !(target.column > 0)) return null
      const { container, column } = target
      const omax = officialMaxFor(column)
      const cap = extCapFor(column)
      const px = state.widthPx
      const extActive = px != null && px > omax
      let shown
      let officialPx = null
      if (px != null) shown = extActive ? Math.min(px, cap) : px
      else {
        const raw = getComputedStyle(container).getPropertyValue('--dsh-chat-user-width').trim()
        officialPx = raw ? Number.parseFloat(raw) : null
        if (Number.isFinite(officialPx)) officialPx = Math.max(CONTENT_MIN, officialPx)
        shown = Math.min(Number.isFinite(officialPx) ? officialPx : resolveAutoWidth(column), cap)
      }
      return { px: shown, auto: px == null && !Number.isFinite(officialPx), ext: extActive, column, min: CONTENT_MIN, max: cap }
    }
    // 漂移修复：官方重发布 / 窗口变化后把状态归位（官方手柄拖动中不插手）
    function normalizeWidthDrift(t = null) {
      if (officialDragging) return
      applyWidthState(false, true, t || widthTargets())
    }

    // 字号（官方直连 + 超范围缩放层）
    const fontState = { official: null, code: null, codeFamily: '', textFamily: '', terminal: null, terminalFamily: '' }
    let fontSvc = null
    let roleSizeSupported = false // setFontSize(role, px) 角色形
    let familySupported = false // setFontFamily(role, value)
    function fallbackBasePx() {
      const inline = Number.parseFloat(document.body.style.getPropertyValue(CONTENT_FONT_SIZE_VARIABLE))
      return Number.isFinite(inline) && inline > 0 ? inline : 14
    }
    /** 当前字号：官方范围内纯官方；超出用 官方值 × 倍率 缩放层补齐。 */
    function applyFont() {
      const tag = document.getElementById(FONT_STYLE_ID)
      if (!tag) return
      const base = fontState.official ?? fallbackBasePx()
      const target = typeof state.fontPx === 'number' ? state.fontPx : base
      const scale = target / base
      const root = document.documentElement
      setStyleProperty(root, '--dsrb-font-base', base + 'px')
      setStyleProperty(root, '--dsrb-font-scale', String(scale))
      const disabled = Math.abs(scale - 1) < 0.001 // 无缩放时彻底停用缩放层
      if (tag.disabled !== disabled) tag.disabled = disabled
    }
    function officialSetFontSize(role, px) {
      if (!fontSvc || !roleSizeSupported) return
      try { fontSvc.setFontSize(role, px) } catch { /* 官方校验拒绝，静默忽略 */ }
    }
    /** value 为逗号分隔的字体列表，空串恢复默认栈。 */
    function officialSetFontFamily(role, value) {
      if (!fontSvc || !familySupported) return
      try { fontSvc.setFontFamily(role, value) } catch { /* 静默忽略 */ }
    }
    function writeOfficialFont(px) {
      if (fontState.official === px) return
      officialSetFontSize('text', px)
    }
    // 工具
    /** 清空容器：先显式 remove 元素，再兜底 textContent（仿真/真实 DOM 都彻底）。 */
    function clearChildren(node) {
      if (!node) return
      for (const child of [...(node.children || [])]) {
        try { if (typeof child.remove === 'function') child.remove() } catch { /* 忽略 */ }
      }
      node.textContent = ''
    }
    function el(tag, className, text) {
      const node = document.createElement(tag)
      if (className) node.className = className
      if (text !== undefined) node.textContent = text
      return node
    }
    function styleTag(id, css) {
      const tag = el('style')
      tag.id = id
      tag.textContent = css
      return tag
    }
    /** 整行可点：鼠标点击显式翻转；键盘（click 目标为 input）走原生 change。 */
    function bindRowToggle(row, toggle, apply) {
      row.addEventListener('click', (e) => {
        if (e.target === toggle) return
        e.preventDefault()
        toggle.checked = !toggle.checked
        toggle.setAttribute('aria-checked', toggle.checked ? 'true' : 'false')
        apply()
      })
    }

    // 插件本体：React 槽位 + locale + 主题服务
    let React = null
    try { React = require('react') } catch { React = null }

    const LOCALE_NS = 'dshHappyReader'
    let activeLocaleNs = LOCALE_NS // 热重载时旧命名空间可能尚未注销：备用命名空间避免复用将失效的字典
    const TEXTS = {
      zh: {
        panelTitle: 'Happy Reader', hintClose: '点面板外关闭', close: '关闭',
        dragHint: '面板任意空白处可拖动 · 双击标题栏复位',
        fabTitle: 'Happy Reader（拖动可移动）',
        hideComposerTitle: '隐藏输入框', hideComposerSub: '收起底部输入区',
        hideTopTitle: '隐藏上边栏', hideTopSub: '收起会话标题栏',
        copyMarkdown: '复制为 Markdown', copyMarkdownTitle: '复制选区为 Markdown',
        typeRowTitle: '行距 / 字距', typeRowSub: '默认 = 官方原样',
        lineHeight: '行距 ', letterSpacing: '字距 ', defaultText: '默认',
        fontSize: '字号 ', fontSizeSync: '与官方设置同步',
        codeFontSizeSub: '与官方设置同步（10–16）',
        textFontTitle: '正文字体',
        cjkLabel: '中文', latinLabel: '西文',
        codeFontTitle: '代码字体', codeFontSub: '与官方设置同步 · 仅显示本机已装字体',
        widthTitle: '内容宽度 ', widthSub: '与官方手柄同步', widthAuto: '自动',
        widthUnavailable: '—（打开会话后可用）',
        fullscreenTitle: '全屏', fullscreenSub: '铺满屏幕 · Esc 退出',
        fontDefaultOption: '默认（官方）', minus: '减小', plus: '增大',
        splitTitle: '中英分设', splitSub: '中文 / 西文分别选择 · 本机字体',
        textBaseTitle: '官方正文字体', textBaseSub: '基础字族；中英分设优先',
        terminalFontTitle: '终端字体', terminalFontSub: '与官方设置同步 · 侧栏终端',
        terminalFontSizeSub: '与官方设置同步（10–20）',
        customFontOption: '自定义…', currentFontPrefix: '当前：', fontRowLabel: '字体', sizeRowLabel: '字号 ',
        customFontPlaceholder: '字体名，可用逗号分隔多个',
        groupSummarySplit: '中英分设', groupSummaryOfficial: '官方字体',
        settingsCjkTitle: '正文字体 · 中文', settingsCjkDesc: '只作用于汉字与中文标点；仅显示本机已装字体',
        settingsLatinTitle: '正文字体 · 西文', settingsLatinDesc: '只作用于字母、数字与西文标点；仅显示本机已装字体',
      },
      en: {
        panelTitle: 'Happy Reader', hintClose: 'Click outside to close', close: 'Close',
        dragHint: 'Drag any empty area to move · double-click the title to reset',
        fabTitle: 'Happy Reader (drag to move)',
        hideComposerTitle: 'Hide composer', hideComposerSub: 'Collapse the input area',
        hideTopTitle: 'Hide title bar', hideTopSub: 'Collapse the session title bar',
        copyMarkdown: 'Copy as Markdown', copyMarkdownTitle: 'Copy selection as Markdown',
        typeRowTitle: 'Line & letter spacing', typeRowSub: 'Default = official',
        lineHeight: 'Line ', letterSpacing: 'Letter ', defaultText: 'Default',
        fontSize: 'Font size ', fontSizeSync: 'Synced with official settings',
        codeFontSizeSub: 'Synced with official settings (10–16)',
        textFontTitle: 'Body font',
        cjkLabel: 'Chinese', latinLabel: 'Latin',
        codeFontTitle: 'Code font', codeFontSub: 'Synced with official settings · installed fonts only',
        widthTitle: 'Content width ', widthSub: 'Synced with the official handle', widthAuto: 'Auto',
        widthUnavailable: '— (open a session first)',
        fullscreenTitle: 'Fullscreen', fullscreenSub: 'Fill the screen · Esc to exit',
        fontDefaultOption: 'Default (official)', minus: 'Decrease', plus: 'Increase',
        splitTitle: 'Chinese / Latin split', splitSub: 'Pick each side separately · installed fonts',
        textBaseTitle: 'Official body font', textBaseSub: 'Base family; the split takes precedence',
        terminalFontTitle: 'Terminal font', terminalFontSub: 'Synced with official settings · sidebar terminal',
        terminalFontSizeSub: 'Synced with official settings (10–20)',
        customFontOption: 'Custom…', currentFontPrefix: 'Current: ', fontRowLabel: 'Font', sizeRowLabel: 'Size ',
        customFontPlaceholder: 'Font names, comma separated',
        groupSummarySplit: 'split', groupSummaryOfficial: 'official font',
        settingsCjkTitle: 'Body font · Chinese', settingsCjkDesc: 'Applies to Han characters and Chinese punctuation only; installed fonts only',
        settingsLatinTitle: 'Body font · Latin', settingsLatinDesc: 'Applies to letters, digits and Latin punctuation only; installed fonts only',
      },
    }
    function fallbackT(key) {
      return TEXTS.zh[key] ?? key
    }
    let t = fallbackT

    // 挂载句柄（槽位宿主 ref ↔ 实体生命周期）
    let ui = null
    let hostNode = null
    let hostDispose = null
    let overlayAlive = false
    let settingsHost = null
    let settingsDispose = null
    let settingsRefresh = null
    let settingsAlive = false
    let remounting = false // 语言切换等就地重挂：不算插件停用，不退出全屏
    let shortcutActions = null // 当前实体提供的动作；未挂载时快捷键命令 pass
    let shortcutHintCatalog = null // 官方快捷键目录
    let shortcutHintNodes = null // { 命令 id: { hint, input } }
    let copySelectionMarkdown = null // 当前实体的“复制为 Markdown”
    let copyActionBusy = false // 剪贴板写入在途时忽略重复点击

    /** 把官方有效键位同步到面板行内提示。 */
    function refreshShortcutHints() {
      if (!shortcutHintNodes) return
      const rows = shortcutHintCatalog && typeof shortcutHintCatalog.getSnapshot === 'function'
        ? shortcutHintCatalog.getSnapshot() : []
      for (const [id, target] of Object.entries(shortcutHintNodes)) {
        const row = rows.find((item) => item.id === id)
        const keys = row && Array.isArray(row.keys) ? row.keys : []
        target.hint.textContent = ''
        for (const key of keys) {
          target.hint.append(el(key === '+' ? 'span' : 'kbd', key === '+' ? 'dsrb-keySeparator' : 'dsrb-key', key))
        }
        target.hint.style.display = keys.length ? '' : 'none'
        if (row && row.aria) target.input.setAttribute('aria-keyshortcuts', row.aria)
        else if (typeof target.input.removeAttribute === 'function') target.input.removeAttribute('aria-keyshortcuts')
      }
    }

    /** 官方主题快照 → 字号/字体族桥接。 */
    function syncTheme(snap) {
      const sizes = snap && snap.fontSizes
      const families = snap && snap.fontFamilies
      const text = sizes && typeof sizes.text === 'number' ? sizes.text : null
      if (typeof text === 'number' && text > 0) fontState.official = text
      if (sizes && typeof sizes.code === 'number') {
        fontState.code = sizes.code
      } else {
        const inlineCode = Number.parseFloat(document.body.style.getPropertyValue('--dsh-code-font-size'))
        if (Number.isFinite(inlineCode) && inlineCode > 0) fontState.code = Math.round(inlineCode)
      }
      if (sizes && typeof sizes.terminal === 'number') {
        fontState.terminal = sizes.terminal
      } else {
        const inlineTerm = Number.parseFloat(document.body.style.getPropertyValue('--dsh-terminal-font-size'))
        if (Number.isFinite(inlineTerm) && inlineTerm > 0) fontState.terminal = Math.round(inlineTerm)
      }
      const prevTextFamily = fontState.textFamily
      if (families && typeof families.text === 'string') fontState.textFamily = families.text
      if (families && typeof families.code === 'string') fontState.codeFamily = families.code
      if (families && typeof families.terminal === 'string') fontState.terminalFamily = families.terminal
      const prevPref = lastThemePreference
      if (snap && typeof snap.preference === 'string') lastThemePreference = snap.preference
      // 主题切换三路径：preference 改变 / active.id 改变 / 系统明暗切到另一套 colorScheme。
      // 不用 0.4 的 revision：字号/字体变化也会让它 +1，会无谓作废字体 token 缓存。
      const activeKey = snap && snap.active ? String(snap.active.id || '') + '|' + String(snap.active.colorScheme || '') : null
      const prevActiveKey = lastThemeActiveKey
      if (activeKey !== null) lastThemeActiveKey = activeKey
      const themeSwitched = prevPref !== undefined && lastThemePreference !== prevPref
      const activeSwitched = prevActiveKey !== undefined && activeKey !== null && activeKey !== prevActiveKey
      const themeChanged = themeSwitched || activeSwitched
      if (prevTextFamily !== fontState.textFamily || themeChanged) themeFontDecls = null
      // 官方字号是 10–22px 的权威来源：启动/外部变化只采纳，不反写；>22 的绝对值保留给缩放层
      const prevFontPx = state.fontPx
      if (typeof fontState.official === 'number') {
        if (typeof state.fontPx !== 'number') state.fontPx = fontState.official
        else if (state.fontPx <= FONT_OFFICIAL_MAX) state.fontPx = fontState.official
      }
      if (state.fontPx !== prevFontPx) writeState({ fontPx: state.fontPx })
      if (ui) ui.renderFontRow()
      refreshThemeUi(prevTextFamily, themeChanged)
    }

    /** 主题/字号变化后刷新已挂载的 UI。 */
    function refreshThemeUi(prevTextFamily, themeChanged) {
      if (!ui) return
      ui.renderCodeSizeRow()
      ui.renderCodeFontRow()
      ui.renderTerminalSizeRow()
      ui.renderTerminalFontRow()
      ui.renderTextBaseRow()
      ui.applyFont()
      if (prevTextFamily !== fontState.textFamily || themeChanged) ui.refreshFontPick()
      ui.renderGroupSummaries()
    }

    /** 官方选区胶囊里的次级动作：复制为 Markdown。 */
    function HappyReaderCopyAction(props) {
      const p = props || {}
      // 官方 slot 的 t 优先；热重载空窗期 p.t 可能返回键名，回退到本实例的 t
      const fromSlot = typeof p.t === 'function' ? p.t('copyMarkdown') : null
      const label = fromSlot && fromSlot !== 'copyMarkdown' ? fromSlot : t('copyMarkdown')
      return React.createElement('button', {
        type: 'button',
        className: 'dsrb-sel-action',
        'aria-label': label,
        onPointerDown: (event) => { if (event && typeof event.preventDefault === 'function') event.preventDefault() },
        onClick: async () => {
          if (copyActionBusy) return
          // owner 的 readText() 是选区仍有效的权威判据：无效时静默让行
          let selected = null
          const hasSelectionCheck = typeof p.readText === 'function'
          if (hasSelectionCheck) {
            try { selected = p.readText() } catch { selected = null }
            if (!selected) return
          }
          const copyFn = copySelectionMarkdown
          if (typeof copyFn !== 'function') {
            if (typeof p.dismiss === 'function') p.dismiss()
            return
          }
          copyActionBusy = true
          let ok = false
          try {
            ok = await copyFn()
          } catch {
            ok = false
          } finally {
            copyActionBusy = false
          }
          if (!ok) return
          // 等待剪贴板期间插件已停用/重挂：不操作旧胶囊
          if (copySelectionMarkdown !== copyFn) return
          // 等待期间选区已变化：不误清新选区
          if (hasSelectionCheck) {
            let current = null
            try { current = p.readText() } catch { current = null }
            if (current !== selected) return
          }
          if (typeof p.clearSelection === 'function') p.clearSelection()
          if (typeof p.dismiss === 'function') p.dismiss()
        },
      }, label)
    }

    /** 零尺寸槽位宿主；实体在 ref 挂载时创建。 */
    function HappyReaderOverlay() {
      return React.createElement('div', { className: 'dsrb-slot-host', ref: overlayHostRef })
    }
    function overlayHostRef(node) {
      if (node) {
        hostNode = node
        if (!hostDispose) hostDispose = mount(node)
      } else if (hostDispose) {
        try { hostDispose() } catch { /* 拆除失败不阻塞 */ }
        hostDispose = null
        hostNode = null
      }
    }
    function remount() {
      remounting = true
      try {
        if (overlayAlive && hostNode) {
          if (hostDispose) { try { hostDispose() } catch { /* 忽略 */ } }
          hostDispose = mount(hostNode)
        }
        if (settingsAlive && settingsHost) {
          if (settingsDispose) { try { settingsDispose() } catch { /* 忽略 */ } }
          settingsDispose = mountSettingsRows(settingsHost)
        }
      } finally {
        remounting = false
      }
    }

    /** 本机已装字体（三套候选共用一次检测）。 */
    let installedCache = null
    function installedFonts(role) {
      if (!installedCache) {
        installedCache = {
          cjk: TEXT_FONTS_CJK.filter((f) => fontAvailable(f.name)),
          latin: TEXT_FONTS_LATIN.filter((f) => fontAvailable(f.name)),
          code: CODE_FONTS.filter((f) => fontAvailable(f.name)),
        }
        fontDetectCtx = null // 检测完成即释放 canvas 上下文
      }
      if (role === 'text') {
        if (!installedCache.text) {
          installedCache.text = installedCache.cjk.concat(
            installedCache.latin.filter((f) => !installedCache.cjk.some((c) => c.name === f.name)),
          )
        }
        return installedCache.text
      }
      return installedCache[role] || []
    }
    /** 默认（官方）+ 本机已装候选。 */
    function fillFontOptions(select, list) {
      clearChildren(select)
      const def = el('option', null, t('fontDefaultOption'))
      def.value = ''
      select.append(def)
      for (const f of list) {
        const opt = el('option', null, f.label)
        opt.value = f.id
        select.append(opt)
      }
    }

    /** 正文字体写入口（浮动面板与官方设置行共用）。 */
    function commitTextFont(role, id) {
      const next = id && fontChoice(installedFonts(role), id) ? id : null
      if (role === 'cjk') state.textFontCjk = next
      else state.textFontLatin = next
      writeState({ textFontCjk: state.textFontCjk, textFontLatin: state.textFontLatin })
      if (ui && typeof ui.applyTextFonts === 'function') ui.applyTextFonts()
      if (settingsRefresh) settingsRefresh()
    }

    /** 官方「通用设置」里的两行正文字体（settings.general.item 槽位组件）。 */
    function HappyReaderSettingsFonts() {
      return React.createElement('div', { className: 'dsrb-settings', ref: settingsHostRef })
    }
    function settingsHostRef(node) {
      if (node) {
        settingsHost = node
        if (!settingsDispose) settingsDispose = mountSettingsRows(node)
      } else {
        if (settingsDispose) { try { settingsDispose() } catch { /* 拆除失败不阻塞 */ } }
        settingsDispose = null
        settingsHost = null
        settingsAlive = false
      }
    }
    /** 官方 FontFamilyRow 规格的两行字体下拉；返回清理函数。 */
    function mountSettingsRows(host) {
      try {
        settingsAlive = true
        clearChildren(host)
        const makeRow = (role, titleKey, descKey) => {
          const row = el('div', 'dsrb-set-row')
          const text = el('div')
          text.append(el('div', 'dsrb-set-title', t(titleKey)), el('div', 'dsrb-set-desc', t(descKey)))
          const select = el('select', 'dsrb-set-select')
          select.setAttribute('aria-label', t(titleKey))
          fillFontOptions(select, installedFonts(role))
          select.value = (role === 'cjk' ? state.textFontCjk : state.textFontLatin) ?? ''
          select.addEventListener('change', () => commitTextFont(role, select.value))
          row.append(text, select)
          return { row, select }
        }
        const cjk = makeRow('cjk', 'settingsCjkTitle', 'settingsCjkDesc')
        const latin = makeRow('latin', 'settingsLatinTitle', 'settingsLatinDesc')
        host.append(cjk.row, latin.row)
        settingsRefresh = () => {
          cjk.select.value = state.textFontCjk ?? ''
          latin.select.value = state.textFontLatin ?? ''
        }
        return () => {
          settingsAlive = false
          settingsRefresh = null
          clearChildren(host)
        }
      } catch (err) {
        console.warn('[dsh-happy-reader] 设置行初始化失败：', err)
        settingsAlive = false
        settingsRefresh = null
        try { clearChildren(host) } catch { /* 忽略 */ }
        return () => {}
      }
    }

    function apply(ctx) {
      try {
        // 热重载会再次执行本客户端：先拆旧实例，再清遗留节点，最后重建
        const prevDispose = window.__dsrbDispose
        if (typeof prevDispose === 'function') {
          try { prevDispose() } catch { /* 旧实例拆除失败也不阻塞重建 */ }
        }
        for (const staleId of [FAB_ID, PANEL_ID, STYLE_ID, HIDE_STYLE_ID, HIDE_TOP_STYLE_ID, FONT_STYLE_ID, FONT_PICK_STYLE_ID, FS_STYLE_ID]) {
          const staleNode = document.getElementById(staleId)
          if (staleNode) staleNode.remove()
        }
        for (const staleHost of document.querySelectorAll('.dsrb-slot-host.dsrb-standalone')) staleHost.remove()
        for (const staleRow of document.querySelectorAll('.dsrb-set-row')) staleRow.remove()

        // 每次 apply 都从官方服务重新取文案/主题/字体
        t = fallbackT
        activeLocaleNs = LOCALE_NS
        shortcutHintCatalog = null
        themeFontDecls = null
        lastThemePreference = undefined
        lastThemeActiveKey = undefined
        installedCache = null
        fontDetectCtx = null
        fontSvc = null
        roleSizeSupported = false
        familySupported = false
        Object.assign(fontState, { official: null, code: null, codeFamily: '', textFamily: '', terminal: null, terminalFamily: '' })

        state = readState()
        // 归一化已保存状态（主题同步先用到 fontPx）
        state.open = !!state.open
        state.hideComposer = !!state.hideComposer
        state.hideTop = !!state.hideTop
        state.x = typeof state.x === 'number' ? state.x : null
        state.y = typeof state.y === 'number' ? state.y : null
        if (typeof state.fontPx === 'number') {
          state.fontPx = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(state.fontPx)))
        } else {
          state.fontPx = null
        }
        if (typeof state.widthPx !== 'number' || !(state.widthPx > 0)) state.widthPx = null
        else state.widthPx = Math.max(CONTENT_MIN, Math.round(state.widthPx)) // 旧/损坏值不往下写
        state.widthExt = typeof state.widthExt === 'boolean' ? state.widthExt : null // null=旧版状态，启动时推断
        const savedOfficial = state.widthOfficialBeforeExt
        officialWidthBeforeExt = state.widthExt === true
          ? (typeof savedOfficial === 'number' || savedOfficial === null ? savedOfficial : readWidthPreference())
          : undefined
        if (typeof state.lineHeight === 'number') {
          const lh = Math.min(LINEH_MAX, Math.max(LINEH_MIN, Math.round(state.lineHeight * 10) / 10))
          state.lineHeight = lh > LINEH_MIN ? lh : null
        } else state.lineHeight = null
        if (typeof state.letterSpacing === 'number') {
          const ls = Math.min(LETTERSP_MAX, Math.max(LETTERSP_MIN, Math.round(state.letterSpacing * 10) / 10))
          state.letterSpacing = ls !== 0 ? ls : null
        } else state.letterSpacing = null
        state.panelX = typeof state.panelX === 'number' ? state.panelX : null
        state.panelY = typeof state.panelY === 'number' ? state.panelY : null
        state.panelH = typeof state.panelH === 'number' && state.panelH > 0 ? state.panelH : null
        // 字体折叠组默认全收起（记忆用户选择）
        if (state.groupsVersion !== GROUPS_VERSION) {
          state.groups = { text: false, code: false, terminal: false }
          state.groupsVersion = GROUPS_VERSION
          writeState({ groups: state.groups, groupsVersion: GROUPS_VERSION })
        } else {
          if (!state.groups || typeof state.groups !== 'object') state.groups = {}
          state.groups.text = typeof state.groups.text === 'boolean' ? state.groups.text : false
          state.groups.code = typeof state.groups.code === 'boolean' ? state.groups.code : false
          state.groups.terminal = typeof state.groups.terminal === 'boolean' ? state.groups.terminal : false
        }

        // 本地化：注册字典 + 绑定 t；语言切换时就地重挂刷新文案
        ctx.inject(['locale'], (lctx) => {
          const loc = lctx.locale
          const dicts = { zh: TEXTS.zh, en: TEXTS.en }
          let registered = false
          let regErr = null
          try {
            lctx.effect(() => loc.register(LOCALE_NS, dicts), 'dsh-happy-reader: 语言字典')
            registered = true
          } catch (err) {
            // 热重载时旧命名空间可能尚在：改用本实例独占的命名空间，避免绑定到即将被注销的旧字典
            regErr = err
            const alt = LOCALE_NS + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
            try {
              lctx.effect(() => loc.register(alt, dicts), 'dsh-happy-reader: 语言字典（备用）')
              activeLocaleNs = alt
              registered = true
              regErr = null
            } catch { /* 保持 regErr，下面探测旧字典 */ }
          }
          let bound = null
          try {
            if (typeof loc.bind === 'function') bound = loc.bind(activeLocaleNs)
          } catch { /* 视为不可用 */ }
          let usable = registered && typeof bound === 'function'
          if (!usable && typeof bound === 'function' && activeLocaleNs !== LOCALE_NS) {
            try {
              bound = loc.bind(LOCALE_NS)
              usable = typeof bound === 'function' && bound('panelTitle') !== 'panelTitle'
            } catch { /* 视为不可用 */ }
          }
          if (usable) {
            t = bound
            if (!registered) console.warn('[dsh-happy-reader] 语言字典沿用旧命名空间（可能随后失效）：', regErr || '')
          } else {
            console.warn('[dsh-happy-reader] 语言服务不可用（沿用内置中文）：', regErr || 'bind failed')
          }
          remount()
          lctx.on('locale/change', () => remount())
        })

        // 主题服务：字号/字体族桥接
        ctx.inject(['theme'], (tctx) => {
          fontSvc = tctx.theme
          // 能力按函数形状判定
          roleSizeSupported = !!(fontSvc && typeof fontSvc.setFontSize === 'function' && fontSvc.setFontSize.length >= 2)
          familySupported = !!(fontSvc && typeof fontSvc.setFontFamily === 'function')
          tctx.on('theme/change', (snap) => syncTheme(snap))
          try {
            syncTheme(tctx.theme.getTheme())
          } catch {
            if (ui) ui.applyFont()
          }
        })

        // 会话切换后复核宽度（不轮询 DOM）
        ctx.inject(['sessions'], (sctx) => {
          const list = sctx.sessions && sctx.sessions.list
          if (!list || typeof list.subscribe !== 'function') return
          try {
            sctx.effect(() => list.subscribe(() => {
              if (ui && ui.scheduleWidthRefresh) ui.scheduleWidthRefresh()
            }), 'dsh-happy-reader: 会话切换复核宽度')
          } catch (err) {
            console.warn('[dsh-happy-reader] 会话订阅失败：', err)
          }
        })

        // 官方快捷键：自动出现在「通用设置 → 快捷键」速查，动作由当前实体提供
        ctx.inject(['shortcuts'], (sctx) => {
          const shortcuts = sctx.shortcuts
          if (!shortcuts || typeof shortcuts.register !== 'function') return
          // 默认键位：desktop 三端统一 primary+alt；Web 仅 macos/windows 支持该组合（linux 省略即不绑定）。
          // 官方 browser.new 占用 web:macos / web:windows 的 Cmd/Ctrl+Alt+T，hideTop 不声明 Web 默认。
          const defaultBindings = (code, web = true) => {
            const modifiers = ['primary', 'alt']
            const defaults = {
              'desktop:macos': { code, modifiers },
              'desktop:windows': { code, modifiers },
              'desktop:linux': { code, modifiers },
            }
            if (web) {
              defaults['web:macos'] = { code, modifiers }
              defaults['web:windows'] = { code, modifiers }
            }
            return defaults
          }
          const command = (id, labelKey, aliases, code, action, web = true) => ({
            id,
            label: () => t(labelKey),
            aliases,
            defaults: defaultBindings(code, web),
            regions: ['page', 'editable', 'terminal'],
            modals: [],
            resolve: (context) => {
              if (context && context.modal != null) return { status: 'blocked', reason: 'modal' }
              if (!shortcutActions || typeof shortcutActions[action] !== 'function') return { status: 'pass' }
              return { status: 'handled', run: () => shortcutActions[action]() }
            },
          })
          const commands = [
            command('happyReader.hideComposer', 'hideComposerTitle',
              ['hide composer', 'hide input', 'reader input'], 'KeyI', 'hideComposer'),
            command('happyReader.hideTop', 'hideTopTitle',
              ['hide title bar', 'hide top bar', 'reader top'], 'KeyT', 'hideTop', false),
            command('happyReader.copyMarkdown', 'copyMarkdownTitle',
              ['copy markdown', 'copy selection as markdown', 'reader copy'], 'KeyM', 'copyMarkdown'),
          ]
          for (const def of commands) {
            try {
              sctx.effect(() => {
                try {
                  return shortcuts.register(def)
                } catch (err) {
                  // 官方会同时校验所有 runtime:platform 的默认键位：其它运行端的冲突不应拖累当前端。
                  // 先仅保留当前运行端的默认键位重试；仍冲突再退回未绑定，命令仍出现在快捷键设置里。
                  const root = document.documentElement
                  const desktop = !!(root && root.dataset && root.dataset.platform !== undefined)
                  const scope = desktop ? 'desktop:' : 'web:'
                  const scoped = {}
                  for (const [key, value] of Object.entries(def.defaults || {})) {
                    if (key.indexOf(scope) === 0) scoped[key] = value
                  }
                  console.warn('[dsh-happy-reader] 快捷键默认绑定不可用，改为当前运行端默认或未绑定：', def.id, err)
                  try { return shortcuts.register({ ...def, defaults: scoped }) } catch {
                    try { return shortcuts.register({ ...def, defaults: {} }) } catch { return () => {} }
                  }
                }
              }, 'dsh-happy-reader: 快捷键 ' + def.id)
            } catch (err) {
              console.warn('[dsh-happy-reader] 快捷键注册失败：', def.id, err)
            }
          }
          // 面板快捷键提示跟随官方目录（用户改键/清除后刷新）
          shortcutHintCatalog = shortcuts.catalog || null
          sctx.effect(() => {
            refreshShortcutHints()
            const catalog = shortcuts.catalog
            if (!catalog || typeof catalog.subscribe !== 'function') return () => {}
            try {
              const off = catalog.subscribe(() => refreshShortcutHints())
              return typeof off === 'function' ? off : () => {}
            } catch (err) {
              console.warn('[dsh-happy-reader] 快捷键提示订阅失败：', err)
              return () => {}
            }
          }, 'dsh-happy-reader: 快捷键提示')
        })

        // 渲染面：全部走官方槽位（shell.overlay / settings.general.item / conversation.chat.selection-actions）
        if (React && ctx.slots && typeof ctx.slots.inject === 'function') {
          try {
            ctx.slots.inject('shell.overlay', () => ctx.slots.register({
              name: 'shell.overlay',
              id: 'dsh-happy-reader',
              order: -1, // 排在官方 overlay 之前：右键菜单/提示条盖在插件之上
              locale: activeLocaleNs,
            }, HappyReaderOverlay))
          } catch (err) {
            console.warn('[dsh-happy-reader] shell.overlay 注册失败：', err)
          }
          // 通用设置 → 字号大小下方：两行正文字体（中文 / 西文）
          try {
            ctx.slots.inject('settings.general.item', () => ctx.slots.register({
              name: 'settings.general.item',
              id: 'dsh-happy-reader.fonts',
              order: 11.5,
              locale: activeLocaleNs,
            }, HappyReaderSettingsFonts))
          } catch (err) {
            console.warn('[dsh-happy-reader] 设置行注册失败：', err)
          }
          // 选区胶囊次级动作：与官方“引用文本”并排
          try {
            ctx.slots.inject('conversation.chat.selection-actions', () => ctx.slots.register({
              name: 'conversation.chat.selection-actions',
              id: 'dsh-happy-reader.copy',
              order: 10,
              locale: activeLocaleNs,
            }, HappyReaderCopyAction))
          } catch (err) {
            console.warn('[dsh-happy-reader] 选区动作注册失败：', err)
          }
        } else {
          console.warn(React ? '[dsh-happy-reader] 官方 slot 服务不可用，插件不挂载' : '[dsh-happy-reader] 缺少 react 模块，插件不挂载')
        }

        ctx.effect(() => () => {
          if (hostDispose) {
            try { hostDispose() } catch { /* 忽略 */ }
            hostDispose = null
          }
          // 停用时立即移除设置页插件行（不等 React 迟到的卸载）
          if (settingsDispose) {
            try { settingsDispose() } catch { /* 忽略 */ }
            settingsDispose = null
          }
          settingsHost = null
          settingsRefresh = null
          settingsAlive = false
          // 不清 window.__dsrbDispose：新实例可能已接管；旧句柄幂等
        }, 'dsh-happy-reader: 槽位实体')
      } catch (err) {
        console.error('[dsh-happy-reader] 挂载失败：', err)
      }
    }

    /** 实体：构建面板/按钮/监听/定时器并放入槽位宿主；返回清理函数。 */
    function mount(host) {
      let disposed = false
      overlayAlive = true
      try {
        // 样式表：基础外观 + 各功能覆盖层
        const style = styleTag(STYLE_ID, CSS)
        const hideTag = styleTag(HIDE_STYLE_ID, HIDE_CSS)
        const hideTopTag = styleTag(HIDE_TOP_STYLE_ID, HIDE_TOP_CSS)
        const fontTag = styleTag(FONT_STYLE_ID, FONT_CSS)
        const fontPickTag = styleTag(FONT_PICK_STYLE_ID, '') // 未选择字体 / 主题未就绪时保持停用
        const fsTag = styleTag(FS_STYLE_ID, FS_CSS) // 常驻；仅全屏标记存在时匹配
        host.append(style, hideTag, hideTopTag, fontTag, fontPickTag, fsTag)
        // disabled 须在挂入文档后设置，否则未连接样式表的设置会被忽略
        hideTag.disabled = !state.hideComposer
        hideTopTag.disabled = !state.hideTop
        fontTag.disabled = true // applyFont 决定是否启用
        fontPickTag.disabled = true

        // 悬浮圆钮
        const fab = el('button', 'dsrb-fab', 'Aa')
        fab.id = FAB_ID
        fab.type = 'button'
        fab.title = t('fabTitle')
        fab.setAttribute('aria-label', t('fabTitle'))
        fab.setAttribute('data-window-drag-exclude', '') // macOS 浮层控件不参与窗口拖拽
        const [fx, fy] = clampPos(
          state.x ?? window.innerWidth - FAB_SIZE - 16,
          state.y ?? window.innerHeight - FAB_SIZE - 16,
          FAB_SIZE,
          FAB_SIZE,
        )
        fab.style.left = fx + 'px'
        fab.style.top = fy + 'px'
        host.appendChild(fab)

        // 面板
        const panel = el('div', 'dsrb-panel')
        panel.id = PANEL_ID
        panel.setAttribute('role', 'region')
        panel.setAttribute('aria-label', t('panelTitle'))
        panel.setAttribute('data-window-drag-exclude', '')

        const headRow = el('div', 'dsrb-head')
        const title = el('h4', null, t('panelTitle'))
        const headHint = el('span', 'dsrb-headHint', t('hintClose'))
        const closeBtn = el('button', 'dsrb-x', '×')
        closeBtn.type = 'button'
        closeBtn.title = t('close')
        closeBtn.setAttribute('aria-label', t('close'))
        headRow.append(title, headHint, closeBtn)

        /** 开关行：36×20 role=switch；整条可点由 bindRowToggle 绑定。 */
        function makeSwitchRow(titleText, subText, withShortcut) {
          const row = el('div', 'dsrb-row dsrb-row-click')
          const box = el('span', 'dsrb-switch') // 非 label：避免原生转发点击
          const input = el('input')
          input.type = 'checkbox'
          input.setAttribute('role', 'switch')
          input.setAttribute('aria-checked', 'false')
          input.setAttribute('aria-label', titleText)
          box.append(input, el('span'))
          const main = el('div', 'dsrb-rowMain')
          const title = el('div', 'dsrb-rowTitle', titleText)
          const sub = el('div', 'dsrb-rowSub', subText)
          const hint = withShortcut ? el('span', 'dsrb-keys') : null
          if (hint) hint.setAttribute('aria-hidden', 'true')
          main.append(title, sub)
          if (hint) main.append(hint)
          row.append(box, main)
          return { row, input, hint }
        }
        const { row: rowHide, input: hideToggle, hint: hideComposerHint } = makeSwitchRow(t('hideComposerTitle'), t('hideComposerSub'), true)

        const { row: rowTop, input: topToggle, hint: hideTopHint } = makeSwitchRow(t('hideTopTitle'), t('hideTopSub'), true)
        const shortcutHintMap = {
          'happyReader.hideComposer': { hint: hideComposerHint, input: hideToggle },
          'happyReader.hideTop': { hint: hideTopHint, input: topToggle },
        }
        shortcutHintNodes = shortcutHintMap
        refreshShortcutHints()

        // 行距 / 字距（默认 = 官方原样）
        const rowType = el('div', 'dsrb-row')
        const typeMain = el('div', 'dsrb-rowMain')
        typeMain.append(el('div', 'dsrb-rowTitle', t('typeRowTitle')), el('div', 'dsrb-rowSub', t('typeRowSub')))
        const typePair = el('div', 'dsrb-pair')
        const lhCol = el('div', 'dsrb-pairCol')
        const lhMini = el('div', 'dsrb-mini')
        const lhVal = el('b', null, t('defaultText'))
        lhMini.append(t('lineHeight'), lhVal)
        const lhStepper = el('div', 'dsrb-stepper')
        const lhMinus = el('button', null, '−')
        const lhPlus = el('button', null, '＋')
        lhMinus.type = lhPlus.type = 'button'
        lhMinus.setAttribute('aria-label', t('minus'))
        lhPlus.setAttribute('aria-label', t('plus'))
        lhStepper.append(lhMinus, lhPlus)
        lhCol.append(lhMini, lhStepper)
        const lsCol = el('div', 'dsrb-pairCol')
        const lsMini = el('div', 'dsrb-mini')
        const lsVal = el('b', null, t('defaultText'))
        lsMini.append(t('letterSpacing'), lsVal)
        const lsStepper = el('div', 'dsrb-stepper')
        const lsMinus = el('button', null, '−')
        const lsPlus = el('button', null, '＋')
        lsMinus.type = lsPlus.type = 'button'
        lsMinus.setAttribute('aria-label', t('minus'))
        lsPlus.setAttribute('aria-label', t('plus'))
        lsStepper.append(lsMinus, lsPlus)
        lsCol.append(lsMini, lsStepper)
        typePair.append(lhCol, lsCol)
        typeMain.append(typePair)
        rowType.append(typeMain)

        // 字体设置折叠组：正文字体 / 代码字体 / 终端字体
        const groups = {}
        function makeGroup(key, titleKey) {
          const group = el('div', 'dsrb-group')
          const head = el('button', 'dsrb-groupHead')
          head.type = 'button'
          head.setAttribute('aria-expanded', 'false')
          const title = el('span', 'dsrb-groupTitle', t(titleKey))
          const sub = el('span', 'dsrb-groupSub')
          const chev = el('span', 'dsrb-chevron')
          chev.setAttribute('aria-hidden', 'true')
          head.append(title, sub, chev)
          const body = el('div', 'dsrb-groupBody')
          body.id = 'dsrb-group-body-' + key
          head.setAttribute('aria-controls', body.id)
          group.append(head, body)
          head.addEventListener('click', () => toggleGroup(key))
          groups[key] = { group, head, body, sub }
        }
        function applyGroupState() {
          for (const key of Object.keys(groups)) {
            const open = !!state.groups[key]
            groups[key].body.style.display = open ? '' : 'none'
            groups[key].head.setAttribute('aria-expanded', open ? 'true' : 'false')
          }
        }
        function toggleGroup(key) {
          const open = !state.groups[key]
          const keepScroll = panelBody.scrollTop
          state.groups[key] = open
          applyGroupState()
          writeState({ groups: state.groups })
          if (state.open) placePanel(keepScroll)
        }
        makeGroup('text', 'textFontTitle')
        makeGroup('code', 'codeFontTitle')
        makeGroup('terminal', 'terminalFontTitle')

        // 角色字体行：已装字体下拉 + “自定义…”文本框；官方值不在候选表时显示“当前：…”
        const FAMILY_KEY = { text: 'textFamily', code: 'codeFamily', terminal: 'terminalFamily' }
        function makeRoleFontPicker(role, titleKey, subKey, extraClass, ariaKey) {
          const row = el('div', 'dsrb-row')
          const main = el('div', 'dsrb-rowMain')
          main.append(el('div', 'dsrb-rowTitle', t(titleKey)), el('div', 'dsrb-rowSub', t(subKey)))
          const select = el('select', 'dsrb-select ' + extraClass)
          const ariaName = t(ariaKey || titleKey)
          select.setAttribute('aria-label', ariaName)
          const input = el('input', 'dsrb-input ' + extraClass + '-custom')
          input.type = 'text'
          input.setAttribute('aria-label', ariaName)
          input.placeholder = t('customFontPlaceholder')
          input.spellcheck = false
          input.autocomplete = 'off'
          input.maxLength = 200
          input.style.display = 'none'
          main.append(select, input)
          row.append(main)
          const picker = { row, select, input, role, list: [] }
          const customOpt = el('option', null, t('customFontOption'))
          customOpt.value = '__custom__'
          let currentOpt = null
          const clearCurrent = () => {
            if (!currentOpt) return
            if (typeof currentOpt.remove === 'function') currentOpt.remove()
            currentOpt = null
          }
          picker.fill = (list) => {
            picker.list = list
            fillFontOptions(select, list)
            select.append(customOpt)
            currentOpt = null
            picker.render()
          }
          picker.setEnabled = (on) => {
            select.disabled = !on
            input.disabled = !on
            if (!on) {
              input.style.display = 'none'
              select.value = ''
            }
          }
          picker.render = () => {
            if (input.style.display !== 'none') {
              if (document.activeElement === input) return
              input.style.display = 'none' // 失焦残留时复位
            }
            const value = String(fontState[FAMILY_KEY[role]] || '')
            if (!value) {
              clearCurrent()
              select.value = ''
              return
            }
            const parts = value.split(',').map((x) => x.trim()).filter(Boolean)
            const first = parts[0] ? parts[0].replace(/^"|"$/g, '') : ''
            const hit = parts.length === 1 ? picker.list.find((f) => fontMatches(f, first)) : null
            if (hit) {
              clearCurrent()
              select.value = hit.id
              return
            }
            if (!currentOpt) {
              currentOpt = el('option', null, '')
              currentOpt.value = '__current__'
              select.append(currentOpt)
            }
            currentOpt.textContent = t('currentFontPrefix') + value
            select.value = '__current__'
          }
          select.addEventListener('change', () => {
            const v = select.value
            if (v === '__custom__') {
              input.value = String(fontState[FAMILY_KEY[role]] || '')
              input.style.display = ''
              if (typeof input.focus === 'function') input.focus()
              return
            }
            if (v === '__current__') {
              picker.render()
              return
            }
            const entry = fontChoice(picker.list, v)
            officialSetFontFamily(role, entry ? entry.name : '')
            picker.render()
          })
          const commit = () => {
            if (input.style.display === 'none') return
            input.style.display = 'none'
            officialSetFontFamily(role, input.value.trim())
            picker.render()
          }
          input.addEventListener('blur', commit)
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (typeof input.blur === 'function') input.blur()
              else commit()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              input.value = ''
              input.style.display = 'none'
              picker.render()
            }
          })
          return picker
        }
        const textBasePicker = makeRoleFontPicker('text', 'textBaseTitle', 'textBaseSub', 'dsrb-textbase', 'textBaseTitle')
        const codeFontPicker = makeRoleFontPicker('code', 'fontRowLabel', 'codeFontSub', 'dsrb-codefont', 'codeFontTitle')
        const terminalFontPicker = makeRoleFontPicker('terminal', 'fontRowLabel', 'terminalFontSub', 'dsrb-termfont', 'terminalFontTitle')

        /** 字号行：标题 + 当前值 + −/＋ 步进器。 */
        function makeStepperRow(titleText, subText) {
          const row = el('div', 'dsrb-row')
          const main = el('div', 'dsrb-rowMain')
          const title = el('div', 'dsrb-rowTitle')
          const val = el('b', null, '…')
          title.append(titleText, val)
          main.append(title, el('div', 'dsrb-rowSub', subText))
          const stepper = el('div', 'dsrb-stepper')
          const minus = el('button', null, '−')
          const plus = el('button', null, '＋')
          minus.type = plus.type = 'button'
          minus.setAttribute('aria-label', t('minus'))
          plus.setAttribute('aria-label', t('plus'))
          stepper.append(minus, plus)
          row.append(main, stepper)
          return { row, val, minus, plus }
        }
        const { row: rowFont, val: fontVal, minus: fontMinus, plus: fontPlus } = makeStepperRow(t('fontSize'), t('fontSizeSync'))

        const { row: rowCodeSize, val: codeSizeVal, minus: codeMinus, plus: codePlus } = makeStepperRow(t('sizeRowLabel'), t('codeFontSizeSub'))

        // 中英分设：中文下拉只接管汉/日文与中文标点，西文下拉只接管拉丁字母/数字/西文标点
        const rowTextFont = el('div', 'dsrb-row')
        const textFontMain = el('div', 'dsrb-rowMain')
        textFontMain.append(el('div', 'dsrb-rowTitle', t('splitTitle')), el('div', 'dsrb-rowSub', t('splitSub')))
        const textPair = el('div', 'dsrb-pair')
        const cjkCol = el('div', 'dsrb-pairCol')
        cjkCol.append(el('div', 'dsrb-mini', t('cjkLabel')))
        const textCjkSelect = el('select', 'dsrb-select dsrb-cjk')
        textCjkSelect.setAttribute('aria-label', t('cjkLabel'))
        cjkCol.append(textCjkSelect)
        const latinCol = el('div', 'dsrb-pairCol')
        latinCol.append(el('div', 'dsrb-mini', t('latinLabel')))
        const textLatinSelect = el('select', 'dsrb-select dsrb-latin')
        textLatinSelect.setAttribute('aria-label', t('latinLabel'))
        latinCol.append(textLatinSelect)
        textPair.append(cjkCol, latinCol)
        textFontMain.append(textPair)
        rowTextFont.append(textFontMain)

        const { row: rowTerminalSize, val: termSizeVal, minus: termMinus, plus: termPlus } = makeStepperRow(t('sizeRowLabel'), t('terminalFontSizeSub'))

        // 内容宽度
        const rowWidth = el('div', 'dsrb-row')
        const widthMain = el('div', 'dsrb-rowMain')
        const widthTitle = el('div', 'dsrb-rowTitle')
        const widthVal = el('b', null, '…')
        widthTitle.append(t('widthTitle'), widthVal)
        widthMain.append(widthTitle, el('div', 'dsrb-rowSub', t('widthSub')))
        const widthRow = el('div', 'dsrb-widthRow')
        const widthSlider = el('input')
        widthSlider.type = 'range'
        widthSlider.setAttribute('aria-label', t('widthTitle').trim())
        widthSlider.step = '5'
        widthSlider.min = String(CONTENT_MIN)
        widthSlider.max = String(CONTENT_MIN)
        const widthReset = el('button', null, t('widthAuto'))
        widthReset.type = 'button'
        widthRow.append(widthSlider, widthReset)
        widthMain.append(widthRow)
        rowWidth.append(widthMain)

        // 全屏（与真实全屏状态双向同步）
        const { row: rowFullscreen, input: fsToggle } = makeSwitchRow(t('fullscreenTitle'), t('fullscreenSub'))

        // 三段式：上拉拽条 / 滚动内容区 / 下拉拽条（贴住面板视觉上下缘）
        const resizeTop = el('div', 'dsrb-resize-top')
        const resizeBottom = el('div', 'dsrb-resize')
        const panelBody = el('div', 'dsrb-body')
        groups.text.body.append(rowFont, textBasePicker.row, rowTextFont)
        groups.code.body.append(codeFontPicker.row, rowCodeSize)
        groups.terminal.body.append(terminalFontPicker.row, rowTerminalSize)
        applyGroupState()
        panelBody.append(headRow, groups.text.group, groups.code.group, groups.terminal.group, rowWidth, rowFullscreen, rowHide, rowTop, rowType)
        panel.append(resizeTop, panelBody, resizeBottom)
        panel.style.display = state.open ? '' : 'none'
        fab.setAttribute('aria-controls', PANEL_ID)
        fab.setAttribute('aria-expanded', state.open ? 'true' : 'false')
        host.appendChild(panel)

        // 面板定位：四方位择一不压按钮；避开右上角 WCO 原生按钮叠层（宽 138、高为标题条高）
        const titlebarH =
          Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dsh-windows-titlebar-height')) || 40
        const CAP_W = 138
        function placePanel(keepScroll, keepPosition) {
          const scrollTop = typeof keepScroll === 'number' ? keepScroll : panelBody.scrollTop
          const r = fab.getBoundingClientRect()
          const currentLeft = Number.parseFloat(panel.style.left)
          const currentTop = Number.parseFloat(panel.style.top)
          const fixedH = typeof state.panelH === 'number'
          if (!fixedH) {
            panel.style.height = ''
            panel.style.maxHeight = '' // 先按自然高度测量
          }
          const pw = panel.offsetWidth || PANEL_WIDTH
          const natural = fixedH ? 0 : panel.offsetHeight || 240
          const GAP = 6
          const M = 8
          const vw = window.innerWidth
          const vh = window.innerHeight
          const CAP_H = inPageFullscreen() ? 0 : titlebarH
          const desired = fixedH ? state.panelH : Math.min(natural, PANEL_MAX_H)
          const ph = Math.max(PANEL_MIN_H, Math.min(desired, vh - 2 * M - BORDER_Y))
          const clampX = (x) => Math.min(Math.max(M, x), Math.max(M, vw - pw - M))
          const clampY = (y, yMin) => Math.min(Math.max(yMin, y), Math.max(yMin, vh - ph - BORDER_Y - M))
          const yMinFor = (x) => CAP_H > 0 && x + pw > vw - CAP_W ? CAP_H : M
          let best = null
          // 窗口状态变化时已开面板保持视觉位置，只做视口夹取
          if (keepPosition && Number.isFinite(currentLeft) && Number.isFinite(currentTop)) {
            const sx = clampX(currentLeft)
            best = { x: sx, y: clampY(currentTop, yMinFor(sx)) }
          }
          if (!best && typeof state.panelX === 'number' && typeof state.panelY === 'number') {
            // 记忆位置：避开系统按钮条；与按钮重叠则放弃记忆回到自动布局
            const sx = clampX(state.panelX)
            const sy = clampY(state.panelY, yMinFor(sx))
            const overlapsFab = sx < r.right + GAP && sx + pw > r.left - GAP && sy < r.bottom + GAP && sy + ph > r.top - GAP
            if (overlapsFab && !keepPosition) {
              state.panelX = null
              state.panelY = null
              writeState({ panelX: null, panelY: null })
            } else {
              best = { x: sx, y: sy }
            }
          }
          if (!best) {
            const cx = r.left + r.width / 2 - pw / 2
            const candidates = [
              { x: r.left - pw - GAP, y: r.bottom - ph }, // 左（底缘对齐按钮）
              { x: r.right + GAP, y: r.bottom - ph }, // 右
              { x: cx, y: r.top - ph - GAP }, // 上
              { x: cx, y: r.bottom + GAP }, // 下
            ]
            const hits = (x, y) =>
              x < r.right + GAP && x + pw > r.left - GAP && y < r.bottom + GAP && y + ph > r.top - GAP
            for (const c of candidates) {
              const x = clampX(c.x)
              const y = clampY(c.y, yMinFor(x))
              if (!hits(x, y)) {
                best = { x, y }
                break
              }
              // 兜底：重叠面积最小的候选（极小窗口）
              const ox = Math.max(0, Math.min(x + pw, r.right + GAP) - Math.max(x, r.left - GAP))
              const oy = Math.max(0, Math.min(y + ph, r.bottom + GAP) - Math.max(y, r.top - GAP))
              const area = ox * oy
              if (!best || area < best.area) best = { x, y, area }
            }
          }
          panel.style.left = best.x + 'px'
          panel.style.top = best.y + 'px'
          // 最终高度按落点剩余空间收紧
          const finalH = Math.max(PANEL_MIN_H, Math.min(ph, vh - best.y - M - BORDER_Y))
          panel.style.maxHeight = finalH + 'px'
          if (fixedH) panel.style.height = finalH + 'px'
          // 重排可能把超界 scrollTop 归零：按重排前的值恢复
          if (scrollTop > 0) {
            const maxScroll = Math.max(0, panelBody.scrollHeight - panelBody.clientHeight)
            panelBody.scrollTop = Math.min(scrollTop, maxScroll)
          } else {
            panelBody.scrollTop = 0
          }
        }
        function togglePanel(open) {
          state.open = open
          panel.style.display = open ? '' : 'none'
          if (!open && panel.contains(document.activeElement) && typeof fab.focus === 'function') fab.focus()
          fab.setAttribute('aria-expanded', open ? 'true' : 'false')
          if (open) {
            renderAll()
            rebuildFontPick()
            refreshWidthTargets() // 先归位宽度再显示，避免背后内容跳动
            placePanel()
          } else {
            refreshWidthTargets()
          }
          writeState({ open })
        }

        // 面板渲染
        function setFontPx(v) {
          const next = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(v)))
          state.fontPx = next
          if (next <= FONT_OFFICIAL_MAX) writeOfficialFont(next) // 官方范围内直写官方设置；超出由缩放层补齐
          applyFont()
          renderFontRow()
          renderGroupSummaries()
          writeState({ fontPx: next })
        }
        function renderFontRow() {
          fontVal.textContent = typeof state.fontPx === 'number' ? state.fontPx + 'px' : '—'
          fontMinus.disabled = typeof state.fontPx !== 'number' || state.fontPx <= FONT_MIN
          fontPlus.disabled = typeof state.fontPx !== 'number' || state.fontPx >= FONT_MAX
        }
        // 官方角色字号行（代码 / 终端）：只镜像快照，步进经官方接口写回
        function renderSizeRow(valEl, minus, plus, n, min, max) {
          valEl.textContent = typeof n === 'number' ? n + 'px' : '—'
          minus.disabled = !roleSizeSupported || typeof n !== 'number' || n <= min
          plus.disabled = !roleSizeSupported || typeof n !== 'number' || n >= max
        }
        function renderCodeSizeRow() {
          renderSizeRow(codeSizeVal, codeMinus, codePlus, fontState.code, CODE_FONT_MIN, CODE_FONT_MAX)
        }
        function renderTerminalSizeRow() {
          renderSizeRow(termSizeVal, termMinus, termPlus, fontState.terminal, TERMINAL_FONT_MIN, TERMINAL_FONT_MAX)
        }
        function familyLabel(list, value) {
          const first = String(value || '').split(',')[0].trim().replace(/^"|"$/g, '')
          if (!first) return ''
          const hit = list.find((f) => fontMatches(f, first))
          return hit ? hit.label : first
        }
        function syncFontPicker(picker) {
          picker.setEnabled(familySupported)
          if (familySupported) picker.render()
        }
        function renderCodeFontRow() { syncFontPicker(codeFontPicker) }
        function renderTerminalFontRow() { syncFontPicker(terminalFontPicker) }
        function renderTextBaseRow() { syncFontPicker(textBasePicker) }
        function renderGroupSummaries() {
          const textSize = typeof state.fontPx === 'number' ? state.fontPx + 'px' : '—'
          const split = !!(state.textFontCjk || state.textFontLatin)
          groups.text.sub.textContent =
            textSize + ' · ' + (split ? t('groupSummarySplit') : fontState.textFamily ? t('groupSummaryOfficial') : t('defaultText'))
          const codeSize = typeof fontState.code === 'number' ? fontState.code + 'px' : '—'
          groups.code.sub.textContent = codeSize + ' · ' + (familyLabel(availCode, fontState.codeFamily) || t('defaultText'))
          const termSize = typeof fontState.terminal === 'number' ? fontState.terminal + 'px' : '—'
          groups.terminal.sub.textContent =
            termSize + ' · ' + (familyLabel(availCode, fontState.terminalFamily) || t('defaultText'))
        }
        let widthRowMax = null
        function renderWidthRow(target = null) {
          const info = currentWidthInfo(target)
          if (!info) {
            if (widthSlider.disabled !== true) widthSlider.disabled = true
            if (widthReset.disabled !== true) widthReset.disabled = true
            const text = t('widthUnavailable')
            if (widthVal.textContent !== text) widthVal.textContent = text
            widthRowMax = null
            return
          }
          if (widthRowMax !== info.max) {
            widthSlider.max = String(info.max)
            widthRowMax = info.max
          }
          const disabled = info.max <= CONTENT_MIN
          if (widthSlider.disabled !== disabled) widthSlider.disabled = disabled
          if (widthReset.disabled !== info.auto) widthReset.disabled = info.auto
          if (!widthDragging) {
            const value = String(Math.round(Math.min(Math.max(info.px, info.min), info.max)))
            if (widthSlider.value !== value) widthSlider.value = value
          }
          const text = Math.round(info.px) + 'px'
          if (widthVal.textContent !== text) widthVal.textContent = text
        }
        function renderAll() {
          hideToggle.checked = !!state.hideComposer
          hideToggle.setAttribute('aria-checked', hideToggle.checked ? 'true' : 'false')
          topToggle.checked = !!state.hideTop
          topToggle.setAttribute('aria-checked', topToggle.checked ? 'true' : 'false')
          textCjkSelect.value = state.textFontCjk ?? ''
          textLatinSelect.value = state.textFontLatin ?? ''
          renderFontRow()
          renderCodeSizeRow()
          renderTerminalSizeRow()
          renderCodeFontRow()
          renderTerminalFontRow()
          renderTextBaseRow()
          renderGroupSummaries()
          renderTypeRow()
          renderWidthRow()
        }

        // 隐藏输入区
        function applyHideComposer() {
          state.hideComposer = hideToggle.checked
          hideToggle.setAttribute('aria-checked', hideToggle.checked ? 'true' : 'false')
          hideTag.disabled = !state.hideComposer
          writeState({ hideComposer: state.hideComposer })
        }
        hideToggle.addEventListener('change', applyHideComposer)
        bindRowToggle(rowHide, hideToggle, applyHideComposer)

        // 隐藏上边栏
        function applyHideTop() {
          state.hideTop = topToggle.checked
          topToggle.setAttribute('aria-checked', topToggle.checked ? 'true' : 'false')
          hideTopTag.disabled = !state.hideTop
          writeState({ hideTop: state.hideTop })
        }
        topToggle.addEventListener('change', applyHideTop)
        bindRowToggle(rowTop, topToggle, applyHideTop)

        // 快捷键动作由当前实体提供
        const shortcutHandlers = {
          hideComposer: () => {
            hideToggle.checked = !hideToggle.checked
            applyHideComposer()
          },
          hideTop: () => {
            topToggle.checked = !topToggle.checked
            applyHideTop()
          },
          copyMarkdown: () => {
            if (typeof copySelectionMarkdown === 'function') copySelectionMarkdown()
          },
        }
        shortcutActions = shortcutHandlers

        // 全屏：与真实全屏状态双向同步（Esc 退出后自动回位）
        let fsOfficialOwned = false // html[data-fullscreen] 是否由本插件补写（只撤销自己写的）
        let fsIntent = null // 最近一次用户目标态；用于撤销挂起请求迟到进入的全屏
        let fsPending = 0 // 在途 Fullscreen API 请求数
        let fsExiting = 0 // 在途退出请求数（期间用户又点进入则等退出完成后补进）
        let fsSeq = 0
        function inPageFullscreen() {
          const root = document.documentElement
          if (document.fullscreenElement === root) return true
          // 0.4 桌面端 preload 把原生窗口全屏镜像到 html[data-fullscreen="true"]；
          // 本插件在 Web 端自写的标记不算（避免循环）
          return !fsOfficialOwned && root.getAttribute('data-fullscreen') === 'true'
        }
        function syncFullscreen() {
          if (disposed) return
          const on = inPageFullscreen()
          fsToggle.checked = on
          fsToggle.setAttribute('aria-checked', on ? 'true' : 'false')
          const root = document.documentElement
          if (on) {
            // 0.4 官方全屏标记：ui-layout 等据此收起标题条预留；宿主已写时不重复接管
            if (!root.hasAttribute('data-fullscreen')) {
              root.setAttribute('data-fullscreen', 'true')
              fsOfficialOwned = true
            }
            root.setAttribute(FS_ATTR, '')
          } else {
            root.removeAttribute(FS_ATTR)
            if (fsOfficialOwned) {
              root.removeAttribute('data-fullscreen')
              fsOfficialOwned = false
            }
          }
          if (state.open) placePanel(undefined, true)
        }
        // Fullscreen API 可能返回 Promise 或只挂 .catch 的 thenable；统一挂接成功/失败回调
        function settleFsRequest(p, ok, fail) {
          if (!p) return false
          if (typeof p.then === 'function') { p.then(ok, fail); return true }
          if (typeof p.catch === 'function') { p.catch(fail); return true }
          return false
        }
        function exitFullscreenSilently() {
          if (document.fullscreenElement !== document.documentElement) return
          try {
            const p = document.exitFullscreen()
            if (p && typeof p.then === 'function') p.then(undefined, () => {})
            else if (p && typeof p.catch === 'function') p.catch(() => {})
          } catch { /* 忽略 */ }
        }
        /** 发起一次全屏 API 调用并统一收尾；token 过期时按最新用户意图校正。 */
        function startFsCall(request, opts) {
          let settled = false
          fsPending += 1
          if (opts.exit) fsExiting += 1
          const finish = (failed, err) => {
            if (settled) return
            settled = true
            if (fsPending > 0) fsPending -= 1
            if (opts.exit && fsExiting > 0) fsExiting -= 1
            if (disposed) {
              // 真正停用（无新实例接管）时撤销停用后迟到成功的全屏；重挂/热重载交给新实体
              if (!failed && opts.want && !window.__dsrbDisposeOwner) exitFullscreenSilently()
              return
            }
            const latest = opts.token === fsSeq
            if (failed) {
              if (latest) fsIntent = null
              else if (fsPending === 0 && fsIntent === false && !inPageFullscreen()) fsIntent = null
              console.warn('[dsh-happy-reader] 全屏切换失败：', err)
              syncFullscreen()
              return
            }
            if (opts.final && latest) fsIntent = null
            // 用户已改回退出、或旧请求迟到成功：立即退回窗口态，避免被实际状态反拽
            if (fsIntent === false && document.fullscreenElement === document.documentElement) {
              if (opts.final && opts.want === false) syncFullscreen()
              else exitFullscreenForIntent()
              return
            }
            // 退出请求迟到完成，但用户期间已改回进入：按最新意图尝试补进
            if (opts.exit && fsIntent === true && document.fullscreenElement !== document.documentElement) {
              startFsCall(() => document.documentElement.requestFullscreen(), { token: fsSeq, final: true, want: true })
              return
            }
            if (typeof opts.onDone === 'function') opts.onDone()
            else syncFullscreen()
          }
          let handled = false
          try {
            handled = settleFsRequest(request(), () => finish(false), (e) => finish(true, e))
          } catch (err) {
            finish(true, err)
            return
          }
          if (!handled && !settled) {
            // 无 thenable：状态靠同步 fullscreenchange / 观察器校正，只做记账收尾
            settled = true
            if (fsPending > 0) fsPending -= 1
            if (opts.exit && fsExiting > 0) fsExiting -= 1
            if (opts.final && opts.token === fsSeq) fsIntent = null
            if (!disposed) syncFullscreen()
          }
        }
        /** 按最新退出意图退出全屏；原生镜像态先对齐 DOM 再退出。 */
        function exitFullscreenForIntent() {
          if (disposed) return
          const token = fsSeq
          if (document.fullscreenElement !== document.documentElement) {
            if (!inPageFullscreen()) {
              if (fsPending === 0) fsIntent = null
              syncFullscreen()
              return
            }
            startFsCall(() => document.documentElement.requestFullscreen(), { token, final: false, want: false })
            return
          }
          startFsCall(() => document.exitFullscreen(), { token, final: true, want: false, exit: true })
        }
        function applyFullscreen() {
          const want = fsToggle.checked
          const token = ++fsSeq
          fsIntent = want
          if (want) {
            if (document.fullscreenElement === document.documentElement) {
              // 退出请求仍在途：保留进入意图，等退出收尾后补一次进入
              if (fsExiting === 0) fsIntent = null
              syncFullscreen()
              return
            }
            startFsCall(() => document.documentElement.requestFullscreen(), { token, final: true, want: true })
            return
          }
          if (document.fullscreenElement) {
            if (fsExiting === 0) startFsCall(() => document.exitFullscreen(), { token, final: true, want: false, exit: true })
            return
          }
          // 已不是全屏（例如请求挂起期间连点两下）：只校正开关，保留退出意图撤销迟到请求
          if (!inPageFullscreen()) {
            if (fsPending === 0) fsIntent = null
            syncFullscreen()
            return
          }
          // 0.4 桌面端：原生窗口已全屏但无 fullscreenElement 时 exitFullscreen() 会以
          // “Document not active” 拒绝 → 先补 requestFullscreen 对齐 DOM，再退出
          startFsCall(() => document.documentElement.requestFullscreen(), {
            token,
            final: false,
            want: false,
            onDone: () => {
              if (fsIntent === true) { syncFullscreen(); return }
              if (document.fullscreenElement) exitFullscreenForIntent()
              else {
                if (fsPending === 0) fsIntent = null
                syncFullscreen()
              }
            },
          })
        }
        document.addEventListener('fullscreenchange', syncFullscreen)
        // 0.4 桌面端 fullscreenchange 可能缺失：用属性观察兜住 data-fullscreen 变更
        const fsAttrObserver = typeof MutationObserver === 'function'
          ? new MutationObserver(() => { if (!disposed) syncFullscreen() })
          : null
        if (fsAttrObserver) fsAttrObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-fullscreen'] })
        fsToggle.addEventListener('change', applyFullscreen)
        bindRowToggle(rowFullscreen, fsToggle, applyFullscreen)
        syncFullscreen()

        // 字号（官方直连 + 超范围缩放）
        fontMinus.addEventListener('click', () => {
          setFontPx((typeof state.fontPx === 'number' ? state.fontPx : fontState.official ?? 16) - 1)
        })
        fontPlus.addEventListener('click', () => {
          setFontPx((typeof state.fontPx === 'number' ? state.fontPx : fontState.official ?? 16) + 1)
        })
        codeMinus.addEventListener('click', () => {
          if (typeof fontState.code !== 'number') return
          officialSetFontSize('code', Math.max(CODE_FONT_MIN, fontState.code - 1))
        })
        codePlus.addEventListener('click', () => {
          if (typeof fontState.code !== 'number') return
          officialSetFontSize('code', Math.min(CODE_FONT_MAX, fontState.code + 1))
        })

        // 字体选择：中英分设 / 官方基础 / 代码 / 终端
        textCjkSelect.addEventListener('change', () => commitTextFont('cjk', textCjkSelect.value))
        textLatinSelect.addEventListener('change', () => commitTextFont('latin', textLatinSelect.value))
        termMinus.addEventListener('click', () => {
          if (typeof fontState.terminal !== 'number') return
          officialSetFontSize('terminal', Math.max(TERMINAL_FONT_MIN, fontState.terminal - 1))
        })
        termPlus.addEventListener('click', () => {
          if (typeof fontState.terminal !== 'number') return
          officialSetFontSize('terminal', Math.min(TERMINAL_FONT_MAX, fontState.terminal + 1))
        })

        // 行距 / 字距（0.1 步进，边界值恢复默认）
        function setLineHeight(v) {
          const next = Math.min(LINEH_MAX, Math.max(LINEH_MIN, Math.round(v * 10) / 10))
          state.lineHeight = next > LINEH_MIN ? next : null
          kickFontPick()
          renderTypeRow()
          writeState({ lineHeight: state.lineHeight })
        }
        function setLetterSpacing(v) {
          const next = Math.min(LETTERSP_MAX, Math.max(LETTERSP_MIN, Math.round(v * 10) / 10))
          state.letterSpacing = next !== 0 ? next : null
          kickFontPick()
          renderTypeRow()
          writeState({ letterSpacing: state.letterSpacing })
        }
        function renderTypeRow() {
          lhVal.textContent = state.lineHeight ? state.lineHeight.toFixed(1) + '×' : t('defaultText')
          lsVal.textContent = state.letterSpacing ? state.letterSpacing.toFixed(1) + 'px' : t('defaultText')
        }
        lhMinus.addEventListener('click', () => setLineHeight((state.lineHeight ?? LINEH_MIN) - 0.1))
        lhPlus.addEventListener('click', () => setLineHeight((state.lineHeight ?? LINEH_MIN) + 0.1))
        lsMinus.addEventListener('click', () => setLetterSpacing((state.letterSpacing ?? 0) - 0.1))
        lsPlus.addEventListener('click', () => setLetterSpacing((state.letterSpacing ?? 0) + 0.1))

        // 内容宽度（官方键 + 容器变量）
        let widthDragging = false // 我方滑块拖动中
        officialDragging = false // 官方手柄拖动中（工厂层辅助函数共享）
        let officialDragMoved = false
        let officialDragStart = null
        let officialDragAdopt = false
        let widthStartupAdopted = false
        // 首次拿到有效列宽时以官方键为准（插件停用期间官方改过的宽度不被旧状态覆盖）
        function adoptOfficialWidthOnStart(t = null) {
          if (widthStartupAdopted) return
          const target = t || widthTargets()
          if (!target || !(target.column > 0)) return
          widthStartupAdopted = true
          if (state.widthPx == null) {
            markWidthExt(false)
            return
          }
          const omax = officialMaxFor(target.column)
          const pref = readWidthPreference()
          if (state.widthExt === true) return // 插件扩展：官方 peg 值不参与
          if (state.widthExt === false) {
            // 已知非扩展：跟随官方（超上限按上限，键缺失收到上限）
            markWidthExt(false)
            const official = pref == null ? Math.min(state.widthPx, omax) : Math.min(pref, omax)
            if (official !== state.widthPx) {
              state.widthPx = Math.min(Math.max(Math.round(official), CONTENT_MIN), extCapFor(target.column))
              writeState({ widthPx: state.widthPx })
            }
            return
          }
          // 旧状态（无 widthExt）：按官方键与插件值的关系推断
          if (pref == null) {
            if (state.widthPx > omax) rememberOfficialWidthBeforeExt()
            markWidthExt(state.widthPx > omax)
            return
          }
          if (pref === state.widthPx && state.widthPx > omax) {
            // 同一官方镜像因窗口变窄超上限：收敛到上限，不误当扩展
            markWidthExt(false)
            state.widthPx = Math.min(Math.max(Math.round(omax), CONTENT_MIN), extCapFor(target.column))
            writeState({ widthPx: state.widthPx })
            return
          }
          if (pref < state.widthPx) {
            // 旧版扩展通常被 peg 在旧上限：无法区分“官方改小”与“旧 peg”，保守保留
            if (state.widthPx > omax) rememberOfficialWidthBeforeExt()
            markWidthExt(state.widthPx > omax)
            return
          }
          // 官方调大或一致：采纳官方值
          const official = Math.min(pref, omax)
          markWidthExt(false)
          if (official === state.widthPx) return
          state.widthPx = Math.min(Math.max(Math.round(official), CONTENT_MIN), extCapFor(target.column))
          writeState({ widthPx: state.widthPx })
        }
        function setWidthPx(v, commit = true) {
          let target = null
          if (v === null) {
            state.widthPx = null
          } else {
            target = widthTargets()
            if (!target || !(target.column > 0)) return
            state.widthPx = Math.min(Math.max(Math.round(v), CONTENT_MIN), extCapFor(target.column))
          }
          applyWidthState(v === null, commit, target)
          if (commit) {
            writeState({ widthPx: state.widthPx })
            refreshWidthTargets(target)
            if (!state.open) renderWidthRow(target) // 面板关闭时 refresh 不回显，这里补上
          } else {
            renderWidthRow(target)
          }
        }
        widthSlider.addEventListener('pointerdown', (e) => {
          if (e.button === 0) widthDragging = true
        })
        let widthChangedWhileDragging = false
        function onWindowPointerUp() {
          if (!widthDragging) return
          widthDragging = false
          if (widthChangedWhileDragging) {
            widthChangedWhileDragging = false
            setWidthPx(state.widthPx, true)
          } else {
            renderWidthRow()
          }
        }
        window.addEventListener('pointerup', onWindowPointerUp)
        window.addEventListener('pointercancel', onWindowPointerUp)
        widthSlider.addEventListener('input', () => {
          if (widthDragging) widthChangedWhileDragging = true
          setWidthPx(Number(widthSlider.value), !widthDragging)
        })
        widthReset.addEventListener('click', () => {
          setWidthPx(null)
        })

        // 官方手柄 / 面板外点击（document 捕获阶段）
        let officialDragCommitTimer = null
        function clearOfficialDragCommit() {
          if (officialDragCommitTimer === null) return
          clearTimeout(officialDragCommitTimer)
          officialDragCommitTimer = null
        }
        function onDocPointerDown(e) {
          if (e.button !== 0) return
          const target = e.target
          const handle = target && target.closest ? target.closest('[data-width-handle]') : null
          if (handle) {
            clearOfficialDragCommit()
            if (state.open) attachWidthObserver()
            attachColumnObserver()
            officialDragging = true
            officialDragMoved = false
            officialDragStart = { x: e.clientX, y: e.clientY }
            const t = widthTargets()
            officialDragAdopt = !!(t && t.column > 0 && state.widthPx != null && state.widthPx > officialMaxFor(t.column))
          }
          if (state.open && !panel.contains(target) && !fab.contains(target)) {
            togglePanel(false)
          }
        }
        function onDocPointerMove(e) {
          if (!officialDragging || officialDragMoved) return
          if (!officialDragStart) return
          if (Math.abs(e.clientX - officialDragStart.x) + Math.abs(e.clientY - officialDragStart.y) < 4) return
          officialDragMoved = true
          if (officialDragAdopt) {
            // 交还官方：移除覆盖，让拖动实时预览
            const t = widthTargets()
            if (t) clearWidthOverrides(t.container)
          }
        }
        function onDocPointerUp() {
          if (!officialDragging) return
          const moved = officialDragMoved
          officialDragMoved = false
          officialDragStart = null
          officialDragAdopt = false
          if (!moved) {
            officialDragging = false
            refreshWidthTargets()
            return
          }
          // 松手后采纳官方最终值；等 0ms 让官方先提交（期间保持 officialDragging 避免漂移修复抢跑）
          clearOfficialDragCommit()
          officialDragCommitTimer = setTimeout(() => {
            officialDragCommitTimer = null
            if (disposed) return
            officialDragging = false
            const pref = readWidthPreference()
            state.widthPx = pref != null ? pref : null
            applyWidthState()
            writeState({ widthPx: state.widthPx })
            refreshWidthTargets()
          }, 0)
        }
        function onDocPointerCancel() {
          if (!officialDragging) return
          clearOfficialDragCommit()
          const restore = officialDragAdopt && state.widthPx != null
          officialDragging = false
          officialDragMoved = false
          officialDragStart = null
          officialDragAdopt = false
          if (restore) {
            // 拖动被系统取消：恢复交还官方时移除的扩展覆盖
            applyWidthState()
          }
          refreshWidthTargets() // 释放拖动期临时挂上的观察器并归位
        }
        document.addEventListener('pointerdown', onDocPointerDown, true)
        document.addEventListener('pointermove', onDocPointerMove, true)
        document.addEventListener('pointerup', onDocPointerUp, true)
        document.addEventListener('pointercancel', onDocPointerCancel, true)

        // 官方手柄改动容器 style / 列宽突变（侧边栏开合不触发 window.resize）→ 反向同步面板
        let watchedTarget = null
        let watchedColumn = null
        let watchedColumnWidth = -1
        let widthRenderFrame = null
        const widthObserver = typeof MutationObserver === 'function'
          ? new MutationObserver(() => {
            if (disposed || !state.open || widthDragging || widthRenderFrame !== null) return
            const raf = typeof window.requestAnimationFrame === 'function'
              ? window.requestAnimationFrame.bind(window) : null
            if (!raf) { renderWidthRow(); return }
            widthRenderFrame = raf(() => {
              widthRenderFrame = null
              if (!disposed && state.open && !widthDragging) {
                const target = watchedTarget && watchedColumnWidth > 0
                  ? { container: watchedTarget, column: watchedColumnWidth } : null
                renderWidthRow(target)
              }
            })
          })
          : { observe() {}, disconnect() {} }
        function attachWidthObserver(t = null) {
          const target = (t || widthTargets())?.container || null
          if (target === watchedTarget) return
          widthObserver.disconnect()
          watchedTarget = target
          if (target) widthObserver.observe(target, { attributes: true, attributeFilter: ['style'] })
        }

        const columnObserver = typeof ResizeObserver === 'function'
          ? new ResizeObserver((entries) => {
            if (disposed) return
            // 用观察值判断列宽，高度变化（流式输出/折叠）直接忽略，不读 offsetWidth
            const entry = entries && entries.length ? entries[entries.length - 1] : null
            const box = entry && entry.borderBoxSize
            const inline = box ? (Array.isArray(box) ? box[0] && box[0].inlineSize : box.inlineSize) : null
            const observed = inline ?? (entry && entry.contentRect ? entry.contentRect.width : null)
            const current = entry && entry.target && observed !== null
              ? { container: entry.target, column: Math.round(observed) }
              : widthTargets()
            const width = current ? current.column : 0
            if (width === watchedColumnWidth) return
            watchedColumnWidth = width
            adoptOfficialWidthOnStart(current)
            normalizeWidthDrift(current)
            if (state.widthPx != null && !current) scheduleWidthTargetRetry()
            else widthTargetRetryCount = 0
            if (state.open && !officialDragging && !widthDragging) renderWidthRow(current)
          })
          : { observe() {}, disconnect() {} }
        function attachColumnObserver(t = null) {
          const container = (t || widthTargets())?.container || null
          if (container === watchedColumn) return
          columnObserver.disconnect()
          watchedColumn = container
          watchedColumnWidth = -1
          if (container) columnObserver.observe(container)
        }

        /** 只在明确事件（启动/会话切换/面板打开/窗口变化/官方手柄）后复核宽度。 */
        function refreshWidthTargets(target = null) {
          const t = target || widthTargets()
          adoptOfficialWidthOnStart(t)
          // 面板开着才监听官方手柄写变量；列观察仅在扩展宽度生效或面板打开时挂载
          if (state.open) attachWidthObserver(t)
          else {
            widthObserver.disconnect()
            watchedTarget = null
          }
          if (state.open || state.widthPx != null) attachColumnObserver(t)
          else {
            columnObserver.disconnect()
            watchedColumn = null
          }
          normalizeWidthDrift(t)
          // 会话容器可能晚于插件挂载：有保存宽度但暂无目标时有限重试
          if (state.widthPx != null && !t) scheduleWidthTargetRetry()
          else widthTargetRetryCount = 0
          if (state.open && !officialDragging && !widthDragging) renderWidthRow(t)
        }
        let widthRefreshTimer = null
        let widthTargetRetry = null
        let widthTargetRetryCount = 0
        function scheduleWidthTargetRetry() {
          if (disposed || widthTargetRetry || widthTargetRetryCount >= 3) return
          widthTargetRetry = setTimeout(() => {
            widthTargetRetry = null
            widthTargetRetryCount += 1
            if (!disposed) refreshWidthTargets()
          }, 250)
        }
        function scheduleWidthRefresh() {
          if (!state.open && state.widthPx == null) return // 自动宽度且面板关闭：无事可做
          if (disposed || widthRefreshTimer) return
          widthRefreshTimer = setTimeout(() => {
            widthRefreshTimer = null
            if (!disposed) refreshWidthTargets()
          }, 0)
        }

        // 字体选择：可用性过滤 + 选择恢复 + 覆盖层生成
        const availCjk = installedFonts('cjk')
        const availLatin = installedFonts('latin')
        const availCode = installedFonts('code')
        fillFontOptions(textCjkSelect, availCjk)
        fillFontOptions(textLatinSelect, availLatin)
        textBasePicker.fill(installedFonts('text'))
        codeFontPicker.fill(availCode)
        terminalFontPicker.fill(availCode)
        // 已保存的正文字体选择若已不在本机（被卸载 / 换机器）→ 回默认
        let fontsReset = false
        if (state.textFontCjk && !fontChoice(availCjk, state.textFontCjk)) {
          state.textFontCjk = null
          fontsReset = true
        }
        if (state.textFontLatin && !fontChoice(availLatin, state.textFontLatin)) {
          state.textFontLatin = null
          fontsReset = true
        }
        if (fontsReset) writeState({ textFontCjk: state.textFontCjk, textFontLatin: state.textFontLatin })
        let fontPickBuilt = false
        let fontRetryTimer = null
        let fontRetryStep = 0
        const FONT_RETRY_DELAYS = [250, 750, 1500, 3000, 5000]
        function hasFontFeatures() {
          return !!(state.textFontCjk || state.textFontLatin || state.lineHeight != null || state.letterSpacing != null)
        }
        function cancelFontRetry() {
          if (fontRetryTimer) {
            clearTimeout(fontRetryTimer)
            fontRetryTimer = null
          }
        }
        /** 主题样式可能晚于插件就绪：有限次退避重试，不常驻轮询。 */
        function scheduleFontRetry() {
          if (disposed || fontPickBuilt || fontRetryTimer || !hasFontFeatures()) return
          if (fontRetryStep >= FONT_RETRY_DELAYS.length) return
          const delay = FONT_RETRY_DELAYS[fontRetryStep++]
          fontRetryTimer = setTimeout(() => {
            fontRetryTimer = null
            if (!disposed) rebuildFontPick()
          }, delay)
        }
        /** 生成/刷新字体与排版覆盖层；主题未就绪时保持停用并安排有限重试。 */
        function rebuildFontPick() {
          if (!hasFontFeatures()) {
            cancelFontRetry()
            fontPickTag.disabled = true
            fontPickBuilt = false
            return
          }
          if (fontPickBuilt) return
          const css = buildFontPickCss()
          if (!css) {
            scheduleFontRetry()
            return
          }
          cancelFontRetry()
          fontRetryStep = 0
          fontPickTag.textContent = css
          fontPickTag.disabled = false
          fontPickBuilt = true
        }
        /** 用户主动改字体/行距：重开一轮有限重试。 */
        function kickFontPick() {
          fontRetryStep = 0
          cancelFontRetry()
          fontPickBuilt = false
          rebuildFontPick()
        }

        applyFont()
        renderAll() // 宽度由下方 refreshWidthTargets 统一应用
        rebuildFontPick()
        // 面板开着启动：补一次定位（否则面板没有 left/top 会落在静态位置）
        if (state.open) placePanel()

        // 悬浮按钮拖动 + 点击
        let drag = null
        function onPointerDown(e) {
          if (e.button !== 0) return
          drag = { sx: e.clientX, sy: e.clientY, ox: fab.offsetLeft, oy: fab.offsetTop, moved: false }
          fab.setPointerCapture(e.pointerId)
          e.preventDefault()
        }
        function onPointerMove(e) {
          if (!drag) return
          const dx = e.clientX - drag.sx
          const dy = e.clientY - drag.sy
          if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
          if (!drag.moved) return
          const [x, y] = clampPos(drag.ox + dx, drag.oy + dy, FAB_SIZE, FAB_SIZE)
          fab.style.left = x + 'px'
          fab.style.top = y + 'px'
        }
        function onPointerUp() {
          if (!drag) return
          const wasDrag = drag.moved
          drag = null
          if (wasDrag) {
            // 同步内存位置：窗口 resize 时按拖动后的绝对位置夹取，不能跳回旧位置/默认右下角
            const x = Number.parseFloat(fab.style.left)
            const y = Number.parseFloat(fab.style.top)
            state.x = Number.isFinite(x) ? x : fab.offsetLeft
            state.y = Number.isFinite(y) ? y : fab.offsetTop
            writeState({ x: state.x, y: state.y })
          } else {
            togglePanel(!state.open)
          }
        }
        function onPointerCancel() {
          drag = null
        }
        fab.addEventListener('pointerdown', onPointerDown)
        fab.addEventListener('pointermove', onPointerMove)
        fab.addEventListener('pointerup', onPointerUp)
        fab.addEventListener('pointercancel', onPointerCancel)
        // 键盘激活（Enter/Space）的 click detail=0，单独走开合；鼠标 click 由 pointerup 处理
        fab.addEventListener('click', (e) => {
          if (e.detail === 0) togglePanel(!state.open)
        })
        closeBtn.addEventListener('click', () => togglePanel(false))

        // 面板拖动 / 拉拽高度（>4px 才算拖动；双击标题栏复位）
        let panelDrag = null
        let panelResize = null
        const dragBlocked = (target) =>
          !!(target && target.closest && target.closest('button, input, select, a, .dsrb-row-click, .dsrb-resize, .dsrb-resize-top'))
        panel.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.pointerType === 'touch' || dragBlocked(e.target)) return
          if (e.target === panelBody && e.offsetX >= panelBody.clientWidth) return // 内容区的滚动条
          panelDrag = {
            sx: e.clientX, sy: e.clientY,
            ox: Number.parseFloat(panel.style.left) || 0,
            oy: Number.parseFloat(panel.style.top) || 0,
            moved: false,
          }
          e.preventDefault()
        })
        const startResize = (fromTop) => (e) => {
          if (e.button !== 0) return
          panelResize = {
            sy: e.clientY,
            oh: panel.offsetHeight,
            oy: Number.parseFloat(panel.style.top) || 0,
            fromTop,
            moved: false,
          }
          e.preventDefault()
        }
        resizeTop.addEventListener('pointerdown', startResize(true))
        resizeBottom.addEventListener('pointerdown', startResize(false))
        function onPanelPointerMove(e) {
          if (panelDrag) {
            const dx = e.clientX - panelDrag.sx
            const dy = e.clientY - panelDrag.sy
            if (Math.abs(dx) + Math.abs(dy) > 4) panelDrag.moved = true
            if (!panelDrag.moved) return
            const x = Math.min(Math.max(0, panelDrag.ox + dx), Math.max(0, window.innerWidth - panel.offsetWidth))
            const y = Math.min(Math.max(0, panelDrag.oy + dy), Math.max(0, window.innerHeight - 34)) // 至少留 34px 可抓回
            panel.style.left = x + 'px'
            panel.style.top = y + 'px'
          } else if (panelResize) {
            const dy = e.clientY - panelResize.sy
            if (Math.abs(dy) > 4) panelResize.moved = true
            if (!panelResize.moved) return
            if (panelResize.fromTop) {
              // 顶边拉拽：高度与上缘一起变（下缘不动）
              let h = Math.max(PANEL_MIN_H, Math.min(panelResize.oh - dy, window.innerHeight - 8))
              let top = panelResize.oy + panelResize.oh - h
              if (top < 0) {
                h += top
                top = 0
              }
              panel.style.top = top + 'px'
              panel.style.height = h + 'px'
              panel.style.maxHeight = h + 'px'
            } else {
              // 底边拉拽：只变高度
              const maxH = Math.max(PANEL_MIN_H, window.innerHeight - panel.offsetTop - 8)
              const h = Math.min(maxH, Math.max(PANEL_MIN_H, panelResize.oh + dy))
              panel.style.height = h + 'px'
              panel.style.maxHeight = h + 'px'
            }
          }
        }
        function onPanelPointerUp() {
          if (panelDrag) {
            if (panelDrag.moved) {
              const x = Number.parseFloat(panel.style.left)
              const y = Number.parseFloat(panel.style.top)
              if (Number.isFinite(x) && Number.isFinite(y)) {
                state.panelX = x
                state.panelY = y
                writeState({ panelX: x, panelY: y })
              }
            }
            panelDrag = null
          }
          if (panelResize) {
            if (panelResize.moved) {
              const h = Number.parseFloat(panel.style.height)
              if (Number.isFinite(h)) {
                const patch = { panelH: h }
                state.panelH = h
                if (panelResize.fromTop) {
                  // 顶边拉拽同时改变了上缘位置，一并落盘
                  const t = Number.parseFloat(panel.style.top)
                  const x = Number.parseFloat(panel.style.left)
                  if (Number.isFinite(t)) {
                    state.panelY = t
                    patch.panelY = t
                  }
                  if (Number.isFinite(x)) {
                    state.panelX = x
                    patch.panelX = x
                  }
                }
                writeState(patch)
              }
            }
            panelResize = null
          }
        }
        window.addEventListener('pointermove', onPanelPointerMove)
        window.addEventListener('pointerup', onPanelPointerUp)
        window.addEventListener('pointercancel', onPanelPointerUp)
        headRow.title = t('dragHint')
        headRow.addEventListener('dblclick', () => {
          // 复位：位置与高度一起回自动布局
          state.panelX = null
          state.panelY = null
          state.panelH = null
          writeState({ panelX: null, panelY: null, panelH: null })
          placePanel()
        })

        // 复制为 Markdown：vendored turndown + gfm（MIT，见文件尾）；公式从 KaTeX annotation 还原为 $…$ / $$…$$
        function findTexSource(root) {
          const walk = (node) => {
            for (const k of node.childNodes) {
              // tagName 大小写随命名空间而变（HTML 大写 / MathML 小写）
              if (String(k.tagName).toUpperCase() === 'ANNOTATION' && k.getAttribute('encoding') === 'application/x-tex') {
                return (k.textContent || '').trim()
              }
              const hit = walk(k)
              if (hit) return hit
            }
            return ''
          }
          return walk(root)
        }
        function texMarkdown(tex, display) {
          return (display ? '$$' : '$') + tex + (display ? '$$' : '$')
        }
        const DSH_META_ATTR = 'data-dsrb-md-meta'
        const DSH_FENCE_LANG_ATTR = 'data-dsrb-md-fence-lang'
        /** 官方 Markdown 渲染器挂在 DOM 上的 Symbol 元数据（cloneContents 不复制 Symbol/expando）。 */
        function readDshMarkdownMeta(node) {
          if (!node || node.nodeType !== 1 || typeof Object.getOwnPropertySymbols !== 'function') return null
          for (const sym of Object.getOwnPropertySymbols(node)) {
            const label = typeof sym.description === 'string' ? sym.description : String(sym)
            if (label.indexOf('dsh.markdownNodeMeta') === -1) continue
            const value = node[sym]
            if (value && typeof value === 'object' && typeof value.kind === 'string') return value
          }
          return null
        }
        function nearestFenceMeta(node) {
          let el = node && node.nodeType === 1 ? node : node && node.parentElement
          while (el && el !== document.body && el !== document.documentElement) {
            const meta = readDshMarkdownMeta(el)
            if (meta && meta.kind === 'fence') return meta
            if (el.matches && el.matches('[data-chat-node-key], [data-text-interaction-source]')) break
            el = el.parentElement
          }
          return null
        }
        function fenceLangFromMeta(meta) {
          if (!meta || typeof meta.lang !== 'string') return ''
          const lang = meta.lang.trim()
          return lang && !/\s/.test(lang) ? lang : ''
        }
        /** 行内代码只取可见文本：忽略 DSH 链接图标/文件按钮里的 SVG，避免嵌套锚点语法。 */
        function rawVisibleText(node) {
          let out = ''
          for (const child of node.childNodes || []) {
            if (child.nodeType === 3) {
              out += child.nodeValue
            } else if (child.nodeType === 1) {
              const tag = String(child.tagName || '').toUpperCase()
              if (tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE') continue
              if (child.getAttribute && child.getAttribute('aria-hidden') === 'true') continue
              out += rawVisibleText(child)
            }
          }
          return out
        }
        function inlineCodeMarkdown(content) {
          if (!content) return ''
          content = content.replace(/\r?\n|\r/g, ' ')
          const extraSpace = /^`|^ .*?[^ ].* $|`$/.test(content) ? ' ' : ''
          let delimiter = '`'
          const matches = content.match(/`+/gm) || []
          while (matches.indexOf(delimiter) !== -1) delimiter += '`'
          return delimiter + extraSpace + content + extraSpace + delimiter
        }
        let turndownSvc = null
        /** 懒建并复用 turndown 实例；补公式还原与表格单元格 | 转义。 */
        function getTurndown() {
          if (turndownSvc) return turndownSvc
          turndownSvc = new TurndownService({ codeBlockStyle: 'fenced', headingStyle: 'atx', bulletListMarker: '-' })
          turndownSvc.use(turndownPluginGfm.gfm)
          turndownSvc.addRule('inlineCodeRaw', {
            filter: (node) => {
              if (node.nodeName !== 'CODE') return false
              const parent = node.parentNode
              const hasSiblings = node.previousSibling || node.nextSibling
              return !(parent && parent.nodeName === 'PRE' && !hasSiblings)
            },
            replacement: (_content, node) => inlineCodeMarkdown(rawVisibleText(node)),
          })
          // vendored gfm 不转义单元格里的 |，会断列
          turndownSvc.addRule('tableCellPipes', {
            filter: ['th', 'td'],
            replacement: (content, node) => {
              const prefix = node.cellIndex === 0 ? '| ' : ' '
              return prefix + content.replace(/\|/g, '\\|') + ' |'
            },
          })
          turndownSvc.addRule('katex', {
            filter: (node) => {
              const cls = String((node && node.className) || '')
              return /(^|\s)katex(\s|$)/.test(cls) || cls.indexOf('katex-display') !== -1
            },
            replacement: (_content, node) => {
              const tex = findTexSource(node)
              if (!tex) return ''
              const display = String(node.className).indexOf('katex-display') !== -1
              return display ? '\n' + texMarkdown(tex, true) + '\n' : texMarkdown(tex, false)
            },
          })
          return turndownSvc
        }
        /** 克隆前暂存官方元数据到属性（同步恢复），让 cloneContents/局部结构克隆都能带走。 */
        function annotateDshMarkdownMeta(work, elOf) {
          const changed = []
          const metaByKey = new Map()
          let nextId = 0
          const remember = (el, attr, value) => {
            const prev = el.getAttribute(attr)
            el.setAttribute(attr, value)
            changed.push({ el, attr, prev })
          }
          const scope = elOf(work.commonAncestorContainer)
          const restore = () => {
            for (let i = changed.length - 1; i >= 0; i--) {
              const item = changed[i]
              try {
                if (item.prev === null) item.el.removeAttribute(item.attr)
                else item.el.setAttribute(item.attr, item.prev)
              } catch { /* 忽略 */ }
            }
          }
          if (!scope || scope.nodeType !== 1) return { metaByKey, restore }
          try {
            const metaSelector = 'a, button, img, span[class*="imageAlt"]'
            const candidates = new Set()
            if (scope.matches && scope.matches(metaSelector)) candidates.add(scope)
            if (scope.querySelectorAll) {
              for (const el of scope.querySelectorAll(metaSelector)) candidates.add(el)
            }
            for (let el = scope; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
              if (el.nodeType === 1 && el.matches && el.matches(metaSelector)) candidates.add(el)
            }
            for (const el of candidates) {
              if (!work.intersectsNode(el)) continue
              const meta = readDshMarkdownMeta(el)
              if (!meta || (meta.kind !== 'link' && meta.kind !== 'image')) continue
              const key = String(++nextId)
              metaByKey.set(key, meta)
              remember(el, DSH_META_ATTR, key)
            }
            // 代码围栏原始 lang 在祖先 Symbol 上（横幅可能显示小写截断值）；克隆前记到 pre 上
            const pres = new Set()
            if (scope.tagName === 'PRE') pres.add(scope)
            if (scope.querySelectorAll) {
              for (const el of scope.querySelectorAll('pre')) pres.add(el)
            }
            for (let el = scope; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
              if (el.nodeType === 1 && el.tagName === 'PRE') pres.add(el)
            }
            for (const pre of pres) {
              if (!work.intersectsNode(pre)) continue
              const lang = fenceLangFromMeta(nearestFenceMeta(pre))
              if (lang) remember(pre, DSH_FENCE_LANG_ATTR, lang)
            }
          } catch (err) {
            restore()
            throw err
          }
          return { metaByKey, restore }
        }
        /** 把官方元数据还原到克隆片段：文件链接按钮→锚点，图片取回原始地址/alt（含失败占位）。 */
        function applyDshMarkdownMeta(box, metaByKey) {
          const nodes = [...box.querySelectorAll('[' + DSH_META_ATTR + ']')]
          for (const node of nodes) {
            const key = node.getAttribute(DSH_META_ATTR)
            const meta = metaByKey.get(key)
            node.removeAttribute(DSH_META_ATTR)
            if (!meta) continue
            if (meta.kind === 'link') {
              if (typeof meta.url !== 'string' || !meta.url) continue
              if (node.tagName === 'A') {
                node.setAttribute('href', meta.url)
              } else {
                const a = document.createElement('a')
                a.setAttribute('href', meta.url)
                while (node.firstChild) a.appendChild(node.firstChild)
                node.replaceWith(a)
              }
            } else if (meta.kind === 'image') {
              const url = typeof meta.url === 'string' ? meta.url : ''
              const alt = typeof meta.alt === 'string' ? meta.alt : ''
              const img = node.tagName === 'IMG' ? node : (node.querySelector ? node.querySelector('img') : null)
              if (img) {
                if (url) img.setAttribute('src', url)
                img.setAttribute('alt', alt)
              } else if (url) {
                const image = document.createElement('img')
                image.setAttribute('src', url)
                image.setAttribute('alt', alt)
                node.replaceWith(image)
              }
            }
          }
        }
        /** 端点落在图片元数据占位（失败/降级 span）内时扩到整张图（原子复制）。 */
        function expandImageMetaEndpoints(work, elOf) {
          const imageMetaAt = (node) => {
            let el = elOf(node)
            while (el && el !== document.body && el !== document.documentElement) {
              const meta = readDshMarkdownMeta(el)
              if (meta && meta.kind === 'image') return el
              if (el.matches && el.matches('[data-chat-node-key], [data-text-interaction-source]')) break
              el = el.parentElement
            }
            return null
          }
          const start = imageMetaAt(work.startContainer)
          const end = imageMetaAt(work.endContainer)
          if (start && start.parentNode) work.setStartBefore(start)
          if (end && end.parentNode) work.setEndAfter(end)
        }
        /** 压缩段间空行；围栏代码块内部原样保留。 */
        function tidyMarkdown(md) {
          const out = []
          let fence = null
          let blanks = 0
          for (const line of md.split('\n')) {
            const m = /^\s*(?:>\s*)*(`{3,}|~{3,})/.exec(line)
            if (fence) {
              out.push(line)
              if (m && m[1][0] === fence[0] && m[1].length >= fence.length &&
                  /^\s*(?:>\s*)*(?:`{3,}|~{3,})\s*$/.test(line)) fence = null
              continue
            }
            if (!line.trim()) {
              if (blanks < 1) out.push('')
              blanks += 1
              continue
            }
            blanks = 0
            out.push(line)
            if (m) fence = m[1]
          }
          return out.join('\n').trim()
        }
        /** 向上找选区端点最近的匹配元素。 */
        function closestFrom(node, selector, elOf) {
          const el = elOf(node)
          return el && el.closest ? el.closest(selector) : null
        }
        /** 选区所在的块级上下文：引用层数与最近的标题级别。 */
        function blockContext(node) {
          let quotes = 0
          let heading = 0
          let el = node && (node.nodeType === 1 ? node : node.parentElement)
          while (el && !el.matches('[data-chat-node-key], [data-text-interaction-source]')) {
            if (el.tagName === 'BLOCKQUOTE') quotes += 1
            else if (!heading) {
              const level = /^H([1-6])$/.exec(el.tagName)
              if (level) heading = Number(level[1])
            }
            el = el.parentElement
          }
          return { quotes, heading }
        }
        /** 逐行补回引用前缀（嵌套引用逐层叠加）。 */
        function quoteMarkdown(md, depth) {
          if (!depth) return md
          const line = '> '.repeat(depth)
          const blank = line.trimEnd()
          return md.split('\n').map((text) => (text ? line + text : blank)).join('\n')
        }
        function cellAlign(cell) {
          const valid = (value) => value === 'left' || value === 'right' || value === 'center'
          const explicit = (cell.getAttribute('align') || '').toLowerCase()
          if (valid(explicit)) return explicit
          const inline = cell.style && cell.style.textAlign ? cell.style.textAlign.toLowerCase() : ''
          if (valid(inline)) return inline
          const cls = String(cell.className || '')
          const named = /(?:^|\s)(?:align-|text-align-|md-align-|text-)(left|center|right)(?:\s|$)/.exec(cls)
          return named ? named[1] : ''
        }
        /** 只有 DSH 实际渲染出的 GFM 表（唯一表头、等宽行、行内单元格）才可还原。 */
        function gfmTableParts(table) {
          const head = table.tHead
          if (!head || head.rows.length !== 1 || table.tFoot || table.caption) return null
          const header = head.rows[0]
          const headerCells = [...header.cells]
          const width = headerCells.length
          if (!width || headerCells.some((cell) => cell.tagName !== 'TH')) return null
          // 单元格只能放行内内容，块结构/独立公式会破坏 GFM 行结构
          const cellFits = (cell) =>
            cell.rowSpan === 1 && cell.colSpan === 1 &&
            !cell.querySelector('table, ul, ol, pre, blockquote, p, div, h1, h2, h3, h4, h5, h6, hr, br, .katex-display')
          const rowFits = (row) =>
            row.cells.length === width && [...row.cells].every(cellFits)
          const rows = [...table.rows]
          if (rows[0] !== header || !rows.every(rowFits)) return null
          return { header, headerCells, rows }
        }
        /** 用原表的结构化表头 + 指定行区间生成一张完整 GFM 表（单元格行内内容）。 */
        function buildGfmTable(parts, lo, hi) {
          const { header, headerCells, rows } = parts
          const body = rows.slice(Math.max(0, lo), Math.min(rows.length - 1, hi) + 1).filter((row) => row !== header)
          const table = document.createElement('table')
          const thead = document.createElement('thead')
          const headRow = document.createElement('tr')
          for (const cell of headerCells) headRow.append(cell.cloneNode(true))
          thead.append(headRow)
          table.append(thead)
          if (body.length) {
            const tbody = document.createElement('tbody')
            for (const row of body) {
              const tr = document.createElement('tr')
              for (const cell of row.cells) tr.append(cell.cloneNode(true))
              tbody.append(tr)
            }
            table.append(tbody)
          }
          return table
        }
        /** 表格：按显示结构还原 GFM（整行 + 原表头）；非 GFM 结构返回 false 交还原生。 */
        function tableReplacement(range, elOf) {
          const startTable = closestFrom(range.startContainer, 'table', elOf)
          const endTable = closestFrom(range.endContainer, 'table', elOf)
          if (!startTable && !endTable) return null
          if (!startTable || !endTable || startTable !== endTable) return null // 跨表/混合选区走通用转换
          const startCell = closestFrom(range.startContainer, 'td,th', elOf)
          const endCell = closestFrom(range.endContainer, 'td,th', elOf)
          if (!startCell || !endCell) return null
          if (startCell === endCell) return null // 单格按普通行内内容复制
          const startRow = startCell.closest('tr')
          const endRow = endCell.closest('tr')
          if (!startRow || !endRow) return false
          const parts = gfmTableParts(startTable)
          if (!parts) return false
          const rows = parts.rows
          const si = rows.indexOf(startRow)
          const ei = rows.indexOf(endRow)
          if (si < 0 || ei < 0) return false
          const box = document.createElement('div')
          box.append(buildGfmTable(parts, Math.min(si, ei), Math.max(si, ei)))
          return box
        }
        /** 混合选区首/尾表可能只克隆出局部：用原表补成完整行（含表头）。 */
        function completeBoundaryTables(box, work, elOf) {
          const startTable = closestFrom(work.startContainer, 'table', elOf)
          const endTable = closestFrom(work.endContainer, 'table', elOf)
          if (!startTable && !endTable) return
          if (startTable && endTable && startTable === endTable) return
          const cloned = [...box.querySelectorAll('table')]
          if (!cloned.length) return
          const fill = (table, isStart) => {
            if (!table) return
            const parts = gfmTableParts(table)
            if (!parts) return
            const row = closestFrom(isStart ? work.startContainer : work.endContainer, 'tr', elOf)
            if (!row) return
            const index = parts.rows.indexOf(row)
            if (index < 0) return
            const lo = isStart ? index : 1
            const hi = isStart ? parts.rows.length - 1 : Math.max(0, index)
            const target = isStart ? cloned[0] : cloned[cloned.length - 1]
            if (target && target.parentNode) target.replaceWith(buildGfmTable(parts, lo, hi))
          }
          if (startTable) fill(startTable, true)
          if (endTable && endTable !== startTable) fill(endTable, false)
        }
        /** 列表：跨多个列表项时补齐完整项与 ol 起始序号；单项内部保持普通文本。 */
        function listReplacement(range, elOf) {
          const startItem = closestFrom(range.startContainer, 'li', elOf)
          const endItem = closestFrom(range.endContainer, 'li', elOf)
          if (!startItem && !endItem) return null
          if (!startItem || !endItem) return null // 混合选区走通用转换
          const startList = startItem.parentElement
          const endList = endItem.parentElement
          if (!startList || startList !== endList || !/^(UL|OL)$/.test(startList.tagName)) return null
          if (startItem === endItem) return null
          const items = [...startList.children].filter((child) => child.tagName === 'LI')
          const si = items.indexOf(startItem)
          const ei = items.indexOf(endItem)
          if (si < 0 || ei < 0) return false
          const lo = Math.min(si, ei)
          const hi = Math.max(si, ei)
          const ordered = startList.tagName === 'OL'
          const list = document.createElement(ordered ? 'ol' : 'ul')
          if (ordered) {
            const start = Number.parseInt(startList.getAttribute('start') || '1', 10)
            const first = lo + (Number.isFinite(start) ? start : 1)
            if (first !== 1) list.setAttribute('start', String(first))
          }
          for (const item of items.slice(lo, hi + 1)) list.append(item.cloneNode(true))
          const box = document.createElement('div')
          box.append(list)
          return box
        }
        function structuralReplacement(range, elOf) {
          const table = tableReplacement(range, elOf)
          if (table === false) return false
          if (table) return table
          return listReplacement(range, elOf)
        }
        /** DSH 的代码语言只写在横幅里（pre/code 上没有 language-* 类）；优先取官方元数据原值。 */
        function dshCodeLanguage(pre) {
          const exact = fenceLangFromMeta(nearestFenceMeta(pre))
          if (exact) return exact
          const content = pre.closest('[data-code-block-content]')
          const block = content ? content.parentElement : pre.closest('.md-code-block')
          const banner = block ? block.querySelector('[data-code-block-banner]') : null
          if (!banner) return ''
          const info = banner.querySelector('[data-text-interaction-exclude]')
          const span = banner.querySelector('span[class*="language"]') || banner.querySelector('span')
          const raw = (info ? info.textContent : span ? span.textContent : '').trim()
          // 无语言时横幅显示本地化的“代码/Code”，不能当围栏语言
          if (!/^[A-Za-z0-9_+#.-]{1,30}$/.test(raw) || /^code$/i.test(raw)) return ''
          return raw
        }
        /** 把横幅语言补成 language-* 类，并移除横幅等非正文 UI。 */
        function normalizeCodeBlocks(root) {
          for (const pre of root.querySelectorAll('pre')) {
            const exact = pre.getAttribute(DSH_FENCE_LANG_ATTR) || ''
            if (exact || pre.hasAttribute(DSH_FENCE_LANG_ATTR)) pre.removeAttribute(DSH_FENCE_LANG_ATTR)
            const code = pre.firstElementChild
            if (!code || code.tagName !== 'CODE') continue
            if (/(^|\s)language-\S+/.test(code.getAttribute('class') || '')) continue
            const lang = pre.getAttribute('data-dsrb-lang') || exact || dshCodeLanguage(pre)
            if (lang) code.className = (code.className ? code.className + ' ' : '') + 'language-' + lang
          }
          for (const banner of [...root.querySelectorAll('[data-code-block-banner]')]) banner.remove()
        }
        /** 混合选区首/尾代码块可能只克隆出 pre 没带横幅：按原 DOM 端点补语言。 */
        function tagSelectedCodeLanguages(box, work, elOf) {
          const pres = [...box.querySelectorAll('pre')]
          if (!pres.length) return
          const preAt = (node) => {
            const direct = closestFrom(node, 'pre', elOf)
            if (direct) return direct
            const block = closestFrom(node, '.md-code-block', elOf)
            return block ? block.querySelector('[data-code-block-content] pre') : null
          }
          const mark = (pre, original) => {
            if (!original || !pre || pre.getAttribute('data-dsrb-lang')) return
            const lang = dshCodeLanguage(original)
            if (!lang) return
            const text = pre.textContent
            if (text && !original.textContent.includes(text)) return
            pre.setAttribute('data-dsrb-lang', lang)
          }
          mark(pres[0], preAt(work.startContainer))
          if (pres.length > 1) mark(pres[pres.length - 1], preAt(work.endContainer))
        }
        /** 嵌套子项起始时克隆会带出只有子列表的空父 li（→ `-   -   子项`）：拆壳让子列表成为顶层。 */
        function normalizeEmptyListItems(root) {
          for (const li of [...root.querySelectorAll('li')]) {
            const nested = [...li.children].filter((child) => /^(UL|OL)$/.test(child.tagName))
            if (!nested.length) continue
            const own = [...li.childNodes].some((node) =>
              !nested.includes(node) && (node.nodeType === 1 || (node.nodeType === 3 && node.textContent.trim())))
            if (own) continue
            li.replaceWith(...nested)
          }
        }
        /** 从任务项文字开始时克隆会丢 checkbox：按原 li 给首/尾项补回 [x] 状态。 */
        function tagSelectedTaskItems(root, work, elOf) {
          const cloned = [...root.querySelectorAll('li')]
          if (!cloned.length) return
          // DSH 紧凑列表的 checkbox 直接在 li 下，宽松列表（含段落）则在首个 p 下；
          // GFM 规则只认 parentNode=LI 的 checkbox，克隆后统一提到 li 首子节点。
          const ownCheckbox = (li) => {
            for (const child of li.children) {
              if (child.tagName === 'INPUT' && child.type === 'checkbox') return child
              if (child.tagName === 'P') {
                const nested = [...child.children].find((c) => c.tagName === 'INPUT' && c.type === 'checkbox')
                if (nested) return nested
              }
            }
            return null
          }
          // 把任务项首段内联内容展开到 li（与紧凑列表同形），避免 [x] 与文本之间多出空行
          const flattenFirstParagraph = (li) => {
            const p = [...li.children].find((child) => child.tagName === 'P')
            if (!p) return
            if (p.querySelector && p.querySelector('ul, ol, pre, blockquote, table')) return
            while (p.firstChild) li.insertBefore(p.firstChild, p)
            p.remove()
          }
          for (const li of cloned) {
            const box = ownCheckbox(li)
            if (box && box.parentNode !== li) {
              li.insertBefore(box, li.firstChild)
              flattenFirstParagraph(li)
            }
          }
          const mark = (li, original) => {
            if (!li || !original) return
            const source = ownCheckbox(original)
            if (!source) return
            let input = ownCheckbox(li)
            if (!input) {
              const text = li.textContent.trim()
              if (text && !original.textContent.includes(text)) return
              input = document.createElement('input')
              input.setAttribute('type', 'checkbox')
              li.insertBefore(input, li.firstChild)
              flattenFirstParagraph(li)
            }
            input.checked = !!source.checked
            if (input.checked) input.setAttribute('checked', '')
            else if (typeof input.removeAttribute === 'function') input.removeAttribute('checked')
          }
          mark(cloned[0], closestFrom(work.startContainer, 'li', elOf))
          if (cloned.length > 1) mark(cloned[cloned.length - 1], closestFrom(work.endContainer, 'li', elOf))
        }
        /** 有序列表中段起始时克隆会重排序号：按原列表项位置改写克隆 ol 的 start。 */
        function fixOrderedListStarts(root, work, elOf) {
          const list = closestFrom(work.startContainer, 'ol', elOf)
          const item = closestFrom(work.startContainer, 'li', elOf)
          if (!list || !item) return
          const items = [...list.children].filter((child) => child.tagName === 'LI')
          const index = items.indexOf(item)
          if (index < 0) return
          const base = Number.parseInt(list.getAttribute('start') || '1', 10)
          const first = (Number.isFinite(base) ? base : 1) + index
          const target = item.textContent.trim()
          const depth = (node, stop) => {
            let n = 0
            for (let el = node.parentElement; el && el !== stop; el = el.parentElement) {
              if (el.tagName === 'UL' || el.tagName === 'OL') n += 1
              if (el.matches && el.matches('[data-chat-node-key], [data-text-interaction-source]')) break
            }
            return n
          }
          const listDepth = depth(list)
          for (const ol of root.querySelectorAll('ol')) {
            if (depth(ol, root) !== listDepth) continue
            const firstItem = [...ol.children].find((child) => child.tagName === 'LI')
            if (!firstItem || firstItem.textContent.trim() !== target) continue
            ol.setAttribute('start', String(first))
            break
          }
        }
        /** 校验选区里的所有表格并把对齐落到 align；非 GFM 表返回 false。 */
        function normalizeGfmTables(root) {
          for (const table of root.querySelectorAll('table')) {
            const parts = gfmTableParts(table)
            if (!parts) return false
            for (const cell of parts.headerCells) {
              const align = cellAlign(cell)
              if (align) cell.setAttribute('align', align)
            }
          }
          return true
        }
        const EDITABLE_SEL = 'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]'
        const TEXT_INPUT_RE = /^(text|search|email|url|tel|password|number)$/i
        const inOverlay = (n) => !!(n && n.closest && n.closest('[role="dialog"], [role="menu"], [role="listbox"]'))
        /** 从当前选区生成 Markdown 与可选富文本 HTML；不支持的结构返回 null。 */
        function selectionMarkdown(sel) {
          try {
            if (!sel || sel.isCollapsed || !sel.rangeCount) return null
            const elOf = (n) => (n && n.nodeType === 3 ? n.parentElement : n)
            const closestEl = (n, sel2) => {
              const node = elOf(n)
              return node && node.closest ? node.closest(sel2) : null
            }
            const inChat = (n) => !!(closestEl(n, '[data-text-interaction-source]') || closestEl(n, '[data-chat-node-key]'))
            if (!inChat(sel.anchorNode) || !inChat(sel.focusNode)) return null
            if (closestEl(sel.anchorNode, 'input, ' + EDITABLE_SEL) || closestEl(sel.focusNode, 'input, ' + EDITABLE_SEL)) return null
            // 只选代码块横幅（语言/复制按钮等 UI）时不转换
            const bannerStart = closestEl(sel.anchorNode, '[data-code-block-banner]')
            if (bannerStart && bannerStart === closestEl(sel.focusNode, '[data-code-block-banner]')) return null
            const katexAt = (n) => closestEl(n, '.katex')
            const ka = katexAt(sel.anchorNode)
            // 两端落在同一公式内 → 直接输出该公式 LaTeX
            if (ka && ka === katexAt(sel.focusNode)) {
              const tex = findTexSource(ka)
              if (tex) {
                return {
                  text: texMarkdown(tex, !!ka.closest('.katex-display')),
                  html: ka.outerHTML, // 富目标（Word 等）粘贴仍显示公式
                }
              }
            }
            // 端点落在公式内时扩到整个公式（与 KaTeX copy-tex 同策略）
            const work = sel.getRangeAt(0).cloneRange()
            const ks = katexAt(work.startContainer)
            const ke = katexAt(work.endContainer)
            if (ks) work.setStartBefore(ks)
            if (ke) work.setEndAfter(ke)
            expandImageMetaEndpoints(work, elOf)
            const metaAnn = annotateDshMarkdownMeta(work, elOf)
            let structural
            let box
            try {
              structural = structuralReplacement(work, elOf)
              if (structural === false) return null
              if (structural) {
                box = structural
              } else {
                box = document.createElement('div')
                // 克隆会丢掉选区上层的 <pre>/<code>/<strong> 等外壳：按祖先链补回
                const cac = work.commonAncestorContainer
                let anc = cac.nodeType === 1 ? cac : cac.parentElement
                const ancShells = []
                while (anc && anc !== document.body && !anc.matches('[data-chat-node-key], [data-text-interaction-source]')) {
                  ancShells.push(anc)
                  anc = anc.parentElement
                }
                let topShell = -1
                let inlineShell = -1
                const INLINE_SHELL = new Set(['CODE', 'STRONG', 'B', 'EM', 'I', 'DEL', 'S', 'STRIKE', 'A'])
                for (let i = 0; i < ancShells.length; i++) {
                  const ws = getComputedStyle(ancShells[i]).whiteSpace
                  if (ws === 'pre' || ws === 'pre-wrap' || ws === 'pre-line' || ws === 'break-spaces') topShell = i
                  // 行内语义元素取最外层，嵌套格式才能完整保留；DSH 文件链接是带元数据的 button
                  const tag = ancShells[i].tagName
                  const meta = tag === 'BUTTON' ? readDshMarkdownMeta(ancShells[i]) : null
                  if (INLINE_SHELL.has(tag) || (meta && meta.kind === 'link')) inlineShell = i
                }
                if (topShell < 0 && inlineShell >= 0) topShell = inlineShell
                let nestAt = box
                for (let i = topShell; i >= 0; i--) {
                  const shell = ancShells[i].cloneNode(false)
                  if (shell.nodeName === 'PRE') {
                    const lang = dshCodeLanguage(ancShells[i])
                    if (lang) shell.setAttribute('data-dsrb-lang', lang)
                  }
                  nestAt.append(shell)
                  nestAt = shell
                }
                nestAt.append(work.cloneContents())
              }
            } finally {
              metaAnn.restore()
            }
            applyDshMarkdownMeta(box, metaAnn.metaByKey)
            tagSelectedCodeLanguages(box, work, elOf)
            completeBoundaryTables(box, work, elOf)
            normalizeCodeBlocks(box)
            fixOrderedListStarts(box, work, elOf)
            normalizeEmptyListItems(box)
            tagSelectedTaskItems(box, work, elOf)
            // 夹带非 GFM 表格时整段不转换，避免退回 HTML 表或坏表
            if (!normalizeGfmTables(box)) return null
            // 公式场景留存原始 HTML（粘进 Word 等富目标仍可显示公式）
            const html = box.querySelector('.katex') ? box.innerHTML : null
            let md = tidyMarkdown(getTurndown().turndown(box))
            if (!md) return null
            // 补回选区所在的引用/标题语义
            const context = blockContext(work.commonAncestorContainer)
            if (context.heading && !md.includes('\n')) md = '#'.repeat(context.heading) + ' ' + md
            md = quoteMarkdown(md, context.quotes)
            return html ? { text: md, html } : { text: md }
          } catch (err) {
            console.warn('[dsh-happy-reader] 复制转换失败：', err)
            return null
          }
        }
        /** 选区动作与快捷键共用的异步复制入口；返回是否写入成功。 */
        let copyWriteInFlight = false
        async function copySelectionAsMarkdown() {
          if (disposed || copyWriteInFlight) return false
          const sel = typeof document.getSelection === 'function' ? document.getSelection() : null
          const payload = selectionMarkdown(sel)
          if (!payload) return false
          copyWriteInFlight = true
          try {
            const nav = typeof window !== 'undefined' ? window.navigator : null
            const canBlob = typeof window !== 'undefined' && typeof window.Blob === 'function'
            if (payload.html && canBlob && nav && nav.clipboard && typeof nav.clipboard.write === 'function'
              && typeof window.ClipboardItem === 'function') {
              try {
                const textBlob = new window.Blob([payload.text], { type: 'text/plain' })
                const htmlBlob = new window.Blob([payload.html], { type: 'text/html' })
                await nav.clipboard.write([new window.ClipboardItem({ 'text/plain': textBlob, 'text/html': htmlBlob })])
                return true
              } catch { /* 富文本不被接受时退回纯文本 */ }
            }
            if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
              try {
                await nav.clipboard.writeText(payload.text)
                return true
              } catch (err) {
                console.warn('[dsh-happy-reader] 写入剪贴板失败：', err)
              }
            }
            return false
          } finally {
            copyWriteInFlight = false
          }
        }
        copySelectionMarkdown = copySelectionAsMarkdown
        /** 面板内文本编辑控件：Esc 先交给控件，不关面板。 */
        function isTextEditingTarget(n) {
          if (!n || !n.closest) return false
          if (n.closest(EDITABLE_SEL)) return true
          return n.tagName === 'INPUT' && TEXT_INPUT_RE.test(String(n.type || ''))
        }
        function onDocKeyDown(e) {
          if (e.key !== 'Escape' || !state.open || e.defaultPrevented) return
          if (document.fullscreenElement || inPageFullscreen()) return // 全屏下让浏览器退出全屏
          if (e.target && e.target.closest && e.target.closest('.dsrb-panel') && isTextEditingTarget(e.target)) return
          if (inOverlay(e.target) || inOverlay(document.activeElement)) return // 让官方对话框/菜单先处理
          togglePanel(false) // 不 preventDefault，不吞官方 Esc
        }
        document.addEventListener('keydown', onDocKeyDown)

        function onResize() {
          // 未拖动过按右下 16px 锚定；拖动过按记住的位置夹取
          const baseX = state.x == null ? window.innerWidth - FAB_SIZE - 16 : state.x
          const baseY = state.y == null ? window.innerHeight - FAB_SIZE - 16 : state.y
          const [x, y] = clampPos(baseX, baseY, FAB_SIZE, FAB_SIZE)
          fab.style.left = x + 'px'
          fab.style.top = y + 'px'
          // 自动宽度且面板关闭时宽度无事可做，跳过 DOM/存储开销
          if (state.open || state.widthPx != null) refreshWidthTargets()
          if (state.open) placePanel(undefined, true)
        }
        window.addEventListener('resize', onResize)

        // 宽度目标只随事件变化：启动、面板打开、窗口尺寸、会话切换、官方手柄操作
        refreshWidthTargets()

        // 启动版本标记（诊断用）
        writeState({ lastBootVersion: VERSION })

        // 卸载清理（槽位卸载 / 热重载 / ctx.effect 三路触发；幂等）
        const dispose = () => {
          if (disposed) return
          disposed = true
          overlayAlive = false
          ui = null
          if (shortcutActions === shortcutHandlers) shortcutActions = null
          if (shortcutHintNodes === shortcutHintMap) shortcutHintNodes = null
          if (copySelectionMarkdown === copySelectionAsMarkdown) copySelectionMarkdown = null
          if (widthRefreshTimer) { clearTimeout(widthRefreshTimer); widthRefreshTimer = null }
          if (widthTargetRetry) { clearTimeout(widthTargetRetry); widthTargetRetry = null }
          clearOfficialDragCommit()
          if (widthRenderFrame !== null) {
            if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(widthRenderFrame)
            widthRenderFrame = null
          }
          cancelFontRetry()
          widthObserver.disconnect()
          columnObserver.disconnect()
          window.removeEventListener('resize', onResize)
          window.removeEventListener('pointerup', onWindowPointerUp)
          window.removeEventListener('pointercancel', onWindowPointerUp)
          window.removeEventListener('pointermove', onPanelPointerMove)
          window.removeEventListener('pointerup', onPanelPointerUp)
          window.removeEventListener('pointercancel', onPanelPointerUp)
          document.removeEventListener('pointerdown', onDocPointerDown, true)
          document.removeEventListener('pointermove', onDocPointerMove, true)
          document.removeEventListener('pointerup', onDocPointerUp, true)
          document.removeEventListener('pointercancel', onDocPointerCancel, true)
          document.removeEventListener('keydown', onDocKeyDown)
          fab.remove()
          panel.remove()
          style.remove()
          hideTag.remove()
          hideTopTag.remove()
          fontTag.remove()
          fontPickTag.remove()
          fsTag.remove()
          document.removeEventListener('fullscreenchange', syncFullscreen)
          if (fsAttrObserver) fsAttrObserver.disconnect()
          document.documentElement.removeAttribute(FS_ATTR)
          if (fsOfficialOwned) {
            document.documentElement.removeAttribute('data-fullscreen')
            fsOfficialOwned = false
          }
          removeStyleProperty(document.documentElement, '--dsrb-font-base')
          removeStyleProperty(document.documentElement, '--dsrb-font-scale')
          turndownSvc = null
          // 真正停用（非语言重挂）时把扩展宽度交还官方
          if (!remounting && officialWidthBeforeExt !== undefined) restoreOfficialWidthAfterExt()
          const target = widthTargets()
          if (target) clearWidthOverrides(target.container)
          // 仅当句柄仍属于本实例时才释放
          if (window.__dsrbDisposeOwner === INSTANCE_TOKEN) {
            window.__dsrbDispose = null
            window.__dsrbDisposeOwner = null
          }
          // 非语言重挂时退出本插件进入的全屏
          if (!remounting && document.fullscreenElement === document.documentElement) {
            try {
              const p = document.exitFullscreen()
              if (p && typeof p.catch === 'function') p.catch(() => {})
            } catch { /* 退出失败不阻塞拆除 */ }
          }
        }
        // 主题/语言事件刷新本层 UI 的句柄
        function applyTextFonts() {
          textCjkSelect.value = state.textFontCjk ?? ''
          textLatinSelect.value = state.textFontLatin ?? ''
          kickFontPick()
          renderGroupSummaries()
        }
        function refreshFontPick() { kickFontPick() }
        ui = {
          applyFont,
          renderFontRow,
          renderCodeSizeRow,
          renderCodeFontRow,
          renderTerminalSizeRow,
          renderTerminalFontRow,
          renderTextBaseRow,
          renderGroupSummaries,
          refreshFontPick,
          applyTextFonts,
          scheduleWidthRefresh,
        }
        // 热重载句柄：连同不在 mount DOM 树里的设置页一起拆
        window.__dsrbDispose = () => {
          dispose()
          if (settingsDispose) {
            try { settingsDispose() } catch { /* 忽略 */ }
            settingsDispose = null
          }
          settingsHost = null
          settingsRefresh = null
          settingsAlive = false
        }
        window.__dsrbDisposeOwner = INSTANCE_TOKEN
        return dispose
      } catch (err) {
        // 初始化异常只记日志并清掉半成品
        console.error('[dsh-happy-reader] 面板实体初始化失败：', err)
        overlayAlive = false
        try { host.textContent = '' } catch { /* 忽略 */ }
        return () => {}
      }
    }

    // ══ vendored: turndown start ══
    // turndown 7.2.5（MIT License）——逐字内联自官方发行版 dist/turndown.js。
    // 用途：选区复制时把渲染后的 HTML 按社区标准规则映射回 Markdown（不再是手写标签规则）。
    // 官方仓库：https://github.com/mixmark-io/turndown
    /*
MIT License

Copyright (c) 2017 Dom Christie

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
    */
var TurndownService = (function () {
  'use strict';

  function extend(destination) {
    for (var i = 1; i < arguments.length; i++) {
      var source = arguments[i];
      for (var key in source) {
        if (Object.prototype.hasOwnProperty.call(source, key)) destination[key] = source[key];
      }
    }
    return destination;
  }
  function repeat(character, count) {
    return Array(count + 1).join(character);
  }
  function trimLeadingNewlines(string) {
    return string.replace(/^\n*/, '');
  }
  function trimTrailingNewlines(string) {
    // avoid match-at-end regexp bottleneck, see #370
    var indexEnd = string.length;
    while (indexEnd > 0 && string[indexEnd - 1] === '\n') indexEnd--;
    return string.substring(0, indexEnd);
  }
  function trimNewlines(string) {
    return trimTrailingNewlines(trimLeadingNewlines(string));
  }
  var blockElements = ['ADDRESS', 'ARTICLE', 'ASIDE', 'AUDIO', 'BLOCKQUOTE', 'BODY', 'CANVAS', 'CENTER', 'DD', 'DIR', 'DIV', 'DL', 'DT', 'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM', 'FRAMESET', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER', 'HGROUP', 'HR', 'HTML', 'ISINDEX', 'LI', 'MAIN', 'MENU', 'NAV', 'NOFRAMES', 'NOSCRIPT', 'OL', 'OUTPUT', 'P', 'PRE', 'SECTION', 'TABLE', 'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR', 'UL'];
  function isBlock(node) {
    return is(node, blockElements);
  }
  var voidElements = ['AREA', 'BASE', 'BR', 'COL', 'COMMAND', 'EMBED', 'HR', 'IMG', 'INPUT', 'KEYGEN', 'LINK', 'META', 'PARAM', 'SOURCE', 'TRACK', 'WBR'];
  function isVoid(node) {
    return is(node, voidElements);
  }
  function hasVoid(node) {
    return has(node, voidElements);
  }
  var meaningfulWhenBlankElements = ['A', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TH', 'TD', 'IFRAME', 'SCRIPT', 'AUDIO', 'VIDEO'];
  function isMeaningfulWhenBlank(node) {
    return is(node, meaningfulWhenBlankElements);
  }
  function hasMeaningfulWhenBlank(node) {
    return has(node, meaningfulWhenBlankElements);
  }
  function is(node, tagNames) {
    return tagNames.indexOf(node.nodeName) >= 0;
  }
  function has(node, tagNames) {
    return node.getElementsByTagName && tagNames.some(function (tagName) {
      return node.getElementsByTagName(tagName).length;
    });
  }
  var markdownEscapes = [[/\\/g, '\\\\'], [/\*/g, '\\*'], [/^-/g, '\\-'], [/^\+ /g, '\\+ '], [/^(=+)/g, '\\$1'], [/^(#{1,6}) /g, '\\$1 '], [/`/g, '\\`'], [/^~~~/g, '\\~~~'], [/\[/g, '\\['], [/\]/g, '\\]'], [/^>/g, '\\>'], [/_/g, '\\_'], [/^(\d+)\. /g, '$1\\. ']];
  function escapeMarkdown(string) {
    return markdownEscapes.reduce(function (accumulator, escape) {
      return accumulator.replace(escape[0], escape[1]);
    }, string);
  }

  var rules = {};
  rules.paragraph = {
    filter: 'p',
    replacement: function (content) {
      return '\n\n' + content + '\n\n';
    }
  };
  rules.lineBreak = {
    filter: 'br',
    replacement: function (content, node, options) {
      return options.br + '\n';
    }
  };
  rules.heading = {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    replacement: function (content, node, options) {
      var hLevel = Number(node.nodeName.charAt(1));
      if (options.headingStyle === 'setext' && hLevel < 3) {
        var underline = repeat(hLevel === 1 ? '=' : '-', content.length);
        return '\n\n' + content + '\n' + underline + '\n\n';
      } else {
        return '\n\n' + repeat('#', hLevel) + ' ' + content + '\n\n';
      }
    }
  };
  rules.blockquote = {
    filter: 'blockquote',
    replacement: function (content) {
      content = trimNewlines(content).replace(/^/gm, '> ');
      return '\n\n' + content + '\n\n';
    }
  };
  rules.list = {
    filter: ['ul', 'ol'],
    replacement: function (content, node) {
      var parent = node.parentNode;
      if (parent.nodeName === 'LI' && parent.lastElementChild === node) {
        return '\n' + content;
      } else {
        return '\n\n' + content + '\n\n';
      }
    }
  };
  rules.listItem = {
    filter: 'li',
    replacement: function (content, node, options) {
      var prefix = options.bulletListMarker + '   ';
      var parent = node.parentNode;
      if (parent.nodeName === 'OL') {
        var start = parent.getAttribute('start');
        var index = Array.prototype.indexOf.call(parent.children, node);
        prefix = (start ? Number(start) + index : index + 1) + '.  ';
      }
      var isParagraph = /\n$/.test(content);
      content = trimNewlines(content) + (isParagraph ? '\n' : '');
      content = content.replace(/\n/gm, '\n' + ' '.repeat(prefix.length)); // indent
      return prefix + content + (node.nextSibling ? '\n' : '');
    }
  };
  rules.indentedCodeBlock = {
    filter: function (node, options) {
      return options.codeBlockStyle === 'indented' && node.nodeName === 'PRE' && node.firstChild && node.firstChild.nodeName === 'CODE';
    },
    replacement: function (content, node, options) {
      return '\n\n    ' + node.firstChild.textContent.replace(/\n/g, '\n    ') + '\n\n';
    }
  };
  rules.fencedCodeBlock = {
    filter: function (node, options) {
      return options.codeBlockStyle === 'fenced' && node.nodeName === 'PRE' && node.firstChild && node.firstChild.nodeName === 'CODE';
    },
    replacement: function (content, node, options) {
      var className = node.firstChild.getAttribute('class') || '';
      var language = (className.match(/language-(\S+)/) || [null, ''])[1];
      var code = node.firstChild.textContent;
      var fenceChar = options.fence.charAt(0);
      var fenceSize = 3;
      var fenceInCodeRegex = new RegExp('^' + fenceChar + '{3,}', 'gm');
      var match;
      while (match = fenceInCodeRegex.exec(code)) {
        if (match[0].length >= fenceSize) {
          fenceSize = match[0].length + 1;
        }
      }
      var fence = repeat(fenceChar, fenceSize);
      return '\n\n' + fence + language + '\n' + code.replace(/\n$/, '') + '\n' + fence + '\n\n';
    }
  };
  rules.horizontalRule = {
    filter: 'hr',
    replacement: function (content, node, options) {
      return '\n\n' + options.hr + '\n\n';
    }
  };
  rules.inlineLink = {
    filter: function (node, options) {
      return options.linkStyle === 'inlined' && node.nodeName === 'A' && node.getAttribute('href');
    },
    replacement: function (content, node) {
      var href = escapeLinkDestination(node.getAttribute('href'));
      var title = escapeLinkTitle(cleanAttribute(node.getAttribute('title')));
      var titlePart = title ? ' "' + title + '"' : '';
      return '[' + content + '](' + href + titlePart + ')';
    }
  };
  rules.referenceLink = {
    filter: function (node, options) {
      return options.linkStyle === 'referenced' && node.nodeName === 'A' && node.getAttribute('href');
    },
    replacement: function (content, node, options) {
      var href = escapeLinkDestination(node.getAttribute('href'));
      var title = cleanAttribute(node.getAttribute('title'));
      if (title) title = ' "' + escapeLinkTitle(title) + '"';
      var replacement;
      var reference;
      switch (options.linkReferenceStyle) {
        case 'collapsed':
          replacement = '[' + content + '][]';
          reference = '[' + content + ']: ' + href + title;
          break;
        case 'shortcut':
          replacement = '[' + content + ']';
          reference = '[' + content + ']: ' + href + title;
          break;
        default:
          var id = this.references.length + 1;
          replacement = '[' + content + '][' + id + ']';
          reference = '[' + id + ']: ' + href + title;
      }
      this.references.push(reference);
      return replacement;
    },
    references: [],
    append: function (options) {
      var references = '';
      if (this.references.length) {
        references = '\n\n' + this.references.join('\n') + '\n\n';
        this.references = []; // Reset references
      }
      return references;
    }
  };
  rules.emphasis = {
    filter: ['em', 'i'],
    replacement: function (content, node, options) {
      if (!content.trim()) return '';
      return options.emDelimiter + content + options.emDelimiter;
    }
  };
  rules.strong = {
    filter: ['strong', 'b'],
    replacement: function (content, node, options) {
      if (!content.trim()) return '';
      return options.strongDelimiter + content + options.strongDelimiter;
    }
  };
  rules.code = {
    filter: function (node) {
      var hasSiblings = node.previousSibling || node.nextSibling;
      var isCodeBlock = node.parentNode.nodeName === 'PRE' && !hasSiblings;
      return node.nodeName === 'CODE' && !isCodeBlock;
    },
    replacement: function (content) {
      if (!content) return '';
      content = content.replace(/\r?\n|\r/g, ' ');
      var extraSpace = /^`|^ .*?[^ ].* $|`$/.test(content) ? ' ' : '';
      var delimiter = '`';
      var matches = content.match(/`+/gm) || [];
      while (matches.indexOf(delimiter) !== -1) delimiter = delimiter + '`';
      return delimiter + extraSpace + content + extraSpace + delimiter;
    }
  };
  rules.image = {
    filter: 'img',
    replacement: function (content, node) {
      var alt = escapeMarkdown(cleanAttribute(node.getAttribute('alt')));
      var src = escapeLinkDestination(node.getAttribute('src') || '');
      var title = cleanAttribute(node.getAttribute('title'));
      var titlePart = title ? ' "' + escapeLinkTitle(title) + '"' : '';
      return src ? '![' + alt + ']' + '(' + src + titlePart + ')' : '';
    }
  };
  function cleanAttribute(attribute) {
    return attribute ? attribute.replace(/(\n+\s*)+/g, '\n') : '';
  }
  function escapeLinkDestination(destination) {
    var escaped = destination.replace(/([<>()])/g, '\\$1');
    return escaped.indexOf(' ') >= 0 ? '<' + escaped + '>' : escaped;
  }
  function escapeLinkTitle(title) {
    return title.replace(/"/g, '\\"');
  }

  /**
   * Manages a collection of rules used to convert HTML to Markdown
   */

  function Rules(options) {
    this.options = options;
    this._keep = [];
    this._remove = [];
    this.blankRule = {
      replacement: options.blankReplacement
    };
    this.keepReplacement = options.keepReplacement;
    this.defaultRule = {
      replacement: options.defaultReplacement
    };
    this.array = [];
    for (var key in options.rules) this.array.push(options.rules[key]);
  }
  Rules.prototype = {
    add: function (key, rule) {
      this.array.unshift(rule);
    },
    keep: function (filter) {
      this._keep.unshift({
        filter: filter,
        replacement: this.keepReplacement
      });
    },
    remove: function (filter) {
      this._remove.unshift({
        filter: filter,
        replacement: function () {
          return '';
        }
      });
    },
    forNode: function (node) {
      if (node.isBlank) return this.blankRule;
      var rule;
      if (rule = findRule(this.array, node, this.options)) return rule;
      if (rule = findRule(this._keep, node, this.options)) return rule;
      if (rule = findRule(this._remove, node, this.options)) return rule;
      return this.defaultRule;
    },
    forEach: function (fn) {
      for (var i = 0; i < this.array.length; i++) fn(this.array[i], i);
    }
  };
  function findRule(rules, node, options) {
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (filterValue(rule, node, options)) return rule;
    }
    return undefined;
  }
  function filterValue(rule, node, options) {
    var filter = rule.filter;
    if (typeof filter === 'string') {
      if (filter === node.nodeName.toLowerCase()) return true;
    } else if (Array.isArray(filter)) {
      if (filter.indexOf(node.nodeName.toLowerCase()) > -1) return true;
    } else if (typeof filter === 'function') {
      if (filter.call(rule, node, options)) return true;
    } else {
      throw new TypeError('`filter` needs to be a string, array, or function');
    }
  }

  /**
   * The collapseWhitespace function is adapted from collapse-whitespace
   * by Luc Thevenard.
   *
   * The MIT License (MIT)
   *
   * Copyright (c) 2014 Luc Thevenard <lucthevenard@gmail.com>
   *
   * Permission is hereby granted, free of charge, to any person obtaining a copy
   * of this software and associated documentation files (the "Software"), to deal
   * in the Software without restriction, including without limitation the rights
   * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   * copies of the Software, and to permit persons to whom the Software is
   * furnished to do so, subject to the following conditions:
   *
   * The above copyright notice and this permission notice shall be included in
   * all copies or substantial portions of the Software.
   *
   * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
   * THE SOFTWARE.
   */

  /**
   * collapseWhitespace(options) removes extraneous whitespace from an the given element.
   *
   * @param {Object} options
   */
  function collapseWhitespace(options) {
    var element = options.element;
    var isBlock = options.isBlock;
    var isVoid = options.isVoid;
    var isPre = options.isPre || function (node) {
      return node.nodeName === 'PRE';
    };
    if (!element.firstChild || isPre(element)) return;
    var prevText = null;
    var keepLeadingWs = false;
    var prev = null;
    var node = next(prev, element, isPre);
    while (node !== element) {
      if (node.nodeType === 3 || node.nodeType === 4) {
        // Node.TEXT_NODE or Node.CDATA_SECTION_NODE
        var text = node.data.replace(/[ \r\n\t]+/g, ' ');
        if ((!prevText || / $/.test(prevText.data)) && !keepLeadingWs && text[0] === ' ') {
          text = text.substr(1);
        }

        // `text` might be empty at this point.
        if (!text) {
          node = remove(node);
          continue;
        }
        node.data = text;
        prevText = node;
      } else if (node.nodeType === 1) {
        // Node.ELEMENT_NODE
        if (isBlock(node) || node.nodeName === 'BR') {
          if (prevText) {
            prevText.data = prevText.data.replace(/ $/, '');
          }
          prevText = null;
          keepLeadingWs = false;
        } else if (isVoid(node) || isPre(node)) {
          // Avoid trimming space around non-block, non-BR void elements and inline PRE.
          prevText = null;
          keepLeadingWs = true;
        } else if (prevText) {
          // Drop protection if set previously.
          keepLeadingWs = false;
        }
      } else {
        node = remove(node);
        continue;
      }
      var nextNode = next(prev, node, isPre);
      prev = node;
      node = nextNode;
    }
    if (prevText) {
      prevText.data = prevText.data.replace(/ $/, '');
      if (!prevText.data) {
        remove(prevText);
      }
    }
  }

  /**
   * remove(node) removes the given node from the DOM and returns the
   * next node in the sequence.
   *
   * @param {Node} node
   * @return {Node} node
   */
  function remove(node) {
    var next = node.nextSibling || node.parentNode;
    node.parentNode.removeChild(node);
    return next;
  }

  /**
   * next(prev, current, isPre) returns the next node in the sequence, given the
   * current and previous nodes.
   *
   * @param {Node} prev
   * @param {Node} current
   * @param {Function} isPre
   * @return {Node}
   */
  function next(prev, current, isPre) {
    if (prev && prev.parentNode === current || isPre(current)) {
      return current.nextSibling || current.parentNode;
    }
    return current.firstChild || current.nextSibling || current.parentNode;
  }

  /*
   * Set up window for Node.js
   */

  var root = typeof window !== 'undefined' ? window : {};

  /*
   * Parsing HTML strings
   */

  function canParseHTMLNatively() {
    var Parser = root.DOMParser;
    var canParse = false;

    // Adapted from https://gist.github.com/1129031
    // Firefox/Opera/IE throw errors on unsupported types
    try {
      // WebKit returns null on unsupported types
      if (new Parser().parseFromString('', 'text/html')) {
        canParse = true;
      }
    } catch (e) {}
    return canParse;
  }
  function createHTMLParser() {
    var Parser = function () {};
    {
      if (shouldUseActiveX()) {
        Parser.prototype.parseFromString = function (string) {
          var doc = new window.ActiveXObject('htmlfile');
          doc.designMode = 'on'; // disable on-page scripts
          doc.open();
          doc.write(string);
          doc.close();
          return doc;
        };
      } else {
        Parser.prototype.parseFromString = function (string) {
          var doc = document.implementation.createHTMLDocument('');
          doc.open();
          doc.write(string);
          doc.close();
          return doc;
        };
      }
    }
    return Parser;
  }
  function shouldUseActiveX() {
    var useActiveX = false;
    try {
      document.implementation.createHTMLDocument('').open();
    } catch (e) {
      if (root.ActiveXObject) useActiveX = true;
    }
    return useActiveX;
  }
  var HTMLParser = canParseHTMLNatively() ? root.DOMParser : createHTMLParser();

  function RootNode(input, options) {
    var root;
    if (typeof input === 'string') {
      var doc = htmlParser().parseFromString(
      // DOM parsers arrange elements in the <head> and <body>.
      // Wrapping in a custom element ensures elements are reliably arranged in
      // a single element.
      '<x-turndown id="turndown-root">' + input + '</x-turndown>', 'text/html');
      root = doc.getElementById('turndown-root');
    } else {
      root = input.cloneNode(true);
    }
    collapseWhitespace({
      element: root,
      isBlock: isBlock,
      isVoid: isVoid,
      isPre: options.preformattedCode ? isPreOrCode : null
    });
    return root;
  }
  var _htmlParser;
  function htmlParser() {
    _htmlParser = _htmlParser || new HTMLParser();
    return _htmlParser;
  }
  function isPreOrCode(node) {
    return node.nodeName === 'PRE' || node.nodeName === 'CODE';
  }

  function Node(node, options) {
    node.isBlock = isBlock(node);
    node.isCode = node.nodeName === 'CODE' || node.parentNode.isCode;
    node.isBlank = isBlank(node);
    node.flankingWhitespace = flankingWhitespace(node, options);
    return node;
  }
  function isBlank(node) {
    return !isVoid(node) && !isMeaningfulWhenBlank(node) && /^\s*$/i.test(node.textContent) && !hasVoid(node) && !hasMeaningfulWhenBlank(node);
  }
  function flankingWhitespace(node, options) {
    if (node.isBlock || options.preformattedCode && node.isCode) {
      return {
        leading: '',
        trailing: ''
      };
    }
    var edges = edgeWhitespace(node.textContent);

    // abandon leading ASCII WS if left-flanked by ASCII WS
    if (edges.leadingAscii && isFlankedByWhitespace('left', node, options)) {
      edges.leading = edges.leadingNonAscii;
    }

    // abandon trailing ASCII WS if right-flanked by ASCII WS
    if (edges.trailingAscii && isFlankedByWhitespace('right', node, options)) {
      edges.trailing = edges.trailingNonAscii;
    }
    return {
      leading: edges.leading,
      trailing: edges.trailing
    };
  }
  function edgeWhitespace(string) {
    var m = string.match(/^(([ \t\r\n]*)(\s*))(?:(?=\S)[\s\S]*\S)?((\s*?)([ \t\r\n]*))$/);
    return {
      leading: m[1],
      // whole string for whitespace-only strings
      leadingAscii: m[2],
      leadingNonAscii: m[3],
      trailing: m[4],
      // empty for whitespace-only strings
      trailingNonAscii: m[5],
      trailingAscii: m[6]
    };
  }
  function isFlankedByWhitespace(side, node, options) {
    var sibling;
    var regExp;
    var isFlanked;
    if (side === 'left') {
      sibling = node.previousSibling;
      regExp = / $/;
    } else {
      sibling = node.nextSibling;
      regExp = /^ /;
    }
    if (sibling) {
      if (sibling.nodeType === 3) {
        isFlanked = regExp.test(sibling.nodeValue);
      } else if (options.preformattedCode && sibling.nodeName === 'CODE') {
        isFlanked = false;
      } else if (sibling.nodeType === 1 && !isBlock(sibling)) {
        isFlanked = regExp.test(sibling.textContent);
      }
    }
    return isFlanked;
  }

  var reduce = Array.prototype.reduce;
  function TurndownService(options) {
    if (!(this instanceof TurndownService)) return new TurndownService(options);
    var defaults = {
      rules: rules,
      headingStyle: 'setext',
      hr: '* * *',
      bulletListMarker: '*',
      codeBlockStyle: 'indented',
      fence: '```',
      emDelimiter: '_',
      strongDelimiter: '**',
      linkStyle: 'inlined',
      linkReferenceStyle: 'full',
      br: '  ',
      preformattedCode: false,
      blankReplacement: function (content, node) {
        return node.isBlock ? '\n\n' : '';
      },
      keepReplacement: function (content, node) {
        return node.isBlock ? '\n\n' + node.outerHTML + '\n\n' : node.outerHTML;
      },
      defaultReplacement: function (content, node) {
        return node.isBlock ? '\n\n' + content + '\n\n' : content;
      }
    };
    this.options = extend({}, defaults, options);
    this.rules = new Rules(this.options);
  }
  TurndownService.prototype = {
    /**
     * The entry point for converting a string or DOM node to Markdown
     * @public
     * @param {String|HTMLElement} input The string or DOM node to convert
     * @returns A Markdown representation of the input
     * @type String
     */

    turndown: function (input) {
      if (!canConvert(input)) {
        throw new TypeError(input + ' is not a string, or an element/document/fragment node.');
      }
      if (input === '') return '';
      var output = process.call(this, new RootNode(input, this.options));
      return postProcess.call(this, output);
    },
    /**
     * Add one or more plugins
     * @public
     * @param {Function|Array} plugin The plugin or array of plugins to add
     * @returns The Turndown instance for chaining
     * @type Object
     */

    use: function (plugin) {
      if (Array.isArray(plugin)) {
        for (var i = 0; i < plugin.length; i++) this.use(plugin[i]);
      } else if (typeof plugin === 'function') {
        plugin(this);
      } else {
        throw new TypeError('plugin must be a Function or an Array of Functions');
      }
      return this;
    },
    /**
     * Adds a rule
     * @public
     * @param {String} key The unique key of the rule
     * @param {Object} rule The rule
     * @returns The Turndown instance for chaining
     * @type Object
     */

    addRule: function (key, rule) {
      this.rules.add(key, rule);
      return this;
    },
    /**
     * Keep a node (as HTML) that matches the filter
     * @public
     * @param {String|Array|Function} filter The unique key of the rule
     * @returns The Turndown instance for chaining
     * @type Object
     */

    keep: function (filter) {
      this.rules.keep(filter);
      return this;
    },
    /**
     * Remove a node that matches the filter
     * @public
     * @param {String|Array|Function} filter The unique key of the rule
     * @returns The Turndown instance for chaining
     * @type Object
     */

    remove: function (filter) {
      this.rules.remove(filter);
      return this;
    },
    /**
     * Escapes Markdown syntax
     * @public
     * @param {String} string The string to escape
     * @returns A string with Markdown syntax escaped
     * @type String
     */

    escape: function (string) {
      return escapeMarkdown(string);
    }
  };

  /**
   * Reduces a DOM node down to its Markdown string equivalent
   * @private
   * @param {HTMLElement} parentNode The node to convert
   * @returns Accumulator with Markdown representation parts of the node
   * @type Array
   */

  function process(parentNode) {
    var self = this;
    return reduce.call(parentNode.childNodes, function (output, node) {
      node = new Node(node, self.options);
      var replacement = '';
      if (node.nodeType === 3) {
        replacement = node.isCode ? node.nodeValue : self.escape(node.nodeValue);
      } else if (node.nodeType === 1) {
        replacement = replacementForNode.call(self, node);
      }
      join(output, replacement);
      return output;
    }, []);
  }

  /**
   * Appends strings as each rule requires and trims the output
   * @private
   * @param {Array} output The conversion output accumulator
   * @returns A trimmed version of the ouput
   * @type String
   */

  function postProcess(output) {
    var self = this;
    this.rules.forEach(function (rule) {
      if (typeof rule.append === 'function') {
        join(output, rule.append(self.options));
      }
    });
    return output.join('').replace(/^[\t\r\n]+/, '').replace(/[\t\r\n\s]+$/, '');
  }

  /**
   * Converts an element node to its Markdown equivalent
   * @private
   * @param {HTMLElement} node The node to convert
   * @returns A Markdown representation of the node
   * @type String
   */

  function replacementForNode(node) {
    var rule = this.rules.forNode(node);
    var content = process.call(this, node).join('');
    var whitespace = node.flankingWhitespace;
    if (whitespace.leading || whitespace.trailing) content = content.trim();
    return whitespace.leading + rule.replacement(content, node, this.options) + whitespace.trailing;
  }

  /**
   * Joins replacement with the current output accumulator using the appropriate number of new lines
   * (makes sure the only trailing whitespace will be in the last array element)
   * @private
   * @param {String} output The current conversion output accumulator
   * @param {String} replacement The string to append to the output
   */

  function join(output, replacement) {
    var tail = output.pop() || '';
    var s1 = trimTrailingNewlines(tail);
    var s2 = trimLeadingNewlines(replacement);
    var nls = Math.max(tail.length - s1.length, replacement.length - s2.length);
    var separator = '\n\n'.substring(0, nls);
    if (s1) output.push(s1);
    if (separator) output.push(separator);
    if (s2) output.push(s2);
  }

  /**
   * Determines whether an input can be converted
   * @private
   * @param {String|HTMLElement} input Describe this parameter
   * @returns Describe what it returns
   * @type String|Object|Array|Boolean|Number
   */

  function canConvert(input) {
    return input != null && (typeof input === 'string' || input.nodeType && (input.nodeType === 1 || input.nodeType === 9 || input.nodeType === 11));
  }

  return TurndownService;

})();
    // ══ vendored: turndown end ══

    // ══ vendored: turndown-plugin-gfm start ══
    // turndown-plugin-gfm 1.0.2（MIT License）——逐字内联自官方发行版 dist/turndown-plugin-gfm.js。
    // 用途：turndown 的 GFM 扩展（表格 / 删除线 / 任务列表）——它们不在 turndown 核心内。
    // 官方仓库：https://github.com/mixmark-io/turndown-plugin-gfm
    /*
MIT License

Copyright (c) 2017 Dom Christie

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
    */
var turndownPluginGfm = (function (exports) {
'use strict';

var highlightRegExp = /highlight-(?:text|source)-([a-z0-9]+)/;

function highlightedCodeBlock (turndownService) {
  turndownService.addRule('highlightedCodeBlock', {
    filter: function (node) {
      var firstChild = node.firstChild;
      return (
        node.nodeName === 'DIV' &&
        highlightRegExp.test(node.className) &&
        firstChild &&
        firstChild.nodeName === 'PRE'
      )
    },
    replacement: function (content, node, options) {
      var className = node.className || '';
      var language = (className.match(highlightRegExp) || [null, ''])[1];

      return (
        '\n\n' + options.fence + language + '\n' +
        node.firstChild.textContent +
        '\n' + options.fence + '\n\n'
      )
    }
  });
}

function strikethrough (turndownService) {
  turndownService.addRule('strikethrough', {
    filter: ['del', 's', 'strike'],
    replacement: function (content) {
      return '~' + content + '~'
    }
  });
}

var indexOf = Array.prototype.indexOf;
var every = Array.prototype.every;
var rules = {};

rules.tableCell = {
  filter: ['th', 'td'],
  replacement: function (content, node) {
    return cell(content, node)
  }
};

rules.tableRow = {
  filter: 'tr',
  replacement: function (content, node) {
    var borderCells = '';
    var alignMap = { left: ':--', right: '--:', center: ':-:' };

    if (isHeadingRow(node)) {
      for (var i = 0; i < node.childNodes.length; i++) {
        var border = '---';
        var align = (
          node.childNodes[i].getAttribute('align') || ''
        ).toLowerCase();

        if (align) border = alignMap[align] || border;

        borderCells += cell(border, node.childNodes[i]);
      }
    }
    return '\n' + content + (borderCells ? '\n' + borderCells : '')
  }
};

rules.table = {
  // Only convert tables with a heading row.
  // Tables with no heading row are kept using `keep` (see below).
  filter: function (node) {
    return node.nodeName === 'TABLE' && isHeadingRow(node.rows[0])
  },

  replacement: function (content) {
    // Ensure there are no blank lines
    content = content.replace('\n\n', '\n');
    return '\n\n' + content + '\n\n'
  }
};

rules.tableSection = {
  filter: ['thead', 'tbody', 'tfoot'],
  replacement: function (content) {
    return content
  }
};

// A tr is a heading row if:
// - the parent is a THEAD
// - or if its the first child of the TABLE or the first TBODY (possibly
//   following a blank THEAD)
// - and every cell is a TH
function isHeadingRow (tr) {
  var parentNode = tr.parentNode;
  return (
    parentNode.nodeName === 'THEAD' ||
    (
      parentNode.firstChild === tr &&
      (parentNode.nodeName === 'TABLE' || isFirstTbody(parentNode)) &&
      every.call(tr.childNodes, function (n) { return n.nodeName === 'TH' })
    )
  )
}

function isFirstTbody (element) {
  var previousSibling = element.previousSibling;
  return (
    element.nodeName === 'TBODY' && (
      !previousSibling ||
      (
        previousSibling.nodeName === 'THEAD' &&
        /^\s*$/i.test(previousSibling.textContent)
      )
    )
  )
}

function cell (content, node) {
  var index = indexOf.call(node.parentNode.childNodes, node);
  var prefix = ' ';
  if (index === 0) prefix = '| ';
  return prefix + content + ' |'
}

function tables (turndownService) {
  turndownService.keep(function (node) {
    return node.nodeName === 'TABLE' && !isHeadingRow(node.rows[0])
  });
  for (var key in rules) turndownService.addRule(key, rules[key]);
}

function taskListItems (turndownService) {
  turndownService.addRule('taskListItems', {
    filter: function (node) {
      return node.type === 'checkbox' && node.parentNode.nodeName === 'LI'
    },
    replacement: function (content, node) {
      return (node.checked ? '[x]' : '[ ]') + ' '
    }
  });
}

function gfm (turndownService) {
  turndownService.use([
    highlightedCodeBlock,
    strikethrough,
    tables,
    taskListItems
  ]);
}

exports.gfm = gfm;
exports.highlightedCodeBlock = highlightedCodeBlock;
exports.strikethrough = strikethrough;
exports.tables = tables;
exports.taskListItems = taskListItems;

return exports;

}({}));
    // ══ vendored: turndown-plugin-gfm end ══

    exports.apply = apply
    exports.inject = ['slots']

    return module.exports
  },
})
