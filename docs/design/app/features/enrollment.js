// Matrícula: the enrollment window, the offers, one discipline's sections, the timetable, the review
// and the confirmation. The whole flow edits one proposal, kept in app.data.enrollment.
// iOS: Features/Enrollment · Android: ui/feature/enrollment · Rules: docs/enrollment.md
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format, disciplineColor } = ui;

  // ---------- Catalogue ----------

  const minutes = (time) => {
    const [hours, rest] = time.split(":").map(Number);
    return hours * 60 + rest;
  };
  // Weekdays count from Sunday (0) to Saturday (6), as SAGRES sends them.
  const meeting = (kind, shift, teachers, room, slots) => ({
    kind,
    shift,
    teachers,
    room,
    slots: slots.map(([day, start, end]) => ({ day, start: minutes(start), end: minutes(end) })),
  });
  const section = (id, label, filled, total, meetings, options = {}) => ({
    id,
    label,
    filled,
    total,
    meetings,
    priority: false, // the course has priority over these seats
    swap: true, // seeds "aceitar outra turma"
    ahead: 0, // students already queued
    saved: false, // part of the proposal saved in SAGRES
    ...options,
  });

  const catalogue = () => [
    {
      id: "206",
      code: "TEC401",
      name: "Circuitos Digitais",
      hours: 60,
      mandatory: true,
      period: 2,
      suggested: true,
      color: 3,
      prerequisites: [],
      sections: [
        section(
          "30901",
          "T01P01",
          22,
          40,
          [
            meeting("Teórica", "morning", ["Paulo Serra"], "PAT54 · UEFS", [[1, "07:30", "09:30"]]),
            meeting("Prática", "afternoon", ["Paulo Serra"], "Lab. Hardware · UEFS", [
              [5, "15:30", "17:30"],
            ]),
          ],
          { priority: true },
        ),
      ],
    },
    {
      id: "201",
      code: "EXA427",
      name: "Estruturas de Dados",
      hours: 60,
      mandatory: true,
      period: 4,
      suggested: true,
      color: 1,
      prerequisites: [{ code: "EXA801", name: "Algoritmos e Programação I", met: true }],
      sections: [
        section(
          "30101",
          "T01",
          31,
          50,
          [
            meeting("Teórica", "afternoon", ["Matheus Andrade"], "PAT76 · UEFS", [
              [1, "13:30", "15:30"],
              [3, "13:30", "15:30"],
            ]),
          ],
          { priority: true, saved: true },
        ),
        section("30102", "T02", 47, 50, [
          meeting("Teórica", "night", ["Cláudia Ribeiro"], "MA09 · UEFS", [
            [2, "18:50", "20:50"],
            [4, "18:50", "20:50"],
          ]),
        ]),
      ],
    },
    {
      id: "202",
      code: "TEC499",
      name: "Sistemas Digitais",
      hours: 60,
      mandatory: true,
      period: 4,
      suggested: false,
      color: 0,
      prerequisites: [{ code: "TEC401", name: "Circuitos Digitais", met: false }],
      sections: [
        section(
          "30201",
          "T01P01",
          22,
          40,
          [
            meeting("Teórica", "afternoon", ["Roberto Sales"], "PAT54 · UEFS", [
              [1, "13:30", "15:30"],
            ]),
            meeting("Prática", "afternoon", ["Roberto Sales"], "Lab. Hardware · UEFS", [
              [5, "15:30", "17:30"],
            ]),
          ],
          { priority: true },
        ),
        section("30202", "T02P02", 12, 40, [
          meeting("Teórica", "morning", ["Roberto Sales"], "PAT55 · UEFS", [[2, "07:30", "09:30"]]),
          meeting("Prática", "morning", ["Helena Past"], "Lab. Hardware · UEFS", [
            [4, "09:30", "11:30"],
          ]),
        ]),
      ],
    },
    {
      id: "203",
      code: "EXA866",
      name: "Cálculo Numérico",
      hours: 60,
      mandatory: true,
      period: 4,
      suggested: true,
      color: 3,
      prerequisites: [{ code: "EXA703", name: "Cálculo Diferencial I", met: true }],
      sections: [
        section(
          "30301",
          "T01",
          45,
          45,
          [
            meeting("Teórica", "morning", ["Sônia Vasconcelos"], "MA12 · UEFS", [
              [2, "07:30", "09:30"],
              [4, "07:30", "09:30"],
            ]),
          ],
          { priority: true, ahead: 6 },
        ),
        section(
          "30302",
          "T02",
          39,
          45,
          [
            meeting("Teórica", "night", ["Ivan Coutinho"], "MA08 · UEFS", [
              [3, "20:50", "22:50"],
              [5, "20:50", "22:50"],
            ]),
          ],
          { saved: true },
        ),
      ],
    },
    {
      id: "204",
      code: "TEC502",
      name: "Concorrência e Conectividade",
      hours: 60,
      mandatory: true,
      period: 4,
      suggested: true,
      color: 4,
      prerequisites: [],
      sections: [
        section(
          "30401",
          "T01",
          18,
          40,
          [
            meeting("Teórica", "afternoon", ["Gustavo Lemos"], "PAT80 · UEFS", [
              [1, "13:30", "15:30"],
              [4, "13:30", "15:30"],
            ]),
          ],
          { priority: true },
        ),
        section(
          "30402",
          "T02",
          25,
          40,
          [
            meeting("Teórica", "night", ["Gustavo Lemos"], "PAT81 · UEFS", [
              [1, "18:50", "20:50"],
              [3, "18:50", "20:50"],
            ]),
          ],
          { saved: true },
        ),
      ],
    },
    {
      id: "205",
      code: "TEC505",
      name: "Banco de Dados",
      hours: 60,
      mandatory: true,
      period: 4,
      suggested: false,
      color: 2,
      prerequisites: [],
      sections: [
        section(
          "30501",
          "T01",
          20,
          45,
          [
            meeting("Teórica", "morning", ["Letícia Moura"], "LCC1 · UEFS", [
              [3, "09:30", "11:30"],
              [5, "09:30", "11:30"],
            ]),
          ],
          { priority: true, saved: true },
        ),
        section("30502", "T02", 3, 45, [meeting("Teórica", "undefined", [], null, [])]),
      ],
    },
    {
      id: "301",
      code: "LET021",
      name: "Inglês Instrumental",
      hours: 30,
      mandatory: false,
      period: 0,
      suggested: false,
      color: 1,
      prerequisites: [],
      sections: [
        section(
          "30601",
          "T01",
          14,
          35,
          [
            meeting("Teórica", "afternoon", ["Marina Coelho"], "MOD7 · UEFS", [
              [5, "13:30", "15:30"],
            ]),
          ],
          { swap: false },
        ),
      ],
    },
    {
      id: "162",
      code: "CHF336",
      name: "Psicologia Social Comunitária",
      hours: 30,
      mandatory: false,
      period: 0,
      suggested: false,
      color: 0,
      prerequisites: [{ code: "CHF330", name: "Psicologia Social", met: false }],
      sections: [
        section(
          "30701",
          "T01",
          8,
          50,
          [meeting("Teórica", "night", ["José Andrade"], "MOD3 · UEFS", [[2, "18:50", "20:50"]])],
          { swap: false },
        ),
      ],
    },
    {
      id: "302",
      code: "TEC540",
      name: "Introdução à Inteligência Artificial",
      hours: 60,
      mandatory: false,
      period: 0,
      suggested: false,
      color: 1,
      prerequisites: [{ code: "EXA427", name: "Estruturas de Dados", met: false }],
      sections: [
        section(
          "30801",
          "T01",
          27,
          30,
          [
            meeting("Teórica", "afternoon", ["Daniel Prado"], "LCC2 · UEFS", [
              [2, "15:30", "17:30"],
              [4, "15:30", "17:30"],
            ]),
          ],
          { swap: false },
        ),
      ],
    },
  ];

  // ---------- Rules, the same on both platforms ----------

  const session = (app) => app.data.enrollment;
  const isFull = ({ filled, total }) => filled >= total;
  const isTight = ({ filled, total }) => filled < total && filled / total >= 0.85;
  const slotsOf = (item) => item.meetings.flatMap(({ slots }) => slots);
  const hasSchedule = (item) => slotsOf(item).length > 0;
  const hasUnmet = ({ prerequisites }) => prerequisites.some(({ met }) => !met);

  const findDiscipline = (app, id) => session(app).disciplines.find((item) => item.id === id);
  const findPick = (app, id) => session(app).picks.find((pick) => pick.discipline === id);

  // The picks joined to their catalogue rows, in the order they were chosen.
  const resolve = (app) =>
    session(app).picks.flatMap((pick) => {
      const discipline = findDiscipline(app, pick.discipline);
      const chosen = discipline?.sections.find(({ id }) => id === pick.section);
      return chosen ? [{ ...pick, discipline, section: chosen }] : [];
    });

  const makePick = (enrollmentWindow, discipline, chosen) => ({
    discipline: discipline.id,
    section: chosen.id,
    swap: chosen.swap,
    queued: isFull(chosen) && enrollmentWindow.queue,
  });

  // The proposal saved in SAGRES, so a returning student resumes it.
  const savedPicks = (data) =>
    data.disciplines.flatMap((discipline) => {
      const saved = discipline.sections.find((item) => item.saved);
      return saved ? [makePick(data.window, discipline, saved)] : [];
    });

  // The first weekday two sections share a time, or undefined when they fit.
  const clashDay = (one, other) =>
    slotsOf(one).find((a) =>
      slotsOf(other).some((b) => a.day === b.day && a.start < b.end && b.start < a.end),
    )?.day;

  function conflictsOf(picks) {
    return picks.flatMap((first, index) =>
      picks.slice(index + 1).flatMap((second) => {
        const day = clashDay(first.section, second.section);
        return day === undefined ? [] : [{ first, second, day }];
      }),
    );
  }

  // The pick of another discipline that keeps this section from being chosen.
  function clashWith(app, discipline, candidate) {
    for (const pick of resolve(app)) {
      if (pick.discipline.id === discipline.id) continue;
      const day = clashDay(candidate, pick.section);
      if (day !== undefined) return { ...pick, day };
    }
    return null;
  }

  const isReadonly = (app) => session(app).window.state === "closed" && !session(app).reopened;
  const canEdit = (app) =>
    session(app).window.state === "open" ||
    (session(app).window.state === "closed" && session(app).reopened);

  // Everything a screen says about the proposal, computed once per render.
  function proposal(app) {
    const { window: enrollment } = session(app);
    const picks = resolve(app);
    const conflicts = conflictsOf(picks);
    const hours = picks.reduce((sum, { discipline }) => sum + discipline.hours, 0);
    const late = enrollment.end && app.now > new Date(enrollment.end);
    const blockers = [
      late && "prazo de matrícula encerrado",
      conflicts.length && plural(conflicts.length, "conflito", "conflitos"),
      hours < enrollment.min && `${enrollment.min - hours}h abaixo do mínimo`,
      hours > enrollment.max && `${hours - enrollment.max}h acima do máximo`,
    ].filter(Boolean);
    return {
      picks,
      conflicts,
      hours,
      min: enrollment.min,
      max: enrollment.max,
      queued: picks.filter((pick) => pick.queued).length,
      swaps: picks.filter((pick) => pick.swap).length,
      unmet: picks.filter(({ discipline }) => hasUnmet(discipline)),
      blockers,
      canSubmit: picks.length > 0 && !blockers.length && canEdit(app),
    };
  }

  // ---------- Copy ----------

  const plural = (count, one, other) => `${count} ${count === 1 ? one : other}`;
  const disciplineCount = (count) => plural(count, "disciplina", "disciplinas");
  const sectionCount = ({ sections }) => plural(sections.length, "turma", "turmas");
  const conflictCount = (count) => plural(count, "conflito", "conflitos");

  const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const dayName = (app, day) =>
    app.android && day > 0 && day < 6 ? `${WEEKDAYS[day]}-feira` : WEEKDAYS[day];
  const conflictLine = (app, { first, second, day }) =>
    `${first.discipline.code} ${first.section.label} × ${second.discipline.code} ${second.section.label} · ${dayName(app, day)}`;

  const SHIFTS = {
    morning: "Matutino",
    afternoon: "Vespertino",
    night: "Noturno",
    undefined: "A definir",
  };

  const seatLabel = (item) => (isFull(item) ? "lotada" : isTight(item) ? "quase cheia" : "vagas");
  const seatTone = (app, item) => {
    const tone = isFull(item) ? "bad" : isTight(item) ? "warn" : "ok";
    return TONES[app.platform][tone];
  };
  const TONES = {
    ios: { bad: "var(--danger)", warn: "var(--warn)", ok: "var(--ok)", none: "var(--ink4)" },
    android: {
      bad: "var(--status-bad)",
      warn: "var(--status-warn)",
      ok: "var(--status-ok)",
      none: "var(--outline-variant)",
    },
  };

  // The hours against the window's bounds: a tone and the words of the chip.
  function workload(app, { hours, min, max }) {
    const tones = TONES[app.platform];
    if (hours > max) return { color: tones.bad, text: "acima do limite" };
    if (!hours) return { color: tones.none, text: "comece a montar" };
    if (hours < min) return { color: tones.warn, text: `faltam ${min - hours}h` };
    return { color: tones.ok, text: "dentro do limite", ok: true };
  }

  // One line per time band: ["Seg, Qua", "13:30–15:30"].
  function scheduleLines(item) {
    const byTime = new Map();
    for (const { day, start, end } of slotsOf(item)) {
      const time = `${format.time(start)}–${format.time(end)}`;
      byTime.set(time, [...(byTime.get(time) ?? []), day]);
    }
    return [...byTime].map(([time, days]) => [
      days
        .toSorted((a, b) => a - b)
        .map((day) => DAYS[day])
        .join(", "),
      time,
    ]);
  }

  const queueBadge = ({ section: { ahead } }) =>
    ahead ? `Fila · ${ahead + 1}º` : "Fila · na espera";

  const ERRORS = {
    ios: {
      session: "Sua sessão expirou. Entre novamente para continuar.",
      network: "Sem conexão. Verifique sua internet e tente de novo.",
      generic: "O SAGRES não conseguiu responder agora. Tente de novo em instantes.",
    },
    android: {
      session: "Sua sessão expirou. Entre novamente.",
      network: "Sem conexão. Verifique sua internet e tente de novo.",
      generic: "Algo deu errado. Tente novamente em instantes.",
    },
  };
  // A message from the server is shown as it came.
  const errorText = (app, error) => ERRORS[app.platform][error] ?? error;

  const dateLabel = (iso) => (iso ? format.day(new Date(iso)) : null);
  const timeLabel = (iso) => iso.slice(11, 16).replace(":", "h");
  const daysLeft = (app, iso) =>
    Math.max(0, Math.ceil((new Date(iso ?? app.now) - app.now) / 86_400_000));
  function remainingShare(app, { start, end }) {
    if (!start || !end) return 0;
    return Math.min(1, Math.max(0, (new Date(end) - app.now) / (new Date(end) - new Date(start))));
  }

  // ---------- Search ----------

  const fold = (text) =>
    text
      .toLowerCase()
      .normalize("NFD")
      .replaceAll(/\p{Mn}/gu, "");

  // Curriculum periods in order, the electives (period 0) last.
  function offeredGroups(app) {
    const { disciplines, filter, query } = session(app);
    const term = fold(query.trim());
    const found = disciplines.filter(
      ({ code, name, mandatory }) =>
        (filter === "all" || mandatory === (filter === "mandatory")) &&
        (fold(code).includes(term) || fold(name).includes(term)),
    );
    const periods = [...new Set(found.map(({ period }) => period))].toSorted(
      (a, b) => (a || Infinity) - (b || Infinity),
    );
    return periods.map((period) => ({
      title: period ? `${period}º período` : "Optativas",
      disciplines: found.filter((item) => item.period === period),
    }));
  }

  const FILTERS = [
    { id: "all", label: "Todas" },
    { id: "mandatory", label: "Obrigatórias" },
    { id: "optional", label: "Optativas" },
  ];

  // ---------- Week grid ----------

  const GRID_START = 7 * 60;
  const GRID_END = 23 * 60;
  const GRID_DAYS = [1, 2, 3, 4, 5, 6];
  const GRID_HOURS = [7, 9, 11, 13, 15, 17, 19, 21, 23];

  // A day's blocks in the first free lane each, so overlaps sit side by side.
  function layoutDay(picks, day) {
    const blocks = picks
      .flatMap((pick) =>
        slotsOf(pick.section)
          .filter((slot) => slot.day === day)
          .map((slot) => ({ ...slot, discipline: pick.discipline })),
      )
      .toSorted((a, b) => a.start - b.start);
    const laneEnds = [];
    for (const block of blocks) {
      const free = laneEnds.findIndex((end) => end <= block.start);
      block.lane = free < 0 ? laneEnds.length : free;
      laneEnds[block.lane] = block.end;
      block.conflict = blocks.some(
        (other) =>
          other.discipline !== block.discipline &&
          other.start < block.end &&
          block.start < other.end,
      );
    }
    return { blocks, lanes: Math.max(1, laneEnds.length) };
  }

  function weekGrid(app, picks) {
    const height = app.ios ? 560 : 520;
    const top = (minute) => ((minute - GRID_START) / (GRID_END - GRID_START)) * height;
    const block = ({ start, end, lane, conflict, discipline }) => {
      const size = Math.max(16, top(end) - top(start) - 2);
      return `<div class="enr-block${conflict ? " conflict" : ""}" style="--tint:${disciplineColor(app, discipline)};--lane:${lane};top:${top(start) + 1}px;height:${size}px"><b>${discipline.code}</b>${when(size > 30, `<time>${format.time(start)}</time>`)}</div>`;
    };
    const column = (day) => {
      const { blocks, lanes } = layoutDay(picks, day);
      return `<div class="enr-day" style="--lanes:${lanes}">${each(GRID_HOURS, (hour) => `<hr style="top:${top(hour * 60)}px">`)}${each(blocks, block)}</div>`;
    };
    return `<div class="enr-grid enr-card">
      <header><i></i>${each(GRID_DAYS, (day) => `<span>${DAYS[day]}</span>`)}</header>
      <div style="height:${height}px"><div class="enr-hours">${each(GRID_HOURS, (hour) => `<span style="top:${top(hour * 60) - 5}px">${`${hour}`.padStart(2, "0")}</span>`)}</div>${each(GRID_DAYS, column)}</div>
    </div>`;
  }

  const legend = (app, picks) =>
    `<div class="enr-legend fade-up" style="--delay:.2s">${each(picks, ({ discipline, section: { label } }) => `<span><i style="background:${disciplineColor(app, discipline)}"></i><b>${discipline.code}</b>${label}</span>`)}</div>`;

  const undefinedNote = (picks) => {
    const count = picks.filter((pick) => !hasSchedule(pick.section)).length;
    return when(
      count,
      `<p class="enr-pending"><i></i>${plural(count, "turma com horário a definir — não exibida na grade.", "turmas com horário a definir — não exibidas na grade.")}</p>`,
    );
  };

  // ---------- Shared markup ----------

  // Both apps draw the same meter: the allowed band, the fill and a tick at each bound.
  function workloadCard(app, totals, { compact } = {}) {
    const { hours, min, max } = totals;
    const { color, text, ok } = workload(app, totals);
    const at = (value) =>
      `${(Math.min(value, Math.max(max, hours)) / Math.max(max, hours)) * 100}%`;
    return `<div class="enr-workload enr-card${compact ? " compact" : ""}" style="--tone:${color}">
      <header><div><p>Carga horária</p><b>${hours}</b><span>h selecionadas</span></div>
        <em>${when(app.ios && ok, sf("checkmark", 9, { weight: "bold" }))}${text}</em></header>
      <div class="enr-track"><i class="band" style="left:${at(min)};right:calc(100% - ${at(max)})"></i><i class="fill" style="width:${at(hours)}"></i><u style="left:${at(min)}"></u><u style="left:${at(max)}"></u></div>
      <footer><span>mín ${min}h</span><span>máx ${max}h</span></footer></div>`;
  }

  const schedule = (app, item) =>
    hasSchedule(item)
      ? `<div class="enr-schedule">${each(scheduleLines(item), ([days, time]) => `<p><b>${days}</b><time>${time}</time></p>`)}</div>`
      : `<div class="enr-schedule tbd">${app.ios ? sf("clock", 11) : md("Filled.Schedule", 15)}Horário a definir</div>`;

  function seatMeter(app, item) {
    const share = Math.min(1, item.filled / item.total) * 100;
    return `<div class="enr-seats" style="--tone:${seatTone(app, item)}"><p><b>${item.filled}</b>/ ${item.total}</p><i><u style="width:${share}%"></u></i><small>${seatLabel(item)}</small></div>`;
  }

  const codeChip = (app, discipline, className = "") =>
    `<b class="enr-code ${className}" style="--tint:${disciplineColor(app, discipline)}">${discipline.code}</b>`;

  const kindBadge = ({ mandatory }) =>
    `<span class="enr-badge ${mandatory ? "mandatory" : "optional"}">${mandatory ? "Obrigatória" : "Optativa"}</span>`;

  const swapSwitch = (app, pick) =>
    ui.toggle(app, pick.swap, `enrollment.swap:${pick.discipline.id}`, {
      label: "Aceitar outra turma",
      disabled: !canEdit(app),
    });

  const emptyCard = (title, text) =>
    `<div class="enr-empty enr-card"><strong>${title}</strong><p>${esc(text)}</p></div>`;

  // ---------- iOS ----------

  const iosWash = (variant, opacity) =>
    `<div class="enr-wash" style="opacity:${opacity}">${ui.mesh(variant, { intensity: 0.5 })}</div>`;

  // Every step: the wash, a large title that fades into the bar, and the floating dock.
  const iosStep = (app, { title, wash, body, dock, back = true }) =>
    ui.page(app, {
      titleHtml: `<span class="enr-nav">${title}</span>`,
      back,
      backdrop: wash,
      className: dock ? "enr-docked" : "",
      body,
      footer: dock,
    });

  const iosHeader = (title, subtitle, { eyebrow = "", extra = "", className = "" } = {}) =>
    `<div class="enr-header ${className} fade-up" style="--delay:.02s"><div>${eyebrow}<h1>${esc(title)}</h1>${when(subtitle, `<p>${esc(subtitle)}</p>`)}</div>${extra}</div>`;

  const iosSection = (title, action) =>
    `<div class="enr-section"><h2>${title}</h2>${when(action, `<button data-act="enrollment.start">${action}</button>`)}</div>`;

  function iosDock(app, primary, action, { grid } = {}) {
    const totals = proposal(app);
    const { color } = workload(app, totals);
    const clashes = totals.conflicts.length;
    return `<div class="enr-dock"><div class="enr-sum"><p style="color:${color}">${totals.hours}h<small>/ ${totals.max}</small></p><span class="${clashes ? "bad" : ""}">${clashes ? conflictCount(clashes) : disciplineCount(totals.picks.length)}</span></div>
      ${when(grid, `<button class="grid press" data-act="go:enrollment.timetable">${sf("square.grid.2x2", 13, { weight: "semibold" })}Grade</button>`)}
      <button class="primary press" data-act="${action}">${primary}${sf("arrow.right", 12, { weight: "semibold" })}</button></div>`;
  }

  const iosBadge = {
    suggested: (text) => `<span class="enr-badge suggested"><i></i>${text}</span>`,
    queue: (text) => `<span class="enr-badge queue"><i></i>${text}</span>`,
    prerequisite: (text) =>
      `<span class="enr-badge prerequisite">${sf("exclamationmark.triangle.fill", 8, { weight: "bold" })}${text}</span>`,
    selected: (text) =>
      `<span class="enr-badge selected">${sf("checkmark", 9, { weight: "bold" })}${text}</span>`,
  };

  const IOS_HERO = {
    open: {
      mesh: "cool",
      status: "Matrícula aberta",
      headline: ({ end }) => `Aberta até ${dateLabel(end) ?? "—"}`,
      lead: "Salve e ajuste quantas vezes quiser antes de enviar.",
    },
    upcoming: {
      mesh: "cool",
      status: "Abre em breve",
      headline: ({ start }) => `Abre ${dateLabel(start) ?? "—"}`,
      lead: "Prepare suas escolhas com antecedência.",
    },
    closed: {
      mesh: "fresh",
      status: "Proposta enviada",
      headline: () => "Em processamento",
      lead: "Aguardando confirmação das vagas por mensagem.",
    },
  };

  const daysRing = (days, share) =>
    ui.ring(share, 78, {
      width: 6,
      color: "#fff",
      track: "rgb(255 255 255 / 18%)",
      body: `<b>${days}</b><small>dias</small>`,
    });

  function iosHero(app) {
    const { window: enrollment } = session(app);
    const copy = IOS_HERO[enrollment.state];
    const badge = {
      open: daysRing(daysLeft(app, enrollment.end), remainingShare(app, enrollment)),
      closed: `<i class="seal">${sf("checkmark", 24, { weight: "bold" })}</i>`,
      upcoming: "",
    }[enrollment.state];
    const end = enrollment.end
      ? `${dateLabel(enrollment.end)} · ${timeLabel(enrollment.end)}`
      : "—";
    return `<div class="enr-hero scale-in" style="--delay:.08s">${ui.mesh(copy.mesh)}
      <div class="status">${ui.liveDot(7, enrollment.state === "upcoming" ? "var(--amber)" : undefined)}<b>${copy.status}</b><span>${enrollment.semester}</span></div>
      <div class="headline"><div><strong>${copy.headline(enrollment)}</strong><p>${copy.lead}</p></div>${badge}</div>
      <div class="bounds"><p><small>Abertura</small>${dateLabel(enrollment.start) ?? "—"}</p><i></i><p><small>Encerramento</small>${end}</p></div></div>`;
  }

  const statTile = (label, value, hint, color = "") =>
    `<div class="enr-stat"><small>${label}</small><b${when(color, ` style="color:${color}"`)}>${value}</b><span>${hint}</span></div>`;

  function statTiles(app, { picks, conflicts, queued }) {
    const tones = TONES[app.platform];
    const clashes = conflicts.length;
    const classes = app.ios && picks.length === 1 ? "turma" : "turmas";
    return `<div class="enr-stats fade-up" style="--delay:.16s">${statTile("disciplinas", picks.length, classes)}${statTile("conflitos", clashes, clashes ? "resolver" : "tudo certo", clashes ? tones.bad : tones.ok)}${statTile("em fila", queued, "espera")}</div>`;
  }

  const proposalRow = (app, { discipline, section: { label } }) =>
    `<button class="enr-row" data-key="${discipline.id}" data-act="go:enrollment.discipline:${discipline.id}" style="--tint:${disciplineColor(app, discipline)}"><i></i><span><small><b>${discipline.code}</b>${label}</small><strong class="clamp-1">${esc(discipline.name)}</strong></span><em>${discipline.hours}h</em>${app.ios ? sf("chevron.right", 11, { weight: "semibold" }) : md("Filled.ChevronRight", 20)}</button>`;

  function iosCallToAction(app, { picks }) {
    if (isReadonly(app))
      return `${ui.button(app, "Ver comprovante", { tone: "accent", action: "go:enrollment.review" })}${ui.button(app, "Reabrir matrícula", { tone: "neutral", action: "enrollment.reopen" })}`;
    if (session(app).window.state === "upcoming")
      return `<p class="enr-soon">Você será avisado na abertura</p>`;
    return ui.button(app, picks.length ? "Continuar montagem" : "Montar minha matrícula", {
      tone: "accent",
      arrow: true,
      action: "enrollment.start",
    });
  }

  const iosLoading = `<div class="enr-loading">${ui.spinner(26, { color: "var(--accent)", track: "var(--surface3)" })}<p>Consultando o SAGRES…</p></div>`;

  const iosError = (app) =>
    `<div class="enr-error">${ui.banner(app, { tone: "danger", title: "Não deu para carregar a matrícula", text: esc(errorText(app, session(app).error)) })}${ui.button(app, "Tentar novamente", { tone: "neutral", action: "enrollment.retry" })}</div>`;

  function iosProposal(app) {
    const totals = proposal(app);
    return `${statTiles(app, totals)}
      <div class="fade-up" style="--delay:.22s">${workloadCard(app, totals, { compact: true })}</div>
      ${when(totals.picks.length, `<div class="enr-proposal fade-up" style="--delay:.28s">${iosSection("Sua proposta", isReadonly(app) ? "" : "Editar")}<div class="enr-card">${each(totals.picks, (pick) => proposalRow(app, pick))}</div></div>`)}
      <div class="enr-cta fade-up" style="--delay:.34s">${iosCallToAction(app, totals)}</div>
      <p class="enr-limits fade-up" style="--delay:.4s">Carga mínima ${totals.min}h · máxima ${totals.max}h</p>`;
  }

  function iosHub(app) {
    const { phase } = session(app);
    const content = {
      loading: () => iosLoading,
      failed: () => iosError(app),
      none: () =>
        `<div class="enr-none enr-card">${sf("moon.zzz", 26)}<strong>Nenhuma matrícula aberta</strong><p>Quando a UEFS publicar a janela de matrícula, ela aparece aqui.</p></div>`,
      "loading-offers": () => iosHero(app) + iosLoading,
      "offers-failed": () => iosHero(app) + iosError(app),
      ready: () => iosHero(app) + iosProposal(app),
    }[phase]();
    const { student } = app.sample;
    return iosStep(app, {
      title: "Matrícula",
      back: "enrollment.leave",
      wash: iosWash("warm", 0.3),
      body: `${iosHeader("Matrícula", student.course, { extra: `<i class="enr-avatar">${student.name[0] ?? ""}</i>` })}<div class="enr-body">${content}</div>`,
    });
  }

  function iosOffer(app, discipline) {
    const picked = resolve(app).find((pick) => pick.discipline === discipline);
    return `<button class="enr-offer press${picked ? " picked" : ""}" data-key="${discipline.id}" data-act="go:enrollment.discipline:${discipline.id}" style="--tint:${disciplineColor(app, discipline)}">
      <span class="top">${codeChip(app, discipline)}${when(discipline.suggested, iosBadge.suggested("Sugerida"))}<i></i>${picked ? iosBadge.selected(picked.section.label) : sf("chevron.right", 11, { weight: "semibold" })}</span>
      <strong>${esc(discipline.name)}</strong>
      <span class="meta">${discipline.hours}h<u>·</u>${sectionCount(discipline)}<i></i>${kindBadge(discipline)}${when(hasUnmet(discipline), iosBadge.prerequisite("Pré-requisito"))}</span></button>`;
  }

  function iosOffers(app) {
    const { disciplines, query, filter } = session(app);
    const groups = offeredGroups(app);
    const available = plural(
      disciplines.length,
      "disciplina disponível",
      "disciplinas disponíveis",
    );
    return iosStep(app, {
      title: "Disciplinas ofertadas",
      wash: iosWash("cool", 0.24),
      dock: iosDock(app, "Revisar", "go:enrollment.review", { grid: true }),
      body: `${iosHeader("Ofertadas", available)}<div class="enr-body">
        <div class="fade-up" style="--delay:.06s">${ui.searchField(app, { value: query, placeholder: "Buscar por código ou nome", bind: "enrollment.query", clear: "enrollment.clear" })}</div>
        <div class="enr-filter fade-up" style="--delay:.1s">${ui.segmented(app, FILTERS, filter, "enrollment.filter")}</div>
        ${when(!groups.length, emptyCard("Nada por aqui", `Nenhuma disciplina para "${query.trim()}".`))}
        ${each(groups, (group, index) => `<section class="enr-group fade-up" data-key="${group.title}" style="--delay:${0.14 + index * 0.05}s">${iosSection(group.title)}${each(group.disciplines, (item) => iosOffer(app, item))}</section>`)}</div>`,
    });
  }

  const iosMeeting = ({ kind, room, teachers }) =>
    `<p><small>${kind}</small><span>${sf("house", 10, { color: "var(--ink4)" })}${esc(room ?? "Sala a definir")}</span><u>·</u>${teachers.length ? `<span class="clamp-1">${esc(teachers.join(", "))}</span>` : "<em>Prof. a definir</em>"}</p>`;

  // The card's own action: what a tap does, in words, color and icon.
  function iosSectionAction(item, { selected, blocked, queue }) {
    if (selected) return ["selected", "checkmark", "Selecionada · tocar para remover"];
    if (blocked) return ["inert", null, "Indisponível — conflito"];
    if (isFull(item))
      return queue
        ? ["queue", "person.2", "Entrar na fila de espera"]
        : ["inert", null, "Sem vagas"];
    return ["", "plus", "Selecionar esta turma"];
  }

  function iosSectionCard(app, discipline, item) {
    const { queue } = session(app).window;
    const selected = findPick(app, discipline.id)?.section === item.id;
    const clash = clashWith(app, discipline, item);
    const blocked = clash && !selected;
    const [className, icon, label] = iosSectionAction(item, { selected, blocked, queue });
    const waiting = item.ahead ? ` — <b>${item.ahead} na frente</b>` : "";
    return `<article class="enr-turma${selected ? " selected" : ""}${blocked ? " blocked" : ""}" data-key="${item.id}">
      <div class="info"><header><h3>${item.label}</h3><span class="shift${hasSchedule(item) ? "" : " muted"}">${SHIFTS[item.meetings[0].shift]}</span>${when(item.priority, `<i class="priority" title="Prioridade do curso"></i>`)}${seatMeter(app, item)}</header>
        ${schedule(app, item)}<div class="meetings">${each(item.meetings, iosMeeting)}</div>
        ${when(blocked, clash && ui.banner(app, { tone: "danger", title: "Conflito de horário", text: `Choca com <b>${clash.discipline.code} ${clash.section.label}</b> na <b>${dayName(app, clash.day)}</b>. Troque uma das turmas.` }))}
        ${when(isFull(item) && !blocked, ui.banner(app, { tone: "warn", title: "Turma lotada", text: queue ? `Entre na fila de espera${waiting}.` : "Sem vagas disponíveis." }))}</div>
      ${when(!isReadonly(app), `<button class="action ${className}" data-act="enrollment.pick:${item.id}"${className === "inert" ? " disabled" : ""}>${when(icon, icon && sf(icon, 12.5, { weight: "bold" }))}${label}</button>`)}</article>`;
  }

  function iosPrerequisites(app, discipline) {
    const unmet = hasUnmet(discipline);
    const list = discipline.prerequisites
      .map(
        ({ code, name, met }) =>
          `<b>${code}</b> ${esc(name)}${when(!met, `<span style="color:var(--danger)"> — pendente</span>`)}`,
      )
      .join(", ");
    const note = `<span class="enr-note">Você pode selecionar, mas depende de análise do colegiado.</span>`;
    return `<div class="enr-prerequisites fade-up" style="--delay:.08s">${ui.banner(app, { tone: unmet ? "danger" : "info", title: unmet ? "Pré-requisito não cumprido" : "Pré-requisitos cumpridos", text: `${list}${when(unmet, note)}` })}</div>`;
  }

  function iosDiscipline(app, id) {
    const discipline = findDiscipline(app, id);
    const dock = iosDock(app, "Concluir", "back", { grid: true });
    const wash = iosWash("cool", 0.2);
    if (!discipline) return iosStep(app, { title: "", wash, dock, body: "" });
    const pick = resolve(app).find((item) => item.discipline === discipline);
    const kind = discipline.mandatory ? "Obrigatória" : "Optativa";
    return iosStep(app, {
      title: discipline.code,
      wash,
      dock,
      body: `<div style="--tint:${disciplineColor(app, discipline)}">
        <div class="enr-header enr-discipline fade-up" style="--delay:.02s"><div><small>${discipline.code} · ${kind}</small><h1>${esc(discipline.name)}</h1><p>${discipline.hours}h · ${sectionCount(discipline)}</p>${when(discipline.suggested, iosBadge.suggested("Sugerida pelo curso"))}</div></div>
        <div class="enr-body">${when(discipline.prerequisites.length, iosPrerequisites(app, discipline))}
          <div class="enr-turmas fade-up" style="--delay:.14s">${iosSection("Escolha uma turma")}${each(discipline.sections, (item) => iosSectionCard(app, discipline, item))}</div>
          ${when(pick && !isReadonly(app), pick && `<div class="enr-swap enr-card fade-up"><div><strong>Aceitar outra turma</strong><p>Sem vaga na ${pick.section.label}? Me aloque em outra turma de ${discipline.code}.</p></div>${swapSwitch(app, pick)}</div>`)}</div></div>`,
    });
  }

  function iosTimetable(app) {
    const { picks, conflicts } = proposal(app);
    const scheduled = picks.filter((pick) => hasSchedule(pick.section));
    let summary = {
      tone: "info",
      title: "Sem conflitos",
      text:
        picks.length === 1
          ? "Sua 1 turma encaixa sem sobreposição."
          : `Suas ${picks.length} turmas encaixam sem sobreposição.`,
    };
    if (conflicts.length)
      summary = {
        tone: "danger",
        title: plural(conflicts.length, "conflito de horário", "conflitos de horário"),
        text: conflicts.map((conflict) => conflictLine(app, conflict)).join("<br>"),
      };
    else if (!picks.length)
      summary = {
        tone: "neutral",
        title: "Grade vazia",
        text: "Selecione turmas no catálogo para vê-las aqui. Conflitos aparecem em vermelho.",
      };
    const subtitle = picks.length
      ? plural(scheduled.length, "turma com horário", "turmas com horário")
      : "Nenhuma turma selecionada";
    return iosStep(app, {
      title: "Sua grade",
      wash: iosWash("cool", 0.22),
      dock: iosDock(app, "Revisar", "go:enrollment.review"),
      body: `${iosHeader("Sua grade", subtitle)}<div class="enr-body enr-stack">
        <div class="fade-up" style="--delay:.08s">${ui.banner(app, summary)}</div>
        <div class="fade-up" style="--delay:.14s">${weekGrid(app, scheduled)}</div>${undefinedNote(picks)}${when(picks.length, legend(app, picks))}</div>`,
    });
  }

  function iosWarnings(app, { picks, conflicts, hours, min, max, unmet }) {
    if (!picks.length) return "";
    const codes = unmet.map(({ discipline }) => discipline.code).join(", ");
    const banners = [
      conflicts.length && {
        tone: "danger",
        title: "Conflitos de horário",
        text: conflicts.map((conflict) => conflictLine(app, conflict)).join("<br>"),
        actionLabel: "Ver na grade",
        action: "go:enrollment.timetable",
      },
      hours < min && {
        tone: "warn",
        title: "Carga horária insuficiente",
        text: `Faltam ${min - hours}h para o mínimo de ${min}h.`,
      },
      hours > max && {
        tone: "danger",
        title: "Carga horária excedida",
        text: `Você está ${hours - max}h acima do máximo de ${max}h.`,
      },
      unmet.length && {
        tone: "warn",
        title: "Pré-requisitos pendentes",
        text: `${codes} ${unmet.length > 1 ? "dependem" : "depende"} de análise do colegiado.`,
      },
    ].filter(Boolean);
    return when(
      banners.length,
      `<div class="enr-banners fade-up" style="--delay:.12s">${each(banners, (options) => ui.banner(app, options))}</div>`,
    );
  }

  const iosToggleRow = (title, text, control) =>
    `<div class="toggle"><div><strong>${title}</strong><p>${text}</p></div>${control}</div>`;

  function iosReviewItem(app, pick) {
    const { discipline, section: item, queued } = pick;
    const editable = !isReadonly(app);
    const badges = [
      hasUnmet(discipline) && iosBadge.prerequisite("Pré-req. pendente"),
      queued && iosBadge.queue(queueBadge(pick)),
      !hasSchedule(item) && `<span class="enr-badge optional">Horário a definir</span>`,
    ].filter(Boolean);
    const queueToggle = ui.toggle(app, queued, `enrollment.queue:${discipline.id}`, {
      label: "Entrar na fila de espera",
    });
    return `<article class="enr-item enr-card" data-key="${discipline.id}" style="--tint:${disciplineColor(app, discipline)}">
      <div class="info"><header>${codeChip(app, discipline, "small")}<b>${item.label}</b><span>· ${discipline.hours}h</span>${when(editable, `<button class="remove" data-act="enrollment.remove:${discipline.id}" aria-label="Remover ${discipline.code}">${sf("xmark", 10, { weight: "semibold" })}</button>`)}</header>
        <strong>${esc(discipline.name)}</strong>${schedule(app, item)}${when(badges.length, `<div class="badges">${badges.join("")}</div>`)}</div>
      ${when(editable, `<div class="toggles">${iosToggleRow("Aceitar outra turma", `Sem vaga na ${item.label}? Me aloque em outra turma de ${discipline.code}.`, swapSwitch(app, pick))}${when(isFull(item), iosToggleRow("Entrar na fila de espera", "Turma lotada — você concorre conforme a fila.", queueToggle))}</div>`)}</article>`;
  }

  function iosSubmitDock(app, { picks, blockers, canSubmit }) {
    const { submitting, reopened } = session(app);
    const label = submitting
      ? `${ui.spinner(16, { color: "#fff", track: "rgb(255 255 255 / 40%)" })}Enviando…`
      : `${reopened ? "Enviar novamente" : "Enviar proposta"}${sf("paperplane.fill", 13, { weight: "semibold" })}`;
    return `<div class="enr-dock enr-submit">${when(picks.length && blockers.length, `<p class="blockers"><i>${sf("exclamationmark.triangle.fill", 8, { weight: "bold" })}</i><span class="clamp-1">${blockers.join(" · ")}</span></p>`)}
      <button class="save press" data-act="back" aria-label="Salvar rascunho"${submitting ? " disabled" : ""}>${sf("square.and.arrow.down", 16)}</button>
      <button class="send press" data-act="enrollment.submit"${canSubmit ? "" : " data-off"}${canSubmit && !submitting ? "" : " disabled"}>${label}</button></div>`;
  }

  function iosReview(app) {
    const totals = proposal(app);
    const { picks, hours } = totals;
    const readonly = isReadonly(app);
    const title = readonly ? "Comprovante" : "Revisar";
    const eyebrow = when(readonly, `<small>Matrícula · ${session(app).window.semester}</small>`);
    const subtitle = picks.length
      ? `${disciplineCount(picks.length)} · ${hours}h`
      : "Proposta vazia";
    const list = picks.length
      ? `${iosSection(`Selecionadas · ${picks.length}`)}<div class="enr-items">${each(picks, (pick) => iosReviewItem(app, pick))}</div>`
      : emptyCard(
          "Nenhuma disciplina na proposta ainda",
          "Volte ao catálogo e escolha suas turmas.",
        );
    return iosStep(app, {
      title,
      back: !session(app).submitting,
      wash: iosWash(readonly ? "fresh" : "warm", 0.24),
      dock: when(!readonly, iosSubmitDock(app, totals)),
      body: `${iosHeader(title, subtitle, { eyebrow })}<div class="enr-body">
        ${when(readonly, `<div class="enr-sent fade-up" style="--delay:.06s">${ui.banner(app, { tone: "info", title: "Proposta enviada", text: "Sua proposta está registrada no SAGRES. Somente leitura — reabra a matrícula para editar." })}</div>`)}
        <div class="enr-meter fade-up" style="--delay:.08s">${workloadCard(app, totals)}</div>
        ${iosWarnings(app, totals)}<div class="fade-up" style="--delay:.16s">${list}</div></div>`,
    });
  }

  const successMessage = (app, { hours, picks }) =>
    `Sua matrícula de <b>${hours}h</b> em <b>${disciplineCount(picks.length)}</b> foi registrada. A confirmação das vagas chega por mensagem.`;

  const successStats = ({ picks, queued, swaps }) =>
    `<div class="stats fade-up" style="--delay:.38s">${each(
      [
        [picks.length, "disciplinas"],
        [queued, "em fila"],
        [swaps, "aceitam troca"],
      ],
      ([value, label]) => `<p><b>${value}</b><small>${label}</small></p>`,
    )}</div>`;

  function iosSuccess(app) {
    const totals = proposal(app);
    return ui.page(app, {
      header: "",
      scroll: false,
      body: `<div class="enr-success">${ui.mesh("fresh", { intensity: 0.85, style: "opacity:.9" })}<div class="content">
        <i class="seal pop-in" style="--delay:.05s"><svg width="42" height="42" viewBox="0 0 42 42" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="M4.2 23.1 17.600 35.700 39.900 7.600"/></svg></i>
        <small class="fade-up" style="--delay:.2s">Matrícula · ${session(app).window.semester}</small>
        <h1 class="fade-up" style="--delay:.26s">Proposta enviada</h1>
        <p class="fade-up" style="--delay:.32s">${successMessage(app, totals)}</p>${successStats(totals)}
        <div class="done fade-up" style="--delay:.44s">${ui.button(app, "Concluir", { tone: "light", action: "back" })}</div></div></div>`,
    });
  }

  // ---------- Android ----------

  // The bar scrolls away with the content, so each step draws it itself.
  const androidStep = (app, { title, body, dock = "" }) =>
    ui.page(app, {
      className: dock ? "enr-docked" : "",
      body: `<header class="enr-appbar"><button data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>${esc(title)}</strong></header><div class="enr-body">${body}</div>`,
      footer: dock,
    });

  const androidTitle = (title, subtitle) =>
    `<div class="enr-title fade-up" style="--delay:.02s"><h1>${title}</h1><p>${esc(subtitle)}</p></div>`;

  const TONE_ICON = {
    bad: "Filled.Warning",
    warn: "Filled.ErrorOutline",
    ok: "Filled.Check",
    none: "Filled.Info",
  };
  const androidBanner = ({ tone, title, text, icon = TONE_ICON[tone] }) =>
    `<div class="enr-banner fade-up" style="--delay:.06s;--tone:${tone === "none" ? "var(--outline)" : TONES.android[tone]}"><i>${md(icon, 14)}</i><div><strong>${title}</strong><p>${esc(text)}</p></div></div>`;

  const androidPill = (text, tone, icon) =>
    `<span class="enr-pill" style="--tone:${tone}">${icon ? md(icon, 12) : "<i></i>"}${text}</span>`;

  // The bar at the bottom of every step. `extra` holds the buttons before the primary one.
  function androidDock(app, { primary, extra = "", blockers = "" }) {
    const totals = proposal(app);
    const { color } = workload(app, totals);
    const clashes = totals.conflicts.length;
    return `<div class="enr-dock">${when(blockers, `<p class="blockers"><i>${md("Filled.PriorityHigh", 11)}</i>${blockers}</p>`)}<div class="line"><div class="enr-sum"><p style="color:${color}">${totals.hours}h<small>/ ${totals.max}</small></p><span class="${clashes ? "bad" : ""}">${clashes ? conflictCount(clashes) : disciplineCount(totals.picks.length)}</span></div>${extra}${primary}</div></div>`;
  }

  const androidPrimary = (label, action, { icon, fill, disabled } = {}) =>
    `<button class="primary${fill ? " fill" : ""}" data-act="${action}"${disabled ? " disabled" : ""}><span>${label}</span>${when(icon, icon && md(icon, 19))}</button>`;

  const androidGridButton = `<button class="outlined" data-act="go:enrollment.timetable">${md("Filled.CalendarViewWeek", 19)}Grade</button>`;

  const ANDROID_HERO = {
    open: {
      status: "Matrícula aberta",
      dot: "var(--live)",
      headline: ({ end }) => (end ? `Aberta até ${dateLabel(end)}` : "Matrícula aberta"),
      lead: "Salve e ajuste quantas vezes quiser antes de enviar.",
    },
    upcoming: {
      status: "Matrícula em breve",
      dot: "var(--amber)",
      headline: ({ start }) => (start ? `Abre em ${dateLabel(start)}` : "Matrícula em breve"),
      lead: "Prepare sua grade — a janela ainda não abriu.",
    },
    closed: {
      status: "Matrícula encerrada",
      dot: "rgb(255 255 255 / 50%)",
      headline: () => "Proposta registrada",
      lead: "Sua proposta foi registrada. Confira o comprovante.",
    },
  };

  function androidHeroBadge(app, enrollment) {
    const { state, start, end } = enrollment;
    if (state === "open")
      return when(start && end, daysRing(daysLeft(app, end), remainingShare(app, enrollment)));
    if (state === "upcoming") return when(start, daysRing(daysLeft(app, start), 1));
    return `<i class="seal">${md("Filled.Check", 30)}</i>`;
  }

  function androidHero(app) {
    const { window: enrollment } = session(app);
    const { status, dot, headline, lead } = ANDROID_HERO[enrollment.state] ?? ANDROID_HERO.closed;
    const end = enrollment.end
      ? `${dateLabel(enrollment.end)} · ${timeLabel(enrollment.end)}`
      : "A definir";
    return `<div class="enr-hero fade-up" style="--delay:.08s">${ui.mesh("hero")}
      <div class="status"><i style="background:${dot}"></i><b>${status}</b><span>${enrollment.semester}</span></div>
      <div class="headline"><div><strong>${headline(enrollment)}</strong><p>${lead}</p></div>${androidHeroBadge(app, enrollment)}</div>
      <div class="bounds"><p><small>Abertura</small>${dateLabel(enrollment.start) ?? "A definir"}</p><i></i><p><small>Encerramento</small>${end}</p></div></div>`;
  }

  const androidFailure = (title, text) =>
    `<div class="enr-message">${when(title, `<strong>${title}</strong>`)}<p>${esc(text)}</p><button data-act="enrollment.retry">Tentar novamente</button></div>`;

  function androidHubDock(app) {
    const { phase, window: enrollment } = session(app);
    if (phase !== "ready" || enrollment.state === "upcoming") return "";
    if (isReadonly(app))
      return androidDock(app, {
        extra: `<button class="outlined" data-act="enrollment.reopen">${md("Filled.LockOpen", 19)}Reabrir</button>`,
        primary: androidPrimary("Ver comprovante", "go:enrollment.review", {
          icon: "Filled.ReceiptLong",
          fill: true,
        }),
      });
    const label = resolve(app).length ? "Continuar montagem" : "Montar matrícula";
    return androidDock(app, {
      primary: androidPrimary(label, "enrollment.start", {
        icon: "Filled.ArrowForward",
        fill: true,
      }),
    });
  }

  function androidProposal(app) {
    const totals = proposal(app);
    return `${statTiles(app, totals)}<div class="fade-up" style="--delay:.22s">${workloadCard(app, totals)}</div>
      ${when(totals.picks.length, `<div class="enr-proposal fade-up" style="--delay:.28s"><header><h2>Sua proposta</h2>${when(canEdit(app), `<button data-act="enrollment.start">Editar</button>`)}</header><div class="enr-card">${each(totals.picks, (pick) => proposalRow(app, pick))}</div></div>`)}`;
  }

  function androidHub(app) {
    const { phase, error } = session(app);
    const loading = () =>
      `<div class="enr-loading">${ui.spinner(30, { color: "var(--primary)", width: 3 })}</div>`;
    const content = {
      loading,
      "loading-offers": loading,
      failed: () => androidFailure("Não deu para carregar", errorText(app, error)),
      none: () =>
        `<div class="enr-message"><strong>Nenhuma matrícula aberta</strong><p>Quando a universidade abrir a janela de matrícula, ela aparece aqui.</p></div>`,
      "offers-failed": () =>
        `${androidHero(app)}<div class="enr-offers-failed enr-card">${androidFailure("", "Não deu para carregar as disciplinas ofertadas.")}</div>`,
      ready: () => androidHero(app) + androidProposal(app),
    }[phase]();
    const { student } = app.sample;
    return androidStep(app, {
      title: "Matrícula",
      dock: androidHubDock(app),
      body: `<div class="enr-title hub fade-up" style="--delay:.04s"><h1>Matrícula</h1><p>${esc([student.name, student.course, "4º período"].join(" · "))}</p></div>${content}`,
    });
  }

  function androidOffer(app, discipline) {
    const picked = resolve(app).find((pick) => pick.discipline === discipline);
    return `<button class="enr-offer${picked ? " picked" : ""}" data-key="${discipline.id}" data-act="go:enrollment.discipline:${discipline.id}" style="--tint:${disciplineColor(app, discipline)}">
      <span class="top">${codeChip(app, discipline)}${when(discipline.suggested, androidPill("Sugerida", "var(--status-ok)"))}<i></i>${picked ? `<span class="enr-pill solid">${md("Filled.Check", 12)}${picked.section.label}</span>` : md("Filled.ChevronRight", 20)}</span>
      <strong class="clamp-2">${esc(discipline.name)}</strong>
      <span class="meta">${discipline.hours}h<u>·</u>${sectionCount(discipline)}<i></i>${kindBadge(discipline)}${when(hasUnmet(discipline), androidPill("Pré-requisito", "var(--status-bad)", "Filled.PriorityHigh"))}</span></button>`;
  }

  function androidOffers(app) {
    const { disciplines, query, filter } = session(app);
    const groups = offeredGroups(app);
    const available = plural(disciplines.length, "matéria disponível", "matérias disponíveis");
    return androidStep(app, {
      title: "Disciplinas ofertadas",
      dock: androidDock(app, {
        extra: `<i class="gap"></i>${androidGridButton}`,
        primary: androidPrimary("Revisar", "go:enrollment.review", { icon: "Filled.ArrowForward" }),
      }),
      body: `${androidTitle("Ofertadas", available)}
        <label class="enr-search">${md("Filled.Search", 22)}<input type="text" autocomplete="off" spellcheck="false" value="${esc(query)}" placeholder="Buscar por código ou nome" data-bind="enrollment.query">${when(query, `<button data-act="enrollment.clear" aria-label="Limpar busca">${md("Filled.Close", 16)}</button>`)}</label>
        <div class="enr-chips">${each(FILTERS, ({ id, label }) => `<button aria-pressed="${id === filter}" data-act="enrollment.filter:${id}">${when(id === filter, md("Filled.Check", 18))}${label}</button>`)}</div>
        ${when(!groups.length, `<p class="enr-no-results">Nenhuma disciplina encontrada.</p>`)}
        ${each(groups, (group) => `<section class="enr-group" data-key="${group.title}"><h2>${group.title}</h2>${each(group.disciplines, (item) => androidOffer(app, item))}</section>`)}`,
    });
  }

  const androidNotice = (tone, icon, title, text) =>
    `<div class="enr-notice" style="--tone:var(--status-${tone})"><i>${md(icon, 12)}</i><div><strong>${title}</strong><p>${text}</p></div></div>`;

  const androidMeeting = ({ kind, room, teachers }) =>
    `<p><small>${kind}</small>${md("Filled.LocationOn", 14)}<span>${esc(`${room ?? "Sala a definir"} · ${teachers.join(", ") || "Prof. a definir"}`)}</span></p>`;

  function androidSectionAction(item, { selected, blocked, queue }) {
    if (selected) return ["selected", "Filled.Check", "Selecionada · tocar para remover"];
    if (blocked) return ["inert", "Filled.Block", "Indisponível — conflito"];
    if (isFull(item))
      return queue
        ? ["queue", "Filled.FormatListNumbered", "Entrar na fila de espera"]
        : ["inert", "Filled.Block", "Sem vagas"];
    return ["", "Filled.Add", "Selecionar esta turma"];
  }

  function androidFullText(item, queue) {
    if (!queue) return "Sem vagas disponíveis.";
    return item.ahead
      ? `Entre na fila de espera — ${item.ahead} na frente.`
      : "Entre na fila de espera.";
  }

  function androidSectionCard(app, discipline, item) {
    const { queue } = session(app).window;
    const selected = findPick(app, discipline.id)?.section === item.id;
    const clash = clashWith(app, discipline, item);
    const blocked = clash && !selected;
    const [className, icon, label] = androidSectionAction(item, { selected, blocked, queue });
    return `<article class="enr-turma${selected ? " selected" : ""}${blocked ? " blocked" : ""}" data-key="${item.id}">
      <div class="info"><header><h3>${item.label}</h3><span class="shift${hasSchedule(item) ? "" : " muted"}">${SHIFTS[item.meetings[0].shift]}</span>${when(item.priority, `<i class="priority"></i>`)}${seatMeter(app, item)}</header>
        ${schedule(app, item)}<div class="meetings">${each(item.meetings, androidMeeting)}</div>
        ${when(blocked, clash && androidNotice("bad", "Filled.Warning", "Conflito de horário", `Choca com ${clash.discipline.code} ${clash.section.label} na ${dayName(app, clash.day)}. Troque uma das turmas.`))}
        ${when(isFull(item) && !blocked && !selected, androidNotice("warn", "Filled.Group", "Turma lotada", androidFullText(item, queue)))}</div>
      ${when(!isReadonly(app), `<button class="action ${className}" data-act="enrollment.pick:${item.id}"${className === "inert" ? " disabled" : ""}>${md(icon, 18)}${label}</button>`)}</article>`;
  }

  function androidPrerequisites(discipline) {
    const unmet = hasUnmet(discipline);
    const list = discipline.prerequisites
      .map(({ code, name, met }) => `${code} ${name}${met ? "" : " — pendente"}`)
      .join(", ");
    return androidBanner({
      tone: unmet ? "bad" : "ok",
      title: unmet ? "Pré-requisito não cumprido" : "Pré-requisitos cumpridos",
      text: `${list}.${unmet ? " Você pode selecionar, mas depende de análise do colegiado." : ""}`,
    });
  }

  function androidDiscipline(app, id) {
    const discipline = findDiscipline(app, id);
    const dock = androidDock(app, {
      extra: `<i class="gap"></i>${androidGridButton}`,
      primary: androidPrimary("Concluir", "back"),
    });
    if (!discipline)
      return androidStep(app, {
        title: "Matrícula",
        dock,
        body: `<p class="enr-vanished">Nenhuma disciplina encontrada.</p>`,
      });
    const pick = resolve(app).find((item) => item.discipline === discipline);
    const kind = discipline.mandatory ? "Obrigatória" : "Optativa";
    return androidStep(app, {
      title: discipline.code,
      dock,
      body: `<div style="--tint:${disciplineColor(app, discipline)}">
        <div class="enr-discipline fade-up" style="--delay:.02s"><small>${discipline.code} · ${kind}</small><h1>${esc(discipline.name)}</h1><p>${discipline.hours}h · ${sectionCount(discipline)}</p>${when(discipline.suggested, androidPill("Sugerida pelo curso", "var(--status-ok)"))}</div>
        ${when(discipline.prerequisites.length, androidPrerequisites(discipline))}
        <h2 class="enr-choose fade-up" style="--delay:.12s">Escolha uma turma</h2>
        <div class="enr-turmas fade-up" style="--delay:.16s">${each(discipline.sections, (item) => androidSectionCard(app, discipline, item))}</div>
        ${when(pick && !isReadonly(app), pick && `<div class="enr-swap enr-card"><div><strong>Aceitar outra turma</strong><p>Sem vaga na ${pick.section.label}? Me matricule em outra turma de ${discipline.code} com vaga.</p></div>${swapSwitch(app, pick)}</div>`)}</div>`,
    });
  }

  function androidTimetableSummary(app, { picks, conflicts }, scheduled) {
    if (conflicts.length)
      return {
        tone: "bad",
        title: plural(conflicts.length, "conflito de horário", "conflitos de horário"),
        text: conflicts.map((conflict) => conflictLine(app, conflict)).join(" · "),
      };
    if (!picks.length)
      return {
        tone: "none",
        title: "Grade vazia",
        text: "Selecione turmas no catálogo para vê-las aqui. Conflitos aparecem em vermelho.",
      };
    return {
      tone: "ok",
      title: "Sem conflitos",
      text:
        scheduled === 1
          ? "Sua turma encaixa sem sobreposição."
          : `Suas ${scheduled} turmas encaixam sem sobreposição.`,
    };
  }

  function androidTimetable(app) {
    const totals = proposal(app);
    const { picks } = totals;
    const scheduled = picks.filter((pick) => hasSchedule(pick.section));
    const subtitle = picks.length
      ? plural(scheduled.length, "turma com horário", "turmas com horário")
      : "Nenhuma turma selecionada";
    return androidStep(app, {
      title: "Sua grade",
      dock: androidDock(app, {
        extra: `<i class="gap"></i>`,
        primary: androidPrimary("Revisar", "go:enrollment.review", { icon: "Filled.ArrowForward" }),
      }),
      body: `${androidTitle("Sua grade", subtitle)}${androidBanner(androidTimetableSummary(app, totals, scheduled.length))}
        <div class="fade-up" style="--delay:.12s">${weekGrid(app, scheduled)}</div>${undefinedNote(picks)}${when(picks.length, legend(app, picks))}`,
    });
  }

  function androidWarnings(app, { picks, conflicts, hours, min, max, unmet }) {
    if (!picks.length) return "";
    const codes = unmet.map(({ discipline }) => discipline.code).join(", ");
    const banners = [
      conflicts.length && {
        tone: "bad",
        title: "Conflitos de horário",
        text: conflicts.map((conflict) => conflictLine(app, conflict)).join(" · "),
      },
      hours < min && {
        tone: "warn",
        title: "Carga horária insuficiente",
        text: `Faltam ${min - hours}h para o mínimo de ${min}h.`,
      },
      hours > max && {
        tone: "bad",
        title: "Carga horária excedida",
        text: `Você está ${hours - max}h acima do máximo.`,
      },
      unmet.length && {
        tone: "warn",
        title: "Pré-requisitos pendentes",
        text: `${codes} ${unmet.length > 1 ? "dependem" : "depende"} de análise do colegiado.`,
      },
    ].filter(Boolean);
    return when(banners.length, `<div class="enr-banners">${each(banners, androidBanner)}</div>`);
  }

  function androidReviewItem(app, pick) {
    const { discipline, section: item } = pick;
    const editable = !isReadonly(app);
    const pills = [
      hasUnmet(discipline) &&
        androidPill("Pré-req. pendente", "var(--status-bad)", "Filled.PriorityHigh"),
      pick.queued && androidPill(queueBadge(pick), "var(--status-warn)"),
    ].filter(Boolean);
    return `<article class="enr-item enr-card" data-key="${discipline.id}" style="--tint:${disciplineColor(app, discipline)}">
      <div class="info"><header>${codeChip(app, discipline)}<b>${item.label}</b><span>· ${discipline.hours}h</span>${when(editable, `<button class="remove" data-act="enrollment.remove:${discipline.id}" aria-label="Remover">${md("Filled.Close", 16)}</button>`)}</header>
        <strong class="clamp-2">${esc(discipline.name)}</strong>${schedule(app, item)}${when(pills.length, `<div class="badges">${pills.join("")}</div>`)}</div>
      ${when(editable, `<div class="toggles"><div class="toggle"><div><strong>Aceitar outra turma</strong><p>Sem vaga na ${item.label}? Me aloque em outra turma de ${discipline.code}.</p></div>${swapSwitch(app, pick)}</div></div>`)}</article>`;
  }

  function androidSubmitDock(app, { picks, blockers, canSubmit }) {
    const { submitting, reopened } = session(app);
    const label = reopened ? "Enviar novamente" : "Enviar proposta";
    const primary = submitting
      ? `<button class="primary fill">${ui.spinner(16, { color: "var(--on-primary)" })}<span>Enviando…</span></button>`
      : androidPrimary(label, "enrollment.submit", {
          icon: "Filled.Send",
          fill: true,
          disabled: !canSubmit,
        });
    return androidDock(app, {
      blockers: when(picks.length, blockers.join(" · ")),
      extra: `<button class="square" data-act="back" aria-label="Salvar rascunho">${md("Filled.BookmarkAdd", 22)}</button>`,
      primary,
    });
  }

  function androidReview(app) {
    const totals = proposal(app);
    const { picks, hours } = totals;
    const readonly = isReadonly(app);
    const subtitle = picks.length
      ? `${disciplineCount(picks.length)} · ${hours}h`
      : "Proposta vazia";
    const list = picks.length
      ? `<h2 class="enr-choose fade-up" style="--delay:.12s">Selecionadas · ${picks.length}</h2><div class="enr-items fade-up" style="--delay:.16s">${each(picks, (pick) => androidReviewItem(app, pick))}</div>`
      : `<p class="enr-review-empty">Nenhuma disciplina na proposta ainda.</p>`;
    const sent = androidBanner({
      tone: "ok",
      title: "Proposta enviada",
      text: "Sua matrícula foi registrada. A confirmação das vagas chega por mensagem.",
    });
    return androidStep(app, {
      title: "Revisar proposta",
      dock: when(!readonly, androidSubmitDock(app, totals)),
      body: `${androidTitle("Revisar", subtitle)}${when(readonly, `<div class="enr-sent">${sent}</div>`)}
        <div class="fade-up" style="--delay:.06s">${workloadCard(app, totals)}</div>${when(!readonly, androidWarnings(app, totals))}${list}`,
    });
  }

  function androidSuccess(app) {
    const totals = proposal(app);
    return ui.page(app, {
      header: "",
      scroll: false,
      body: `<div class="enr-success">${ui.mesh(["#2f9e5e", "#4fd69c", "#3b9eae"])}<div class="content">
        <i class="seal scale-in" style="--delay:.08s">${md("Filled.Check", 46)}</i>
        <small class="fade-up" style="--delay:.2s">Matrícula · ${session(app).window.semester}</small>
        <h1 class="fade-up" style="--delay:.26s">Proposta enviada</h1>
        <p class="fade-up" style="--delay:.32s">${successMessage(app, totals)}</p>${successStats(totals)}
        <button class="done fade-up" style="--delay:.44s" data-act="back">Concluir</button></div></div>`,
    });
  }

  // ---------- Behaviour ----------

  const requestError = (app, step) => {
    if (app.offline) return "network";
    return {
      "enrollment.session-expired": "session",
      [`enrollment.${step}-error`]: "generic",
      [`enrollment.${step}-refused`]: "O SAGRES recusou a proposta",
    }[app.outcome];
  };

  // SAGRES keeps the whole proposal in place of the one before it, and closes the step.
  function saveProposal(data) {
    const sent = new Set(data.picks.map((pick) => pick.section));
    for (const { sections } of data.disciplines)
      for (const item of sections) item.saved = sent.has(item.id);
    data.reopened = false;
    data.window.state = "closed";
  }

  const updatePick = (app, id, change) => {
    if (!canEdit(app)) return;
    const pick = findPick(app, id);
    if (pick) Object.assign(pick, change(pick));
  };

  const actions = {
    start(app) {
      app.push("enrollment.offers");
    },
    // The server reopens the step by itself on the next submit; here it only unlocks editing.
    reopen(app) {
      session(app).reopened = true;
      app.push("enrollment.offers");
    },
    // iOS drops the draft once the flow is left: the next visit starts from the saved proposal.
    leave(app) {
      const data = session(app);
      Object.assign(data, { reopened: false, query: "", filter: "all", picks: savedPicks(data) });
      app.pop();
    },
    filter(app, filter) {
      session(app).filter = filter;
    },
    clear(app) {
      session(app).query = "";
    },
    // Choosing a section replaces the discipline's previous one; tapping the choice removes it.
    pick(app, sectionId) {
      if (!canEdit(app)) return;
      const data = session(app);
      const discipline = data.disciplines.find(({ sections }) =>
        sections.some(({ id }) => id === sectionId),
      );
      const chosen = discipline.sections.find(({ id }) => id === sectionId);
      const current = findPick(app, discipline.id);
      if (current?.section === sectionId) {
        actions.remove(app, discipline.id);
        return;
      }
      if (clashWith(app, discipline, chosen)) return;
      if (isFull(chosen) && !data.window.queue) return;
      const pick = makePick(data.window, discipline, chosen);
      if (current) data.picks.splice(data.picks.indexOf(current), 1, pick);
      else data.picks.push(pick);
    },
    remove(app, id) {
      if (!canEdit(app)) return;
      const data = session(app);
      data.picks = data.picks.filter(({ discipline }) => discipline !== id);
    },
    swap(app, id) {
      updatePick(app, id, ({ swap }) => ({ swap: !swap }));
    },
    queue(app, id) {
      updatePick(app, id, ({ queued }) => ({ queued: !queued }));
    },
    // The window first, then the offers behind it.
    retry(app) {
      const data = session(app);
      Object.assign(data, { phase: "loading", error: null });
      app.after(800, () => {
        const error = requestError(app, "load");
        if (error) {
          Object.assign(data, { phase: "failed", error });
          return;
        }
        data.phase = "loading-offers";
        app.after(900, () => {
          const offersError = requestError(app, "offers");
          Object.assign(data, {
            phase: offersError ? "offers-failed" : "ready",
            error: offersError,
          });
        });
      });
    },
    submit(app) {
      const data = session(app);
      if (data.submitting || !proposal(app).canSubmit) return;
      data.submitting = true;
      app.after(1600, () => {
        data.submitting = false;
        const error = requestError(app, "submit");
        if (error) {
          app.dialog("enrollment.submit-failed", error);
          return;
        }
        saveProposal(data);
        app.popTo("enrollment");
        app.push("enrollment.success");
      });
    },
  };

  const submitFailed = (app, error) => ({
    title: app.ios ? "Não deu para enviar a proposta" : "Não deu para enviar",
    message: errorText(app, error),
    buttons: [{ label: "OK", act: "dismiss", role: "cancel" }],
  });

  // ---------- States ----------

  // Opens one step of the flow over the ones before it.
  const at = (path, change) => (app) => {
    change?.(app);
    app.tab("me", ["enrollment", ...path]);
  };
  const hub = (change) => at([], change);
  const offers = (change) => at(["enrollment.offers"], change);
  const discipline = (id, change) =>
    at(["enrollment.offers", ["enrollment.discipline", id]], change);
  const timetable = (change) => at(["enrollment.offers", "enrollment.timetable"], change);
  const review = (change) => at(["enrollment.offers", "enrollment.review"], change);

  const both =
    (...changes) =>
    (app) => {
      for (const change of changes) change(app);
    };
  const set = (values) => (app) => Object.assign(session(app), values);
  const inWindow = (values) => (app) => Object.assign(session(app).window, values);
  const on = (iso) => (app) => app.setNow(iso);
  // Replaces the proposal with these sections, by "CODE LABEL". It may hold a clash, as a saved
  // proposal can; the picker itself never lets one in.
  const choose =
    (...names) =>
    (app) => {
      const data = session(app);
      data.picks = names.map((name) => {
        const [code, label] = name.split(" ");
        const item = data.disciplines.find((entry) => entry.code === code);
        const chosen = item.sections.find((entry) => entry.label === label);
        return makePick(data.window, item, chosen);
      });
    };
  const changeSection = (code, label, change) => (app) => {
    const item = session(app).disciplines.find((entry) => entry.code === code);
    Object.assign(
      item.sections.find((entry) => entry.label === label),
      change,
    );
  };

  const sent = inWindow({ state: "closed" });
  const reopened = both(sent, set({ reopened: true }));
  const EVERYTHING = [
    "TEC401 T01P01",
    "EXA427 T01",
    "TEC499 T02P02",
    "EXA866 T02",
    "TEC502 T02",
    "TEC505 T01",
    "LET021 T01",
    "CHF336 T01",
    "TEC540 T01",
  ];
  const clashing = choose("EXA427 T01", "TEC502 T01", "TEC505 T01", "EXA866 T02");
  const short = choose("EXA427 T01", "TEC505 T01");
  const queued = choose("EXA427 T01", "TEC502 T02", "TEC505 T01", "EXA866 T01");
  const failedSubmit = (error) => review((app) => app.dialog("enrollment.submit-failed", error));

  const hubStates = [
    { heading: "The window" },
    { id: "enrollment.window-open", label: "Open, proposal started", run: hub() },
    { id: "enrollment.window-start", label: "Open, nothing chosen", run: hub(choose()) },
    { id: "enrollment.window-under", label: "Open, below the minimum hours", run: hub(short) },
    {
      id: "enrollment.window-over",
      label: "Open, above the maximum hours",
      run: hub(choose(...EVERYTHING)),
    },
    { id: "enrollment.window-conflict", label: "Open, two classes clash", run: hub(clashing) },
    { id: "enrollment.window-queue", label: "Open, waiting in a queue", run: hub(queued) },
    {
      id: "enrollment.window-last-hours",
      label: "Last hours",
      run: hub(on("2026-10-05T20:30")),
    },
    {
      id: "enrollment.window-expired",
      label: "Deadline passed, still marked open",
      note: "The review explains why the proposal can no longer be sent.",
      run: hub(on("2026-10-06T08:15")),
    },
    {
      id: "enrollment.window-upcoming",
      label: "Not open yet",
      run: hub(
        both(
          choose(),
          inWindow({ state: "upcoming", start: "2026-11-16T08:00", end: "2026-11-20T23:59" }),
        ),
      ),
    },
    { id: "enrollment.window-sent", label: "Proposal sent", run: hub(sent) },
    {
      id: "enrollment.window-closed-empty",
      label: "Closed without a proposal",
      run: hub(both(sent, choose())),
    },
    {
      id: "enrollment.window-reopened",
      label: "Reopened to change",
      note: "The new proposal replaces the one already sent.",
      run: hub(reopened),
    },
    {
      id: "enrollment.window-undated",
      label: "Open, dates unknown",
      run: hub(inWindow({ start: null, end: null })),
    },
    {
      id: "enrollment.window-unknown",
      label: "Window status not recognised",
      only: "android",
      note: "iOS treats a status it does not know as a sent proposal.",
      run: hub(inWindow({ state: "unknown" })),
    },
    { heading: "Loading and errors" },
    { id: "enrollment.window-loading", label: "Loading", run: hub(set({ phase: "loading" })) },
    {
      id: "enrollment.window-loading-offers",
      label: "Window in, offers on the way",
      only: "ios",
      note: "Android waits for both before it shows the window.",
      run: hub(set({ phase: "loading-offers" })),
    },
    { id: "enrollment.window-none", label: "No enrollment open", run: hub(set({ phase: "none" })) },
    {
      id: "enrollment.window-offline",
      label: "No connection",
      run: hub(set({ phase: "failed", error: "network" })),
    },
    {
      id: "enrollment.window-session-expired",
      label: "Session expired",
      run: hub(set({ phase: "failed", error: "session" })),
    },
    {
      id: "enrollment.window-error",
      label: "SAGRES does not answer",
      run: hub(set({ phase: "failed", error: "generic" })),
    },
    {
      id: "enrollment.window-offers-failed",
      label: "Window in, offers failed",
      run: hub(set({ phase: "offers-failed", error: "generic" })),
    },
    { heading: "Feature flag" },
    {
      id: "enrollment.flag-off",
      label: "Turned off",
      note: "The Matrícula shortcut leaves the Eu tab.",
      run(app) {
        app.flags.enrollment = false;
        app.tab("me");
      },
    },
  ];

  const offerStates = [
    { heading: "Offers" },
    { id: "enrollment.offers-all", label: "Every discipline", run: offers() },
    { id: "enrollment.offers-start", label: "Nothing chosen yet", run: offers(choose()) },
    { id: "enrollment.offers-conflict", label: "Clash shown in the dock", run: offers(clashing) },
    {
      id: "enrollment.offers-over",
      label: "Everything chosen, too many hours",
      run: offers(choose(...EVERYTHING)),
    },
    {
      id: "enrollment.offers-empty",
      label: "Nothing offered",
      run: offers(set({ disciplines: [], picks: [] })),
    },
    { heading: "Filter and search" },
    {
      id: "enrollment.offers-mandatory",
      label: "Mandatory only",
      run: offers(set({ filter: "mandatory" })),
    },
    {
      id: "enrollment.offers-optional",
      label: "Electives only",
      run: offers(set({ filter: "optional" })),
    },
    {
      id: "enrollment.offers-search",
      label: "Searching",
      run(app) {
        offers(set({ query: "digitais" }))(app);
        app.showKeyboard();
      },
    },
    {
      id: "enrollment.offers-no-match",
      label: "No match",
      run: offers(set({ query: "robótica" })),
    },
    { heading: "Choosing a class" },
    {
      id: "enrollment.sections-available",
      label: "Seats open, nothing chosen",
      run: discipline("201", choose()),
    },
    { id: "enrollment.sections-selected", label: "Class chosen", run: discipline("201") },
    {
      id: "enrollment.sections-no-swap",
      label: "Chosen, no other class accepted",
      run: discipline("301", choose("EXA427 T01", "LET021 T01")),
    },
    {
      id: "enrollment.sections-conflict",
      label: "Clashes with another choice",
      run: discipline("204", choose("EXA427 T01", "TEC505 T01")),
    },
    { id: "enrollment.sections-tight", label: "Almost full", run: discipline("302") },
    { id: "enrollment.sections-full", label: "Full, with a queue", run: discipline("203") },
    {
      id: "enrollment.sections-full-first",
      label: "Full, nobody queued yet",
      run: discipline("203", changeSection("EXA866", "T01", { ahead: 0 })),
    },
    {
      id: "enrollment.sections-queued",
      label: "Full and chosen, in the queue",
      run: discipline("203", queued),
    },
    {
      id: "enrollment.sections-full-no-queue",
      label: "Full, this window has no queue",
      run: discipline("203", inWindow({ queue: false })),
    },
    {
      id: "enrollment.sections-prerequisite",
      label: "Prerequisite pending",
      run: discipline("202", short),
    },
    {
      id: "enrollment.sections-practice",
      label: "Theory and practice together",
      run: discipline("206"),
    },
    {
      id: "enrollment.sections-undefined",
      label: "Time, room and teacher to be set",
      run: discipline("205", choose("EXA427 T01", "TEC505 T02")),
    },
    {
      id: "enrollment.sections-readonly",
      label: "Proposal sent, read only",
      run: at([["enrollment.discipline", "201"]], sent),
    },
    {
      id: "enrollment.sections-missing",
      label: "Discipline no longer offered",
      only: "android",
      note: "iOS leaves the screen blank above the dock.",
      run: discipline("201", (app) => {
        session(app).disciplines = session(app).disciplines.filter(({ id }) => id !== "201");
      }),
    },
  ];

  const reviewStates = [
    { heading: "Timetable" },
    { id: "enrollment.timetable-clear", label: "Everything fits", run: timetable() },
    { id: "enrollment.timetable-conflict", label: "Two classes clash", run: timetable(clashing) },
    {
      id: "enrollment.timetable-undefined",
      label: "One class without a time",
      run: timetable(choose("EXA427 T01", "TEC502 T02", "TEC505 T02", "TEC401 T01P01")),
    },
    {
      id: "enrollment.timetable-only-undefined",
      label: "No class has a time",
      run: timetable(choose("TEC505 T02")),
    },
    { id: "enrollment.timetable-full", label: "Busy week", run: timetable(choose(...EVERYTHING)) },
    { id: "enrollment.timetable-empty", label: "Empty", run: timetable(choose()) },
    { heading: "Review" },
    { id: "enrollment.review-ready", label: "Ready to send", run: review() },
    { id: "enrollment.schedule-conflict", label: "Classes clash", run: review(clashing) },
    { id: "enrollment.under-minimum", label: "Below the minimum hours", run: review(short) },
    {
      id: "enrollment.over-maximum",
      label: "Above the maximum hours",
      run: review(choose(...EVERYTHING)),
    },
    {
      id: "enrollment.deadline-expired",
      label: "Deadline passed",
      run: review(on("2026-10-06T08:15")),
    },
    {
      id: "enrollment.review-prerequisite",
      label: "Prerequisite pending",
      note: "It is a warning: the proposal can still be sent.",
      run: review(choose("TEC499 T02P02", "EXA427 T01", "TEC502 T02", "TEC505 T01")),
    },
    { id: "enrollment.review-queue", label: "Place in the queue", run: review(queued) },
    {
      id: "enrollment.review-queue-first",
      label: "In the queue, place unknown",
      run: review(both(changeSection("EXA866", "T01", { ahead: 0 }), queued)),
    },
    {
      id: "enrollment.review-queue-off",
      label: "Full class, queue declined",
      only: "ios",
      note: "Android always joins the queue of a full class.",
      run: review(both(queued, (app) => actions.queue(app, "203"))),
    },
    {
      id: "enrollment.review-undefined",
      label: "Class without a time",
      run: review(choose("TEC505 T02", "EXA427 T01", "TEC502 T02", "EXA866 T02")),
    },
    {
      id: "enrollment.review-all-problems",
      label: "Every problem at once",
      run: review(both(on("2026-10-06T08:15"), choose("TEC499 T01P01", "EXA427 T01"))),
    },
    { id: "enrollment.review-empty", label: "Empty proposal", run: review(choose()) },
    { id: "enrollment.review-reopened", label: "Reopened, send again", run: review(reopened) },
    {
      id: "enrollment.review-receipt",
      label: "Receipt, read only",
      run: at(["enrollment.review"], sent),
    },
    { heading: "Sending" },
    { id: "enrollment.submitting", label: "Sending", run: review(set({ submitting: true })) },
    { id: "enrollment.submit-offline", label: "No connection", run: failedSubmit("network") },
    {
      id: "enrollment.submit-session-expired",
      label: "Session expired",
      run: failedSubmit("session"),
    },
    {
      id: "enrollment.submit-refused",
      label: "SAGRES refuses the proposal",
      note: "A message from the server is shown as it came.",
      run: failedSubmit("O SAGRES recusou a proposta"),
    },
    {
      id: "enrollment.submit-retry",
      label: "Fails, choices kept to try again",
      run: failedSubmit("generic"),
    },
    { heading: "Sent" },
    {
      id: "enrollment.success",
      label: "Proposal sent",
      note: "Sending again after reopening ends on the same screen.",
      run: at(["enrollment.success"], sent),
    },
    {
      id: "enrollment.success-queue",
      label: "Sent, one class in the queue",
      run: at(["enrollment.success"], both(queued, sent)),
    },
  ];

  const hiddenTabs = { tabBar: (app) => app.android };

  feature("enrollment", {
    data() {
      const data = {
        // idle phases: ready | none | failed | offers-failed · busy: loading | loading-offers
        phase: "ready",
        error: null,
        window: {
          semester: "2027.1",
          state: "open",
          start: "2026-09-28T08:00",
          end: "2026-10-05T23:59",
          min: 240,
          max: 420,
          queue: true,
        },
        disciplines: catalogue(),
        reopened: false,
        query: "",
        filter: "all",
        submitting: false,
      };
      return { ...data, picks: savedPicks(data) };
    },
    screens: {
      enrollment: { ios: iosHub, android: androidHub, ...hiddenTabs },
      "enrollment.offers": { ios: iosOffers, android: androidOffers, ...hiddenTabs },
      "enrollment.discipline": { ios: iosDiscipline, android: androidDiscipline, ...hiddenTabs },
      "enrollment.timetable": { ios: iosTimetable, android: androidTimetable, ...hiddenTabs },
      "enrollment.review": { ios: iosReview, android: androidReview, ...hiddenTabs },
      "enrollment.success": {
        ios: iosSuccess,
        android: androidSuccess,
        statusBar: "light",
        ...hiddenTabs,
      },
    },
    dialogs: { "enrollment.submit-failed": submitFailed },
    actions,
    outcomes: [
      ["enrollment.load-error", "Enrollment: the window does not load"],
      ["enrollment.offers-error", "Enrollment: the offers do not load"],
      ["enrollment.submit-error", "Enrollment: sending fails"],
      ["enrollment.submit-refused", "Enrollment: SAGRES refuses the proposal"],
      ["enrollment.session-expired", "Enrollment: the session expired"],
    ],
    catalog: [
      {
        group: "Study",
        id: "enrollment",
        title: "Matrícula",
        icon: "clipboard-list",
        states: hubStates,
      },
      {
        group: "Study",
        id: "enrollment-offers",
        title: "Matrícula · Ofertas",
        icon: "clipboard-list",
        states: offerStates,
      },
      {
        group: "Study",
        id: "enrollment-review",
        title: "Matrícula · Revisão",
        icon: "clipboard-list",
        states: reviewStates,
      },
    ],
  });
})();
