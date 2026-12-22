// The simulator: a registry the feature files fill in, and one App per phone that navigates,
// renders HTML strings into pages, and turns taps into actions. See README.md for the API.
(() => {
  const registry = {
    data: {},
    screens: {},
    sheets: {},
    menus: {},
    dialogs: {},
    actions: {},
    catalog: [],
    states: new Map(),
    outcomes: [],
  };

  const GROUPS = ["Entry", "Tabs", "Study", "Campus", "Account", "Beyond the app"];
  const TABS = ["home", "schedule", "disciplines", "messages", "me"];
  const PUSH = { duration: 350, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

  function feature(name, definition) {
    for (const kind of ["screens", "sheets", "menus", "dialogs"])
      Object.assign(registry[kind], definition[kind]);
    if (definition.data) registry.data[name] = definition.data;
    registry.actions[name] = { ...registry.actions[name], ...definition.actions };
    registry.outcomes.push(...(definition.outcomes ?? []));
    for (const entry of definition.catalog ?? []) {
      registry.catalog.push(entry);
      for (const state of entry.states)
        if (state.id) registry.states.set(state.id, { ...state, entry });
    }
  }

  // ---------- DOM patching ----------
  // Re-rendering patches the live page, so scroll positions, focus and CSS transitions survive.
  // Attributes starting with "data-rt-" belong to the runtime and are left alone.

  const template = document.createElement("template");

  function sameNode(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
    if (a.nodeType !== Node.ELEMENT_NODE) return true;
    if (a.dataset?.key !== b.dataset?.key) return false;
    return a.classList[0] === b.classList[0];
  }

  function patchAttributes(from, to) {
    for (const { name } of Array.from(from.attributes))
      if (!name.startsWith("data-rt-") && !to.hasAttribute(name)) from.removeAttribute(name);
    for (const { name, value } of to.attributes)
      if (from.getAttribute(name) !== value) from.setAttribute(name, value);
    if (from.nodeName === "INPUT") {
      if (from.type === "checkbox" || from.type === "radio")
        from.checked = to.hasAttribute("checked");
      else if (from.value !== (to.getAttribute("value") ?? ""))
        from.value = to.getAttribute("value") ?? "";
    }
  }

  function patchChildren(from, to) {
    let current = from.firstChild;
    for (const next of Array.from(to.childNodes)) {
      let match = current;
      while (match && !sameNode(match, next)) match = match.nextSibling;
      if (!match) {
        from.insertBefore(next, current);
        continue;
      }
      while (current !== match) {
        const stale = current;
        current = current.nextSibling;
        stale.remove();
      }
      current = match.nextSibling;
      patchNode(match, next);
    }
    while (current) {
      const stale = current;
      current = current.nextSibling;
      stale.remove();
    }
  }

  function patchNode(from, to) {
    if (from.nodeType !== Node.ELEMENT_NODE) {
      if (from.data !== to.data) from.data = to.data;
      return;
    }
    if (from.isEqualNode(to) && from.nodeName !== "INPUT" && !from.querySelector("input, textarea"))
      return;
    patchAttributes(from, to);
    if (from.nodeName === "TEXTAREA") {
      if (from.value !== to.textContent) from.value = to.textContent;
      return;
    }
    patchChildren(from, to);
  }

  function patch(element, html) {
    template.innerHTML = html;
    patchChildren(element, template.content);
  }

  // ---------- App ----------

  let devices = 0;

  class App {
    constructor(mount, platform, { frozen = false, onChange } = {}) {
      this.platform = platform;
      this.ios = platform === "ios";
      this.android = !this.ios;
      this.frozen = frozen;
      this.uid = `u${++devices}`;
      this.onChange = onChange ?? (() => {});
      this.systemTheme = "light";
      this.network = { offline: false, outcome: "" };
      this.timers = new Set();
      this.el = document.createElement("div");
      this.el.className = `device ${platform}${frozen ? " frozen" : ""}`;
      this.el.innerHTML = `
        <div class="display">
          <div class="viewport">
            <div class="pages"></div>
            <div class="tabs-slot"></div>
            <div class="sheets"></div>
            <div class="overlay"></div>
            <div class="toast-slot"></div>
          </div>
          <div class="keyboard-slot"></div>
          <div class="system-bar"></div>
          <div class="home-bar"></div>
        </div>`;
      mount.append(this.el);
      this.$ = (selector) => this.el.querySelector(selector);
      this.pagesEl = this.$(".pages");
      this.sheetsEl = this.$(".sheets");
      this.overlayEl = this.$(".overlay");
      this.toastEl = this.$(".toast-slot");
      this.el.addEventListener(
        "scroll",
        ({ target }) => {
          if (target.classList?.contains("scroll")) this.trackScroll(target);
        },
        true,
      );
      this.reset();
      if (!frozen) this.listen();
    }

    // Everything a fresh install with the sample account starts from.
    reset() {
      for (const timer of this.timers) clearTimeout(timer);
      this.timers.clear();
      this.pagesEl.replaceChildren();
      this.sheetsEl.replaceChildren();
      this.overlayEl.replaceChildren();
      this.toastEl.replaceChildren();
      this.pages = new Map();
      this.sample = window.UNES.createSample();
      this.now = new Date(this.sample.now);
      this.theme = "system";
      this.flags = { ...window.UNES.flags };
      this.keyboard = null;
      this.sheetStack = [];
      this.menuState = null;
      this.dialogState = null;
      this.toastState = null;
      this.unavailable = null;
      this.device = "phone";
      this.refreshing = false;
      this.mode = "tabs";
      this.activeTab = "home";
      this.keys = 0;
      this.stacks = Object.fromEntries(TABS.map((tab) => [tab, [this.route(tab)]]));
      this.stacks.root = [];
      this.data = {};
      for (const [name, create] of Object.entries(registry.data)) this.data[name] = create(this);
    }

    get offline() {
      return this.network.offline;
    }

    get outcome() {
      return this.network.outcome;
    }

    get dark() {
      return (this.theme === "system" ? this.systemTheme : this.theme) === "dark";
    }

    // ---------- Named states ----------

    // Opens a catalogued state from a clean sample account.
    launch(id) {
      const state = registry.states.get(id);
      if (!state) return;
      this.launching = true;
      this.reset();
      this.stateId = id;
      if (state.only && state.only !== this.platform) this.unavailable = state;
      else {
        this.device = state.device ?? "phone";
        state.run(this);
      }
      this.render();
      this.launching = false;
    }

    // ---------- Navigation ----------

    route(name, arg) {
      return { name, arg, key: `${name}#${++this.keys}` };
    }

    get stack() {
      return this.mode === "root" ? this.stacks.root : this.stacks[this.activeTab];
    }

    get current() {
      return this.stack.at(-1);
    }

    push(name, arg) {
      this.stack.push(this.route(name, arg));
      this.transition = "push";
      return this;
    }

    pop() {
      if (this.stack.length < 2) return this;
      this.stack.pop();
      this.transition = "pop";
      return this;
    }

    popToRoot() {
      if (this.stack.length > 1) {
        this.stack.splice(1);
        this.transition = "pop";
      }
      return this;
    }

    // Pops until `name` is on top; does nothing when it is not on the stack.
    popTo(name) {
      const index = this.stack.findLastIndex((route) => route.name === name);
      if (index >= 0 && index < this.stack.length - 1) {
        this.stack.splice(index + 1);
        this.transition = "pop";
      }
      return this;
    }

    replace(name, arg) {
      this.stack.splice(-1, 1, this.route(name, arg));
      this.transition = "push";
      return this;
    }

    // Brings a tab forward. With `path`, its stack becomes the root plus those pushes:
    // app.tab("me", ["library", ["library.work", "w1"]]).
    tab(id, path) {
      if (this.mode === "root") this.transition = "fade";
      this.mode = "tabs";
      if (id === this.activeTab && !path && this.stack.length > 1) this.popToRoot();
      this.activeTab = id;
      if (path)
        this.stacks[id] = [
          this.stacks[id][0],
          ...path.map((step) => (Array.isArray(step) ? this.route(...step) : this.route(step))),
        ];
      return this;
    }

    // Shows a screen outside the tabs (onboarding, sync, farewell), starting a new stack.
    root(name, arg) {
      this.closeSheets();
      this.mode = "root";
      this.stacks.root = [this.route(name, arg)];
      this.transition = "fade";
      return this;
    }

    // ---------- Overlays ----------

    sheet(name, arg) {
      this.sheetStack.push({ name, arg, key: `${name}#${++this.keys}` });
      return this;
    }

    closeSheet() {
      const sheet = this.sheetStack.pop();
      if (sheet) registry.sheets[sheet.name]?.onClose?.(this, sheet.arg);
      return this;
    }

    closeSheets() {
      while (this.sheetStack.length) this.closeSheet();
      return this;
    }

    dialog(name, arg) {
      this.dialogState = { name, arg };
      return this;
    }

    closeDialog() {
      this.dialogState = null;
      return this;
    }

    // Opens a menu anchored to `anchor`, an element or a selector on the current page.
    menu(name, arg, anchor) {
      this.menuState = { name, arg, anchor };
      return this;
    }

    toast(text, options = {}) {
      this.toastState = { text, key: ++this.keys, ...options };
      const { key } = this.toastState;
      if (!options.sticky)
        this.after(options.ms ?? 2600, () => {
          if (this.toastState?.key === key) this.toastState = null;
        });
      return this;
    }

    closeToast() {
      this.toastState = null;
      return this;
    }

    // kind: "text" | "email" | "number" | "decimal", or null to hide it.
    showKeyboard(kind = "text") {
      this.keyboard = kind;
      return this;
    }

    // ---------- Time ----------

    // Runs `fn` later and re-renders. Cancelled by the next launch; never fires in frozen phones.
    after(ms, fn) {
      if (this.frozen) return undefined;
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        fn();
        this.render();
      }, ms);
      this.timers.add(timer);
      return timer;
    }

    // Pull to refresh: the spinner shows for a moment, then `apply` brings in what changed.
    refresh(apply) {
      if (this.refreshing) return this;
      this.refreshing = true;
      this.after(1200, () => {
        this.refreshing = false;
        apply?.();
      });
      return this;
    }

    cancel(timer) {
      clearTimeout(timer);
      this.timers.delete(timer);
    }

    setNow(iso) {
      this.now = new Date(iso);
      return this;
    }

    // ---------- Actions ----------

    // "go:messages.detail:m1", "back", "messages.open:m1"… The argument is everything after the
    // action name's colon.
    run(action, event = {}) {
      if (!action || action === "none") {
        this.render();
        return;
      }
      const [name, ...rest] = action.split(":");
      const arg = rest.length ? rest.join(":") : undefined;
      const builtin = this.builtins(name, arg, event);
      if (!builtin) {
        const dot = name.indexOf(".");
        const handler = registry.actions[name.slice(0, dot)]?.[name.slice(dot + 1)];
        if (handler) handler(this, arg, event);
        else console.warn(`Unknown action "${action}"`);
      }
      this.render();
    }

    builtins(name, arg, event) {
      const colon = arg?.indexOf(":") ?? -1;
      const target = colon < 0 ? arg : arg.slice(0, colon);
      const detail = colon < 0 ? undefined : arg.slice(colon + 1);
      switch (name) {
        case "go":
          return this.push(target, detail);
        case "replace":
          return this.replace(target, detail);
        case "back":
          return this.pop();
        case "tab":
          return this.tab(target);
        case "root":
          return this.root(target, detail);
        case "sheet":
          return this.sheet(target, detail);
        case "close":
          return this.closeSheet();
        case "dialog":
          return this.dialog(target, detail);
        case "dismiss":
          return this.closeDialog();
        case "menu":
          return this.menu(target, detail, event.el);
        case "toast":
          return this.toast(arg);
        case "refresh":
          return this.refresh();
        case "state":
          this.launch(arg);
          return this;
        default:
          return undefined;
      }
    }

    // The hardware-style back: overlays first, then the page, then the sheet stack.
    systemBack() {
      if (this.menuState) this.menuState = null;
      else if (this.dialogState) this.closeDialog();
      else if (this.sheetStack.length) this.closeSheet();
      else this.pop();
      this.render();
    }

    listen() {
      const actionOf = (event, attribute) => {
        const el = event.target.closest(`[data-${attribute}]`);
        return el && this.el.contains(el) && !el.disabled ? el : null;
      };
      this.el.addEventListener("click", (event) => {
        // A drag, a hold or a swipe is not a tap.
        if (this.gestured) return;
        if (event.target.closest("a[href]")) event.preventDefault();
        if (this.menuState && !event.target.closest(".menu")) {
          this.menuState = null;
          this.render();
          return;
        }
        const el = actionOf(event, "act");
        if (!el) return;
        const inMenu = el.closest(".menu");
        const inDialog = el.closest(".dialog");
        if (inMenu) this.menuState = null;
        if (inDialog && !el.hasAttribute("data-stay")) this.closeDialog();
        this.run(el.dataset.act, { el });
      });
      this.el.addEventListener("input", (event) => {
        const el = event.target;
        const value = el.type === "checkbox" ? el.checked : el.value;
        if (el.dataset.bind) {
          const path = el.dataset.bind.split(".");
          const last = path.pop();
          const target = path.reduce((node, key) => node[key], this.data);
          target[last] = value;
        }
        if (el.dataset.input) this.run(el.dataset.input, { el, value });
        else if (el.dataset.bind) this.render();
      });
      this.el.addEventListener("keydown", (event) => {
        const el = event.target;
        if (event.key === "Enter" && el.dataset.submit) {
          event.preventDefault();
          el.blur();
          this.run(el.dataset.submit, { el, value: el.value });
        }
        if ((event.key === "Enter" || event.key === " ") && el.getAttribute("role") === "button") {
          event.preventDefault();
          el.click();
        }
      });
      this.el.addEventListener("focusin", ({ target }) => {
        if (!target.matches("input:not([type=checkbox]):not([type=range]), textarea")) return;
        this.showKeyboard(target.dataset.keyboard ?? "text");
        this.renderKeyboard();
        target.scrollIntoView({ block: "nearest" });
      });
      this.el.addEventListener("focusout", () => {
        setTimeout(() => {
          if (
            this.el.contains(document.activeElement) &&
            document.activeElement.matches("input, textarea")
          )
            return;
          this.keyboard = null;
          this.renderKeyboard();
        });
      });
      this.el.addEventListener("pointerdown", (event) => {
        this.gestured = false;
        const gestures = [
          this.holdGesture(actionOf(event, "hold")),
          this.scrubGesture(actionOf(event, "scrub"), event),
          this.swipeGesture(actionOf(event, "swipe")),
          this.sheetGesture(event.target.closest(".grabber")),
          this.scrollGesture(event),
        ].filter(Boolean);
        if (!gestures.length) return;
        const track = (phase) => (next) => {
          const drag = {
            event: next,
            dx: (next.clientX - event.clientX) / this.scale,
            dy: (next.clientY - event.clientY) / this.scale,
          };
          for (const gesture of gestures) gesture[phase]?.(drag);
          if (phase === "end") {
            removeEventListener("pointermove", move);
            removeEventListener("pointerup", end);
            removeEventListener("pointercancel", end);
          }
        };
        const move = track("move");
        const end = track("end");
        addEventListener("pointermove", move);
        addEventListener("pointerup", end);
        addEventListener("pointercancel", end);
      });
    }

    // ---------- Gestures: each returns what to do as the pointer moves and lets go ----------

    holdGesture(el) {
      if (!el) return null;
      const timer = setTimeout(() => {
        this.gestured = true;
        this.run(el.dataset.hold, { el });
      }, 450);
      return {
        move: ({ dx, dy }) => Math.hypot(dx, dy) > 8 && clearTimeout(timer),
        end: () => clearTimeout(timer),
      };
    }

    scrubGesture(el, start) {
      if (!el) return null;
      const send = (event, phase) => {
        const box = el.getBoundingClientRect();
        const clamp = (value) => Math.min(1, Math.max(0, value));
        this.run(el.dataset.scrub, {
          el,
          phase,
          x: clamp((event.clientX - box.left) / box.width),
          y: clamp((event.clientY - box.top) / box.height),
        });
      };
      send(start, "start");
      return {
        move: ({ event }) => send(event, "move"),
        end: ({ event }) => send(event, "end"),
      };
    }

    swipeGesture(el) {
      if (!el) return null;
      return {
        end: ({ dx, dy }) => {
          if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
          this.gestured = true;
          this.run(el.dataset.swipe, { el, dir: dx < 0 ? "left" : "right" });
        },
      };
    }

    // Dragging a sheet down by its grabber closes it, unless it is locked.
    sheetGesture(grabber) {
      if (!grabber || this.option("sheets", this.sheetStack.at(-1), "locked")) return null;
      const panel = grabber.closest(".sheet-panel");
      return {
        move: ({ dy }) => {
          panel.style.translate = `0 ${Math.max(0, dy)}px`;
        },
        end: ({ dy }) => {
          if (dy > 90) this.run("close");
          else panel.style.translate = "";
        },
      };
    }

    // A mouse drag scrolls like a finger, and pulling a page down from its top refreshes it.
    // Touch screens already scroll by themselves.
    scrollGesture(start) {
      const { target } = start;
      if (start.pointerType !== "mouse" || start.button !== 0) return null;
      if (target.closest("input, textarea, select, .grabber, [data-scrub]")) return null;
      const vertical = target.closest(".scroll");
      const horizontal = this.horizontalScroller(target);
      const from = { top: vertical?.scrollTop ?? 0, left: horizontal?.scrollLeft ?? 0 };
      const page = !this.refreshing && from.top <= 0 && target.closest(".scroll[data-refresh]");
      let axis = null;
      return {
        move: ({ dx, dy }) => {
          if (!axis && Math.hypot(dx, dy) > 6) {
            axis = horizontal && Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            this.gestured = true;
            if (axis === "x") horizontal.style.scrollSnapType = "none";
          }
          if (axis === "x") horizontal.scrollLeft = from.left - dx;
          if (axis === "y" && vertical) vertical.scrollTop = from.top - dy;
          if (axis === "y" && page) page.style.translate = `0 ${Math.max(0, dy) * 0.45}px`;
        },
        end: ({ dy }) => {
          if (axis === "x") horizontal.style.scrollSnapType = "";
          if (!page) return;
          page.style.translate = "";
          if (axis === "y" && dy > 90) this.run(page.dataset.refresh);
        },
      };
    }

    horizontalScroller(target) {
      for (let el = target; el && el !== this.el; el = el.parentElement)
        if (
          el.scrollWidth > el.clientWidth + 1 &&
          /auto|scroll/.test(getComputedStyle(el).overflowX)
        )
          return el;
      return null;
    }

    // ---------- Rendering ----------

    get scale() {
      return this.el.getBoundingClientRect().width / this.el.offsetWidth || 1;
    }

    // Renders a registered piece for this platform, or says what is missing.
    draw(kind, name, arg) {
      const definition = registry[kind][name];
      if (!definition) return `<div class="missing">No ${kind.slice(0, -1)} “${name}”</div>`;
      const view = definition[this.platform];
      if (!view) return `<div class="missing">“${name}” has no ${this.platform} version</div>`;
      try {
        return view(this, arg);
      } catch (error) {
        console.error(`${kind}/${name} (${this.platform})`, error);
        return `<div class="missing error">${name}: ${error.message}</div>`;
      }
    }

    option(kind, item, key) {
      const value = registry[kind][item.name]?.[key];
      return typeof value === "function" ? value(this, item.arg) : value;
    }

    get animated() {
      return !this.launching && !this.frozen && !document.body.classList.contains("paused");
    }

    render() {
      this.el.dataset.theme = this.dark ? "dark" : "light";
      this.el.dataset.device = this.device;
      this.renderPages();
      this.renderTabs();
      this.renderSheets();
      this.renderOverlay();
      this.renderToast();
      this.renderKeyboard();
      this.renderSystem();
      this.onChange(this);
    }

    renderPages() {
      if (this.unavailable) {
        const platform = this.ios ? "iOS" : "Android";
        this.pagesEl.innerHTML = `<div class="unavailable"><strong>Not on ${platform}</strong><p>${
          this.unavailable.note ?? `“${this.unavailable.label}” only exists in the other app.`
        }</p></div>`;
        return;
      }
      const route = this.current;
      let page = this.pages.get(route.key);
      const fresh = !page;
      if (fresh) {
        page = document.createElement("section");
        page.className = "page";
        page.dataset.screen = route.name;
        this.pages.set(route.key, page);
        this.pagesEl.append(page);
      }
      const previous =
        this.shown && this.shown !== page && this.shown.isConnected ? this.shown : null;
      page.dataset.tabs = String(this.tabsVisible(route));
      patch(page, this.draw("screens", route.name, route.arg));
      if (fresh || previous)
        for (const el of page.querySelectorAll(".scroll")) this.trackScroll(el);
      page.hidden = false;
      page.inert = false;
      const settle = () => {
        const live = new Set(
          Object.values(this.stacks).flatMap((stack) => stack.map(({ key }) => key)),
        );
        for (const [key, el] of this.pages) {
          if (!live.has(key)) {
            el.remove();
            this.pages.delete(key);
          } else if (el !== this.shown) el.hidden = true;
        }
      };
      this.shown = page;
      const { transition } = this;
      this.transition = null;
      if (previous && transition && this.animated)
        this.animatePages(previous, page, transition, settle);
      else settle();
    }

    animatePages(previous, page, transition, settle) {
      // The page on its way out takes no more taps.
      previous.inert = true;
      const slide = (el, from, to) =>
        el.animate({ transform: [`translateX(${from}%)`, `translateX(${to}%)`] }, PUSH);
      let last;
      if (transition === "fade") {
        page.style.zIndex = 2;
        last = page.animate({ opacity: [0, 1] }, { duration: 400, easing: "ease-in-out" });
      } else if (transition === "push") {
        page.style.zIndex = 2;
        slide(previous, 0, -33);
        last = slide(page, 100, 0);
      } else {
        previous.style.zIndex = 2;
        slide(page, -33, 0);
        last = slide(previous, 0, 100);
      }
      last.finished
        .catch(() => {})
        .then(() => {
          page.style.zIndex = "";
          previous.style.zIndex = "";
          settle();
        });
    }

    trackScroll(el) {
      const host = el.closest(".pg, .sheet-panel");
      if (!host) return;
      host.toggleAttribute("data-rt-scrolled", el.scrollTop > 2);
      host.toggleAttribute("data-rt-titled", el.scrollTop > 38);
      const { atEnd } = el.dataset;
      if (atEnd && !this.frozen && el.scrollHeight - el.clientHeight - el.scrollTop < 300) {
        if (this.endFor !== el.scrollHeight) {
          this.endFor = el.scrollHeight;
          queueMicrotask(() => {
            // The page may have been left since.
            if (!el.closest(".page") || el.closest(".page") === this.shown) this.run(atEnd, { el });
          });
        }
      }
    }

    tabsVisible(route) {
      if (this.mode === "root" || this.unavailable) return false;
      return this.option("screens", route, "tabBar") !== false;
    }

    renderTabs() {
      const slot = this.$(".tabs-slot");
      const visible = this.tabsVisible(this.current);
      this.el.toggleAttribute("data-tabs", visible);
      patch(slot, visible ? window.UNES.ui.tabBar(this) : "");
    }

    renderSheets() {
      const live = new Map([...this.sheetsEl.children].map((el) => [el.dataset.rtKey, el]));
      for (const sheet of this.sheetStack) {
        const detent = this.option("sheets", sheet, "detent") ?? "fit";
        let layer = live.get(sheet.key);
        live.delete(sheet.key);
        const fresh = !layer;
        if (fresh) {
          layer = document.createElement("div");
          layer.className = "sheet-layer";
          layer.dataset.rtKey = sheet.key;
          layer.innerHTML = `<div class="sheet-scrim"></div><div class="sheet-panel" role="dialog"></div>`;
          this.sheetsEl.append(layer);
        }
        layer.firstElementChild.dataset.act = this.option("sheets", sheet, "locked")
          ? "none"
          : "close";
        layer.dataset.detent = detent;
        layer.dataset.sheet = sheet.name;
        const panel = layer.lastElementChild;
        const grabber = detent !== "full" && this.option("sheets", sheet, "grabber") !== false;
        patch(
          panel,
          `${grabber ? '<div class="grabber"><i></i></div>' : ""}${this.draw("sheets", sheet.name, sheet.arg)}`,
        );
        if (fresh && this.animated) {
          layer.firstElementChild.animate(
            { opacity: [0, 1] },
            { duration: 280, easing: "ease-out" },
          );
          panel.animate({ transform: ["translateY(105%)", "none"] }, { ...PUSH, duration: 420 });
        }
      }
      for (const layer of live.values()) {
        if (layer.hasAttribute("data-rt-leaving")) continue;
        if (!this.animated) {
          layer.remove();
          continue;
        }
        layer.setAttribute("data-rt-leaving", "");
        layer.inert = true;
        layer.firstElementChild.animate({ opacity: [1, 0] }, { duration: 260, fill: "forwards" });
        layer.lastElementChild
          .animate(
            { transform: ["none", "translateY(110%)"] },
            { duration: 280, easing: "ease-in", fill: "forwards" },
          )
          .finished.catch(() => {})
          .then(() => layer.remove());
      }
    }

    renderOverlay() {
      const { ui } = window.UNES;
      let html = "";
      if (this.menuState) {
        const { name, arg } = this.menuState;
        html = ui.menu(this, registry.menus[name]?.(this, arg) ?? []);
      } else if (this.dialogState) {
        const { name, arg } = this.dialogState;
        html = ui.dialog(
          this,
          registry.dialogs[name]?.(this, arg) ?? { title: `No dialog “${name}”` },
        );
      }
      patch(this.overlayEl, html);
      if (this.menuState) this.placeMenu();
    }

    placeMenu() {
      const menu = this.overlayEl.querySelector(".menu");
      const { anchor } = this.menuState;
      const el = typeof anchor === "string" ? this.shown.querySelector(anchor) : anchor;
      const frame = this.$(".viewport").getBoundingClientRect();
      const { scale } = this;
      const box = el?.isConnected
        ? el.getBoundingClientRect()
        : {
            left: frame.right,
            right: frame.right,
            top: frame.top,
            bottom: frame.top + 100 * scale,
          };
      const width = frame.width / scale;
      const height = frame.height / scale;
      const left = (box.left - frame.left) / scale;
      const right = (box.right - frame.left) / scale;
      const top = (box.top - frame.top) / scale;
      const bottom = (box.bottom - frame.top) / scale;
      const alignRight = left + right > width;
      const x = alignRight ? right - menu.offsetWidth : left;
      const below = bottom + 8 + menu.offsetHeight < height - 24;
      menu.style.left = `${Math.max(10, Math.min(x, width - menu.offsetWidth - 10))}px`;
      menu.style.top = `${below ? bottom + 8 : Math.max(60, top - menu.offsetHeight - 8)}px`;
      menu.style.transformOrigin = `${alignRight ? "right" : "left"} ${below ? "top" : "bottom"}`;
    }

    renderToast() {
      patch(this.toastEl, this.toastState ? window.UNES.ui.toast(this, this.toastState) : "");
    }

    renderKeyboard() {
      this.el.toggleAttribute("data-keyboard", Boolean(this.keyboard));
      patch(
        this.$(".keyboard-slot"),
        this.keyboard ? window.UNES.ui.keyboard(this, this.keyboard) : "",
      );
    }

    renderSystem() {
      const cover = this.sheetStack.findLast(
        (sheet) => this.option("sheets", sheet, "detent") === "full",
      );
      const tone = cover
        ? this.option("sheets", cover, "statusBar")
        : this.option("screens", this.current, "statusBar");
      // iOS dims behind a large sheet, so its status bar turns light.
      const large =
        this.ios &&
        !cover &&
        this.sheetStack.some((sheet) => this.option("sheets", sheet, "detent") === "large");
      this.el.dataset.bar = this.unavailable ? "auto" : large ? "sheet" : (tone ?? "auto");
      patch(this.$(".system-bar"), window.UNES.ui.systemBar(this));
    }
  }

  window.UNES = { ...window.UNES, feature, registry, App, GROUPS, TABS };
})();
