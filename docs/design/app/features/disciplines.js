// Turmas (Disciplinas on Android) and the discipline detail.
// iOS: Features/Disciplines · Android: ui/feature/disciplines, ui/feature/disciplinedetail
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format } = ui;

  // ---------- Academic rules (DisciplineRules, DisciplineFinalsMath) ----------

  const released = (grades) => grades.filter(({ value }) => value != null);
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  const average = (values) => (values.length ? sum(values) / values.length : null);

  const rules = {
    passThreshold: 7,
    failThreshold: 3,
    finalCutoff: 5,
    // The university truncates grades and the apps round what is still needed up.
    floorToTenth: (value) => Math.floor(value * 10 + 1e-9) / 10,
    ceilToTenth: (value) => Math.ceil(value * 10 - 1e-9) / 10,
    // Solved from 0,6 · mean + 0,4 · exam ≥ 5.
    neededFinal: (mean) => (5 - 0.6 * mean) / 0.4,
    // The most class-hours one can miss and still attend 75%.
    allowedMissed: (hours) => Math.floor(hours / 4),
    absenceRisk(missed, allowed) {
      if (!allowed) return missed ? "critical" : "ok";
      const ratio = missed / allowed;
      return ratio >= 0.75 ? "critical" : ratio >= 0.5 ? "warning" : "ok";
    },
    // Weighted mean of the released grades; null until something is out.
    mean(grades) {
      const known = released(grades);
      const weights = sum(known.map(({ weight = 1 }) => weight));
      return weights ? sum(known.map(({ value, weight = 1 }) => value * weight)) / weights : null;
    },
    // What every pending evaluation needs for the period to close at 7.
    neededOnPending(grades) {
      const known = released(grades);
      const pending = grades.filter(({ value }) => value == null);
      if (!known.length || !pending.length) return null;
      const weigh = (list) => sum(list.map(({ weight = 1 }) => weight));
      const earned = sum(known.map(({ value, weight = 1 }) => value * weight));
      return Math.max(0, (7 * weigh(grades) - earned) / weigh(pending));
    },
  };
  // Final Countdown solves with the same rules, as in both apps.
  window.UNES.disciplineRules = rules;

  // ---------- Model ----------

  const today = (app) => {
    const pad = (number) => `${number}`.padStart(2, "0");
    return `${app.now.getFullYear()}-${pad(app.now.getMonth() + 1)}-${pad(app.now.getDate())}`;
  };
  const longDate = (date) => date.split("-").reverse().join("/");
  const shortDate = (date) => longDate(date).slice(0, 5);
  const plural = (count, one, other) => `${count} ${count === 1 ? one : other}`;

  const allowedOf = ({ hours }) => rules.allowedMissed(hours);
  const freeOf = (discipline) => Math.max(0, allowedOf(discipline) - discipline.missed);
  const riskOf = (discipline) => rules.absenceRisk(discipline.missed, allowedOf(discipline));
  const examPending = ({ exam }) => Boolean(exam) && exam.value == null;
  const awaitingExam = (discipline) =>
    discipline.approved == null && Boolean(discipline.finals || examPending(discipline));

  function statusOf(discipline) {
    if (discipline.approved != null) return discipline.approved ? "approved" : "failed";
    if (awaitingExam(discipline)) return "finals";
    if (discipline.final != null)
      return discipline.final >= 7 ? "approved" : discipline.final >= 5 ? "finals" : "failed";
    const mean = rules.mean(discipline.grades);
    return mean == null ? "none" : mean < 5.5 ? "low" : "ongoing";
  }

  // The cards list the Prova Final with the other evaluations; the detail keeps it apart.
  const listGrades = (app, { grades, exam }) =>
    exam ? [...grades, { label: app.ios ? "Final" : "Adicional", ...exam }] : grades;

  // Android sorts by code; iOS keeps the order of the mirror.
  const current = (app) => {
    if (!app.data.disciplines.running || !app.sample.semester) return null;
    const list = app.sample.disciplines;
    return {
      ...app.sample.semester,
      disciplines: app.ios ? list : list.toSorted((a, b) => a.code.localeCompare(b.code)),
    };
  };

  const tasksOf = (app, id) =>
    app.sample.personalEvents
      .filter(({ discipline }) => discipline === id)
      .toSorted(
        (a, b) =>
          Number(Boolean(a.completed)) - Number(Boolean(b.completed)) ||
          a.start.localeCompare(b.start),
      );

  // A range that is still running is due today; it turns overdue after its last day.
  function taskDue(app, task) {
    if (task.completed) return { kind: "done", label: "Concluída" };
    const toStart = format.daysUntil(task.start, app.now);
    const toEnd = format.daysUntil(task.end ?? task.start, app.now);
    if (toEnd < 0)
      return { kind: "overdue", label: `Atrasada há ${plural(-toEnd, "dia", "dias")}` };
    if (toStart <= 0) return { kind: "today", label: "Entrega hoje" };
    if (toStart === 1) return { kind: "tomorrow", label: "Entrega amanhã" };
    if (toStart <= 7) return { kind: "soon", label: `Entrega em ${toStart} dias` };
    return { kind: "later", label: `Entrega em ${format.day(task.start).padStart(6, "0")}` };
  }

  const pendingLabel = (tasks) => {
    const pending = tasks.filter(({ completed }) => !completed).length;
    if (!tasks.length) return "";
    return pending ? plural(pending, "pendente", "pendentes") : "Tudo em dia";
  };

  // What a pushed detail remembers lives per route, so every visit starts fresh.
  const DETAIL_VIEW = {
    group: null,
    syllabusOpen: false,
    tab: "materials",
    allClasses: false,
    loading: false,
  };
  const detailView = (app) => app.data.disciplines.views[app.current.key] ?? DETAIL_VIEW;
  const editDetail = (app, change) => {
    app.data.disciplines.views[app.current.key] = { ...detailView(app), ...change };
  };

  const inGroup = (list, group) =>
    group ? list.filter((item) => !item.group || item.group === group) : list;

  // The materials shelf card belongs to the Materiais feature.
  const materialsEntry = (app, id) =>
    app.flags.materials ? (window.UNES.parts.materialsEntry?.(app, id) ?? "") : "";

  // ---------- iOS · Turmas ----------

  const iosTint = ({ color }) => `var(--d${color % 5})`;
  const iosScore = (value) =>
    value == null
      ? "var(--ink4)"
      : value >= 8.5
        ? "var(--teal)"
        : value >= 7
          ? "var(--ink)"
          : value >= 5
            ? "var(--caution)"
            : "var(--coral)";
  const IOS_STATUS = {
    approved: "aprovado",
    failed: "reprovado",
    finals: "prova final",
    low: "nota baixa",
    none: "sem notas",
    ongoing: "em andamento",
  };
  const iosNeedsAttention = (discipline) => {
    const mean = rules.mean(discipline.grades);
    return riskOf(discipline) !== "ok" || (mean != null && mean < 6);
  };

  const gradeRing = (score, size, width, options = {}) =>
    `<span class="dis-ring" style="--full:${Math.PI * (size - width)}">${ui.ring(
      (score ?? 0) / 10,
      size,
      {
        width,
        color: "var(--tint)",
        track: "var(--surface3)",
        body: `<b class="${score == null ? "none" : ""}" style="font-size:${size * 0.34}px">${format.grade(score)}</b>`,
        ...options,
      },
    )}</span>`;

  // Movement between the two latest released grades of the semester.
  function lastGradeDelta(app, disciplines) {
    const values = disciplines
      .flatMap((discipline) => released(listGrades(app, discipline)))
      .toSorted((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
      .map(({ value }) => value);
    return values.length < 2 ? null : values.at(-1) - values.at(-2);
  }

  function iosScoreHero(app, disciplines) {
    const means = disciplines.map(({ grades }) => rules.mean(grades));
    const mean = average(means.filter((value) => value != null));
    const delta = lastGradeDelta(app, disciplines);
    const attention = disciplines.filter(iosNeedsAttention).length;
    const bars = each(disciplines, (discipline, index) => {
      const value = means[index];
      const height = value == null ? 50 : 6 + (value / 10) * 52;
      return `<div class="${value == null ? "ghost" : ""}" style="--tint:${iosTint(discipline)};--height:${height}px;--delay:${index * 0.05}s"><span><b>${format.grade(value)}</b><i></i></span><small>${discipline.code}</small></div>`;
    });
    return `<section class="dis-score fade-up" style="--delay:.1s">
      <p class="dis-kicker">Média parcial</p>
      <div class="dis-score-row"><b class="${mean == null ? "none" : ""}">${format.grade(mean)}</b>${when(
        delta != null && Math.abs(delta) >= 0.1,
        `<span class="${delta >= 0 ? "up" : "down"}">${sf(delta >= 0 ? "chevron.up" : "chevron.down", 10, { weight: "bold" })}${delta >= 0 ? "+" : "−"}${format.decimal(Math.floor(Math.abs(delta) * 10) / 10)}</span>`,
      )}<em><b>${disciplines.length}</b>${disciplines.length === 1 ? "disciplina" : "disciplinas"}</em></div>
      <div class="dis-bars">${bars}</div>
      ${when(attention, `<p class="dis-attention">${sf("exclamationmark.triangle", 12, { weight: "semibold", color: "var(--caution)" })}${attention === 1 ? "1 disciplina pede atenção" : `${attention} disciplinas pedem atenção`}</p>`)}
    </section>`;
  }

  // A grade that is not out shows "·" before its date and "—" after it.
  const iosPendingMark = (app, { date }) => (date && date < today(app) ? "—" : "·");

  const iosChip = (app, grade) =>
    `<span class="${grade.value == null ? "pending" : ""}"><small>${esc(grade.label)}</small><b style="color:${iosScore(grade.value)}">${grade.value == null ? iosPendingMark(app, grade) : format.grade(grade.value)}</b></span>`;

  function iosAbsenceBar(discipline) {
    const allowed = allowedOf(discipline);
    const ticks = Math.min(allowed, 12);
    const filled = allowed
      ? Math.min(ticks, Math.round((discipline.missed / allowed) * ticks))
      : ticks;
    const free = freeOf(discipline);
    return `<div class="dis-absences ${riskOf(discipline)}"><span class="dis-ticks">${each(Array.from({ length: Math.max(ticks, 1) }), (_, index) => `<i class="${index < filled ? "on" : ""}"></i>`)}</span><b>${plural(free, "livre", "livres")}</b></div>`;
  }

  function iosNextEvaluation(app, discipline) {
    const grades = listGrades(app, discipline);
    const next = discipline.grades.find(
      ({ value, date }) => value == null && (date ?? "") >= today(app),
    );
    if (!next)
      return `<div class="dis-next"><small>Avaliações</small><p><b>${released(grades).length}<i>/${grades.length}</i></b></p></div>`;
    const days = format.daysUntil(next.date, app.now);
    return `<div class="dis-next"><small>${sf("clock", 10, { weight: "semibold" })}Próxima</small><p><b class="${days <= 3 ? "soon" : ""}">${days ? `${days}d` : "hoje"}</b>${esc(next.label)}</p></div>`;
  }

  const iosStatusPill = (discipline) =>
    `<span class="dis-pill ${statusOf(discipline)}">${IOS_STATUS[statusOf(discipline)]}</span>`;

  const iosCard = (
    app,
    discipline,
    index,
  ) => `<button class="dis-card dis-press fade-up" data-key="${discipline.id}" data-act="go:discipline:${discipline.id}" style="--tint:${iosTint(discipline)};--delay:${0.18 + index * 0.06}s">
    <div class="dis-card-top"><div><p class="dis-tags"><b class="dis-code">${discipline.code}</b>${iosStatusPill(discipline)}</p>
      <strong>${esc(discipline.name)}</strong>
      <p class="dis-meta">${when(discipline.teacher, `<span class="clamp-1">${esc(discipline.teacher)}</span><i>·</i>`)}${discipline.hours}h${when(discipline.groups, `<i>·</i><b>${discipline.groups}</b>`)}</p></div>
      <div class="dis-card-ring">${gradeRing(rules.mean(discipline.grades), 56, 4.5)}<small>média</small></div></div>
    <div class="dis-chips">${each(listGrades(app, discipline), (grade) => iosChip(app, grade))}</div>
    <div class="dis-card-foot"><div><small>Faltas</small>${iosAbsenceBar(discipline)}</div>${iosNextEvaluation(app, discipline)}</div></button>`;

  // Null while there is no verdict, such as while the final exam is still to come.
  const VERDICTS = { approved: true, failed: false };
  const passed = (discipline) => VERDICTS[statusOf(discipline)] ?? null;

  const iosPastRow = (
    discipline,
  ) => `<button class="dis-past-row dis-press${passed(discipline) === false ? " failed" : ""}" data-act="go:discipline:${discipline.id}" style="--tint:${iosTint(discipline)}">
    <span><b>${discipline.code}</b><strong class="clamp-1">${esc(discipline.name)}</strong></span>
    <em><b style="color:${iosScore(discipline.final)}">${format.grade(discipline.final)}</b>${when(passed(discipline) != null, `<small>${passed(discipline) ? "aprovado" : "reprovado"}</small>`)}</em></button>`;

  function iosPastSemester(app, semester, index) {
    const { open, downloaded } = app.data.disciplines;
    const expanded = open[semester.id] ?? (index === 0 || downloaded.includes(semester.id));
    const { disciplines } = semester;
    const mean = average(disciplines.map(({ final }) => final).filter((value) => value != null));
    const approved = disciplines.filter(passed).length;
    return `<article class="dis-past" data-key="${semester.id}"><button class="dis-past-head dis-press" data-act="disciplines.toggle:${semester.id}" aria-expanded="${expanded}">
        <span><strong>${semester.code}<small>${disciplines.length} disc.</small></strong><em>${when(mean != null, `média <b style="color:${iosScore(mean)}">${format.grade(mean)}</b><i>·</i>`)}${approved}/${disciplines.length} aprovadas</em></span>
        <span class="dis-dots">${each(disciplines.slice(0, 5), (discipline) => `<i class="${passed(discipline) ? "" : "off"}" style="background:${iosTint(discipline)}"></i>`)}</span>
        ${sf("chevron.down", 11, { weight: "semibold" })}</button>
      <div class="dis-fold" data-open="${expanded}"${when(!expanded, " inert")}><div>${each(disciplines, iosPastRow)}</div></div></article>`;
  }

  function iosPending(app, semester) {
    const busy = app.data.disciplines.downloading.includes(semester.id);
    return `<button class="dis-pending dis-press${busy ? " busy" : ""}" data-key="${semester.id}" data-act="disciplines.download:${semester.id}"${busy ? " disabled" : ""}>
      <i>${busy ? ui.spinner(16, { color: "var(--ink3)", track: "var(--surface3)" }) : sf("arrow.down.to.line", 15)}</i>
      <span><strong>${semester.code}<small>${busy ? "baixando…" : `~${plural(semester.count, "disciplina", "disciplinas")}`}</small></strong><em>${busy ? "Buscando notas e faltas…" : "Toque para baixar o histórico."}</em></span>${when(!busy, "<b>Baixar</b>")}</button>`;
  }

  function iosOverview(app) {
    const semester = current(app);
    const { past, pending } = app.sample;
    if (!semester && !past.length && !pending.length)
      return ui.placeholder({
        className: "dis-empty",
        title: "Nenhuma turma por aqui",
        text: "Suas disciplinas aparecem assim que a primeira sincronização terminar.",
      });
    return `${when(semester, semester && `<p class="dis-eyebrow fade-up" style="--delay:.02s">Semestre ${semester.code}</p>`)}
      <div class="dis-list">${when(semester, semester && `${iosScoreHero(app, semester.disciplines)}<div class="dis-cards">${each(semester.disciplines, (discipline, index) => iosCard(app, discipline, index))}</div>`)}
      ${when(
        past.length + pending.length,
        `<p class="dis-divider fade-up" data-section="history" style="--delay:.5s">Histórico</p><div class="dis-history fade-up" style="--delay:.56s">${each(past, (item, index) => iosPastSemester(app, item, index))}${each(pending, (item) => iosPending(app, item))}</div>`,
      )}</div>`;
  }

  function iosTurmas(app) {
    const { phase } = app.data.disciplines;
    const body = {
      loading: () =>
        `<div class="dis-center">${ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" })}</div>`,
      error: () =>
        `<div class="dis-center">${ui.placeholder({ className: "dis-error", title: "Não deu para carregar suas turmas", text: "Sem conexão. Verifique sua internet e tente de novo.", action: "disciplines.retry", actionLabel: "Tentar novamente" })}</div>`,
      ready: () => iosOverview(app),
    }[phase]();
    return ui.page(app, {
      title: "Turmas",
      large: true,
      className: "dis-page",
      refresh: true,
      backdrop: `<div class="dis-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`,
      body,
    });
  }

  // ---------- iOS · Disciplina ----------

  const iosHeader = (title, trailing = "") =>
    `<header class="dis-section-head"><h2>${title}</h2><span>${trailing}</span></header>`;
  const groupTag = (code) => `<small class="dis-group-tag">${esc(code)}</small>`;

  function iosTeachers(discipline, selected) {
    const { classes } = discipline;
    const several = classes.length > 1;
    const row = (name, code, kind) =>
      when(
        name || code,
        `<p>${sf("person", 13, { color: "var(--ink4)" })}${when(name, `<span class="clamp-1">${esc(name)}</span>`)}${when(code, groupTag(code))}${when(kind, `<em>· ${kind}</em>`)}</p>`,
      );
    if (several && !selected)
      return each(classes, ({ teacher, code, kind }) => row(teacher, code, kind));
    const group = classes.find(({ code }) => code === selected);
    return row(group?.teacher ?? discipline.teacher, several ? group?.code : null);
  }

  const iosGroups = (classes, selected) =>
    `<div class="dis-groups">${each([{ kind: "Tudo" }, ...classes], ({ kind, code }) => `<button aria-pressed="${(code ?? null) === selected}" data-act="disciplines.group:${code ?? ""}">${kind}${when(code, `<small>${code}</small>`)}</button>`)}</div>`;

  function iosNeeded(grades) {
    const needed = rules.neededOnPending(grades);
    if (needed == null) return "";
    const pending = grades.length - released(grades).length;
    const reachable = needed <= 10;
    const tone = !reachable ? "lost" : needed > 7 ? "hard" : "fine";
    return `<p class="dis-needed ${tone}">${sf(reachable ? "flame" : "exclamationmark.triangle", 14)}<span>Precisa de <b>${reachable ? format.decimal(Math.ceil(needed * 10) / 10) : "—"}</b> ${pending === 1 ? "na 1 restante" : `nas ${pending} restantes`} para fechar em <strong>7,0</strong>.</span></p>`;
  }

  function iosDetailHero(app, discipline, group) {
    const grades = inGroup(discipline.grades, group);
    const mean = rules.mean(grades);
    const resolved = discipline.finals && discipline.approved != null && discipline.final != null;
    const caption = resolved
      ? IOS_STATUS[discipline.approved ? "approved" : "failed"]
      : `${released(grades).length}/${grades.length} lançadas`;
    return `<section class="dis-hero scale-in" style="--delay:.08s">${ui.mesh("warm")}<div>
      <p class="dis-hero-top"><b>${discipline.code}</b><span>${IOS_STATUS[statusOf(discipline)]}</span></p>
      <div class="dis-hero-mean"><div><small>${resolved ? "Média final" : "Média parcial"}${when(group, ` · ${group}`)}</small><p><b>${format.grade(resolved ? discipline.final : mean)}</b><span>${caption}</span></p></div>${when(!discipline.exam, gradeRing(mean, 72, 6, { color: "var(--white)", track: "rgb(255 255 255 / 22%)" }))}</div>
      ${when(grades.length, `<div class="dis-hero-chips">${each(grades, (grade) => `<span class="${grade.value == null ? "pending" : ""}"><small>${esc(grade.label)}</small><b>${grade.value == null ? iosPendingMark(app, grade) : format.grade(grade.value)}</b></span>`)}</div>`)}
      ${iosNeeded(grades)}</div></section>`;
  }

  const iosStat = ({ icon, tint, label, value, sub, tone = "var(--ink)" }) =>
    `<div class="dis-stat"><p style="color:${tint}">${sf(icon, 13)}${label}</p><b style="color:${tone}">${value}</b><small>${sub}</small></div>`;

  const RISK_TONE = { ok: "var(--ink)", warning: "var(--caution)", critical: "var(--coral)" };

  const iosStats = (discipline) =>
    `<div class="dis-stats fade-up" style="--delay:.16s">${iosStat({ icon: "clock", tint: "var(--tint)", label: "Carga", value: `${discipline.hours}h`, sub: "carga horária" })}${iosStat(
      {
        icon: "flame",
        tint: riskOf(discipline) === "ok" ? "var(--ink3)" : "var(--caution)",
        label: "Faltas",
        value: discipline.missed,
        sub: plural(freeOf(discipline), "disponível", "disponíveis"),
        tone: RISK_TONE[riskOf(discipline)],
      },
    )}</div>`;

  const examNeeded = (mean) =>
    Math.min(10, Math.max(0, rules.ceilToTenth(rules.neededFinal(rules.floorToTenth(mean ?? 0)))));

  function iosFinalsCard({ grades }) {
    const mean = format.grade(rules.mean(grades) ?? 0);
    const needed = format.decimal(examNeeded(rules.mean(grades)));
    return `<section class="dis-finals fade-up" style="--delay:.18s">
      <p class="dis-finals-badge">${sf("flag", 11, { weight: "semibold" })}Prova final</p>
      <h3>Você foi para a prova final</h3>
      <p class="dis-finals-lead">Sua média parcial ficou em <b>${mean}</b>, abaixo de 7,0 para aprovação direta.</p>
      <div class="dis-finals-box"><div><p><b>${needed}</b>é o mínimo</p><small>Tire pelo menos <em>${needed}</em> na prova final para fechar em <b>5,0</b> e ser aprovado.</small></div><i>${sf("target", 26)}</i></div>
      <div class="dis-formula"><span><b>${mean}</b>média sem.</span><hr><span class="exam"><b>${needed}</b>prova final</span>${sf("arrow.right", 12, { weight: "semibold", color: "var(--ink4)" })}<span class="result"><b>5,0</b>média final</span></div>
      <p class="dis-finals-note">A média final é 0,6 × média do semestre + 0,4 × prova final.</p></section>`;
  }

  function iosGradeDate(app, { value, date }) {
    if (value == null && date && date >= today(app)) {
      const days = format.daysUntil(date, app.now);
      return `<small class="ahead">${days ? `em ${plural(days, "dia", "dias")}` : "hoje"}</small>`;
    }
    return `<small>${date ? longDate(date) : "data não divulgada"}</small>`;
  }

  const iosGradesCard = (app, grades) =>
    `<div class="dis-grades">${each(grades, (grade) => `<p class="${grade.value == null ? "pending" : ""}"><i>${esc(grade.label)}</i><span><strong class="clamp-1">${esc(grade.name)}</strong>${iosGradeDate(app, grade)}</span><b style="color:${iosScore(grade.value)}">${format.grade(grade.value)}</b></p>`)}</div>`;

  const equalWeights = (grades) => new Set(grades.map(({ weight = 1 }) => weight)).size <= 1;

  // iOS keeps one card per group whose grades differ, plus the graded Prova Final.
  function iosGrades(app, discipline, group) {
    const { classes, grades, exam } = discipline;
    const sections = classes
      .map(({ code, kind }) => ({
        code,
        kind,
        grades: grades.filter((item) => item.group === code),
      }))
      .filter((section) => section.grades.length && (!group || section.code === group));
    const shared = grades.filter((item) => !item.group);
    const graded = exam && exam.value != null;
    const cards = `${when(shared.length, iosGradesCard(app, shared))}
      ${each(sections, (section) => `<div><p class="dis-grades-label">${section.kind}${groupTag(section.code)}</p>${iosGradesCard(app, section.grades)}</div>`)}
      ${when(graded, `<div><p class="dis-grades-label exam">Prova Final</p>${iosGradesCard(app, [{ label: "Final", name: "Prova Final", ...exam }])}</div>`)}`;
    return `<section class="fade-up" data-section="grades" style="--delay:.24s">${iosHeader("Notas", equalWeights(grades) ? "peso igual" : "média ponderada")}
      ${shared.length || sections.length || graded ? `<div class="dis-grade-cards">${cards}</div>` : `<p class="dis-empty-card">O professor ainda não cadastrou avaliações.</p>`}</section>`;
  }

  const iosCountdown = (id, group) =>
    `<button class="dis-countdown dis-tile fade-up" data-act="go:countdown:${id}${when(group, `/${group}`)}" style="--delay:.28s"><i>${sf("timer", 18, { color: "var(--white)" })}</i><span><strong>Final Countdown</strong><small>simule as notas e veja quanto falta pra passar</small></span>${sf("chevron.right", 12, { weight: "semibold", color: "var(--ink4)" })}</button>`;

  const IOS_CATEGORY = {
    task: ["Entrega", "var(--dr2)"],
    exam: ["Prova", "var(--dis-exam)"],
    study: ["Estudo", "var(--dr1)"],
    life: ["Pessoal", "var(--dis-life)"],
  };

  function iosTask(app, task) {
    const due = taskDue(app, task);
    const [category, color] = IOS_CATEGORY[task.category];
    return `<div class="dis-task${task.completed ? " done" : ""}" data-key="${task.id}" style="--tone:${color}"><button data-act="calendar.toggleDone:${task.id}" aria-label="${task.completed ? "Marcar como pendente" : "Marcar como concluída"}">${sf(task.completed ? "checkmark.circle.fill" : "circle", 22, { weight: "regular" })}</button>
      <button data-act="calendar.edit:${task.id}"><span><strong class="clamp-2">${esc(task.title)}</strong><small>${when(task.category !== "task", `<b>${category}</b> · `)}<em class="${due.kind}">${due.label}</em></small></span>${sf("chevron.right", 12, { weight: "semibold", color: "var(--ink4)" })}</button></div>`;
  }

  // A past discipline takes no new tasks and shows the section only for what it has.
  const takesTasks = (app, id) =>
    app.data.disciplines.running && app.sample.disciplines.some((item) => item.id === id);

  function iosTasks(app, id) {
    const tasks = tasksOf(app, id);
    const canAdd = takesTasks(app, id);
    if (!tasks.length && !canAdd) return "";
    return `<section class="fade-up" data-section="tasks" style="--delay:.29s">${iosHeader("Tarefas", pendingLabel(tasks))}<div class="dis-tasks">
      ${tasks.length ? each(tasks, (task) => iosTask(app, task)) : `<p class="dis-tasks-empty">Nenhuma tarefa ainda. Anote trabalhos e entregas desta disciplina para receber um lembrete.</p>`}
      ${when(canAdd, `<button class="dis-task-add" data-act="disciplines.addTask:${id}">${sf("plus", 14, { weight: "semibold" })}Nova tarefa</button>`)}</div></section>`;
  }

  function iosAttendance(discipline) {
    const { missed } = discipline;
    const allowed = allowedOf(discipline);
    const risk = riskOf(discipline);
    const ticks = Math.max(1, Math.min(allowed, 15));
    const filled = allowed
      ? Math.min(ticks, Math.round((missed / allowed) * ticks))
      : missed
        ? ticks
        : 0;
    const percent = allowed ? Math.round((missed / allowed) * 100) : 100;
    return `<section class="fade-up" data-section="attendance" style="--delay:.3s">${iosHeader("Presença")}<div class="dis-attendance" style="--tone:${RISK_TONE[risk]}">
      <div><p><b>${missed}</b> <em>de ${allowed}</em><small>faltas registradas</small></p><p class="end"><b>${freeOf(discipline)}</b><small>restantes</small></p></div>
      <span class="dis-ticks">${each(Array.from({ length: ticks }), (_, index) => `<i class="${index < filled ? "on" : ""}"></i>`)}</span>
      ${when(risk !== "ok", `<p class="dis-warning">${sf("exclamationmark.triangle", 13)}${risk === "critical" ? `Atenção: ${percent}% do limite atingido.` : "Monitore suas faltas com cuidado."}</p>`)}</div></section>`;
  }

  const TEASER = 150;

  function iosSyllabus({ syllabus }, open) {
    if (!syllabus) return "";
    const long = syllabus.length > TEASER;
    return `<section class="fade-up" data-section="syllabus" style="--delay:.36s">${iosHeader("Ementa")}<div class="dis-syllabus"><p>${esc(open || !long ? syllabus : `${syllabus.slice(0, TEASER)}…`)}</p>${when(long, `<button data-act="disciplines.syllabus">${open ? "mostrar menos" : "ler mais"}</button>`)}</div></section>`;
  }

  function iosClasses(app, discipline, group) {
    const lectures = inGroup(discipline.lectures, group);
    const next = lectures.find(({ date }) => date && date >= today(app));
    const row = (lecture) => {
      const kind =
        lecture === next ? "next" : lecture.date && lecture.date < today(app) ? "past" : "";
      return `<li class="${kind}"><i></i><div>${when(kind === "next", "<em>próxima aula</em>")}<strong>${esc(lecture.subject ?? "Aula")}</strong><small>${lecture.date ? longDate(lecture.date) : "—"}${when(lecture.files, `<span>${sf("link", 10)}${lecture.files}</span>`)}</small></div></li>`;
    };
    return `<section class="fade-up" data-section="classes" style="--delay:.42s">${iosHeader("Aulas", lectures.length ? plural(lectures.length, "aula", "aulas") : "")}${
      lectures.length
        ? `<ol class="dis-lectures">${each(lectures, row)}</ol>`
        : `<p class="dis-empty-card">O professor ainda não registrou aulas.</p>`
    }</section>`;
  }

  const IOS_FILE = [
    [/\.pdf$/i, "PDF", "doc.text"],
    [/\.(pptx?|key)$/i, "SLIDES", "rectangle.on.rectangle"],
    [/\.(md|txt|docx?)$/i, "NOTAS", "note.text"],
    [/./, "LINK", "link"],
  ];

  function iosFiles(discipline, group) {
    if (!discipline.files.length) return "";
    const files = inGroup(discipline.files, group);
    const tagged = discipline.classes.length > 1 && !group;
    const row = (file) => {
      const [, label, icon] = IOS_FILE.find(([pattern]) => pattern.test(file.url));
      return `<button data-act="sheet:system.browser:${esc(file.url)}"><i>${sf(icon, 16)}</i><span><strong class="clamp-1">${esc(file.name)}</strong><small>${label}${when(file.date, file.date && ` · ${shortDate(file.date)}`)}${when(tagged && file.group, groupTag(file.group))}</small></span>${sf("chevron.right", 12, { weight: "semibold", color: "var(--ink4)" })}</button>`;
    };
    return `<section class="fade-up" data-section="files" style="--delay:.48s">${iosHeader("Anexos", files.length)}${
      files.length
        ? `<div class="dis-files">${each(files, row)}</div>`
        : `<p class="dis-empty-card">Sem anexos desta turma.</p>`
    }</section>`;
  }

  function syncedLabel(minutes) {
    if (minutes < 1.5) return "Atualizado agora";
    if (minutes < 60) return `Atualizado há ${minutes} min`;
    if (minutes < 1440) return `Atualizado há ${Math.floor(minutes / 60)}h`;
    return `Atualizado há ${Math.floor(minutes / 1440)}d`;
  }

  function iosDetail(app, id) {
    const discipline = app.sample.discipline(id);
    const view = detailView(app);
    const page = (body, tint) =>
      ui.page(app, {
        back: true,
        className: "dis-page dis-detail-page",
        titleHtml: `<span class="dis-nav-title">${esc(discipline?.name)}</span>`,
        backdrop: `<div class="dis-ambient" style="--tint:${tint}"></div>`,
        body,
      });
    if (!discipline || view.loading)
      return page(
        `<div class="dis-center">${ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" })}</div>`,
        discipline ? iosTint(discipline) : "transparent",
      );
    const { group } = view;
    const materials = materialsEntry(app, id);
    const body = `<div class="dis-detail" style="--tint:${iosTint(discipline)}">
      <header class="dis-title fade-up" style="--delay:.02s"><p><b>${discipline.code}</b>${when(discipline.department, `<span class="clamp-1">${esc(discipline.department?.replace(/^departamento de /i, "Dep. de "))}</span>`)}</p>
        <h1>${esc(discipline.name)}</h1><div class="dis-teachers">${iosTeachers(discipline, group)}</div>
        ${when(discipline.classes.length > 1, iosGroups(discipline.classes, group))}</header>
      ${iosDetailHero(app, discipline, group)}${iosStats(discipline)}
      ${when(examPending(discipline) && discipline.approved == null, iosFinalsCard(discipline))}
      ${when(materials, `<div class="dis-materials fade-up" style="--delay:.2s">${materials}</div>`)}
      ${iosGrades(app, discipline, group)}
      ${when(discipline.approved == null, iosCountdown(id, group))}
      ${iosTasks(app, id)}${iosAttendance(discipline)}${iosSyllabus(discipline, view.syllabusOpen)}
      ${iosClasses(app, discipline, group)}${iosFiles(discipline, group)}
      <p class="dis-synced fade-up" style="--delay:.54s">${syncedLabel(app.data.disciplines.syncedMinutes)}</p></div>`;
    return page(body, iosTint(discipline));
  }

  // ---------- Android · Disciplinas ----------

  const tintOf = (app, discipline) => ui.disciplineColor(app, discipline);
  // The tab writes a missing grade as an en dash.
  const androidGrade = (value) => (value == null ? "–" : format.grade(value));

  const ANDROID_STATUS = {
    approved: ["Aprovado", "Filled.CheckCircle", "var(--status-ok)"],
    failed: ["Reprovado", "Filled.Cancel", "var(--status-bad)"],
    finals: ["Prova final", "Filled.Error", "var(--status-warn)"],
    low: ["Nota baixa", "Filled.Error", "var(--status-warn)"],
    none: ["Cursando", "Filled.Schedule", "var(--primary)"],
    ongoing: ["Cursando", "Filled.Schedule", "var(--primary)"],
  };
  const androidNeedsAttention = (discipline) => ["finals", "low"].includes(statusOf(discipline));

  function androidChipTone(value) {
    if (value == null) return "var(--outline-variant)";
    if (value < 5) return "var(--status-bad)";
    return value >= 9 ? "var(--status-ok)" : "var(--on-background)";
  }

  function androidAbsences(discipline) {
    const ratio = allowedOf(discipline) ? discipline.missed / allowedOf(discipline) : 0;
    const tone = ratio < 0.5 ? "ok" : ratio < 0.8 ? "warn" : "bad";
    const free = freeOf(discipline);
    return `<div class="dis-absences" style="--tone:var(--status-${tone})"><small>Faltas</small><span><i style="width:${Math.min(1, ratio) * 100}%;min-width:${discipline.missed ? 4 : 0}px"></i></span><p><b>${free}</b> ${free === 1 ? "falta livre" : "faltas livres"}</p></div>`;
  }

  function androidCard(app, discipline, index) {
    const grades = listGrades(app, discipline);
    const mean = rules.mean(discipline.grades);
    const [label, icon, tone] = ANDROID_STATUS[statusOf(discipline)];
    const ring = ui.ring((mean ?? 0) / 10, 60, {
      width: 5,
      color: "var(--tint)",
      track: "color-mix(in srgb, var(--tint) 20%, transparent)",
      body: `<b>${androidGrade(mean)}</b>`,
    });
    return `<button class="dis-card fade-up" data-key="${discipline.id}" data-flagged="${androidNeedsAttention(discipline)}" data-act="go:discipline:${discipline.id}" style="--tint:${tintOf(app, discipline)};--delay:${0.2 + index * 0.07}s">
      <div class="dis-card-top"><div><p class="dis-tags"><b class="dis-code">${discipline.code}</b><span class="dis-pill" style="--tone:${tone}">${md(icon, 14)}${label}</span></p>
        <strong>${esc(discipline.name)}</strong><p class="dis-meta clamp-1">${when(discipline.teacher, `${esc(discipline.teacher)} · `)}${discipline.hours}h</p></div>
        <div class="dis-card-ring">${ring}<small>média</small></div></div>
      ${when(grades.length, `<div class="dis-chips">${each(grades, (grade) => `<span><small>${esc(grade.label)}</small><b style="color:${androidChipTone(grade.value)}">${androidGrade(grade.value)}</b></span>`)}</div>`)}
      <div class="dis-card-foot">${androidAbsences(discipline)}<div class="dis-next"><small>Avaliações</small><p><b>${released(grades).length}</b>/${grades.length}</p></div></div></button>`;
  }

  function androidCurrentPane(app, semester) {
    const disciplines = semester?.disciplines ?? [];
    if (!disciplines.length)
      return `<p class="dis-pane-empty">Nenhuma disciplina neste semestre.</p>`;
    const mean = average(
      disciplines.map(({ grades }) => rules.mean(grades)).filter((value) => value != null),
    );
    const flagged = disciplines.filter(androidNeedsAttention);
    const reasons = flagged.map(
      (item) =>
        `${item.name} ${statusOf(item) === "finals" ? "em prova final" : "com média baixa"}`,
    );
    return `<p class="dis-strip fade-up" style="--delay:.12s"><b>${plural(disciplines.length, "disciplina", "disciplinas")}</b>${when(mean != null, `<i></i><span>média parcial</span><em>${androidGrade(mean)}</em>`)}</p>
      ${when(flagged.length, `<div class="dis-attention fade-up" style="--delay:.16s">${ui.banner(app, { tone: "warn", title: flagged.length === 1 ? "1 disciplina pede atenção" : `${flagged.length} disciplinas pedem atenção`, text: reasons.join(" · "), action: "disciplines.showFlagged" })}</div>`)}
      ${each(disciplines, (discipline, index) => androidCard(app, discipline, index))}`;
  }

  // The programs in the history, newest first; one program offers no choice.
  function programs(app) {
    const tracks = [...app.sample.past, ...app.sample.pending].map(({ track = "" }) => track);
    const unique = [...new Set(tracks)];
    return unique.length > 1 ? unique : [];
  }

  function androidSummary(app, semesters, tracks, selected) {
    const all = semesters.flatMap(({ disciplines }) => disciplines);
    const decided = all.filter(({ approved }) => approved != null);
    const approval = decided.length
      ? `${Math.round((decided.filter(({ approved }) => approved).length * 100) / decided.length)}%`
      : "–";
    const score = app.data.disciplines.scores[selected] ?? app.sample.coefficient?.value ?? null;
    const tile = (value, label, tone) =>
      `<p><b style="color:${tone}">${value}</b><small>${label}</small></p>`;
    return `<section class="dis-summary fade-up" style="--delay:.12s"><h3>Desempenho acumulado</h3>
      ${when(tracks.length, `<div class="dis-programs hscroll">${each(tracks, (track) => `<button aria-pressed="${track === selected}" data-act="disciplines.program:${track}">${track || "Graduação"}</button>`)}</div>`)}
      <div>${tile(androidGrade(score), "média geral", "var(--primary)")}${tile(all.length, "cursadas", "var(--on-background)")}${tile(approval, "aprovação", "var(--status-ok)")}</div></section>`;
  }

  // Hours-weighted, like the lifetime mean.
  function semesterMean(disciplines) {
    const known = disciplines.filter(({ final }) => final != null);
    const hours = sum(known.map((item) => item.hours));
    return hours ? sum(known.map((item) => item.final * item.hours)) / hours : null;
  }

  function androidPastRow(app, discipline) {
    const status = statusOf(discipline);
    const decided = ["approved", "failed", "finals"].includes(status);
    const [label, , tone] = decided
      ? ANDROID_STATUS[status]
      : ["Sem notas", null, "var(--outline)"];
    return `<button class="dis-past-row" data-act="go:discipline:${discipline.id}" style="--tint:${tintOf(app, discipline)}"><i></i><span><b>${discipline.code}</b><strong class="clamp-2">${esc(discipline.name)}</strong></span><em style="color:${tone}"><b>${androidGrade(discipline.final)}</b><small>${label}</small></em></button>`;
  }

  function androidPastSemester(app, semester, open, index) {
    const { disciplines } = semester;
    const approved = disciplines.filter((item) => item.approved).length;
    return `<article class="dis-past fade-up" data-key="${semester.id}" style="--delay:${0.18 + index * 0.06}s"><button class="dis-past-head" data-act="disciplines.toggle:${semester.id}" aria-expanded="${open}">
        <span><strong>${semester.code}<small>${disciplines.length} disc.</small></strong><em>média <b>${androidGrade(semesterMean(disciplines))}</b> · ${approved}/${disciplines.length} aprovadas</em></span>
        <span class="dis-dots">${each(disciplines.slice(0, 6), (item) => `<i style="background:${item.approved === false ? "var(--status-bad)" : tintOf(app, item)}"></i>`)}</span>${md("Filled.ExpandMore", 24)}</button>
      <div class="dis-fold" data-open="${open}"${when(!open, " inert")}><div>${each(disciplines, (item) => androidPastRow(app, item))}</div></div></article>`;
  }

  const DOWNLOAD_GLYPH = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M8 2v9M4.500 7.500 8 11l3.500-3.500M3 13h10"/></svg>`;

  function androidPending(app, semester, index) {
    const busy = app.data.disciplines.downloading.includes(semester.id);
    return `<button class="dis-pending fade-up${busy ? " busy" : ""}" data-key="${semester.id}" data-act="disciplines.download:${semester.id}"${busy ? " disabled" : ""} style="--delay:${0.24 + index * 0.06}s"><svg class="dis-dash" aria-hidden="true"><rect x=".5" y=".5" rx="18"/></svg>
      <i>${busy ? ui.spinner(16, { width: 1.5, color: "var(--on-surface-variant)", track: "color-mix(in srgb, var(--on-surface-variant) 25%, transparent)" }) : DOWNLOAD_GLYPH}</i>
      <span><strong>${semester.code}<small>${busy ? "baixando…" : "não baixado"}</small></strong><em>${busy ? "Buscando notas e faltas do semestre…" : "Toque para baixar o histórico deste semestre."}</em></span>${when(!busy, "<b>Baixar</b>")}</button>`;
  }

  function androidHistoryPane(app) {
    const { program, openSemester } = app.data.disciplines;
    const tracks = programs(app);
    const selected = program ?? app.sample.past[0]?.track ?? "";
    const visible = (list) =>
      tracks.length ? list.filter(({ track = "" }) => track === selected) : list;
    const past = visible(app.sample.past);
    const pending = visible(app.sample.pending);
    if (!past.length && !pending.length)
      return `<p class="dis-pane-empty">Nenhum semestre anterior por aqui.</p>`;
    const open = openSemester === undefined ? past[0]?.id : openSemester;
    return `${when(past.length, androidSummary(app, past, tracks, selected))}
      ${each(past, (semester, index) => androidPastSemester(app, semester, semester.id === open, index))}
      ${each(pending, (semester, index) => androidPending(app, semester, index))}`;
  }

  const ANDROID_TABS = [
    ["current", "Atual", "MenuBook"],
    ["history", "Histórico", "History"],
  ];

  function androidTurmas(app) {
    const { pane } = app.data.disciplines;
    const live = current(app);
    // Between semesters the newest past one takes the Atual tab.
    const shown = live ?? app.sample.past[0];
    const header = `<div class="dis-header fade-up" style="--delay:.06s"><h1>Disciplinas</h1>${when(shown, shown && `<p><b>${shown.code}</b><i></i>${live ? "Em andamento" : "Encerrado"}</p>`)}</div>
      <div class="dis-tabs fade-up" role="tablist" style="--delay:.12s">${each(ANDROID_TABS, ([id, label, icon]) => `<button role="tab" aria-selected="${id === pane}" data-act="disciplines.pane:${id}"><span>${md(`${id === pane ? "Filled" : "Outlined"}.${icon}`, 20)}${label}</span></button>`)}</div>`;
    const body = `<div class="dis-pager" data-pane="${pane}" data-swipe="disciplines.swipePane">
      <div class="scroll"${when(pane !== "current", " inert")}><div class="dis-pane">${androidCurrentPane(app, shown)}</div></div>
      <div class="scroll"${when(pane !== "history", " inert")}><div class="dis-pane tight">${androidHistoryPane(app)}</div></div></div>`;
    return ui.page(app, { header, body, scroll: false });
  }

  // ---------- Android · Disciplina ----------

  const overline = (text) => `<h2 class="dis-overline">${text}</h2>`;

  function initials(name) {
    const words = name.split(" ").filter(Boolean);
    return `${words[0][0]}${words.length > 1 ? words.at(-1)[0] : ""}`.toUpperCase();
  }

  function androidTeachers(discipline) {
    const { classes, teacher } = discipline;
    const lines = classes.length
      ? classes.map((group) => ({
          name: group.teacher ?? "Professor",
          meta: [classes.length > 1 ? null : "Professor", group.code, group.kind]
            .filter(Boolean)
            .join(" · "),
        }))
      : teacher
        ? [{ name: teacher, meta: "Professor" }]
        : [];
    return each(
      lines,
      ({ name, meta }) =>
        `<p><i>${initials(name)}</i><span><strong class="clamp-1">${esc(name)}</strong><small>${meta}</small></span></p>`,
    );
  }

  const androidGroups = (classes, selected) =>
    `<div class="dis-groups">${each([{ kind: "Tudo" }, ...classes], ({ kind, code = null }) => `<button aria-pressed="${code === selected}" data-act="disciplines.group:${code ?? ""}">${when(code === selected, md("Filled.Check", 18))}<span>${kind}</span></button>`)}</div>`;

  // Material's determinate ring leaves a gap between the value and its track.
  function materialRing(value, size, width) {
    const center = size / 2;
    const sweep = Math.min(1, Math.max(0, (value ?? 0) / 10)) * 360;
    const gap = Math.min(sweep, ((4 + width) / (Math.PI * size)) * 360);
    const arc = (name, from, length) =>
      when(
        length > 0,
        `<circle class="${name}" cx="${center}" cy="${center}" r="${center - width / 2}" pathLength="360" stroke-dasharray="${length} 360" transform="rotate(${from - 90} ${center} ${center})"/>`,
      );
    return `<div class="dis-gauge"><svg width="${size}" height="${size}" fill="none" stroke-width="${width}" stroke-linecap="round" aria-hidden="true">${arc("track", sweep + gap, 360 - sweep - gap * 2)}${arc("value", 0, sweep)}</svg><b>${androidGrade(value)}</b></div>`;
  }

  function androidVerdict(discipline) {
    const { approved, finals, exam } = discipline;
    if (approved && (finals || exam))
      return ["Aprovado na final", "Filled.WorkspacePremium", "var(--status-ok)"];
    return {
      approved: ["Aprovado", "Filled.CheckCircle", "var(--status-ok)"],
      failed: ["Reprovado", "Filled.Cancel", "var(--status-bad)"],
      finals: ["Prova final", "Filled.Flag", "var(--status-warn)"],
      low: ["Nota baixa", "Filled.WarningAmber", "var(--status-warn)"],
      none: ["Sem notas", "Filled.HourglassEmpty", "var(--on-surface-variant)"],
      ongoing: ["Em andamento", "Filled.TrendingUp", "var(--primary)"],
    }[statusOf(discipline)];
  }

  function androidDetailHero(discipline) {
    const { grades, approved, final, finals, exam } = discipline;
    const mean = rules.mean(grades);
    const closed = approved != null;
    const shown = closed ? (final ?? mean) : mean;
    const out = released(grades).length;
    const caption =
      closed && (finals || exam)
        ? "após a prova final"
        : out
          ? `${out} de ${grades.length} ${grades.length === 1 ? "nota lançada" : "notas lançadas"}`
          : "sem notas lançadas";
    const [label, icon, tone] = androidVerdict(discipline);
    return `<section class="dis-hero fade-up" style="--delay:.06s"><header><small>${closed ? "Média final" : "Média parcial"}</small><span style="--tone:${tone}">${md(icon, 16)}${label}</span></header>
      <div><p><b>${androidGrade(shown)}</b><small>${caption}</small></p>${materialRing(shown, 84, 8)}</div></section>`;
  }

  function androidScore(value) {
    if (value == null) return "var(--outline-variant)";
    if (value >= 8.5) return "var(--p-teal)";
    if (value >= 7) return "var(--on-background)";
    return value >= 5 ? "var(--p-amber)" : "var(--p-coral)";
  }

  const androidGradeRow = ({ label, name, date, value }) =>
    `<p><i>${esc(label)}</i><span><strong class="clamp-1">${esc(name)}</strong><small>${date ? longDate(date) : "data não divulgada"}</small></span><b style="color:${androidScore(value)}">${format.grade(value)}</b></p>`;

  // Android merges every group's grades into one list, so the filter never changes it.
  function androidGrades({ grades, exam }) {
    return `<section class="dis-notas fade-up" data-section="grades" style="--delay:.12s"><header><h2 class="dis-overline">Notas</h2><span>${equalWeights(grades) ? "peso igual" : "média ponderada"}</span></header>
      <div class="dis-grades">${when(!grades.length && !exam, `<p class="dis-empty-line">O professor ainda não cadastrou avaliações.</p>`)}${each(grades, androidGradeRow)}
      ${when(exam, exam && `<h3>${md("Filled.Flag", 15)}Prova Final</h3><div class="exam">${androidGradeRow({ label: "Final", name: "Prova Final", ...exam })}</div>`)}</div></section>`;
  }

  const androidHours = ({ hours }) =>
    `<section class="dis-hours fade-up" style="--delay:.16s"><i>${md("Filled.Schedule", 22)}</i><p><strong>Carga horária</strong><small>total do semestre</small></p><b>${hours}h</b></section>`;

  const androidCallout = ({ grades }) => {
    const mean = rules.mean(grades) ?? 0;
    return `<section class="dis-finals fade-up" style="--delay:.2s"><p class="dis-finals-badge">${md("Filled.Flag", 16)}Prova Final</p><h3>Você foi para a prova final</h3>
      <p class="dis-finals-lead">Sua média parcial ficou em <b>${androidGrade(mean)}</b>, abaixo de 7,0 para aprovação direta.</p>
      <div class="dis-finals-box"><i>${md("Filled.Adjust", 24)}</i><b>${androidGrade(examNeeded(mean))}</b><small>é o mínimo na prova final</small></div></section>`;
  };

  const ANDROID_CATEGORY = {
    task: "var(--p-magenta)",
    exam: "var(--p-violet)",
    study: "var(--p-teal)",
    life: "var(--p-green)",
  };

  function androidTask(app, task) {
    const due = taskDue(app, task);
    return `<div class="dis-task${task.completed ? " done" : ""}" data-key="${task.id}" style="--tone:${ANDROID_CATEGORY[task.category]}"><button role="checkbox" aria-checked="${Boolean(task.completed)}" data-act="calendar.toggleDone:${task.id}" aria-label="${task.completed ? "Marcar como pendente" : "Marcar como concluída"}"><i>${when(task.completed, md("Filled.Check", 15))}</i></button>
      <button data-act="calendar.edit:${task.id}"><strong class="clamp-2">${esc(task.title)}</strong><small class="${due.kind}">${due.label}</small></button></div>`;
  }

  function androidTasks(app, id) {
    const tasks = tasksOf(app, id);
    const canAdd = takesTasks(app, id);
    if (!tasks.length && !canAdd) return "";
    return `<section class="dis-block" data-section="tasks">${overline("Tarefas")}<div class="dis-tasks fade-up" style="--delay:.22s"><header><span>${pendingLabel(tasks)}</span>${when(canAdd, `<button data-act="disciplines.addTask:${id}">${md("Filled.Add", 18)}Nova tarefa</button>`)}</header>
      ${when(!tasks.length, `<p class="dis-tasks-empty">Nenhuma tarefa ainda. Anote trabalhos e entregas desta disciplina para receber um lembrete.</p>`)}${each(tasks, (task) => androidTask(app, task))}</div></section>`;
  }

  function androidAttendance(discipline) {
    const { missed } = discipline;
    const allowed = allowedOf(discipline);
    const free = freeOf(discipline);
    const risk = riskOf(discipline);
    const ratio = allowed ? Math.min(1, missed / allowed) : 0;
    const cells = Math.min(allowed, 15);
    const filled = allowed <= cells ? Math.min(missed, cells) : Math.floor(ratio * cells);
    const tone = { ok: "ok", warning: "warn", critical: "bad" }[risk];
    const text = {
      ok: `Frequência tranquila — você ainda tem folga para ${plural(free, "falta", "faltas")}.`,
      warning: "Monitore suas faltas com cuidado.",
      critical: "Atenção: você está próximo do limite de faltas.",
    }[risk];
    return `<section class="dis-block" data-section="attendance">${overline("Frequência")}<div class="dis-attendance fade-up" style="--tone:var(--status-${tone});--delay:.24s">
      <div><p><b>${missed}</b> <em>de ${allowed}</em><small>faltas registradas</small></p><p class="end"><b>${free}</b><small>restantes</small></p></div>
      <div class="dis-meter">${when(ratio, `<i style="width:${ratio * 100}%"></i>`)}${when(ratio < 1, "<span></span>")}</div>
      ${when(cells, `<span class="dis-ticks">${each(Array.from({ length: cells }), (_, index) => `<i class="${index < filled ? "on" : ""}"></i>`)}</span>`)}
      <p class="dis-warning">${md(risk === "ok" ? "Filled.Verified" : "Filled.WarningAmber", 20)}<span>${text}</span></p></div></section>`;
  }

  // The text folds after four lines, which is about this many characters.
  const FOUR_LINES = 185;

  function androidSyllabus({ syllabus }, open) {
    if (!syllabus) return "";
    return `<section class="dis-syllabus fade-up" data-section="syllabus" style="--delay:.28s"><small>Conteúdo programático</small><p class="${open ? "" : "folded"}">${esc(syllabus)}</p>${when(syllabus.length > FOUR_LINES, `<button data-act="disciplines.syllabus">${open ? "ver menos" : "ler mais"}${md(open ? "Filled.ExpandLess" : "Filled.ExpandMore", 20)}</button>`)}</section>`;
  }

  const ANDROID_FILE = [
    [/\.pdf$/i, "PDF", "Filled.PictureAsPdf"],
    [/\.(pptx?|key)$/i, "SLIDES", "Filled.Slideshow"],
    [/\.(md|txt)$/i, "NOTES", "Filled.StickyNote2"],
    [/^https?:/i, "LINK", "Filled.Link"],
    [/./, "FILE", "Filled.InsertDriveFile"],
  ];

  function androidFiles(files) {
    const row = (file) => {
      const [, label, icon] = ANDROID_FILE.find(([pattern]) => pattern.test(file.url));
      return `<button data-act="sheet:system.browser:${esc(file.url)}"><i>${md(icon, 22)}</i><span><strong class="clamp-1">${esc(file.name)}</strong><small>${label}${when(file.date, file.date && ` · ${shortDate(file.date)}`)}</small></span>${md("Filled.Download", 22)}</button>`;
    };
    return `<header><strong>Publicados pelo professor</strong><span>${when(files.length, plural(files.length, "arquivo", "arquivos"))}</span></header>
      <div class="dis-files">${files.length ? each(files, row) : `<p class="dis-empty-line">Sem anexos desta turma.</p>`}</div>`;
  }

  const WINDOW = 5;
  // One past class, the next one and three more; a finished plan shows its last five.
  function aroundNext(lectures, next) {
    if (lectures.length <= WINDOW) return lectures;
    const anchor = lectures.indexOf(next);
    const start = anchor < 0 ? lectures.length - WINDOW : Math.max(0, anchor - 1);
    return lectures.slice(start, start + WINDOW);
  }

  function androidClasses(app, lectures, expanded) {
    const next = lectures.find(({ date }) => date && date >= today(app));
    const visible = expanded ? lectures : aroundNext(lectures, next);
    const row = (lecture) => {
      const kind =
        lecture === next ? "next" : lecture.date && lecture.date < today(app) ? "past" : "future";
      return `<li class="${kind}"><div><p><b>Aula ${lectures.indexOf(lecture) + 1}</b><small>${lecture.date ? longDate(lecture.date) : "—"}</small>${when(kind === "next", "<em>próxima</em>")}</p><strong>${esc(lecture.subject ?? "—")}</strong></div></li>`;
    };
    return `<header><strong>Plano de aulas</strong><span>${when(lectures.length, plural(lectures.length, "aula", "aulas"))}</span></header>
      ${lectures.length ? `<ol class="dis-lectures">${each(visible, row)}</ol>` : `<div class="dis-files"><p class="dis-empty-line">O professor ainda não registrou aulas.</p></div>`}
      ${when(lectures.length > WINDOW, `<button class="dis-more" data-act="disciplines.allClasses">${expanded ? "Mostrar menos" : `Ver todas as ${lectures.length} aulas`}${md(expanded ? "Filled.ExpandLess" : "Filled.ExpandMore", 18)}</button>`)}`;
  }

  function androidDetailTabs(app, discipline, { group, tab, allClasses }) {
    const tabs = [
      ["materials", "Materiais"],
      ["classes", "Aulas"],
    ];
    return `<section class="dis-extra fade-up" data-section="tabs" style="--delay:.36s"><div class="dis-subtabs" role="tablist">${each(tabs, ([id, label]) => `<button role="tab" aria-selected="${id === tab}" data-act="disciplines.tab:${id}">${label}</button>`)}</div>
      <div class="dis-tab-body" data-key="${tab}">${tab === "materials" ? androidFiles(inGroup(discipline.files, group)) : androidClasses(app, inGroup(discipline.lectures, group), allClasses)}</div></section>`;
  }

  // Until the detail lands, Android draws the card's own data.
  const seedOf = (discipline) => ({
    ...discipline,
    classes: [],
    syllabus: null,
    lectures: [],
    files: [],
  });

  function androidDetail(app, id) {
    const found = app.sample.discipline(id);
    if (!found) return ui.page(app, { header: "", body: "" });
    const view = detailView(app);
    const discipline = view.loading ? seedOf(found) : found;
    const { group } = view;
    const { department, classes } = discipline;
    const materials = view.loading ? "" : materialsEntry(app, id);
    const header = `<div class="dis-topbar"><button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>Detalhes da turma</strong></div>`;
    const body = `<div class="dis-detail" style="--tint:${tintOf(app, discipline)}">
      <header class="dis-title fade-up"><p><b>${discipline.code}</b>${when(department, `<span class="clamp-1">${esc(department)}</span>`)}</p><h1>${esc(discipline.name)}</h1>
        <div class="dis-teachers">${androidTeachers(discipline)}</div>${when(classes.length > 1, androidGroups(classes, group))}</header>
      ${androidDetailHero(discipline)}${androidGrades(discipline)}${androidHours(discipline)}
      ${when(awaitingExam(discipline), androidCallout(discipline))}
      ${androidTasks(app, id)}${androidAttendance(discipline)}${androidSyllabus(discipline, view.syllabusOpen)}
      ${when(materials, `<div class="dis-materials fade-up" style="--delay:.32s">${materials}</div>`)}
      ${androidDetailTabs(app, discipline, view)}</div>`;
    return ui.page(app, { header, body });
  }

  // ---------- Sample details ----------

  const EXATAS = "Departamento de Ciências Exatas";
  const lecture = (date, subject, files = 0, group) => ({ date, subject, files, group });
  const file = (name, url, date, group) => ({
    name,
    url: `https://example.org/${url}`,
    date,
    group,
  });
  const theory = (teacher) => [{ code: "T01", kind: "Teórica", teacher }];

  // What the detail shows on top of the shared sample (grades, hours and absences).
  const DETAILS = {
    d1: {
      department: EXATAS,
      classes: theory("Camila Ribeiro"),
      syllabus:
        "Estruturas de dados lineares e não-lineares: listas, pilhas, filas, árvores e grafos. Análise de complexidade. Algoritmos de ordenação e busca. Implementação em C com ênfase em gerenciamento manual de memória e modularização.",
      lectures: [
        lecture("2026-08-12", "Apresentação da disciplina", 1),
        lecture("2026-08-26", "Revisão de ponteiros e structs", 2),
        lecture("2026-09-14", "Listas ligadas: inserção e remoção", 3),
        lecture("2026-09-21", "Pilhas — aplicações", 1),
        lecture("2026-10-05", "Filas e deques", 2),
        lecture("2026-10-07", "Árvores binárias — introdução"),
      ],
      files: [
        file("Lista de exercícios 03 — pilhas.pdf", "lista-03.pdf", "2026-09-21"),
        file("Slides — listas duplamente ligadas", "slides-listas.pptx", "2026-09-14"),
        file("Repo exemplos da aula", "repo", "2026-08-26"),
      ],
    },
    d2: {
      department: EXATAS,
      classes: theory("Adriana Matos"),
      syllabus:
        "Técnicas de integração. Integrais impróprias. Aplicações da integral definida: áreas, volumes e comprimento de arco. Sequências e séries numéricas. Séries de potências e de Taylor. Introdução às funções de várias variáveis.",
      lectures: [
        lecture("2026-08-11", "Revisão: teorema fundamental do cálculo", 1),
        lecture("2026-08-25", "Áreas entre curvas"),
        lecture("2026-09-22", "Integração por substituição", 1),
        lecture("2026-10-01", "Integrais por partes"),
        lecture("2026-10-06", "Substituição trigonométrica"),
        lecture("2026-10-19", "Frações parciais"),
        lecture("2026-10-26", "Integrais impróprias"),
      ],
      files: [
        file("Lista 02 — substituição.pdf", "lista-02.pdf", "2026-09-22"),
        file("Notas de aula — TFC", "notas-tfc.docx", "2026-08-11"),
      ],
    },
    d3: {
      department: EXATAS,
      classes: [
        { code: "T01", kind: "Teórica", teacher: "João Nascimento" },
        { code: "T01P01", kind: "Prática", teacher: "Beatriz Sampaio" },
      ],
      syllabus:
        "Termodinâmica, oscilações, ondas mecânicas e acústica. Leis da termodinâmica, máquinas térmicas, entropia. Movimento harmônico simples e amortecido. Ondas em cordas e tubos.",
      lectures: [
        lecture("2026-08-28", "Lab 01 — pêndulo simples", 1, "T01P01"),
        lecture("2026-09-15", "Oscilações amortecidas", 1, "T01"),
        lecture("2026-09-25", "Lab 02 — sistema massa-mola", 0, "T01P01"),
        lecture("2026-10-01", "Ondas em cordas", 0, "T01"),
        lecture("2026-10-02", "Lab 03 — ondas estacionárias", 0, "T01P01"),
        lecture("2026-10-06", "Ondas sonoras", 0, "T01"),
      ],
      files: [
        file("Slides — oscilações", "oscilacoes.pptx", "2026-09-15", "T01"),
        file("Roteiro lab 01", "lab-01.pdf", "2026-08-28", "T01P01"),
      ],
    },
    d4: {
      department: EXATAS,
      classes: theory("Rafael Almeida"),
      syllabus:
        "Classes, objetos, encapsulamento e herança. Polimorfismo e interfaces. Tratamento de exceções. Padrões de projeto.",
      lectures: [
        lecture("2026-08-12", "Classes e objetos"),
        lecture("2026-09-16", "Interfaces e classes abstratas"),
        lecture("2026-10-01", "Herança vs composição", 3),
        lecture("2026-10-05", "Mixins e traits"),
      ],
      files: [
        file("effective-java-cap3.pdf", "cap3.pdf", "2026-10-01"),
        file("effective-java-cap4.pdf", "cap4.pdf", "2026-10-01"),
        file("Slides — mixins 2026", "mixins-2026", "2026-10-01"),
      ],
    },
    d5: {
      department: EXATAS,
      classes: theory("Laís Pinheiro"),
      syllabus:
        "Estatística descritiva. Probabilidade e variáveis aleatórias. Distribuições discretas e contínuas. Estimação e testes de hipóteses. Correlação e regressão linear simples, com aplicações em dados de engenharia.",
      lectures: [
        lecture("2026-08-14", "Medidas de posição e dispersão", 1),
        lecture("2026-09-18", "Variáveis aleatórias"),
        lecture("2026-10-02", "Distribuição normal", 1),
        lecture("2026-10-06", "Amostragem"),
      ],
      files: [file("Tabela da normal padrão.pdf", "normal.pdf", "2026-08-14")],
    },
    p1: {
      department: EXATAS,
      classes: theory("Camila Ribeiro"),
      syllabus:
        "Introdução à lógica de programação. Variáveis, expressões e estruturas de controle. Funções e recursividade. Vetores e matrizes.",
      grades: [
        { label: "AV1", name: "Avaliação I", value: 7.6, date: "2025-09-10" },
        { label: "AV2", name: "Avaliação II", value: 8.1, date: "2025-10-22" },
        { label: "AV3", name: "Avaliação III", value: 8.0, date: "2025-12-03" },
      ],
      lectures: [
        lecture("2025-08-13", "Apresentação da disciplina"),
        lecture("2025-09-24", "Funções e recursividade", 1),
        lecture("2025-11-26", "Vetores e matrizes"),
      ],
      files: [file("Lista 04 — recursividade.pdf", "lista-04.pdf", "2025-09-24")],
    },
    p2: {
      department: "Departamento de Tecnologia",
      classes: theory("Paulo Serra"),
      syllabus:
        "Sistemas de numeração. Álgebra booleana e simplificação de funções. Circuitos combinacionais e sequenciais. Flip-flops, registradores e contadores.",
      grades: [
        { label: "AV1", name: "Avaliação I", value: 4.8, date: "2025-09-17" },
        { label: "AV2", name: "Avaliação II", value: 5.4, date: "2025-10-29" },
        { label: "AV3", name: "Avaliação III", value: 5.7, date: "2025-12-03" },
      ],
      exam: { value: 6.8, date: "2025-12-17" },
      lectures: [
        lecture("2025-08-19", "Sistemas de numeração"),
        lecture("2025-10-07", "Mapas de Karnaugh"),
        lecture("2025-11-18", "Flip-flops"),
      ],
      files: [],
    },
    p3: {
      department: "Departamento de Letras e Artes",
      classes: theory("Lidineia Barreiros"),
      syllabus: "Noções básicas da Língua Brasileira de Sinais. Cultura e identidade surda.",
      grades: [
        { label: "AV1", name: "Avaliação I", value: 9.2, date: "2025-10-08" },
        { label: "AV2", name: "Avaliação II", value: 9.6, date: "2025-12-01" },
      ],
      lectures: [lecture("2025-08-20", "Alfabeto manual e saudações")],
      files: [],
    },
  };

  // A closed discipline of a semester that is only downloaded on request.
  const closedCourse = (id, color, code, name, teacher, hours, missed, marks, result) => ({
    id,
    code,
    name,
    teacher,
    hours,
    missed,
    color,
    department: EXATAS,
    classes: theory(teacher),
    syllabus: null,
    grades: marks.map((value, index) => ({
      label: `AV${index + 1}`,
      name: `Avaliação ${"I".repeat(index + 1)}`,
      value,
      date: null,
    })),
    lectures: [],
    files: [],
    ...result,
  });
  const DOWNLOADS = {
    20242: () => [
      closedCourse(
        "q1",
        0,
        "EXA411",
        "Introdução à Programação",
        "Rafael Almeida",
        60,
        2,
        [7.8, 8.6],
        { final: 8.2, approved: true },
      ),
      closedCourse(
        "q2",
        1,
        "MAT101",
        "Cálculo Diferencial e Integral I",
        "Adriana Matos",
        75,
        6,
        [5.2, 6.0],
        { final: 5.4, approved: true, finals: true, exam: { value: 5.1, date: null } },
      ),
      closedCourse("q3", 2, "FIS201", "Física I", "João Nascimento", 75, 5, [2.6, 3.0], {
        final: 2.8,
        approved: false,
      }),
      closedCourse("q4", 3, "QUI101", "Química Geral", "Marina Costa", 60, 0, [7.0, 7.6], {
        final: 7.3,
        approved: true,
      }),
      closedCourse(
        "q5",
        4,
        "EXA108",
        "Lógica para Computação",
        "Laís Pinheiro",
        60,
        4,
        [7.4, 8.0],
        { final: 7.7, approved: true },
      ),
      closedCourse("q6", 0, "HUM204", "Filosofia da Ciência", "Otávio Luz", 45, 14, [], {
        final: null,
        approved: false,
      }),
    ],
    20241: () => [
      closedCourse(
        "r1",
        1,
        "EXA100",
        "Introdução à Engenharia de Computação",
        "Paulo Serra",
        45,
        0,
        [9.0, 9.4],
        { final: 9.2, approved: true },
      ),
      closedCourse("r2", 2, "MAT100", "Geometria Analítica", "Adriana Matos", 60, 4, [6.8, 7.4], {
        final: 7.1,
        approved: true,
      }),
      closedCourse(
        "r3",
        3,
        "LET101",
        "Português Instrumental",
        "Lidineia Barreiros",
        60,
        2,
        [8.8],
        { final: 8.8, approved: true },
      ),
      closedCourse("r4", 4, "HUM101", "Metodologia Científica", "Otávio Luz", 45, 1, [8.4, 7.8], {
        final: 8.1,
        approved: true,
      }),
      closedCourse("r5", 0, "MAT104", "Álgebra Linear", "Marina Costa", 60, 6, [7.0, 7.2], {
        final: 7.1,
        approved: true,
      }),
    ],
  };

  const NO_DETAIL = { department: null, classes: [], syllabus: null, lectures: [], files: [] };

  function describeSample(sample) {
    const every = [...sample.disciplines, ...sample.past.flatMap(({ disciplines }) => disciplines)];
    for (const discipline of every)
      Object.assign(discipline, structuredClone({ ...NO_DETAIL, ...DETAILS[discipline.id] }));
    const [first, second, lab] = sample.disciplines.find(({ id }) => id === "d3").grades;
    first.group = "T01";
    second.group = "T01";
    lab.group = "T01P01";
  }

  // Moves a semester from "Baixar" into the history.
  function store(app, id) {
    const { sample, data } = app;
    const semester = sample.pending.find((item) => item.id === id);
    sample.pending = sample.pending.filter((item) => item !== semester);
    sample.past = [...sample.past, { ...semester, disciplines: DOWNLOADS[id]() }].toSorted((a, b) =>
      b.code.localeCompare(a.code),
    );
    data.disciplines.downloaded.push(id);
  }

  function failDownload(app, id) {
    const { code } = app.sample.pending.find((item) => item.id === id);
    if (app.ios) app.dialog("disciplines.download-failed");
    else app.toast(`Não deu para baixar o semestre ${code}. Tente de novo.`, { ms: 4000 });
  }

  // ---------- Behaviour ----------

  const actions = {
    toggle(app, id) {
      const { data, sample } = app;
      if (app.android) {
        const open =
          data.disciplines.openSemester === undefined
            ? sample.past[0]?.id
            : data.disciplines.openSemester;
        data.disciplines.openSemester = open === id ? null : id;
        return;
      }
      const index = sample.past.findIndex((semester) => semester.id === id);
      const { open, downloaded } = data.disciplines;
      open[id] = !(open[id] ?? (index === 0 || downloaded.includes(id)));
    },
    download(app, id) {
      const state = app.data.disciplines;
      if (state.downloading.includes(id)) return;
      state.downloading.push(id);
      app.after(1900, () => {
        state.downloading = state.downloading.filter((item) => item !== id);
        if (app.offline || app.outcome === "disciplines.download-error") failDownload(app, id);
        else store(app, id);
      });
    },
    retry(app) {
      app.data.disciplines.phase = "loading";
      app.after(1200, () => {
        const failed = app.offline || app.outcome === "disciplines.load-error";
        app.data.disciplines.phase = failed ? "error" : "ready";
      });
    },
    pane(app, pane) {
      app.data.disciplines.pane = pane;
    },
    swipePane(app, _, { dir }) {
      if (app.android) app.data.disciplines.pane = dir === "left" ? "history" : "current";
    },
    program(app, track) {
      app.data.disciplines.program = track;
      app.data.disciplines.openSemester = undefined;
    },
    // The banner scrolls to the first discipline it talks about.
    showFlagged(app, _, { el }) {
      const scroller = el.closest(".scroll");
      const card = scroller.querySelector('[data-flagged="true"]');
      scroller.scrollTo({ top: card.offsetTop - 14, behavior: "smooth" });
    },
    group(app, code) {
      editDetail(app, { group: code || null });
    },
    syllabus(app) {
      editDetail(app, { syllabusOpen: !detailView(app).syllabusOpen });
    },
    tab(app, tab) {
      editDetail(app, { tab });
    },
    allClasses(app) {
      editDetail(app, { allClasses: !detailView(app).allClasses });
    },
    // Tasks are calendar entries: the Calendário's composer opens with this discipline picked.
    addTask(app, id) {
      app.run("calendar.add");
      app.data.calendar.composer.discipline = id;
    },
  };

  // ---------- States ----------

  // Opens a state already scrolled to a section, or to a discipline's card, further down.
  function showSection(app, name) {
    queueMicrotask(() => {
      const section = app.shown?.querySelector(`[data-section="${name}"], [data-key="${name}"]`);
      const scroller = section?.closest(".scroll");
      if (!scroller) return;
      let top = 0;
      for (let el = section; el && el !== scroller; el = el.offsetParent) top += el.offsetTop;
      scroller.scrollTop = top - (app.ios ? 128 : 18);
    });
  }

  const turmas = (change) => (app) => {
    app.tab("disciplines");
    change?.(app);
  };
  const history = (change) =>
    turmas((app) => {
      change?.(app);
      app.data.disciplines.pane = "history";
      showSection(app, "history");
    });
  const discipline = (id, change, section) => (app) => {
    change?.(app, app.sample.discipline(id));
    app.tab("disciplines", [["discipline", id]]);
    if (section) showSection(app, section);
  };
  const withView = (id, view, section, change) => (app) => {
    discipline(id, change, section)(app);
    editDetail(app, view);
  };

  // Gives an evaluation each mark, in order, and a date that has already passed.
  const TAKEN = ["2026-09-09", "2026-09-22", "2026-09-29"];
  const setMarks = (item, marks) => {
    for (const [index, value] of marks.entries()) {
      const grade = item.grades[index];
      grade.value = value;
      if (grade.date > TAKEN.at(-1)) grade.date = TAKEN[index];
    }
  };
  const inFinals = (item) => {
    setMarks(item, [4.8, 5.4, 6.3]);
    Object.assign(item, { finals: true, missed: 6, exam: { value: null, date: "2026-10-10" } });
  };

  const PROGRAM_COURSES = () => [
    closedCourse("s1", 1, "PGC201", "Aprendizado de Máquina", "Helena Prado", 60, 0, [9.1], {
      final: 9.1,
      approved: true,
    }),
    closedCourse("s2", 3, "PGC115", "Metodologia da Pesquisa", "Otávio Luz", 45, 2, [8.6], {
      final: 8.6,
      approved: true,
    }),
  ];

  const TASKS = [
    { id: "t1", title: "Entregar lista 3 de exercícios", start: "2026-09-29", category: "task" },
    { id: "t2", title: "Relatório parcial do projeto", start: "2026-10-01", category: "task" },
    { id: "t3", title: "Seminário sobre árvores AVL", start: "2026-10-02", category: "exam" },
    {
      id: "t4",
      title: "Revisar listas 4 a 6 pra AV2",
      start: "2026-10-06",
      end: "2026-10-08",
      category: "study",
    },
    { id: "t5", title: "Apresentar o projeto final", start: "2026-12-02", category: "task" },
    {
      id: "t6",
      title: "Reunião do grupo de estudos",
      start: "2026-09-24",
      category: "life",
      completed: true,
    },
  ];
  const setTasks = (id, tasks) => (app) => {
    app.sample.personalEvents = tasks.map((task) => ({
      reminder: "dayBefore",
      notes: "",
      ...task,
      discipline: id,
    }));
  };

  const LONG_PLAN = [
    lecture("2026-08-12", "Apresentação da disciplina", 1),
    lecture("2026-08-19", null, 2),
    lecture("2026-08-26", "Revisão de ponteiros e structs", 2),
    lecture("2026-09-02", "Alocação dinâmica"),
    lecture("2026-09-14", "Listas ligadas: inserção e remoção", 3),
    lecture("2026-09-21", "Pilhas — aplicações", 1),
    lecture("2026-10-05", "Filas e deques", 2),
    lecture("2026-10-07", "Árvores binárias — introdução"),
    lecture("2026-10-19", "Percursos em árvores"),
    lecture("2026-10-28", "Árvores AVL"),
    lecture(null, "Apresentação dos projetos"),
  ];

  const only = (platform, note) => ({ only: platform, note });

  const turmasStates = [
    { heading: "Current semester" },
    { id: "disciplines.current", label: "Semester under way", run: turmas() },
    {
      id: "disciplines.no-grades",
      label: "No grade out yet",
      run: turmas((app) => {
        for (const item of app.sample.disciplines)
          for (const grade of item.grades) grade.value = null;
      }),
    },
    {
      id: "disciplines.needs-attention",
      label: "Final exam, low mean, absences",
      run: turmas((app) => {
        const [first, second, , fourth, fifth] = app.sample.disciplines;
        inFinals(first);
        setMarks(second, [4.2]);
        fourth.missed = 13;
        fifth.missed = 17;
      }),
    },
    {
      id: "disciplines.absences",
      label: "Absences close to the limit and over it",
      run: turmas((app) => {
        const [fourth, fifth] = app.sample.disciplines.slice(-2);
        fourth.missed = 13;
        fifth.missed = 17;
        showSection(app, "d4");
      }),
    },
    {
      id: "disciplines.two-groups",
      label: "Theory and practice in one card",
      ...only("ios", "Android's card does not name the groups."),
      run: turmas((app) => showSection(app, "d3")),
    },
    {
      id: "disciplines.verdicts",
      label: "Passed and failed",
      run: turmas((app) => {
        const [first, second, third, fourth, fifth] = app.sample.disciplines;
        setMarks(first, [8.3, 7.9, 9.4]);
        setMarks(second, [4.1, 3.2, 5.0]);
        setMarks(third, [6.8, 7.7, 9.0]);
        setMarks(fourth, [6.0, 8.4]);
        setMarks(fifth, [9.1, 9.6]);
        Object.assign(first, { final: 8.5, approved: true });
        Object.assign(second, { final: 4.1, approved: false });
        Object.assign(fifth, { final: 9.3, approved: true });
      }),
    },
    {
      id: "disciplines.evaluation-soon",
      label: "Evaluations today and in two days",
      ...only("ios", "Android's card counts the evaluations and does not show the next date."),
      run: turmas((app) => {
        const [first, second] = app.sample.disciplines;
        first.grades[1].date = "2026-10-01";
        second.grades[1].date = "2026-10-03";
      }),
    },
    {
      id: "disciplines.grade-late",
      label: "Exam taken, grade not out",
      ...only("ios", "iOS turns the dot into a dash; Android always shows a dash."),
      run: turmas((app) => {
        app.sample.disciplines[0].grades[1].date = "2026-09-28";
      }),
    },
    {
      id: "disciplines.single",
      label: "One discipline, nothing registered in it",
      run: turmas((app) => {
        const [first] = app.sample.disciplines;
        Object.assign(first, { teacher: null, grades: [], missed: 0 });
        app.sample.disciplines = [first];
      }),
    },
    { heading: "History" },
    { id: "disciplines.history", label: "Past semester open", run: history() },
    {
      id: "disciplines.history-collapsed",
      label: "Past semester closed",
      run: history((app) => {
        app.data.disciplines.open["20252"] = false;
        app.data.disciplines.openSemester = null;
      }),
    },
    {
      id: "disciplines.history-full",
      label: "Every semester downloaded",
      run: history((app) => {
        for (const id of ["20242", "20241"]) store(app, id);
        app.data.disciplines.downloaded = ["20242"];
      }),
    },
    {
      id: "disciplines.history-finals",
      label: "Final exam still to come",
      note: "It does not count as passed yet. iOS shows only the mean; Android also says “Prova final”.",
      run: history((app) => {
        const [first] = app.sample.past[0].disciplines;
        Object.assign(first, { final: 6.2, approved: null, finals: true });
      }),
    },
    {
      id: "disciplines.programs",
      label: "Two programs",
      ...only("android", "iOS lists every program's semesters together."),
      run: history((app) => {
        app.data.disciplines.scores = { PGC: 8.8 };
        app.sample.past.unshift({
          id: "20261",
          code: "2026.1",
          track: "PGC",
          disciplines: PROGRAM_COURSES(),
        });
      }),
    },
    {
      id: "disciplines.between-semesters",
      label: "Between two semesters",
      note: "Android promotes the last semester to its first tab.",
      run: turmas((app) => {
        app.data.disciplines.running = false;
      }),
    },
    {
      id: "disciplines.first-semester",
      label: "No past semester",
      run: history((app) => {
        app.sample.past = [];
        app.sample.pending = [];
      }),
    },
    { heading: "Download a past semester" },
    {
      id: "disciplines.downloading",
      label: "Downloading",
      run: history((app) => {
        app.data.disciplines.openSemester = null;
        app.data.disciplines.open["20252"] = false;
        actions.download(app, "20242");
      }),
    },
    {
      id: "disciplines.downloaded",
      label: "Downloaded",
      run: history((app) => {
        app.data.disciplines.open["20252"] = false;
        app.data.disciplines.openSemester = "20242";
        store(app, "20242");
      }),
    },
    {
      id: "disciplines.download-retry",
      label: "Download failed",
      run: history((app) => {
        if (app.ios) app.dialog("disciplines.download-failed");
        else app.toast("Não deu para baixar o semestre 2024.2. Tente de novo.", { sticky: true });
      }),
    },
    {
      id: "disciplines.only-pending",
      label: "Only semesters to download",
      run: history((app) => {
        app.data.disciplines.running = false;
        app.sample.past = [];
      }),
    },
    { heading: "Loading and empty" },
    {
      id: "disciplines.loading",
      label: "First load",
      ...only("ios", "Android shows its empty message until the first sync lands."),
      run: turmas(actions.retry),
    },
    {
      id: "disciplines.error",
      label: "Could not load",
      ...only("ios", "Android has no separate error state."),
      run: turmas((app) => {
        app.data.disciplines.phase = "error";
      }),
    },
    {
      id: "disciplines.refreshing",
      label: "Pulled to refresh",
      ...only("ios", "Android has no pull to refresh here. Offline, iOS keeps the saved list."),
      run: turmas((app) => app.refresh()),
    },
    {
      id: "disciplines.empty",
      label: "Nothing at all",
      run: turmas((app) => {
        app.data.disciplines.running = false;
        app.sample.past = [];
        app.sample.pending = [];
      }),
    },
  ];

  const detailStates = [
    { heading: "Grades" },
    { id: "discipline.detail.partial", label: "Some grades out", run: discipline("d1") },
    {
      id: "discipline.detail.needs-more",
      label: "Needs more than 7",
      run: discipline("d2", (app, item) => setMarks(item, [5.8, 6.2])),
    },
    {
      id: "discipline.detail.unreachable",
      label: "7 is out of reach",
      run: discipline("d2", (app, item) => setMarks(item, [3.9, 4.6])),
    },
    {
      id: "discipline.detail.secured",
      label: "7 already secured",
      run: discipline("d1", (app, item) => {
        setMarks(item, [10, 9.8]);
        for (const [index, weight] of [4, 4, 2].entries()) item.grades[index].weight = weight;
      }),
    },
    {
      id: "discipline.detail.weighted",
      label: "Weighted, one grade late",
      run: discipline(
        "d1",
        (app, item) => {
          for (const [index, weight] of [2, 3, 5].entries()) item.grades[index].weight = weight;
          item.grades[1].date = "2026-09-28";
        },
        "grades",
      ),
    },
    {
      id: "discipline.detail.all-grades",
      label: "Every grade out",
      run: discipline("d1", (app, item) => setMarks(item, [8.3, 7.4, 9.0])),
    },
    { id: "discipline.detail.no-grades", label: "No grade out yet", run: discipline("d4") },
    {
      id: "discipline.detail.no-evaluations",
      label: "No evaluation registered",
      run: discipline("d4", (app, item) => {
        item.grades = [];
      }),
    },
    { heading: "Final exam and result" },
    {
      id: "discipline.detail.finals",
      label: "Going to the final exam",
      run: discipline("d1", (app, item) => inFinals(item)),
    },
    {
      id: "discipline.detail.finals-grades",
      label: "Final exam in the grade list",
      run: discipline("d1", (app, item) => inFinals(item), "grades"),
    },
    {
      id: "discipline.detail.passed-finals",
      label: "Passed after the final exam",
      run: discipline("d1", (app, item) => {
        inFinals(item);
        item.exam = { value: 8.5, date: "2026-09-30" };
        Object.assign(item, { final: 6.7, approved: true });
      }),
    },
    {
      id: "discipline.detail.failed-finals",
      label: "Failed after the final exam",
      run: discipline("p2", (app, item) => {
        item.exam.value = 3.1;
        item.final = 4.4;
      }),
    },
    { id: "discipline.detail.approved", label: "Past discipline, passed", run: discipline("p1") },
    {
      id: "discipline.detail.failed",
      label: "Past discipline, failed",
      run: discipline("p1", (app, item) => {
        setMarks(item, [2.4, 1.9, 3.5]);
        Object.assign(item, { final: 2.6, approved: false, missed: 9 });
      }),
    },
    { heading: "Theory and practice" },
    {
      id: "discipline.detail.groups",
      label: "Every group",
      note: "Android merges the groups' grades, so its filter only changes files and classes.",
      run: discipline("d3"),
    },
    {
      id: "discipline.detail.group-theory",
      label: "Theory",
      run: withView("d3", { group: "T01" }),
    },
    {
      id: "discipline.detail.group-practice",
      label: "Practice",
      run: withView("d3", { group: "T01P01" }),
    },
    { heading: "Absences" },
    {
      id: "discipline.detail.attendance-ok",
      label: "Plenty of room",
      run: discipline("d1", null, "attendance"),
    },
    {
      id: "discipline.detail.attendance",
      label: "Half the limit gone",
      run: discipline("d4", null, "attendance"),
    },
    {
      id: "discipline.detail.attendance-critical",
      label: "Close to the limit",
      run: discipline(
        "d4",
        (app, item) => {
          item.missed = 13;
        },
        "attendance",
      ),
    },
    {
      id: "discipline.detail.attendance-over",
      label: "Over the limit",
      run: discipline(
        "d4",
        (app, item) => {
          item.missed = 17;
        },
        "attendance",
      ),
    },
    { heading: "Tasks" },
    {
      id: "discipline.detail.tasks",
      label: "Every due date",
      run: discipline("d1", setTasks("d1", TASKS), "tasks"),
    },
    {
      id: "discipline.detail.tasks-empty",
      label: "No task yet",
      run: discipline("d2", null, "tasks"),
    },
    {
      id: "discipline.detail.tasks-add",
      label: "Adding one",
      run: (app) => {
        discipline("d2", null, "tasks")(app);
        actions.addTask(app, "d2");
      },
    },
    {
      id: "discipline.detail.tasks-done",
      label: "Everything done",
      run: discipline(
        "d1",
        setTasks(
          "d1",
          TASKS.slice(0, 2).map((task) => ({ ...task, completed: true })),
        ),
        "tasks",
      ),
    },
    {
      id: "discipline.detail.tasks-past",
      label: "Past discipline with old tasks",
      run: discipline(
        "p1",
        setTasks("p1", [
          {
            id: "t7",
            title: "Entregar projeto final",
            start: "2025-12-03",
            category: "task",
            completed: true,
          },
        ]),
        "tasks",
      ),
    },
    { heading: "Syllabus, classes and files" },
    {
      id: "discipline.detail.syllabus-open",
      label: "Whole syllabus",
      run: withView("d1", { syllabusOpen: true }, "syllabus"),
    },
    {
      id: "discipline.detail.classes",
      label: "Classes",
      run: (app) =>
        withView("d1", { tab: "classes" }, app.ios ? "classes" : "tabs", (_, item) => {
          item.lectures = LONG_PLAN;
        })(app),
    },
    {
      id: "discipline.detail.classes-all",
      label: "Whole class plan",
      ...only("android", "iOS always lists every class."),
      run: withView("d1", { tab: "classes", allClasses: true }, "tabs", (app, item) => {
        item.lectures = LONG_PLAN;
      }),
    },
    {
      id: "discipline.detail.files",
      label: "Every kind of file",
      run: (app) =>
        discipline(
          "d1",
          (_, item) => {
            item.files.push(file("Resumo da aula", "resumo.txt", "2026-08-26"), {
              name: "Plano de ensino",
              url: "ftp.example.org/plano-de-ensino.odt",
            });
          },
          app.ios ? "files" : "tabs",
        )(app),
    },
    {
      id: "discipline.detail.no-files-in-group",
      label: "No file in the chosen group",
      run: (app) =>
        withView("d3", { group: "T01P01" }, app.ios ? "files" : "tabs", (_, item) => {
          item.files = item.files.filter(({ group }) => group === "T01");
        })(app),
    },
    {
      id: "discipline.detail.nothing-published",
      label: "Nothing published by the teacher",
      run: (app) =>
        withView("d4", { tab: "classes" }, app.ios ? "attendance" : "tabs", (_, item) => {
          Object.assign(item, { syllabus: null, lectures: [], files: [], department: null });
        })(app),
    },
    { heading: "Around the screen" },
    {
      id: "discipline.detail.materials-off",
      label: "Materials turned off",
      run: discipline("d1", (app) => {
        app.flags.materials = false;
      }),
    },
    {
      id: "discipline.detail.stale",
      label: "Offline, saved days ago",
      ...only("ios", "Android shows the saved copy without saying how old it is."),
      run: discipline(
        "d1",
        (app) => {
          app.data.disciplines.syncedMinutes = 3 * 1440;
        },
        "files",
      ),
    },
    {
      id: "discipline.detail.loading",
      label: "Opening",
      note: "Android draws what the card already knew; iOS waits for the saved copy.",
      run: (app) => {
        withView("d1", { loading: true })(app);
        app.after(1300, () => editDetail(app, { loading: false }));
      },
    },
  ];

  feature("disciplines", {
    data(app) {
      describeSample(app.sample);
      return {
        phase: "ready",
        // Whether today falls inside a semester.
        running: true,
        // iOS keeps each past semester's own fold; Android opens one at a time.
        open: {},
        openSemester: undefined,
        downloading: [],
        downloaded: [],
        pane: "current",
        program: undefined,
        scores: {},
        views: {},
        syncedMinutes: 2,
      };
    },
    screens: {
      disciplines: { ios: iosTurmas, android: androidTurmas },
      discipline: { ios: iosDetail, android: androidDetail },
    },
    dialogs: {
      "disciplines.download-failed": () => ({
        title: "Não deu para baixar o semestre",
        message: "Sem conexão. Verifique sua internet e tente de novo.",
      }),
    },
    actions,
    outcomes: [
      ["disciplines.load-error", "Turmas: the list does not load"],
      ["disciplines.download-error", "Turmas: a past semester does not download"],
    ],
    catalog: [
      {
        group: "Tabs",
        id: "disciplines",
        title: "Turmas",
        icon: "layers",
        states: turmasStates,
      },
      {
        group: "Tabs",
        id: "discipline",
        title: "Disciplina",
        icon: "graduation-cap",
        states: detailStates,
      },
    ],
  });
})();
