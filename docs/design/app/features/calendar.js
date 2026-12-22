// Calendário: the academic calendar plus the student's own events.
// iOS: Features/Calendar · Android: ui/feature/calendar and reminders/PersonalEvent*
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, attr, sf, md, format } = ui;

  // ---------- Days ----------
  // A day is an ISO stamp ("2026-10-01") and a month its first seven letters, so both compare as text.

  const pad = (value) => `${value}`.padStart(2, "0");
  const stamp = (date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const today = (app) => stamp(app.now);
  const monthOf = (day) => day.slice(0, 7);

  function addDays(day, count) {
    const date = format.date(day);
    date.setDate(date.getDate() + count);
    return stamp(date);
  }

  function addMonths(month, count) {
    const date = format.date(`${month}-01`);
    date.setMonth(date.getMonth() + count);
    return monthOf(stamp(date));
  }

  const daysBetween = (from, to) => Math.round((format.date(to) - format.date(from)) / 86_400_000);

  const inPortuguese = (day, options) => format.date(day).toLocaleDateString("pt-BR", options);
  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const plural = (count, one, other) => `${count} ${count === 1 ? one : other}`;

  const dayNumber = (day) => day.slice(8);
  const weekday = (day) => inPortuguese(day, { weekday: "short" }).replace(".", "");
  const shortMonth = (day) => inPortuguese(day, { month: "short" }).replace(".", "");
  const monthName = (month) => capitalize(inPortuguese(`${month}-01`, { month: "long" }));
  // "17 abr"
  const shortDate = (day) => `${dayNumber(day)} ${shortMonth(day)}`;
  // "1 de out. de 2026", as both date pickers write it.
  const mediumDate = (day) =>
    inPortuguese(day, { day: "numeric", month: "short", year: "numeric" });
  // "13 – 20 abr" within a month, "27 abr – 03 mai" across two.
  function dateRange({ start, end }) {
    if (!end) return shortDate(start);
    if (monthOf(start) === monthOf(end)) return `${dayNumber(start)} – ${shortDate(end)}`;
    return `${shortDate(start)} – ${shortDate(end)}`;
  }

  // The days of a month in Sunday-first weeks, with null for the blanks around them.
  function monthCells(month) {
    const first = `${month}-01`;
    const blanks = format.date(first).getDay();
    const length = daysBetween(first, `${addMonths(month, 1)}-01`);
    const weeks = Math.ceil((blanks + length) / 7);
    return Array.from({ length: weeks * 7 }, (_, index) =>
      index < blanks || index >= blanks + length ? null : `${month}-${pad(index - blanks + 1)}`,
    );
  }

  // ---------- Events ----------

  const CATEGORY = {
    deadline: { label: "Prazo", ios: "clock", android: "Filled.Schedule", mesh: "rose" },
    exam: { label: "Avaliação", ios: "doc.text", android: "Filled.Description", mesh: "cool" },
    holiday: { label: "Feriado", ios: "sun.max", android: "Filled.WbSunny", mesh: "warm" },
    task: { label: "Entrega", ios: "checkmark.square", android: "Filled.CheckBox", mesh: "rose" },
    study: { label: "Estudo", ios: "book", android: "Filled.MenuBook", mesh: "cool" },
    life: { label: "Pessoal", ios: "star", android: "Filled.Star", mesh: "rose" },
  };
  const SCOPE = {
    general: "Geral",
    faculty: "Universidade",
    course: "Curso",
    class: "Turma",
    campus: "Campus",
    unknown: "—",
  };
  // [id, segment copy, detail sheet copy]
  const REMINDERS = [
    ["none", "Nenhum", "Nenhum"],
    ["dayBefore", "1 dia", "1 dia antes"],
    ["threeDays", "3 dias", "3 dias antes"],
    ["week", "1 semana", "1 semana antes"],
  ];

  const tint = (category) => `--tint:var(--cal-${category})`;
  const categoryIcon = (app, category, size, options) =>
    ui.icon(app, CATEGORY[category], size, options);

  const fromAcademic = (event) => ({
    ...event,
    title: event.summary.replace(" — Estudante", ""),
    category: event.closed ? "holiday" : event.origin === "manual" ? "deadline" : "exam",
  });
  // The student's own entries carry no scope; the sources give them "general".
  const fromPersonal = (event) => ({
    id: event.id,
    title: event.title,
    start: event.start,
    end: event.end,
    category: event.category,
    scope: "general",
    personal: event,
  });

  // iOS fetches the university's dates on every visit; Android always has its saved copy.
  function feedOf(app) {
    const { feed } = app.data.calendar;
    if (app.android) return "loaded";
    if (feed !== "auto") return feed;
    return app.offline || app.outcome === "calendar.load-error" ? "failed" : "loaded";
  }

  const personalEvents = (app) => app.sample.personalEvents.map(fromPersonal);

  function allEvents(app) {
    const academic = feedOf(app) === "loaded" ? app.sample.events.map(fromAcademic) : [];
    const key = (event) => `${event.start} ${event.title}`;
    return [...academic, ...personalEvents(app)].toSorted((a, b) => (key(a) < key(b) ? -1 : 1));
  }

  // Looks past the feed: a sheet that is open keeps its event when the phone goes offline.
  const findEvent = (app, id) =>
    [...app.sample.events.map(fromAcademic), ...personalEvents(app)].find(
      (event) => event.id === id,
    );
  const disciplineOf = (app, event) => app.sample.discipline(event.personal?.discipline);
  const lastDay = (event) => event.end ?? event.start;
  const isDone = (event) => Boolean(event.personal?.completed);
  const occursOn = (day) => (event) => event.start <= day && day <= lastDay(event);

  function statusOf(app, event) {
    if (lastDay(event) < today(app)) return "past";
    return event.start > today(app) ? "future" : "active";
  }

  function matches({ category, scope }) {
    const inScope = (event) =>
      scope === "all" ||
      (scope === "personal" ? event.personal : !event.personal && event.scope === scope);
    return (event) => (category === "all" || event.category === category) && inScope(event);
  }

  // What the hero shows: the open event that closes first, else the next one. A running holiday
  // and a finished task never headline.
  function nextUp(app, events) {
    const open = events.filter((event) => !isDone(event));
    const active = open.filter((event) => !event.closed && statusOf(app, event) === "active");
    if (active.length)
      return active.reduce((best, event) => (lastDay(event) < lastDay(best) ? event : best));
    return open.find((event) => statusOf(app, event) === "future");
  }

  // The countdown as a sentence and as a big number with its tail. The apps differ in the tail
  // and in how they say a range's last days.
  function countdown(app, event) {
    const toStart = daysBetween(today(app), event.start);
    const toEnd = daysBetween(today(app), lastDay(event));
    const parts = (phrase, number, tail = "") => ({ phrase, number, tail });
    if (toStart === 0) return parts("hoje", "hoje");
    if (toStart === 1) return parts("amanhã", "amanhã");
    if (toStart > 1) return parts(`em ${toStart} dias`, toStart, "dias");
    if (toEnd < 0) {
      const phrase = `há ${plural(-toStart, "dia", "dias")}`;
      if (app.ios) return parts(phrase, -toStart, toStart === -1 ? "dia atrás" : "dias atrás");
      if (event.end && toStart === -1) return parts(phrase, 1, "restante");
      return parts(phrase, -toStart, "atrás");
    }
    if (app.ios) {
      if (toEnd === 0) return parts("termina hoje", "hoje", "último dia");
      if (toEnd === 1) return parts("termina amanhã", 1, "dia restante");
      return parts(`termina em ${toEnd} dias`, toEnd, "dias restantes");
    }
    const phrase = toEnd === 0 ? "termina hoje" : `termina em ${plural(toEnd, "dia", "dias")}`;
    // Android counts a range that began yesterday as one day from closing.
    return toStart === -1 ? parts(phrase, 1, "restante") : parts(phrase, toEnd, "restantes");
  }

  function groupByMonth(events) {
    const months = Map.groupBy(events, (event) => monthOf(event.start));
    return [...months]
      .map(([month, list]) => ({ month, events: list }))
      .toSorted((a, b) => (a.month < b.month ? -1 : 1));
  }

  const selectedDay = (app) => app.data.calendar.selected ?? today(app);
  const shownMonth = (app) => app.data.calendar.month ?? monthOf(selectedDay(app));

  // ---------- Pieces both apps share ----------

  // Share of a running range already behind us, or null.
  function elapsed(app, event) {
    if (!event.end || statusOf(app, event) !== "active") return null;
    const share =
      (daysBetween(event.start, today(app)) + 1) / (daysBetween(event.start, event.end) + 1);
    const percent = app.ios
      ? new Intl.NumberFormat("pt-BR", { style: "percent", roundingMode: "halfEven" }).format(share)
      : `${Math.floor(share * 100)}%`;
    return { share, percent };
  }

  function hero(app, event) {
    const active = statusOf(app, event) === "active";
    const { number, tail } = countdown(app, event);
    const progress = elapsed(app, event);
    const mesh = app.ios
      ? ui.mesh(CATEGORY[event.category].mesh)
      : ui.mesh("warm", { intensity: 1.05 });
    return `<div class="cal-hero-box fade-up" data-key="hero" style="--delay:.1s">
      <button class="cal-hero press" data-act="calendar.open:${event.id}" style="${tint(event.category)}">${mesh}<i class="cal-veil"></i>
        <div class="cal-hero-top"><i class="cal-halo${active ? " live" : ""}"></i><span>${active ? "Acontecendo agora" : "Próxima ação"}</span><time>${dateRange(event)}</time></div>
        <span class="cal-hero-chip"><i>${categoryIcon(app, event.category, app.ios ? 11 : 14, { weight: "semibold" })}</i>${CATEGORY[event.category].label} · ${SCOPE[event.scope]}</span>
        <strong>${esc(event.title)}</strong>
        <div class="cal-hero-count${`${number}`.length > 3 ? " word" : ""}"><b>${number}</b>${when(tail, `<span>${tail}</span>`)}</div>
        ${
          progress
            ? `<div class="cal-progress"><i style="width:${progress.share * 100}%"></i></div><p><span>${progress.percent} decorrido</span><span>termina ${shortDate(event.end)}</span></p>`
            : ""
        }</button></div>`;
  }

  const CATEGORY_FILTERS = [
    ["all", "Tudo"],
    ["deadline", "Prazos"],
    ["exam", "Provas"],
    ["task", "Entregas"],
    ["study", "Estudo"],
    ["holiday", "Feriados"],
  ];
  const SCOPE_FILTERS = [
    ["all", "Todos"],
    ["personal", "Meus"],
    ["general", "Geral"],
    ["faculty", "Universidade"],
    ["course", "Curso"],
    ["class", "Turma"],
  ];

  const filters = ({ category, scope }) =>
    `<div class="cal-segments fade-up" style="--delay:.18s"><div class="hscroll">${each(
      CATEGORY_FILTERS,
      ([id, label]) =>
        `<button aria-pressed="${id === category}" data-act="calendar.category:${id}">${when(id !== "all", `<i style="background:var(--cal-${id})"></i>`)}${label}</button>`,
    )}</div></div>
    <div class="cal-scopes hscroll fade-up" style="--delay:.24s">${each(
      SCOPE_FILTERS,
      ([id, label]) =>
        `<button aria-pressed="${id === scope}" data-act="calendar.scope:${id}">${label}</button>`,
    )}</div>`;

  // What follows the category on a row: the class code, "meu" or the scope.
  function provenance(app, event) {
    const discipline = disciplineOf(app, event);
    if (discipline) return `<em>${esc(discipline.code)}</em>`;
    return `<small>· ${event.personal ? "meu" : SCOPE[event.scope]}</small>`;
  }

  const tile = (app, event, size) =>
    `<i class="cal-tile${event.personal ? " mine" : ""}">${categoryIcon(app, event.category, size)}</i>`;

  function row(app, event, { date = true } = {}) {
    const status = statusOf(app, event);
    const done = isDone(event);
    const open = app.ios && status === "active" && !event.closed && !done;
    const doneLabel = app.ios ? `${sf("checkmark.circle.fill", 11.5)}Concluída` : "Concluída";
    const range = event.end ? `–${dayNumber(event.end)}` : "";
    const symbol = event.personal
      ? { ios: "pencil", android: "Filled.Edit" }
      : { ios: "chevron.right", android: "Filled.ChevronRight" };
    return `<button class="cal-row press${status === "past" || done ? " faded" : ""}${done ? " done" : ""}${status === "active" ? " active" : ""}" data-key="${event.id}" data-act="calendar.open:${event.id}"${attr("data-hold", event.personal && `calendar.rowMenu:${event.id}`)} style="${tint(event.category)}">
      ${when(date, `<div class="cal-date"><b>${dayNumber(event.start)}</b><small>${weekday(event.start)}${range}</small></div>`)}
      ${tile(app, event, app.ios ? 16 : 19)}
      <div class="cal-text"><header><span>${CATEGORY[event.category].label}</span>${provenance(app, event)}${when(open, '<u><i class="cal-pulse"></i>aberto</u>')}</header>
        <strong class="clamp-2">${esc(event.title)}</strong>
        <p>${done ? doneLabel : countdown(app, event).phrase}</p></div>
      ${ui.icon(app, symbol, app.ios ? 12 : 18, { weight: "semibold", className: "cal-go" })}</button>`;
  }

  // Up to three marks under a day: a dot for the university's dates, a ring for the student's own.
  function dayMarks(events, day) {
    const marks = events
      .filter(occursOn(day))
      .map((event) => `${event.category}${event.personal ? " mine" : ""}`);
    return `<span class="cal-marks">${each([...new Set(marks)].slice(0, 3), (mark) => `<i class="${mark}" style="${tint(mark.split(" ")[0])}"></i>`)}</span>`;
  }

  function monthHeader(app, { month, events }) {
    const current = month === monthOf(today(app));
    return `<h2${current ? ' class="current"' : ""}>${monthName(month)}<small>${month.slice(0, 4)} · ${plural(events.length, "evento", "eventos")}</small></h2>`;
  }

  // The months ahead with their events; empty when nothing matches.
  const agenda = (app, events) =>
    each(
      groupByMonth(events.filter((event) => statusOf(app, event) !== "past")),
      (group) =>
        `<section class="cal-month" data-key="${group.month}">${monthHeader(app, group)}${each(group.events, (event) => row(app, event))}</section>`,
    );

  const addOnDay = (app, day) =>
    `<button class="cal-add-day press" data-act="calendar.add:${day}">${ui.icon(app, { ios: "plus", android: "Filled.Add" }, app.ios ? 13 : 18, { weight: "semibold" })}Adicionar evento neste dia</button>`;

  // The heading and the events of the day picked in the month view.
  function dayEvents(app, events, options) {
    const day = selectedDay(app);
    const list = events.filter(occursOn(day));
    return `<h3 class="cal-picked">${day === today(app) ? "Hoje" : format.day(day, "long")}<small>${weekday(day)}</small></h3>
      ${list.length ? `<div class="cal-list">${each(list, (event) => row(app, event, options))}</div>` : addOnDay(app, day)}`;
  }

  // The body of the page, faded in on arrival and cross-faded when the view changes.
  const bodySection = ({ view, switched }, html) =>
    `<div class="${switched ? "cal-swap" : "fade-up"}" data-key="${view}" style="--delay:.32s">${html}</div>`;

  const subtitle = (count) =>
    count
      ? `Prazos da UEFS + ${plural(count, "evento seu", "eventos seus")}`
      : "Prazos, provas e feriados da UEFS";

  const durationOf = (event) => {
    const days = daysBetween(event.start, lastDay(event)) + 1;
    return days === 1 ? "Dia único" : `${days} dias`;
  };

  // The four cells of the detail sheet. The student's own events trade scope and situation for
  // the class and the reminder.
  function metaCells(app, event) {
    const { personal } = event;
    const situation = {
      active: "Em andamento",
      past: "Encerrado",
      future: capitalize(countdown(app, event).phrase),
    }[statusOf(app, event)];
    const cells = [
      ["Quando", dateRange(event)],
      ["Duração", durationOf(event)],
      ...(personal
        ? [
            ["Turma", disciplineOf(app, event)?.code ?? "Nenhuma"],
            ["Lembrete", REMINDERS.find(([id]) => id === personal.reminder)[2]],
          ]
        : [
            ["Âmbito", SCOPE[event.scope]],
            ["Situação", situation],
          ]),
    ];
    return `<dl class="cal-meta">${each(cells, ([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`)}</dl>`;
  }

  // The parts of the detail sheet between its header and its buttons.
  function eventDetails(app, event) {
    const { number, tail } = countdown(app, event);
    const { personal } = event;
    const discipline = disciplineOf(app, event);
    return `<div class="cal-strip"><b>${number}</b>${when(tail, `<span>${tail}</span>`)}<time>${dateRange(event)}</time></div>
      ${metaCells(app, event)}
      ${personal?.notes ? `<div class="cal-note">${when(app.ios, sf("text.alignleft", 12))}<p>${esc(personal.notes)}</p></div>` : ""}
      ${discipline ? `<div class="cal-class"><i></i>${esc(discipline.name)}</div>` : ""}
      ${when(event.fixed, `<div class="cal-fixed">${ui.icon(app, { ios: "repeat", android: "Filled.PushPin" }, app.ios ? 11 : 15, { weight: "semibold" })}Data fixa · repete todo ano</div>`)}`;
  }

  // ---------- iOS ----------

  function iosEmpty(personalScope) {
    if (!personalScope)
      return `<div class="cal-empty"><i>${sf("clock", 22)}</i><strong>Nada por aqui</strong><p>Nenhum evento com esse filtro.</p></div>`;
    return `<div class="cal-empty"><i>${sf("calendar.badge.plus", 22)}</i><strong>Nenhum evento seu</strong><p>Adicione entregas, sessões de estudo e compromissos — eles entram na mesma linha do tempo da UEFS.</p><button class="press" data-act="calendar.add">${sf("plus", 14, { weight: "semibold" })}Criar evento</button></div>`;
  }

  const INITIALS = ["D", "S", "T", "Q", "Q", "S", "S"];
  const WEEKDAYS = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];

  // The month and year wheels behind the system calendar's title.
  function monthWheel(month, act) {
    const offsets = [-2, -1, 0, 1, 2];
    const column = (step, label) =>
      `<div>${each(offsets, (offset) => {
        const value = addMonths(month, offset * step);
        return `<button data-far="${Math.abs(offset)}"${act("month", value)}>${label(value)}</button>`;
      })}</div>`;
    return `<div class="cal-wheel">${column(1, (value) => monthName(value).toLowerCase())}${column(12, (value) => value.slice(0, 4))}</div>`;
  }

  // The system's month calendar (UICalendarView, and the popover of a compact DatePicker).
  // `act(kind, argument)` returns the attributes that run "month", "day" or "wheel".
  function systemMonth(app, { month, selected, wheel, act, marks, min }) {
    const cell = (day) => {
      if (!day) return "<span></span>";
      const state = `${day === selected ? " selected" : ""}${day === today(app) ? " today" : ""}`;
      return `<button class="cal-day${state}"${act("day", day)}${min && day < min ? " disabled" : ""}><b>${Number(dayNumber(day))}</b>${marks?.(day) ?? ""}</button>`;
    };
    return `<div class="cal-system"><header><button class="${wheel ? "open" : ""}"${act("wheel")}>${monthName(month)} de ${month.slice(0, 4)}${sf("chevron.right", 12, { weight: "bold" })}</button>${when(
      !wheel,
      `<button aria-label="Mês anterior"${act("month", addMonths(month, -1))}>${sf("chevron.left", 17, { weight: "semibold" })}</button><button aria-label="Próximo mês"${act("month", addMonths(month, 1))}>${sf("chevron.right", 17, { weight: "semibold" })}</button>`,
    )}</header>${
      wheel
        ? monthWheel(month, act)
        : `<div class="cal-weekdays">${each(WEEKDAYS, (day) => `<span>${day}</span>`)}</div><div class="cal-days">${each(monthCells(month), cell)}</div>`
    }</div>`;
  }

  const GRID_ACTIONS = { month: "calendar.month", day: "calendar.select", wheel: "calendar.wheel" };

  function iosGrid(app, events) {
    const act = (kind, argument) =>
      ui.act(`${GRID_ACTIONS[kind]}${argument ? `:${argument}` : ""}`);
    return `<div class="cal-grid"><div class="cal-month-card" data-swipe="calendar.swipe">${systemMonth(
      app,
      {
        month: shownMonth(app),
        selected: selectedDay(app),
        wheel: app.data.calendar.wheel,
        act,
        marks: (day) => dayMarks(events, day),
      },
    )}</div>${dayEvents(app, events)}</div>`;
  }

  function syncLabel(minutes) {
    const ago =
      minutes < 2
        ? "agora"
        : minutes < 60
          ? `há ${minutes} min`
          : minutes < 1440
            ? `há ${Math.floor(minutes / 60)}h`
            : `há ${Math.floor(minutes / 1440)}d`;
    return `Sincronizado com o SAGRES · ${ago}`;
  }

  const iosFeedError = (app) =>
    `<div class="cal-banner">${ui.banner(app, { tone: "warn", title: "Não deu para carregar as datas da UEFS", text: "Seus eventos pessoais continuam aqui.", actionLabel: "Tentar novamente", action: "calendar.retry" })}</div>`;

  function iosBody(app, events) {
    const { view, scope } = app.data.calendar;
    const feed = feedOf(app);
    if (feed === "loading")
      return `<div class="cal-loading">${ui.spinner(24, { color: "var(--accent)", track: "var(--line)" })}</div>`;
    const list =
      view === "month"
        ? iosGrid(app, events)
        : agenda(app, events) || iosEmpty(scope === "personal");
    return when(feed === "failed", iosFeedError(app)) + list;
  }

  function iosCalendar(app) {
    const data = app.data.calendar;
    const events = allEvents(app).filter(matches(data));
    const next = nextUp(app, events);
    const mine = personalEvents(app).filter((event) => statusOf(app, event) !== "past").length;
    const agendaShown = data.view === "agenda";
    return ui.page(app, {
      className: "cal-page",
      title: "Calendário",
      back: true,
      trailing: [
        `<button class="nav-item cal-view" data-act="calendar.view:${agendaShown ? "month" : "agenda"}" aria-label="${agendaShown ? "Ver mês" : "Ver agenda"}">${sf(agendaShown ? "calendar" : "list.bullet", 15, { weight: "semibold" })}</button>`,
        `<button class="nav-item cal-add" data-act="calendar.addHere" aria-label="Novo evento"><i>${sf("plus", 14, { weight: "bold" })}</i></button>`,
      ],
      backdrop: `<div class="cal-wash">${ui.mesh("rose", { intensity: 0.55 })}</div>`,
      body: `<div class="cal-body"><header class="cal-title fade-up" style="--delay:.02s"><h1>Calendário</h1><p>${subtitle(mine)}</p></header>
        ${next ? hero(app, next) : ""}${filters(data)}
        ${bodySection(data, iosBody(app, events))}
        ${when(feedOf(app) === "loaded", `<p class="cal-synced fade-up" style="--delay:.4s">${syncLabel(data.syncedMinutes)}</p>`)}</div>`,
    });
  }

  function iosEvent(app, id) {
    const event = findEvent(app, id);
    const { personal } = event;
    const done = isDone(event);
    const label = disciplineOf(app, event)?.code ?? (personal ? "meu" : SCOPE[event.scope]);
    const actions = personal
      ? `<button class="cal-done press" data-act="calendar.toggleDone:${id}">${sf(done ? "arrow.uturn.backward.circle" : "checkmark.circle", 14, { weight: "semibold" })}${done ? "Marcar como pendente" : "Marcar como concluída"}</button>
        <div class="cal-pair"><button class="cal-fill press" data-act="calendar.edit:${id}">${sf("pencil", 14, { weight: "semibold" })}Editar</button><button class="cal-trash press" data-act="calendar.askDelete:${id}" aria-label="Excluir">${sf("trash", 16, { weight: "semibold" })}</button></div>`
      : `<button class="cal-fill press" data-act="calendar.export:${id}">${sf("calendar.badge.plus", 14, { weight: "semibold" })}Adicionar ao Calendário</button>`;
    return `<div class="scroll" data-at-end="calendar.expand"><div class="cal-sheet" style="${tint(event.category)}">
      <header><i class="cal-tile">${categoryIcon(app, event.category, 19)}</i><div><small>${CATEGORY[event.category].label} · ${label}</small><strong>${esc(event.title)}</strong></div><button data-act="close" aria-label="Fechar">${sf("xmark", 11, { weight: "semibold" })}</button></header>
      ${eventDetails(app, event)}<div class="cal-actions">${actions}</div></div></div>`;
  }

  // ---------- Composer ----------

  const KINDS = [
    ["task", "Entrega"],
    ["exam", "Prova"],
    ["study", "Estudo"],
    ["life", "Pessoal"],
  ];
  const PLACEHOLDER = {
    title: "Entrega do relatório de Física",
    notes: "Sala, link, o que levar…",
  };
  const PRIVACY = "Eventos criados por você ficam só neste aparelho.";

  const canSave = ({ title, save }) => save !== "saving" && title.trim() !== "";

  const kindPicker = (app, { category }) =>
    `<div class="cal-kinds">${each(KINDS, ([id, label]) => `<button aria-pressed="${id === category}" data-act="calendar.kind:${id}" style="${tint(id)}">${categoryIcon(app, id, app.ios ? 17 : 19)}${label}</button>`)}</div>`;

  const textField = (field, value) =>
    `<textarea rows="1" class="cal-input" data-bind="calendar.composer.${field}" placeholder="${PLACEHOLDER[field]}" aria-label="${PLACEHOLDER[field]}">${esc(value)}</textarea>`;

  const formGroup = (label, html) =>
    `<section class="cal-group"><h4>${label}</h4><div>${html}</div></section>`;

  const formRow = (app, names, color, label, control) =>
    `<div class="cal-form-row"><i style="background:${color}">${ui.icon(app, names, app.ios ? 13 : 15)}</i><span>${label}</span>${control}</div>`;

  const datePill = (app, target, day) =>
    `<button class="cal-pill" data-act="calendar.openDate:${target}">${app.ios ? mediumDate(day) : shortDate(day)}</button>`;

  function whenRows(app, { start, end }) {
    const rows = app.ios
      ? [
          ["calendar", "var(--coral)"],
          ["clock", "var(--tangerine)"],
          ["arrow.right", "var(--magenta)"],
        ]
      : [
          ["Filled.CalendarMonth", "var(--status-bad)"],
          ["Filled.Schedule", "var(--status-warn)"],
          ["Filled.Schedule", "var(--p-magenta)"],
        ];
    const line = (index, label, control) => {
      const [name, color] = rows[index];
      return formRow(app, { ios: name, android: name }, color, label, control);
    };
    const range = ui.toggle(app, end, "calendar.period", {
      label: "Período",
      color: app.ios ? "var(--accent)" : undefined,
    });
    return `${line(0, "Data", datePill(app, "start", start))}${line(1, "Período", range)}${end ? line(2, "Termina", datePill(app, "end", end)) : ""}`;
  }

  function disciplinePicker(app, { discipline }) {
    const { disciplines } = app.sample;
    if (!disciplines.length)
      return `<p class="cal-hint alone">Nenhuma turma sincronizada neste semestre.</p>`;
    const chip = (item) =>
      `<button aria-pressed="${discipline === item.id}" aria-label="${esc(item.name)}" data-act="calendar.discipline:${item.id}" style="--tint:${ui.disciplineColor(app, item)}"><i></i>${item.code}</button>`;
    return `<div class="cal-classes"><div><button class="none" aria-pressed="${!discipline}" data-act="calendar.discipline">Nenhuma</button>${each(disciplines, chip)}</div><p class="cal-hint">A turma vira uma etiqueta no evento.</p></div>`;
  }

  const reminderPicker = (app, { reminder }) =>
    `<div class="cal-reminders">${ui.segmented(
      app,
      REMINDERS.map(([id, label]) => ({ id, label })),
      reminder,
      "calendar.reminder",
    )}</div>`;

  // The form between the title bar and the end of the sheet; the apps only differ in its look.
  function composerForm(app, draft) {
    const titleIcon = categoryIcon(app, draft.category, 17);
    return `<div class="cal-title-card" style="${tint(draft.category)}"><i>${titleIcon}</i>${textField("title", draft.title)}</div>
      ${kindPicker(app, draft)}
      ${formGroup("Quando", whenRows(app, draft))}
      ${formGroup("Vincular a uma turma", disciplinePicker(app, draft))}
      ${formGroup("Lembrete", reminderPicker(app, draft))}
      ${formGroup("Observações", `<div class="cal-notes"><i>${ui.icon(app, { ios: "text.alignleft", android: "Filled.Notes" }, app.ios ? 13 : 15)}</i>${textField("notes", draft.notes)}</div>`)}
      ${when(draft.id, `<button class="cal-delete press" data-act="dialog:calendar.delete:${draft.id}">${ui.icon(app, { ios: "trash", android: "Filled.Delete" }, app.ios ? 14 : 18, { weight: "semibold" })}Excluir evento</button>`)}
      <p class="cal-privacy">${PRIVACY}</p>`;
  }

  function iosComposer(app) {
    const draft = app.data.calendar.composer;
    const ready = canSave(draft);
    const failed = ui.banner(app, {
      tone: "danger",
      title: "Não deu para salvar o evento",
      text: "O que você preencheu continua aqui. Tente novamente.",
    });
    return `${ui.sheetBar(app, {
      title: draft.id ? "Editar evento" : "Novo evento",
      leading: { text: "Cancelar", act: "close", color: "var(--ink3)" },
      trailing: {
        text: draft.id ? "Salvar" : "Adicionar",
        act: "calendar.save",
        color: ready ? "var(--accent)" : "var(--ink4)",
        disabled: !ready,
      },
    })}<div class="scroll"><div class="cal-form">${when(draft.save === "failed", `<div class="cal-failed">${failed}</div>`)}${composerForm(app, draft)}</div></div>`;
  }

  // ---------- Android ----------

  function androidHeader({ view }) {
    const toggle = (id, name, label) =>
      `<button class="cal-icon" aria-pressed="${view === id}" data-act="calendar.view:${id}" aria-label="${label}">${md(`${view === id ? "Filled" : "Outlined"}.${name}`, 22)}</button>`;
    return `<div class="cal-bar"><button class="cal-icon" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><span></span>${toggle("agenda", "ViewAgenda", "Ver agenda")}${toggle("month", "CalendarMonth", "Ver grade mensal")}<button class="cal-icon add" data-act="calendar.addHere" aria-label="Novo evento">${md("Filled.Add", 20)}</button></div>`;
  }

  const androidEmpty = (personalScope) =>
    personalScope
      ? `<div class="cal-empty mine"><strong>Nenhum evento seu</strong><p>Adicione entregas, sessões de estudo e compromissos — eles entram na mesma linha do tempo da UEFS.</p><button data-act="calendar.add">Criar evento</button></div>`
      : `<p class="cal-empty">Nada por aqui com esses filtros.</p>`;

  function androidGrid(app, events) {
    const month = shownMonth(app);
    const selected = selectedDay(app);
    const pager = (step, name, label) =>
      `<button data-act="calendar.month:${addMonths(month, step)}" aria-label="${label}">${md(`Filled.${name}`, 20)}</button>`;
    const cell = (day) =>
      day
        ? `<button class="cal-day${day === selected ? " selected" : ""}${day === today(app) ? " today" : ""}" data-act="calendar.select:${day}"><b>${Number(dayNumber(day))}</b>${dayMarks(events, day)}</button>`
        : "<span></span>";
    return `<div class="cal-grid"><div class="cal-month-card"><header><strong>${monthName(month)} ${month.slice(0, 4)}</strong>${pager(-1, "ChevronLeft", "Mês anterior")}${pager(1, "ChevronRight", "Próximo mês")}</header><div class="cal-weekdays">${each(INITIALS, (day) => `<span>${day}</span>`)}</div><div class="cal-days">${each(monthCells(month), cell)}</div></div>${dayEvents(app, events, { date: false })}</div>`;
  }

  function androidCalendar(app) {
    const data = app.data.calendar;
    const events = allEvents(app).filter(matches(data));
    const next = nextUp(app, events);
    const list =
      data.view === "month"
        ? androidGrid(app, events)
        : agenda(app, events) || androidEmpty(data.scope === "personal");
    return ui.page(app, {
      className: "cal-page",
      header: androidHeader(data),
      body: `<header class="cal-title"><h1>Calendário</h1><p>${subtitle(app.sample.personalEvents.length)}</p></header>
        ${next ? hero(app, next) : ""}${filters(data)}
        ${bodySection(data, list)}
        <p class="cal-synced fade-up" style="--delay:.44s">Sincronizado com o SAGRES</p>`,
    });
  }

  function androidEvent(app, id) {
    const event = findEvent(app, id);
    const done = isDone(event);
    const actions = event.personal
      ? `<button class="cal-done${done ? " reopen" : ""}" data-act="calendar.toggleDone:${id}">${md(done ? "Filled.Undo" : "Filled.CheckCircle", 18)}${done ? "Marcar como pendente" : "Marcar como concluída"}</button>
        <div class="cal-pair"><button class="cal-edit" data-act="calendar.edit:${id}">${md("Filled.Edit", 18)}Editar</button><button class="cal-trash" data-act="calendar.askDelete:${id}" aria-label="Excluir">${md("Filled.Delete", 20)}</button></div>`
      : `<button class="cal-fill" data-act="calendar.export:${id}">${md("Filled.Event", 20)}Adicionar ao calendário</button>`;
    return `<div class="scroll"><div class="cal-sheet" style="${tint(event.category)}">
      <header>${tile(app, event, 22)}<div><small>${CATEGORY[event.category].label} · ${SCOPE[event.scope]}</small><strong>${esc(event.title)}</strong></div><button data-act="close" aria-label="Fechar">${md("Filled.Close", 20)}</button></header>
      ${eventDetails(app, event)}<div class="cal-actions">${actions}</div></div></div>`;
  }

  function androidComposer(app) {
    const draft = app.data.calendar.composer;
    return `<div class="scroll"><div class="cal-form"><header class="cal-form-bar"><button data-act="close">Cancelar</button><strong>${draft.id ? "Editar evento" : "Novo evento"}</strong><button class="save" data-act="calendar.save"${when(!canSave(draft), " disabled")}>${draft.id ? "Salvar" : "Adicionar"}</button></header>${composerForm(app, draft)}</div></div>`;
  }

  // ---------- Date pickers ----------

  const PICKER_ACTIONS = {
    month: "calendar.pickerMonth",
    day: "calendar.pickDay",
    wheel: "calendar.pickerMode:wheel",
  };

  // The first day "Termina" may take.
  const firstEnd = ({ start }) => addDays(start, 1);

  function iosDatePicker(app, target) {
    const { picker, composer } = app.data.calendar;
    return {
      className: "cal-popover",
      buttons: [],
      html: systemMonth(app, {
        month: picker.month,
        selected: composer[target],
        wheel: picker.mode === "wheel",
        min: target === "end" ? firstEnd(composer) : undefined,
        act: (kind, argument) =>
          `${ui.act(`${PICKER_ACTIONS[kind]}${argument ? `:${argument}` : ""}`)} data-stay`,
      }),
    };
  }

  // Material's DatePickerDialog: a calendar, a list of years or a text field.
  function androidDatePicker(app) {
    const { month, value, mode, text } = app.data.calendar.picker;
    const typing = mode === "text";
    const stay = (action) => `${ui.act(action)} data-stay`;
    const cell = (day) =>
      day
        ? `<button class="${day === value ? "selected" : ""}${day === today(app) ? " today" : ""}"${stay(`calendar.pickDay:${day}`)}>${Number(dayNumber(day))}</button>`
        : "<span></span>";
    const years = Array.from({ length: 15 }, (_, index) => `${2020 + index}`);
    const calendar = `<div class="cal-m3-nav"><button${stay("calendar.pickerMode:years")}>${inPortuguese(`${month}-01`, { month: "long", year: "numeric" })}${md("Filled.ArrowDropDown", 18)}</button>${when(
      mode === "days",
      `<button aria-label="Mudar para o mês anterior"${stay(`calendar.pickerMonth:${addMonths(month, -1)}`)}>${md("Filled.ChevronLeft", 24)}</button><button aria-label="Mudar para o próximo mês"${stay(`calendar.pickerMonth:${addMonths(month, 1)}`)}>${md("Filled.ChevronRight", 24)}</button>`,
    )}</div>${
      mode === "years"
        ? `<div class="cal-m3-years">${each(years, (year) => `<button class="${month.startsWith(year) ? "selected" : ""}"${stay(`calendar.pickYear:${year}`)}>${year}</button>`)}</div>`
        : `<div class="cal-m3-days">${each(INITIALS, (day) => `<i>${day}</i>`)}${each(monthCells(month), cell)}</div>`
    }`;
    const field = `<label class="cal-m3-field"><small>Data</small><input data-keyboard="number" inputmode="numeric" value="${esc(text)}" placeholder="DD/MM/AAAA" data-input="calendar.typeDate"></label>`;
    return {
      className: "cal-m3",
      html: `<p>Selecionar data</p><header><strong>${value ? mediumDate(value) : typing ? "Data informada" : "Data selecionada"}</strong><button aria-label="${typing ? "Usar o modo de entrada na agenda" : "Usar o modo de entrada de texto"}"${stay(`calendar.pickerMode:${typing ? "days" : "text"}`)}>${md(typing ? "Filled.CalendarMonth" : "Filled.Edit", 24)}</button></header><hr>${typing ? field : calendar}`,
      buttons: [{ label: "Cancelar" }, { label: "Salvar", act: "calendar.confirmDate" }],
    };
  }

  // ---------- Reminder ----------

  // The local notification at 20h, the chosen number of days before the event.
  function reminder(app, id) {
    const event = app.sample.personalEvents.find((item) => item.id === id);
    return ui.lockScreen(app, {
      wallpaper: "dusk",
      html: event
        ? ui.notification(app, {
            title: app.ios ? "Lembrete de evento" : "Seu evento está chegando",
            text: event.title,
            action: "calendar.fromReminder",
          })
        : "",
    });
  }

  // ---------- Behaviour ----------

  const blankDraft = (day) => ({
    id: null,
    title: "",
    start: day,
    end: null,
    category: "task",
    discipline: null,
    reminder: "dayBefore",
    notes: "",
    save: "idle",
  });

  function openComposer(app, draft) {
    app.data.calendar.composer = draft;
    app.sheet("calendar.composer");
  }

  function compose(app, day) {
    openComposer(app, blankDraft(day ?? today(app)));
    // Only iOS puts the cursor in the title of a new event.
    if (app.ios) app.after(420, () => app.el.querySelector(".cal-title-card textarea")?.focus());
  }

  // The detail sheet leaves before anything opens over the calendar; iOS waits for it to go.
  function leaveSheet(app, next) {
    if (!app.sheetStack.length) return next();
    app.closeSheets();
    if (app.ios) app.after(320, next);
    else next();
  }

  const removeEvent = (app, id) => {
    app.sample.personalEvents = app.sample.personalEvents.filter((event) => event.id !== id);
  };

  // Writes the draft into the student's own events, dropping an end that is not after the start.
  function storeDraft(app) {
    const { composer, created } = app.data.calendar;
    const { save, ...fields } = composer;
    const events = app.sample.personalEvents;
    const event = {
      ...fields,
      title: fields.title.trim(),
      notes: fields.notes.trim(),
      end: fields.end > fields.start ? fields.end : undefined,
    };
    const existing = events.find(({ id }) => id === event.id);
    if (existing) Object.assign(existing, event);
    else {
      app.data.calendar.created = created + 1;
      events.push({ ...event, id: `new${created + 1}` });
    }
    app.closeSheet();
  }

  function setDate(app, target, day) {
    const { composer } = app.data.calendar;
    if (target === "start") {
      composer.start = day;
      // A start that passes the end pushes it two days ahead instead of running backwards.
      if (composer.end && composer.end <= day) composer.end = addDays(day, 2);
    } else composer.end = day < firstEnd(composer) ? firstEnd(composer) : day;
  }

  const draftOf = (event) => ({ ...blankDraft(event.start), ...event });

  const actions = {
    category(app, category) {
      app.data.calendar.category = category;
    },
    scope(app, scope) {
      app.data.calendar.scope = scope;
    },
    view(app, view) {
      Object.assign(app.data.calendar, { view, switched: true });
    },
    select(app, day) {
      app.data.calendar.selected = day;
    },
    month(app, month) {
      app.data.calendar.month = month;
    },
    swipe(app, _, { dir }) {
      if (!app.data.calendar.wheel)
        app.data.calendar.month = addMonths(shownMonth(app), dir === "left" ? 1 : -1);
    },
    wheel(app) {
      app.data.calendar.wheel = !app.data.calendar.wheel;
    },
    retry(app) {
      const data = app.data.calendar;
      data.feed = "loading";
      app.after(1100, () => {
        const failed = app.offline || app.outcome === "calendar.load-error";
        Object.assign(data, failed ? { feed: "failed" } : { feed: "loaded", syncedMinutes: 0 });
      });
    },
    open(app, id) {
      app.sheet("calendar.event", id);
    },
    // Scrolling a half-height sheet pulls it up to full height.
    expand(app) {
      app.data.calendar.expanded = true;
    },
    export(app, id) {
      if (app.outcome === "calendar.no-calendar-app" && app.android) return;
      const event = findEvent(app, id);
      const source = app.ios ? " · Calendário acadêmico da UEFS · via UNES" : "";
      app.sheet("system.calendar", {
        title: event.title,
        detail: `${dateRange(event)} · dia inteiro${source}`,
      });
    },
    rowMenu(app, id, { el }) {
      app.menu("calendar.row", id, app.ios ? el : el.querySelector(".cal-go"));
    },
    toggleDone(app, id) {
      const event = app.sample.personalEvents.find((item) => item.id === id);
      event.completed = !event.completed;
    },
    add(app, day) {
      compose(app, day);
    },
    // The "+" of the bar: today, or the day picked in the month view.
    addHere(app) {
      compose(app, app.data.calendar.view === "month" ? selectedDay(app) : undefined);
    },
    edit(app, id) {
      const event = app.sample.personalEvents.find((item) => item.id === id);
      leaveSheet(app, () => openComposer(app, draftOf(event)));
    },
    // iOS asks first; Android deletes at once and only its composer asks.
    askDelete(app, id) {
      leaveSheet(app, () => (app.ios ? app.dialog("calendar.delete", id) : removeEvent(app, id)));
    },
    remove(app, id) {
      app.closeSheets();
      removeEvent(app, id);
    },
    kind(app, category) {
      app.data.calendar.composer.category = category;
    },
    discipline(app, id) {
      app.data.calendar.composer.discipline = id ?? null;
    },
    reminder(app, id) {
      app.data.calendar.composer.reminder = id;
    },
    period(app) {
      const { composer } = app.data.calendar;
      composer.end = composer.end ? null : addDays(composer.start, 2);
    },
    save(app) {
      if (app.android) return storeDraft(app);
      const { composer } = app.data.calendar;
      composer.save = "saving";
      app.after(450, () => {
        if (app.outcome === "calendar.save-error") composer.save = "failed";
        else storeDraft(app);
      });
    },
    openDate(app, target) {
      const value = app.data.calendar.composer[target];
      app.data.calendar.picker = {
        target,
        value,
        month: monthOf(value),
        mode: "days",
        text: value.split("-").toReversed().join("/"),
      };
      app.dialog("calendar.date", target);
    },
    pickerMonth(app, month) {
      app.data.calendar.picker.month = month;
    },
    pickerMode(app, mode) {
      const { picker } = app.data.calendar;
      picker.mode = picker.mode === mode ? "days" : mode;
    },
    pickYear(app, year) {
      const { picker } = app.data.calendar;
      Object.assign(picker, { month: `${year}${picker.month.slice(4)}`, mode: "days" });
    },
    // iOS writes the date as it is picked; Android waits for "Salvar".
    pickDay(app, day) {
      const { picker } = app.data.calendar;
      if (app.ios) setDate(app, picker.target, day);
      else Object.assign(picker, { value: day, text: day.split("-").toReversed().join("/") });
    },
    typeDate(app, _, { value }) {
      const { picker } = app.data.calendar;
      const day = value
        .match(/^(\d{2})\/?(\d{2})\/?(\d{4})$/)
        ?.slice(1)
        .toReversed()
        .join("-");
      const valid = day && stamp(format.date(day)) === day;
      Object.assign(picker, { text: value, value: valid ? day : null });
      if (valid) picker.month = monthOf(day);
    },
    confirmDate(app) {
      const { target, value } = app.data.calendar.picker;
      if (value) setDate(app, target, value);
    },
    fromReminder(app) {
      app.tab("me", ["calendar"]);
    },
  };

  // ---------- States ----------

  const calendar = (change) => (app) => {
    app.tab("me", ["calendar"]);
    change?.(app);
  };
  const onDay = (day, change) =>
    calendar((app) => {
      app.setNow(`${day}T09:41`);
      change?.(app);
    });
  const using = (values, change) =>
    calendar((app) => {
      change?.(app);
      Object.assign(app.data.calendar, values);
    });
  const month = (values) => using({ view: "month", ...values });
  const event = (id, change) =>
    calendar((app) => {
      change?.(app);
      app.sheet("calendar.event", id);
    });
  const mine = (id, change) =>
    event(id, (app) => {
      app.data.calendar.expanded = true;
      change?.(app);
    });
  const composing = (values, change) =>
    calendar((app) => {
      openComposer(app, { ...blankDraft(today(app)), ...values });
      change?.(app);
    });
  const editing = (id, change) =>
    calendar((app) => {
      openComposer(app, draftOf(app.sample.personalEvents.find((item) => item.id === id)));
      change?.(app);
    });
  const complete = (app) => actions.toggleDone(app, "p1");
  const withoutPersonal = (app) => {
    app.sample.personalEvents = [];
  };
  // An academic date the shared sample has no example of.
  const withEvent = (extra) => (app) => {
    app.sample.events.push({ id: "extra", scope: "general", origin: "manual", ...extra });
  };
  const LAB_REPORT = {
    title: "Entregar lista de Cálculo II",
    discipline: "d2",
    start: "2026-10-09",
    notes: "Questões 1 a 12, escritas à mão.",
  };
  const BEFORE_LAB = "2026-10-03T20:00";

  const NO_CONFIRM = "Android deletes at once here and only asks inside the composer.";

  feature("calendar", {
    data: () => ({
      view: "agenda", // agenda | month
      switched: false, // whether the view changed since the page opened
      category: "all",
      scope: "all",
      selected: null, // the day picked in the month view; null is today
      month: null, // the month on show; null is the picked day's
      wheel: false, // iOS: the month and year wheels are open
      feed: "auto", // auto | loading | loaded | failed
      syncedMinutes: 4,
      expanded: false, // iOS: the detail sheet is at full height
      composer: null,
      picker: null,
      created: 0,
    }),
    screens: {
      calendar: { ios: iosCalendar, android: androidCalendar },
      "calendar.reminder": {
        ios: reminder,
        android: reminder,
        tabBar: false,
        statusBar: "light",
      },
    },
    sheets: {
      "calendar.event": {
        ios: iosEvent,
        android: androidEvent,
        detent: (app) => (app.android ? "fit" : app.data.calendar.expanded ? "large" : "medium"),
        onClose(app) {
          app.data.calendar.expanded = false;
        },
      },
      "calendar.composer": {
        ios: iosComposer,
        android: androidComposer,
        detent: (app) => (app.ios ? "large" : "fit"),
      },
    },
    menus: {
      "calendar.row": (app, id) => [
        {
          label: "Editar",
          icon: { ios: "pencil", android: "Filled.Edit" },
          act: `calendar.edit:${id}`,
        },
        {
          label: "Excluir",
          icon: { ios: "trash", android: "Filled.Delete" },
          act: `calendar.askDelete:${id}`,
          danger: app.ios,
        },
      ],
    },
    dialogs: {
      "calendar.delete": (app, id) => {
        const remove = { label: "Excluir", role: "destructive", act: `calendar.remove:${id}` };
        const cancel = { label: "Cancelar", role: "cancel" };
        return {
          title: "Excluir evento?",
          message: app.sample.personalEvents.find((item) => item.id === id)?.title,
          style: "sheet",
          className: "cal-confirm",
          buttons: app.ios ? [remove, cancel] : [cancel, remove],
        };
      },
      "calendar.date": (app, target) =>
        app.ios ? iosDatePicker(app, target) : androidDatePicker(app),
    },
    actions,
    outcomes: [
      ["calendar.load-error", "Calendar: the university's dates do not load (iOS)"],
      ["calendar.save-error", "Calendar: saving an event fails (iOS)"],
      ["calendar.no-calendar-app", "Calendar: the phone has no calendar app (Android)"],
    ],
    catalog: [
      {
        group: "Study",
        id: "calendar",
        title: "Calendário",
        icon: "calendar",
        states: [
          { heading: "Agenda" },
          { id: "calendar.agenda", label: "Agenda", run: calendar() },
          {
            id: "calendar.agenda-one-personal",
            label: "One event of your own",
            run: calendar((app) => app.sample.personalEvents.splice(1)),
          },
          {
            id: "calendar.agenda-no-personal",
            label: "Only the university's dates",
            run: calendar(withoutPersonal),
          },
          { id: "calendar.agenda-completed", label: "A finished task", run: calendar(complete) },
          {
            id: "calendar.row-menu",
            label: "Press and hold on your event",
            run: using({ category: "task" }, (app) =>
              app.menu("calendar.row", "p1", '[data-key="p1"] .cal-go'),
            ),
          },
          { heading: "What comes next" },
          { id: "calendar.hero-range", label: "Running, days left", run: calendar() },
          {
            id: "calendar.hero-range-first",
            label: "A range starts today",
            run: onDay("2026-10-19"),
          },
          {
            id: "calendar.hero-range-second",
            label: "A range began yesterday",
            note: "Android always says one day is left on a range's second day, whatever its length.",
            run: onDay("2026-10-20"),
          },
          { id: "calendar.hero-range-ending", label: "Ends tomorrow", run: onDay("2026-10-03") },
          { id: "calendar.hero-range-last", label: "Last day", run: onDay("2026-10-04") },
          { id: "calendar.hero-today", label: "An exam today", run: onDay("2026-10-13") },
          { id: "calendar.hero-tomorrow", label: "An exam tomorrow", run: onDay("2026-10-12") },
          { id: "calendar.hero-in-days", label: "In a few days", run: onDay("2026-10-14") },
          { id: "calendar.hero-holiday", label: "A holiday ahead", run: onDay("2026-10-24") },
          { id: "calendar.hero-task", label: "Your task", run: using({ scope: "personal" }) },
          {
            id: "calendar.hero-study",
            label: "Your study days, running",
            run: onDay("2026-10-07"),
          },
          { id: "calendar.hero-life", label: "Your appointment", run: onDay("2026-10-09") },
          { id: "calendar.hero-none", label: "Nothing ahead", run: onDay("2026-12-21") },
          { heading: "Month" },
          { id: "calendar.month", label: "Today", run: month() },
          {
            id: "calendar.month-several",
            label: "A day with several events",
            run: month({ selected: "2026-10-04" }),
          },
          {
            id: "calendar.month-holiday",
            label: "A holiday",
            run: month({ selected: "2026-10-12" }),
          },
          {
            id: "calendar.month-day-empty",
            label: "A free day",
            run: month({ selected: "2026-10-15" }),
          },
          {
            id: "calendar.month-past",
            label: "A past day",
            run: month({ selected: "2026-09-07" }),
          },
          {
            id: "calendar.month-other",
            label: "Another month",
            run: month({ month: "2026-12" }),
          },
          {
            id: "calendar.month-wheel",
            label: "Jump to a month",
            only: "ios",
            note: "The system calendar opens these wheels from its title. Android only pages month by month.",
            run: month({ wheel: true }),
          },
          {
            id: "calendar.month-filtered",
            label: "Only exams",
            run: month({ category: "exam", selected: "2026-10-13" }),
          },
          { heading: "Filters" },
          {
            id: "calendar.filter-deadline",
            label: "Deadlines",
            run: using({ category: "deadline" }),
          },
          { id: "calendar.filter-exam", label: "Exams", run: using({ category: "exam" }) },
          { id: "calendar.filter-task", label: "Tasks", run: using({ category: "task" }) },
          { id: "calendar.filter-study", label: "Study", run: using({ category: "study" }) },
          { id: "calendar.filter-holiday", label: "Holidays", run: using({ category: "holiday" }) },
          { id: "calendar.filter-personal", label: "Yours", run: using({ scope: "personal" }) },
          { id: "calendar.filter-general", label: "General", run: using({ scope: "general" }) },
          { id: "calendar.filter-faculty", label: "University", run: using({ scope: "faculty" }) },
          {
            id: "calendar.filter-course",
            label: "Course",
            run: using(
              { scope: "course" },
              withEvent({
                scope: "course",
                summary: "Reunião do colegiado — Engenharia de Computação",
                start: "2026-10-28",
              }),
            ),
          },
          { id: "calendar.filter-class", label: "Class", run: using({ scope: "class" }) },
          {
            id: "calendar.filter-combined",
            label: "Two filters at once",
            run: using({ category: "exam", scope: "class" }),
          },
          {
            id: "calendar.filter-empty",
            label: "Nothing in the filter",
            run: using({ scope: "course" }),
          },
          {
            id: "calendar.filter-personal-empty",
            label: "No events of your own yet",
            run: using({ scope: "personal" }, withoutPersonal),
          },
          { heading: "University date" },
          { id: "calendar.event-deadline", label: "Deadline, running", run: event("e1") },
          { id: "calendar.event-holiday", label: "Holiday, every year", run: event("e3") },
          { id: "calendar.event-exam", label: "Exam of a class", run: event("e2") },
          { id: "calendar.event-second-call", label: "Second call", run: event("e7") },
          { id: "calendar.event-finals", label: "Finals week", run: event("e6") },
          { id: "calendar.event-faculty", label: "For the whole university", run: event("e4") },
          {
            id: "calendar.event-course",
            label: "For the course",
            run: event(
              "extra",
              withEvent({
                scope: "course",
                summary: "Reunião do colegiado — Engenharia de Computação",
                start: "2026-10-28",
              }),
            ),
          },
          {
            id: "calendar.event-campus",
            label: "For one campus",
            run: event(
              "extra",
              withEvent({
                scope: "campus",
                summary: "Manutenção da rede elétrica no Módulo 5",
                start: "2026-10-30",
              }),
            ),
          },
          {
            id: "calendar.event-unknown",
            label: "A scope the app does not know",
            only: "ios",
            note: "Android drops dates whose scope or origin it cannot read.",
            run: event(
              "extra",
              withEvent({
                scope: "unknown",
                summary: "Recadastramento do cartão de acesso",
                start: "2026-10-29",
              }),
            ),
          },
          {
            id: "calendar.event-today",
            label: "Today",
            run: onDay("2026-10-13", (app) => app.sheet("calendar.event", "e2")),
          },
          {
            id: "calendar.event-past",
            label: "Already over",
            run: calendar((app) => {
              Object.assign(app.data.calendar, { view: "month", selected: "2026-09-07" });
              app.sheet("calendar.event", "e0");
            }),
          },
          {
            id: "calendar.event-export",
            label: "Add to the phone's calendar",
            note: "Neither app needs calendar permission: both hand the date to the system's own form.",
            run: calendar((app) => {
              actions.open(app, "e2");
              actions.export(app, "e2");
            }),
          },
          { heading: "Your event" },
          {
            id: "calendar.personal.half",
            label: "As it opens",
            only: "ios",
            note: "The sheet opens at half height and grows as you scroll it. Android opens it whole.",
            run: event("p1"),
          },
          { id: "calendar.personal.task", label: "Task with class and notes", run: mine("p1") },
          { id: "calendar.personal.study", label: "Study over several days", run: mine("p2") },
          { id: "calendar.personal.life", label: "Appointment without a class", run: mine("p3") },
          {
            id: "calendar.personal.exam",
            label: "An exam you added, no reminder",
            run: mine("p1", (app) =>
              Object.assign(app.sample.personalEvents[0], {
                title: "Prova oral de Física II",
                category: "exam",
                reminder: "none",
                notes: "",
              }),
            ),
          },
          { id: "calendar.personal.done", label: "Finished", run: mine("p1", complete) },
          {
            id: "calendar.personal.delete",
            label: "Delete?",
            only: "ios",
            note: NO_CONFIRM,
            run: calendar((app) => app.dialog("calendar.delete", "p1")),
          },
          { heading: "New event" },
          { id: "calendar.personal.new", label: "Blank, nothing to save yet", run: composing() },
          {
            id: "calendar.personal.typing",
            label: "Typing the title",
            note: "iOS opens the keyboard on its own; Android waits for a tap.",
            run: composing({ title: "Entregar lista" }, (app) => app.showKeyboard()),
          },
          { id: "calendar.personal.filled", label: "Filled in", run: composing(LAB_REPORT) },
          {
            id: "calendar.personal.period",
            label: "Over several days",
            run: composing({ ...LAB_REPORT, category: "study", end: "2026-10-11" }),
          },
          {
            id: "calendar.personal.kind-exam",
            label: "Exam",
            run: composing({
              title: "Prova oral de Física II",
              category: "exam",
              discipline: "d3",
            }),
          },
          {
            id: "calendar.personal.kind-life",
            label: "Personal, no reminder",
            run: composing({ title: "Aniversário da Laura", category: "life", reminder: "none" }),
          },
          {
            id: "calendar.personal.long-title",
            label: "Long title",
            run: composing({
              title:
                "Entregar o relatório final do laboratório de Física II com os gráficos revisados pelo grupo",
              reminder: "week",
            }),
          },
          {
            id: "calendar.personal.no-classes",
            label: "No classes synced",
            run: composing({}, (app) => {
              app.sample.disciplines = [];
            }),
          },
          {
            id: "calendar.personal.date",
            label: "Picking the date",
            run: composing(LAB_REPORT, (app) => actions.openDate(app, "start")),
          },
          {
            id: "calendar.personal.date-end",
            label: "Picking the end",
            note: "iOS blocks the days up to the start. Android accepts them and moves the end when you save the date.",
            run: composing({ ...LAB_REPORT, end: "2026-10-11" }, (app) =>
              actions.openDate(app, "end"),
            ),
          },
          {
            id: "calendar.personal.date-year",
            label: "Jumping to another year",
            run: composing(LAB_REPORT, (app) => {
              actions.openDate(app, "start");
              actions.pickerMode(app, app.ios ? "wheel" : "years");
            }),
          },
          {
            id: "calendar.personal.date-typed",
            label: "Typing the date",
            only: "android",
            note: "The iOS picker has no text entry.",
            run: composing(LAB_REPORT, (app) => {
              actions.openDate(app, "start");
              actions.pickerMode(app, "text");
            }),
          },
          {
            id: "calendar.personal.saving",
            label: "Saving",
            only: "ios",
            note: "Android closes the sheet as soon as you save.",
            run: composing({ ...LAB_REPORT, save: "saving" }),
          },
          {
            id: "calendar.personal.save-failed",
            label: "Could not save",
            only: "ios",
            note: "Android closes the sheet without checking the write.",
            run: composing({ ...LAB_REPORT, save: "failed" }),
          },
          { heading: "Edit event" },
          { id: "calendar.personal.edit", label: "Edit", run: editing("p1") },
          { id: "calendar.personal.edit-period", label: "Edit a range", run: editing("p2") },
          {
            id: "calendar.personal.edit-delete",
            label: "Delete from the form",
            run: editing("p1", (app) => app.dialog("calendar.delete", "p1")),
          },
          { heading: "Reminder" },
          {
            id: "calendar.personal.reminder",
            label: "The evening before",
            run: (app) => app.setNow(BEFORE_LAB).root("calendar.reminder", "p1"),
          },
          {
            id: "calendar.personal.reminder-blocked",
            label: "Notifications not allowed",
            note: "Nothing arrives, and the calendar neither warns about it nor asks for permission.",
            run: (app) => app.setNow(BEFORE_LAB).root("calendar.reminder"),
          },
          { heading: "Loading and errors" },
          {
            id: "calendar.loading",
            label: "First load",
            only: "ios",
            note: "Your own events already feed the card on top. Android shows the dates saved by the last sync.",
            run: using({ feed: "loading" }),
          },
          {
            id: "calendar.loading-no-personal",
            label: "First load, no events of yours",
            only: "ios",
            note: "Android shows the dates saved by the last sync.",
            run: using({ feed: "loading" }, withoutPersonal),
          },
          {
            id: "calendar.error",
            label: "Could not load",
            only: "ios",
            note: "Android shows the dates saved by the last sync and says nothing.",
            run: using({ feed: "failed" }),
          },
          {
            id: "calendar.error-no-personal",
            label: "Could not load, no events of yours",
            only: "ios",
            note: "Android shows the dates saved by the last sync and says nothing.",
            run: using({ feed: "failed" }, withoutPersonal),
          },
          {
            id: "calendar.offline",
            label: "Offline after a sync",
            note: "iOS keeps the loaded dates and says how old they are. Android never shows the age.",
            run: using({ feed: "loaded", syncedMinutes: 190 }),
          },
          {
            id: "calendar.empty",
            label: "No dates at all",
            note: "Also what Android shows before its first sync ends.",
            run: calendar((app) => {
              app.sample.events = [];
              withoutPersonal(app);
            }),
          },
        ],
      },
    ],
  });
})();
