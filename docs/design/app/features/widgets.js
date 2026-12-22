// Everything UNES shows outside its own window: home and lock screen widgets, notifications,
// Spotlight and Siri, and the Apple Watch app. All of it is computed from the sample week at
// `app.now`, with the same rules the apps use.
// iOS: Widgets, Watch, Intents, UNESWidgets, UNESWatch · Android: widgets, reminders, firebase
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, format, disciplineColor } = ui;

  // ---------- Schedule ----------

  const MINUTE = 60_000;
  const addDays = (date, days) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  const isSameDay = (a, b) => a.toDateString() === b.toDateString();
  const mondayFirst = (date) => (date.getDay() + 6) % 7;
  const minutesOf = (date) => date.getHours() * 60 + date.getMinutes();
  const minutesUntil = (date, now) => Math.floor((date - now) / MINUTE);
  const isTomorrow = (date, now) => isSameDay(date, addDays(now, 1));
  const weekday = (date) => format.day(date, "weekday").replace("-feira", "");
  const capitalized = (text) => text[0].toUpperCase() + text.slice(1);
  const weekdayShort = (date) =>
    date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

  // Concrete classes from the weekly pattern, starting today. Topics are only posted for this week.
  function occurrences(app, days = 9) {
    return Array.from({ length: days }, (_, offset) => addDays(app.now, offset)).flatMap(
      (day, offset) =>
        app.sample.classesOn(mondayFirst(day)).map(({ info, start, end, room, topic }) => ({
          info,
          code: info.code,
          title: info.name,
          room,
          teacher: info.teacher,
          topic: offset < 7 ? topic : undefined,
          start: new Date(day.getTime() + start * MINUTE),
          end: new Date(day.getTime() + end * MINUTE),
          startTime: format.time(start),
          endTime: format.time(end),
        })),
    );
  }
  const range = ({ startTime, endTime }) => `${startTime} – ${endTime}`;

  // iOS NextClassStatus: a running class holds the display until halfway through, or until it ends
  // when it is the day's last.
  function classStatus(list, now) {
    const today = list.filter(({ start }) => isSameDay(start, now));
    const current = today.find(({ start, end }) => start <= now && now < end);
    const later = today.find(({ start }) => start > now);
    const halfway = current && now - current.start >= (current.end - current.start) / 2;
    if (current && !(later && halfway)) return { kind: "inClass", item: current, today };
    if (later) return { kind: "upcoming", item: later, today };
    return {
      kind: "dayDone",
      item: list.find(({ start }) => start > now),
      completed: today.length,
      today,
    };
  }
  const statusOf = (app) =>
    app.data.widgets.signedOut
      ? { kind: "signedOut", today: [] }
      : classStatus(occurrences(app), app.now);

  // Counts down on its own with CSS alone, from `until - now`. Stands still when motion is paused.
  function timer(until, now) {
    const seconds = Math.max(0, Math.round((until - now) / 1000));
    return `<time class="wg-timer${seconds >= 3600 ? " hours" : ""}" style="--from:${seconds}"></time>`;
  }

  // ---------- Fitting text, as SwiftUI's minimumScaleFactor does ----------

  const canvas = document.createElement("canvas").getContext("2d");
  function textWidth(text, size, weight = 700, tracking = -0.03) {
    canvas.font = `${weight} ${size}px -apple-system, system-ui, sans-serif`;
    return canvas.measureText(text).width + text.length * size * tracking;
  }
  function lineCount(text, size, width) {
    let lines = 1;
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (textWidth(next, size) <= width) line = next;
      else {
        lines += line ? 1 : 0;
        line = word;
      }
    }
    return lines;
  }
  // The largest size, down to 70%, at which the title fits its lines and its height.
  function title(text, { size, width, lines = 1, height = Infinity }) {
    const overflows = (at) => {
      const needed = lineCount(text, at, width);
      return needed > lines || needed * at * 1.19 > height;
    };
    let fitted = size;
    while (fitted > size * 0.7 && overflows(fitted)) fitted -= 0.5;
    return `<h3 class="clamp-${lines}" style="font-size:${fitted}px">${esc(text)}</h3>`;
  }

  // ---------- iOS · Próxima aula ----------

  const COUNTDOWN_BAND = 70;

  // How the start reads by distance: a live countdown, then a time, a day, a weekday.
  function clock({ start, startTime }, now) {
    const minutes = minutesUntil(start, now);
    if (minutes <= COUNTDOWN_BAND)
      return minutes >= 60
        ? { big: `1h${`${minutes - 60}`.padStart(2, "0")}`, ticking: true }
        : { big: `${minutes}`, unit: "min", ticking: true };
    if (isSameDay(start, now)) return { big: startTime, below: "hoje" };
    if (isTomorrow(start, now)) return { big: startTime, below: "amanhã" };
    return { big: capitalized(weekdayShort(start)), below: startTime };
  }
  function inlineClock(item, now) {
    const { big, unit, ticking } = clock(item, now);
    if (ticking) return `em ${big}${unit ? ` ${unit}` : ""}`;
    if (isSameDay(item.start, now)) return `às ${item.startTime}`;
    if (isTomorrow(item.start, now)) return `amanhã · ${item.startTime}`;
    return `${big} · ${item.startTime}`;
  }
  const untilDay = ({ start }, now) => (isTomorrow(start, now) ? "amanhã" : weekday(start));
  const firstTwo = (name) => name.split(" ").slice(0, 2).join(" ");

  const iosEyebrow = (html, live = true) =>
    `<p class="wg-eyebrow">${when(live, "<i></i>")}<span>${html}</span></p>`;
  const iosTop = (eyebrow, item) =>
    `<header>${iosEyebrow(eyebrow)}<time>${range(item)}</time></header>`;
  const iosChip = ({ code }) => `<b class="wg-code">${code}</b>`;
  const iosTopic = ({ topic }) =>
    topic
      ? `<p class="wg-topic">${sf("text.alignleft", 11)}<span class="clamp-1">${esc(topic)}</span></p>`
      : "";
  const iosFoot = ({ room, teacher }, prefix = "") =>
    `<footer>${when(room, `<span>${sf("mappin.and.ellipse", 11)}Sala ${room}</span>`)}${when(room && teacher, "<s></s>")}${when(teacher, `<span>${sf("person", 11)}${prefix}${firstTwo(teacher ?? "")}</span>`)}</footer>`;

  function iosCountdown(item, now) {
    const { big, unit, below, ticking } = clock(item, now);
    return `<div class="wg-count"><p><b>${big}</b>${when(unit, `<span>${unit}</span>`)}</p><small>${ticking ? `em ${timer(item.start, now)}` : below}</small></div>`;
  }

  const iosDayStrip = (today, now, current) =>
    `<div class="wg-strip"><small>Seu dia</small><div>${each(
      today.slice(0, 5),
      (item) =>
        `<p class="${item === current ? "next" : ""}${current && item.end <= now ? " done" : ""}"><b>${item.code}</b>${item.startTime}</p>`,
    )}</div></div>`;

  function iosProgress({ start, end, startTime, endTime }, now) {
    return `<div class="wg-progress"><div><i style="width:${((now - start) / (end - start)) * 100}%"></i></div><p><span>${startTime} · iniciada</span><span>${endTime} · fim</span></p></div>`;
  }

  const iosSmallHero = (eyebrow, item, time) =>
    `${iosEyebrow(eyebrow)}<span class="grow"></span>${iosChip(item)}${title(item.title, { size: 24, width: 126, lines: 2, height: 42 })}<footer class="wg-ends"><span>${time}</span><em>${item.room ?? ""}</em></footer>`;

  const iosUpcoming = {
    small: ({ item }, now) => iosSmallHero("Próxima", item, inlineClock(item, now)),
    medium: ({ item }, now) =>
      `${iosTop("Próxima aula", item)}<span class="grow"></span><div class="wg-main"><div>${title(item.title, { size: 27, width: 208 })}${iosTopic(item)}</div>${iosCountdown(item, now)}</div>${iosFoot(item)}`,
    large: ({ item, today }, now) =>
      `${iosTop("Próxima aula", item)}<div class="wg-main"><div>${iosChip(item)}${title(item.title, { size: 32, width: 190, lines: 2 })}</div>${iosCountdown(item, now)}</div>${iosTopic(item)}<span class="grow"></span>${iosDayStrip(today, now, item)}<span class="grow"></span>${iosFoot(item, "Prof. ")}`,
  };
  const iosInClass = {
    small: ({ item }) => iosSmallHero("Agora", item, `até ${item.endTime}`),
    medium: ({ item }, now) =>
      `${iosTop(`Agora · termina em ${timer(item.end, now)}`, item)}<span class="grow"></span>${iosChip(item)}${title(item.title, { size: 27, width: 306 })}${iosProgress(item, now)}`,
    large: ({ item, today }, now) =>
      `${iosTop("Agora", item)}<div class="wg-main"><div>${iosChip(item)}${title(item.title, { size: 30, width: 306, lines: 2 })}</div></div>${iosTopic(item)}${iosProgress(item, now)}<span class="grow"></span>${iosDayStrip(today, now, item)}<span class="grow"></span>${iosFoot(item, "Prof. ")}`,
  };

  const completed = (count) => `${count} ${count === 1 ? "aula concluída" : "aulas concluídas"}`;

  // After the last class, or on a day without any: a calm card that follows the theme.
  function iosDayDone(family, { item, completed: count, today }, now) {
    const headline = item
      ? `Sem aulas até <em>${untilDay(item, now)}, ${item.startTime}</em>`
      : "Sem próximas aulas";
    return `<p class="wg-eyebrow">${sf("checkmark", 11, { weight: "bold", color: "var(--success)" })}<span>${count ? "Tudo certo por hoje" : "Sem aulas hoje"}</span></p><span class="grow"></span>
      <h3>${headline}</h3>${when(family !== "small" && item, `<p class="wg-then">${esc([item?.title, item?.room].filter(Boolean).join(" · "))}</p>`)}
      ${when(family === "large" && today.length, `<span class="grow"></span>${iosDayStrip(today, now)}`)}
      ${when(count, `<footer class="wg-ends"><span>${completed(count)}</span><em>${"<i></i>".repeat(Math.min(count, 6))}</em></footer>`)}`;
  }

  const iosSignedOut = (family) => {
    const compact = family === "small";
    return `${iosEyebrow("UNES", false)}<span class="grow"></span><h3>${compact ? "Entre no app" : "Entre para ver sua próxima aula"}</h3><p class="wg-hint">${compact ? "Toque para abrir" : "Toque para abrir o UNES e fazer login"}</p>`;
  };

  function iosWidget(app, family) {
    const status = statusOf(app);
    const calm = status.kind === "dayDone";
    const content = {
      upcoming: () => iosUpcoming[family](status, app.now),
      inClass: () => iosInClass[family](status, app.now),
      dayDone: () => iosDayDone(family, status, app.now),
      signedOut: () => iosSignedOut(family),
    }[status.kind]();
    return `<button class="wg-widget ${family} ${calm ? "calm" : "hero"} ${status.kind}" data-act="widgets.open">${when(!calm, `${ui.mesh("cool")}<i class="wg-scrim"></i>`)}<div>${content}</div></button>`;
  }

  // ---------- iOS · lock screen and watch accessories ----------

  function rectangular(status, now) {
    const { kind, item } = status;
    const lines = (top, name, below) =>
      `<p>${top}</p><strong class="clamp-1">${esc(name)}</strong>${when(below, `<p class="dim">${esc(below)}</p>`)}`;
    if (kind === "upcoming")
      return lines(
        `${sf("clock", 10, { weight: "semibold" })}${inlineClock(item, now)}`,
        item.title,
        [item.startTime, item.room && `Sala ${item.room}`].filter(Boolean).join(" · "),
      );
    if (kind === "inClass")
      return lines(
        '<span class="caps">Agora</span>',
        item.title,
        [`até ${item.endTime}`, item.room].filter(Boolean).join(" · "),
      );
    if (kind === "signedOut") return lines("", "UNES", "Toque para fazer login");
    return lines(
      `${sf("checkmark", 10, { weight: "bold" })}Tudo certo por hoje`,
      item?.title ?? "Sem próximas aulas",
      item && `${untilDay(item, now)} · ${item.startTime}`,
    );
  }

  const whiteRing = (value, size, width, body) =>
    ui.ring(value, size, { width, color: "#fff", track: "rgb(255 255 255 / 28%)", body });

  // The first word of the code, shrunk to fit inside the ring.
  function shortCode({ code }, size) {
    const [word] = code.split(" ");
    const scale = Math.min(1, Math.max(0.6, (size - 16) / textWidth(word, 9, 600, 0)));
    return `<small style="font-size:${(9 * scale).toFixed(1)}px">${esc(word)}</small>`;
  }

  function circular({ kind, item }, now, size = 60) {
    if (kind === "upcoming") {
      const { big, ticking } = clock(item, now);
      return whiteRing(
        (item.start - now) / (60 * MINUTE),
        size,
        size / 11,
        `${shortCode(item, size)}<b>${ticking ? big : item.startTime}</b>`,
      );
    }
    if (kind === "inClass")
      return whiteRing(
        (now - item.start) / (item.end - item.start),
        size,
        size / 11,
        `<small>fim</small><b class="time">${item.endTime}</b>`,
      );
    if (kind === "signedOut") return sf("graduationcap.fill", 18, { weight: "semibold" });
    return `${sf("checkmark", item ? 13 : 18, { weight: "bold" })}${when(item, `<small class="time">${item?.startTime}</small>`)}`;
  }

  const INLINE_WIDTH = 226;
  function inline({ kind, item }, now) {
    if (kind === "signedOut") return "UNES · faça login";
    if (kind === "inClass") return `Em aula · até ${item.endTime}`;
    if (kind === "dayDone")
      return item ? `Livre · ${untilDay(item, now)} ${item.startTime}` : "Sem próximas aulas";
    const at = inlineClock(item, now);
    const options = [
      [item.code, item.room, at].filter(Boolean).join(" · "),
      `${item.code} · ${at}`,
      at,
    ];
    return options.find((text) => textWidth(text, 17, 600, 0) <= INLINE_WIDTH) ?? at;
  }

  // ---------- Android · Próxima aula ----------

  const isoTime = (minutes) =>
    minutes < 60
      ? `${minutes} min`
      : minutes % 60
        ? `${Math.floor(minutes / 60)}h ${minutes % 60}min`
        : `${minutes / 60}h`;

  // The sample the widget draws until the app publishes a schedule.
  const PLACEHOLDER = {
    state: "upcoming",
    code: "CALC II",
    title: "Cálculo Diferencial II",
    teacher: "Adriana Matos",
    room: "MT-14",
    minutes: 72,
    startTime: "10:20",
    endTime: "12:00",
    topic: "Integrais por partes",
    color: "var(--p-teal)",
    bars: [
      ["ALGI", "08:00", "done", "var(--p-coral)"],
      ["CALC", "10:20", "next", "var(--p-teal)"],
      ["LPOO", "14:00", "later", "var(--p-magenta)"],
      ["FIS2", "16:20", "later", "var(--p-plum)"],
    ],
  };
  const HAND_OFF = 30;

  // WidgetSnapshot.renderEntry: in the last half hour of a class the next one takes over.
  function androidEntry(app) {
    if (app.data.widgets.signedOut) return PLACEHOLDER;
    const { now } = app;
    const list = occurrences(app);
    const today = list.filter(({ start }) => isSameDay(start, now));
    const running = today.find(({ start, end }) => start <= now && now < end);
    const upcoming = today.find(({ start }) => start > now);
    const isRunning = running && !(upcoming && minutesUntil(running.end, now) <= HAND_OFF);
    const next = isRunning ? running : (upcoming ?? list.find(({ start }) => start > now));
    const marked = upcoming ?? running;
    return {
      ...next,
      code: next?.code ?? "",
      title: next?.title ?? "",
      room: next?.room ?? "",
      teacher: next?.teacher ?? "",
      startTime: next?.startTime ?? "",
      endTime: next?.endTime ?? "",
      color: next ? disciplineColor(app, next.info) : "var(--p-teal)",
      state: isRunning ? "inClass" : upcoming ? "upcoming" : "dayDone",
      minutes: next ? minutesUntil(isRunning ? next.end : next.start, now) : 0,
      progress: isRunning ? (now - next.start) / (next.end - next.start) : 0,
      done: today.filter(({ end }) => end <= now).length,
      until: next && `${untilDay(next, now)}, ${next.startTime}`,
      bars: today.map((item) => [
        item.code.slice(0, 6),
        item.startTime,
        item.end <= now ? "done" : item === marked || item === running ? "next" : "later",
        disciplineColor(app, item.info),
      ]),
    };
  }

  const shortTitle = (text) => {
    const base = text.split(/ — | – | - |: /)[0];
    return base.length <= 14 ? base : `${base.slice(0, 13)}…`;
  };
  const eyebrowText = ({ state, minutes }) =>
    state === "inClass" ? `agora · termina em ${isoTime(minutes)}` : `em ${isoTime(minutes)}`;
  const androidEyebrow = (text) => `<p class="wg-eyebrow"><i></i><span>${text}</span></p>`;
  const androidTop = (entry) =>
    `<header>${androidEyebrow(eyebrowText(entry))}<time>${entry.startTime} – ${entry.endTime}</time></header>`;
  const androidMeta = ({ room, teacher }, prefix = "") =>
    `<footer>${when(room, `<span>◦ Sala ${room}</span>`)}${when(room && teacher, "<s></s>")}${when(teacher, `<span>◦ ${prefix}${teacher}</span>`)}</footer>`;

  function androidSmall(entry, height) {
    const tall = height >= 200;
    const size = height >= 280 ? 32 : tall ? 28 : 24;
    return `${androidEyebrow(entry.state === "inClass" ? "agora" : eyebrowText(entry))}<b class="wg-code">${entry.code}</b>
      <h3 class="clamp-${tall ? 3 : 2}" style="font-size:${size}px">${esc(tall ? entry.title : shortTitle(entry.title))}</h3>
      ${when(tall && entry.topic, `<p class="wg-topic">“${esc(entry.topic)}”</p>`)}
      <span class="grow"></span><footer class="wg-ends"><span>${entry.startTime}</span><span>${entry.room}</span></footer>`;
  }

  const androidMedium = {
    upcoming: (entry) =>
      `${androidTop(entry)}<b class="wg-code">${entry.code}</b><h3 class="clamp-1">${esc(entry.title)}</h3>${when(entry.topic, `<p class="wg-topic clamp-1">“${esc(entry.topic)}”</p>`)}<span class="grow"></span>${androidMeta(entry)}`,
    inClass: (entry) =>
      `${androidTop(entry)}<b class="wg-code">${entry.code}</b><h3 class="clamp-1">${esc(entry.title)}</h3>${when(entry.room, `<p class="wg-room">${entry.room}</p>`)}<span class="grow"></span><div class="wg-progress"><div><i style="width:${entry.progress * 100}%"></i></div><p><span>${entry.startTime} · iniciada</span><span>${entry.endTime} · final</span></p></div>`,
    dayDone: (entry) =>
      `<p class="wg-eyebrow">◦ TUDO CERTO POR HOJE</p><h3 class="clamp-2">${entry.until ? `Sem aulas até <em>${entry.until}</em>` : "Sem aulas hoje"}</h3>${when(entry.title, `<p class="wg-then clamp-1">${esc(entry.title)}</p>`)}${when(entry.room, `<p class="wg-room">${entry.room}</p>`)}<span class="grow"></span><footer class="wg-ends"><span>${completed(entry.done)}</span><em>${"<i></i>".repeat(Math.min(entry.done, 5))}</em></footer>`,
  };

  const androidStrip = ({ bars }) =>
    when(
      bars.length,
      `<div class="wg-strip"><small>◦ SEU DIA</small><div>${each(bars.slice(0, 5), ([code, time, state, color]) => `<p class="${state}" style="--tint:${color}"><b>${code}</b>${time}</p>`)}</div></div>`,
    );
  const androidLarge = (entry) =>
    `${androidTop(entry)}<b class="wg-code">${entry.code}</b><h3 class="clamp-2">${esc(entry.title)}</h3>${when(entry.topic, `<p class="wg-topic clamp-2">◦ ${esc(entry.topic)}</p>`)}${androidStrip(entry)}<span class="grow"></span>${androidMeta(entry, "Prof. ")}`;

  // Large always shows the next class, so only the medium day-done card is flat.
  function androidWidget(app, family, height) {
    const entry = androidEntry(app);
    const flat = family === "medium" && entry.state === "dayDone";
    const content = {
      small: () => androidSmall(entry, height ?? 196),
      medium: () => androidMedium[entry.state](entry),
      large: () => androidLarge(entry),
    }[family]();
    return `<button class="wg-widget ${family}${flat ? " flat" : ""} ${entry.state}" style="--tint:${entry.color}${height ? `;height:${height}px` : ""}" data-act="widgets.open"><div>${content}</div></button>`;
  }

  // ---------- Home and lock screens ----------

  const widget = (app, family, height) =>
    app.ios ? iosWidget(app, family) : androidWidget(app, family, height);

  const PAGES = ["compact", "large"];
  const PAGE_CONTENT = {
    compact: (app) => widget(app, "small") + widget(app, "medium"),
    large: (app) => widget(app, "large"),
    tall: (app) => widget(app, "small", 230),
    taller: (app) => widget(app, "small", 354),
    loading: () => '<div class="wg-widget medium empty"></div>',
  };

  // Swiping goes between the page with the small and medium widgets and the one with the large.
  function homeScreen(app) {
    const { page } = app.data.widgets;
    const dots = when(
      PAGES.includes(page),
      `<nav class="wg-dots">${each(PAGES, (id) => `<button aria-label="Página" aria-pressed="${id === page}" data-act="widgets.page:${id}"></button>`)}</nav>`,
    );
    return `<div class="wg-os" data-swipe="widgets.swipe">${ui.homeScreen(app, {
      html: PAGE_CONTENT[page](app),
      wallpaper: app.ios ? "rose" : "dusk",
      icons: page === "large" || page === "taller" ? 4 : 8,
    })}${dots}</div>`;
  }

  const GALLERY = [
    ["small", "Pequeno"],
    ["medium", "Médio"],
    ["large", "Grande"],
  ];

  // Where the person picks the widget: its name and description are the app's own copy.
  function iosGallery(app) {
    const { size } = app.data.widgets;
    return `<div class="wg-gallery" data-swipe="widgets.size"><header><button class="glass" data-act="widgets.show" aria-label="Fechar">${sf("xmark", 15, { weight: "semibold" })}</button></header>
      <h2>Próxima aula</h2><p>Contagem para a próxima aula, com sala, professor e o seu dia.</p>
      <div class="wg-preview">${iosWidget(app, GALLERY[size][0])}</div>
      <nav class="wg-dots">${each(GALLERY, ([, label], i) => `<button aria-label="${label}" aria-pressed="${i === size}" data-act="widgets.size:${i}"></button>`)}</nav>
      <button class="wg-add press" data-act="widgets.show">${sf("plus", 16, { weight: "bold" })}Adicionar Widget</button></div>`;
  }
  const androidGallery = (app) =>
    `<div class="wg-gallery"><header><strong>Widgets</strong></header><section><p class="wg-owner"><img src="assets/icon-aurora.png" alt="">UNES</p>
      <div class="wg-preview">${androidWidget(app, "medium")}</div><h2>Próxima aula</h2><p>4 × 2</p><p>A próxima aula do dia, com horário, sala e topo de prioridades.</p><button class="wg-add press" data-act="widgets.show">Adicionar</button></section></div>`;

  function lockWidgets(app) {
    const status = statusOf(app);
    const date = `${weekdayShort(app.now)}. ${app.now.getDate()}`;
    const widgets = `<p class="wg-inline" role="button" tabindex="0" data-act="widgets.open"><span>${date}</span>${esc(inline(status, app.now))}</p>
      <button class="wg-accessory wide" data-act="widgets.open">${rectangular(status, app.now)}</button>
      <button class="wg-accessory round" data-act="widgets.open">${circular(status, app.now)}</button>`;
    return `<div class="wg-lock">${ui.lockScreen(app, { widgets, wallpaper: "cool" })}</div>`;
  }

  // ---------- Notifications ----------

  const discipline = (app, id) => app.sample.discipline(id);
  const byId = (list, id) => list.find((item) => item.id === id);

  // What the message push says: who wrote it and how it starts.
  const messageNote = (app, id) => {
    const message = byId(app.sample.messages, id);
    return {
      title: message.sender,
      text: message.subject ?? message.body.replaceAll(/\s+/g, " "),
      link: `unes://messages/${id}`,
    };
  };
  const evaluationNote = ({ name, grades }, label) => ({
    title: "Avaliação amanhã",
    text: `${grades.find((grade) => grade.label === label).name} — ${name}`,
    link: "unes://classes",
  });

  // Reminders are written by the apps. The server writes every push; the grade ones here use the
  // copy Configurações previews for each privacy level, the rest are sample wording.
  const NOTES = {
    "grade-value": (app) => [
      app.ios
        ? { title: "UNES", text: "Cálculo Diferencial B2 · 8,5", link: "unes://classes" }
        : {
            title: "Cálc. Diferencial B2",
            text: "Nova nota lançada — você tirou 8,5",
            link: "unes://classes",
          },
    ],
    "grade-summary": (app) => [
      app.ios
        ? { title: "UNES", text: "nova nota em Cálc. Diferencial B2", link: "unes://classes" }
        : {
            title: "Nova nota publicada",
            text: "em Cálc. Diferencial B2",
            link: "unes://classes",
          },
    ],
    "grade-discreet": (app) => [
      app.ios
        ? { title: "UNES", text: "uma nota foi publicada", link: "unes://classes" }
        : { title: "UNES", text: "Você tem uma nova notificação", link: "unes://classes" },
    ],
    "grade-changed": (app) => [
      {
        title: "Nota alterada",
        text: `Avaliação I de ${discipline(app, "d3").name} foi corrigida`,
        link: "unes://classes",
      },
    ],
    "grade-date": (app) => [
      {
        title: "Data alterada",
        text: `Avaliação II de ${discipline(app, "d2").name} agora é em 13 de outubro`,
        link: "unes://classes",
      },
    ],
    broadcast: (app) => [messageNote(app, "m1")],
    class: (app) => [messageNote(app, "m2")],
    direct: (app) => [messageNote(app, "m3")],
    late: () => [
      {
        title: "Camila Ribeiro",
        text: "Pessoal, a lista 5 já está no moodle. Entrega na próxima quarta.",
        link: `unes://messages/${LATE_MESSAGE}`,
      },
    ],
    room: (app) => [
      {
        title: "Sala alterada",
        text: `${discipline(app, "d2").name} de hoje, 10:20, vai para a PP-201`,
        link: "unes://schedule",
      },
    ],
    material: () => [
      {
        title: "Material publicado",
        text: "Lista 3 resolvida — pilhas e filas",
        link: "unes://materials/a3",
      },
    ],
    subject: (app) => [
      {
        title: "Assunto da aula",
        text: `${discipline(app, "d2").name}: Integrais por partes`,
        link: "unes://schedule",
      },
    ],
    evaluation: (app) => [evaluationNote(discipline(app, "d2"), "AV2")],
    event: (app) => [
      {
        title: app.ios ? "Lembrete de evento" : "Seu evento está chegando",
        text: byId(app.sample.personalEvents, "p1").title,
        link: "unes://calendar",
      },
    ],
    reauth: () => [
      {
        title: "UNES",
        text: "Sua senha do portal mudou. Entre de novo para continuar recebendo notas e recados.",
        link: "unes://reauth",
      },
    ],
    several: (app) => [
      messageNote(app, "m2"),
      { ...NOTES["grade-summary"](app)[0], time: "há 6 min" },
      { ...NOTES.room(app)[0], time: "há 22 min" },
      { ...NOTES.material()[0], time: "há 1 h" },
    ],
  };
  const LATE_MESSAGE = "m-late";

  function notifications(app, key) {
    const notes = NOTES[key](app);
    const { expanded } = app.data.notifications;
    const stacked = notes.length > 1 && !expanded;
    const card = (note, index) =>
      `<div class="wg-note fade-up" style="--delay:${index * 0.05}s">${ui.notification(app, { ...note, action: stacked ? "notifications.toggle" : `notifications.open:${note.link}` })}</div>`;
    const html = stacked
      ? `<div class="wg-pile" data-count="${notes.length}">${card(notes[0], 0)}<i></i><i></i></div>`
      : `${when(notes.length > 1, `<button class="wg-less" data-act="notifications.toggle">${app.ios ? "Mostrar Menos" : "Recolher"}</button>`)}${each(notes, card)}`;
    return ui.lockScreen(app, { html, wallpaper: app.ios ? "warm" : "dusk" });
  }

  // docs/deeplinks.md: where each `unes://` link lands.
  function follow(app, url) {
    const [host, ...path] = url.replace("unes://", "").split("/");
    if (host === "messages" && path.length) return openMessage(app, path[0]);
    if (host === "materials" && path[0] === "discipline")
      return app.tab("me", ["materials", ["materials.discipline", path[1]]]);
    if (host === "materials") return app.tab("me", ["materials", ["materials.detail", path[0]]]);
    if (host === "calendar") return app.tab("me", ["calendar"]);
    if (host === "reauth") {
      if (app.data.session) app.data.session.passwordChanged = true;
      return app.tab("home").sheet("session.reauth");
    }
    return app.tab({ classes: "disciplines" }[host] ?? host);
  }

  // A push can be tapped before the message is on the phone: the inbox opens, refreshes once and
  // goes on to the message only if it arrived.
  function openMessage(app, id) {
    const message = byId(app.sample.messages, id);
    if (message) {
      message.unread = false;
      return app.tab("messages", [["messages.detail", id]]);
    }
    app.after(1400, () => {
      if (app.offline || app.outcome === "notifications.message-missing") return;
      addLateMessage(app);
      if (app.current.name === "messages") openMessage(app, id);
    });
    return app.tab("messages");
  }
  function addLateMessage(app) {
    const { messages } = app.sample;
    messages.unshift({
      ...byId(messages, "m2"),
      id: LATE_MESSAGE,
      at: "2026-10-01T09:40",
      starred: false,
      body: "Pessoal, a lista 5 já está no moodle. Entrega na próxima quarta.\n\nAbs,\nCamila",
      attachments: [],
    });
  }

  // ---------- Spotlight ----------

  const fold = (text) =>
    text
      .normalize("NFD")
      .replaceAll(/\p{Mn}/gu, "")
      .toLowerCase();
  const shortDate = (date, options) =>
    format.date(date).toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...options });

  // The entities the app indexes, with the titles, subtitles and search terms it gives them.
  function spotlightEntities(app) {
    const { sample } = app;
    const week = sample.week.flatMap((_, day) => sample.classesOn(day));
    const disciplines = sample.disciplines.map((item) => {
      const sessions = week.filter(({ info }) => info.id === item.id);
      const days = [
        ...new Set(sessions.map(({ day }) => weekdayShort(new Date(2026, 9, 5 + day)))),
      ];
      const first = Math.min(...sessions.map((session) => session.start));
      const start = sessions.length && format.time(first);
      const room = sessions.find((session) => session.room)?.room;
      return {
        kind: "Disciplinas",
        title: item.name,
        subtitle: [item.code, ...days, start, room].filter(Boolean).join(" · "),
        terms: `${item.name} ${item.code} ${item.teacher}`,
        act: `shortcuts.discipline:${item.id}`,
      };
    });
    const evaluations = sample.disciplines.flatMap((item) =>
      item.grades
        .filter(({ value, date }) => value == null && date)
        .map(({ name, date }) => ({
          kind: "Avaliações",
          title: `${name} — ${item.name}`,
          subtitle: shortDate(date, { weekday: "short" }),
          terms: `${name} ${item.name}`,
          act: `shortcuts.discipline:${item.id}`,
          date,
        })),
    );
    const lectures = occurrences(app, 7)
      .filter(({ topic }) => topic)
      .map(({ topic, title: name, start, info }) => ({
        kind: "Aulas",
        title: topic,
        subtitle: `${shortDate(start, { weekday: "short" })} · ${name}`,
        terms: topic,
        act: `shortcuts.discipline:${info.id}`,
      }));
    const messages = sample.messages.map((message) => {
      const origin = {
        campus: "Universidade",
        secretariat: "Secretaria Acadêmica",
        discipline: discipline(app, message.discipline)?.name,
      }[message.origin];
      const name = message.subject ?? origin ?? message.sender;
      const date = shortDate(message.at.slice(0, 10), { year: "numeric" });
      const body = message.body.replaceAll(/\s+/g, " ");
      return {
        kind: "Mensagens",
        title: name,
        subtitle: [
          name === message.sender ? null : message.sender,
          date,
          message.subject ? null : body.length > 80 ? `${body.slice(0, 80)}…` : body,
        ]
          .filter(Boolean)
          .join(" · "),
        terms: `${name} ${body}`,
        act: `notifications.open:unes://messages/${message.id}`,
      };
    });
    return [
      ...disciplines,
      ...evaluations.toSorted((a, b) => a.date.localeCompare(b.date)),
      ...lectures,
      ...messages,
    ];
  }

  // The App Shortcuts the system offers for the app, on the tile color it asks for.
  const SHORTCUTS = [
    ["next-class", "Próxima aula", "calendar.badge.clock"],
    ["today", "Aulas de hoje", "list.bullet.rectangle"],
    ["open-tab", "Abrir aba", "arrow.up.forward.app"],
    ["score", "Score", "chart.line.uptrend.xyaxis"],
    ["unread", "Mensagens não lidas", "envelope.badge"],
    ["final-direct", "Prova Final", "flag.checkered"],
    ["discipline-today", "Aula da disciplina", "calendar.badge.clock"],
    ["grades", "Notas", "number.square"],
  ];
  const TABS = [
    ["home", "Hoje"],
    ["schedule", "Horário"],
    ["disciplines", "Turmas"],
    ["messages", "Mensagens"],
    ["me", "Eu"],
  ];

  function spotlight(app) {
    const { query } = app.data.shortcuts;
    const terms = fold(query).split(" ").filter(Boolean);
    const isApp = terms.length > 0 && "unes".startsWith(terms[0]);
    const matches = spotlightEntities(app).filter(
      ({ terms: text }) => terms.length && terms.every((term) => fold(text).includes(term)),
    );
    const kinds = [...new Set(matches.map(({ kind }) => kind))];
    const shortcuts = `<section><h2><img src="assets/icon-aurora.png" alt="">UNES</h2><div class="wg-tiles">${each(SHORTCUTS, ([key, label, icon]) => `<button class="press" data-act="shortcuts.ask:${key}">${sf(icon, 22)}<span>${label}</span></button>`)}</div></section>`;
    const results = each(
      kinds,
      (kind) =>
        `<section><h2>${kind}</h2><div class="wg-hits">${each(matches.filter((match) => match.kind === kind).slice(0, 4), (match) => `<button data-act="${match.act}"><img src="assets/icon-aurora.png" alt=""><span><strong>${esc(match.title)}</strong><small>${esc(match.subtitle)}</small></span></button>`)}</div></section>`,
    );
    return `<div class="wg-spotlight">${ui.mesh("rose")}<div class="scroll">${isApp || !terms.length ? shortcuts : ""}${results}${when(terms.length && !isApp && !matches.length, '<p class="wg-none">Nenhum Resultado</p>')}</div>
      ${ui.searchField(app, { value: query, placeholder: "Buscar", bind: "shortcuts.query", clear: "shortcuts.clear", submit: "none" })}</div>`;
  }

  // ---------- Siri answers ----------

  const listed = (items) => new Intl.ListFormat("pt-BR").format(items);
  const inTenthsUp = (value) => format.decimal(Math.ceil(value * 10 - 1e-9) / 10);

  function sayNext({ kind, item }, now) {
    if (kind === "signedOut") return "Abra o UNES e entre na sua conta para ver seu horário.";
    if (!item) return "Sem aulas por enquanto.";
    if (kind === "inClass")
      return item.room
        ? `Você está em ${item.title} na ${item.room} até ${item.endTime}.`
        : `Você está em ${item.title} até ${item.endTime}.`;
    if (isSameDay(item.start, now))
      return `Sua próxima aula é ${item.title} às ${item.startTime}${item.room ? `, sala ${item.room}` : ""}.`;
    if (isTomorrow(item.start, now))
      return `Sua próxima aula é amanhã: ${item.title} às ${item.startTime}.`;
    return `Sua próxima aula é ${format.day(item.start, "weekday")}: ${item.title} às ${item.startTime}.`;
  }

  const SPOKEN = 3;
  function sayToday(today) {
    if (!today.length) return "Sem aulas hoje.";
    const rest = today.length - SPOKEN;
    const items = today
      .slice(0, SPOKEN)
      .map(({ title: name, startTime }) => `${name} às ${startTime}`);
    if (rest > 0) items.push(rest === 1 ? "e mais uma" : `e mais ${rest}`);
    return today.length === 1
      ? `Você tem uma aula hoje: ${items[0]}.`
      : `Você tem ${today.length} aulas hoje: ${listed(items)}.`;
  }

  function sayDisciplineClass({ kind, item }, info, now) {
    const details = `${item?.room ? `, na sala ${item.room}` : ""}${info.teacher ? `, com ${info.teacher}` : ""}`;
    if (!item)
      return info.teacher
        ? `Não encontrei aulas de ${info.name} nos próximos dias. A disciplina é com ${info.teacher}.`
        : `Não encontrei aulas de ${info.name} nos próximos dias.`;
    if (kind === "inClass")
      return `Você está em aula de ${info.name} até ${item.endTime}${details}.`;
    const day = isSameDay(item.start, now)
      ? "hoje"
      : isTomorrow(item.start, now)
        ? "amanhã"
        : format.day(item.start, "weekday");
    return `Sua próxima aula de ${info.name} é ${day} às ${item.startTime}${details}.`;
  }

  // Where a discipline stands before the Prova Final, with what Siri says and the card it shows.
  function finalVerdict(info) {
    if (!info) return { say: "Não encontrei essa disciplina no semestre atual." };
    const { name } = info;
    const released = info.grades.filter(({ value }) => value != null);
    const pending = info.grades.filter(({ value }) => value == null);
    const sum = released.reduce((total, { value }) => total + value, 0);
    const average = info.final ?? (released.length ? sum / released.length : info.average);
    const averageLine = `média ${format.grade(average)}`;
    if (info.approved)
      return {
        say: `Você já está aprovado em ${name}.`,
        big: format.grade(average),
        caption: "média",
      };
    const needed = info.inFinals ? (5 - 0.6 * average) / 0.4 : null;
    if (info.approved === false || needed > 10)
      return {
        say: `Não é mais possível alcançar a média em ${name}.`,
        big: format.grade(average),
        caption: "média",
      };
    if (needed != null)
      return {
        say: `Você precisa de ${inTenthsUp(needed)} na Prova Final de ${name}.`,
        big: inTenthsUp(needed),
        caption: "precisa na Prova Final",
        support: averageLine,
      };
    if (!released.length) return { say: `Ainda não há notas lançadas em ${name}.` };
    if (!pending.length)
      return {
        say: `Sua média parcial em ${name} é ${format.grade(average)}.`,
        big: format.grade(average),
        caption: "média",
      };
    const target = Math.max(0, (7 * info.grades.length - sum) / pending.length);
    if (target > 10)
      return {
        say: "Não dá mais para fechar direto — o caminho passa pela Prova Final.",
        big: format.grade(average),
        caption: "média",
      };
    const next = pending.find(({ date }) => date);
    const say = `Para fechar sem Prova Final, você precisa de média ${inTenthsUp(target)} nas avaliações restantes.`;
    return {
      say: next
        ? `${say} A próxima avaliação é ${next.name}, em ${format.day(next.date, "long")}.`
        : say,
      big: inTenthsUp(target),
      caption: "média nas restantes",
      support: next
        ? `${averageLine}  ·  ${next.name} · ${next.date.slice(8)}/${next.date.slice(5, 7)}`
        : averageLine,
    };
  }

  const snippetHead = ({ code, name }) =>
    `<b class="wg-code">${code}</b><h3 class="clamp-2">${esc(name)}</h3>`;
  const classCard = (item) =>
    item &&
    `<header><b class="wg-code">${item.code}</b><time>${range(item)}</time></header><h3 class="clamp-2">${esc(item.title)}</h3>${when(item.room, `<p>${sf("mappin.and.ellipse", 11)}Sala ${item.room}</p>`)}${when(item.topic, `<p>${sf("text.alignleft", 11)}${esc(item.topic)}</p>`)}`;
  const dayCard = (today, now) =>
    today.length &&
    `<ul>${each(today, (item) => `<li class="${item.end <= now ? "done" : ""}"><time>${item.startTime}</time><span><strong class="clamp-1">${esc(item.title)}</strong>${when(item.room, `<small>${item.room}</small>`)}</span></li>`)}</ul>`;
  function scoreCard({ value, delta, spark }) {
    const rising = delta >= 0;
    const points = ui.polyline(spark, 96, 32, { inset: 3 });
    const [x, y] = points.split(" ").at(-1).split(",");
    return `<div class="wg-score"><div><small>Score</small><p><b>${format.grade(value)}</b>${when(Math.abs(delta) >= 0.1, `<em class="${rising ? "up" : "down"}">${sf(rising ? "arrow.up" : "arrow.down", 11, { weight: "bold" })}${rising ? "+" : "−"}${format.grade(Math.abs(delta))}</em>`)}</p></div><svg width="96" height="32" viewBox="0 0 96 32"><polyline points="${points}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="3" fill="var(--accent)"/></svg></div>`;
  }
  const relativeDay = (message, now) => {
    const days = -format.daysUntil(message.at.slice(0, 10), now);
    const hours = Math.floor((now - new Date(message.at)) / (60 * MINUTE));
    return days === 0
      ? `há ${hours} ${hours === 1 ? "hora" : "horas"}`
      : days === 1
        ? "ontem"
        : `há ${days} dias`;
  };
  const unreadCard = (messages, now) =>
    `<ul>${each(messages.slice(0, 3), (message) => `<li class="note"><p><strong class="clamp-1">${esc(message.sender)}</strong><small>${relativeDay(message, now)}</small></p><span class="clamp-2">${esc(message.subject ?? message.body)}</span></li>`)}</ul>`;
  const verdictCard = (info, { big, caption, support }) =>
    big &&
    `${snippetHead(info)}<p class="wg-big"><b>${big}</b>${caption}</p>${when(support, `<p>${support}</p>`)}`;
  const gradesCard = (info, average) =>
    `${snippetHead(info)}<dl>${each(info.grades, ({ label, name, value, date }) => `<div><dt>${label}</dt><dd>${esc(name)}</dd>${value == null ? `<small>${date ? `${date.slice(8)}/${date.slice(5, 7)}` : "pendente"}</small>` : `<b>${format.grade(value)}</b>`}</div>`)}</dl><p class="wg-big"><b>${format.grade(average)}</b>${info.approved == null ? "média parcial" : "média final"}</p>`;

  function gradesAnswer(info) {
    const released = info.grades.filter(({ value }) => value != null);
    if (!released.length) return { say: `Ainda não há notas lançadas em ${info.name}.` };
    const items = released
      .slice(0, SPOKEN)
      .map(({ name, value }) => `${format.grade(value)} em ${name}`);
    const average = info.final ?? info.average;
    return {
      say:
        info.approved == null
          ? `Em ${info.name} você tem ${listed(items)}. Média parcial ${format.grade(average)}.`
          : `Em ${info.name} você teve ${listed(items)}. Média final ${format.grade(average)}.`,
      card: gradesCard(info, average),
    };
  }

  // Each question with its phrase, its answer and where tapping the card goes.
  const nextClass = (app) => {
    const status = statusOf(app);
    return { say: sayNext(status, app.now), card: classCard(status.item) };
  };
  const today = (app) => {
    const { kind, today: classes } = statusOf(app);
    return {
      say: kind === "signedOut" ? sayNext({ kind }, app.now) : sayToday(classes),
      card: dayCard(classes, app.now),
    };
  };
  const finalExam = (id) => (app) => {
    const info = discipline(app, id);
    const verdict = finalVerdict(info);
    return { say: verdict.say, card: verdictCard(info, verdict) };
  };
  const disciplineClass = (id) => (app) => {
    const list = occurrences(app).filter(({ info }) => info.id === id);
    const status = classStatus(list, app.now);
    return {
      say: sayDisciplineClass(status, discipline(app, id), app.now),
      card: classCard(status.item),
    };
  };
  const ASKS = {
    "next-class": ["Próxima aula no UNES", nextClass],
    today: ["Aulas de hoje no UNES", today],
    score: [
      "Meu score no UNES",
      ({ sample }) =>
        sample.coefficient
          ? {
              say: `Seu score é ${format.grade(sample.coefficient.value)}.`,
              card: scoreCard(sample.coefficient),
            }
          : { say: "Ainda não há resultados para calcular seu score." },
      "tab:me",
    ],
    unread: [
      "Tenho mensagem nova no UNES",
      ({ sample, now }) => {
        const unread = sample.messages.filter((message) => message.unread);
        return unread.length
          ? {
              say: `Você tem ${unread.length} ${unread.length === 1 ? "mensagem não lida" : "mensagens não lidas"}.`,
              card: unreadCard(unread, now),
            }
          : { say: "Nenhuma mensagem nova." };
      },
      "tab:messages",
    ],
    "final-direct": ["Quanto preciso na final de Cálculo Diferencial II no UNES", finalExam("d2")],
    "final-algorithms": ["Como estou em Algoritmos e Programação II no UNES", finalExam("d1")],
    "final-approved": ["Como estou em Algoritmos e Programação I no UNES", finalExam("p1")],
    "final-lost": ["Como estou em Circuitos Digitais no UNES", finalExam("p2")],
    "final-empty": [
      "Quanto preciso tirar em Programação Orientada a Objetos no UNES",
      finalExam("d4"),
    ],
    "final-stale": ["Como estou em Geometria Analítica no UNES", finalExam("gone")],
    "discipline-today": [
      "Quando é minha aula de Cálculo Diferencial II no UNES",
      disciplineClass("d2"),
    ],
    "discipline-tomorrow": ["Onde é minha aula de Estatística no UNES", disciplineClass("d5")],
    "discipline-weekday": [
      "Qual o professor de Algoritmos e Programação II no UNES",
      disciplineClass("d1"),
    ],
    grades: [
      "Qual minha nota em Física II no UNES",
      (app) => gradesAnswer(discipline(app, "d3")),
      "shortcuts.discipline:d3",
    ],
    "grades-empty": [
      "Minhas notas de Programação Orientada a Objetos no UNES",
      (app) => gradesAnswer(discipline(app, "d4")),
    ],
    "grades-closed": [
      "Quanto tirei em Estatística no UNES",
      (app) => gradesAnswer(discipline(app, "d5")),
    ],
  };

  const tabPicker = () =>
    `<section class="wg-answer"><p>Qual aba?</p><div class="wg-choices">${each(TABS, ([id, label]) => `<button data-act="tab:${id}">${label}</button>`)}</div></section>`;

  function siri(app, key) {
    const [phrase, answer, act = "tab:home"] = ASKS[key] ?? ["Abrir aba no UNES"];
    const { say, card } = answer?.(app) ?? {};
    const panel = answer
      ? `<section class="wg-answer"><p>${esc(say)}</p>${when(card, `<button class="wg-snippet" data-act="${act}">${card}</button>`)}</section>`
      : tabPicker();
    return `<div class="wg-siri">${ui.homeScreen(app, { icons: 16, wallpaper: "rose" })}<div class="wg-asked scale-in"><p>“${esc(phrase)}”</p>${panel}</div><i class="wg-glow"></i><button class="wg-dismiss" data-act="shortcuts.leave" aria-label="Fechar"></button></div>`;
  }

  // ---------- Apple Watch ----------

  const watchPage = (app, { bar, body, backdrop }) =>
    ui.page(app, {
      className: "wg-watch",
      backdrop,
      body: `<header class="wg-bar">${bar}</header>${body}`,
    });
  const watchTime = (app) => `<time>${format.time(minutesOf(app.now))}</time>`;
  const watchBack = (app, name) =>
    `<button data-act="back" aria-label="Voltar">${sf("chevron.left", 14, { weight: "semibold" })}</button><strong>${esc(name)}</strong>${watchTime(app)}`;
  const meshCard = (mesh, body, { wash, act } = {}) =>
    `<${act ? "button" : "div"} class="wg-card"${when(act, ` data-act="${act}"`)}${when(wash, ` style="--wash:${wash}"`)}>${ui.mesh(mesh, { intensity: 0.95 })}<i class="wg-scrim"></i><div>${body}</div></${act ? "button" : "div"}>`;
  const watchSection = (name, extra = "") => `<h4>${name}${extra}</h4>`;
  const MESHES = ["warm", "cool", "sun", "rose", "fresh"];

  // UNESColor.disciplineColor: the plain palette. Text uses the readable one.
  const barColor = ({ color }) => `var(--d${color % 5})`;
  const initialTeacher = (name) => {
    const [first, second] = name.split(" ");
    return second ? `${first[0]}. ${second}` : name;
  };

  function classRow({ time, name, detail, color, act, done, current }) {
    return `<button class="wg-row wg-class${done ? " done" : ""}${current ? " current" : ""}" data-act="${act}"><time>${time}</time><i style="background:${color}"></i><span><strong>${esc(name)}${when(current, "<b>AGORA</b>")}</strong>${when(detail, `<small>${esc(detail)}</small>`)}</span></button>`;
  }

  function watchHero(app, { kind, item }) {
    const { now } = app;
    if (kind === "dayDone")
      return meshCard(
        "fresh",
        `<h3>Tudo certo por hoje</h3>${when(item, `<p class="soft clamp-2">Próxima: ${esc(item?.title ?? "")} · ${item ? weekdayShort(item.start).toUpperCase() : ""} ${item?.startTime}</p>`)}`,
      );
    const place = [item.room && `Sala ${item.room}`, item.teacher && initialTeacher(item.teacher)];
    const foot = when(
      place.some(Boolean),
      `<footer>${sf("mappin.and.ellipse", 10)}${place.filter(Boolean).join(" · ")}</footer>`,
    );
    const eyebrow = (text) => `<p class="wg-eyebrow"><i></i>${text}</p>`;
    const body =
      kind === "inClass"
        ? `${eyebrow("Agora")}<h3 class="clamp-2">${esc(item.title)}</h3><div class="wg-track"><i style="width:${((item.end - now) / (item.end - item.start)) * 100}%"></i></div>${foot}`
        : `${eyebrow(`Próxima aula · ${item.startTime}`)}<div class="wg-main"><div><h3 class="clamp-2">${esc(item.title)}</h3>${when(item.topic, `<p class="soft clamp-2">${esc(item.topic ?? "")}</p>`)}</div><p class="wg-starts"><small>Começa em</small>${minutesUntil(item.start, now) < COUNTDOWN_BAND ? timer(item.start, now) : `<time>${item.startTime}</time>`}</p></div>${foot}`;
    return meshCard("cool", body, { act: `go:watch.discipline:${item.info.id}` });
  }

  const nowLine = (app) =>
    `<div class="wg-now">${format.time(minutesOf(app.now))}<i></i><s></s></div>`;

  function watchDay(app, today) {
    if (!today.length) return '<p class="wg-row wg-plain">Sem aulas hoje</p>';
    const { now } = app;
    const index = today.findIndex(({ start }) => start > now);
    const rows = today.map((item) =>
      classRow({
        time: item.startTime,
        name: item.title,
        detail: item.topic ?? (item.room && `Sala ${item.room}`),
        color: barColor(item.info),
        act: `go:watch.discipline:${item.info.id}`,
        done: now >= item.end,
        current: item.start <= now && now < item.end,
      }),
    );
    rows.splice(index < 0 ? rows.length : index, 0, nowLine(app));
    return rows.join("");
  }

  // Message presentation shared with the phone's inbox.
  const badge = (app, { origin, discipline: id }) =>
    ({
      discipline: discipline(app, id)?.code,
      secretariat: "SEC",
      campus: "UEFS",
      app: "UNES",
    })[origin];
  const KIND = {
    discipline: "Disciplina",
    secretariat: "Secretaria",
    campus: "Universidade",
    app: "App",
    direct: "Pessoal · para você",
  };
  const messageTint = (app, { origin, discipline: id }) =>
    ({
      discipline: id && disciplineColor(app, discipline(app, id)),
      secretariat: "var(--slate)",
      campus: "var(--caution)",
      app: "var(--teal-readable)",
      direct: "var(--coral)",
    })[origin];
  const messageMesh = (app, { origin, discipline: id }) =>
    ({
      discipline: MESHES[(discipline(app, id)?.color ?? 0) % 5],
      secretariat: "cool",
      campus: "sun",
      app: "rose",
      direct: "warm",
    })[origin];
  function messageAge({ at }, now) {
    const minutes = minutesUntil(now, new Date(at));
    const days = -format.daysUntil(at.slice(0, 10), now);
    if (days <= 0)
      return minutes < 1
        ? "agora"
        : minutes < 60
          ? `${minutes} min`
          : `${Math.floor(minutes / 60)}h`;
    if (days === 1) return "ontem";
    return days <= 6 ? `${days} d` : format.day(new Date(at));
  }
  function messageStamp({ at }, now) {
    const days = -format.daysUntil(at.slice(0, 10), now);
    const day = days === 0 ? "Hoje" : days === 1 ? "Ontem" : format.day(new Date(at));
    return `${day} · ${at.slice(11, 16)}`;
  }
  const preview = ({ subject, body }) =>
    `${when(subject, `<b>${esc(subject)}</b> · `)}${esc(body.replaceAll(/\s*\n\s*/g, " "))}`;

  function watchLatest(app, messages) {
    if (!messages.length) return "";
    const [latest] = messages;
    const unread = messages.filter((message) => message.unread).length;
    const code = badge(app, latest);
    return `${watchSection("Recados", when(unread, `<b>${unread}</b>`))}${meshCard(
      messageMesh(app, latest),
      `<p class="wg-sender">${when(latest.unread, "<i></i>")}${when(code, `<b>${code}</b>`)}<strong>${esc(latest.sender)}</strong><time>${messageAge(latest, app.now)}</time></p><p class="wg-text">${preview(latest)}</p>`,
      { wash: messageTint(app, latest), act: `watch.message:${latest.id}` },
    )}<button class="wg-row wg-all" data-act="go:watch.messages">Ver todos${sf("chevron.right", 11, { weight: "semibold" })}</button>`;
  }

  function updatedLabel(app) {
    const minutes = app.data.watch.synced;
    if (minutes < 2) return "Atualizado agora";
    if (minutes < 60) return `Atualizado há ${minutes} min`;
    return minutes < 1440
      ? `Atualizado há ${Math.floor(minutes / 60)}h`
      : `Atualizado há ${Math.floor(minutes / 1440)}d`;
  }

  function watchHome(app) {
    const { phase } = app.data.watch;
    if (phase === "loading")
      return watchPage(app, {
        bar: `<strong>Hoje</strong>${watchTime(app)}`,
        body: `<div class="wg-wait">${ui.activity(app, 24)}</div>`,
      });
    if (phase === "signedOut")
      return watchPage(app, {
        bar: `<strong>Hoje</strong>${watchTime(app)}`,
        body: `<div class="wg-unsynced">${sf("iphone.gen3.radiowaves.left.and.right", 26, { color: "var(--coral)" })}<strong>Sincronize com o iPhone</strong><p>Abra o UNES no iPhone para enviar seus dados para o relógio.</p></div>`,
      });
    const status = classStatus(occurrences(app, 8), app.now);
    return watchPage(app, {
      bar: `<strong>Hoje</strong>${watchTime(app)}<button class="end" data-act="go:watch.week" aria-label="Semana">${sf("calendar", 14)}</button>`,
      body: `${watchHero(app, status)}${watchSection("Seu dia")}${watchDay(app, status.today)}${watchLatest(app, app.sample.messages)}<p class="wg-updated">${updatedLabel(app)}</p>`,
    });
  }

  function watchWeek(app) {
    const monday = addDays(app.now, -mondayFirst(app.now));
    const days = app.sample.week
      .map((_, day) => ({ date: addDays(monday, day), classes: app.sample.classesOn(day) }))
      .filter(({ classes }) => classes.length);
    const body = each(days, ({ date, classes }) => {
      const isToday = isSameDay(date, app.now);
      return `<h4 class="wg-day${isToday ? " today" : ""}">${when(isToday, "<i></i>")}${weekdayShort(date).toUpperCase()} ${date.getDate()}<small>${classes.length} ${classes.length === 1 ? "aula" : "aulas"}</small></h4>${each(classes, ({ info, start, room }) => classRow({ time: format.time(start), name: info.name, detail: room && `Sala ${room}`, color: barColor(info), act: `go:watch.discipline:${info.id}` }))}`;
    });
    return watchPage(app, { bar: watchBack(app, "Semana"), body });
  }

  const scoreColor = (value) =>
    value >= 8.5
      ? "var(--teal)"
      : value >= 7
        ? "var(--ink)"
        : value >= 5
          ? "var(--caution)"
          : "var(--coral)";

  // Released grades show their date; the others how far away they are.
  function gradeDate(date, now) {
    const days = format.daysUntil(date, now);
    if (days <= 0) return format.day(date);
    return days === 1 ? "Amanhã" : `em ${days} dias`;
  }

  function watchGrade({ label, name, value, date }, tint, now) {
    const released = value != null;
    return `<div class="wg-row wg-grade"><b style="--tint:${released ? tint : "var(--ink4)"}">${label}</b><span><strong>${esc(name)}</strong>${when(date, `<small style="color:${released ? "var(--ink4)" : tint}">${date ? gradeDate(date, now) : ""}</small>`)}</span><em style="color:${released ? scoreColor(value) : "var(--ink4)"}">${format.grade(value)}</em></div>`;
  }

  function watchAbsences({ hours, missed }) {
    const allowed = Math.floor(hours / 4);
    const share = missed / allowed;
    const tone =
      share >= 0.75 ? "var(--alert-red)" : share >= 0.5 ? "var(--caution)" : "var(--ink)";
    const segments = Math.min(allowed, 15);
    return `<div class="wg-row wg-absences" style="--tone:${tone}"><p><b>${missed}</b>de ${allowed}<small>${Math.max(0, allowed - missed)} restantes</small></p><div>${each(Array.from({ length: segments }), (_, i) => `<i class="${i < Math.round(share * segments) ? "on" : ""}"></i>`)}</div></div>`;
  }

  function watchDiscipline(app, id) {
    const info = discipline(app, id);
    const released = info.grades.filter(({ value }) => value != null).length;
    const hero = `<div class="wg-partial"><p><small>Média parcial</small><b>${format.grade(info.average)}</b><span>${released}/${info.grades.length} lançadas</span></p>${ui.ring((info.average ?? 0) / 10, 52, { width: 5, color: "#fff", track: "rgb(255 255 255 / 22%)", body: "<small>/10</small>" })}</div>`;
    return watchPage(app, {
      bar: watchBack(app, info.code),
      body: `<div class="wg-name"><strong>${esc(info.name)}</strong><p>${esc(info.teacher)}</p></div>${meshCard(MESHES[info.color % 5], hero, { wash: barColor(info) })}
        ${watchSection("Notas")}${info.grades.length ? each(info.grades, (grade) => watchGrade(grade, disciplineColor(app, info), app.now)) : '<p class="wg-row wg-plain">O professor ainda não cadastrou avaliações.</p>'}
        ${watchSection("Faltas")}${watchAbsences(info)}`,
    });
  }

  function watchMessages(app) {
    const { messages } = app.sample;
    const unread = messages.filter((message) => message.unread).length;
    const summary = unread ? `${unread} ${unread === 1 ? "não lido" : "não lidos"}` : "Tudo em dia";
    const row = (message) => {
      const code = badge(app, message);
      const [file] = message.attachments;
      return `<button class="wg-row wg-message${message.unread ? " unread" : ""}" data-act="watch.message:${message.id}" style="--tint:${messageTint(app, message)}"><i></i><div><p class="wg-sender">${when(message.unread, "<i></i>")}${when(code, `<b>${code}</b>`)}<strong>${esc(message.sender)}</strong><time>${messageAge(message, app.now)}</time></p><p class="wg-text">${preview(message)}</p>${file ? `<p class="wg-file">${sf(file.kind === "link" ? "link" : "paperclip", 10, { weight: "semibold" })}<span>${esc(file.name)}</span></p>` : ""}</div></button>`;
    };
    return watchPage(app, {
      bar: watchBack(app, "Recados"),
      body: messages.length
        ? `<h4 class="wg-unread${unread ? " some" : ""}">${summary}</h4>${each(messages, row)}`
        : '<p class="wg-row wg-plain">Sem recados por enquanto.</p>',
    });
  }

  const FILE_ICON = { link: "link", pdf: "doc.text", video: "play.rectangle", image: "photo" };

  function watchMessage(app, id) {
    const message = byId(app.sample.messages, id);
    if (!message)
      return watchPage(app, {
        bar: watchBack(app, ""),
        body: '<p class="wg-plain">Sem recados por enquanto.</p>',
      });
    const code = badge(app, message);
    const tint = messageTint(app, message);
    const hero = `<p class="wg-kind">${when(code, `<b>${code}</b>`)}${KIND[message.origin]}</p><h3 class="clamp-2">${esc(message.sender)}</h3><p class="wg-stamp">${messageStamp(message, app.now)}</p>`;
    const files = each(
      message.attachments,
      ({ kind, name, url }) =>
        `<button class="wg-attachment" data-act="go:watch.web:${url}"><i>${sf(FILE_ICON[kind] ?? "doc", 12)}</i><span><strong>${esc(name)}</strong><small>${kind === "link" ? new URL(url).host : kind.toUpperCase()}</small></span></button>`,
    );
    return watchPage(app, {
      bar: watchBack(app, code ?? KIND[message.origin]),
      body: `${meshCard(messageMesh(app, message), hero, { wash: tint })}<div class="wg-body" style="--tint:${tint}">${when(message.subject, `<h3>${esc(message.subject)}</h3>`)}<p>${esc(message.body)}</p>${files}</div>`,
    });
  }

  // Attachments open in the watch's own web viewer.
  const watchWeb = (app, url) =>
    watchPage(app, {
      bar: watchBack(app, ""),
      body: `<div class="wg-web">${sf("globe", 24)}<strong>${esc(new URL(url).host)}</strong></div>`,
    });

  // ---------- Apple Watch · complications ----------

  const gauge = (value, label, tint) =>
    `<svg viewBox="0 0 48 48" fill="none" stroke-width="5" stroke-linecap="round" style="color:${tint}"><path d="M10.900 37.100a18.500 18.500 0 1 1 26.200 0" stroke="currentColor" opacity=".3" pathLength="100"/><path d="M10.900 37.100a18.500 18.500 0 1 1 26.200 0" stroke="currentColor" pathLength="100" stroke-dasharray="${value * 100} 200"/></svg><b>${label}</b>`;

  function nextExam(app) {
    const [exam] = app.sample.disciplines
      .flatMap((info) => info.grades.map((grade) => ({ ...grade, info })))
      .filter(({ value, date }) => value == null && date && format.daysUntil(date, app.now) >= 0)
      .toSorted((a, b) => a.date.localeCompare(b.date));
    if (!exam) return null;
    const slot = app.sample
      .classesOn(mondayFirst(format.date(exam.date)))
      .find(({ info }) => info.id === exam.info.id);
    const days = format.daysUntil(exam.date, app.now);
    return {
      days,
      name: `${exam.label} · ${exam.info.name}`,
      when: [
        days < 1 ? "Hoje" : days === 1 ? "em 1 dia" : `em ${days} dias`,
        format.day(exam.date),
        slot && format.time(slot.start),
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }

  // The status complications show dashes until the phone first sends something.
  function complications(app) {
    const synced = app.data.watch.phase === "ready";
    const { coefficient, attendance } = app.sample;
    const exam = synced ? nextExam(app) : null;
    const score = synced ? coefficient : null;
    const percent = synced ? `${attendance.percent}%` : "—";
    const head = (icon, name, tint) =>
      `<p class="caps" style="color:${tint}">${sf(icon, 10, { weight: "semibold" })}${name}</p>`;
    return {
      score: {
        circular: gauge((score?.value ?? 0) / 10, format.grade(score?.value), "var(--amber)"),
        rectangular: `${head("chart.line.uptrend.xyaxis", "Score", "var(--amber)")}<p class="wg-figure"><b>${format.grade(score?.value)}</b>${when(score?.delta, `<em>${sf(score?.delta > 0 ? "arrow.up" : "arrow.down", 10, { weight: "bold" })}${format.grade(Math.abs(score?.delta ?? 0))}</em>`)}</p>`,
        inline: `Score ${format.grade(score?.value)}`,
      },
      exam: {
        circular: exam?.days
          ? `<b class="days">${exam.days}</b><small>d</small>`
          : sf("calendar", 18, { weight: "semibold" }),
        rectangular: `${head("calendar", "Próxima prova", "var(--rose)")}${exam ? `<strong class="clamp-1">${esc(exam.name)}</strong><p class="dim">${exam.when}</p>` : "<strong>Sem provas marcadas</strong>"}`,
        inline: exam ? `${exam.name} · ${exam.when.split(" · ")[0]}` : "Sem provas marcadas",
      },
      attendance: {
        circular: gauge(synced ? attendance.percent / 100 : 0, percent, "var(--teal)"),
        rectangular: `${head("flame", "Frequência", "var(--teal)")}<p class="wg-figure"><b>${percent}</b></p>${when(synced, `<p class="dim">${attendance.remaining} restantes</p>`)}`,
        inline: `Frequência ${percent}`,
      },
    };
  }

  const watchStatus = (app) =>
    app.data.watch.phase === "ready"
      ? classStatus(occurrences(app), app.now)
      : { kind: "signedOut", today: [] };
  const complication = (kind, html) =>
    `<button class="wg-complication ${kind}" data-act="watch.openApp">${html}</button>`;

  // A digital face with one complication of each shape, and an analog one with the corner shape.
  function digitalFace(app) {
    const status = watchStatus(app);
    const { score, exam, attendance } = complications(app);
    const { inlineKind } = app.data.watch;
    const inlineText =
      inlineKind === "class" ? inline(status, app.now) : complications(app)[inlineKind].inline;
    return `<div class="wg-face">${complication("inline", esc(inlineText))}<time>${format.time(minutesOf(app.now))}</time>${complication("rectangular", rectangular(status, app.now))}<div>${each(
      [
        circular(status, app.now, 48),
        score.circular,
        inlineKind === "exam" ? attendance.circular : exam.circular,
        attendance.circular,
      ].slice(0, 3),
      (html) => complication("circular", html),
    )}</div></div>`;
  }
  function analogFace(app) {
    const status = watchStatus(app);
    const minutes = minutesOf(app.now);
    const hand = (angle, length, width) =>
      `<path d="M0 0V-${length}" stroke="#fff" stroke-width="${width}" stroke-linecap="round" transform="rotate(${angle})"/>`;
    return `<div class="wg-face analog"><svg viewBox="-104 -124 208 248">${each(Array.from({ length: 12 }), (_, i) => `<path d="M0 -62V-70" stroke="#fff" stroke-width="${i % 3 ? 2 : 4}" stroke-linecap="round" transform="rotate(${i * 30})"/>`)}${hand(minutes / 2, 32, 6)}${hand(minutes * 6, 54, 5)}<circle r="4" fill="#fff"/>
      <path id="wg-corner-${app.uid}" d="M-87 -13A88 88 0 0 1 -13 -87" fill="none"/><text><textPath href="#wg-corner-${app.uid}" startOffset="50%">${esc(inline(status, app.now))}</textPath></text></svg>${complication("corner", circular(status, app.now, 40))}</div>`;
  }
  const watchFace = (app, face) => (face === "analog" ? analogFace(app) : digitalFace(app));

  function smartStack(app) {
    const { score, exam, attendance } = complications(app);
    const card = (html, mesh = "") =>
      `<button class="wg-stacked${mesh ? " hero" : ""}" data-act="watch.openApp">${mesh}<div>${html}</div></button>`;
    return ui.page(app, {
      className: "wg-watch",
      body: `<header class="wg-bar"><span></span>${watchTime(app)}</header>${card(rectangular(watchStatus(app), app.now), `${ui.mesh("cool", { intensity: 0.9 })}<i class="wg-scrim"></i>`)}${card(score.rectangular)}${card(exam.rectangular)}${card(attendance.rectangular)}`,
    });
  }

  // A mirrored iPhone notification. Tapping it goes to the closest place the watch has.
  function watchNotice(app, key) {
    const { title: name, text } = NOTES[key](app)[0];
    return ui.page(app, {
      className: "wg-watch",
      body: `<div class="wg-notice fade-up"><img src="assets/icon-aurora.png" alt=""><small>UNES</small><button data-act="watch.follow:${key}"><strong>${esc(name)}</strong><p>${esc(text)}</p></button><button class="wg-close" data-act="watch.openApp">Ignorar</button></div>`,
    });
  }

  function followOnWatch(app, key) {
    const { link } = NOTES[key](app)[0];
    app.root("watch.home");
    if (link.startsWith("unes://messages/")) {
      const id = link.split("/").at(-1);
      app.push("watch.messages");
      if (byId(app.sample.messages, id)) return openOnWatch(app, id);
      // Not on the watch yet: the inbox shows while the watch fetches it.
      app.after(1600, () => {
        if (app.offline || app.outcome === "notifications.message-missing") return;
        addLateMessage(app);
        if (app.current.name === "watch.messages") openOnWatch(app, id);
      });
    } else if (link === "unes://schedule") app.push("watch.week");
    else if (link === "unes://classes" && key.startsWith("grade"))
      app.push("watch.discipline", "d2");
  }
  // With data older than this, in minutes, the watch asks the server for its own.
  const WATCH_STALE = 15;
  function refreshWatch(app) {
    const { watch } = app.data;
    if (watch.synced < WATCH_STALE || app.offline) return;
    app.after(1600, () => {
      watch.synced = 0;
    });
  }
  function openOnWatch(app, id) {
    byId(app.sample.messages, id).unread = false;
    app.push("watch.message", id);
  }

  // ---------- States ----------

  const at = (time, change) => (app) => {
    if (time) app.setNow(time);
    change?.(app);
  };
  const onHome = (page, time, change) => (app) => {
    app.root("os.widgets");
    app.data.widgets.page = page;
    at(time, change)(app);
  };
  const onLock = (time, change) => (app) => {
    app.root("os.lock-widgets");
    at(time, change)(app);
  };
  const noClasses = (app) => {
    app.sample.week = app.sample.week.map(() => []);
  };
  const signedOut = (app) => {
    app.data.widgets.signedOut = true;
  };
  const note = (key, time, change) => (app) => {
    app.root("os.notifications", key);
    at(time, change)(app);
  };
  const readAll = (app) => {
    for (const message of app.sample.messages) message.unread = false;
  };
  // A question to Siri; `key` picks it from ASKS when the state id says more than that.
  const ask = (id, label, key = id, change) => ({
    id: `shortcuts.siri-${id}`,
    label,
    only: "ios",
    run(app) {
      app.root("os.siri", key);
      change?.(app);
    },
  });
  const search = (id, label, query) => ({
    id: `shortcuts.search-${id}`,
    label,
    only: "ios",
    run(app) {
      app.root("os.spotlight").showKeyboard();
      app.data.shortcuts.query = query;
    },
  });
  // watchOS is always dark.
  const watch = (path, change) => (app) => {
    app.theme = "dark";
    app.root("watch.home");
    for (const [name, arg] of path) app.push(name, arg);
    change?.(app);
  };
  const face = (screen, arg, change) => (app) => {
    app.theme = "dark";
    app.root(screen, arg);
    change?.(app);
  };
  const phase = (value) => (app) => {
    app.data.watch.phase = value;
  };

  const TIMES = {
    later: "2026-10-01T12:30",
    first: "2026-10-01T10:50",
    handOver: "2026-10-01T11:40",
    last: "2026-10-01T17:30",
    done: "2026-10-01T18:10",
    friday: "2026-10-02T12:10",
    saturday: "2026-10-03T10:00",
    noRoom: "2026-10-06T15:10",
  };

  // The same moments on every widget size.
  const moments = (prefix, run, notes = {}) =>
    [
      ["upcoming", "Next class in 39 minutes"],
      ["later", "Next class later today", TIMES.later],
      ["in-class", "In class", TIMES.first],
      ["hand-over", "Class ending, the next one takes over", TIMES.handOver],
      ["last-class", "In the last class of the day", TIMES.last],
      ["day-done", "Day done, classes tomorrow", TIMES.done],
      ["weekend-ahead", "Day done, classes on Monday", TIMES.friday],
      ["day-off", "No classes today", TIMES.saturday],
      ["no-room", "Class without a room", TIMES.noRoom],
      ["nothing-ahead", "No classes left", undefined, noClasses],
      ["signed-out", "Signed out, or before the first sync", undefined, signedOut],
    ].map(([id, label, time, change]) => ({
      id: `${prefix}-${id}`,
      label,
      note: notes[id],
      run: run(time, change),
    }));
  const only = (platform, states) => states.map((state) => ({ ...state, only: platform }));
  const watchOnly = (states) =>
    states.map((state) => (state.heading ? state : { ...state, only: "ios", device: "watch" }));
  const ANDROID_NOTES = {
    "nothing-ahead":
      "Android's small and large widgets have no design for this and come out blank.",
    "signed-out": "Until the app publishes a schedule, Android draws this sample class.",
  };

  const setGrades = (id, values, changes) => (app) => {
    const info = discipline(app, id);
    info.grades = info.grades.map((grade, i) => ({ ...grade, value: values[i] ?? null }));
    Object.assign(info, changes);
  };

  feature("widgets", {
    data: () => ({ page: "compact", size: 1, signedOut: false }),
    screens: {
      "os.widgets": { ios: homeScreen, android: homeScreen, statusBar: "light" },
      "os.widget-gallery": { ios: iosGallery, android: androidGallery },
      "os.lock-widgets": { ios: lockWidgets, statusBar: "light" },
    },
    actions: {
      open(app) {
        app.tab("home");
      },
      page(app, page) {
        app.data.widgets.page = page;
      },
      swipe(app, _, { dir }) {
        const { page } = app.data.widgets;
        if (PAGES.includes(page)) app.data.widgets.page = dir === "left" ? "large" : "compact";
      },
      size(app, index, { dir } = {}) {
        const { widgets } = app.data;
        const next = index == null ? widgets.size + (dir === "left" ? 1 : -1) : Number(index);
        widgets.size = Math.min(GALLERY.length - 1, Math.max(0, next));
      },
      show(app) {
        app.data.widgets.page = app.data.widgets.size === 2 ? "large" : "compact";
        app.root("os.widgets");
      },
    },
    catalog: [
      {
        group: "Beyond the app",
        id: "widgets",
        title: "Widgets",
        icon: "app-window",
        states: [
          { heading: "Small and medium" },
          ...moments(
            "widgets.home",
            (time, change) => onHome("compact", time, change),
            ANDROID_NOTES,
          ),
          { heading: "Large" },
          ...moments(
            "widgets.large",
            (time, change) => onHome("large", time, change),
            ANDROID_NOTES,
          ),
          { heading: "Lock screen" },
          ...only(
            "ios",
            moments("widgets.lock", onLock).map((state) => ({
              ...state,
              note: "Android has no lock screen widget.",
            })),
          ),
          { heading: "Resized" },
          {
            id: "widgets.small-tall",
            label: "Small, stretched taller",
            only: "android",
            note: "iOS widgets have fixed sizes.",
            run: onHome("tall"),
          },
          {
            id: "widgets.small-tallest",
            label: "Small, stretched all the way",
            only: "android",
            note: "iOS widgets have fixed sizes.",
            run: onHome("taller"),
          },
          { heading: "Adding it" },
          {
            id: "widgets.gallery",
            label: "Choosing the widget",
            run: (app) => app.root("os.widget-gallery"),
          },
          {
            id: "widgets.loading",
            label: "Just added, not drawn yet",
            only: "android",
            note: "iOS shows its own placeholder.",
            run: onHome("loading"),
          },
        ],
      },
    ],
  });

  feature("watch", {
    // phase: loading | signedOut | ready · synced: minutes since the last update
    data: () => ({ phase: "ready", synced: 0, inlineKind: "class" }),
    screens: {
      "watch.home": { ios: watchHome },
      "watch.week": { ios: watchWeek },
      "watch.discipline": { ios: watchDiscipline },
      "watch.messages": { ios: watchMessages },
      "watch.message": { ios: watchMessage },
      "watch.web": { ios: watchWeb },
      "watch.face": { ios: watchFace },
      "watch.stack": { ios: smartStack },
      "watch.notice": { ios: watchNotice },
    },
    actions: {
      message: openOnWatch,
      openApp(app) {
        app.root("watch.home");
        refreshWatch(app);
      },
      follow: followOnWatch,
    },
    catalog: [
      {
        group: "Beyond the app",
        id: "watch",
        title: "Apple Watch",
        icon: "watch",
        states: watchOnly([
          { heading: "Today" },
          { id: "watch.today", label: "Next class in 39 minutes", run: watch([]) },
          {
            id: "watch.today-later",
            label: "Next class later today",
            run: watch([], at(TIMES.later)),
          },
          { id: "watch.today-in-class", label: "In class", run: watch([], at(TIMES.first)) },
          {
            id: "watch.today-done",
            label: "Day done, classes tomorrow",
            run: watch([], at(TIMES.done)),
          },
          { id: "watch.today-free", label: "No classes today", run: watch([], at(TIMES.saturday)) },
          {
            id: "watch.today-nothing",
            label: "No classes left, no messages",
            run: watch([], (app) => {
              noClasses(app);
              app.sample.messages = [];
            }),
          },
          {
            id: "watch.today-read",
            label: "Everything read",
            run: watch([], readAll),
          },
          {
            id: "watch.today-stale",
            label: "Not updated for two days",
            note: "The watch updates by itself, without the iPhone, when it opens with data older than 15 minutes. Offline, this stays.",
            run: watch([], (app) => {
              app.data.watch.synced = 2 * 1440;
            }),
          },
          {
            id: "watch.not-synced",
            label: "Nothing from the iPhone yet",
            run: watch([], phase("signedOut")),
          },
          { id: "watch.loading", label: "Opening", run: watch([], phase("loading")) },
          { heading: "Week" },
          { id: "watch.week", label: "The whole week", run: watch([["watch.week"]]) },
          { heading: "Discipline" },
          {
            id: "watch.discipline",
            label: "First grade out, absences fine",
            run: watch([["watch.discipline", "d1"]]),
          },
          {
            id: "watch.discipline-mixed",
            label: "A high and a middling grade",
            run: watch([["watch.discipline", "d3"]]),
          },
          {
            id: "watch.discipline-low",
            label: "Low grade, exam tomorrow",
            run: watch([["watch.discipline", "d2"]], (app) => {
              app.setNow("2026-10-12T09:41");
              setGrades("d2", [3.9], { average: 3.9 })(app);
            }),
          },
          {
            id: "watch.discipline-no-average",
            label: "No grade out, absences past half",
            run: watch([["watch.discipline", "d4"]]),
          },
          {
            id: "watch.discipline-critical",
            label: "Absences almost used up",
            run: watch([["watch.discipline", "d5"]], (app) => {
              discipline(app, "d5").missed = 13;
            }),
          },
          {
            id: "watch.discipline-no-grades",
            label: "No evaluations registered",
            run: watch([["watch.discipline", "d4"]], (app) => {
              discipline(app, "d4").grades = [];
            }),
          },
          { heading: "Messages" },
          { id: "watch.messages", label: "Unread messages", run: watch([["watch.messages"]]) },
          {
            id: "watch.messages-read",
            label: "All read",
            run: watch([["watch.messages"]], readAll),
          },
          {
            id: "watch.messages-empty",
            label: "No messages",
            run: watch([["watch.messages"]], (app) => {
              app.sample.messages = [];
            }),
          },
          {
            id: "watch.message-discipline",
            label: "From a teacher, with files",
            run: watch([["watch.messages"], ["watch.message", "m5"]]),
          },
          {
            id: "watch.message-campus",
            label: "From the university",
            run: watch([["watch.messages"], ["watch.message", "m1"]]),
          },
          {
            id: "watch.message-direct",
            label: "Personal",
            run: watch([["watch.messages"], ["watch.message", "m3"]]),
          },
          {
            id: "watch.message-app",
            label: "From the app, with an image",
            run: watch([["watch.messages"], ["watch.message", "m4"]]),
          },
          {
            id: "watch.message-secretariat",
            label: "From the academic office",
            run: watch([["watch.messages"], ["watch.message", "m6"]]),
          },
          { heading: "Notifications from the iPhone" },
          {
            id: "watch.notification-message",
            label: "Message, opens it",
            run: face("watch.notice", "class"),
          },
          {
            id: "watch.notification-late",
            label: "Message the watch does not have yet",
            note: "The inbox opens first and moves on to the message once the watch has fetched it.",
            run: face("watch.notice", "late"),
          },
          {
            id: "watch.notification-grade",
            label: "Grade, opens the discipline",
            run: face("watch.notice", "grade-summary"),
          },
          {
            id: "watch.notification-schedule",
            label: "Room changed, opens the week",
            run: face("watch.notice", "room"),
          },
          { heading: "Complications" },
          { id: "watch.face", label: "Next class", run: face("watch.face", "digital") },
          {
            id: "watch.face-in-class",
            label: "In class",
            run: face("watch.face", "digital", at(TIMES.first)),
          },
          {
            id: "watch.face-day-done",
            label: "Day done",
            run: face("watch.face", "digital", at(TIMES.done)),
          },
          {
            id: "watch.face-exam",
            label: "Next exam on the top line",
            run: face("watch.face", "digital", (app) => {
              app.data.watch.inlineKind = "exam";
            }),
          },
          {
            id: "watch.face-attendance",
            label: "Attendance on the top line",
            run: face("watch.face", "digital", (app) => {
              app.data.watch.inlineKind = "attendance";
            }),
          },
          {
            id: "watch.face-score",
            label: "Score on the top line, no exam ahead",
            run: face("watch.face", "digital", (app) => {
              app.data.watch.inlineKind = "score";
              for (const info of app.sample.disciplines) info.grades = [];
            }),
          },
          {
            id: "watch.face-empty",
            label: "Nothing from the iPhone yet",
            run: face("watch.face", "digital", phase("signedOut")),
          },
          {
            id: "watch.face-corner",
            label: "In the corner of an analog face",
            run: face("watch.face", "analog"),
          },
          { heading: "Smart Stack" },
          { id: "watch.stack", label: "All four widgets", run: face("watch.stack") },
          {
            id: "watch.stack-no-exam",
            label: "No exam ahead, score going down",
            run: face("watch.stack", undefined, (app) => {
              app.sample.coefficient.delta = -0.4;
              for (const info of app.sample.disciplines) info.grades = [];
            }),
          },
          {
            id: "watch.stack-empty",
            label: "Nothing from the iPhone yet",
            run: face("watch.stack", undefined, phase("signedOut")),
          },
        ]),
      },
    ],
  });

  const SERVER_COPY = "The server writes this text; the wording here is a sample.";
  feature("notifications", {
    data: () => ({ expanded: false }),
    screens: {
      "os.notifications": { ios: notifications, android: notifications, statusBar: "light" },
    },
    actions: {
      open: follow,
      toggle(app) {
        app.data.notifications.expanded = !app.data.notifications.expanded;
      },
    },
    outcomes: [["notifications.message-missing", "Notifications: the message never arrives"]],
    catalog: [
      {
        group: "Beyond the app",
        id: "notifications",
        title: "Notificações",
        icon: "bell",
        states: [
          { heading: "Grades" },
          {
            id: "notifications.grade-value",
            label: "Grade out, showing the value",
            note: "Configurações decides how much of a grade the lock screen shows.",
            run: note("grade-value"),
          },
          {
            id: "notifications.grade-summary",
            label: "Grade out, without the value",
            run: note("grade-summary"),
          },
          {
            id: "notifications.grade-discreet",
            label: "Grade out, discreet",
            run: note("grade-discreet"),
          },
          {
            id: "notifications.grade-changed",
            label: "Grade corrected",
            note: SERVER_COPY,
            run: note("grade-changed"),
          },
          {
            id: "notifications.grade-date",
            label: "Evaluation date changed",
            note: SERVER_COPY,
            run: note("grade-date"),
          },
          { heading: "Messages" },
          {
            id: "notifications.message-university",
            label: "From the university",
            note: SERVER_COPY,
            run: note("broadcast"),
          },
          {
            id: "notifications.message-class",
            label: "To the class",
            note: SERVER_COPY,
            run: note("class"),
          },
          {
            id: "notifications.message-direct",
            label: "Personal",
            note: SERVER_COPY,
            run: note("direct"),
          },
          {
            id: "notifications.message-after-refresh",
            label: "Message the phone does not have yet",
            note: "Tapping it opens the inbox, which refreshes and moves on to the message if it arrived.",
            run: note("late"),
          },
          { heading: "Classes" },
          {
            id: "notifications.class-room",
            label: "Room changed",
            note: SERVER_COPY,
            run: note("room"),
          },
          {
            id: "notifications.class-material",
            label: "Material published",
            note: SERVER_COPY,
            run: note("material"),
          },
          {
            id: "notifications.class-subject",
            label: "Subject of the class changed",
            note: SERVER_COPY,
            run: note("subject"),
          },
          { heading: "Reminders" },
          {
            id: "notifications.reminder-evaluation",
            label: "Evaluation tomorrow",
            note: "The app schedules it on the phone, at 20:00 the day before.",
            run: note("evaluation", "2026-10-12T20:00"),
          },
          {
            id: "notifications.reminder-event",
            label: "Personal event coming up",
            note: "At 20:00, one day, three days or a week before, as chosen in the event.",
            run: note("event", "2026-10-03T20:00"),
          },
          { heading: "Account" },
          {
            id: "notifications.reauth",
            label: "Portal password no longer works",
            note: SERVER_COPY,
            run: note("reauth"),
          },
          { heading: "Several" },
          { id: "notifications.stacked", label: "Stacked", run: note("several") },
          {
            id: "notifications.expanded",
            label: "Stack opened",
            run: note("several", undefined, (app) => {
              app.data.notifications.expanded = true;
            }),
          },
        ],
      },
    ],
  });

  feature("shortcuts", {
    data: () => ({ query: "" }),
    screens: {
      "os.spotlight": { ios: spotlight, statusBar: "light" },
      "os.siri": { ios: siri, statusBar: "light" },
    },
    actions: {
      ask(app, key) {
        app.root("os.siri", key);
      },
      leave(app) {
        app.root("os.spotlight");
      },
      clear(app) {
        app.data.shortcuts.query = "";
      },
      discipline(app, id) {
        app.tab("disciplines", [["discipline", id]]);
      },
    },
    catalog: [
      {
        group: "Beyond the app",
        id: "shortcuts",
        title: "Busca e Siri",
        icon: "link",
        states: [
          { heading: "Spotlight" },
          search("app", "App shortcuts", "unes"),
          search("discipline", "A discipline by its name", "física"),
          search("teacher", "A discipline by its teacher", "rafael"),
          search("evaluation", "An evaluation", "avaliação ii"),
          search("lecture", "The subject of a class", "herança"),
          search("message", "Words inside a message", "gabarito"),
          search("none", "Nothing found", "astronomia"),
          { heading: "Siri: classes" },
          ask("open-tab", "Open a tab"),
          ask("next-class", "Next class, today"),
          ask("next-class-now", "In class now", "next-class", at(TIMES.first)),
          ask("next-class-tomorrow", "Next class, tomorrow", "next-class", at(TIMES.done)),
          ask("next-class-weekday", "Next class, on Monday", "next-class", at(TIMES.friday)),
          ask("next-class-no-room", "Next class, no room", "next-class", at(TIMES.noRoom)),
          ask("next-class-none", "No classes left", "next-class", noClasses),
          ask("next-class-signed-out", "Signed out", "next-class", signedOut),
          {
            ...ask("today", "Classes of today"),
            note: "With more than three classes the app itself says “e e mais uma”.",
          },
          ask("today-one", "One class today", "today", (app) => {
            app.sample.week[3] = app.sample.week[3].slice(1, 2);
          }),
          ask("today-none", "No classes today", "today", at(TIMES.saturday)),
          { heading: "Siri: score and messages" },
          ask("score", "Score"),
          ask("score-none", "Nothing to average yet", "score", (app) => {
            app.sample.coefficient = null;
          }),
          ask("unread", "Unread messages"),
          ask("unread-none", "Everything read", "unread", readAll),
          { heading: "Siri: one discipline" },
          ask("discipline-today", "Class today"),
          ask("discipline-now", "In that class now", "discipline-today", at(TIMES.first)),
          ask("discipline-tomorrow", "Class tomorrow"),
          ask("discipline-weekday", "Class another day"),
          ask("discipline-none", "No classes ahead", "discipline-today", noClasses),
          ask("grades", "Grades"),
          ask(
            "grades-closed",
            "Grades, discipline finished",
            "grades-closed",
            setGrades("d5", [9.1, 8.7], { approved: true, final: 8.9 }),
          ),
          ask("grades-empty", "No grades yet"),
          { heading: "Siri: the final exam" },
          ask("final-direct", "Can still pass without it"),
          ask("final-undated", "Same, next evaluation without a date", "final-direct", (app) => {
            for (const grade of discipline(app, "d2").grades) grade.date = null;
          }),
          ask("final-path", "Only through it", "final-algorithms", setGrades("d1", [0.4])),
          ask(
            "final-needed",
            "In the final exam",
            "final-algorithms",
            setGrades("d1", [6.1, 5.2, 6.1], { inFinals: true }),
          ),
          ask("final-approved", "Already passed"),
          ask("final-lost", "Out of reach"),
          ask(
            "final-partial",
            "All grades out, no verdict yet",
            "final-algorithms",
            setGrades("d1", [8.3, 7.9, 8.8]),
          ),
          ask("final-empty", "No grades yet"),
          ask("final-stale", "Discipline not in this semester"),
        ],
      },
    ],
  });
})();
