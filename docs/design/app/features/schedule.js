// Horário: the day list and the week grid. Configurações picks which one the tab shows.
// iOS: Features/Schedule, Features/ScheduleGrid · Android: ui/feature/schedule
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format, disciplineColor } = ui;

  // ---------- The week, shared by both platforms and both views ----------

  const DAY_NAMES = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
  const DAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"];
  const minuteOf = (date) => date.getHours() * 60 + date.getMinutes();
  const pad = (number) => `${number}`.padStart(2, "0");
  const classCount = (count) => `${count} ${count === 1 ? "aula" : "aulas"}`;
  const isGrid = (app) => app.data.settings?.scheduleView === "grid";

  // "2h", "1h40", "45min"
  function duration(minutes) {
    const rest = minutes % 60;
    if (minutes < 60) return `${minutes}min`;
    return `${Math.floor(minutes / 60)}h${rest ? pad(rest) : ""}`;
  }

  // Monday to Sunday of the current week. Neither app leaves it.
  function week(app) {
    const today = (app.now.getDay() + 6) % 7;
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(app.now);
      date.setDate(date.getDate() + index - today);
      return {
        index,
        date,
        isToday: index === today,
        classes: app.sample
          .classesOn(index)
          .map((session) => ({ ...session, title: session.title ?? session.info.name })),
      };
    });
  }

  // "28 set – 4 out", or "5–11 out" inside one month.
  function weekRange(days) {
    const [first, last] = [days[0].date, days[6].date];
    return first.getMonth() === last.getMonth()
      ? `${first.getDate()}–${format.day(last)}`
      : `${format.day(first)} – ${format.day(last)}`;
  }

  // iOS counts the weeks of the year, Android those of the semester.
  function weekOfYear(date) {
    const thursday = new Date(date);
    thursday.setDate(date.getDate() - ((date.getDay() + 6) % 7) + 3);
    const yearStart = new Date(thursday.getFullYear(), 0, 1);
    return Math.ceil(((thursday - yearStart) / 86_400_000 + 1) / 7);
  }
  const weekOfSemester = ({ sample, now }) =>
    sample.semester ? Math.floor(-format.daysUntil(sample.semester.start, now) / 7) + 1 : 0;

  // done, now, next (within the hour), later, or future on any other day.
  function stateOf(app, day, { start, end }) {
    const now = minuteOf(app.now);
    if (!day.isToday) return "future";
    if (now >= (end ?? start)) return "done";
    if (now >= start) return "now";
    return start - now < 60 ? "next" : "later";
  }

  const findClass = (app, id) => {
    const day = week(app).find(({ classes }) => classes.some((session) => session.id === id));
    return { day, session: day.classes.find((session) => session.id === id) };
  };

  // ---------- Grid geometry, shared by both platforms ----------

  // The visible days and hours: weekends only when they hold class, no empty hours at the ends.
  function gridLayout(visible) {
    const sessions = visible.flatMap(({ classes }) => classes);
    if (!sessions.length) return { visible, startHour: 7, endHour: 18 };
    const first = Math.min(...sessions.map(({ start }) => start));
    const last = Math.max(...sessions.map(({ start, end }) => end ?? start + 60));
    return { visible, startHour: Math.floor(first / 60), endHour: Math.ceil(last / 60) };
  }

  const hoursOf = ({ startHour, endHour }) =>
    Array.from({ length: endHour - startHour + 1 }, (_, index) => startHour + index);

  // ---------- iOS · pieces of both views ----------

  const tint = ({ info }) => `var(--dr${info.color % 5})`;
  const solid = ({ info }) => `var(--d${info.color % 5})`;
  const isOnline = ({ module, room, campus }) =>
    !module && !room && campus?.toLowerCase() === "online";

  function iosFrame(app, options) {
    const { phase } = app.data.schedule;
    const message = (title, text, retry) =>
      ui.placeholder({
        title,
        text,
        ...(retry && { actionLabel: "Tentar novamente", action: "schedule.retry" }),
      });
    const waiting = {
      loading: () => ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" }),
      error: () =>
        message("Não deu para carregar seu horário", "Sem conexão. Verifique sua internet.", true),
      empty: () =>
        message(
          "Sem horário por aqui",
          "Suas aulas aparecem assim que a primeira sincronização terminar.",
        ),
    }[phase];
    return ui.page(app, {
      title: "Horário",
      large: true,
      refresh: true,
      trailing: waiting ? "" : options.trailing,
      backdrop: options.backdrop,
      body: waiting ? `<div class="sch-center">${waiting()}</div>` : options.body,
    });
  }

  const eyebrow = (text) =>
    `<p class="sch-eyebrow slide-in" style="--delay:.02s">Semana ${text}</p>`;

  // Four shapes: unknown, online, a building in prose, or short codes with a campus chip.
  function iosLocation(session) {
    const { module, room, campus } = session;
    const chip = when(campus, `<em>${esc(campus)}</em>`);
    if (!module && !room && !campus)
      return `<div class="sch-place unset">${sf("exclamationmark.circle", 11)}<span>Local a definir</span></div>`;
    if (isOnline(session)) return `<div class="sch-place">${sf("globe", 11)}<b>Online</b></div>`;
    if (module?.length > 11)
      return `<div class="sch-place prose">${sf("mappin", 11)}<div><span class="clamp-2">${esc(module)}</span><p>${when(room, `<b>${esc(room)}</b>`)}${when(room && campus, "<i>·</i>")}${chip}</p></div></div>`;
    const codes = [module, room].filter(Boolean);
    return `<div class="sch-place">${sf(codes.length > 1 ? "mappin" : "door.left.hand.closed", 11)}${each(
      codes,
      (code, index) =>
        `${when(index, "<i>·</i>")}<${index === codes.length - 1 ? "b" : "span"}>${esc(code)}</${index === codes.length - 1 ? "b" : "span"}>`,
    )}${chip}</div>`;
  }

  // ---------- iOS · day list ----------

  const iosStrip = (days, selected) =>
    `<div class="sch-strip slide-in" style="--delay:.1s">${each(
      days,
      ({ index, date, isToday, classes }) =>
        `<button class="${isToday ? "today" : ""}${index >= 5 ? " weekend" : ""}" aria-pressed="${index === selected}" aria-label="${DAY_NAMES[index]}" data-act="schedule.day:${index}"><small>${DAY_LETTERS[index]}</small><b>${date.getDate()}</b><span>${"<i></i>".repeat(Math.min(classes.length, 4))}</span></button>`,
    )}</div>`;

  function iosDaySummary({ classes }) {
    if (!classes.length) return "sem aulas";
    const last = classes.at(-1);
    return `${classCount(classes.length)} · ${format.time(classes[0].start)}–${format.time(last.end ?? last.start)}`;
  }

  // The running class, or the next one; once the day is over, a quiet closing card.
  function iosHero(app, day) {
    const now = minuteOf(app.now);
    const stateIs = (...states) =>
      day.classes.find((session) => states.includes(stateOf(app, day, session)));
    const current = stateIs("now");
    const target = current ?? stateIs("next", "later");
    if (!target)
      return `<div class="sch-over slide-in" style="--delay:.2s"><i>${sf("checkmark", 15, { weight: "semibold" })}</i><div><strong>Aulas encerradas</strong><p>Você concluiu o dia. Bom descanso.</p></div></div>`;
    const { title, start, end } = target;
    const left = Math.max(0, (current ? (end ?? start) : start) - now);
    return `<div class="sch-hero slide-in" style="--delay:.2s;--tint:${solid(target)}">${ui.mesh(current ? "cool" : "warm")}<div>
      <header>${current ? ui.liveDot() : "<i></i>"}<strong>${current ? "Em aula agora" : "Próxima aula"}</strong><time>${[start, end].filter(Boolean).map(format.time).join(" – ")}</time></header>
      <section><div><h3>${esc(title)}</h3><div class="sch-on-dark">${iosLocation(target)}</div></div><p><b>${duration(left)}</b>${current ? "restam" : "até começar"}</p></section>
      ${when(current && end, `<div class="sch-progress"><i style="width:${((now - start) / (end - start)) * 100}%"></i></div>`)}</div></div>`;
  }

  // "C. Ribeiro"
  const shortTeacher = (name) => {
    const [first, second] = name?.split(" ") ?? [];
    return second ? `${first[0]}. ${second}` : name;
  };

  function iosClass(app, day, session, index) {
    const state = stateOf(app, day, session);
    const { info, title, topic, start, end } = session;
    const badge = {
      done: () => sf("checkmark", 11, { weight: "semibold" }),
      now: () => `<em class="live">${ui.liveDot(5, "#fff")}Agora</em>`,
      next: () => "<em>PRÓXIMA</em>",
    }[state];
    return `<div class="sch-class ${state} slide-in" style="--delay:${(0.24 + index * 0.07).toFixed(2)}s;--tint:${tint(session)};--solid:${solid(session)}">
      <time><b>${format.time(start)}</b>${when(end, format.time(end))}</time>
      <button data-act="go:discipline:${info.id}">${when(state === "now", `<div class="sch-class-mesh">${ui.mesh("cool", { intensity: 0.9 })}</div>`)}
        <header><code>${esc(info.code)}</code>${badge?.() ?? ""}${when(end, `<span>${duration(end - start)}</span>`)}</header>
        <strong>${esc(title)}</strong>${when(topic, `<p>${sf("text.alignleft", 10)}<span class="clamp-1">${esc(topic)}</span></p>`)}
        <footer>${iosLocation(session)}${when(info.teacher, `<small class="clamp-1">${esc(shortTeacher(info.teacher))}</small>`)}</footer></button></div>`;
  }

  function iosTimeline(app, day) {
    const { classes, isToday } = day;
    if (!classes.length)
      return `<div class="sch-free"><strong>Dia livre</strong><p>Nenhuma aula agendada. Aproveite.</p></div>`;
    const now = minuteOf(app.now);
    const inClass = classes.some(({ start, end }) => now >= start && now < (end ?? start));
    const upcoming = classes.findIndex(({ start }) => start > now);
    // The red line only shows in the gaps of today, never during a class.
    const lineAt = isToday && !inClass ? (upcoming < 0 ? classes.length : upcoming) : null;
    const line = `<div class="sch-now"><time>${app.now.getHours()}:${pad(app.now.getMinutes())}</time><i></i><hr></div>`;
    const gapBefore = (index) => {
      const previous = classes[index - 1]?.end;
      const gap = previous ? classes[index].start - previous : 0;
      return when(gap > 30, `<div class="sch-gap"><hr>${duration(gap)} livre<hr></div>`);
    };
    return `${each(
      classes,
      (session, index) =>
        when(index === lineAt, line) + gapBefore(index) + iosClass(app, day, session, index),
    )}${when(lineAt === classes.length, line)}`;
  }

  function iosAgenda(app) {
    const days = week(app);
    const today = days.find(({ isToday }) => isToday);
    const day = days[app.data.schedule.day ?? today.index];
    return iosFrame(app, {
      backdrop: `<div class="sch-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`,
      trailing: when(
        !day.isToday,
        `<button class="sch-today" data-act="schedule.today">${sf("smallcircle.filled.circle", 11, { weight: "semibold" })}Hoje</button>`,
      ),
      body: `${eyebrow(`${weekOfYear(app.now)} · ${weekRange(days)}`)}${iosStrip(days, day.index)}
        <div class="sch-day slide-in" style="--delay:.16s"><h2>${day.isToday ? "Hoje" : DAY_NAMES[day.index]}</h2><span>${iosDaySummary(day)}</span></div>
        ${when(day.isToday && day.classes.length, iosHero(app, day))}
        <div class="sch-timeline" data-key="day${day.index}">${iosTimeline(app, day)}</div>`,
    });
  }

  // ---------- iOS · week grid ----------

  const IOS_HOUR = 44;

  const iosLocationLine = ({ module, room, campus }, { withCampus } = {}) =>
    [module, room, withCampus && campus].filter(Boolean).join(" · ") || "Local a definir";

  // The label inside a block: the room, or the module when the room is too long for it.
  function iosShortLocation(session) {
    if (isOnline(session)) return "Online";
    const line = session.room ?? session.module ?? "A definir";
    return line.length <= 9 ? line : (session.module ?? line.split(/[\s,]/)[0]);
  }

  function iosBlock(app, day, session, position, layout) {
    const { start, end, info } = session;
    const top = ((start - layout.startHour * 60) / 60) * IOS_HOUR;
    const height = Math.max((((end ?? start + 60) - start) / 60) * IOS_HOUR - 2, 8);
    const progress = (start / 60 - layout.startHour) / (layout.endHour - layout.startHour);
    const delay = 0.08 + position * 0.07 + progress * 0.34;
    return `<button class="sch-block pop-in ${stateOf(app, day, session)}" data-act="sheet:schedule.class:${session.id}" style="top:${top.toFixed(1)}px;height:${height.toFixed(1)}px;--delay:${delay.toFixed(2)}s;--tint:${tint(session)};--solid:${solid(session)}"><b>${esc(info.code)}</b>${when(height > 30, `<span>${esc(iosShortLocation(session))}</span>`)}${when(height > 62, `<small>${format.time(start)}${when(end, `<br>${format.time(end)}`)}</small>`)}</button>`;
  }

  function iosCanvas(app, layout) {
    const { visible, startHour, endHour } = layout;
    const now = minuteOf(app.now);
    const y = (minutes) => ((minutes - startHour * 60) / 60) * IOS_HOUR;
    const showsNow =
      visible.some(({ isToday }) => isToday) && now >= startHour * 60 && now <= endHour * 60;
    return `<div class="sch-canvas${visible.length > 5 ? " compact" : ""}" style="height:${(endHour - startHour) * IOS_HOUR}px;--hour:${IOS_HOUR}px">
      <div class="sch-rail">${each(hoursOf(layout), (hour) => `<time style="top:${y(hour * 60)}px">${hour}:00</time>`)}</div>
      <div class="sch-columns">${each(hoursOf(layout), (hour) => `<hr style="top:${y(hour * 60)}px">`)}${each(
        visible,
        (day, position) =>
          `<div class="${day.isToday ? "today" : ""}">${each(day.classes, (session) => iosBlock(app, day, session, position, layout))}</div>`,
      )}${when(showsNow, `<i class="sch-grid-now" style="top:${y(now)}px"></i>`)}</div></div>`;
  }

  const gridHeader = (visible, label) =>
    `<div class="sch-grid-days">${each(visible, ({ index, date, isToday }) => `<div class="${isToday ? "today" : ""}"><small>${label(index)}</small><b>${date.getDate()}</b></div>`)}</div>`;

  function iosAgendaRow(app, day, session, delay) {
    const state = stateOf(app, day, session);
    const { info, title, start, end } = session;
    return `<button class="sch-row ${state} fade-up" style="--delay:${delay}s;--tint:${tint(session)}" data-act="sheet:schedule.class:${session.id}"><time><b>${format.time(start)}</b>${when(end, format.time(end))}</time><i></i>
      <div><strong class="clamp-1">${esc(title)}</strong><p>${esc(isOnline(session) ? "Online" : iosLocationLine(session, { withCampus: true }))}</p>${when(info.teacher, `<p class="clamp-1">${esc(info.teacher)}</p>`)}</div>${when(state === "now", "<em>Agora</em>")}${sf("chevron.right", 11, { weight: "semibold" })}</button>`;
  }

  // The classes of the week under the grid, one group per day that has any.
  function agendaGroups(visible, row) {
    let position = 0;
    return visible
      .filter(({ classes }) => classes.length)
      .map((day) => ({
        day,
        delay: position,
        rows: each(day.classes, (session) => row(day, session, position++)),
      }));
  }

  function iosGrid(app) {
    const days = week(app);
    const today = days.find(({ isToday }) => isToday);
    const visible = days.filter(({ index, classes }) => index < 5 || classes.length);
    const layout = gridLayout(visible);
    const count = today.classes.length;
    const groups = agendaGroups(visible, (day, session, position) =>
      iosAgendaRow(app, day, session, (0.34 + position * 0.05).toFixed(2)),
    );
    const agenda = groups.length
      ? each(
          groups,
          ({ day, rows }) =>
            `<section><h3 class="${day.isToday ? "today" : ""}">${DAY_NAMES[day.index]}<small>${format.day(day.date)}</small></h3><div>${rows}</div></section>`,
        )
      : `<p class="sch-empty-week fade-up" style="--delay:.2s">Nenhuma aula nesta semana</p>`;
    return iosFrame(app, {
      body: `${eyebrow(`${weekOfYear(app.now)} · ${count ? `${classCount(count)} hoje` : "sem aulas hoje"}`)}
        ${gridHeader(visible, (index) => DAY_NAMES[index].slice(0, 3))}${iosCanvas(app, layout)}<div class="sch-agenda">${agenda}</div>`,
    });
  }

  function iosClassSheet(app, id) {
    const { day, session } = findClass(app, id);
    const { info, title, topic, campus, start, end } = session;
    const facts = [
      ["Duração", end && duration(end - start)],
      ["Local", isOnline(session) ? "Online" : iosLocationLine(session)],
      ["Campus", !isOnline(session) && campus],
      ["Conteúdo", topic],
      ["Professor", info.teacher],
    ].filter(([, value]) => value);
    const range = [start, end].filter(Boolean).map(format.time).join("–");
    return `<div class="scroll"><div class="sch-sheet" style="--tint:${tint(session)}"><header><code>${esc(info.code)}</code><span>${DAY_NAMES[day.index]} · ${range}</span></header><h2>${esc(title)}</h2>
      <dl>${each(facts, ([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`)}</dl>
      <footer>${ui.button(app, "Ver disciplina", { tone: "accent", action: `schedule.open:${info.id}` })}${ui.button(app, "Fechar", { tone: "neutral", action: "close" })}</footer></div></div>`;
  }

  // ---------- Android · pieces of both views ----------

  const hue = (app, { info }) => disciplineColor(app, info);
  const androidPlace = ({ module, room, campus }) =>
    [module, room, campus].filter(Boolean).join(" · ");

  const androidHeader = (app, days) =>
    `<div class="sch-header"><h1>Horário</h1><p><b>Semana ${weekOfSemester(app)}</b><i></i>${weekRange(days)}</p></div>`;

  const androidFree = () =>
    `<div class="sch-free fade-up" style="--delay:.06s"><strong>Nenhuma aula</strong><p>Aproveite o dia livre para revisar ou descansar.</p></div>`;

  // ---------- Android · day list ----------

  const androidRail = (days, selected) =>
    `<div class="sch-week">${each(
      days,
      ({ index, date, isToday, classes }) =>
        `<button class="${isToday ? "today" : ""}" role="tab" aria-selected="${index === selected}" data-act="schedule.day:${index}"><small>${DAY_LETTERS[index]}</small><b>${date.getDate()}</b><span>${"<i></i>".repeat(Math.min(classes.length, 4))}</span></button>`,
    )}</div>`;

  const quickAction = (icon, label, action) =>
    `<button${action ? ui.act(action) : " disabled"}>${md(icon, 17)}${label}</button>`;

  function androidClass(app, session, index) {
    const { info, title, topic, start, end } = session;
    const id = `${info.code}-${index}`;
    const open = app.data.schedule.expanded === id;
    const initials = (info.teacher ?? "")
      .split(" ")
      .slice(0, 2)
      .map((word) => word[0])
      .join("");
    return `<li class="fade-up" style="--delay:${index * 0.05}s;--tint:${hue(app, session)}"><time><b>${format.time(start)}</b>${when(end, format.time(end))}</time><i></i>
      <div class="sch-card" role="button" tabindex="0" aria-expanded="${open}" data-act="schedule.expand:${id}">
        <header><code>${esc(info.code)}</code>${when(end, `<span>${duration(end - start)}</span>`)}</header><strong>${esc(title)}</strong>
        ${when(topic, `<p class="sch-topic">${md("Outlined.EditNote", 15)}<span class="clamp-1">${esc(topic)}</span></p>`)}
        <p>${md("Outlined.LocationOn", 16)}<span>${esc(androidPlace(session) || "Local não divulgado")}</span></p>
        ${when(initials, `<p class="sch-teacher"><i>${initials.toUpperCase()}</i><span>${esc(info.teacher)}</span></p>`)}
        <div class="sch-actions"><div><footer>${quickAction("Outlined.Groups", "Turma", `go:discipline:${info.id}`)}${quickAction("Outlined.FolderOpen", "Materiais", app.flags.materials && `go:materials.discipline:${info.id}`)}</footer></div></div>
      </div></li>`;
  }

  function androidTimeline(app, { classes }) {
    if (!classes.length) return androidFree();
    const gapBefore = (index) => {
      const previous = classes[index - 1]?.end;
      const gap = previous ? classes[index].start - previous : 0;
      return when(
        gap > 0,
        `<li class="sch-gap fade-up" style="--delay:${index * 0.05}s"><i></i>${md("Outlined.Coffee", 17)}${duration(gap)} livre<hr></li>`,
      );
    };
    return `<ul>${each(classes, (session, index) => gapBefore(index) + androidClass(app, session, index))}</ul>`;
  }

  function androidDayMeta({ classes }) {
    if (!classes.length) return "—";
    const { end } = classes.at(-1);
    return `${classCount(classes.length)} · ${format.time(classes[0].start)}–${when(end, format.time(end))}`;
  }

  function androidAgenda(app) {
    const days = week(app);
    const day = days[app.data.schedule.day ?? days.findIndex(({ isToday }) => isToday)];
    const name = day.date.toLocaleDateString("pt-BR", { weekday: "long" });
    return ui.page(app, {
      header: `<div class="sch-pinned">${androidHeader(app, days)}${androidRail(days, day.index)}</div>`,
      body: `<div class="sch-day"><div><h2>${name[0].toUpperCase()}${name.slice(1)}</h2><p>${format.day(day.date, "long")}</p></div><span>${md("Outlined.Schedule", 16)}${androidDayMeta(day)}</span></div>
        <div class="sch-timeline" data-key="day${day.index}">${androidTimeline(app, day)}</div>`,
    });
  }

  // ---------- Android · week grid ----------

  const ANDROID_HOUR = 46;

  // Overlapping classes sit side by side: each takes the first lane that is free.
  function packLanes(classes) {
    const ends = [];
    const placed = classes.map((session) => {
      const free = ends.findIndex((end) => session.start >= end);
      const lane = free < 0 ? ends.length : free;
      ends[lane] = session.end ?? 0;
      return { session, lane };
    });
    return placed.map((item) => ({ ...item, lanes: ends.length }));
  }

  // The grid knows only running, done and everything else.
  const gridState = (app, day, session) => {
    const state = stateOf(app, day, session);
    return ["now", "done"].includes(state) ? state : "future";
  };

  function androidBlock(app, day, { session, lane, lanes }, position, startHour) {
    const { start, end, info, room, module } = session;
    const top = ((start - startHour * 60) / 60) * ANDROID_HOUR;
    const height = Math.max((((end ?? start) - start) / 60) * ANDROID_HOUR - 3, 18);
    const place = room ?? module;
    return `<button class="sch-block ${gridState(app, day, session)}" data-act="sheet:schedule.class:${session.id}" style="top:${top.toFixed(1)}px;height:${height.toFixed(1)}px;left:calc(${(lane / lanes) * 100}% + 2px);width:calc(${100 / lanes}% - 4px);--delay:${(0.22 + day.index * 0.055 + position * 0.045).toFixed(2)}s;--tint:${hue(app, session)}"><b>${esc(info.code)}</b>${when(height >= 34 && place, `<span>${esc(place)}</span>`)}${when(height >= 74, `<small>${format.time(start)}<br>${when(end, format.time(end))}</small>`)}</button>`;
  }

  function androidCanvas(app, layout) {
    const { visible, startHour, endHour } = layout;
    const now = minuteOf(app.now);
    const y = (minutes) => ((minutes - startHour * 60) / 60) * ANDROID_HOUR;
    const showsNow =
      visible.some(({ isToday }) => isToday) && now >= startHour * 60 && now <= endHour * 60;
    return `<div class="sch-canvas" style="height:${(endHour - startHour) * ANDROID_HOUR}px">
      <div class="sch-rail">${each(hoursOf(layout), (hour) => `<time style="top:${y(hour * 60)}px">${hour}:00</time>`)}</div>
      <div class="sch-columns">${each(hoursOf(layout), (hour) => `<hr style="top:${y(hour * 60)}px">`)}${each(
        visible,
        (day) =>
          `<div class="${day.isToday ? "today" : ""}">${each(packLanes(day.classes), (block, position) => androidBlock(app, day, block, position, startHour))}</div>`,
      )}${when(showsNow, `<i class="sch-grid-now" style="top:${y(now)}px"></i>`)}</div></div>`;
  }

  function androidAgendaRow(app, day, session, position) {
    const state = gridState(app, day, session);
    const { info, title, start, end } = session;
    const place = androidPlace(session);
    return `<button class="sch-row ${state} fade-up" style="--delay:${(0.5 + position * 0.05).toFixed(2)}s;--tint:${hue(app, session)}" data-act="sheet:schedule.class:${session.id}"><time><b>${format.time(start)}</b>${when(end, format.time(end))}</time><i></i>
      <div><strong class="clamp-1">${esc(title)}</strong>${when(place, `<p>${esc(place)}</p>`)}${when(info.teacher, `<p class="clamp-1">${esc(info.teacher)}</p>`)}</div>${when(state === "now", "<em>Agora</em>")}</button>`;
  }

  function androidGrid(app) {
    const days = week(app);
    // A class on Sunday brings Saturday along, even when it is free.
    const count = days[6].classes.length ? 7 : days[5].classes.length ? 6 : 5;
    const visible = days.slice(0, count);
    const groups = agendaGroups(visible, (day, session, position) =>
      androidAgendaRow(app, day, session, position),
    );
    const shortName = (index) => DAY_NAMES[index].slice(0, 3);
    return ui.page(app, {
      header: `<div class="sch-pinned">${androidHeader(app, days)}${gridHeader(visible, shortName)}</div>`,
      body: groups.length
        ? `${androidCanvas(app, gridLayout(visible))}<div class="sch-agenda">${each(
            groups,
            ({ day, rows }) =>
              `<section><h3 class="${day.isToday ? "today" : ""}">${DAY_NAMES[day.index]}<small>${format.day(day.date)}</small></h3>${rows}</section>`,
          )}</div>`
        : androidFree(),
    });
  }

  function androidClassSheet(app, id) {
    const { day, session } = findClass(app, id);
    const { info, title, topic, start, end } = session;
    const facts = [
      [
        "Outlined.Schedule",
        "Horário",
        `${format.time(start)}–${when(end, format.time(end))} · ${duration((end ?? start) - start)}`,
      ],
      ["Outlined.LocationOn", "Local", androidPlace(session) || "Local não divulgado"],
      ["Outlined.Person", "Professor", info.teacher],
      ["Outlined.EditNote", "Conteúdo", topic],
    ].filter(([, , value]) => value);
    return `<div class="scroll"><div class="sch-sheet" style="--tint:${hue(app, session)}"><header><code>${esc(info.code)}</code><span>${DAY_NAMES[day.index]} · ${format.day(day.date)}</span>${when(gridState(app, day, session) === "now", "<em>Agora</em>")}</header><h2>${esc(title)}</h2>
      <dl>${each(facts, ([icon, label, value]) => `<div>${md(icon, 21)}<span><dt>${label}</dt><dd class="clamp-2">${esc(value)}</dd></span></div>`)}</dl>
      <footer><button data-act="schedule.open:${info.id}">Ver disciplina</button><button data-act="close">Fechar</button></footer></div></div>`;
  }

  // ---------- Behaviour ----------

  const refreshFails = (app) => app.offline || app.outcome === "schedule.refresh-error";

  const actions = {
    day(app, index) {
      const { schedule } = app.data;
      const isToday = week(app)[index].isToday;
      schedule.day = isToday ? null : Number(index);
      schedule.expanded = "";
    },
    today(app) {
      app.data.schedule.day = null;
    },
    expand(app, id) {
      const { schedule } = app.data;
      schedule.expanded = schedule.expanded === id ? "" : id;
    },
    // The sheet gives way to the discipline.
    open(app, id) {
      app.closeSheet();
      app.push("discipline", id);
    },
    retry(app) {
      app.data.schedule.phase = "loading";
      app.after(1200, () => {
        app.data.schedule.phase = refreshFails(app) ? "error" : "ready";
      });
    },
  };

  // ---------- States ----------

  const [MONDAY, TUESDAY, WEDNESDAY, , FRIDAY, SATURDAY, SUNDAY] = DAY_NAMES.keys();
  const showing = (scheduleView) => (change, time) => (app) => {
    app.tab("schedule");
    app.data.settings = { ...app.data.settings, scheduleView };
    if (time) app.setNow(`2026-10-${time}`);
    change?.(app);
  };
  const agenda = showing("list");
  const grid = showing("grid");
  const phase = (value) => (app) => {
    app.data.schedule.phase = value;
  };
  const dayOf = (index) => (app) => {
    app.data.schedule.day = index;
  };

  // Android has the whole week with no classes when nothing is synced.
  function nothingSynced(app) {
    app.data.schedule.phase = "empty";
    app.sample.semester = null;
    freeWeek(app);
  }
  function freeWeek({ sample }) {
    sample.week = sample.week.map(() => []);
  }
  const at = (hours, minutes = 0) => hours * 60 + minutes;
  const extraClass = ({ sample }, day, id, discipline, start, end, place = {}) => {
    const added = { id, discipline, start, end, ...place };
    sample.week[day] = [...sample.week[day], added].sort((a, b) => a.start - b.start);
  };
  const busyDay = (app) => {
    extraClass(app, 3, "x1", "d5", at(6), at(7, 40), { room: "MT-09" });
    extraClass(app, 3, "x2", "d5", at(18, 30), at(20, 10), { room: "MT-09" });
  };
  const overlap = (app) =>
    extraClass(app, 3, "x3", "d5", at(11), at(12, 40), { room: "MT-09", module: "MT" });
  const noTeacher = ({ sample }) => {
    sample.discipline("d2").teacher = null;
  };
  const openSheet = (id, change, time) =>
    grid((app) => {
      change?.(app);
      app.sheet("schedule.class", id);
    }, time);

  // Opens the grid already scrolled to the list under it.
  const scrolledToAgenda = (run) => (app) => {
    run(app);
    queueMicrotask(() => {
      const list = app.el.querySelector(".sch-agenda");
      const scroll = list?.closest(".scroll");
      if (scroll) scroll.scrollTop = list.offsetTop - (app.ios ? 124 : 0);
    });
  };

  const NO_LOADING = "Android has no loading or error state: it shows whatever is saved.";

  const agendaStates = [
    { heading: "Day list · today" },
    { id: "schedule.agenda.next-class", label: "Next class in 39 minutes", run: agenda() },
    {
      id: "schedule.agenda.in-class",
      label: "In class",
      note: "Only iOS marks the running class; Android's list has no live state.",
      run: agenda(null, "01T10:45"),
    },
    {
      id: "schedule.agenda.before-first",
      label: "Before the first class",
      run: agenda(null, "01T06:50"),
    },
    {
      id: "schedule.agenda.between-classes",
      label: "Free time between classes",
      run: agenda(null, "01T12:40"),
    },
    { id: "schedule.agenda.day-over", label: "Day over", run: agenda(null, "01T19:00") },
    {
      id: "schedule.agenda.online-now",
      label: "In an online class",
      run: agenda(null, "07T15:10"),
    },
    { id: "schedule.agenda.free-today", label: "Free today", run: agenda(null, "03T10:00") },
    { heading: "Day list · other days" },
    {
      id: "schedule.agenda.monday",
      label: "Room without a building",
      run: agenda(dayOf(MONDAY)),
    },
    { id: "schedule.agenda.tuesday", label: "No place yet", run: agenda(dayOf(TUESDAY)) },
    {
      id: "schedule.agenda.wednesday",
      label: "Building in words, online class",
      run: agenda(dayOf(WEDNESDAY)),
    },
    { id: "schedule.agenda.friday", label: "Building without a room", run: agenda(dayOf(FRIDAY)) },
    { id: "schedule.agenda.weekend", label: "Free day", run: agenda(dayOf(SATURDAY)) },
    { heading: "Day list · classes" },
    {
      id: "schedule.agenda.expanded",
      label: "Class opened",
      only: "android",
      note: "On iOS a class goes straight to its discipline.",
      run: agenda((app) => {
        app.data.schedule.expanded = "EXA704-1";
      }),
    },
    { id: "schedule.agenda.no-teacher", label: "No teacher yet", run: agenda(noTeacher) },
    { id: "schedule.agenda.busy", label: "Six classes in a day", run: agenda(busyDay) },
    {
      id: "schedule.agenda.overlap",
      label: "Overlapping classes",
      run: agenda(overlap, "01T11:10"),
    },
    {
      id: "schedule.agenda.no-end-time",
      label: "Class without an end time",
      only: "ios",
      note: "Android expects every class to have one.",
      run: agenda(({ sample }) => {
        sample.week[3][1].end = null;
      }),
    },
    { heading: "Day list · loading" },
    {
      id: "schedule.agenda.loading",
      label: "First load",
      only: "ios",
      note: NO_LOADING,
      run: agenda(phase("loading")),
    },
    {
      id: "schedule.agenda.error",
      label: "Could not load",
      only: "ios",
      note: NO_LOADING,
      run: agenda(phase("error")),
    },
    { id: "schedule.agenda.empty", label: "Nothing synced yet", run: agenda(nothingSynced) },
    {
      id: "schedule.agenda.offline-with-cache",
      label: "Offline, saved week",
      note: "Both apps keep the saved week and give no sign of being offline.",
      run: agenda(),
    },
    {
      id: "schedule.agenda.refreshing",
      label: "Pulled to refresh",
      only: "ios",
      note: "Drag the page down to do it yourself. A failed refresh keeps the saved week and says nothing.",
      run: agenda((app) => app.refresh()),
    },
  ];

  const gridStates = [
    { heading: "Week grid" },
    { id: "schedule.grid.populated", label: "Regular week", run: grid() },
    { id: "schedule.grid.in-class", label: "In class", run: grid(null, "01T10:45") },
    { id: "schedule.grid.day-over", label: "Day over", run: grid(null, "01T19:00") },
    {
      id: "schedule.grid.free-today",
      label: "Free today",
      note: "Saturday has no column, so no day is marked.",
      run: grid(null, "03T10:00"),
    },
    {
      id: "schedule.grid.saturday",
      label: "Classes on Saturday",
      run: grid((app) =>
        extraClass(app, SATURDAY, "x4", "d5", at(8), at(11, 20), { room: "MT-09", module: "MT" }),
      ),
    },
    {
      id: "schedule.grid.weekend",
      label: "Classes on Saturday and Sunday",
      run: grid((app) => {
        extraClass(app, SATURDAY, "x4", "d5", at(8), at(11, 20), { room: "MT-09" });
        extraClass(app, SUNDAY, "x5", "d1", at(9), at(10, 40), { room: "LC-03" });
      }),
    },
    {
      id: "schedule.grid.early-late",
      label: "Early and night classes",
      run: grid((app) => {
        extraClass(app, TUESDAY, "x6", "d5", at(6), at(7, 40), { room: "MT-09" });
        extraClass(app, MONDAY, "x7", "d3", at(20, 40), at(22, 20), { room: "PV-22" });
      }),
    },
    {
      id: "schedule.grid.overlap",
      label: "Overlapping classes",
      note: "Android splits the column between them; iOS draws one over the other.",
      run: grid(overlap, "01T11:10"),
    },
    {
      id: "schedule.grid.short-class",
      label: "Very short classes",
      run: grid((app) => {
        extraClass(app, FRIDAY, "x8", "d1", at(14), at(14, 30), { room: "LC-03" });
        extraClass(app, FRIDAY, "x9", "d2", at(15), at(15, 50), { room: "MT-14" });
      }),
    },
    { id: "schedule.grid.free-week", label: "No classes this week", run: grid(freeWeek) },
    { heading: "Week grid · list below" },
    { id: "schedule.grid.agenda", label: "The week as a list", run: scrolledToAgenda(grid()) },
    {
      id: "schedule.grid.agenda-live",
      label: "The list during a class",
      run: scrolledToAgenda(
        grid((app) => {
          app.sample.week = app.sample.week.map((day, index) => (index === 3 ? day : []));
        }, "01T10:45"),
      ),
    },
    { heading: "Week grid · class sheet" },
    { id: "schedule.grid.sheet", label: "Class with a topic", run: openSheet("thu2") },
    {
      id: "schedule.grid.sheet-live",
      label: "Running class",
      run: openSheet("thu2", null, "01T10:45"),
    },
    { id: "schedule.grid.sheet-online", label: "Online class", run: openSheet("wed3") },
    { id: "schedule.grid.sheet-no-place", label: "No place yet", run: openSheet("tue3") },
    {
      id: "schedule.grid.sheet-no-teacher",
      label: "No teacher yet",
      run: openSheet("tue2", noTeacher),
    },
    { heading: "Week grid · loading" },
    {
      id: "schedule.grid.loading",
      label: "First load",
      only: "ios",
      note: NO_LOADING,
      run: grid(phase("loading")),
    },
    {
      id: "schedule.grid.error",
      label: "Could not load",
      only: "ios",
      note: NO_LOADING,
      run: grid(phase("error")),
    },
    { id: "schedule.grid.empty", label: "Nothing synced yet", run: grid(nothingSynced) },
  ];

  feature("schedule", {
    data: () => ({
      phase: "ready", // iOS: loading | error | empty | ready
      day: null, // the picked weekday; null follows today
      expanded: "", // Android: the opened class of the day list
      pullFrom: null,
    }),
    screens: {
      schedule: {
        ios: (app) => (isGrid(app) ? iosGrid(app) : iosAgenda(app)),
        android: (app) => (isGrid(app) ? androidGrid(app) : androidAgenda(app)),
      },
    },
    sheets: { "schedule.class": { ios: iosClassSheet, android: androidClassSheet } },
    actions,
    outcomes: [["schedule.refresh-error", "Horário: the first load fails"]],
    catalog: [
      {
        group: "Tabs",
        id: "schedule",
        title: "Horário",
        icon: "calendar-days",
        states: [...agendaStates, ...gridStates],
      },
    ],
  });
})();
