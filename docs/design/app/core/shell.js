// The page around the phones: the state navigator, the toolbar, the Map and the Simulate panel.
// The address keeps the view: "#both/messages.empty" plays a state, "#map/ios/messages" maps a
// screen or a whole group. Query flags: ?dark, ?paused and ?frame (phones only).
(() => {
  const { registry, App, GROUPS, ui } = window.UNES;
  const { esc, each, when } = ui;
  const PLATFORMS = ["ios", "android"];
  const NAMES = { ios: "iOS", android: "Android" };
  const query = new URLSearchParams(location.search);
  const slug = (text) => text.toLowerCase().replaceAll(/[^a-z]+/g, "-");

  // Navigator order: by group, then the order the feature files load in.
  const entries = GROUPS.flatMap((group) =>
    registry.catalog.filter((entry) => entry.group === group),
  );
  const states = entries.flatMap((entry) =>
    entry.states.filter(({ id }) => id).map((state) => ({ ...state, entry })),
  );
  const first = states.find(({ entry }) => entry.group === "Tabs") ?? states[0];

  const view = {
    map: false,
    platforms: "both",
    state: first?.id,
    scope: null,
    search: "",
    dark: query.has("dark"),
    paused: query.has("paused"),
    open: new Set(),
  };
  const network = { offline: false, outcome: "" };

  const shellIcon = (name, size = 16) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(window.UNES_ICONS.shell[name] ?? "").replace("~", "")}</svg>`;

  const root = document.querySelector("#app");
  root.innerHTML = `
    <aside class="navigator">
      <header>
        <img src="assets/icon-aurora.png" alt="" width="34" height="34">
        <div><strong>UNES</strong><small>App prototype</small></div>
      </header>
      <label class="nav-search">${shellIcon("search", 15)}<input type="search" placeholder="Find a state" aria-label="Find a state"><kbd>/</kbd></label>
      <nav aria-label="States"></nav>
    </aside>
    <main>
      <div class="toolbar"></div>
      <div class="stage"><div class="phones"></div></div>
      <footer class="stepper"></footer>
      <div class="map" hidden></div>
    </main>`;
  const $ = (selector) => root.querySelector(selector);
  const navigatorEl = $(".navigator nav");
  const toolbarEl = $(".toolbar");
  const stageEl = $(".stage");
  const mapEl = $(".map");
  const stepperEl = $(".stepper");
  document.body.classList.toggle("framed", query.has("frame"));

  // ---------- Phones ----------

  const phones = {};
  for (const platform of PLATFORMS) {
    const slot = document.createElement("figure");
    slot.className = "phone";
    slot.dataset.platform = platform;
    slot.innerHTML = `<div class="phone-fit"></div><figcaption></figcaption>`;
    $(".phones").append(slot);
    const app = new App(slot.firstElementChild, platform, { onChange: () => describe(platform) });
    app.network = network;
    phones[platform] = { app, slot };
  }

  const shown = () => (view.platforms === "both" ? PLATFORMS : [view.platforms]);

  // Says where each phone is now, so it is clear when you have wandered from the chosen state.
  function describe(platform) {
    const phone = phones[platform];
    if (!phone || view.map) return;
    const { app } = phone;
    const overlay = app.dialogState ?? app.menuState ?? app.sheetStack.at(-1);
    const place = app.unavailable
      ? "Not on this platform"
      : [app.current?.name, overlay?.name].filter(Boolean).join(" › ");
    phone.slot.lastElementChild.innerHTML = `<strong>${NAMES[platform]}</strong><span>${esc(place)}</span>${
      platform === "android"
        ? `<button data-do="system-back" title="System back">${shellIcon("undo-2", 14)}Back</button>`
        : ""
    }`;
  }

  function fit() {
    if (view.map) return;
    const count = shown().length;
    const bounds = stageEl.getBoundingClientRect();
    const scale = Math.min(
      1,
      (bounds.height - (query.has("frame") ? 24 : 62)) / 912,
      (bounds.width - 48 - (count - 1) * 56) / (432 * count),
    );
    stageEl.style.setProperty("--fit", Math.max(0.3, scale).toFixed(4));
  }

  // ---------- Navigator ----------

  const matches = (state, term) =>
    `${state.id} ${state.label} ${state.entry.title}`.toLowerCase().includes(term);

  // The states that match, each group still under its heading.
  function found(entry, term) {
    if (!term) return entry.states;
    let heading;
    return entry.states.flatMap((state) => {
      if (!state.id) heading = state;
      if (!state.id || !matches({ ...state, entry }, term)) return [];
      const lead = heading ? [heading] : [];
      heading = undefined;
      return [...lead, state];
    });
  }

  function renderNavigator() {
    const term = view.search.trim().toLowerCase();
    const current = registry.states.get(view.state);
    navigatorEl.innerHTML =
      each(GROUPS, (group) => {
        const rows = each(
          entries.filter((entry) => entry.group === group),
          (entry) => {
            const list = found(entry, term);
            if (term && !list.length) return "";
            const count = entry.states.filter(({ id }) => id).length;
            const open = Boolean(term) || view.open.has(entry.id);
            const active = view.map ? view.scope === entry.id : current?.entry === entry;
            return `<section data-open="${open}" data-active="${active}">
              <button class="entry" data-do="entry:${entry.id}" aria-expanded="${open}">${shellIcon(entry.icon ?? "circle")}<span>${esc(entry.title)}</span><small>${count}</small></button>
              ${when(
                open,
                `<div class="states">${each(list, (state) =>
                  state.id
                    ? `<button data-do="play:${state.id}" aria-current="${!view.map && state.id === view.state}">${esc(state.label)}${when(state.only, `<em>${NAMES[state.only]}</em>`)}</button>`
                    : `<h4>${esc(state.heading)}</h4>`,
                )}</div>`,
              )}
            </section>`;
          },
        );
        return when(
          rows,
          `<h3><button data-do="group:${slug(group)}" aria-current="${view.map && view.scope === slug(group)}" title="Map this group">${group}</button></h3>${rows}`,
        );
      }) || `<p class="none">No state matches “${esc(view.search)}”.</p>`;
  }

  // ---------- Toolbar ----------

  const choice = (action, options, value) =>
    `<div class="choice" role="group">${each(
      options,
      ([id, label, icon]) =>
        `<button data-do="${action}:${id}" aria-pressed="${id === value}">${icon ? shellIcon(icon, 15) : ""}${label}</button>`,
    )}</div>`;

  function renderToolbar() {
    const simulated = network.offline || network.outcome;
    toolbarEl.innerHTML = `
      ${choice(
        "view",
        [
          ["play", "Play", "smartphone"],
          ["map", "Map", "layout-grid"],
        ],
        view.map ? "map" : "play",
      )}
      ${choice(
        "on",
        [
          ["ios", "iOS"],
          ["both", "Both"],
          ["android", "Android"],
        ],
        view.platforms,
      )}
      <span class="gap"></span>
      <button class="tool" data-do="simulate" aria-pressed="${Boolean(simulated)}">${shellIcon("sliders-horizontal")}Simulate</button>
      <button class="tool icon-only" data-do="pause" aria-pressed="${view.paused}" title="${view.paused ? "Play motion" : "Pause motion"}">${shellIcon(view.paused ? "play" : "pause")}</button>
      <button class="tool icon-only" data-do="theme" title="Switch theme (D)">${shellIcon(view.dark ? "sun" : "moon")}</button>`;
  }

  function renderStepper() {
    const index = states.findIndex(({ id }) => id === view.state);
    const state = states[index];
    if (!state) return;
    const siblings = states.filter(({ entry }) => entry === state.entry);
    stepperEl.innerHTML = `
      <button class="tool icon-only" data-do="step:-1" title="Previous state (←)">${shellIcon("chevron-left")}</button>
      <div><small>${esc(state.entry.title)} · ${siblings.indexOf(state) + 1} of ${siblings.length}</small><strong>${esc(state.label)}</strong>${when(state.note, `<p>${esc(state.note)}</p>`)}</div>
      <button class="tool icon-only" data-do="restart" title="Start this state again (R)">${shellIcon("rotate-ccw")}</button>
      <button class="tool icon-only" data-do="step:1" title="Next state (→)">${shellIcon("chevron-right")}</button>`;
  }

  function renderSimulate() {
    root.querySelector(".simulate")?.remove();
    const panel = document.createElement("div");
    panel.className = "simulate";
    panel.innerHTML = `
      <label class="row"><span>Offline<small>Requests fail as if there were no network</small></span><input type="checkbox" data-set="offline"${network.offline ? " checked" : ""}></label>
      <label class="row stacked"><span>Next requests<small>What the server answers when you act</small></span>
        <select data-set="outcome"><option value="">Everything works</option>${each(
          registry.outcomes,
          ([id, label]) =>
            `<option value="${id}"${network.outcome === id ? " selected" : ""}>${esc(label)}</option>`,
        )}</select></label>
      <h4>Feature flags</h4>
      ${each(
        Object.entries(window.UNES.flags),
        ([key, on]) =>
          `<label class="row"><code>${key}</code><input type="checkbox" data-flag="${key}"${on ? " checked" : ""}></label>`,
      )}`;
    toolbarEl.append(panel);
  }

  // ---------- Map ----------

  const queue = [];
  let working = false;

  // Phones mount a few per frame as they come near the viewport, and unmount once far away.
  function work() {
    working = true;
    requestAnimationFrame(() => {
      const started = performance.now();
      while (queue.length && performance.now() - started < 12) {
        const slot = queue.shift();
        if (slot.isConnected && slot.dataset.near === "true" && !slot.firstElementChild)
          mountThumbnail(slot);
      }
      if (queue.length) work();
      else working = false;
    });
  }

  function mountThumbnail(slot) {
    const app = new App(slot, slot.dataset.platform, { frozen: true });
    app.systemTheme = view.dark ? "dark" : "light";
    app.launch(slot.dataset.state);
    slot.app = app;
  }

  const near = new IntersectionObserver(
    (changes) => {
      for (const { target, isIntersecting } of changes) {
        target.dataset.near = String(isIntersecting);
        if (isIntersecting) queue.push(target);
        else target.replaceChildren();
      }
      if (!working) work();
    },
    { root: mapEl, rootMargin: "900px 0px" },
  );

  function mapScope() {
    const group = GROUPS.find((name) => slug(name) === view.scope);
    if (group) return { title: group, entries: entries.filter((entry) => entry.group === group) };
    const entry = entries.find(({ id }) => id === view.scope);
    if (entry) return { title: entry.title, entries: [entry] };
    return { title: "Every state", entries };
  }

  function renderMap() {
    near.disconnect();
    queue.length = 0;
    const scope = mapScope();
    const total = scope.entries.reduce(
      (sum, { states: list }) => sum + list.filter(({ id }) => id).length,
      0,
    );
    mapEl.dataset.platforms = view.platforms;
    mapEl.innerHTML = `
      <header><h2>${esc(scope.title)}</h2><p>${total} states. Click one to play it.</p>${when(view.scope, `<button class="tool" data-do="map-all">Show every state</button>`)}</header>
      ${each(
        scope.entries,
        (entry) =>
          `<section>${when(scope.entries.length > 1, `<h3>${esc(entry.title)}</h3>`)}<div class="cards">${each(
            entry.states,
            (state) =>
              state.id
                ? `<button class="card" data-do="play:${state.id}"><span class="pair">${each(
                    shown().filter(
                      (platform) =>
                        !state.only || state.only === platform || view.platforms !== "both",
                    ),
                    (platform) =>
                      `<i class="thumb" data-platform="${platform}" data-state="${state.id}"></i>`,
                  )}</span><strong>${esc(state.label)}</strong><small>${state.id}</small></button>`
                : `<h4>${esc(state.heading)}</h4>`,
          )}</div></section>`,
      )}`;
    for (const slot of mapEl.querySelectorAll(".thumb")) near.observe(slot);
  }

  // ---------- Commands ----------

  function address() {
    return view.map
      ? `#map/${view.platforms}${view.scope ? `/${view.scope}` : ""}`
      : `#${view.platforms}/${view.state}`;
  }

  function apply({ relaunch = true } = {}) {
    if (location.hash !== address()) history.pushState(null, "", address());
    document.documentElement.dataset.theme = view.dark ? "dark" : "light";
    document.body.classList.toggle("paused", view.paused);
    stageEl.hidden = view.map;
    stepperEl.hidden = view.map;
    mapEl.hidden = !view.map;
    renderToolbar();
    renderNavigator();
    if (view.map) {
      renderMap();
      return;
    }
    near.disconnect();
    mapEl.replaceChildren();
    renderStepper();
    fit();
    for (const platform of PLATFORMS) {
      const { app, slot } = phones[platform];
      slot.hidden = !shown().includes(platform);
      app.systemTheme = view.dark ? "dark" : "light";
      if (slot.hidden) continue;
      if (relaunch || app.stateId !== view.state) app.launch(view.state);
      else app.render();
    }
  }

  function play(id) {
    view.map = false;
    view.state = id;
    const { entry } = registry.states.get(id);
    view.open.add(entry.id);
    apply();
    navigatorEl.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }

  function step(delta) {
    const index = states.findIndex(({ id }) => id === view.state);
    play(states[(index + delta + states.length) % states.length].id);
  }

  const commands = {
    play,
    step: (delta) => step(Number(delta)),
    restart: () => apply(),
    entry(id) {
      const entry = entries.find((item) => item.id === id);
      if (view.map) {
        view.scope = id;
        view.open.add(id);
        apply();
      } else if (view.open.has(id)) {
        view.open.delete(id);
        renderNavigator();
      } else play(entry.states.find((state) => state.id).id);
    },
    group(id) {
      view.map = true;
      view.scope = id;
      apply();
    },
    "map-all"() {
      view.scope = null;
      apply();
    },
    view(mode) {
      if (mode === "map" && !view.map)
        view.scope = registry.states.get(view.state)?.entry.id ?? null;
      view.map = mode === "map";
      apply({ relaunch: false });
    },
    on(platforms) {
      view.platforms = platforms;
      apply({ relaunch: false });
    },
    theme() {
      view.dark = !view.dark;
      apply({ relaunch: false });
    },
    pause() {
      view.paused = !view.paused;
      apply({ relaunch: false });
    },
    simulate() {
      if (root.querySelector(".simulate")) root.querySelector(".simulate").remove();
      else renderSimulate();
    },
    "system-back": () => phones.android.app.systemBack(),
  };

  root.addEventListener("click", (event) => {
    if (!event.target.closest(".simulate, [data-do=simulate]"))
      root.querySelector(".simulate")?.remove();
    const el = event.target.closest("[data-do]");
    if (!el) return;
    const [name, ...rest] = el.dataset.do.split(":");
    commands[name](rest.join(":"));
  });

  root.addEventListener("change", ({ target }) => {
    const { set, flag } = target.dataset;
    if (set === "offline") network.offline = target.checked;
    else if (set === "outcome") network.outcome = target.value;
    else if (flag) {
      window.UNES.flags[flag] = target.checked;
      for (const platform of PLATFORMS) phones[platform].app.flags[flag] = target.checked;
    } else return;
    for (const platform of PLATFORMS) phones[platform].app.render();
    toolbarEl.querySelector("[data-do=simulate]").ariaPressed = String(
      Boolean(network.offline || network.outcome),
    );
  });

  const searchEl = $(".nav-search input");
  searchEl.addEventListener("input", () => {
    view.search = searchEl.value;
    renderNavigator();
  });

  addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.matches("input, textarea, select")) {
      if (event.key === "Escape") event.target.blur();
      return;
    }
    const keys = {
      ArrowLeft: () => !view.map && step(-1),
      ArrowRight: () => !view.map && step(1),
      d: commands.theme,
      m: () => commands.view(view.map ? "play" : "map"),
      r: commands.restart,
      "/": () => searchEl.focus(),
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    keys[event.key]();
  });

  function readAddress() {
    const parts = decodeURIComponent(location.hash.slice(1)).split("/");
    view.map = parts[0] === "map";
    if (view.map) parts.shift();
    if (["ios", "both", "android"].includes(parts[0])) view.platforms = parts.shift();
    if (view.map) view.scope = parts[0] ?? null;
    else if (registry.states.has(parts[0])) [view.state] = parts;
    const entry = registry.states.get(view.state)?.entry;
    if (entry) view.open.add(entry.id);
  }

  addEventListener("popstate", () => {
    readAddress();
    apply();
  });
  new ResizeObserver(fit).observe(stageEl);
  readAddress();
  history.replaceState(null, "", address());
  apply();
  window.UNES.phones = phones;
})();
