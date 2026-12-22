// Shared building blocks. Every helper returns an HTML string; `app` tells it which platform's
// look to draw. Feature files compose these and add their own markup.
(() => {
  const icons = window.UNES_ICONS;

  const esc = (text) =>
    String(text ?? "").replace(
      /[&<>"]/g,
      (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char],
    );
  const when = (condition, html) => (condition ? html : "");
  const each = (items, render) => items.map(render).join("");
  const attr = (name, value) =>
    value == null || value === false ? "" : ` ${name}="${esc(value)}"`;
  const act = (action) => attr("data-act", action);
  // color-mix keeps a token's theme while giving it an alpha: alpha("var(--accent)", 0.12).
  const alpha = (color, opacity) =>
    `color-mix(in srgb, ${color} ${Math.round(opacity * 1000) / 10}%, transparent)`;

  // ---------- Icons ----------

  const WEIGHT = { regular: 0, medium: 0.7, semibold: 1.5, bold: 2.4, heavy: 3.2 };

  // An SF Symbol by its Apple name. `size` is the font size used in SwiftUI.
  function sf(name, size = 17, { weight = "medium", color, className = "" } = {}) {
    const path = icons.sf[name];
    if (path === undefined) console.warn(`No SF symbol "${name}"`);
    const stroked = path?.startsWith("~");
    const box = Math.round(size * (stroked ? 1.3 : 1.22) * 10) / 10;
    const style = color ? ` style="color:${color}"` : "";
    const ink = stroked
      ? `fill="none" stroke="currentColor" stroke-width="${1.7 + WEIGHT[weight] * 0.2}" stroke-linecap="round" stroke-linejoin="round"`
      : `fill="currentColor" stroke="currentColor" stroke-width="${WEIGHT[weight]}"`;
    return `<svg class="icon ${className}" width="${box}" height="${box}" viewBox="0 0 ${stroked ? "24 24" : "56 56"}" ${ink}${style} aria-hidden="true">${(path ?? "").replace("~", "")}</svg>`;
  }

  // A Material icon by its Compose name without "Icons.": md("Filled.DoneAll", 20).
  function md(name, size = 24, { color, className = "" } = {}) {
    const path = icons.md[name];
    if (path === undefined) console.warn(`No Material icon "${name}"`);
    const style = color ? ` style="color:${color}"` : "";
    return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor"${style} aria-hidden="true">${path ?? ""}</svg>`;
  }

  // Picks by platform: icon(app, { ios: "star", android: "Filled.Star" }, 17).
  const icon = (app, names, size, options) =>
    app.ios ? sf(names.ios, size, options) : md(names.android, size, options);

  // ---------- Pages ----------

  // The frame of a screen.
  //   title      navigation title
  //   large      iOS large title that collapses on scroll
  //   back       true for the chevron, or an action to run instead of popping
  //   leading / trailing   nav bar items: HTML strings or navItem() objects
  //   header     Android: replaces the top bar with custom pinned HTML; iOS: hides the bar
  //   backdrop   HTML behind the scrolling content (meshes, tints)
  //   body / footer        content and an optional pinned bottom bar
  //   scroll     false when the body manages its own scrolling
  //   atEnd      action to run when the scroll nears the end
  //   refresh    pulling the page down refreshes it: true, or an action that calls app.refresh()
  function page(app, options) {
    const {
      body = "",
      footer,
      backdrop,
      className = "",
      scroll = true,
      atEnd,
      background,
      refresh,
    } = options;
    const bar = app.ios ? navBar(app, options) : topBar(app, options);
    const large =
      app.ios && options.large ? `<h1 class="large-title">${esc(options.title)}</h1>` : "";
    const refreshing = refresh && app.refreshing;
    const pull = refreshing
      ? `<div class="pull">${app.ios ? activity(app, 24) : spinner(16, { color: "var(--on-surface-variant)", width: 2.5 })}</div>`
      : "";
    const style = background ? ` style="background:${background}"` : "";
    const content = scroll
      ? `<div class="scroll"${attr("data-at-end", atEnd)}${attr("data-refresh", refresh === true ? "refresh" : refresh)}>${large}${body}</div>`
      : `<div class="fixed">${body}</div>`;
    return `<div class="pg ${className}${options.large ? " large" : ""}${bar ? "" : " bare"}${footer ? " with-footer" : ""}${refreshing ? " refreshing" : ""}"${style}>${pull}${
      backdrop ? `<div class="backdrop">${backdrop}</div>` : ""
    }${app.android ? bar + content : content + bar}${footer ? `<footer class="pg-footer">${footer}</footer>` : ""}</div>`;
  }

  // One nav bar item: { icon, text, act, color, label, filled, disabled }.
  function navItem(app, item) {
    if (typeof item === "string") return item;
    const glyph = item.icon
      ? app.ios
        ? sf(item.icon, 17, { weight: "medium" })
        : md(item.icon, 24)
      : "";
    return `<button class="nav-item${item.filled ? " filled" : ""}${item.text ? " text" : ""}"${act(item.act)}${attr("aria-label", item.label ?? item.text)}${item.disabled ? " disabled" : ""}${item.color ? ` style="color:${item.color}"` : ""}>${glyph}${item.text ? `<span>${esc(item.text)}</span>` : ""}</button>`;
  }

  const items = (app, list) => each([list].flat().filter(Boolean), (item) => navItem(app, item));

  // iOS: neighbouring trailing items share one glass capsule, as the system groups them.
  function navBar(app, { title, titleHtml, large, back, leading, trailing, header }) {
    if (header !== undefined) return header ? `<div class="custom-header">${header}</div>` : "";
    if (!title && !titleHtml && !back && !leading && !trailing) return "";
    const lead = back
      ? `<div class="glass-group">${navItem(app, { icon: "chevron.left", act: back === true ? "back" : back, label: "Voltar" })}</div>`
      : leading
        ? `<div class="glass-group">${items(app, leading)}</div>`
        : "";
    const trail = trailing ? `<div class="glass-group">${items(app, trailing)}</div>` : "";
    return `<header class="navbar${large ? " large" : ""}"><div class="nav-side">${lead}</div><div class="nav-title">${titleHtml ?? esc(title)}</div><div class="nav-side end">${trail}</div></header>`;
  }

  // Android: a Material 3 top app bar. `subtitle` adds a second line.
  function topBar(app, { title, titleHtml, subtitle, back, leading, trailing, header }) {
    if (header !== undefined) return header ? `<div class="custom-header">${header}</div>` : "";
    if (!title && !titleHtml && !back && !leading && !trailing) return "";
    const lead = back
      ? navItem(app, {
          icon: "Filled.ArrowBack",
          act: back === true ? "back" : back,
          label: "Voltar",
        })
      : leading
        ? items(app, leading)
        : "";
    return `<header class="topbar">${lead}<div class="topbar-title"><div>${titleHtml ?? esc(title)}</div>${subtitle ? `<small>${esc(subtitle)}</small>` : ""}</div><div class="topbar-actions">${trailing ? items(app, trailing) : ""}</div></header>`;
  }

  // A sheet's own nav bar (iOS sheets with a NavigationStack, or an Android sheet title row).
  function sheetBar(app, { title, leading, trailing }) {
    if (app.android)
      return `<header class="sheet-bar">${leading ? items(app, leading) : ""}<div class="sheet-title">${esc(title)}</div>${trailing ? items(app, trailing) : ""}</header>`;
    const side = (list, end) =>
      `<div class="nav-side${end ? " end" : ""}">${list ? `<div class="glass-group">${items(app, list)}</div>` : ""}</div>`;
    return `<header class="sheet-bar">${side(leading)}<div class="nav-title">${esc(title)}</div>${side(trailing, true)}</header>`;
  }

  // ---------- Tab bar ----------

  const TAB_ITEMS = [
    ["home", "Hoje", "house.fill", "Home"],
    ["schedule", "Horário", "square.grid.2x2.fill", "CalendarMonth"],
    ["disciplines", "Turmas", "square.stack.3d.up.fill", "School"],
    ["messages", "Mensagens", "bubble.left.fill", "ChatBubble"],
    ["me", "Eu", "person.fill", "Person"],
  ];
  const OUTLINED = { ChatBubble: "ChatBubbleOutline", Person: "PersonOutline" };

  function tabBar(app) {
    const unread = window.UNES.unreadMessages?.(app) ?? 0;
    const buttons = each(TAB_ITEMS, ([id, label, symbol, material]) => {
      const active = app.activeTab === id;
      const glyph = app.ios
        ? sf(symbol, 20, { weight: "regular" })
        : md(active ? `Filled.${material}` : `Outlined.${OUTLINED[material] ?? material}`, 24);
      const badge = id === "messages" && unread ? `<b class="tab-badge">${unread}</b>` : "";
      return `<button class="tab" data-act="tab:${id}" aria-current="${active}"><i>${glyph}${badge}</i><span>${label}</span></button>`;
    });
    return `<nav class="tabbar">${buttons}</nav>`;
  }

  // ---------- Controls ----------

  // iOS: UNESButtonStyle tones dark | light | accent | glass | neutral.
  // Android: MelonPrimaryButton (dark, accent, light), MelonGhostButton (neutral), MelonGlassButton (glass).
  function button(app, label, options = {}) {
    const {
      tone = "dark",
      arrow,
      loading,
      disabled,
      icon: lead,
      className = "",
      action,
      height,
    } = options;
    const arrowIcon = app.ios
      ? sf("arrow.right", 15, { weight: "semibold" })
      : `<svg class="icon" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9h10M14 9 9.5 4.5M14 9l-4.500 4.500"/></svg>`;
    return `<button class="btn ${tone} ${className}${loading ? " loading" : ""}"${act(action)}${disabled || loading ? " disabled" : ""}${height ? ` style="height:${height}px"` : ""}>${lead ?? ""}<span>${esc(label)}</span>${arrow && !loading ? arrowIcon : ""}${loading ? spinner(20) : ""}</button>`;
  }

  // A ring spinner (SpinnerRing on iOS, CircularSpinner on Android).
  const spinner = (size = 20, { color = "currentColor", track = "transparent", width = 2 } = {}) =>
    `<i class="spinner" role="progressbar" style="width:${size}px;height:${size}px;border-width:${width}px;border-color:${track};border-top-color:${color};border-right-color:${track === "transparent" ? color : track};border-bottom-color:${track === "transparent" ? color : track}"></i>`;

  // The system ProgressView: spokes on iOS, an arc on Android.
  const activity = (app, size = 20, color = "var(--ink3)") =>
    app.ios
      ? `<i class="spokes" style="width:${size}px;height:${size}px;color:${color}">${each(Array.from({ length: 8 }), (_, i) => `<b style="--i:${i}"></b>`)}</i>`
      : spinner(size, { color: "var(--primary)", width: Math.max(2, size / 11) });

  const toggle = (app, on, action, { disabled, color, label } = {}) =>
    `<button class="switch" role="switch" aria-checked="${Boolean(on)}"${attr("aria-label", label)}${act(action)}${disabled ? " disabled" : ""}${color ? ` style="--on:${color}"` : ""}><i></i></button>`;

  // options: [{ id, label, dot }]; `action` receives the id: segmented(app, …, "materials.kind").
  const segmented = (app, options, selected, action) =>
    `<div class="segmented" role="tablist" style="--count:${options.length};--index:${options.findIndex(({ id }) => id === selected)}">${each(
      options,
      ({ id, label, dot }) =>
        `<button role="tab" aria-selected="${id === selected}"${act(`${action}:${id}`)}>${dot ? `<i style="background:${dot}"></i>` : ""}${esc(label)}</button>`,
    )}</div>`;

  // The v2 search field. `bind` is a data path such as "library.query".
  function searchField(
    app,
    { value = "", placeholder = "Buscar", bind, input, submit, clear, className = "" },
  ) {
    return `<label class="search ${className}">${app.ios ? sf("magnifyingglass", 14) : md("Filled.Search", 20)}<input type="text" autocomplete="off" spellcheck="false" value="${esc(value)}" placeholder="${esc(placeholder)}"${attr("data-bind", bind)}${attr("data-input", input)}${attr("data-submit", submit)}>${value && clear ? `<button class="search-clear" aria-label="Limpar"${act(clear)}>${app.ios ? sf("xmark", 10, { weight: "semibold" }) : md("Filled.Close", 18)}</button>` : ""}</label>`;
  }

  // UNESBanner on iOS (tone: danger | warn | info | neutral), MelonBanner on Android
  // (tone: a token such as "var(--status-warn)").
  function banner(
    app,
    { tone = "warn", title, text, action, actionLabel, symbol, className = "" },
  ) {
    if (app.android) {
      const color =
        {
          danger: "var(--status-bad)",
          warn: "var(--status-warn)",
          info: "var(--status-ok)",
          neutral: "var(--primary)",
        }[tone] ?? tone;
      return `<${action ? "button" : "div"} class="banner ${className}"${act(action)} style="--tone:${color}">${md(symbol ?? "Filled.Warning", 22)}<span><strong>${esc(title)}</strong><small>${esc(text)}</small></span>${action ? md("Filled.ChevronRight", 20, { className: "go" }) : ""}</${action ? "button" : "div"}>`;
    }
    const glyph =
      symbol ??
      {
        danger: "exclamationmark.triangle.fill",
        warn: "exclamationmark.triangle.fill",
        info: "checkmark",
        neutral: "info",
      }[tone];
    const color = {
      danger: "var(--danger)",
      warn: "var(--warn)",
      info: "var(--ok)",
      neutral: "var(--ink3)",
    }[tone];
    return `<div class="banner ${tone} ${className}" style="--tone:${color}"><i>${glyph === "info" ? "<b>i</b>" : sf(glyph, 10.5, { weight: "bold" })}</i><div>${title ? `<strong>${esc(title)}</strong>` : ""}<p>${text}</p>${actionLabel ? `<button${act(action)}>${esc(actionLabel)} →</button>` : ""}</div></div>`;
  }

  // Uppercase accent label, optionally led by the pulsing live dot.
  const eyebrow = (text, { color = "var(--accent)", live, className = "" } = {}) =>
    `<div class="eyebrow ${className}" style="color:${color}">${live ? liveDot() : ""}${esc(text)}</div>`;

  const liveDot = (size = 7, color = "var(--live-green)") =>
    `<i class="live-dot" style="width:${size}px;height:${size}px;background:${color}"></i>`;

  const skeleton = (width, height, { radius = 999, className = "" } = {}) =>
    `<i class="skeleton ${className}" style="width:${typeof width === "number" ? `${width}px` : width};height:${height}px;border-radius:${radius}px"></i>`;

  // A centred empty, error or loading state. `art` is any HTML placed above the text.
  const placeholder = ({ art = "", title, text, action, actionLabel, className = "" }) =>
    `<div class="placeholder ${className}">${art}${title ? `<strong>${esc(title)}</strong>` : ""}${text ? `<p>${text}</p>` : ""}${actionLabel ? `<button${act(action)}>${esc(actionLabel)}</button>` : ""}</div>`;

  // ---------- Charts ----------

  // A progress ring: value 0…1.
  function ring(
    value,
    size,
    { width = 4, color = "var(--accent)", track = "var(--line)", body = "", from = -90 } = {},
  ) {
    const r = (size - width) / 2;
    const length = 2 * Math.PI * r;
    return `<span class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke-width="${width}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${track}"/><circle class="ring-value" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-linecap="round" stroke-dasharray="${length}" stroke-dashoffset="${length * (1 - Math.min(1, Math.max(0, value)))}" transform="rotate(${from} ${size / 2} ${size / 2})"/></svg><span>${body}</span></span>`;
  }

  // Points of a polyline scaled to a box, for sparklines: "x,y x,y …".
  function polyline(
    values,
    width,
    height,
    { min = Math.min(...values), max = Math.max(...values), inset = 2 } = {},
  ) {
    const step = (width - inset * 2) / Math.max(1, values.length - 1);
    const range = max - min || 1;
    return values
      .map(
        (value, i) =>
          `${(inset + i * step).toFixed(1)},${(height - inset - ((value - min) / range) * (height - inset * 2)).toFixed(1)}`,
      )
      .join(" ");
  }

  // ---------- Mesh ----------

  // [color, x, y, size, drift path, seconds]
  const MESHES = {
    warm: [
      ["#2d1b4e", -15, -10, 340, "a", 14],
      ["#e85d4e", 50, 30, 300, "b", 11],
      ["#f4a23c", -20, 65, 280, "c", 17],
      ["#b23a7a", 55, 60, 240, "a", 13],
    ],
    cool: [
      ["#1e3a5f", -10, -10, 320, "a", 13],
      ["#3b9eae", 55, 40, 280, "b", 15],
      ["#88d4c1", -15, 60, 260, "c", 12],
    ],
    sun: [
      ["#c94538", -10, -15, 320, "a", 15],
      ["#f4a23c", 50, 35, 300, "b", 12],
      ["#fbd9a8", -5, 55, 280, "c", 14],
    ],
    rose: [
      ["#3d1b3e", -10, -10, 300, "a", 14],
      ["#b23a7a", 50, 30, 290, "b", 13],
      ["#e85d4e", -15, 65, 260, "c", 16],
    ],
    fresh: [
      ["#0f4d3a", -10, -10, 320, "a", 13],
      ["#4aa679", 50, 35, 290, "b", 14],
      ["#f4a23c", -10, 65, 240, "c", 15],
    ],
    // Android only: the Hoje hero while classes are ahead, and once the day is done.
    hero: [
      ["#2d1b4e", -12, -30, 240, "a", 14],
      ["#e85d4e", 48, 10, 220, "b", 11],
      ["#f4a23c", -18, 50, 200, "c", 17],
      ["#b23a7a", 60, 40, 180, "a", 13],
    ],
    dusk: [
      ["#2d1b4e", -12, -30, 240, "a", 14],
      ["#3b5ea8", 50, 20, 220, "b", 11],
      ["#b23a7a", -18, 55, 200, "c", 16],
      ["#2d1b4e", 60, 40, 180, "a", 13],
    ],
  };
  const CUSTOM_MESH = [
    [-12, -28, 230, "a", 14],
    [46, 12, 210, "b", 12],
    [-14, 46, 200, "c", 17],
  ];

  // The living gradient field. `variant` is a name above or a list of colors (Android's custom
  // mesh). Fills its parent, which needs position: relative and overflow: hidden.
  function mesh(variant, { intensity = 1, style = "" } = {}) {
    const blobs = Array.isArray(variant)
      ? CUSTOM_MESH.map((geometry, i) => [variant[i % variant.length], ...geometry])
      : MESHES[variant];
    const layers = each(blobs, ([color, x, y, size, path, seconds]) => {
      const outer = size / 2 + 96;
      return `<i class="drift-${path}" style="--c:${color};--a:${85 * intensity}%;--p1:${(((size / 2 - 48) / outer) * 100).toFixed(1)}%;--p2:${((size / 2 / outer) * 100).toFixed(1)}%;--p3:${(((size / 2 + 48) / outer) * 100).toFixed(1)}%;width:${outer * 2}px;height:${outer * 2}px;left:calc(${x}% - 96px);top:calc(${y}% - 96px);animation-duration:${seconds}s"></i>`;
    });
    return `<div class="mesh" style="${style}">${layers}</div>`;
  }

  // ---------- Overlays ----------

  // items: [{ label, detail, icon: { ios, android }, act, danger, checked, disabled, divider }]
  const menu = (app, list) =>
    `<div class="menu" role="menu">${each(list, (item) =>
      item.divider
        ? "<hr>"
        : `<button role="menuitem"${act(item.act ?? "none")}${item.disabled ? " disabled" : ""} class="${item.danger ? "danger" : ""}">${app.ios ? `<i class="check">${item.checked ? sf("checkmark", 13, { weight: "semibold" }) : ""}</i>` : ""}${app.android && item.icon ? icon(app, item.icon, 24) : ""}<span>${esc(item.label)}${item.detail ? `<small>${esc(item.detail)}</small>` : ""}</span>${app.ios && item.icon ? icon(app, item.icon, 17) : ""}${app.android && item.checked ? md("Filled.Check", 20) : ""}</button>`,
    )}</div>`;

  // { title, message, icon, html, style: "alert" | "sheet",
  //   buttons: [{ label, act, role: "cancel" | "destructive" | "primary" }] }
  function dialog(
    app,
    {
      title,
      message,
      html,
      icon: glyph,
      style = "alert",
      buttons = [{ label: "OK", role: "cancel" }],
      className = "",
    },
  ) {
    const kind = app.ios ? style : "alert";
    const list = each(
      buttons,
      ({ label, act: action, role = "", disabled }) =>
        `<button class="${role}"${act(action ?? "none")}${disabled ? " disabled" : ""}>${esc(label)}</button>`,
    );
    return `<div class="dialog-scrim" data-act="dismiss"></div><div class="dialog ${kind} ${className}" role="alertdialog">${glyph ? `<div class="dialog-icon">${icon(app, glyph, 24)}</div>` : ""}${title ? `<strong>${esc(title)}</strong>` : ""}${message ? `<p>${esc(message)}</p>` : ""}${html ?? ""}<footer class="${buttons.length > 2 || kind === "sheet" ? "stacked" : ""}">${list}</footer></div>`;
  }

  // options: { icon: { ios, android }, action, actionLabel, className, html }
  const toast = (app, { text, key, icon: glyph, action, actionLabel, className = "", html }) =>
    `<div class="toast ${className}" data-key="${key}" role="status">${glyph ? icon(app, glyph, app.ios ? 15 : 20) : ""}<span>${html ?? esc(text)}</span>${actionLabel ? `<button${act(action ?? "none")}>${esc(actionLabel)}</button>` : ""}</div>`;

  // ---------- System chrome ----------

  function systemBar(app) {
    const time =
      `${app.now.getHours()}`.padStart(app.android ? 2 : 1, "0") +
      `:${`${app.now.getMinutes()}`.padStart(2, "0")}`;
    if (app.android)
      return `<time>${time}</time><span class="punch"></span><span class="signals">${app.offline ? "" : md("Filled.Wifi", 16) + md("Filled.SignalCellular4Bar", 15)}${md("Filled.BatteryFull", 16)}</span>`;
    const bars = `<svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5.500" width="3" height="6.500" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" width="3" height="12" rx="1"/></svg>`;
    const battery = `<svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.800" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="18" height="9" rx="2.400" fill="currentColor"/><path d="M25 4.500v4c.8-.3 1.400-1.100 1.400-2s-.6-1.700-1.400-2" fill="currentColor" opacity=".5"/></svg>`;
    const network = app.offline
      ? sf("airplane", 14, { weight: "regular" })
      : `${bars}${sf("wifi", 14, { weight: "semibold" })}`;
    // A screen may put a Live Activity in the Dynamic Island: { html, expanded }.
    const { island } = window.UNES.registry.screens[app.current?.name] ?? {};
    const live = island?.(app, app.current.arg);
    return `<time>${time}</time><span class="island${live ? " live" : ""}${live?.expanded ? " expanded" : ""}">${live?.html ?? ""}</span><span class="signals">${network}${battery}</span>`;
  }

  const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

  function keyboard(app, kind) {
    if (kind === "number" || kind === "decimal") {
      const keys = [
        "1",
        "2",
        "3",
        "4",
        "5",
        "6",
        "7",
        "8",
        "9",
        kind === "decimal" ? "," : "",
        "0",
        "⌫",
      ];
      return `<div class="keyboard pad">${each(keys, (key) => `<b class="${key ? "" : "blank"}">${key}</b>`)}</div>`;
    }
    const row = (letters) => each([...letters], (key) => `<b>${key}</b>`);
    return `<div class="keyboard"><div>${row(ROWS[0])}</div><div class="inset">${row(ROWS[1])}</div><div><b class="wide">⇧</b>${row(ROWS[2])}<b class="wide">⌫</b></div><div><b class="wide">123</b>${kind === "email" ? "<b>@</b>" : ""}<b class="space">${app.ios ? "espaço" : "Português"}</b><b class="wide return">${app.ios ? "retorno" : "↵"}</b></div></div>`;
  }

  // ---------- Outside the app ----------

  // The phone's lock screen. `html` stacks above the bottom edge (notifications, Live Activities);
  // `widgets` sits under the clock (iOS accessory widgets). Tapping the wallpaper does nothing.
  const lockScreen = (app, { html = "", widgets = "", wallpaper = "cool" } = {}) => {
    const time =
      `${app.now.getHours()}`.padStart(2, "0") + `:${`${app.now.getMinutes()}`.padStart(2, "0")}`;
    const date = app.now.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    return `<div class="os lock">${mesh(wallpaper)}<div class="os-date">${date}</div><div class="os-clock">${time}</div><div class="os-widgets">${widgets}</div><div class="os-stack">${html}</div></div>`;
  };

  // A grid of placeholder apps around `html`, for home screen widgets.
  const homeScreen = (app, { html = "", wallpaper = "rose", icons: count = 8 } = {}) =>
    `<div class="os home">${mesh(wallpaper)}<div class="os-body">${html}</div><div class="os-icons">${each(Array.from({ length: count }), () => "<i></i>")}</div><div class="os-dock">${each(Array.from({ length: 4 }), () => "<i></i>")}</div></div>`;

  // One system notification: { title, text, time, action }.
  const notification = (app, { title, text, time = "agora", action, html = "" }) =>
    `<button class="os-note"${act(action)}><img src="assets/icon-aurora.png" alt=""><span><header><strong>${esc(title)}</strong><time>${esc(time)}</time></header><p>${esc(text)}</p>${html}</span></button>`;

  // ---------- Formatting (pt-BR) ----------

  const format = {
    // 7.5 → "7,5"
    decimal: (value, digits = 1) =>
      value == null
        ? "—"
        : value.toLocaleString("pt-BR", {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
          }),
    // Grades are truncated to one decimal, never rounded up: 6.95 → "6,9"
    grade: (value) => (value == null ? "—" : format.decimal(Math.floor(value * 10 + 1e-9) / 10)),
    // "2026-10-26" or a Date → Date at local midnight
    date: (value) =>
      value instanceof Date ? value : new Date(value.length === 10 ? `${value}T00:00` : value),
    // short: "26 out" · long: "26 de outubro" · weekday: "segunda-feira"
    day(value, style = "short") {
      const date = format.date(value);
      if (style === "short")
        return `${date.getDate()} ${date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}`;
      if (style === "weekday") return date.toLocaleDateString("pt-BR", { weekday: "long" });
      return date.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
    },
    // minutes since midnight → "10:20"
    time: (minutes) =>
      `${`${Math.floor(minutes / 60)}`.padStart(2, "0")}:${`${minutes % 60}`.padStart(2, "0")}`,
    // whole calendar days from `now` to `value`
    daysUntil(value, now) {
      const midnight = new Date(now);
      midnight.setHours(0, 0, 0, 0);
      return Math.round((format.date(value).setHours(0, 0, 0, 0) - midnight) / 86_400_000);
    },
    initials: (name) => {
      const words = name.split(" ").filter((word) => word.length > 2);
      return `${words[0]?.[0] ?? ""}${words.length > 1 ? words.at(-1)[0] : ""}`.toUpperCase();
    },
  };

  // Android's ColorFor.discipline(code): a stable hash into the ten palette slots.
  function androidDiscipline(code) {
    let hash = 5381;
    for (const char of code) hash = ((((hash << 5) + hash) | 0) + char.charCodeAt(0)) | 0;
    return [
      "coral",
      "amber",
      "magenta",
      "teal",
      "plum",
      "rose",
      "sky",
      "emerald",
      "indigo",
      "mustard",
    ][Math.abs(hash) % 10];
  }

  // A discipline's tint on the current platform, for a sample discipline ({ code, color }).
  const disciplineColor = (app, { code, color }) =>
    app.ios ? `var(--dr${color % 5})` : `var(--p-${androidDiscipline(code)})`;

  window.UNES.ui = {
    esc,
    when,
    each,
    attr,
    act,
    alpha,
    sf,
    md,
    icon,
    page,
    navItem,
    sheetBar,
    tabBar,
    button,
    spinner,
    activity,
    toggle,
    segmented,
    searchField,
    banner,
    eyebrow,
    liveDot,
    skeleton,
    placeholder,
    ring,
    polyline,
    mesh,
    lockScreen,
    homeScreen,
    notification,
    menu,
    dialog,
    toast,
    systemBar,
    keyboard,
    format,
    androidDiscipline,
    disciplineColor,
  };
})();
