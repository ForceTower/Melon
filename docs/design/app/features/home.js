// Hoje: the day at a glance, the notices above it and the sheets that fix them.
// iOS: Features/Home · Android: ui/feature/overview, connected/UpdateReadyBanner
(() => {
  const { feature, ui, parts } = window.UNES;
  const { esc, when, each, sf, md, act, format } = ui;

  // ---------- The day, shared by both platforms ----------

  const DAY = 24 * 60;
  const weekdayOf = (date) => (date.getDay() + 6) % 7;
  const minuteOf = (date) => date.getHours() * 60 + date.getMinutes();
  // In Portuguese zero takes the singular: "0 dia", "1 dia", "2 dias".
  const plural = (count, one, other) => `${count} ${count < 2 ? one : other}`;
  const pad = (number) => `${number}`.padStart(2, "0");
  const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const oneLine = (text) => text.replaceAll(/\s*\n+\s*/g, " ");

  const dayName = (date, weekday) =>
    date.toLocaleDateString("pt-BR", { weekday }).replace(".", "").replace("-feira", "");

  const todayClasses = (app) => app.sample.classesOn(weekdayOf(app.now));
  // Upstream sometimes omits the end; iOS assumes one class hour.
  const endOf = (session) => session.end ?? session.start + 50;

  // The closest class still to start, looking up to a week ahead.
  function nextClass(app) {
    const now = minuteOf(app.now);
    for (let ahead = 0; ahead <= 7; ahead += 1) {
      const session = app.sample
        .classesOn((weekdayOf(app.now) + ahead) % 7)
        .find(({ start }) => ahead > 0 || start > now);
      if (session) return { ...session, startsIn: ahead * DAY + session.start - now };
    }
    return null;
  }

  const timeRange = ({ start, end }) => [start, end].filter(Boolean).map(format.time).join(" – ");

  // The earliest dated assessment without a grade.
  function nextExam(app) {
    const dated = app.sample.disciplines.flatMap((discipline) =>
      discipline.grades
        .filter(({ value, date }) => value == null && date)
        .map((grade) => ({ ...grade, discipline, days: format.daysUntil(grade.date, app.now) })),
    );
    return dated.filter(({ days }) => days >= 0).sort((a, b) => a.days - b.days)[0];
  }

  const openDiscipline = ({ id }) => `go:discipline:${id}`;

  // The bus line closes the class hero; with no class ahead it is a card of its own.
  const above = (html, entrance = "") =>
    when(html, `<div class="home-lead ${entrance}" style="--delay:.06s">${html}</div>`);
  const commuteLine = (app) => when(app.flags.commute, parts.commuteHero?.(app) ?? "");
  const commuteCard = (app) =>
    above(when(app.flags.commute, parts.commuteHero?.(app, { card: true }) ?? ""));
  const campusCard = (app) =>
    above(when(app.flags.campus_event, parts.campusEventCard?.(app) ?? ""), "scale-in");
  const retrospectiveCard = (app) =>
    above(when(app.flags.retrospective, parts.retrospectiveCard?.(app) ?? ""));

  // ---------- iOS ----------

  // Which class the hero spotlights: a running one until halfway through, or to the end when it is
  // the day's last; otherwise the next one.
  function iosSpotlight(app) {
    const now = minuteOf(app.now);
    const sessions = todayClasses(app);
    const current = sessions.find((session) => session.start <= now && now < endOf(session));
    const later = sessions.some(({ start }) => start > now);
    if (current && (!later || now < Math.floor((current.start + endOf(current)) / 2)))
      return { ...current, live: true, endsIn: endOf(current) - now };
    return nextClass(app);
  }

  // Under an hour "39 min", under a day "1h05", beyond that nothing.
  const countdown = (minutes) =>
    minutes >= DAY
      ? null
      : minutes >= 60
        ? [`${Math.floor(minutes / 60)}h${pad(minutes % 60)}`]
        : [minutes, "min"];

  function iosCountdown(app, { start, startsIn }) {
    const left = countdown(startsIn);
    if (left)
      return `<div class="home-count"><small>Começa em</small><b>${left[0]}${when(left[1], `<i>${left[1]}</i>`)}</b></div>`;
    const date = new Date(app.now.getTime() + startsIn * 60_000);
    return `<div class="home-count"><b>${capital(dayName(date, "short"))}</b><small>${format.time(start)}</small></div>`;
  }

  function iosProgress({ start, end, endsIn }) {
    const total = (end ?? start + 50) - start;
    return `<div class="home-progress"><div><i style="width:max(6px,${((total - endsIn) / total) * 100}%)"></i></div>
      <p><span>${format.time(start)} · iniciada</span>${when(end, `<span>${format.time(end)} · fim</span>`)}</p></div>`;
  }

  const iosMeta = (symbol, label) =>
    `<span class="home-meta">${sf(symbol, 11)}<em class="clamp-1">${esc(label)}</em></span>`;

  function iosHero(app) {
    const session = iosSpotlight(app);
    if (!session) return commuteCard(app);
    const { info, topic, room, live } = session;
    const teacher = info.teacher?.split(" ").slice(0, 2).join(" ");
    const eyebrow = live
      ? `Agora · termina em ${countdown(session.endsIn).join(" ")}`
      : "Próxima aula";
    return `<div class="home-hero scale-in" style="--delay:.1s">${ui.mesh("cool")}<div class="home-hero-body">
      <button class="home-hero-class" data-act="${openDiscipline(info)}">
        <div class="home-hero-eyebrow">${pulse()}<strong>${eyebrow}</strong><span>${timeRange(session)}</span></div>
        <div class="home-hero-title"><div><h2 class="clamp-2${!live && info.name.length > 28 ? " tight" : ""}">${esc(info.name)}</h2>${when(topic, `<p>${sf("bell", 13)}<span class="clamp-1">${esc(topic)}</span></p>`)}</div>${when(!live, iosCountdown(app, session))}</div>
        ${when(live, iosProgress(session))}
        <div class="home-hero-foot">${when(room, iosMeta("mappin.and.ellipse", `Sala ${room}`))}${when(room && teacher, "<hr>")}${when(teacher, iosMeta("person", teacher))}<b>${sf("chevron.right", 13, { weight: "semibold" })}</b></div>
      </button>${commuteLine(app)}</div></div>`;
  }

  // A green dot sending out a fading ring.
  const pulse = () => `<i class="home-pulse"></i>`;

  const widgetHead = (symbol, label, color) =>
    `<h3 style="color:${color}">${sf(symbol, 13, { weight: "semibold" })}${label}</h3>`;

  function sparkline(values, width = 118, height = 34) {
    const low = Math.min(...values);
    const span = Math.max(Math.max(...values) - low, 0.1);
    const points = values.map((value, index) => [
      (index / (values.length - 1)) * width,
      height - ((value - low) / span) * height,
    ]);
    const [x, y] = points.at(-1);
    return `<svg class="home-spark" width="${width}" height="${height}"><polyline points="${points.map((point) => point.map((n) => n.toFixed(1)).join()).join(" ")}"/><circle cx="${x}" cy="${y}" r="3"/></svg>`;
  }

  function scoreWidget({ coefficient }) {
    const { value, spark = [], delta } = coefficient ?? {};
    const rising = delta >= 0;
    return `<section class="home-widget">${widgetHead("chart.line.uptrend.xyaxis", "Score", "var(--tangerine)")}
      <div class="home-score${value == null ? " none" : ""}"><b>${format.grade(value)}</b>${when(
        Math.abs(delta) >= 0.1,
        `<span class="${rising ? "up" : "down"}">${sf(rising ? "chevron.up" : "chevron.down", 9, { weight: "bold" })}${rising ? "+" : "−"}${format.grade(Math.abs(delta))}</span>`,
      )}</div>${when(spark.length > 1, spark.length > 1 && sparkline(spark))}</section>`;
  }

  function attendanceWidget({ attendance }) {
    const remaining = attendance
      ? plural(attendance.remaining, "falta restante", "faltas restantes")
      : "Aguardando aulas";
    return `<section class="home-widget">${widgetHead("flame", "Frequência", "var(--teal)")}
      <div class="home-attendance"><div>${attendance ? `<b>${attendance.percent}<small>%</small></b>` : `<b class="none">—</b>`}<p>${remaining}</p></div>${ui.ring((attendance?.percent ?? 0) / 100, 65, { width: 7, color: attendance?.percent ? "var(--teal)" : "transparent", track: "rgb(120 120 128 / 28%)" })}</div></section>`;
  }

  // Exams run in the class's own slot, so the date carries the slot of that weekday.
  function examDate(app, { date, discipline }) {
    const slot = app.sample
      .classesOn(weekdayOf(format.date(date)))
      .find((session) => session.discipline === discipline.id);
    return [format.day(date), slot && format.time(slot.start)].filter(Boolean).join(" · ");
  }

  function examWidget(app) {
    const exam = nextExam(app);
    const head = widgetHead("calendar", "Próxima prova", "var(--magenta)");
    if (!exam)
      return `<section class="home-widget home-exam">${head}<b class="none">—</b><p class="free">Sem provas marcadas</p></section>`;
    const { days, label, discipline } = exam;
    return `<section class="home-widget home-exam">${head}<b class="${days ? "" : "today"}">${days || "Hoje"}${when(days, `<small>${days === 1 ? "dia" : "dias"}</small>`)}</b>
      <strong class="clamp-1">${esc(`${label} · ${discipline.name}`)}</strong><p>${examDate(app, exam)}</p></section>`;
  }

  function messagesWidget(app) {
    const [latest] = app.sample.messages;
    const unread = window.UNES.unreadMessages(app);
    return `<button class="home-widget home-messages" data-act="tab:messages">${ui.mesh("rose", { intensity: 0.8 })}<div>
      <header>${widgetHead("envelope", "Mensagens", "rgb(255 255 255 / 85%)")}${when(unread, `<b>${unread}</b>`)}</header>
      ${
        latest
          ? `<div class="home-sender"><i>${esc(latest.sender[0])}</i><strong class="clamp-1">${esc(latest.sender)}</strong></div><p class="clamp-2">${esc(oneLine(latest.body))}</p>`
          : `<p class="none">Sem mensagens por aqui</p>`
      }</div></button>`;
  }

  const sectionHeader = (title, label, action) =>
    `<header class="home-section"><h2>${title}</h2><button${act(action)}>${label}</button></header>`;

  function iosDay(app) {
    const now = minuteOf(app.now);
    const sessions = todayClasses(app);
    const upcoming = sessions.findIndex(({ start }) => start > now);
    const next = upcoming < 0 ? sessions.length : upcoming;
    const nowLine = (place) =>
      `<div class="home-now ${place}"><time>${app.now.getHours()}:${pad(app.now.getMinutes())}</time><i></i><hr></div>`;
    const row = ({ info, start, topic, room, ...session }, index) => {
      const done = (session.end ?? start) <= now;
      const divided = index < sessions.length - 1 || next === sessions.length;
      return `${when(index === next, nowLine(index ? "between" : "top"))}<button class="home-row${done ? " done" : ""}${index === next ? " next" : ""}${divided ? " divided" : ""}" data-act="${openDiscipline(info)}">
        <time>${format.time(start)}</time><i style="background:var(--d${info.color % 5})"></i>
        <div><strong><span class="clamp-1">${esc(info.name)}</span>${when(index === next, "<em>PRÓXIMA</em>")}</strong><p class="clamp-1">${esc(topic ?? [info.code, room && `Sala ${room}`].filter(Boolean).join(" · "))}</p></div>${sf("chevron.right", 12, { weight: "semibold" })}</button>`;
    };
    return `<section class="home-day fade-up" style="--delay:.3s">${sectionHeader("Seu dia", "Ver horário", "tab:schedule")}
      <div class="home-card">${
        sessions.length
          ? each(sessions, row) + when(next === sessions.length, nowLine("bottom"))
          : `<p class="home-free">Sem aulas hoje</p>`
      }</div></section>`;
  }

  const iosDisciplineCard = (discipline) =>
    `<button class="home-discipline" data-act="${openDiscipline(discipline)}" style="--tint:var(--d${discipline.color % 5})">
      <em>${esc(discipline.code)}</em><strong class="clamp-2">${esc(discipline.name)}</strong><small>Parcial</small><b class="${discipline.average == null ? "none" : ""}">${format.grade(discipline.average)}</b></button>`;

  const iosCarousel = ({ disciplines }) =>
    when(
      disciplines.length,
      `<section class="home-disciplines fade-up" style="--delay:.38s">${sectionHeader("Turmas", "Ver todas", "tab:disciplines")}<div class="hscroll">${each(disciplines, iosDisciplineCard)}</div></section>`,
    );

  function updatedLabel(minutes) {
    if (minutes < 1.5) return "Atualizado agora";
    if (minutes < 60) return `Atualizado há ${Math.floor(minutes)} min`;
    if (minutes < DAY) return `Atualizado há ${Math.floor(minutes / 60)}h`;
    return `Atualizado há ${Math.floor(minutes / DAY)}d`;
  }

  // One notice at a time, the most fundamental problem first.
  function iosNotice(app) {
    const { expired, blocked, issuer, passwordChanged } = app.data.session;
    const banner = expired
      ? {
          tone: "danger",
          title: "Sessão expirada",
          text: "Entre novamente para retomar a sincronização.",
          actionLabel: "Entrar",
          action: "session.open:session.expired",
        }
      : blocked
        ? {
            title: `${issuer ?? "Sua rede"} está bloqueando a sincronização`,
            text: "Mostrando dados salvos. Use dados móveis ou outra rede Wi-Fi.",
            actionLabel: "Saiba mais",
            action: "session.open:session.interception",
          }
        : passwordChanged && {
            title: "Sincronização pausada",
            text: "Atualize sua senha do portal para retomar a sincronização.",
            actionLabel: "Atualizar",
            action: "session.open:session.reauth",
          };
    return when(banner, banner && `<div class="home-notice">${ui.banner(app, banner)}</div>`);
  }

  function iosContent(app) {
    const { synced } = app.data.home;
    const eyebrow = `${capital(dayName(app.now, "long"))} · ${format.day(app.now)}`;
    return `<p class="home-eyebrow fade-up" style="--delay:.02s">${eyebrow}</p>
      <div class="home-stack">
        ${campusCard(app)}
        ${retrospectiveCard(app)}
        ${iosHero(app)}
        <div class="home-widgets fade-up" style="--delay:.2s">${scoreWidget(app.sample)}${attendanceWidget(app.sample)}${examWidget(app)}${messagesWidget(app)}</div>
        ${iosDay(app)}
      </div>
      ${iosCarousel(app.sample)}
      <p class="home-updated fade-up" style="--delay:.46s">${updatedLabel(synced)}</p>`;
  }

  function iosHome(app) {
    const { home } = app.data;
    const notice = iosNotice(app);
    const waiting = {
      loading: () => ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" }),
      error: () =>
        ui.placeholder({
          title: "Não deu para carregar seu dia",
          text: "Sem conexão. Verifique sua internet.",
          actionLabel: "Tentar novamente",
          action: "home.retry",
        }),
    }[home.phase];
    return ui.page(app, {
      title: "Hoje",
      large: true,
      refresh: "home.refresh",
      trailing: `<button class="home-avatar" data-act="tab:me" aria-label="Eu"><i>${esc(app.sample.student.name[0] ?? "•")}</i></button>`,
      backdrop: `<div class="home-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`,
      body: notice + (waiting ? `<div class="home-center">${waiting()}</div>` : iosContent(app)),
    });
  }

  // ---------- Android ----------

  // Each class of today with its state: done, now, next or later.
  function androidToday(app) {
    const now = minuteOf(app.now);
    const sessions = todayClasses(app);
    const next = sessions.find(({ start }) => start > now);
    return sessions.map((session) => ({
      ...session,
      state:
        session.end && session.start <= now && now < session.end
          ? "now"
          : session.start <= now
            ? "done"
            : session.start === next.start
              ? "next"
              : "later",
    }));
  }

  const heroChip = (icon, label) => `<span class="home-chip">${md(icon, 15)}${label}</span>`;

  const heroRows = (session) =>
    `<ul>${each(
      [
        ["Outlined.Schedule", timeRange(session)],
        ["Outlined.LocationOn", session.room],
        ["Outlined.Person", session.info.teacher],
      ].filter(([, label]) => label),
      ([icon, label]) => `<li>${md(icon, 19)}<span class="clamp-1">${esc(label)}</span></li>`,
    )}</ul>`;

  function startsInLabel(minutes) {
    if (minutes < 60) return `em ${minutes} min`;
    return minutes < DAY
      ? `em ${Math.floor((minutes + 30) / 60)}h`
      : `em ${Math.floor(minutes / DAY)}d`;
  }

  const upcomingHero = (session) => `
    <header><strong>Próxima aula</strong>${heroChip("Outlined.Schedule", startsInLabel(session.startsIn))}</header>
    <h2>${esc(session.info.name)}</h2>${heroRows(session)}
    <button class="home-details" data-act="${openDiscipline(session.info)}">Ver detalhes da turma${md("Rounded.ChevronRight", 18)}</button>`;

  function liveHero(app, session) {
    const left = session.end - minuteOf(app.now);
    const percent = Math.round((1 - left / (session.end - session.start)) * 100);
    const endsIn = left < 60 ? `${left} min` : `${Math.floor(left / 60)}h${pad(left % 60)}`;
    return `<header class="live">${pulse()}<strong>Agora</strong>${heroChip("Outlined.Timelapse", `termina em ${endsIn}`)}</header>
      <h2>${esc(session.info.name)}</h2>${heroRows(session)}
      <div class="home-progress"><p><span>Progresso da aula</span><b>${percent}%</b></p><div><i style="width:${percent}%"></i></div></div>`;
  }

  function doneHero(app, count) {
    const date = new Date(app.now.getTime() + DAY * 60_000);
    const [first, ...others] = app.sample.classesOn(weekdayOf(date));
    const rest = app.now.getHours() >= 18 ? "da noite" : "do dia";
    const more = when(others.length, `+${plural(others.length, "aula", "aulas")}`);
    return `<header class="done">${md("Outlined.TaskAlt", 17)}<strong>Dia concluído</strong></header>
      <h3>${count === 1 ? "Você concluiu a aula de hoje 🎉" : `Você concluiu as ${count} aulas de hoje 🎉`}</h3>
      <p>Aproveite o resto ${rest}, ${esc(app.sample.student.firstName)}.</p>
      ${when(
        first,
        first &&
          `<hr><small>Amanhã · ${dayName(date, "short")}, ${format.day(date)}</small>
          <div class="home-tomorrow"><time><b>${format.time(first.start).slice(0, 2)}</b>:${format.time(first.start).slice(3)}</time><span><strong class="clamp-1">${esc(first.info.name)}</strong><em class="clamp-1">${esc([first.room, more].filter(Boolean).join(" · "))}</em></span></div>`,
      )}`;
  }

  // Precedence: a running class, then a finished day, then the next class.
  function androidHero(app, sessions) {
    const live = sessions.find(({ state }) => state === "now");
    const done = sessions.length > 0 && sessions.every(({ state }) => state === "done");
    const next = nextClass(app);
    const content = live
      ? liveHero(app, live)
      : done
        ? doneHero(app, sessions.length)
        : next && upcomingHero(next);
    if (!content) return commuteCard(app);
    return `<div class="home-hero scale-in" style="--delay:.14s">${ui.mesh(done ? "dusk" : "hero")}<div class="home-hero-body">${content}${commuteLine(app)}</div></div>`;
  }

  const stretchEyebrow = (label) =>
    `<h3 class="home-stretch-eyebrow">${md("Rounded.Bolt", 16)}${label}</h3>`;

  // The next assessment, or the days to the end of the semester in its last thirty.
  function finalStretch(app) {
    const { semester } = app.sample;
    const exam = nextExam(app);
    if (exam) {
      const date = format.date(exam.date);
      return `<section class="home-stretch exam fade-up" style="--delay:.55s"><header>${stretchEyebrow("Próxima prova")}<em>${esc(exam.name)}</em></header>
        <p class="home-days"><b>${exam.days}</b>${exam.days < 2 ? "dia" : "dias"}</p><strong>${esc(exam.discipline.name)}</strong><small>${capital(dayName(date, "short"))}, ${format.day(date)}</small></section>`;
    }
    const days = semester ? format.daysUntil(semester.end, app.now) : -1;
    if (days < 0 || days > 30) return "";
    return `<section class="home-stretch semester fade-up" style="--delay:.55s"><b>${days}</b><div>${stretchEyebrow("Reta final")}<p><strong>${plural(days, "dia", "dias")}</strong> para o fim do semestre ${semester.code}</p></div></section>`;
  }

  const STATE_MARK = {
    done: () => md("Rounded.CheckCircle", 20, { color: "var(--status-ok)" }),
    now: () => "<em>Agora</em>",
    next: () => "<em>Próxima</em>",
    later: () => md("Rounded.ChevronRight", 20, { color: "var(--outline-variant)" }),
  };

  const androidRow = ({ info, start, end, room, state }) =>
    `<li class="home-slot ${state}"><time>${format.time(start)}${when(end, `<small>${format.time(end)}</small>`)}</time><i></i>
      <button data-act="${openDiscipline(info)}"><span><strong class="clamp-1">${esc(info.name)}</strong>${when(room, `<small class="clamp-1">${esc(room)}</small>`)}</span>${STATE_MARK[state]()}</button></li>`;

  const androidDay = (app, sessions) =>
    `<section class="home-day fade-up" style="--delay:.64s"><button class="home-section" data-act="tab:schedule"><h2>Seu dia</h2>${when(
      sessions.length,
      `<span>${capital(app.now.toLocaleDateString("pt-BR", { weekday: "long" }))} · ${plural(sessions.length, "aula", "aulas")}</span>`,
    )}</button>${sessions.length ? `<ul>${each(sessions, androidRow)}</ul>` : `<p class="home-free">Sem aulas hoje</p>`}</section>`;

  function messageAge(app, message) {
    const minutes = Math.max(0, Math.floor((app.now - new Date(message.at)) / 60_000));
    if (minutes < 1) return "agora";
    if (minutes < 60) return `${minutes}min`;
    return minutes < DAY ? `${Math.floor(minutes / 60)}h` : `${Math.floor(minutes / DAY)}d`;
  }

  function androidMessages(app) {
    const [latest] = app.sample.messages;
    if (!latest) return "";
    const unread = window.UNES.unreadMessages(app);
    const monogram = latest.sender
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("");
    return `<section class="home-messages fade-up" style="--delay:.92s"><h2>Mensagens${when(unread, `<b>${unread}</b>`)}</h2>
      <button data-act="tab:messages"><i>${esc(monogram)}</i><span><strong class="clamp-1">${esc(latest.sender)}</strong><small class="clamp-1">${esc(latest.subject ?? oneLine(latest.body))}</small></span><aside><time>${messageAge(app, latest)}</time><em></em></aside></button></section>`;
  }

  function androidNotice(app) {
    const { expired, blocked, issuer, passwordChanged } = app.data.session;
    if (expired)
      return ui.banner(app, {
        tone: "danger",
        title: "Sessão expirada",
        text: "Entre novamente para retomar a sincronização.",
        action: "session.open:session.expired",
      });
    if (blocked)
      return ui.banner(app, {
        title: `${issuer ?? "Sua rede"} está bloqueando a sincronização`,
        text: "Mostrando dados salvos. Use dados móveis ou outra rede Wi-Fi.",
        symbol: "Filled.GppMaybe",
        action: "session.open:session.interception",
      });
    return when(
      passwordChanged,
      ui.banner(app, {
        title: "Sincronização pausada",
        text: "Atualize sua senha do portal para retomar a sincronização.",
        action: "session.open:session.reauth",
      }),
    );
  }

  // ---------- Android: a connected watch without the app ----------

  const WATCH_TITLE = "UNES no seu relógio";
  const watchTile = `<i class="home-watch-tile">${md("Rounded.Watch", 18)}</i>`;

  const watchCard = ({ watch, watchDismissed }) =>
    when(
      watch && !watchDismissed,
      `<div class="home-watch"><button data-act="home.installOnWatch">${watchTile}<span><strong class="t-title-s">${WATCH_TITLE}</strong><small class="t-body-s">Instale no ${esc(watch)} e veja suas aulas no pulso.</small></span></button>
        <button class="home-watch-close" data-act="home.dismissWatch" aria-label="Dispensar">${md("Rounded.Close", 18)}</button></div>`,
    );

  const watchSheet = (app) =>
    `<div class="scroll"><div class="home-watch-sheet"><header>${watchTile}<h2 class="t-headline-s">${WATCH_TITLE}</h2></header>
      <p class="t-body-m">A próxima aula, o seu dia e as mensagens direto no pulso. O ${esc(app.data.home.watch)} está conectado, mas ainda não tem o UNES.</p>
      <p class="t-body-m">A Play Store abre no relógio para você concluir a instalação.</p>
      <footer>${ui.button(app, "Instalar no relógio", { arrow: true, action: "home.installOnWatch" })}${ui.button(app, "Agora não", { tone: "neutral", action: "close" })}</footer></div></div>`;

  const updateBanner = () =>
    `<div class="home-update"><span><strong>Atualização pronta</strong><small>Uma nova versão do UNES já foi baixada.</small></span><button data-act="state:home.populated">Reiniciar</button><button data-act="home.dismissUpdate" aria-label="Dispensar">${md("Filled.Close", 20)}</button></div>`;

  function androidHome(app) {
    const { student } = app.sample;
    const hour = app.now.getHours();
    const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
    const sessions = androidToday(app);
    const header = `<div class="home-header"><div><p>${dayName(app.now, "short")}, ${format.day(app.now)}</p><h1>${greeting}, ${esc(student.firstName)}</h1>${when(student.course, `<small class="clamp-1">${esc(student.course)}</small>`)}</div><button data-act="tab:me" aria-label="Sua conta">${esc(student.initials)}</button></div>`;
    return ui.page(app, {
      header,
      body: `<div class="home-body">${androidNotice(app)}
        ${campusCard(app)}${retrospectiveCard(app)}${androidHero(app, sessions)}${watchCard(app.data.home)}${finalStretch(app)}${androidDay(app, sessions)}${androidMessages(app)}</div>`,
      footer: when(app.data.home.updateReady, updateBanner()),
    });
  }

  // ---------- Sheets: sign in again, new portal password, blocked network ----------

  const canSubmit = ({ session }, needsUser) =>
    Boolean(session.password && (!needsUser || session.username)) && !session.busy;

  const eye = (app, { visible }) =>
    `<button class="home-eye" data-act="session.reveal" aria-label="${visible ? "Ocultar senha" : "Mostrar senha"}">${
      app.ios
        ? sf(visible ? "eye.slash" : "eye", 15, { weight: "regular" })
        : md(visible ? "Filled.VisibilityOff" : "Filled.Visibility", 24)
    }</button>`;

  const input = (name, { value, type = "text", placeholder = " ", submit, onInput, disabled }) =>
    `<input type="${type}" name="${name}" value="${esc(value)}" placeholder="${placeholder}" autocomplete="off" spellcheck="false" data-bind="session.${name}"${ui.attr("data-input", onInput)}${ui.attr("data-submit", submit)}${disabled ? " disabled" : ""}>`;

  const iosField = (symbol, label, control, accessory = "") =>
    `<label class="home-field">${sf(symbol, 16, { weight: "regular" })}<span><small>${label}</small>${control}</span>${accessory}</label>`;

  const androidField = (label, control, accessory = "") =>
    `<label class="home-field">${control}<span>${label}</span>${accessory}</label>`;

  const passwordInput = (app, { submit, onInput }) => {
    const { password, visible, busy } = app.data.session;
    return input("password", {
      value: password,
      type: visible ? "text" : "password",
      placeholder: app.ios ? "••••••••" : " ",
      submit,
      onInput,
      disabled: app.android && busy,
    });
  };

  const sheetHeader = (app, { title, text, tone, icon }) =>
    app.ios
      ? `<header style="--tone:var(--${tone})"><i>${sf(icon.ios, 14, { weight: "bold" })}</i><div><h2>${title}</h2><p>${text}</p></div></header>`
      : `<header style="--tone:var(--status-${tone === "danger" ? "bad" : "warn"})"><i>${md(icon.android, 18)}</i><h2>${title}</h2></header><p>${text}</p>`;

  // The shared shape of the three sheets: header, fields, error, buttons, "Agora não".
  function sheet(app, { header, body, error, label, action, enabled, extra = "" }) {
    const { busy } = app.data.session;
    const cancel = app.ios
      ? `<button class="home-later" data-act="close"${busy ? " disabled" : ""}>Agora não</button>`
      : ui.button(app, "Agora não", { tone: "neutral", action: "close" });
    return `<div class="scroll"><div class="home-sheet">${sheetHeader(app, header)}${body}${when(error, `<p class="home-error">${esc(error)}</p>`)}
      <footer>${ui.button(app, label, { arrow: true, loading: busy, disabled: !enabled, action })}${extra}${cancel}</footer></div></div>`;
  }

  function expiredSheet(app) {
    const { session } = app.data;
    const user = input("username", {
      value: session.username,
      placeholder: app.ios ? "seu.usuario" : " ",
      onInput: "session.typed",
      disabled: app.android && session.busy,
    });
    const password = passwordInput(app, { submit: "session.signIn", onInput: "session.typed" });
    return sheet(app, {
      header: {
        title: "Sessão expirada",
        text: "Seus dados continuam aqui. Entre novamente para voltar a sincronizar.",
        tone: "danger",
        icon: { ios: "exclamationmark.triangle.fill", android: "Filled.Warning" },
      },
      body: app.ios
        ? `<div class="home-fields focusable">${iosField("person", "Usuário", user)}${iosField("lock", "Senha", password, eye(app, session))}</div>`
        : androidField("Usuário", user) + androidField("Senha", password, eye(app, session)),
      error: session.error,
      label: "Entrar",
      action: "session.signIn",
      enabled: canSubmit(app.data, true),
      extra: ui.button(app, "Entrar com passkey", {
        tone: "neutral",
        icon: app.ios ? sf("person.badge.key", 17) : "",
        disabled: app.ios && session.busy,
        action: "session.passkey",
      }),
    });
  }

  function reauthSheet(app) {
    const { session } = app.data;
    const { username } = app.sample.student;
    const password = passwordInput(app, { submit: "session.changePassword" });
    return sheet(app, {
      header: {
        title: "Atualizar senha",
        text: "Sua senha do portal mudou. Informe a nova para voltarmos a sincronizar.",
        tone: "warn",
        icon: { ios: "key.horizontal.fill", android: "Filled.Warning" },
      },
      body: app.ios
        ? `<div class="home-fields">${iosField("person", "Usuário", `<b>${esc(username)}</b>`)}${iosField("lock", "Senha", password, eye(app, session))}</div>`
        : androidField("Usuário", `<input value="${esc(username)}" disabled>`) +
          androidField("Nova senha", password, eye(app, session)),
      error: session.error,
      label: "Confirmar",
      action: "session.changePassword",
      enabled: canSubmit(app.data),
    });
  }

  function interceptionSheet(app) {
    const { issuer, busy, stillBlocked } = app.data.session;
    const who = issuer
      ? `${issuer}, comum em redes de universidades e empresas,`
      : "Um filtro desta rede, comum em universidades e empresas,";
    return sheet(app, {
      header: {
        title: "Sua rede está inspecionando o tráfego",
        text: `${esc(who)} está interceptando a conexão segura com o UNES. Seus dados continuam salvos, mas não atualizam enquanto você estiver nessa rede.`,
        tone: "warn",
        icon: { ios: "exclamationmark.shield.fill", android: "Filled.GppMaybe" },
      },
      body: `<p class="home-hint">Troque para dados móveis ou outra rede e tente de novo.</p>`,
      error: when(stillBlocked, "A conexão ainda está bloqueada. Confira se você trocou de rede."),
      label: "Tentar novamente",
      action: "session.retry",
      enabled: !busy,
    });
  }

  // ---------- Behaviour ----------

  const refreshFails = (app) => app.offline || app.outcome === "home.refresh-error";

  // A failed refresh leaves the saved day alone; only the update time stays behind.
  function refresh(app) {
    app.refresh(() => {
      if (!refreshFails(app)) app.data.home.synced = 0;
    });
  }

  const WATCH_OPENED = "Continue a instalação no relógio";
  const WATCH_FAILED = "Não foi possível abrir a Play Store no relógio";

  const homeActions = {
    refresh,
    retry(app) {
      app.data.home.phase = "loading";
      app.after(1200, () => {
        app.data.home.phase = refreshFails(app) ? "error" : "ready";
        app.data.home.synced = 0;
      });
    },
    dismissUpdate(app) {
      app.data.home.updateReady = false;
    },
    // The card stays until the watch has the app; only the X hides it for good.
    installOnWatch(app) {
      const failed = app.outcome === "home.watch-error";
      app.after(700, () => {
        if (app.sheetStack.at(-1)?.name === "home.watch") app.closeSheet();
        app.toast(failed ? WATCH_FAILED : WATCH_OPENED, { ms: 3500 });
      });
    },
    dismissWatch(app) {
      app.data.home.watchDismissed = true;
    },
  };

  const blankForm = () => ({
    username: "",
    password: "",
    visible: false,
    busy: false,
    error: null,
    stillBlocked: false,
    warnedEmail: null,
  });

  const LOGIN_ERRORS = {
    wrong: {
      ios: "Usuário ou senha incorretos. Confira suas credenciais do SAGRES.",
      android: "Usuário ou senha incorretos.",
    },
    offline: {
      ios: "Sem conexão. Verifique sua internet e tente de novo.",
      android: "Sem conexão. Verifique sua internet.",
    },
    "other-account": {
      ios: "Essa é outra conta. Para trocar de conta, saia primeiro em Eu.",
      android: "Essa é outra conta. Para trocar de conta, saia primeiro em Eu.",
    },
    // The server's own message, if it sent one, takes this place on Android.
    server: {
      ios: "Não foi possível entrar agora. Tente novamente em instantes.",
      android: "Algo deu errado. Tente novamente.",
    },
    "no-passkey": {
      ios: "Passkey não é suportada neste dispositivo.",
      android: "Passkey não é suportada neste dispositivo.",
    },
    clock: {
      android:
        "A data e hora do seu dispositivo parecem estar incorretas. Verifique e tente novamente.",
    },
    email: { android: "Use o nome de usuário, email geralmente não funciona aqui" },
  };

  const REAUTH_ERRORS = {
    wrong: "Senha incorreta. Verifique e tente novamente.",
    portal: "O portal não respondeu. Tente novamente em instantes.",
    offline: "Sem conexão. Verifique sua internet e tente de novo.",
  };

  const PASSWORD_UPDATED = "Senha atualizada — sincronizando seus dados";

  // Runs one request of the open sheet: spinner, then its error or `done`.
  function submit(app, failure, done) {
    const { session } = app.data;
    session.busy = true;
    session.error = null;
    app.after(1500, () => {
      // The person may have swiped the sheet away meanwhile.
      if (!session.busy) return;
      session.busy = false;
      session.error = failure();
      if (!session.error) done();
    });
  }

  function signIn(app, failure) {
    submit(app, failure, () => {
      app.closeSheet();
      app.data.session.expired = false;
      refresh(app);
    });
  }

  function loginFailure(app) {
    const kind = app.offline ? "offline" : app.outcome.match(/^session\.login-(.+)/)?.[1];
    return LOGIN_ERRORS[kind]?.[app.platform] ?? null;
  }

  const sessionActions = {
    // iOS puts the cursor in the password of the portal sheet as it opens.
    open(app, name) {
      app.sheet(name);
      if (app.ios && name === "session.reauth")
        app.after(450, () => app.el.querySelector(".home-field input")?.focus());
    },
    // Typing clears a failed sign-in on Android; iOS keeps the message until the next attempt.
    typed(app) {
      if (app.android) app.data.session.error = null;
    },
    reveal(app) {
      app.data.session.visible = !app.data.session.visible;
    },
    signIn(app) {
      const { session } = app.data;
      if (!canSubmit(app.data, true)) return;
      const typedEmail = session.username.includes("@") && session.username;
      if (app.android && typedEmail && session.warnedEmail !== typedEmail) {
        session.warnedEmail = typedEmail;
        session.error = LOGIN_ERRORS.email.android;
        return;
      }
      signIn(app, () => loginFailure(app));
    },
    passkey(app) {
      const { session } = app.data;
      if (session.busy) return;
      session.error = null;
      if (app.outcome === "session.login-no-passkey") session.error = loginFailure(app);
      else app.sheet("system.passkey", { mode: "signin", action: "session.passkeyChosen" });
    },
    passkeyChosen(app) {
      signIn(app, () => loginFailure(app));
    },
    changePassword(app) {
      if (!canSubmit(app.data)) return;
      const failure = () =>
        REAUTH_ERRORS[app.offline ? "offline" : app.outcome.match(/^session\.password-(.+)/)?.[1]];
      submit(app, failure, () => {
        app.closeSheet();
        app.data.session.passwordChanged = false;
        if (app.android) app.toast(PASSWORD_UPDATED, { ms: 3500 });
        // The server brings the sync forward; iOS gives it a beat before pulling.
        else app.after(2000, () => refresh(app));
      });
    },
    retry(app) {
      const { session } = app.data;
      session.stillBlocked = false;
      submit(
        app,
        () => null,
        () => {
          session.stillBlocked = app.offline || app.outcome === "session.still-blocked";
          if (session.stillBlocked) return;
          app.closeSheet();
          session.blocked = false;
          refresh(app);
        },
      );
    },
  };

  // ---------- States ----------

  const home = (change) => (app) => {
    app.tab("home");
    change?.(app);
  };
  const at = (time, change) =>
    home((app) => {
      app.setNow(time);
      change?.(app);
    });
  const sampled = (change) => home((app) => change(app.sample, app));

  // Opens a state already scrolled to a section that starts below the fold.
  const scrolledTo = (selector, run) => (app) => {
    run(app);
    queueMicrotask(() => {
      const target = app.el.querySelector(selector);
      const scroll = target?.closest(".scroll");
      if (!scroll) return;
      const box = target.getBoundingClientRect();
      const view = scroll.getBoundingClientRect();
      if (box.bottom > view.bottom - (app.ios ? 100 * app.scale : 0))
        scroll.scrollTop += (box.top - view.top) / app.scale - (app.ios ? 124 : 16);
    });
  };

  // Changes the class the hero spotlights on Thursday morning.
  const heroClass = (change) =>
    sampled((sample) => {
      const session = sample.week[3][1];
      change(session, sample.discipline(session.discipline));
    });

  const noExams = (sample) => {
    for (const { grades } of sample.disciplines) for (const grade of grades) grade.date = null;
  };
  // iOS keeps the exam among the widgets, Android on its own card.
  const widgets = (change) => scrolledTo(".home-widgets, .home-stretch", sampled(change));
  const examOn = (date) =>
    widgets((sample) => {
      noExams(sample);
      sample.discipline("d4").grades[0].date = date;
    });

  // The semester is on the timetable, but nothing was graded or taught yet.
  function newSemester(sample) {
    noExams(sample);
    Object.assign(sample, { coefficient: null, attendance: null, messages: [] });
    for (const discipline of sample.disciplines) discipline.average = null;
  }

  function nothingSynced(sample) {
    newSemester(sample);
    sample.week = sample.week.map(() => []);
    sample.disciplines = [];
    sample.semester = null;
    Object.assign(sample.student, { name: "", initials: "?", course: null });
  }

  const notice = (flags) => home((app) => Object.assign(app.data.session, flags));

  const watchNearby = (change) =>
    home((app) => {
      app.data.home.watch = "Pixel Watch 3";
      change?.(app);
    });
  const watchToast = (text) =>
    scrolledTo(
      ".home-watch",
      watchNearby((app) => app.toast(text, { sticky: true })),
    );

  // A sheet over the notice that opens it. `form` is what the person already did in it.
  const opened = (name, flags, form, change) => (app) => {
    notice({ ...flags, ...form })(app);
    app.sheet(name);
    change?.(app);
  };
  const signInSheet = (form, change) => opened("session.expired", { expired: true }, form, change);
  const passwordSheet = (form, change) =>
    opened("session.reauth", { passwordChanged: true }, form, change);
  const blockedSheet = (form) => opened("session.interception", { blocked: true }, form);

  const TYPED = { username: "mariana.nogueira", password: "corujinha26" };
  const loginError = (kind, form = TYPED) =>
    signInSheet(form, (app) => {
      app.data.session.error = LOGIN_ERRORS[kind][app.platform];
    });
  const typing = (app) => app.showKeyboard("text");

  feature("home", {
    data: () => ({
      phase: "ready", // iOS: loading | error | ready
      synced: 2, // minutes since the last refresh
      updateReady: false,
      watch: null, // Android: the name of a connected watch that lacks the app
      watchDismissed: false,
    }),
    screens: { home: { ios: iosHome, android: androidHome } },
    sheets: { "home.watch": { android: watchSheet } },
    actions: homeActions,
    outcomes: [
      ["home.refresh-error", "Hoje: the refresh fails"],
      ["home.watch-error", "Hoje: the watch does not open the Play Store (Android)"],
    ],
    catalog: [
      {
        group: "Tabs",
        id: "home",
        title: "Hoje",
        icon: "house",
        states: [
          { heading: "Through the day" },
          { id: "home.populated", label: "Next class in 39 minutes", run: home() },
          {
            id: "home.about-to-start",
            label: "Class about to start",
            run: at("2026-10-01T10:19"),
          },
          { id: "home.in-class", label: "In class", run: at("2026-10-01T10:45") },
          {
            id: "home.in-class-second-half",
            label: "Second half of a class",
            note: "Halfway through a class iOS already counts down to the next one; Android keeps the running class.",
            run: at("2026-10-01T11:30"),
          },
          {
            id: "home.between-classes",
            label: "Between classes, hours to go",
            run: at("2026-10-01T12:30"),
          },
          { id: "home.last-class", label: "Last class of the day", run: at("2026-10-01T17:20") },
          {
            id: "home.day-done",
            label: "Day done, class tomorrow",
            run: at("2026-10-01T19:00"),
          },
          {
            id: "home.day-done-free",
            label: "Day done, nothing tomorrow",
            run: at("2026-10-02T12:30"),
          },
          {
            id: "home.day-done-single",
            label: "Only class of the day done",
            run: at("2026-10-01T10:00", ({ sample }) => {
              sample.week[3] = sample.week[3].slice(0, 1);
              sample.week[4] = sample.week[4].slice(1);
            }),
          },
          {
            id: "home.no-classes-today",
            label: "Saturday, next class on Monday",
            run: at("2026-10-03T10:00"),
          },
          {
            id: "home.class-tomorrow",
            label: "Sunday, class tomorrow",
            run: at("2026-10-04T10:00"),
          },
          {
            id: "home.class-in-days",
            label: "Next class days away",
            run: at("2026-10-02T14:00", ({ sample }) => {
              sample.week = sample.week.map((day, index) => (index === 3 ? day : []));
            }),
          },
          { heading: "Class details" },
          {
            id: "home.no-room",
            label: "No room yet",
            run: heroClass((session) => {
              session.room = null;
            }),
          },
          {
            id: "home.no-teacher",
            label: "No teacher yet",
            run: heroClass((session, info) => {
              info.teacher = null;
            }),
          },
          {
            id: "home.bare-class",
            label: "No topic, room or teacher",
            run: heroClass((session, info) => {
              Object.assign(session, { room: null, topic: null });
              info.teacher = null;
            }),
          },
          {
            id: "home.no-end-time",
            label: "Class without an end time",
            note: "iOS assumes one class hour; Android treats it as over once it starts.",
            run: at("2026-10-01T10:45", ({ sample }) => {
              sample.week[3][1].end = null;
            }),
          },
          {
            id: "home.long-name",
            label: "Long discipline name",
            run: at("2026-10-01T13:10"),
          },
          { heading: "Score and attendance" },
          {
            id: "home.score-down",
            label: "Score went down",
            only: "ios",
            note: "Android shows the score in Eu.",
            run: widgets((sample) => {
              sample.coefficient = { value: 7.8, spark: [8.0, 8.4, 8.5, 8.2, 7.8], delta: -0.4 };
            }),
          },
          {
            id: "home.score-first",
            label: "First grade, no history",
            only: "ios",
            note: "Android shows the score in Eu.",
            run: widgets((sample) => {
              sample.coefficient = { value: 8.3, spark: [8.3] };
            }),
          },
          {
            id: "home.attendance-low",
            label: "One absence left",
            only: "ios",
            note: "Android shows attendance in Eu.",
            run: widgets((sample) => {
              sample.attendance = { percent: 76, remaining: 1 };
            }),
          },
          {
            id: "home.attendance-limit",
            label: "No absences left",
            only: "ios",
            note: "Android shows attendance in Eu.",
            run: widgets((sample) => {
              sample.attendance = { percent: 71, remaining: 0 };
            }),
          },
          { heading: "Next assessment" },
          { id: "home.exam-today", label: "Exam today", run: examOn("2026-10-01") },
          { id: "home.exam-tomorrow", label: "Exam tomorrow", run: examOn("2026-10-02") },
          { id: "home.exam-none", label: "No exam in sight", run: widgets(noExams) },
          {
            id: "home.final-stretch",
            label: "Last weeks of the semester",
            only: "android",
            note: "iOS has no such card.",
            run: at("2026-11-26T09:41", ({ sample }) => noExams(sample)),
          },
          { heading: "Messages" },
          {
            id: "home.messages-read",
            label: "Everything read",
            run: scrolledTo(
              ".home-messages",
              sampled((sample) => {
                for (const message of sample.messages) message.unread = false;
              }),
            ),
          },
          {
            id: "home.messages-none",
            label: "No messages",
            run: widgets((sample) => {
              sample.messages = [];
            }),
          },
          { heading: "Your day and disciplines" },
          {
            id: "home.day-list",
            label: "Today's classes",
            run: scrolledTo(".home-day", home()),
          },
          {
            id: "home.day-list-live",
            label: "Today's classes, one running",
            run: scrolledTo(".home-day", at("2026-10-01T10:45")),
          },
          {
            id: "home.day-list-morning",
            label: "Before the first class",
            run: scrolledTo(".home-day", at("2026-10-01T06:50")),
          },
          {
            id: "home.day-list-done",
            label: "All classes done",
            run: scrolledTo(".home-day", at("2026-10-01T19:00")),
          },
          {
            id: "home.day-list-empty",
            label: "No classes today",
            run: scrolledTo(".home-day", at("2026-10-03T10:00")),
          },
          {
            id: "home.disciplines",
            label: "Disciplines carousel",
            only: "ios",
            note: "Android lists the disciplines only in Turmas.",
            run: scrolledTo(".home-disciplines", home()),
          },
          { heading: "Loading and sync" },
          {
            id: "home.loading",
            label: "First load",
            only: "ios",
            note: "Android has no loading state: it fills in as the saved data arrives.",
            run: home((app) => {
              app.data.home.phase = "loading";
            }),
          },
          {
            id: "home.error",
            label: "Could not load",
            only: "ios",
            note: "Android has no error state: it stays as it is with nothing synced.",
            run: home((app) => {
              app.data.home.phase = "error";
            }),
          },
          {
            id: "home.new-semester",
            label: "Semester just started",
            run: sampled(newSemester),
          },
          {
            id: "home.empty",
            label: "Nothing synced yet",
            run: sampled(nothingSynced),
          },
          {
            id: "home.refreshing",
            label: "Pulled to refresh",
            only: "ios",
            note: "Drag the page down to do it yourself. Android refreshes on its own.",
            run: home(refresh),
          },
          {
            id: "home.offline-with-cache",
            label: "Offline, saved data",
            note: "Saved data keeps every card. On iOS only the update time at the end gives it away; Android has no sign of it.",
            run: scrolledTo(
              ".home-disciplines",
              home((app) => {
                app.data.home.synced = 47;
              }),
            ),
          },
          {
            id: "home.stale",
            label: "Not refreshed for two days",
            only: "ios",
            note: "Android does not show when it last synced.",
            run: scrolledTo(
              ".home-disciplines",
              home((app) => {
                app.data.home.synced = 2 * DAY + 30;
              }),
            ),
          },
          { heading: "Notices" },
          { id: "session.expired", label: "Session expired", run: notice({ expired: true }) },
          {
            id: "session.expired-empty",
            label: "Session expired, nothing saved",
            run: sampled((sample, app) => {
              nothingSynced(sample);
              app.data.home.phase = "error";
              app.data.session.expired = true;
            }),
          },
          {
            id: "session.password-changed",
            label: "Portal password changed",
            run: notice({ passwordChanged: true }),
          },
          {
            id: "session.blocked",
            label: "Network blocks the sync",
            run: notice({ blocked: true }),
          },
          {
            id: "session.blocked-unnamed",
            label: "Network blocks the sync, unknown filter",
            run: notice({ blocked: true, issuer: null }),
          },
          {
            id: "session.several",
            label: "Two problems at once",
            note: "Only the most fundamental one shows. Sign in and the next takes its place.",
            run: notice({ expired: true, passwordChanged: true }),
          },
          {
            id: "home.update-ready",
            label: "Update ready to install",
            only: "android",
            note: "The banner sits above the tab bar on every tab. iOS updates through the App Store.",
            run: home((app) => {
              app.data.home.updateReady = true;
            }),
          },
          { heading: "Watch without the app" },
          {
            id: "home.watch-invite",
            label: "Invitation, the first time",
            only: "android",
            note: "It opens by itself once, when a connected watch does not have UNES. iOS has no such invitation.",
            run: watchNearby((app) => app.sheet("home.watch")),
          },
          {
            id: "home.watch-card",
            label: "Card that stays on Hoje",
            only: "android",
            note: "It leaves when the watch gets the app, or for good with the X.",
            run: scrolledTo(".home-watch", watchNearby()),
          },
          {
            id: "home.watch-opened",
            label: "Play Store open on the watch",
            only: "android",
            run: watchToast(WATCH_OPENED),
          },
          {
            id: "home.watch-failed",
            label: "Play Store did not open",
            only: "android",
            run: watchToast(WATCH_FAILED),
          },
          { heading: "Sign in again" },
          { id: "session.sign-in", label: "Just opened", run: signInSheet() },
          { id: "session.sign-in-typing", label: "Typing", run: signInSheet(TYPED, typing) },
          {
            id: "session.sign-in-submitting",
            label: "Signing in",
            run: signInSheet({ ...TYPED, busy: true }),
          },
          { id: "session.sign-in-wrong", label: "Wrong password", run: loginError("wrong") },
          { id: "session.sign-in-offline", label: "Offline", run: loginError("offline") },
          {
            id: "session.sign-in-other-account",
            label: "Another student's account",
            run: loginError("other-account"),
          },
          { id: "session.sign-in-server", label: "Server problem", run: loginError("server") },
          {
            id: "session.sign-in-email",
            label: "Typed an e-mail",
            only: "android",
            note: "Confirming again goes through. iOS sends it right away.",
            run: loginError("email", { ...TYPED, username: "mariana@example.com" }),
          },
          {
            id: "session.sign-in-clock",
            label: "Phone clock is wrong",
            only: "android",
            note: "iOS says there is no connection.",
            run: loginError("clock"),
          },
          {
            id: "session.sign-in-passkey",
            label: "With a passkey",
            run: signInSheet({}, (app) =>
              app.sheet("system.passkey", { mode: "signin", action: "session.passkeyChosen" }),
            ),
          },
          {
            id: "session.sign-in-no-passkey",
            label: "Passkeys not supported",
            run: loginError("no-passkey", {}),
          },
          { heading: "New portal password" },
          {
            id: "session.reauth",
            label: "Just opened",
            run: passwordSheet({}, (app) => app.ios && typing(app)),
          },
          {
            id: "session.reauth-typing",
            label: "Typing",
            run: passwordSheet({ password: TYPED.password }, typing),
          },
          {
            id: "session.reauth-visible",
            label: "Password shown",
            run: passwordSheet({ password: TYPED.password, visible: true }, typing),
          },
          {
            id: "session.reauth-submitting",
            label: "Checking with the portal",
            run: passwordSheet({ password: TYPED.password, busy: true }),
          },
          {
            id: "session.reauth-wrong",
            label: "Wrong password",
            note: "The portal asking for a captcha reads the same.",
            run: passwordSheet({ password: "coruja", error: REAUTH_ERRORS.wrong }),
          },
          {
            id: "session.reauth-portal-down",
            label: "Portal did not answer",
            run: passwordSheet({ password: TYPED.password, error: REAUTH_ERRORS.portal }),
          },
          {
            id: "session.reauth-offline",
            label: "Offline",
            run: passwordSheet({ password: TYPED.password, error: REAUTH_ERRORS.offline }),
          },
          {
            id: "session.reauth-done",
            label: "Password updated",
            only: "android",
            note: "iOS only closes the sheet and refreshes two seconds later.",
            run: home((app) => app.toast(PASSWORD_UPDATED, { sticky: true })),
          },
          { heading: "Blocked network" },
          { id: "session.interception", label: "Named filter", run: blockedSheet() },
          {
            id: "session.interception-unnamed",
            label: "Unknown filter",
            run: blockedSheet({ issuer: null }),
          },
          {
            id: "session.interception-retrying",
            label: "Trying again",
            run: blockedSheet({ busy: true }),
          },
          {
            id: "session.interception-still-blocked",
            label: "Still blocked",
            run: blockedSheet({ stillBlocked: true }),
          },
        ],
      },
    ],
  });

  // Signing back in and replacing the portal password, which other features can open too.
  feature("session", {
    data: () => ({
      expired: false,
      blocked: false,
      issuer: "Fortinet",
      passwordChanged: false,
      ...blankForm(),
    }),
    sheets: Object.fromEntries(
      [
        ["session.expired", expiredSheet],
        ["session.reauth", reauthSheet],
        ["session.interception", interceptionSheet],
      ].map(([name, view]) => [
        name,
        {
          ios: view,
          android: view,
          onClose(app) {
            Object.assign(app.data.session, blankForm());
            app.showKeyboard(null);
          },
        },
      ]),
    ),
    actions: sessionActions,
    outcomes: [
      ["session.login-wrong", "Session: wrong user or password"],
      ["session.login-other-account", "Session: it is another account"],
      ["session.login-server", "Session: the server fails"],
      ["session.login-no-passkey", "Session: passkeys are not supported"],
      ["session.password-wrong", "Portal password: wrong"],
      ["session.password-portal", "Portal password: the portal does not answer"],
      ["session.still-blocked", "Network: still blocked after retrying"],
    ],
  });
})();
