// The Wear OS app: its screens, the hand-off to the phone, the three tiles, the complications on a
// watch face, and the ongoing class. Everything is computed from the sample week at `app.now`.
// Android: apps/android/wear (ui, tiles, complications, surfaces, ongoing, link, sync)
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, md, format, alpha, androidDiscipline } = ui;

  // ---------- Words, as WearFormat and strings.xml write them ----------

  const plural = (count, one, other) => `${count} ${count <= 1 ? one : other}`;
  const classCount = (count) => plural(count, "aula", "aulas");
  const inDays = (count) => `em ${plural(count, "dia", "dias")}`;
  const unreadLabel = (count) => (count ? plural(count, "não lida", "não lidas") : "Tudo lido");
  const joined = (...parts) => parts.filter(Boolean).join(" · ");
  const capitalized = (text) => text[0].toUpperCase() + text.slice(1);
  const oneLine = (text) => text.replaceAll(/\s+/g, " ").trim();

  const weekdayShort = (date) =>
    capitalized(date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""));
  const weekdayName = (date) => capitalized(format.day(date, "weekday").split("-")[0]);
  const weekdayAndDay = (date) => `${weekdayShort(date)} ${date.getDate()}`;
  const dateRange = (first, last) =>
    `${first.getMonth() === last.getMonth() ? first.getDate() : format.day(first)} – ${format.day(last)}`;

  // ---------- Dates ----------

  const DAY = 1440;
  const WEEK = 7 * DAY;
  const SUNDAY = 6;
  const minutesOf = (date) => date.getHours() * 60 + date.getMinutes();
  const mondayFirst = (date) => (date.getDay() + 6) % 7;
  const addDays = (date, days) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  const isoDay = (date) =>
    [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part) => `${part}`.padStart(2, "0"))
      .join("-");
  const dateInWeek = (app, day) => addDays(app.now, day - mondayFirst(app.now));

  // ---------- Schedule ----------

  // Until the first fetch lands, the watch has no classes and no messages of its own.
  const hasData = (app) => app.data.wear.phase === "ready";

  // The classes of a weekday, in the order they start.
  const classesOn = (app, day) =>
    hasData(app) ? app.sample.classesOn(day).sort((a, b) => a.start - b.start) : [];

  // Done, now and next, for today only.
  function timeline(app) {
    const minutes = minutesOf(app.now);
    const classes = classesOn(app, mondayFirst(app.now));
    const next = classes.find(({ start }) => start > minutes)?.start;
    const stateOf = ({ start, end = start }) => {
      if (start <= minutes && minutes < end) return "now";
      if (minutes >= end) return "done";
      return start === next ? "next" : "later";
    };
    return classes.map((item) => ({ ...item, state: stateOf(item) }));
  }

  // The class that is running, or the next one, even when it is days away.
  function nowClass(app) {
    const minutes = minutesOf(app.now);
    const today = mondayFirst(app.now);
    const week = app.sample.week.flatMap((_, day) => classesOn(app, day));
    const running = week.find(
      ({ day, start, end }) => day === today && start <= minutes && minutes < end,
    );
    const wait = ({ day, start }) => ((day - today) * DAY + start - minutes + WEEK) % WEEK;
    const chosen = running ?? week.sort((a, b) => wait(a) - wait(b))[0];
    if (!chosen) return null;
    const { info, start, end, room } = chosen;
    // Counts down to the start, then to the end. The bar fills over the two hours before a class,
    // then over the class itself.
    const left = running ? end - minutes : wait(chosen);
    const filled = running ? 1 - left / (end - start) : 1 - left / 120;
    return {
      id: info.id,
      title: info.name,
      start: format.time(start),
      end: end && format.time(end),
      room,
      running: Boolean(running),
      minutes: left,
      progress: Math.min(1, Math.max(0, filled)),
    };
  }

  // Minutes in their largest whole unit.
  function countdown(minutes) {
    if (minutes < 60) return { amount: minutes, unit: "min" };
    if (minutes < DAY) return { amount: Math.floor(minutes / 60), unit: "h" };
    return { amount: Math.floor(minutes / DAY), unit: "d" };
  }
  const startsIn = (minutes) => {
    const { amount, unit } = countdown(minutes);
    return unit === "d" ? inDays(amount) : `em ${amount} ${unit}`;
  };
  const remaining = (minutes) =>
    minutes < 60 ? `restam ${minutes} min` : `restam ${Math.floor(minutes / 60)} h`;
  // "10:20 · PP-201", or "até 12:00 · PP-201" while the class runs.
  const scheduleLine = ({ running, start, end, room }) =>
    joined(running ? `até ${end}` : start, room);

  // Days to the end of the semester, once 30 or fewer are left.
  function finalStretch(app) {
    const days = format.daysUntil(app.sample.semester.end, app.now);
    return hasData(app) && days >= 0 && days <= 30 ? days : null;
  }

  const accentOf = (info) => `var(--p-${androidDiscipline(info.code)})`;

  // ---------- Messages ----------

  const ORIGIN = {
    discipline: ["Disciplina", "var(--p-jade)", "Rounded.MenuBook"],
    secretariat: ["Secretaria", "var(--p-amber)", "Rounded.AccountBalance"],
    campus: ["Universidade", "var(--p-amber)", "Rounded.Campaign"],
    app: ["App", "var(--p-violet)", "Rounded.AutoAwesome"],
    direct: ["Pessoal", "var(--p-sky)", "Rounded.Person"],
  };
  const INBOX_LIMIT = 30;
  const inbox = (app) => (hasData(app) ? app.sample.messages : []);
  const unreadCount = (app) => inbox(app).filter(({ unread }) => unread).length;
  const findMessage = (app, id) => app.sample.messages.find((message) => message.id === id);
  const previewOf = ({ subject, body }) => oneLine(subject || body);

  function receivedAgo(app, { at }) {
    const minutes = Math.floor((app.now - new Date(at)) / 60_000);
    const days = -format.daysUntil(at.slice(0, 10), app.now);
    if (minutes < 1) return "agora";
    if (minutes < 60) return `${minutes} min`;
    if (days <= 0) return `${Math.floor(minutes / 60)} h`;
    return days === 1 ? "ontem" : `${days} d`;
  }
  function receivedOn(app, { at }) {
    const days = -format.daysUntil(at.slice(0, 10), app.now);
    return joined(
      days === 0 ? "Hoje" : days === 1 ? "Ontem" : format.day(new Date(at)),
      at.slice(11, 16),
    );
  }

  // ---------- Pieces every screen shares ----------

  // Text in a role of WearTypography, or of the system's own scale when the role starts with "sys".
  const text = (role, content, className = "") =>
    `<span class="wr-t ${role}${className && ` ${className}`}">${esc(content)}</span>`;
  const eyebrow = (content, color = "var(--wr-primary)") =>
    `<span class="wr-t label-s wr-eyebrow" style="color:${color}">${esc(content.toUpperCase())}</span>`;
  const disc = (icon, tint, background) =>
    `<i class="wr-disc" style="color:${tint};background:${background}">${md(icon, 16)}</i>`;
  const labels = (label, detail, className = "") =>
    `<div class="wr-labels ${className}">${text("label-m", label, "clamp-2")}${when(detail, text("body-s", detail, "clamp-1"))}</div>`;
  const chip = (content) => `<b class="wr-chip">${text("label-s", content)}</b>`;
  const progressBar = (value, color, track) =>
    `<div class="wr-progress" style="--value:${value};--ink:${color};--track:${track}"><i></i></div>`;

  // The launcher icon, or the white mark notifications carry.
  const MARK = `<circle cx="268.5" cy="797.5" r="61.4" fill="#e85d4e"/><circle cx="431.1" cy="797.5" r="61.4" fill="#f4a23c"/><circle cx="593.8" cy="797.5" r="61.4" fill="#b23a7a"/><circle cx="756.5" cy="797.5" r="61.4" fill="#7a6ce0"/><path fill="#fbf7f2" d="M317 174V431C317 482.7 337.500 532.300 374.100 568.900S460.300 626 512 626 613.300 605.500 649.900 568.900 707 482.700 707 431V174C707 169.600 703.400 166 699 166H597V431C597 453.500 588 475.200 572.100 491.100S534.500 516 512 516 467.800 507 451.900 491.100 427 453.500 427 431V166H325C320.600 166 317 169.600 317 174Z"/>`;
  const appIcon = (size) =>
    `<i class="wr-icon" style="--s:${size}px"><svg viewBox="170.700 170.700 682.600 682.600" aria-hidden="true"><g transform="translate(204.800 204.800) scale(.6)">${MARK}</g></svg></i>`;

  // The screen is a circle: angles run clockwise from 12 o'clock.
  const sizeOf = (app) => (app.data.wear.small ? 192 : 227);
  function arc(size, radius, from, to) {
    const point = (degrees) => {
      const angle = (degrees * Math.PI) / 180;
      return `${(size / 2 + radius * Math.sin(angle)).toFixed(2)} ${(size / 2 - radius * Math.cos(angle)).toFixed(2)}`;
    };
    return `M${point(from)}A${radius} ${radius} 0 0 ${to > from ? 1 : 0} ${point(to)}`;
  }
  function curvedText(app, content, name, className) {
    const size = sizeOf(app);
    const path =
      name === "top" ? arc(size, size / 2 - 17, -60, 60) : arc(size, size / 2 - 11, 255, 105);
    const id = `wr-${name}-${app.uid}`;
    return `<svg class="wr-curved ${className}" viewBox="0 0 ${size} ${size}"><path id="${id}" d="${path}" fill="none"/><text text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(content)}</textPath></text></svg>`;
  }
  const clockOf = (app) => format.time(minutesOf(app.now));
  const timeText = (app) => curvedText(app, clockOf(app), "top", "wr-time");

  // Three arcs that follow the scroll: the track above the thumb, the thumb, the track below it.
  function scrollIndicator(app, rows) {
    const size = sizeOf(app);
    const share = Math.min(0.75, Math.max(0.25, size / (90 + rows * 62)));
    const down = arc(size, size / 2 - 4.5, 74, 106);
    const up = arc(size, size / 2 - 4.5, 106, 74);
    return `<svg class="wr-indicator" viewBox="0 0 ${size} ${size}" style="--share:${share.toFixed(3)}" aria-hidden="true"><path class="above" pathLength="100" d="${down}"/><path class="below" pathLength="100" d="${up}"/><path class="thumb" pathLength="100" d="${down}"/></svg>`;
  }

  // One round screen. Swiping right leaves it, as on the watch.
  const screen = (app, html, { className = "", swipe = "wear.dismiss", attributes = "" } = {}) =>
    `<div class="pg bare wr ${className}${app.data.wear.small ? " small" : ""}" data-swipe="${swipe}" ${attributes}>${html}</div>`;

  // items: [key, html, "still"]; still ones don't shrink at the edges. edge: [label, action].
  // `data.startAt` names the item a state opens on.
  function listScreen(app, items, { edge, overlay = "", className } = {}) {
    const rows = items.filter(Boolean);
    const { startAt } = app.data.wear;
    const here = (key) => (startAt === key ? " here" : "");
    const list = each(
      rows,
      ([key, html, still = ""]) =>
        `<div class="wr-item ${still}${here(key)}" data-key="${key}">${html}</div>`,
    );
    const button = edge
      ? `<button class="wr-edge${here("edge")}" data-act="${edge[1]}">${text("label-m", edge[0])}</button>`
      : "";
    return screen(
      app,
      `<div class="scroll wr-scroll"><div class="wr-list${edge ? " with-edge" : ""}">${timeText(app)}${list}${button}</div></div>${scrollIndicator(app, rows.length)}${overlay}`,
      { className },
    );
  }

  const header = (title, kicker) => [
    "header",
    `<header class="wr-header">${when(kicker, eyebrow(kicker ?? ""))}${text("title-l", title)}</header>`,
  ];
  const section = (key, title) => [key, `<h4 class="wr-section">${text("title-s", title)}</h4>`];

  const loadingScreen = (app, overlay = "") =>
    screen(
      app,
      `${timeText(app)}<div class="wr-center">${ui.spinner(32, { color: "var(--wr-primary)", track: "var(--wr-container)", width: 4 })}</div>${overlay}`,
    );

  function notice(app, { icon, title, body, edge, overlay }) {
    const html = `<div class="wr-notice">${icon ? `<i>${md(icon, 26)}</i>` : ""}${when(title, text("label-l", title))}${text("body-s", body, "muted")}</div>`;
    return edge
      ? listScreen(app, [["notice", html]], { edge, overlay })
      : screen(app, `${timeText(app)}<div class="wr-center">${html}</div>`);
  }

  const CLASS_LOOK = { done: "outlined", now: "hot", next: "hot", later: "" };
  function classRow({ info, start, room, state = "later" }) {
    const time = format.time(start);
    const done = state === "done";
    const mark = {
      done: `<i class="wr-check">${md("Rounded.CheckCircle", 16)}</i>`,
      now: chip("Agora"),
      next: chip("Próxima"),
      later: "",
    }[state];
    return `<button class="wr-button ${CLASS_LOOK[state]}" data-act="wear.open:discipline:${info.id}"><i class="wr-stripe${done ? " done" : ""}" style="background:${accentOf(info)}"></i>${labels(info.name, done ? `${time} · concluída` : joined(time, room), done ? "quiet" : "")}${mark}</button>`;
  }
  const classRows = (items) => items.map((item) => [item.id, classRow(item)]);

  // ---------- Dialogs ----------

  const DIALOGS = {
    opened: { label: "Continue no celular", icon: md("Rounded.Smartphone", 52), ms: 3000 },
    failed: {
      label: "Celular fora de alcance",
      icon: `<svg width="52" height="52" viewBox="0 0 24 24" fill="currentColor"><rect x="10.500" y="4" width="3" height="10.500" rx="1.500"/><circle cx="12" cy="18.500" r="1.800"/></svg>`,
      ms: 4000,
    },
    read: { label: "Tudo lido", icon: md("Rounded.DoneAll", 36), ms: 4000 },
  };

  // Full-screen confirmations that leave by themselves. They belong to the screen that asked.
  function dialogOver(app) {
    const { dialog } = app.data.wear;
    if (!dialog || (dialog.route && dialog.route !== app.current.key)) return "";
    const { label, icon } = DIALOGS[dialog.kind];
    return `<button class="wr-dialog ${dialog.kind}" data-act="wear.closeDialog" aria-label="${label}"><span class="wr-burst">${when(dialog.kind === "opened", '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48.200"/><circle class="value" cx="50" cy="50" r="48.200" pathLength="100"/></svg>')}<i>${icon}</i></span>${curvedText(app, label, "bottom", "wr-message")}</button>`;
  }
  function showDialog(app, kind) {
    const dialog = { kind, route: app.current.key };
    app.data.wear.dialog = dialog;
    app.after(DIALOGS[kind].ms, () => {
      if (app.data.wear.dialog === dialog) app.data.wear.dialog = null;
    });
  }

  // Android asks once, right after the first sign-in.
  const permissionOver = (app) =>
    app.data.wear.notifications === "ask"
      ? `<div class="wr-system wr-permission"><i>${md("Filled.Notifications", 24)}</i><p>Permitir que o app <b>UNES</b> envie notificações para você?</p><button data-act="wear.permission:allowed">Permitir</button><button data-act="wear.permission:denied">Não permitir</button></div>`
      : "";

  // ---------- Hoje ----------

  function heroCard(hero) {
    const time = hero.end ? `${hero.start} – ${hero.end}` : hero.start;
    return `<button class="wr-card wr-hero" data-act="wear.open:discipline:${hero.id}"><header><i></i>${eyebrow(hero.running ? "Agora" : "Próxima", "var(--wr-on-hero-muted)")}<time>${text("title-s", hero.running ? remaining(hero.minutes) : startsIn(hero.minutes))}</time></header>${text("title-l", hero.title, "clamp-2")}${text("body-s", joined(time, hero.room), "clamp-1")}${progressBar(hero.progress, "var(--on-hero)", "var(--wr-hero-track)")}</button>`;
  }

  function messagesButton(app) {
    const unread = unreadCount(app);
    return `<button class="wr-button" data-act="wear.open:messages">${disc("Rounded.ChatBubble", "var(--wr-primary)", "var(--wr-primary-container)")}${labels("Mensagens", unreadLabel(unread))}${when(unread, `<b class="wr-count">${text("body-xs", unread)}</b>`)}</button>`;
  }

  const finalStretchCard = (app, days) =>
    `<div class="wr-card outlined wr-line">${disc("Rounded.Bolt", "var(--wr-primary)", "var(--wr-container-high)")}${labels(plural(days, "dia", "dias"), `Reta final ${app.sample.semester.code}`)}</div>`;

  function todayScreen(app) {
    const { phase } = app.data.wear;
    if (phase === "signedOut")
      return notice(app, {
        icon: "Rounded.Smartphone",
        title: "Entre pelo celular",
        body: "Abra o UNES no celular e entre na sua conta para ver suas aulas aqui.",
        edge: ["Abrir no celular", "wear.handoff"],
        overlay: dialogOver(app),
      });
    if (phase === "loading") return loadingScreen(app, permissionOver(app));
    if (phase === "empty")
      return notice(app, {
        icon: "Rounded.Smartphone",
        title: "Ainda sem dados",
        body: "Mantenha o celular por perto para o relógio buscar suas aulas.",
      });
    const hero = nowClass(app);
    const classes = timeline(app);
    const days = finalStretch(app);
    return listScreen(
      app,
      [
        header("Hoje", `${weekdayShort(app.now)}, ${format.day(app.now)}`),
        hero && ["hero", heroCard(hero)],
        section(
          "day",
          classes.length ? `Seu dia · ${classCount(classes.length)}` : "Sem aulas hoje",
        ),
        ...classRows(classes),
        ["messages", messagesButton(app)],
        days != null && ["final-stretch", finalStretchCard(app, days)],
      ],
      { edge: ["Semana", "wear.open:week"], overlay: permissionOver(app) },
    );
  }

  // ---------- Semana and Dia ----------

  function weekRow(app, day) {
    const classes = classesOn(app, day);
    const date = dateInWeek(app, day);
    const isToday = day === mondayFirst(app.now);
    const { length } = classes;
    const lastEnd = Math.max(...classes.map(({ start, end = start }) => end));
    const summary = length
      ? `${classCount(length)} · ${format.time(classes[0].start)}–${format.time(lastEnd)}`
      : "Sem aulas";
    const look = length ? (isToday ? "hot" : "") : "outlined disabled";
    const dots = each(classes, ({ info }) => `<i style="background:${accentOf(info)}"></i>`);
    return `<button class="wr-button wr-day ${look}" data-act="wear.open:day:${isoDay(date)}"${when(!length, " disabled")}><div><span>${text("label-l", weekdayAndDay(date))}${when(isToday, chip("Hoje"))}<em>${dots}</em></span>${text("body-s", summary, "clamp-1")}</div></button>`;
  }

  function weekScreen(app) {
    if (app.data.wear.reading) return listScreen(app, [header("Semana")]);
    // Monday to Saturday always show; Sunday only when something is scheduled on it.
    const days = [0, 1, 2, 3, 4, 5, ...(classesOn(app, SUNDAY).length ? [SUNDAY] : [])];
    const range = dateRange(dateInWeek(app, 0), dateInWeek(app, days.at(-1)));
    return listScreen(app, [
      header("Semana", range),
      ...days.map((day) => [`day-${day}`, weekRow(app, day)]),
    ]);
  }

  function dayScreen(app, iso) {
    const date = format.date(iso);
    const isToday = iso === isoDay(app.now);
    // Empty once the week has rolled past this date.
    const day = [0, 1, 2, 3, 4, 5, 6].find((index) => isoDay(dateInWeek(app, index)) === iso);
    const classes = isToday ? timeline(app) : day == null ? [] : classesOn(app, day);
    return listScreen(app, [
      header(
        joined(weekdayName(date), isToday && "hoje"),
        joined(format.day(date), classCount(classes.length)),
      ),
      !classes.length && section("empty", "Sem aulas"),
      ...classRows(classes),
    ]);
  }

  // ---------- Disciplina ----------

  // The Prova Final replaces the partial mean instead of averaging into it.
  function partialAverage(grades) {
    const released = grades.filter(({ name, value }) => value != null && name !== "Prova Final");
    if (!released.length) return null;
    return released.reduce((sum, { value }) => sum + value, 0) / released.length;
  }

  // Past days are dated; only the future counts down.
  function nearDay(app, iso) {
    const days = format.daysUntil(iso, app.now);
    if (days > 1) return inDays(days);
    return { 0: "Hoje", 1: "Amanhã", "-1": "Ontem" }[days] ?? format.day(iso);
  }

  // The next meeting: later this week, or its first slot again next week.
  function nextMeeting(app, id) {
    const today = mondayFirst(app.now);
    const slots = app.sample.week
      .flatMap((_, day) => classesOn(app, day))
      .filter(({ info }) => info.id === id);
    if (!slots.length) return ["Sem aulas na semana"];
    const upcoming = slots.find(
      ({ day, start, end = start }) => day > today || (day === today && end > minutesOf(app.now)),
    );
    const { day, start, module, room } = upcoming ?? slots[0];
    const date = dateInWeek(app, upcoming ? day : day + 7);
    const when = upcoming && day === today ? "Hoje" : weekdayAndDay(date);
    return [`${when} · ${format.time(start)}`, joined(module, room)];
  }

  const disciplineHeader = ({ code, name, teacher }, accent) =>
    `<header class="wr-header" style="--tint:${accent}"><b class="wr-code">${text("label-s", code)}</b>${text("title-m", name, "clamp-3")}${when(teacher, text("body-s", teacher, "clamp-1 muted"))}</header>`;

  function averageCard({ grades }, accent) {
    const average = partialAverage(grades);
    const released = grades.filter(({ value }) => value != null).length;
    const ring = ui.ring((average ?? 0) / 10, 46, {
      width: 5,
      color: accent,
      track: alpha(accent, 0.24),
      body: text("body-xs", "/10"),
    });
    return `<div class="wr-card wr-average" style="--tint:${accent}"><div>${text("body-xs", "Média parcial", "muted")}${text("numeral-m", format.grade(average))}${text("body-s", `${released} de ${plural(grades.length, "nota", "notas")}`, "muted")}</div>${ring}</div>`;
  }

  function gradeRow(app, { label, name, value, date }) {
    const mark = value == null ? "none" : value < 5 ? "bad" : value >= 9 ? "ok" : "";
    return `<div class="wr-grade ${mark}"><i>${text("label-s", label.slice(0, 3).toUpperCase())}</i><div>${text("body-m", name, "clamp-1")}${when(date, text("body-xs", date && nearDay(app, date), "muted"))}</div>${text("numeral-xs", format.grade(value))}</div>`;
  }

  // A quarter of the hours may be missed; half of that is a warning, four fifths is critical.
  function absencesCard({ hours, missed }) {
    const allowed = Math.floor(hours / 4);
    const used = missed / allowed;
    const color = `var(--status-${used < 0.5 ? "ok" : used < 0.8 ? "warn" : "bad"})`;
    const left = Math.max(0, allowed - missed);
    return `<div class="wr-card wr-absences"><p><span style="color:${color}">${text("numeral-s", missed)}</span>${text("body-s", `de ${allowed}`, "muted")}${text("body-s", plural(left, "restante", "restantes"), "ink2")}</p>${progressBar(Math.min(1, used), color, "var(--wr-progress-track)")}</div>`;
  }

  function disciplineScreen(app, id) {
    if (app.data.wear.reading) return loadingScreen(app);
    const info = app.sample.disciplines.find((item) => item.id === id);
    if (!info) return notice(app, { body: "Esta disciplina não está mais disponível." });
    const accent = accentOf(info);
    const { grades } = info;
    const clock = disc("Rounded.Schedule", "var(--wr-ink2)", "var(--wr-container-high)");
    return listScreen(
      app,
      [
        ["header", disciplineHeader(info, accent)],
        [
          "next-class",
          `<div class="wr-card outlined wr-line">${clock}${labels(...nextMeeting(app, id))}</div>`,
        ],
        ["average", averageCard(info, accent)],
        grades.length && section("grades-header", "Notas"),
        grades.length && [
          "grades",
          `<div class="wr-card wr-grades" style="--tint:${accent}">${each(grades, (grade) => gradeRow(app, grade))}</div>`,
        ],
        section("absences-header", "Faltas"),
        ["absences", absencesCard(info)],
      ],
      { edge: ["No celular", "wear.handoff"], overlay: dialogOver(app) },
    );
  }

  // ---------- Mensagens and Mensagem ----------

  function messageCard(app, message) {
    const [, accent, icon] = ORIGIN[message.origin];
    return `<button class="wr-card wr-letter ${message.unread ? "unread" : "outlined"}" data-act="wear.open:message:${message.id}"><header><i style="color:${accent};background:${alpha(accent, 0.22)}">${md(icon, 14)}</i>${text("body-m", message.sender, "clamp-1")}<time>${text("body-xs", receivedAgo(app, message))}</time></header>${text("body-s", previewOf(message), "clamp-2")}</button>`;
  }

  function messagesScreen(app) {
    if (app.data.wear.reading) return loadingScreen(app);
    const messages = inbox(app).slice(0, INBOX_LIMIT);
    const unread = unreadCount(app);
    return listScreen(
      app,
      [
        header("Mensagens", unreadLabel(unread)),
        !messages.length && section("empty", "Nenhuma mensagem"),
        ...messages.map((message) => [message.id, messageCard(app, message)]),
      ],
      { edge: unread ? ["Marcar lidas", "wear.readAll"] : undefined, overlay: dialogOver(app) },
    );
  }

  function messageScreen(app, id) {
    const message = findMessage(app, id);
    if (!message) return loadingScreen(app);
    const [label, accent] = ORIGIN[message.origin];
    const kicker = app.sample.discipline(message.discipline)?.name ?? label;
    const paragraphs = message.body.split(/\n\s*\n/).filter((part) => part.trim());
    const { starred, subject } = message;
    return listScreen(
      app,
      [
        [
          "header",
          `<header class="wr-header">${eyebrow(kicker, accent)}${text("title-m", message.sender, "clamp-2")}${text("body-xs", receivedOn(app, message), "muted")}</header>`,
        ],
        subject && ["subject", text("label-m", subject, "wr-subject"), "still"],
        ...paragraphs.map((part, index) => [
          `paragraph-${index}`,
          text("body-l", part.trim(), "wr-paragraph"),
          "still",
        ]),
        [
          "save",
          `<button class="wr-button wr-save" data-act="wear.star:${id}" aria-pressed="${starred}">${md(starred ? "Rounded.Bookmark" : "Rounded.BookmarkBorder", 26)}${text("label-m", starred ? "Salva" : "Salvar")}</button>`,
        ],
      ],
      { edge: ["No celular", "wear.handoff"], overlay: dialogOver(app) },
    );
  }

  // ---------- Tiles ----------

  // Title, card and edge button: the layout all three share.
  const surfaceTile = (app, { title, card, action }) =>
    screen(
      app,
      `<span class="wr-app">${appIcon(app.data.wear.small ? 16 : 20)}</span>${text("sys-title", title)}${card}<button class="wr-tile-button" data-act="${action[1]}">${text("sys-label", action[0])}</button>`,
      {
        className: "wr-tile",
        swipe: "wear.carousel",
        attributes: 'data-hold="go:wear.tile-picker"',
      },
    );
  const tileCard = (action, html, className = "") =>
    `<button class="wr-tile-card ${className}" data-act="${action}">${html}</button>`;
  const noticeTile = (action, content) =>
    tileCard(action, text("sys-body-m", content, "clamp-2 ink2"));

  function nextClassTile(app) {
    const hero = nowClass(app);
    const { amount, unit } = countdown(hero?.minutes ?? 0);
    return {
      title: hero?.running ? "Agora" : "Próxima aula",
      action: ["Meu dia", "wear.launch:today"],
      card: hero
        ? tileCard(
            `wear.launch:discipline:${hero.id}`,
            `<p class="wr-tile-count">${text("sys-numeral", amount)}${text("sys-label-s", unit)}</p>${text("sys-label-m", hero.title, "clamp-1")}${text("sys-body-s", scheduleLine(hero), "clamp-1 muted")}`,
          )
        : noticeTile("wear.launch:today", "Sem aulas por agora"),
    };
  }

  const TILE_ROWS = 4;
  // The classes still to come, backed up into the finished ones while that keeps the card full.
  function tileRows(classes) {
    const pending = classes.findIndex(({ state }) => state !== "done");
    const first = pending < 0 ? classes.length : pending;
    const start = Math.min(first, Math.max(0, classes.length - TILE_ROWS));
    return classes.slice(start, start + TILE_ROWS);
  }

  function dayTile(app) {
    const classes = timeline(app);
    const row = ({ info, start, state }) =>
      `<p class="wr-tile-row ${CLASS_LOOK[state]}">${text("sys-body-s", format.time(start))}<i style="background:${accentOf(info)}"></i>${text("sys-body-s", info.name, "clamp-1")}</p>`;
    return {
      title: classes.length ? `Hoje · ${classCount(classes.length)}` : "Hoje",
      action: ["Semana", "wear.launch:week"],
      card: classes.length
        ? tileCard("wear.launch:today", each(tileRows(classes), row), "wr-tile-day")
        : noticeTile("wear.launch:today", "Sem aulas hoje"),
    };
  }

  function messagesTile(app) {
    const messages = inbox(app);
    // The first unread message, or the newest one once everything is read.
    const message = messages.find(({ unread }) => unread) ?? messages[0];
    const unread = unreadCount(app);
    const others = unread > 1 ? `+${unreadLabel(unread - 1)}` : unreadLabel(unread);
    return {
      title: "Mensagens",
      action: ["Ver todas", "wear.launch:messages"],
      card: message
        ? tileCard(
            `wear.launch:message:${message.id}`,
            `<header>${when(message.unread, "<i></i>")}${text("sys-label-s", message.sender, "clamp-1")}<time>${text("sys-body-xs", receivedAgo(app, message))}</time></header>${text("sys-body-s", previewOf(message), "clamp-2 ink2")}${text("sys-body-xs", others, "others")}`,
            "wr-tile-letter",
          )
        : noticeTile("wear.launch:messages", "Nenhuma mensagem"),
    };
  }

  // In carousel order, after the watch face. `label` and `description` are the system picker's.
  const TILES = [
    {
      id: "next",
      label: "Próxima aula",
      description: "Quanto falta para a sua próxima aula",
      draw: nextClassTile,
    },
    { id: "day", label: "Seu dia", description: "As suas aulas de hoje", draw: dayTile },
    {
      id: "messages",
      label: "Mensagens",
      description: "A sua mensagem mais recente",
      draw: messagesTile,
    },
  ];

  function tileScreen(app, id) {
    const { label, draw } = TILES.find((tile) => tile.id === id);
    if (app.data.wear.phase === "signedOut")
      return surfaceTile(app, {
        title: label,
        action: ["Abrir", "wear.launch:today"],
        card: noticeTile("wear.launch:today", "Entre pelo celular"),
      });
    return surfaceTile(app, draw(app));
  }

  // The drawings the tile picker shows, from tile_preview_*.xml: [x, y, width, height, color, alpha].
  const INK = "#f5efe6";
  const INK2 = "#d6cec2";
  const FAINT = "#a99d90";
  const AMBER = "#f4a23c";
  const previewRow = (y, time, bar, dim, width, ink) => [
    [30, y, 28, 7, time],
    [64, y - 2, 3, 11, bar, dim],
    [73, y, width, 7, ink],
  ];
  const PREVIEWS = {
    next: {
      bars: [
        [62, 29, 68, 8, INK2],
        [101, 72, 30, 8, INK2],
        [59.5, 90, 73, 9, INK],
        [52.5, 106, 87, 7, FAINT],
        [72, 150, 48, 8, "#2a1a04"],
      ],
      extra: `<path fill="none" stroke="${AMBER}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round" d="M61 60.500c2-2.600 5-3.500 7.500-3.500 4 0 6.500 2.300 6.500 5.500 0 3.400-2.800 5.500-6.500 5.500 4.200 0 7.500 2.200 7.500 6 0 3.700-3.200 6-7.500 6-3.300 0-6.200-1.300-8-3.800M90 57a5.500 5.500 0 1 1 0 11 5.500 5.500 0 1 1 0-11zM90 68a6 6 0 1 1 0 12 6 6 0 1 1 0-12z"/>`,
    },
    day: {
      bars: [
        [58, 29, 76, 8, INK2],
        ...previewRow(56, FAINT, "#5bb8c6", 0.55, 70, FAINT),
        ...previewRow(75, FAINT, "#d46299", 0.55, 84, FAINT),
        ...previewRow(94, AMBER, "#8a9ee8", 1, 56, INK),
        ...previewRow(113, INK, "#f27e6e", 1, 76, INK),
        [70, 150, 52, 8, "#2a1a04"],
      ],
    },
    messages: {
      bars: [
        [64, 29, 64, 8, INK2],
        [31, 60, 6, 6, AMBER],
        [42, 59, 66, 8, INK],
        [138, 60, 23, 6, FAINT],
        [31, 75, 130, 6, INK2],
        [31, 87, 98, 6, INK2],
        [31, 103, 56, 6, AMBER],
        [68, 150, 56, 8, "#2a1a04"],
      ],
    },
  };
  function tilePreview(app, id) {
    const { bars, extra = "" } = PREVIEWS[id];
    const clip = `wr-preview-${app.uid}`;
    const bar = ([x, y, width, height, color, opacity = 1]) =>
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${Math.min(width, height) / 2}" fill="${color}" opacity="${opacity}"/>`;
    return `<svg viewBox="0 0 192 192" aria-hidden="true"><clipPath id="${clip}"><circle cx="96" cy="96" r="93"/></clipPath><circle cx="96" cy="96" r="96"/><circle cx="96" cy="16" r="8" fill="#2d1b4e"/><path stroke-width="2" d="M92.500 15v5" stroke="#e85d4e"/><path stroke-width="2" d="M96 12v8" stroke="${AMBER}"/><path stroke-width="2" d="M99.500 14v6" stroke="#fbd9a8"/><rect x="18" y="46" width="156" height="84" rx="26" fill="#1e1824"/><path clip-path="url(#${clip})" fill="${AMBER}" d="M46 136h100a26 26 0 0 1 26 26v30H20v-30a26 26 0 0 1 26-26z"/>${each(bars, bar)}${extra}</svg>`;
  }

  const tilePicker = (app) =>
    listScreen(
      app,
      TILES.map(({ id, label, description }) => [
        id,
        `<button class="wr-pick" data-act="wear.showTile:${id}">${tilePreview(app, id)}<strong>${label}</strong><small>${description}</small></button>`,
      ]),
      { className: "wr-system wr-picker" },
    );

  // ---------- Complications ----------

  // Each returns what the watch face draws, or null for "no data", which leaves its slot empty.
  function complications(app) {
    if (app.data.wear.phase === "signedOut") return {};
    const hero = nowClass(app);
    const days = finalStretch(app);
    const unread = unreadCount(app);
    const next = hero && {
      icon: "Filled.Schedule",
      title: hero.title,
      schedule: scheduleLine(hero),
      progress: hero.progress,
      ...countdown(hero.minutes),
      label: `${hero.running ? "Aula em andamento" : "Próxima aula"}: ${hero.title}, ${scheduleLine(hero)}`,
      act: "wear.launch:today",
    };
    return {
      next,
      finalStretch: days != null && {
        icon: "Filled.Bolt",
        text: `${days}d`,
        label: `Reta final: ${plural(days, "dia", "dias")}`,
        act: "wear.launch:today",
      },
      unread: {
        icon: "Filled.ChatBubble",
        text: `${unread}`,
        label: `Mensagens: ${unreadLabel(unread)}`,
        act: "wear.launch:messages",
      },
    };
  }

  const slot = (type, data, html) =>
    data
      ? `<button class="wr-slot ${type}" data-act="${data.act}" aria-label="${esc(data.label)}">${html(data)}</button>`
      : `<span class="wr-slot ${type}"></span>`;
  const shortText = (type, data) =>
    slot(
      type,
      data,
      ({ icon, text: value }) =>
        `${md(icon, 16)}<b${when(value.length > 4, ' class="long-text"')}>${esc(value)}</b>`,
    );
  const longText = (data) =>
    slot(
      "long",
      data,
      ({ icon, title, schedule }) =>
        `${md(icon, 18)}<span><b class="clamp-1">${esc(title)}</b><small class="clamp-1">${esc(schedule)}</small></span>`,
    );
  const rangedValue = (type, data) =>
    slot(
      type,
      data,
      ({ progress, amount, unit }) =>
        `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.500" pathLength="100"/><circle class="value" cx="24" cy="24" r="21.500" pathLength="100" style="--value:${progress}"/></svg><b>${amount}</b><small>${unit}</small>`,
    );

  // ---------- The watch face, a made-up one, and the system around the app ----------

  // The ongoing activity is a notification, so it needs the permission.
  const isInClass = (app) =>
    app.data.wear.notifications === "allowed" && Boolean(nowClass(app)?.running);

  function dial(app) {
    const minutes = minutesOf(app.now);
    const ticks = each(
      Array.from({ length: 60 }),
      (_, i) =>
        `<path d="M0 -108V${i % 5 ? -104 : -98}" transform="rotate(${i * 6})" opacity="${i % 5 ? 0.35 : 1}"/>`,
    );
    const hand = (angle, length, width) =>
      `<path d="M0 0V${-length}" stroke-width="${width}" transform="rotate(${angle})"/>`;
    return `<svg class="wr-dial" viewBox="-113.500 -113.500 227 227">${ticks}${hand(minutes / 2, 46, 6)}${hand(minutes * 6, 76, 4)}<circle r="4.500"/></svg>`;
  }

  function faceScreen(app, look = "digital") {
    const { next, finalStretch: stretch, unread } = complications(app);
    const short = next && { ...next, text: `${next.amount} ${next.unit}` };
    const face =
      look === "dial"
        ? `${shortText("round top", unread)}${shortText("round left", short)}${shortText("round right", stretch)}${dial(app)}`
        : `${longText(next)}<button class="wr-clock" data-act="wear.openLauncher">${clockOf(app)}</button><p>${weekdayShort(app.now)}, ${format.day(app.now)}</p><div>${rangedValue("round", next)}${shortText("round", unread)}${shortText("round", stretch)}</div>`;
    const ongoing = when(
      isInClass(app),
      `<button class="wr-ongoing" data-act="wear.launch:today" aria-label="${esc(nowClass(app)?.title ?? "")}">${md("Filled.School", 17)}</button>`,
    );
    return screen(app, `${face}${ongoing}`, {
      className: `wr-face ${look}`,
      swipe: "wear.carousel",
      attributes: 'data-scrub="wear.pullFace" data-hold="go:wear.complication-picker"',
    });
  }

  // The watch face editor lists UNES's complications with the sample data it asks for.
  const COMPLICATIONS = [
    ["Próxima aula", "Filled.Schedule", "Cálculo III", "19:00 · PA 204"],
    ["Reta final", "Filled.Bolt", "23d"],
    ["Mensagens não lidas", "Filled.ChatBubble", "2"],
  ];
  const complicationPicker = (app) =>
    listScreen(
      app,
      [
        ["app", `<header class="wr-picker-app">${appIcon(28)}<strong>UNES</strong></header>`],
        ...COMPLICATIONS.map(([label, icon, value, detail]) => [
          label,
          `<button class="wr-row" data-act="back"><i>${md(icon, 18)}</i><span><small>${label}</small><strong>${joined(value, detail)}</strong></span></button>`,
        ]),
      ],
      { className: "wr-system" },
    );

  function launcherScreen(app) {
    const hero = isInClass(app) && nowClass(app);
    const placeholder = `<span class="wr-row ghost"><i></i><span></span></span>`;
    return listScreen(
      app,
      [
        [
          "unes",
          `<button class="wr-row" data-act="wear.openApp">${appIcon(36)}<span><strong class="clamp-1">${esc(hero ? hero.title : "UNES")}</strong>${when(hero, `<small class="clamp-1">${esc(hero && scheduleLine(hero))}</small>`)}</span>${when(hero, `<b>${md("Filled.School", 16)}</b>`)}</button>`,
        ],
        ...["a", "b", "c", "d"].map((key) => [key, placeholder]),
      ],
      { className: "wr-system wr-launcher" },
    );
  }

  function notificationsScreen(app) {
    const hero = isInClass(app) && nowClass(app);
    if (!hero)
      return screen(
        app,
        `${timeText(app)}<div class="wr-center"><p class="wr-quiet">Nenhuma notificação</p></div>`,
        { className: "wr-system" },
      );
    return listScreen(
      app,
      [
        [
          "class",
          `<button class="wr-note" data-act="wear.launch:today"><header><i><svg viewBox="150 120 724 784">${MARK}</svg></i>UNES</header><strong>${esc(hero.title)}</strong><p>${esc(scheduleLine(hero))}</p></button>`,
        ],
        [
          "settings",
          `<button class="wr-row" data-act="go:wear.notification-settings"><i>${md("Filled.Settings", 18)}</i><span><strong>Configurações</strong></span></button>`,
        ],
      ],
      { className: "wr-system" },
    );
  }

  // Android's own page for the app's notifications, where the channel's name shows.
  function notificationSettings(app) {
    const allowed = app.data.wear.notifications === "allowed";
    const row = (label, action) =>
      `<button class="wr-row" role="switch" aria-checked="${allowed}" data-act="${action}"><span><strong>${label}</strong></span><em></em></button>`;
    return listScreen(
      app,
      [
        ["app", `<header class="wr-picker-app">${appIcon(28)}<strong>UNES</strong></header>`],
        ["all", row("Todas as notificações do app UNES", "wear.toggleNotifications")],
        allowed && ["channel", row("Aula em andamento", "wear.toggleNotifications")],
      ],
      { className: "wr-system" },
    );
  }

  const splashScreen = (app) =>
    screen(app, `<div class="wr-center">${appIcon(48)}</div>`, { className: "wr-splash" });

  // ---------- Behaviour ----------

  const cannotFetch = (app) => app.offline || app.outcome === "wear.fetch-error";
  const phoneIsAway = (app) => app.offline || app.outcome === "wear.phone-away";

  // Moves between screens fade on Wear OS; only leaving one slides.
  function open(app, name, arg) {
    app.data.wear.startAt = null;
    app.data.wear.reading = false;
    if (name === "message" && findMessage(app, arg)) findMessage(app, arg).unread = false;
    app.push(`wear.${name}`, arg);
    app.transition = "fade";
  }

  function finishFetch(app) {
    app.data.wear.phase = cannotFetch(app) ? "empty" : "ready";
  }

  // The phone hands over a session: Android asks about notifications while the first fetch runs.
  function signIn(app) {
    if (app.data.wear.phase !== "signedOut" || phoneIsAway(app)) return;
    Object.assign(app.data.wear, { phase: "loading", dialog: null });
    if (app.data.wear.notifications === "unasked") app.data.wear.notifications = "ask";
    app.after(1800, () => finishFetch(app));
  }

  // Opening the app fetches when the mirror is empty or old. Old data stays up without a sign.
  function refreshMirror(app) {
    const { wear } = app.data;
    if (wear.phase === "empty") {
      wear.phase = "loading";
      app.after(1800, () => finishFetch(app));
    }
    if (wear.missed.length)
      app.after(1800, () => {
        if (cannotFetch(app)) return;
        app.sample.messages.unshift(...wear.missed.splice(0));
      });
  }

  // Hoje stays underneath, so swiping back from a deep screen never leaves the app.
  function launchApp(app, destination, arg) {
    app.root("wear.today");
    refreshMirror(app);
    if (app.data.wear.phase !== "ready") return;
    if (destination === "message") open(app, "messages");
    if (destination !== "today") open(app, destination, arg);
  }

  function coldStart(app) {
    app.after(800, () => {
      if (app.current.name !== "wear.splash") return;
      app.root("wear.today");
      if (app.data.wear.phase !== "loading") return refreshMirror(app);
      // Nothing stored yet: the watch asks the phone for a session.
      app.after(700, () => {
        app.data.wear.phase = "signedOut";
        app.after(3200, () => signIn(app));
      });
    });
  }

  const LATE = {
    id: "late",
    origin: "discipline",
    discipline: "d2",
    sender: "Adriana Matos",
    at: "2026-10-01T09:40",
    unread: false,
    starred: false,
    body: "Pessoal,\n\nA aula de hoje começa às 10:30, dez minutos depois do horário de sempre. A sala continua a PP-201.",
    attachments: [],
  };
  // A tapped message can outrun the mirror: the watch fetches once before going back.
  function fetchMessage(app) {
    app.after(1800, () => {
      if (app.current.arg !== LATE.id) return;
      if (cannotFetch(app)) app.pop();
      else app.sample.messages.unshift({ ...LATE });
    });
  }

  const actions = {
    open(app, arg) {
      const [name, detail] = arg.split(":");
      open(app, name, detail);
    },
    launch(app, arg) {
      launchApp(app, ...arg.split(":"));
    },
    dismiss(app, _, { dir }) {
      if (dir !== "right" || app.data.wear.notifications === "ask") return;
      if (app.data.wear.dialog) app.data.wear.dialog = null;
      else if (app.stack.length > 1) app.pop();
      else if (app.current.name !== "wear.face") app.root("wear.face", app.data.wear.look);
    },
    closeDialog(app) {
      app.data.wear.dialog = null;
    },
    // Opens the phone's app, or its Play Store page when the phone lacks UNES.
    handoff(app) {
      const away = phoneIsAway(app);
      showDialog(app, away ? "failed" : "opened");
      if (!away) app.after(3400, () => signIn(app));
    },
    permission(app, answer) {
      app.data.wear.notifications = answer;
    },
    toggleNotifications(app) {
      const { wear } = app.data;
      wear.notifications = wear.notifications === "allowed" ? "denied" : "allowed";
    },
    readAll(app) {
      for (const message of app.sample.messages) message.unread = false;
      showDialog(app, "read");
    },
    star(app, id) {
      const message = findMessage(app, id);
      message.starred = !message.starred;
    },
    // Watch face, then the tiles, one swipe apart.
    carousel(app, _, { dir }) {
      const at = TILES.findIndex(({ id }) => id === app.current.arg);
      const index = at + (dir === "left" ? 1 : -1);
      if (index < -1 || index >= TILES.length) return;
      if (index < 0) app.root("wear.face", app.data.wear.look);
      else app.replace("wear.tile", TILES[index].id);
      app.transition = dir === "left" ? "push" : "pop";
    },
    showTile(app, id) {
      app.root("wear.tile", id);
    },
    // Dragging the face up brings the notifications.
    pullFace(app, _, { phase, y }) {
      const { wear } = app.data;
      if (phase === "start") wear.dragFrom = y;
      if (phase !== "end" || wear.dragFrom - y < 0.25) return;
      app.gestured = true;
      app.push("wear.notifications");
    },
    openLauncher(app) {
      app.push("wear.launcher");
      app.transition = "fade";
    },
    openApp(app) {
      app.root("wear.splash");
      coldStart(app);
    },
  };

  // ---------- States ----------

  const TIMES = {
    hours: "2026-10-01T12:30",
    inClass: "2026-10-01T11:30",
    inClassLong: "2026-10-01T10:40",
    done: "2026-10-01T18:10",
    friday: "2026-10-02T12:10",
    saturday: "2026-10-03T10:00",
    finalStretch: "2026-11-26T09:41",
    lastDays: "2026-12-18T07:30",
    lastDay: "2026-12-19T10:00",
  };

  // Wear OS has no light theme.
  const from = (name, arg, setUp) => (app) => {
    app.theme = "dark";
    app.root(name, arg);
    setUp?.(app);
  };
  const today = (setUp) => from("wear.today", undefined, setUp);
  // Screens over Hoje: over([["week"]]).
  const over = (path, setUp) =>
    today((app) => {
      for (const [name, arg] of path) app.push(`wear.${name}`, arg);
      setUp?.(app);
    });
  const at = (time, change) => (app) => {
    if (time) app.setNow(time);
    change?.(app);
  };
  const wear = (changes) => (app) => Object.assign(app.data.wear, changes);
  const all =
    (...steps) =>
    (app) => {
      for (const step of steps) step?.(app);
    };
  const startAt = (key) => wear({ startAt: key });
  const small = wear({ small: true });
  const signedOut = wear({ phase: "signedOut", notifications: "unasked" });
  const dialog = (kind) => wear({ dialog: { kind } });

  const noClasses = (app) => {
    app.sample.week = app.sample.week.map(() => []);
  };
  const changeClass = (id, changes) => (app) => {
    for (const day of app.sample.week)
      for (const item of day) if (item.id === id) Object.assign(item, changes);
  };
  const addClass = (day, lesson) => (app) => app.sample.week[day].push(lesson);
  const crowded = all(
    addClass(3, { id: "thu5", discipline: "d5", start: 1110, end: 1210, room: "MT-09" }),
    addClass(3, { id: "thu6", discipline: "d1", start: 1220, end: 1320, room: "LC-03" }),
  );
  const oneClass = (app) => {
    app.sample.week[3].splice(0, 3);
  };
  const leaveUnread = (count) => (app) => {
    app.sample.messages.forEach((message, index) => {
      message.unread = index < count;
    });
  };
  const noMessages = (app) => {
    app.sample.messages = [];
  };
  const justArrived = (app) => {
    app.sample.messages.unshift({ ...LATE, unread: true });
    app.sample.messages[1].at = "2026-10-01T09:29";
  };
  const starredMessage = (id) => (app) => {
    findMessage(app, id).starred = true;
  };
  const changeDiscipline = (id, changes) => (app) =>
    Object.assign(app.sample.discipline(id), changes);
  const setGrades = (id, values) => (app) =>
    app.sample.discipline(id).grades.forEach((grade, index) => {
      grade.value = values[index] ?? null;
    });
  const discipline = (id, setUp) => over([["discipline", id]], setUp);
  const message = (id, setUp) =>
    over(
      [["messages"], ["message", id]],
      all((app) => {
        if (findMessage(app, id)) findMessage(app, id).unread = false;
      }, setUp),
    );
  const tile = (id, setUp) => from("wear.tile", id, setUp);
  const face = (look, setUp) => from("wear.face", look, all(wear({ look }), setUp));

  const state = (id, label, run, note) => ({
    id: `wear.${id}`,
    label,
    run,
    note,
    only: "android",
    device: "wear",
  });

  const appStates = [
    { heading: "Opening for the first time" },
    state(
      "splash",
      "First launch",
      from(
        "wear.splash",
        undefined,
        all(wear({ phase: "loading", notifications: "unasked" }), coldStart),
      ),
      "Play it through: splash, session from the phone, notification permission, first fetch.",
    ),
    state(
      "loading",
      "Opening, or the first fetch",
      today(wear({ phase: "loading" })),
      "The same spinner covers reading the stored session and the first fetch.",
    ),
    state(
      "permission",
      "Asking to send notifications",
      today(
        all(wear({ phase: "loading", notifications: "ask" }), (app) =>
          app.after(1800, () => finishFetch(app)),
        ),
      ),
    ),
    state(
      "not-synced",
      "Signed in, nothing fetched yet",
      today(wear({ phase: "empty" })),
      "Leave the app and open it again to fetch.",
    ),
    { heading: "Signed out" },
    state(
      "signed-out",
      "Waiting for the phone to sign in",
      today(signedOut),
      "Also what shows while the watch asks the phone for a session.",
    ),
    state(
      "signed-out-opened",
      "Opened on the phone",
      today(all(signedOut, dialog("opened"))),
      "A phone without UNES gets the same answer and lands on the app's Play Store page.",
    ),
    state("signed-out-phone-away", "Phone out of reach", today(all(signedOut, dialog("failed")))),

    { heading: "Hoje: the next class" },
    state("today", "Next class in 39 minutes", today()),
    state(
      "today-hours",
      "Next class in an hour, long name",
      today(at(TIMES.hours)),
      "Names take two lines at most, here and in the rows.",
    ),
    state("today-tomorrow", "Day done, class tomorrow", today(at(TIMES.done))),
    state("today-days", "Day done, class in two days", today(at(TIMES.friday))),
    state("today-in-class", "In class", today(at(TIMES.inClass))),
    state("today-in-class-long", "In class, over an hour left", today(at(TIMES.inClassLong))),
    state("today-day-off", "No classes today", today(at(TIMES.saturday))),
    state("today-no-classes", "No classes at all", today(noClasses)),
    state(
      "today-no-room",
      "Class without a room or an end",
      today(changeClass("thu2", { room: undefined, end: undefined })),
    ),
    { heading: "Hoje: below the next class" },
    state("today-classes", "Finished, next and later classes", today(startAt("day"))),
    state(
      "today-classes-now",
      "The class that is running",
      today(at(TIMES.inClass, startAt("thu1"))),
    ),
    state("today-messages", "Unread messages, end of the list", today(startAt("edge"))),
    state("today-read", "All messages read", today(all(leaveUnread(0), startAt("edge")))),
    state(
      "today-final-stretch",
      "Final stretch, 23 days left",
      today(at(TIMES.finalStretch, startAt("edge"))),
    ),
    state("today-final-day", "Last day of the semester", today(at(TIMES.lastDay, startAt("edge")))),
    state(
      "today-stale",
      "Old data, updating quietly",
      today((app) => {
        app.data.wear.missed = app.sample.messages.splice(0, 2);
        app.data.wear.startAt = "edge";
        refreshMirror(app);
      }),
      "Nothing marks data as old. Offline, it stays as it is.",
    ),

    { heading: "Semana" },
    state("week", "The whole week", over([["week"]])),
    state(
      "week-end",
      "A day without classes",
      over([["week"]], startAt("day-5")),
      "Days without classes do not open.",
    ),
    state(
      "week-day-off",
      "Today without classes",
      over([["week"]], at(TIMES.saturday, startAt("day-5"))),
    ),
    state(
      "week-sunday",
      "Class on Sunday",
      over(
        [["week"]],
        all(
          addClass(6, { id: "sun1", discipline: "d4", start: 540, end: 640, room: "LC-01" }),
          startAt("day-6"),
        ),
      ),
    ),
    state("week-empty", "Between semesters", over([["week"]], noClasses)),
    state("week-loading", "Opening", over([["week"]], wear({ reading: true }))),
    { heading: "Dia" },
    state("day-today", "Today, one class finished", over([["week"], ["day", "2026-10-01"]])),
    state(
      "day-in-class",
      "Today, in class",
      over([["week"], ["day", "2026-10-01"]], at(TIMES.inClass)),
    ),
    state("day-other", "Another day of the week", over([["week"], ["day", "2026-10-02"]])),
    state(
      "day-empty",
      "Without classes",
      over([["week"], ["day", "2026-09-25"]]),
      "Only when the week turns, or the schedule changes, with this day open.",
    ),

    { heading: "Disciplina" },
    state("discipline", "Class today", discipline("d2")),
    state("discipline-other-day", "Class on another day", discipline("d1")),
    state(
      "discipline-no-class",
      "No classes this week",
      discipline("d5", (app) => {
        app.sample.week = app.sample.week.map((day) =>
          day.filter(({ discipline: id }) => id !== "d5"),
        );
      }),
    ),
    state("discipline-average", "Average", discipline("d3", startAt("average"))),
    state("discipline-no-average", "No grades released", discipline("d4", startAt("average"))),
    state(
      "discipline-no-grades",
      "No evaluations yet",
      discipline("d4", all(changeDiscipline("d4", { grades: [] }), startAt("average"))),
    ),
    state("discipline-grades", "Grades", discipline("d3", startAt("grades"))),
    state(
      "discipline-grades-low",
      "Low grade, exam tomorrow",
      discipline("d2", at("2026-10-12T09:41", all(setGrades("d2", [4.2]), startAt("grades")))),
    ),
    state(
      "discipline-grades-today",
      "Exam today",
      discipline("d2", at("2026-10-13T09:41", startAt("grades"))),
    ),
    state(
      "discipline-final",
      "With a final exam",
      discipline(
        "d2",
        at(
          "2026-12-16T09:41",
          all(
            setGrades("d2", [5.2, 6.4, 5.9]),
            (app) =>
              app.sample.discipline("d2").grades.push({
                label: "PF",
                name: "Prova Final",
                value: 6.3,
                date: "2026-12-15",
              }),
            startAt("grades"),
          ),
        ),
      ),
      "The final exam stays out of the partial average.",
    ),
    state("discipline-absences", "Few absences", discipline("d1", startAt("absences"))),
    state("discipline-absences-warn", "Many absences", discipline("d4", startAt("absences"))),
    state(
      "discipline-absences-bad",
      "Almost out of absences",
      discipline("d4", all(changeDiscipline("d4", { missed: 13 }), startAt("absences"))),
    ),
    state(
      "discipline-absences-over",
      "Past the limit",
      discipline("d4", all(changeDiscipline("d4", { missed: 17 }), startAt("absences"))),
    ),
    state(
      "discipline-long-name",
      "Long name, no teacher",
      discipline(
        "d4",
        changeDiscipline("d4", {
          name: "Tópicos Especiais em Programação Orientada a Objetos",
          teacher: null,
        }),
      ),
    ),
    state("discipline-opened", "Opened on the phone", discipline("d1", dialog("opened"))),
    state("discipline-phone-away", "Phone out of reach", discipline("d1", dialog("failed"))),
    state("discipline-unavailable", "No longer available", discipline("gone")),
    state("discipline-loading", "Opening", discipline("d1", wear({ reading: true }))),

    { heading: "Mensagens" },
    state("messages", "Unread messages", over([["messages"]])),
    state("messages-just-arrived", "Messages from minutes ago", over([["messages"]], justArrived)),
    state("messages-older", "Unread and read", over([["messages"]], startAt("m4"))),
    state("messages-end", "Mark all as read", over([["messages"]], startAt("edge"))),
    state(
      "messages-marked",
      "All marked as read",
      over([["messages"]], all(leaveUnread(0), dialog("read"))),
    ),
    state("messages-read", "All read", over([["messages"]], leaveUnread(0))),
    state("messages-empty", "No messages", over([["messages"]], noMessages)),
    state("messages-loading", "Opening", over([["messages"]], wear({ reading: true }))),
    { heading: "Mensagem" },
    state("message-campus", "From the university", message("m1")),
    state("message-discipline", "From a discipline", message("m2")),
    state("message-direct", "Personal", message("m3")),
    state("message-app", "From UNES, with a subject", message("m4")),
    state("message-secretariat", "From the secretariat", message("m6")),
    state("message-save", "End of the message", message("m3", startAt("edge"))),
    state("message-saved", "Saved", message("m3", all(starredMessage("m3"), startAt("edge")))),
    state("message-opened", "Opened on the phone", message("m3", dialog("opened"))),
    state("message-phone-away", "Phone out of reach", message("m3", dialog("failed"))),
    state(
      "message-late",
      "Not on the watch yet",
      message(LATE.id, fetchMessage),
      "The watch fetches once, then shows the message or goes back.",
    ),

    { heading: "Small watch, 192 dp" },
    state("small-today", "Hoje", today(small)),
    state(
      "small-today-end",
      "Hoje, end of the list",
      today(at(TIMES.finalStretch, all(small, startAt("edge")))),
    ),
    state("small-week", "Semana", over([["week"]], small)),
    state("small-discipline", "Disciplina", discipline("d2", small)),
    state("small-messages", "Mensagens", over([["messages"]], small)),
    state("small-message", "Mensagem", message("m1", small)),
    state("small-signed-out", "Signed out", today(all(signedOut, small))),
    state("small-opened", "Opened on the phone", discipline("d1", all(small, dialog("opened")))),
  ];

  const tileStates = [
    { heading: "Próxima aula" },
    state("tile-next", "Next class in 39 minutes", tile("next")),
    state("tile-next-hours", "Next class in an hour or more", tile("next", at(TIMES.hours))),
    state("tile-next-days", "Next class in days", tile("next", at(TIMES.friday))),
    state("tile-next-in-class", "In class", tile("next", at(TIMES.inClass))),
    state(
      "tile-next-no-room",
      "Class without a room",
      tile("next", changeClass("thu2", { room: undefined })),
    ),
    state("tile-next-empty", "No classes", tile("next", noClasses)),
    state("tile-next-signed-out", "Signed out", tile("next", signedOut)),
    state("tile-next-small", "Small watch", tile("next", small)),
    { heading: "Seu dia" },
    state("tile-day", "Four classes, one finished", tile("day")),
    state("tile-day-in-class", "In class", tile("day", at(TIMES.inClass))),
    state(
      "tile-day-more",
      "Six classes, the first ones left out",
      tile("day", at(TIMES.inClass, crowded)),
    ),
    state("tile-day-one", "One class", tile("day", oneClass)),
    state("tile-day-done", "All finished", tile("day", at(TIMES.done))),
    state("tile-day-empty", "No classes today", tile("day", at(TIMES.saturday))),
    state("tile-day-signed-out", "Signed out", tile("day", signedOut)),
    state("tile-day-small", "Small watch", tile("day", small)),
    { heading: "Mensagens" },
    state("tile-messages", "Several unread", tile("messages")),
    state("tile-messages-one", "One unread", tile("messages", leaveUnread(1))),
    state("tile-messages-new", "Just arrived", tile("messages", justArrived)),
    state("tile-messages-read", "All read", tile("messages", leaveUnread(0))),
    state(
      "tile-messages-subject",
      "Message with a subject",
      tile("messages", (app) => {
        app.sample.messages.splice(0, 3);
        app.sample.messages[0].unread = true;
      }),
    ),
    state("tile-messages-empty", "No messages", tile("messages", noMessages)),
    state("tile-messages-signed-out", "Signed out", tile("messages", signedOut)),
    state("tile-messages-small", "Small watch", tile("messages", small)),
    { heading: "Adding a tile" },
    state(
      "tile-picker",
      "The previews in the system's list",
      from("wear.face", "digital", (app) => app.push("wear.tile-picker")),
    ),
  ];

  // The class shows as long text and a ranged value on the digital face, as short text on the dial.
  const FACE_NOTE = "A made-up watch face. Swipe left for the tiles; drag up for notifications.";
  const complicationStates = [
    { heading: "Long text and ranged value" },
    state("face", "Class in 39 minutes", face("digital"), FACE_NOTE),
    state("face-hours", "Class in an hour or more", face("digital", at(TIMES.hours))),
    state("face-days", "Class in days", face("digital", at(TIMES.friday))),
    state("face-in-class", "In class", face("digital", at(TIMES.inClass))),
    state(
      "face-final-stretch",
      "Final stretch",
      face("digital", at(TIMES.finalStretch)),
      "The third slot only fills in the last 30 days of the semester.",
    ),
    state("face-last-days", "One day left", face("digital", at(TIMES.lastDays))),
    state("face-read", "No unread messages", face("digital", leaveUnread(0))),
    state("face-no-classes", "No classes", face("digital", noClasses)),
    state(
      "face-signed-out",
      "Signed out",
      face("digital", signedOut),
      "Without data, every slot stays empty.",
    ),
    { heading: "Short text" },
    state("dial", "Class in 39 minutes", face("dial")),
    state("dial-hours", "Class in an hour or more", face("dial", at(TIMES.hours))),
    state("dial-in-class", "In class", face("dial", at(TIMES.inClass))),
    state("dial-final-stretch", "Final stretch", face("dial", at(TIMES.finalStretch))),
    state("dial-signed-out", "Signed out", face("dial", signedOut)),
    { heading: "Adding a complication" },
    state(
      "complication-picker",
      "The previews in the face editor",
      from("wear.face", "digital", (app) => app.push("wear.complication-picker")),
    ),
  ];

  const onFace = (name, setUp) =>
    face("digital", (app) => {
      app.push(`wear.${name}`);
      setUp?.(app);
    });
  const ongoingStates = [
    { heading: "While a class runs" },
    state(
      "ongoing-face",
      "On the watch face",
      face("dial", at(TIMES.inClass)),
      "The icon at the bottom opens Hoje.",
    ),
    state("ongoing-notification", "Notification", onFace("notifications", at(TIMES.inClass))),
    state(
      "ongoing-no-room",
      "Notification, class without a room",
      onFace("notifications", at(TIMES.inClass, changeClass("thu2", { room: undefined }))),
    ),
    state("ongoing-launcher", "In the app list", onFace("launcher", at(TIMES.inClass))),
    { heading: "Without it" },
    state("ongoing-none", "No class running", onFace("notifications")),
    state("launcher", "App list, no class running", onFace("launcher")),
    state(
      "ongoing-denied",
      "In class, notifications off",
      face("digital", at(TIMES.inClass, wear({ notifications: "denied" }))),
      "Without the permission, the class shows on tiles and complications only.",
    ),
    { heading: "System settings" },
    state("notification-settings", "Notifications on", onFace("notification-settings")),
    state(
      "notification-settings-off",
      "Notifications off",
      onFace("notification-settings", wear({ notifications: "denied" })),
    ),
  ];

  const entry = (id, title, icon, states) => ({
    group: "Beyond the app",
    id,
    title,
    icon,
    states,
  });

  feature("wear", {
    // phase: loading | signedOut | empty | ready
    // notifications: unasked | ask | allowed | denied
    // reading: a screen whose data has not been read yet · missed: messages an old mirror lacks
    data: () => ({
      phase: "ready",
      notifications: "allowed",
      reading: false,
      missed: [],
      dialog: null,
      small: false,
      startAt: null,
      look: "digital",
      dragFrom: 0,
    }),
    screens: {
      "wear.splash": { android: splashScreen },
      "wear.today": { android: todayScreen },
      "wear.week": { android: weekScreen },
      "wear.day": { android: dayScreen },
      "wear.discipline": { android: disciplineScreen },
      "wear.messages": { android: messagesScreen },
      "wear.message": { android: messageScreen },
      "wear.tile": { android: tileScreen },
      "wear.tile-picker": { android: tilePicker },
      "wear.face": { android: faceScreen },
      "wear.complication-picker": { android: complicationPicker },
      "wear.launcher": { android: launcherScreen },
      "wear.notifications": { android: notificationsScreen },
      "wear.notification-settings": { android: notificationSettings },
    },
    actions,
    outcomes: [
      ["wear.phone-away", "Wear OS: the phone is out of reach"],
      ["wear.fetch-error", "Wear OS: the watch cannot fetch"],
    ],
    catalog: [
      entry("wear", "Wear OS", "watch", appStates),
      entry("wear-tiles", "Wear OS tiles", "watch", tileStates),
      entry("wear-complications", "Wear OS complications", "watch", complicationStates),
      entry("wear-ongoing", "Wear OS ongoing class", "watch", ongoingStates),
    ],
  });
})();
