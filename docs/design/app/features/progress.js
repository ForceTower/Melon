// Progresso do curso: how many hours are left to graduate, and the curriculum as a flow chart.
// iOS: Features/CourseProgress · Android: ui/feature/courseprogress
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md } = ui;

  // ---------- Curriculum ----------

  // One discipline: code, the portal's own abbreviated name, hours, requirement, prerequisites.
  const entry = (code, name, hours, requirement, prerequisites = [], together = []) => ({
    code,
    name,
    hours,
    requirement,
    prerequisites,
    together,
  });
  const CURRICULUM = [
    [
      entry("EXA801", "ALGORITMOS E PROGRAMAÇÃO I", 60, "basic"),
      entry("EXA703", "CÁLCULO DIFERENCIAL I", 75, "basic"),
      entry("EXA701", "GEOMETRIA ANALÍTICA", 60, "basic"),
      entry("EXA411", "FÍSICA I", 75, "basic"),
      entry("TEC400", "INTR. À ENGEN. DE COMPUTAÇÃO", 30, "professional"),
      entry("LET310", "LEITURA E PRODUÇÃO DE TEXTOS", 45, "basic"),
      entry("CHF201", "METODOLOGIA CIENTÍFICA", 45, "basic"),
    ],
    [
      entry("EXA805", "ALGORITMOS E PROGRAMAÇÃO II", 60, "basic", ["EXA801"]),
      entry("EXA704", "CÁLCULO DIFERENCIAL II", 75, "basic", ["EXA703"]),
      entry("EXA412", "FÍSICA II", 75, "basic", ["EXA411", "EXA703"]),
      entry("TEC401", "CIRCUITOS DIGITAIS", 60, "professional"),
      entry("EXA702", "ÁLGEBRA LINEAR", 60, "basic", ["EXA701"]),
      entry("EXA430", "QUÍMICA GERAL E TECNOLÓGICA", 60, "basic"),
      entry("CHF212", "SOCIOLOGIA E TECNOLOGIA", 45, "basic"),
    ],
    [
      entry("EXA807", "PROGRAM. ORIENTADA A OBJETOS", 60, "professional", ["EXA801"]),
      entry("EXA902", "ESTATÍSTICA", 60, "basic", ["EXA703"]),
      entry("EXA815", "MATEMÁTICA DISCRETA", 60, "basic"),
      entry("TEC405", "DESENHO TÉCNICO COMPUTACIONAL", 45, "professional"),
      entry("TEC410", "CIRCUITOS ELÉTRICOS I", 75, "professional", ["EXA411"]),
      entry("CHF220", "ÉTICA E LEGISLAÇÃO PROFIS.", 45, "basic"),
    ],
    [
      entry("EXA427", "ESTRUTURAS DE DADOS", 60, "professional", ["EXA801"]),
      entry("TEC499", "SISTEMAS DIGITAIS", 60, "professional", ["TEC401"], ["TEC500"]),
      entry("TEC500", "LABOR. DE SISTEMAS DIGITAIS", 30, "professional", ["TEC401"]),
      entry("TEC502", "CONCORRÊNCIA E CONECTIVIDADE", 60, "professional"),
      entry("TEC505", "BANCO DE DADOS", 60, "professional"),
      entry("EXA866", "CÁLCULO NUMÉRICO", 60, "basic", ["EXA703"]),
      entry("EXA705", "CÁLCULO DIFERENCIAL III", 75, "basic", ["EXA704"]),
    ],
    [
      entry("TEC510", "ARQUITETURA DE COMPUTADORES", 60, "professional", ["TEC499"]),
      entry("TEC511", "SISTEMAS OPERACIONAIS", 60, "professional", ["EXA427", "TEC502"]),
      entry("EXA910", "LINGUAGENS FORMAIS E AUTÔM.", 60, "professional", ["EXA815"]),
      entry("TEC512", "REDES DE COMPUTADORES", 60, "professional", ["TEC502"]),
      entry("TEC513", "SINAIS E SISTEMAS", 60, "professional", ["EXA705"]),
      entry("TEC412", "ELETRÔNICA GERAL", 60, "professional", ["TEC410"]),
      entry("TEC514", "ENGENHARIA DE SOFTWARE", 60, "professional", ["EXA807"]),
    ],
    [
      entry("TEC520", "SISTEMAS EMBARCADOS", 60, "professional", ["TEC510"]),
      entry("EXA911", "COMPILADORES", 60, "professional", ["EXA427", "EXA910"]),
      entry("EXA912", "ANÁLISE DE ALGORITMOS", 60, "professional", ["EXA427"]),
      entry("TEC521", "SISTEMAS DISTRIBUÍDOS", 60, "professional", ["TEC511", "TEC512"]),
      entry("TEC522", "PROJETO DE SISTEMAS I", 75, "professional", ["TEC514"]),
      entry("TEC523", "CONTROLE E AUTOMAÇÃO", 60, "professional", ["TEC513"]),
      entry("TEC524", "COMPUTAÇÃO GRÁFICA", 60, "professional", ["EXA702"]),
    ],
    [
      entry("TEC530", "MICROCONTROL. E INTERFACES", 60, "professional", ["TEC520"]),
      entry("TEC531", "SEGURANÇA DA INFORMAÇÃO", 60, "professional", ["TEC512"]),
      entry("TEC532", "PROJETO DE SISTEMAS II", 75, "professional", ["TEC522"]),
      entry("TEC533", "PROCESS. DIGITAL DE SINAIS", 60, "professional", ["TEC513"]),
      entry("CHF305", "EMPREENDEDOR. E INOVAÇÃO", 45, "professional"),
      entry("TEC534", "OPTATIVA I", 60, "elective"),
    ],
    [
      entry("TEC541", "SISTEMAS DE TEMPO REAL", 60, "professional", ["TEC511", "TEC530"]),
      entry("TEC542", "ROBÓTICA", 60, "professional", ["TEC523"]),
      entry("TEC543", "TESTE E QUALID. DE SOFTWARE", 60, "professional", ["TEC514"]),
      entry("EXA913", "PESQUISA OPERACIONAL", 60, "professional", ["EXA702", "EXA902"]),
      entry("CHF306", "GESTÃO DE PROJETOS", 45, "professional"),
      entry("TEC544", "OPTATIVA II", 60, "elective"),
    ],
    [
      entry("TEC550", "ESTÁGIO SUPERVISIONADO I", 180, "internship-1", ["TEC532"]),
      entry("TEC551", "TCC 1 · PROJETO DE PESQUISA", 60, "capstone", ["CHF201", "TEC522"]),
      entry("TEC552", "OPTATIVA III", 60, "elective"),
      entry("TEC553", "GESTÃO AMBIENTAL", 30, "professional"),
    ],
    [
      entry("TEC560", "ESTÁGIO SUPERVISIONADO II", 180, "internship-2", ["TEC550"]),
      entry("TEC561", "TCC 2 · MONOGRAFIA", 60, "capstone", ["TEC551"]),
      entry("TEC562", "SEMINÁRIOS EM COMPUTAÇÃO", 30, "professional", ["TEC551"]),
    ],
  ];
  // Electives belong to no semester, so the flow chart only reaches them through what unlocks them.
  // CHF330 is not in this curriculum: a prerequisite known only by its code.
  const ELECTIVES = [
    entry("LET502", "LIBRAS: NOÇÕES BÁSICAS", 45, "elective"),
    entry("LET021", "INGLÊS INSTRUMENTAL", 30, "elective"),
    entry("CHF336", "PSICOL. SOCIAL COMUNITÁRIA", 30, "elective", ["CHF330"]),
    entry("TEC540", "INTR. À INTELIG. ARTIFICIAL", 60, "elective", ["EXA427"]),
  ];
  const ALL = [
    ...CURRICULUM.flatMap((list, index) => list.map((item) => ({ ...item, period: index + 1 }))),
    ...ELECTIVES.map((item) => ({ ...item, period: null })),
  ];

  const codes = (text) => text.split(" ");
  const withStatus = (status, text) =>
    Object.fromEntries(codes(text).map((code) => [code, status]));

  // The sample student's record: the disciplines of the current semester, the ones of 2025.2 and
  // the two semesters before it.
  const record = () => ({
    ...withStatus("completed", "EXA703 EXA701 EXA411 TEC400 LET310 CHF201"),
    ...withStatus("completed", "EXA702 EXA430 CHF212 EXA815 CHF220 EXA801 LET502"),
    ...withStatus("in_progress", "EXA805 EXA704 EXA412 EXA807 EXA902"),
    TEC401: "failed",
    TEC405: "withdrawn",
  });

  // `observable: false` means the hours only count once a paper certificate is validated.
  const REQUIREMENTS = [
    { id: "basic", label: "Núcleo Básico" },
    { id: "professional", label: "Núcleo Profissionalizante" },
    { id: "internship-1", label: "Estágio Supervisionado I" },
    { id: "internship-2", label: "Estágio Supervisionado II" },
    {
      id: "capstone",
      label: "Trabalho de Conclusão de Curso",
      short: "Trabalho de Conclusão",
    },
    { id: "complementary", label: "Atividade Complementar", required: 200, observable: false },
    { id: "elective", label: "Optativa" },
  ].map((item) => ({ short: item.label, observable: true, ...item }));

  // The course's curriculum versions, newest first. `without` lists what an older grid lacks.
  const versions = () => [
    { id: "cur-20232", code: "20232", asOf: "2024-03-04", current: true, without: [] },
    {
      id: "cur-20122",
      code: "20122",
      asOf: "2013-02-18",
      stale: true,
      next: { code: "20232", from: "20232" },
      without: codes("EXA815 CHF212 CHF220 LET502 TEC500 TEC514 TEC531 TEC543"),
    },
    {
      id: "cur-20051",
      code: "20051",
      asOf: "2005-03-01",
      stale: true,
      next: { code: "20122", from: null },
      without: codes(
        "EXA801 EXA805 EXA815 CHF201 CHF212 CHF220 LET310 LET502 EXA430 TEC500 TEC514 TEC521 TEC522 TEC531 TEC532 TEC543",
      ),
    },
  ];
  const AUTOMATIC = "cur-20232";

  // ---------- Model, shared by both platforms ----------

  const state = (app) => app.data.progress;
  const sum = (list, read) => list.reduce((total, item) => total + read(item), 0);
  const boundVersion = (app) => state(app).versions.find(({ id }) => id === state(app).bound);

  // An approval or a mark opens what depends on it; a class still under way does not.
  function statusOf(data, item) {
    if (data.marked.has(item.code)) return "completed";
    if (data.record[item.code]) return data.record[item.code];
    if (!data.prerequisitesKnown) return "not_taken";
    const open = item.prerequisites.every(
      (code) => data.marked.has(code) || data.record[code] === "completed",
    );
    return open ? "available" : "blocked";
  }

  const entriesIn = (data, version) =>
    ALL.filter(({ code }) => !version.without.includes(code)).map((item) => ({
      ...item,
      status: statusOf(data, item),
      manual: data.marked.has(item.code),
    }));

  const isDone = ({ status }) => status === "completed";

  function requirementsOf(data, entries) {
    return REQUIREMENTS.map((requirement) => {
      const own = entries.filter((item) => item.requirement === requirement.id);
      const slots = own.filter(({ period }) => period);
      const required = requirement.required ?? sum(slots, ({ hours }) => hours);
      const completed = requirement.observable
        ? sum(own.filter(isDone), ({ hours }) => hours)
        : data.complementary;
      return {
        ...requirement,
        required,
        completed,
        percent: Math.min(100, (completed / required) * 100),
        remaining: Math.max(0, required - completed),
        startsAt: slots[0]?.period,
      };
    });
  }

  // A version against the student's own history. `fit` is the share of their hours it lists.
  function scoreOf(data, version) {
    const entries = entriesIn(data, version);
    const requirements = requirementsOf(data, entries);
    const completed = sum(requirements, (item) => item.completed);
    const required = version.noTotal ? null : sum(requirements, (item) => item.required);
    const counted = sum(requirements, (item) => Math.min(item.completed, item.required));
    const done = ALL.filter((item) => statusOf(data, item) === "completed");
    const approved = sum(done, ({ hours }) => hours);
    const listed = done.filter(({ code }) => !version.without.includes(code));
    return {
      entries,
      requirements,
      completed,
      required,
      approved,
      percent: required && (counted / required) * 100,
      fit: approved ? (sum(listed, ({ hours }) => hours) / approved) * 100 : null,
    };
  }

  // Everything both screens read, for the curriculum in use. Without one, only the hours are known.
  function progressOf(app) {
    const data = state(app);
    const version = boundVersion(app);
    const score = scoreOf(data, version ?? { without: [] });
    const entries = version ? score.entries : [];
    const worked = entries.filter(({ code, period }) => period && data.record[code]);
    const numbers = [...new Set(entries.map(({ period }) => period).filter(Boolean))];
    return {
      ...score,
      version,
      entries,
      required: version ? score.required : null,
      percent: version ? score.percent : null,
      requirements: version && data.breakdown ? score.requirements : [],
      semesters: numbers.map((number) => ({
        number,
        entries: entries.filter(({ period }) => period === number),
      })),
      current: version && worked.length ? Math.max(...worked.map(({ period }) => period)) : null,
      marked: sum(
        entries.filter(({ manual }) => manual),
        ({ hours }) => hours,
      ),
      find: (code) => entries.find((item) => item.code === code),
    };
  }

  const unlockedBy = ({ entries }, code) =>
    entries.filter(({ prerequisites }) => prerequisites.includes(code));
  // The portal writes only one side of "taken together"; both disciplines show it.
  const togetherWith = ({ entries, find }, code) => [
    ...(find(code)?.together ?? []).map(find).filter(Boolean),
    ...entries.filter(({ together }) => together.includes(code)),
  ];

  // Everything reachable from a discipline, in reading order, without the discipline itself.
  function reach(progress, code, next) {
    const seen = new Set([code]);
    const queue = [code];
    while (queue.length)
      for (const found of next(queue.pop()))
        if (!seen.has(found)) {
          seen.add(found);
          queue.push(found);
        }
    seen.delete(code);
    return progress.entries.filter((item) => seen.has(item.code));
  }
  const before = (progress, code) =>
    reach(progress, code, (from) => progress.find(from)?.prerequisites ?? []);
  const after = (progress, code) =>
    reach(progress, code, (from) => unlockedBy(progress, from).map((item) => item.code));

  // The chain being highlighted, or null: its focus and every code that stays lit.
  function trailOf(app, progress) {
    const { trail } = state(app);
    if (!trail || !progress.find(trail)) return null;
    const linked = [
      ...before(progress, trail),
      ...after(progress, trail),
      ...togetherWith(progress, trail),
    ];
    return { focus: trail, codes: new Set([trail, ...linked.map(({ code }) => code)]) };
  }

  const selectedNumber = (app, { semesters, current }) => {
    const { semester } = state(app);
    return semesters.some(({ number }) => number === semester)
      ? semester
      : (current ?? semesters[0]?.number);
  };

  // ---------- Copy ----------

  const plural = (count, one, other) => `${count} ${count === 1 ? one : other}`;
  const count = (value) => Math.round(value).toLocaleString("pt-BR");
  const hoursText = (value) => `${count(value)} h`;
  const percent = (value, digits = 2, least = 0) =>
    `${value.toLocaleString("pt-BR", { minimumFractionDigits: least, maximumFractionDigits: digits })}%`;
  const headline = (value) => percent(value, 1, 1);
  const semesterName = (number) => `${number}º semestre`;
  const codeLabel = (code) => `${code.slice(0, 4)}.${code.slice(4)}`;
  const longDate = (iso) =>
    new Date(`${iso}T00:00`).toLocaleDateString("pt-BR", { dateStyle: "medium" });
  function syncedAt(app) {
    const text = new Date(app.now - 120_000).toLocaleString("pt-BR", {
      dateStyle: "medium",
      timeStyle: "short",
    });
    return app.ios ? text : text.replace(", ", " ");
  }

  const STATUSES = {
    completed: { label: "Cumprida", symbol: "checkmark", icon: "Filled.Check" },
    in_progress: {
      label: "Matriculado",
      short: "Cursando",
      symbol: "circle.inset.filled",
      icon: "Filled.RadioButtonChecked",
    },
    available: { label: "Apto a cursar", short: "Apto", symbol: "plus", icon: "Filled.Add" },
    withdrawn: { label: "Trancada", symbol: "pause", icon: "Filled.Pause" },
    failed: { label: "Reprovada", symbol: "xmark", icon: "Filled.Close" },
    blocked: {
      label: "Pré-requisito não cumprido",
      short: "Bloqueada",
      symbol: "lock",
      icon: "Filled.Lock",
    },
    not_taken: {
      label: "Não cursada",
      symbol: "circle.dotted",
      icon: "Filled.RadioButtonUnchecked",
    },
  };
  const ORDER = Object.keys(STATUSES);
  const statusLabel = ({ status }) => STATUSES[status].label;
  const shortLabel = (status) => STATUSES[status].short ?? STATUSES[status].label;
  const requirementLabel = (progress, item) =>
    progress.requirements.find(({ id }) => id === item.requirement)?.short;

  // "CHF344 · 3º semestre · Cumprida"
  const relatedLine = (app, progress, item) =>
    [
      item.code,
      item.period
        ? semesterName(item.period)
        : when(app.android, requirementLabel(progress, item) ?? ""),
      statusLabel(item),
    ]
      .filter(Boolean)
      .join(" · ");

  const STANDINGS = {
    current: "vigente",
    previous: "anterior",
    retired: "encerrado",
    unplaced: "outro curso",
  };
  function standingOf(app, version) {
    if (version.current) return "current";
    if (!version.next) return "unplaced";
    const successor = state(app).versions.find(({ code }) => code === version.next.code);
    return successor?.current ? "previous" : "retired";
  }
  function versionHint({ current, next }) {
    if (current) return "vale para quem entra no curso hoje";
    if (!next) return "fora da lista do seu curso atual";
    const successor = `substituído pelo ${codeLabel(next.code)}`;
    return next.from ? `${successor} em ${codeLabel(next.from)}` : successor;
  }

  const NO_CURRICULUM = [
    "Não temos a grade deste currículo",
    "O portal informa as horas que você já cumpriu, mas não a carga total exigida no seu curso. Preferimos mostrar só o que sabemos a inventar um total.",
  ];
  const NO_BREAKDOWN = [
    "Detalhamento por natureza indisponível",
    "O portal respondeu com o total de horas, mas não com a divisão por natureza (núcleo comum, estágios, optativas). O número acima está correto; a quebra volta quando o serviço responder.",
  ];
  const staleNotice = ({ code, asOf }) => [
    `Grade curricular de ${codeLabel(code)}`,
    `É a versão mais recente que conseguimos ler do portal${asOf ? `, conferida em ${longDate(asOf)}` : ""}. Se o colegiado mudou a grade depois disso, as horas exigidas podem estar diferentes.`,
  ];
  const NOT_COUNTED =
    "O portal só registra estas horas quando a coordenação valida os certificados em papel. O que você já fez pode não estar aqui.";
  const EXPLAINER =
    "Estas horas vêm de congressos, monitorias, extensão, cursos e publicações — comprovadas em papel e validadas pelo colegiado. Enquanto essa validação não acontece, o portal devolve 0 h, e é isso que mostramos aqui.";
  const EXPLAINER_BUTTON = "Por que atividades complementares ficam em 0 h?";
  const remainingNote = ({ code }) =>
    `Contas feitas sobre a grade de ${codeLabel(code)}. Trancamentos e reprovações não descontam horas — só adiam.`;
  const MAP_HINT =
    "Cada quadradinho é uma disciplina; cada coluna, um semestre. Toque para abrir a ficha, ou toque no número do semestre para ler os nomes.";
  const MARK_HINT =
    "Para aproveitamentos, dispensas e o que mais não aparecer no seu histórico. Conta nas suas horas e libera o que depende dela.";
  const VERSION_NOTE =
    "Suas horas continuam contadas em cada grade. Trocar aqui muda qual delas o app usa para calcular seu progresso.";

  // The one sentence a discipline's situation needs: [kind, title, text], or null.
  function noticeFor(app, progress, item) {
    if (item.manual)
      return [
        "manual",
        "Marcada por você",
        "Esta disciplina conta como concluída porque você marcou — a aprovação não aparece no seu histórico.",
      ];
    const missing = item.prerequisites
      .map(progress.find)
      .filter((found) => found && !isDone(found));
    const name = (found) =>
      `${found.code} ${found.name}${when(app.ios, ` (${statusLabel(found).toLowerCase()})`)}`;
    return {
      withdrawn: [
        "withdrawn",
        "Trancada não é cumprida",
        "As horas desta disciplina continuam pendentes e você precisa cursá-la novamente para concluir o curso.",
      ],
      failed: [
        "failed",
        "Precisa ser refeita",
        "Enquanto não for cumprida, as disciplinas que dependem dela seguem bloqueadas.",
      ],
      blocked: missing.length
        ? [
            "blocked",
            missing.length === 1
              ? "Falta cumprir uma disciplina"
              : `Falta cumprir ${missing.length} disciplinas`,
            missing.map(name).join(" · "),
          ]
        : null,
      available: [
        "available",
        "Liberada para você",
        `${item.prerequisites.length ? "Todos os pré-requisitos estão cumpridos." : "Não tem pré-requisitos."} Pode entrar na sua seleção de turmas do próximo semestre.`,
      ],
    }[item.status];
  }

  const canToggle = ({ manual, status }) =>
    manual || !["completed", "in_progress"].includes(status);

  function facts(progress, item) {
    const requirement = requirementLabel(progress, item);
    return [
      ["Semestre", item.period ? `${item.period}º` : "Optativa"],
      ["Carga", hoursText(item.hours)],
      ...(requirement ? [["Natureza", requirement]] : []),
      ["Currículo", codeLabel(progress.version.code)],
    ];
  }

  // ---------- Markup shared by both platforms ----------

  // The square that stands for a discipline everywhere: glyph and edge first, color last.
  function badge(app, item, size, icon) {
    const { symbol, icon: material } = STATUSES[item.status];
    const glyph = app.ios
      ? sf(symbol, size * 0.46, { weight: "bold" })
      : md(material, icon ?? size * 0.55);
    return `<i class="prg-badge${item.manual ? " manual" : ""}" data-situation="${item.status}" style="width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.3)}px">${glyph}</i>`;
  }

  function chip(app, status, { full, small } = {}) {
    const { label, symbol, icon } = STATUSES[status];
    return `<span class="prg-chip${small ? " small" : ""}" data-situation="${status}">${app.ios ? sf(symbol, small ? 9 : 10, { weight: "bold" }) : md(icon, 13)}${full ? label : shortLabel(status)}</span>`;
  }

  const legend = (app) =>
    `<div class="prg-legend">${each(ORDER, (status) => chip(app, status, { full: true, small: true }))}</div>`;

  const chevron = (app, size = 12) =>
    app.ios
      ? sf("chevron.right", size, { weight: "semibold" })
      : md("Filled.KeyboardArrowRight", 18);

  // A meter without a scale is hatched: the hours are real, their total is not known.
  const meter = (share, height, { hatched, tone } = {}) =>
    `<div class="prg-meter${hatched ? " hatched" : ""}" style="height:${height}px${when(tone, `;--tone:${tone}`)}">${when(share > 0, `<i style="width:${Math.min(1, share) * 100}%"></i>`)}</div>`;

  const sectionHead = (title, hint) =>
    `<div class="prg-section"><h2>${title}</h2><p>${hint}</p></div>`;

  const miniMap = (app, { semesters, current }) =>
    `<div class="prg-mini">${each(semesters, ({ number, entries }) => `<div${number === current ? ' class="now"' : ""}><p>${each(entries, ({ status }) => `<i data-situation="${status}"></i>`)}</p><small>${number}${when(app.android, "º")}</small></div>`)}</div>`;

  const flowSummary = ({ version, semesters, entries }) =>
    version
      ? `${semesters.length} semestres · ${entries.length} disciplinas · ${entries.filter(isDone).length} cumpridas`
      : "indisponível para este currículo";

  function versionButton(app, { version }) {
    const { versions: list, course } = state(app);
    if (list.length < 2 && (version || !list.length)) return "";
    const standing = version && standingOf(app, version);
    const subtitle = version
      ? [course, STANDINGS[standing]].filter(Boolean).join(" · ")
      : "nenhum currículo vinculado";
    return `<button class="prg-version press fade-up" style="--delay:.04s" data-act="sheet:progress.versions"><i class="${standing}"></i><span><strong>${version ? `Currículo ${codeLabel(version.code)}` : "Escolher currículo"}</strong><small class="clamp-1">${esc(subtitle)}</small></span><em>${plural(list.length, "currículo", "currículos")}</em>${app.ios ? sf("chevron.down", 11, { weight: "semibold" }) : md("Filled.KeyboardArrowDown", 18)}</button>`;
  }

  const subtitleParts = (app, { version, current }) => [
    state(app).course,
    version && `currículo ${codeLabel(version.code)}`,
    current && semesterName(current),
  ];

  // What is still owed, the largest first.
  const owed = ({ requirements }) =>
    requirements
      .filter(({ remaining }) => remaining > 0)
      .toSorted((a, b) => b.remaining - a.remaining);

  const remainingCard = (progress) =>
    `<div class="prg-card prg-remaining fade-up" style="--delay:.24s"><header><strong>Faltam ao todo</strong><b>${hoursText(sum(owed(progress), ({ remaining }) => remaining))}</b></header>
      <div>${each(owed(progress), ({ short, remaining, observable }) => `<p><i class="${observable ? "" : "warn"}"></i><span class="clamp-1">${short}</span><b>${hoursText(remaining)}</b></p>`)}</div><footer>${remainingNote(progress.version)}</footer></div>`;

  // Why a requirement's meter reads as it does, in one short line: [class, icon, text].
  function requirementHint(app, { observable, completed, percent: share, startsAt }) {
    const icon = (symbol, material) =>
      app.ios ? sf(symbol, 10.5, { weight: "semibold" }) : md(material, 14);
    if (!observable)
      return ["warn", icon("doc.text", "Filled.Description"), "ainda não contabilizada"];
    if (completed) return ["done", "", `<b>${percent(share)}</b> concluída`];
    if (startsAt)
      return ["", icon("clock", "Filled.Schedule"), `começa no ${semesterName(startsAt)}`];
    return ["", "", "não iniciada"];
  }

  function requirementRow(app, requirement) {
    const { short, completed, required, percent: share, observable, remaining } = requirement;
    const [className, icon, hint] = requirementHint(app, requirement);
    const hours =
      app.ios && observable
        ? `${count(completed)}<u> / ${hoursText(required)}</u>`
        : `${count(completed)} de ${count(required)} h`;
    // iOS still fills a hatched meter; Android leaves it without a scale.
    const fill = observable || app.ios ? share / 100 : 0;
    return `<div class="prg-requirement${observable ? "" : " unobserved"}"><header><strong>${short}</strong><b>${hours}</b></header>
      ${meter(fill, app.ios ? 7 : 8, { hatched: !observable })}
      <footer><span class="${className}">${icon}<span>${hint}</span></span>${when(observable && remaining, `<b>faltam ${hoursText(remaining)}</b>`)}</footer>
      ${when(!observable, `<p>${NOT_COUNTED}</p>`)}</div>`;
  }

  const breakdown = (app, { requirements }) =>
    `<section class="fade-up" style="--delay:.2s">${sectionHead("Por natureza", plural(requirements.length, "tipo de carga horária", "tipos de carga horária"))}
      <div class="prg-card">${each(requirements, (item) => requirementRow(app, item))}</div>
      ${when(
        requirements.some(({ observable }) => !observable),
        `<button class="prg-outlined" data-act="sheet:progress.explainer">${app.ios ? sf("doc.text", 10.5, { weight: "semibold" }) : md("Filled.HelpOutline", 24)}${EXPLAINER_BUTTON}</button>`,
      )}</section>`;

  // ---------- iOS · progress ----------

  function iosOverall(app, progress) {
    const { version, completed, required, percent: share, current } = progress;
    const context = [current && semesterName(current), state(app).course];
    return `<div class="prg-card prg-overall scale-in" style="--delay:.08s"><header>
        <div><small>${required ? "Carga horária concluída" : "Horas cumpridas"}</small><b class="${required ? "" : "hours"}">${required ? headline(share) : `${count(completed)}<i>h</i>`}</b></div>
        <p><b>${required ? `${count(completed)} / ${hoursText(required)}` : "—"}</b>${required ? `faltam ${hoursText(Math.max(0, required - completed))}` : "total do curso desconhecido"}</p></header>
      ${meter(required ? completed / required : 0, 10, { hatched: !required })}
      <footer><span>${esc(context.filter(Boolean).join(" · "))}</span>${when(version, version && `<em>currículo ${codeLabel(version.code)}${when(version.stale, " · defasado")}</em>`)}</footer></div>`;
  }

  const iosFlowCard = (app, progress) =>
    `<button class="prg-card prg-flow-card press" data-act="progress.flow"${progress.version ? "" : " disabled"}><header><i>${sf("point.3.connected.trianglepath.dotted", 16)}</i><span><strong>Fluxograma</strong><small>${flowSummary(progress)}</small></span>${when(progress.version, sf("chevron.right", 13, { weight: "semibold" }))}</header>${when(progress.version, miniMap(app, progress))}</button>`;

  function iosLoaded(app) {
    const progress = progressOf(app);
    const { version, marked, requirements } = progress;
    const notice = (tone, [title, text], extra) => ui.banner(app, { tone, title, text, ...extra });
    const subtitle = subtitleParts(app, progress).filter(Boolean).join(" · ");
    return `<div class="prg-body">
      <p class="prg-subtitle fade-up" style="--delay:.02s">${esc(subtitle || "Quanto falta pra formar")}</p>
      ${versionButton(app, progress)}
      ${when(version?.stale, version && notice("warn", staleNotice(version)))}
      ${iosOverall(app, progress)}
      ${when(!version, notice("neutral", NO_CURRICULUM))}
      <section class="fade-up" style="--delay:.14s">${sectionHead("Grade curricular", version ? "o que já passou, o que vem depois" : "precisa da grade do currículo")}${iosFlowCard(app, progress)}</section>
      ${when(version && requirements.length, version && breakdown(app, progress) + remainingCard(progress))}
      ${when(version && !requirements.length, notice("neutral", NO_BREAKDOWN, { action: "progress.refresh", actionLabel: "Tentar novamente" }))}
      <p class="prg-footer fade-up" style="--delay:.28s">${when(marked, `Inclui ${hoursText(marked)} de disciplinas que você marcou como concluídas<br>`)}Dados do portal acadêmico · sincronizado em ${syncedAt(app)}<br>Conferência oficial de horas é sempre no colegiado.</p></div>`;
  }

  const LOAD_FAILED =
    "Não conseguimos falar com o servidor e ainda não há nada guardado neste aparelho.";

  function iosProgress(app) {
    const body = {
      ready: () => iosLoaded(app),
      loading: () =>
        `<div class="prg-center">${ui.activity(app, 20)}<p>Buscando seu progresso…</p></div>`,
      failed: () =>
        `<div class="prg-center"><i>${sf("wifi.exclamationmark", 22)}</i><strong>Não deu para carregar</strong><p>${LOAD_FAILED}</p><button class="press" data-act="progress.retry">Tentar novamente</button></div>`,
    }[state(app).phase]();
    return ui.page(app, {
      title: "Progresso do curso",
      large: true,
      back: true,
      refresh: "progress.refresh",
      backdrop: `<div class="prg-wash">${ui.mesh("rose", { intensity: 0.5 })}</div>`,
      body,
    });
  }

  const iosExplainer = (app) => {
    const item = progressOf(app).requirements.find(({ observable }) => !observable);
    return `<div class="scroll"><div class="prg-explainer"><header><i>${sf("doc.text", 17, { weight: "semibold" })}</i><div><strong>${item.label}</strong><small>${count(item.completed)} de ${count(item.required)} h contabilizadas</small></div></header>
      <p>${EXPLAINER}</p><p>0 h aqui não significa 0 h feitas. Significa nada validado ainda.</p></div></div>`;
  };

  // ---------- Version picker ----------

  function versionRow(app, version) {
    const { bound, switching } = state(app);
    const { completed, required, percent: share, approved, fit } = scoreOf(state(app), version);
    const standing = standingOf(app, version);
    const selected = version.id === bound;
    const total = app.ios
      ? `${count(completed)}/${hoursText(required ?? 0)}`
      : `${count(completed)} de ${count(required ?? 0)} h`;
    let mark = "";
    if (switching === version.id) mark = ui.activity(app, 16);
    else if (selected)
      mark = app.ios
        ? sf("checkmark", 14, { weight: "bold", color: "var(--accent)" })
        : md("Filled.Check", 18, { color: "var(--primary)" });
    return `<button class="prg-option press${selected ? " selected" : ""}" data-key="${version.id}" data-act="progress.pickVersion:${version.id}"${switching ? " disabled" : ""}>
      <span class="name"><strong>Currículo ${codeLabel(version.code)}</strong><em class="${standing}">${STANDINGS[standing]}</em><i></i>${mark}</span>
      <small>${versionHint(version)}</small>
      <span class="hours"><b>${required ? total : `${hoursText(completed)} cumpridas · sem total de referência`}</b>${required ? `<strong>${headline(share)}</strong>` : ""}</span>
      ${meter(required ? completed / required : 0, 6, { hatched: !required })}
      <span class="fit">${app.ios ? sf("arrow.triangle.2.circlepath", 10.5, { weight: "semibold" }) : md("Filled.Sync", 12)}${fit == null ? "sem horas cursadas ainda" : `${percent(fit, 0)} das suas ${hoursText(approved)} cursadas contam aqui`}</span></button>`;
  }

  function versionPicker(app) {
    const { versions: list, course, manual, switching } = state(app);
    const spinner = ui.activity(app, 14);
    const wand = app.ios
      ? sf("wand.and.sparkles", 11, { weight: "semibold" })
      : md("Filled.AutoAwesome", 15);
    return `<div class="scroll"><div class="prg-picker"><h2>Currículo</h2><p>Grades ${course ? `de ${esc(course)}` : "do seu curso"}</p>
      <div>${each(list, (version) => versionRow(app, version))}</div><footer>${VERSION_NOTE}</footer>
      ${when(manual, `<button class="prg-outlined" data-act="progress.automatic"${switching ? " disabled" : ""}>${switching === "automatic" ? spinner : wand}Voltar à detecção automática</button>`)}</div></div>`;
  }

  // ---------- iOS · flow chart ----------

  const LENSES = [
    { id: "periods", label: "Semestres" },
    { id: "map", label: "Mapa" },
    { id: "grid", label: "Grade" },
  ];
  const trailTitle = (trail) =>
    `Trilha de ${trail.focus} · ${trail.codes.size} disciplinas ligadas`;
  const dimmed = (trail, { code }) => when(trail && !trail.codes.has(code), " dimmed");
  const doneIn = (entries) => entries.filter(isDone).length;
  const bySituation = (entries) =>
    entries.toSorted((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

  const rail = ({ semesters, current }, selected) =>
    `<div class="prg-rail hscroll" role="tablist">${each(
      semesters,
      ({ number, entries }) =>
        `<button role="tab" aria-selected="${number === selected}" class="${number === current ? "now" : ""}" data-act="progress.semester:${number}"><strong>${number}º</strong><i><u style="width:${(doneIn(entries) / entries.length) * 100}%"></u></i><small>${number === current ? "agora" : `${doneIn(entries)}/${entries.length}`}</small></button>`,
    )}</div>`;

  const nextSemester = (app, next) => {
    const open = next.entries.filter(({ status }) => status === "available").length;
    return `<button class="prg-next" data-act="progress.semester:${next.number}"><span><strong>${semesterName(next.number)}</strong><small>${open ? plural(open, "disciplina já liberada para você", "disciplinas já liberadas para você") : "nenhuma liberada ainda"}</small></span>${app.ios ? chevron(app) : md("Filled.KeyboardArrowRight", 20)}</button>`;
  };

  const semesterLine = ({ entries }) =>
    `${entries.length} disciplinas · ${hoursText(sum(entries, ({ hours }) => hours))} · ${doneIn(entries)} cumpridas`;

  // The page follows the direction of the last move: a swipe, an arrow or the rail.
  const pageMotion = (app) => when(state(app).direction, ` from-${state(app).direction}`);

  const iosEntryRow = (app, item, trail) =>
    `<button class="prg-entry${dimmed(trail, item)}${when(trail?.codes.has(item.code), " lit")}" data-situation="${item.status}" data-key="${item.code}" data-act="progress.open:${item.code}">${badge(app, item, 28)}<span><strong>${item.name}</strong><small>${item.code}<i></i>${hoursText(item.hours)}${chip(app, item.status, { full: ["blocked", "withdrawn"].includes(item.status), small: true })}</small></span>${chevron(app)}</button>`;

  function iosSemesters(app, progress, trail) {
    const number = selectedNumber(app, progress);
    const { semesters, current } = progress;
    const index = semesters.findIndex((item) => item.number === number);
    const semester = semesters[index];
    const next = semesters[index + 1];
    return `<div class="scroll${pageMotion(app)}" data-key="s${number}" data-swipe="progress.swipe"><div class="prg-page">
      <div class="prg-title"><h2>${semesterName(number)}${when(number === current, "<small>o seu</small>")}</h2><p>${semesterLine(semester)}</p></div>
      <div class="prg-card">${each(bySituation(semester.entries), (item) => iosEntryRow(app, item, trail))}</div>
      ${when(next, next && nextSemester(app, next))}<p class="prg-swipe">arraste para o lado para trocar de semestre</p></div></div>`;
  }

  const relatedRow = (app, progress, item, { direct } = {}) =>
    `<button class="prg-related${direct ? " direct" : ""}" data-key="${item.code}" data-act="progress.related:${item.code}">${badge(app, item, app.ios ? 24 : 26, 15)}<span><strong>${item.name}</strong><small>${relatedLine(app, progress, item)}</small></span>${chevron(app, 11)}</button>`;

  function iosTrailPanel(app, progress, { focus }) {
    const item = progress.find(focus);
    const earlier = before(progress, focus);
    const later = after(progress, focus);
    const alongside = togetherWith(progress, focus);
    const pending = earlier.filter((found) => !isDone(found)).length;
    const summary = [
      focus,
      `${earlier.length} antes`,
      `${later.length} depois`,
      pending && plural(pending, "ainda pendente", "ainda pendentes"),
    ];
    const group = (title, entries, empty) =>
      `<h4>${title}${when(entries.length, `<span>${plural(entries.length, "disciplina", "disciplinas")}</span>`)}</h4>${entries.length ? `<div class="prg-card">${each(entries, (found) => relatedRow(app, progress, found))}</div>` : `<p class="none">${empty}</p>`}`;
    return `<div class="prg-trail fade-up"><header>${badge(app, item, 30)}<div><strong>Trilha de ${item.name}</strong><p>${summary.filter(Boolean).join(" · ")}</p></div></header>
      ${group("Precisa cumprir antes", earlier, "Nada precede esta disciplina.")}${when(alongside.length, group("Cursar junto", alongside, ""))}${group("Destrava depois", later, "Não é pré-requisito de nenhuma disciplina.")}</div>`;
  }

  const mapSubtitle = ({ entries, semesters }) =>
    `${entries.length} disciplinas · ${doneIn(entries)} cumpridas · ${semesters.length} semestres`;

  const mapTile = (app, item, trail) =>
    `<button class="prg-tile press${dimmed(trail, item)}${when(trail?.codes.has(item.code), " lit")}${when(trail?.focus === item.code, " focus")}" data-situation="${item.status}" data-act="progress.open:${item.code}" aria-label="${item.code} ${item.name}">${badge(app, item, 28, 15)}</button>`;

  function iosMap(app, progress, trail) {
    const { semesters, current } = progress;
    const rows = Math.max(...semesters.map(({ entries }) => entries.length));
    const column = ({ number, entries }) =>
      `<div><button class="${number === current ? "now" : ""}" data-act="progress.semester:${number}">${number}º</button>${each(entries, (item) => mapTile(app, item, trail))}${"<i></i>".repeat(rows - entries.length)}</div>`;
    return `<div class="scroll" data-key="map"><div class="prg-page">
      <div class="prg-title"><h2>Curso inteiro</h2><p>${mapSubtitle(progress)}</p></div>
      <div class="prg-card prg-map">${each(semesters, column)}</div>${when(trail, trail && iosTrailPanel(app, progress, trail))}
      <h4>Legenda</h4>${legend(app)}<p class="prg-hint">${MAP_HINT}</p></div></div>`;
  }

  const gridCell = (app, item, trail) =>
    `<button class="prg-cell press${dimmed(trail, item)}" data-situation="${item.status}" data-act="progress.open:${item.code}"><span><b>${item.code}</b>${badge(app, item, app.ios ? 19 : 20, 13)}</span><strong>${item.name}</strong><span><small>${hoursText(item.hours)}</small><em>${shortLabel(item.status)}</em></span></button>`;

  // The whole course side by side, wider than the screen on both platforms.
  function gridLens(app, { semesters, current }, trail) {
    const column = ({ number, entries }) =>
      `<div><header class="${number === current ? "now" : ""}"><b>${semesterName(number)}</b>${hoursText(sum(entries, ({ hours }) => hours))}</header>${each(entries, (item) => gridCell(app, item, trail))}</div>`;
    return `<div class="scroll" data-key="grid"><div class="prg-page prg-grid"><div class="prg-title"><h2>Grade completa</h2><p>role para o lado · nomes abreviados como no portal</p></div>
      <div class="columns hscroll">${each(semesters, column)}</div>${legend(app)}</div></div>`;
  }

  function iosFlow(app) {
    const progress = progressOf(app);
    const { lens } = state(app);
    const trail = trailOf(app, progress);
    const view = { periods: iosSemesters, map: iosMap, grid: gridLens }[lens];
    const body = `<div class="prg-flow-head"><div class="prg-lens">${ui.segmented(app, LENSES, lens, "progress.lens")}</div>
      ${when(lens === "periods", rail(progress, selectedNumber(app, progress)))}
      ${when(trail, trail && `<button class="prg-trail-bar" data-act="progress.clearTrail">${sf("point.3.connected.trianglepath.dotted", 12, { weight: "semibold" })}<span class="clamp-1">${trailTitle(trail)}</span><b>limpar</b></button>`)}</div>${view(app, progress, trail)}`;
    return ui.page(app, { title: "Fluxograma", back: true, scroll: false, body });
  }

  // ---------- Discipline sheet ----------

  function iosRelations(app, progress, title, list, { empty, icon } = {}) {
    const row = (code) => {
      const item = progress.find(code);
      return item ? relatedRow(app, progress, item) : `<p class="code">${code}</p>`;
    };
    return `<section><h4>${title}${when(icon, icon && sf(icon, 10, { weight: "bold" }))}</h4>${list.length ? `<div class="prg-card">${each(list, row)}</div>` : `<p class="none">${empty}</p>`}</section>`;
  }

  const IOS_NOTICE = {
    manual: "neutral",
    blocked: "neutral",
    withdrawn: "warn",
    failed: "danger",
    available: "info",
  };

  function iosEntry(app) {
    const progress = progressOf(app);
    const { path, toggling } = state(app);
    const item = progress.find(path.at(-1));
    const root = path.length === 1;
    const busy = toggling ? " disabled" : "";
    const notice = noticeFor(app, progress, item);
    const named = (entries) => entries.map(({ code }) => code);
    const unlocks = named(unlockedBy(progress, item.code));
    const alongside = named(togetherWith(progress, item.code));
    const toggle = item.manual
      ? `${sf("arrow.uturn.backward", 14, { weight: "semibold" })}<span>Desmarcar conclusão</span>`
      : `${sf("checkmark.circle", 14, { weight: "semibold" })}<span>Marcar como concluída</span>`;
    const bar = `<header class="prg-sheet-bar"><button class="glass" data-act="progress.previous" aria-label="Voltar"${busy}>${sf("chevron.left", 17)}</button><strong>${item.code}</strong></header>`;
    return `${when(!root, bar)}<div class="scroll${when(!root, " prg-pushed")}" data-key="${path.join()}"><div class="prg-ficha">
      <header>${badge(app, item, 38)}<div><small>${item.code}</small><h3>${item.name}</h3></div>${when(root, `<button data-act="close" aria-label="Concluir"${busy}>${sf("xmark", 11, { weight: "semibold" })}</button>`)}</header>
      <div>${chip(app, item.status, { full: true })}</div>
      ${when(notice, notice && ui.banner(app, { tone: IOS_NOTICE[notice[0]], title: notice[1], text: esc(notice[2]) }))}
      <dl>${each(facts(progress, item), ([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
      ${iosRelations(app, progress, "Depende de", item.prerequisites, { empty: "Nenhum pré-requisito." })}
      ${when(alongside.length, iosRelations(app, progress, "Cursar junto", alongside, { icon: "arrow.left.arrow.right" }))}
      ${iosRelations(app, progress, "Libera", unlocks, { empty: "Não é pré-requisito de nenhuma disciplina.", icon: "arrow.right" })}
      ${when(item.prerequisites.length || unlocks.length, `<button class="btn dark" data-act="progress.trail:${item.code}"${busy}>${sf("point.3.connected.trianglepath.dotted", 14, { weight: "semibold" })}<span>Ver a trilha desta disciplina</span></button>`)}
      ${when(canToggle(item), `<div class="mark"><button class="btn neutral" data-act="progress.toggle:${item.code}"${busy}>${toggling === item.code ? ui.activity(app, 20) : toggle}</button>${when(!item.manual, `<p>${MARK_HINT}</p>`)}</div>`)}</div></div>`;
  }

  // ---------- Android · progress ----------

  const androidNotice = (kind, icon, [title, text]) =>
    `<div class="prg-notice" data-tone="${kind}">${md(icon, 20)}<div><strong>${title}</strong><p>${esc(text)}</p></div></div>`;

  function androidGauge(progress) {
    const { version, completed, required, percent: share, current } = progress;
    return `<div class="prg-card prg-overall fade-up" style="--delay:.08s"><header>
        <div><small>${required ? "Carga horária concluída" : "Horas cumpridas"}</small><b>${required ? headline(share) : `${count(completed)}<i>h</i>`}</b></div>
        <p><b>${required ? `${count(completed)} de ${count(required)} h` : "—"}</b>${required ? `faltam ${hoursText(Math.max(0, required - completed))}` : "total do curso desconhecido"}</p></header>
      ${meter(required ? share / 100 : 0, 12, { hatched: !required })}
      <footer>${current ? `<span>${md("Filled.School", 15)}${semesterName(current)}</span>` : "<i></i>"}${when(version, version && `<em>currículo ${codeLabel(version.code)}${when(version.stale, " · defasado")}</em>`)}</footer></div>`;
  }

  const androidFlowCard = (app, progress) =>
    `<button class="prg-card prg-flow-card" data-act="progress.flow"${progress.version ? "" : " disabled"}><header><i>${md("Filled.AccountTree", 24)}</i><span><strong>Fluxograma</strong><small>${flowSummary(progress)}</small></span>${when(progress.version, md("Filled.KeyboardArrowRight", 22))}</header>${when(progress.version, miniMap(app, progress))}</button>`;

  function androidLoaded(app) {
    const progress = progressOf(app);
    const { version, marked, requirements } = progress;
    const subtitle = subtitleParts(app, progress).filter(Boolean).join(" · ");
    return `<div class="prg-body">${when(subtitle, `<p class="prg-subtitle">${esc(subtitle)}</p>`)}
      ${versionButton(app, progress)}
      ${when(version?.stale, version && androidNotice("orange", "Filled.Schedule", staleNotice(version)))}
      ${androidGauge(progress)}
      ${when(!version, androidNotice("sky", "Filled.ErrorOutline", NO_CURRICULUM))}
      <section class="fade-up" style="--delay:.16s">${sectionHead("Grade curricular", version ? "o que já passou, o que vem depois" : "precisa da grade do currículo")}${androidFlowCard(app, progress)}</section>
      ${when(version && !requirements.length, androidNotice("sky", "Filled.ErrorOutline", NO_BREAKDOWN))}
      ${when(requirements.length, requirements.length && breakdown(app, progress))}
      ${when(owed(progress).length, owed(progress).length && remainingCard(progress))}
      <p class="prg-footer">${when(marked, `Inclui ${hoursText(marked)} de disciplinas que você marcou como concluídas<br>`)}Dados do portal acadêmico · sincronizado em ${syncedAt(app)}<br>Conferência oficial de horas é sempre no colegiado.</p></div>`;
  }

  function androidProgress(app) {
    const body = {
      ready: () => androidLoaded(app),
      loading: () =>
        `<div class="prg-center">${ui.spinner(40, { color: "var(--primary)", width: 4 })}<p>Buscando seu progresso…</p></div>`,
      failed: () =>
        `<div class="prg-center">${md("Filled.ErrorOutline", 24)}<strong>Não deu para carregar</strong><p>${LOAD_FAILED}</p><button data-act="progress.retry">Tentar de novo</button></div>`,
    }[state(app).phase]();
    return ui.page(app, {
      className: "prg-screen",
      titleHtml: `<span class="prg-collapsed">Progresso do curso</span>`,
      back: true,
      body: `<h1 class="prg-large">Progresso do curso</h1>${body}`,
    });
  }

  const androidExplainer = (app) => {
    const item = progressOf(app).requirements.find(({ observable }) => !observable);
    return `<div class="scroll"><div class="prg-explainer"><header><i>${md("Filled.Description", 26)}</i><div><strong>${item.label}</strong><small>${count(item.completed)} de ${count(item.required)} h contabilizadas</small></div></header>
      <p>${EXPLAINER}</p><p><b>0 h aqui não significa 0 h feitas.</b> Significa nada validado ainda.</p></div></div>`;
  };

  // ---------- Android · flow chart ----------

  const androidEntryRow = (app, item, trail) =>
    `<button class="prg-entry${dimmed(trail, item)}" data-key="${item.code}" data-act="progress.open:${item.code}">${badge(app, item, 26, 15)}<span><strong>${item.name}</strong><small>${item.code} · ${hoursText(item.hours)}</small></span>${chip(app, item.status)}</button>`;

  function androidSemesters(app, progress, trail) {
    const number = selectedNumber(app, progress);
    const { semesters } = progress;
    const index = semesters.findIndex((item) => item.number === number);
    const semester = semesters[index];
    const previous = semesters[index - 1];
    const next = semesters[index + 1];
    const arrow = (target, icon, label) =>
      `<button class="arrow" aria-label="${label}" data-act="progress.semester:${target?.number}"${target ? "" : " disabled"}>${md(icon, 24)}</button>`;
    return `<div class="prg-title"><div><h2>${semesterName(number)}</h2><p>${semesterLine(semester)}</p></div>${arrow(previous, "Filled.KeyboardArrowLeft", "Semestre anterior")}${arrow(next, "Filled.KeyboardArrowRight", "Próximo semestre")}</div>
      <div class="prg-card">${each(bySituation(semester.entries), (item) => androidEntryRow(app, item, trail))}</div>${when(next, next && nextSemester(app, next))}`;
  }

  function androidTrailGroups(app, progress, { focus }) {
    const direct = [
      ...progress.find(focus).prerequisites,
      ...unlockedBy(progress, focus).map(({ code }) => code),
    ];
    const group = (icon, title, entries, empty) =>
      `<h4>${icon}${title}${when(entries.length, `<span>${plural(entries.length, "disciplina", "disciplinas")}</span>`)}</h4><div class="prg-card">${each(entries, (item) => relatedRow(app, progress, item, { direct: direct.includes(item.code) }))}${when(!entries.length, `<p class="none">${empty}</p>`)}</div>`;
    return `<div class="prg-trail">${group(md("Filled.Lock", 15, { color: "var(--outline)" }), "Precisa cumprir antes", before(progress, focus), "Nada precede esta disciplina.")}${group(md("Filled.LockOpen", 15, { color: "var(--p-sky)" }), "Destrava depois", after(progress, focus), "Não é pré-requisito de nenhuma disciplina.")}</div>`;
  }

  function androidMap(app, progress, trail) {
    const { semesters, current } = progress;
    const outside = (entries) => trail && !entries.some(({ code }) => trail.codes.has(code));
    const column = ({ number, entries }) =>
      `<div><button class="${number === current ? "now" : ""}${when(outside(entries), " dimmed")}" data-act="progress.semester:${number}">${number}º</button>${each(entries, (item) => mapTile(app, item, trail))}</div>`;
    return `<div class="prg-title"><div><h2>Curso inteiro</h2><p>${mapSubtitle(progress)}</p></div></div>
      <div class="prg-card"><div class="prg-map hscroll">${each(semesters, column)}</div></div>${when(trail, trail && androidTrailGroups(app, progress, trail))}
      <h4>Legenda</h4>${legend(app)}<p class="prg-hint">${MAP_HINT}</p>`;
  }

  function androidFlow(app) {
    const progress = progressOf(app);
    const { lens } = state(app);
    const trail = trailOf(app, progress);
    const segments = each(
      LENSES,
      ({ id, label }) =>
        `<button role="tab" aria-selected="${id === lens}" data-act="progress.lens:${id}">${when(id === lens, md("Filled.Check", 18))}${label}</button>`,
    );
    const views = { periods: androidSemesters, map: androidMap };
    const content =
      lens === "grid"
        ? gridLens(app, progress, trail)
        : `<div class="scroll" data-key="${lens}"><div class="prg-page">${views[lens](app, progress, trail)}</div></div>`;
    return ui.page(app, {
      className: "prg-flow",
      title: "Fluxograma",
      back: true,
      trailing: `<b class="prg-code">${codeLabel(progress.version.code)}</b>`,
      scroll: false,
      body: `<div class="prg-segments" role="tablist" aria-label="Visualização">${segments}</div>
        ${when(trail, trail && `<div class="prg-trail-bar">${md("Filled.AccountTree", 18)}<span>${trailTitle(trail)}</span><button data-act="progress.clearTrail">limpar</button></div>`)}
        ${when(lens === "periods", rail(progress, selectedNumber(app, progress)))}${content}`,
    });
  }

  const ANDROID_NOTICE = {
    manual: ["neutral", "Filled.HowToReg"],
    blocked: ["neutral", "Filled.Lock"],
    withdrawn: ["orange", "Filled.Pause"],
    failed: ["bad", "Filled.Close"],
    available: ["violet", "Filled.Add"],
  };

  function androidEntry(app) {
    const progress = progressOf(app);
    const { path, toggling } = state(app);
    const item = progress.find(path.at(-1));
    const notice = noticeFor(app, progress, item);
    const needs = item.prerequisites.map(progress.find).filter(Boolean);
    const alongside = togetherWith(progress, item.code);
    const unlocks = unlockedBy(progress, item.code);
    const relations = (title, entries, empty) =>
      `<h4>${title}</h4>${entries.length ? `<div class="prg-card">${each(entries, (found) => relatedRow(app, progress, found))}</div>` : `<p class="none">${empty}</p>`}`;
    const toggle = item.manual
      ? `${md("Filled.Undo", 20)}Desmarcar conclusão`
      : `${md("Filled.CheckCircleOutline", 20)}Marcar como concluída`;
    return `<div class="scroll" data-key="${item.code}"><div class="prg-ficha">
      <header>${badge(app, item, 44, 22)}<div><small>${item.code}</small><h3>${item.name}</h3></div></header>${chip(app, item.status, { full: true })}
      ${when(notice, notice && androidNotice(...ANDROID_NOTICE[notice[0]], notice.slice(1)))}
      <dl>${each(facts(progress, item), ([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
      ${relations("Depende de", needs, "Nenhum pré-requisito.")}${when(alongside.length, relations("Cursar junto", alongside, ""))}${relations("Libera", unlocks, "Não é pré-requisito de nenhuma disciplina.")}
      ${when(needs.length || unlocks.length, `<button class="trail" data-act="progress.trail:${item.code}">${md("Filled.AccountTree", 20)}Ver a trilha desta disciplina</button>`)}
      ${when(canToggle(item), `<button class="mark" data-act="progress.toggle:${item.code}"${toggling ? " disabled" : ""}>${toggling === item.code ? ui.spinner(20, { color: "var(--primary)" }) : toggle}</button>${when(!item.manual, `<p class="hint">${MARK_HINT}</p>`)}`)}</div></div>`;
  }

  // ---------- Behaviour ----------

  const fails = (app, outcome) => app.offline || app.outcome === outcome;

  // iOS keeps the chosen semester in view; Android leaves its rail where it was.
  function centerRail(app) {
    if (app.android) return;
    app.after(30, () => {
      const row = app.$(".page:not([hidden]) .prg-rail");
      const tab = row?.querySelector("[aria-selected=true]");
      if (!tab) return;
      const left = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
      row.scrollTo({ left, behavior: "smooth" });
    });
  }

  function switchVersion(app, target, apply) {
    const data = state(app);
    if (data.switching) return;
    data.switching = target;
    app.after(1200, () => {
      data.switching = null;
      if (fails(app, "progress.switch-error")) {
        app.dialog("progress.switch-failed");
        return;
      }
      apply(data);
      app.closeSheets();
    });
  }

  const actions = {
    // iOS opens the flow chart afresh; Android remembers the last lens, semester and trail.
    flow(app) {
      if (app.ios)
        Object.assign(state(app), { lens: "periods", semester: null, trail: null, direction: "" });
      app.push("progress.flow");
    },
    retry(app) {
      const data = state(app);
      data.phase = "loading";
      app.after(1200, () => {
        data.phase = fails(app, "progress.load-error") ? "failed" : "ready";
      });
    },
    refresh(app) {
      app.refresh(() => {
        if (!fails(app, "progress.load-error")) state(app).breakdown = true;
      });
    },
    pickVersion(app, id) {
      if (state(app).switching) return;
      if (state(app).bound === id) {
        app.closeSheet();
        return;
      }
      switchVersion(app, id, (data) => Object.assign(data, { bound: id, manual: true }));
    },
    automatic(app) {
      switchVersion(app, "automatic", (data) =>
        Object.assign(data, { bound: AUTOMATIC, manual: false }),
      );
    },
    lens(app, lens) {
      Object.assign(state(app), { lens, direction: "" });
      centerRail(app);
    },
    // From the map, a semester's number asks to read its names.
    semester(app, value) {
      const data = state(app);
      const number = Number(value);
      const current = selectedNumber(app, progressOf(app));
      const direction = number > current ? "next" : "previous";
      Object.assign(data, {
        semester: number,
        direction: data.lens === "periods" && number !== current ? direction : "",
        lens: data.lens === "map" ? "periods" : data.lens,
      });
      centerRail(app);
    },
    swipe(app, _, { dir }) {
      const { semesters, ...progress } = progressOf(app);
      const index = semesters.findIndex(
        ({ number }) => number === selectedNumber(app, { semesters, ...progress }),
      );
      const target = semesters[index + (dir === "left" ? 1 : -1)];
      if (target) actions.semester(app, target.number);
    },
    open(app, code) {
      state(app).path = [code];
      app.sheet("progress.entry");
    },
    // A discipline named inside a sheet pushes its own card on iOS and replaces it on Android.
    related(app, code) {
      const data = state(app);
      if (data.toggling) return;
      if (!app.sheetStack.length) actions.open(app, code);
      else data.path = app.ios ? [...data.path, code] : [code];
    },
    previous(app) {
      state(app).path = state(app).path.slice(0, -1);
    },
    trail(app, code) {
      Object.assign(state(app), { trail: code, lens: "map" });
      app.closeSheets();
    },
    clearTrail(app) {
      state(app).trail = null;
    },
    toggle(app, code) {
      const data = state(app);
      if (data.toggling) return;
      data.toggling = code;
      app.after(1000, () => {
        data.toggling = null;
        if (fails(app, "progress.mark-error")) app.dialog("progress.mark-failed");
        else if (!data.marked.delete(code)) data.marked.add(code);
      });
    },
  };

  const failure = (title) => (app) => ({
    title,
    message: "Verifique sua conexão e tente de novo.",
    buttons: [{ label: app.ios ? "OK" : "Entendi", act: "dismiss", role: "cancel" }],
  });

  // ---------- States ----------

  const both =
    (...changes) =>
    (app) => {
      for (const change of changes) change(app);
    };
  const set = (values) => (app) => Object.assign(state(app), values);
  const summary = (change) => (app) => {
    change?.(app);
    app.tab("me", ["progress"]);
  };
  const flow = (change) => (app) => {
    change?.(app);
    app.tab("me", ["progress", "progress.flow"]);
  };
  const withSheet = (name, change) => (app) => {
    summary(change)(app);
    app.sheet(name);
  };
  const discipline = (path, change) => (app) => {
    flow(change)(app);
    state(app).path = [path].flat();
    app.sheet("progress.entry");
  };
  const mark =
    (...marked) =>
    (app) => {
      for (const code of marked) state(app).marked.add(code);
    };
  // A record in which everything up to a semester is done.
  const doneUntil = (last) => (app) => {
    const done = ALL.filter(({ period }) => period && period <= last);
    state(app).record = Object.fromEntries(done.map(({ code }) => [code, "completed"]));
  };
  const older = set({ bound: "cur-20122", manual: true });
  const newcomer = (app) => {
    const first = CURRICULUM[0].map(({ code }) => [code, "in_progress"]);
    state(app).record = Object.fromEntries(first);
  };
  const editVersion = (id, change) => (app) =>
    Object.assign(
      state(app).versions.find((version) => version.id === id),
      change,
    );
  const everyStanding = (app) => {
    editVersion("cur-20051", { noTotal: true })(app);
    state(app).versions.push({
      id: "cur-other",
      code: "20181",
      asOf: "2019-02-11",
      without: ALL.filter(({ code }) => !code.startsWith("EXA")).map(({ code }) => code),
    });
  };

  const progressStates = [
    { heading: "Progress" },
    {
      id: "progress.loaded",
      label: "Third semester",
      note: "It also opens offline, from the copy saved on the phone.",
      run: summary(),
    },
    { id: "progress.first-semester", label: "First semester", run: summary(newcomer) },
    {
      id: "progress.near-the-end",
      label: "Eighth semester done",
      run: summary(both(doneUntil(8), set({ complementary: 120 }))),
    },
    {
      id: "progress.complete",
      label: "Everything completed",
      run: summary(both(doneUntil(10), set({ complementary: 200 }))),
    },
    {
      id: "progress.marked",
      label: "With disciplines marked by hand",
      run: summary(mark("TEC401", "TEC405")),
    },
    { heading: "Curriculum" },
    { id: "progress.stale", label: "Old curriculum in use", run: summary(older) },
    {
      id: "progress.stale-undated",
      label: "Old curriculum, date unknown",
      run: summary(both(older, editVersion("cur-20122", { asOf: null }))),
    },
    {
      id: "progress.one-version",
      label: "Only one curriculum",
      run: summary((app) => state(app).versions.splice(1)),
    },
    {
      id: "progress.no-curriculum",
      label: "No curriculum linked yet",
      run: summary(set({ bound: null })),
    },
    {
      id: "progress.unsupported",
      label: "Course without a curriculum",
      run: summary(set({ bound: null, versions: [] })),
    },
    {
      id: "progress.no-course",
      label: "Course name unknown too",
      run: summary(set({ bound: null, versions: [], course: null })),
    },
    {
      id: "progress.no-breakdown",
      label: "Total known, split missing",
      run: summary(set({ breakdown: false })),
    },
    { heading: "Loading and errors" },
    { id: "progress.loading", label: "First load", run: summary(set({ phase: "loading" })) },
    {
      id: "progress.failed",
      label: "Could not load",
      note: "Only on the first visit: later the saved copy stays on screen.",
      run: summary(set({ phase: "failed" })),
    },
    { heading: "Sheets" },
    {
      id: "progress.complementary",
      label: "Why complementary hours read 0 h",
      run: withSheet("progress.explainer"),
    },
    { id: "progress.versions", label: "Choose a curriculum", run: withSheet("progress.versions") },
    {
      id: "progress.versions-manual",
      label: "Chosen by hand, can go back to automatic",
      run: withSheet("progress.versions", both(older, set({ expanded: true }))),
    },
    {
      id: "progress.versions-standings",
      label: "Another course's grid and one without a total",
      run: withSheet("progress.versions", both(everyStanding, set({ expanded: true }))),
    },
    {
      id: "progress.versions-no-hours",
      label: "Nothing approved yet",
      run: withSheet("progress.versions", newcomer),
    },
    {
      id: "progress.versions-unlinked",
      label: "None linked yet",
      run: withSheet("progress.versions", set({ bound: null })),
    },
    {
      id: "progress.switching",
      label: "Switching",
      run: withSheet("progress.versions", set({ switching: "cur-20122" })),
    },
    {
      id: "progress.switching-automatic",
      label: "Going back to automatic",
      run: withSheet(
        "progress.versions",
        both(older, set({ switching: "automatic", expanded: true })),
      ),
    },
    {
      id: "progress.switch-failed",
      label: "Switching failed",
      run(app) {
        withSheet("progress.versions")(app);
        app.dialog("progress.switch-failed");
      },
    },
    { heading: "Feature flag" },
    {
      id: "progress.flag-off",
      label: "Turned off",
      note: "The Progresso shortcut leaves the Eu tab.",
      run(app) {
        app.flags.course_progress = false;
        app.tab("me");
      },
    },
  ];

  const flowStates = [
    { heading: "Semester by semester" },
    { id: "progress.flow-current", label: "The current semester", run: flow() },
    {
      id: "progress.flow-done",
      label: "A semester already done",
      run: flow(set({ semester: 1 })),
    },
    {
      id: "progress.flow-next",
      label: "Next semester, some open",
      run: flow(set({ semester: 4 })),
    },
    {
      id: "progress.flow-locked",
      label: "Nothing open after it",
      run: flow(set({ semester: 9 })),
    },
    { id: "progress.flow-last", label: "The last semester", run: flow(set({ semester: 10 })) },
    {
      id: "progress.flow-marked",
      label: "With a discipline marked by hand",
      run: flow(both(mark("TEC401"), set({ semester: 2 }))),
    },
    {
      id: "progress.flow-not-taken",
      label: "Prerequisites unknown",
      note: "Without them no discipline is called open or blocked.",
      run: flow(set({ prerequisitesKnown: false, semester: 4 })),
    },
    {
      id: "progress.flow-trail",
      label: "Following a trail",
      run: flow(set({ trail: "TEC514", semester: 6 })),
    },
    { heading: "Map" },
    { id: "progress.map", label: "The whole course", run: flow(set({ lens: "map" })) },
    {
      id: "progress.map-trail",
      label: "Trail of one discipline",
      run: flow(set({ lens: "map", trail: "TEC511" })),
    },
    {
      id: "progress.map-trail-start",
      label: "Trail with nothing before",
      run: flow(set({ lens: "map", trail: "TEC401" })),
    },
    {
      id: "progress.map-trail-end",
      label: "Trail with nothing after",
      run: flow(set({ lens: "map", trail: "TEC561" })),
    },
    {
      id: "progress.map-trail-together",
      label: "Trail with one taken together",
      run: flow(set({ lens: "map", trail: "TEC499" })),
    },
    {
      id: "progress.map-complete",
      label: "Everything completed",
      run: flow(both(doneUntil(10), set({ lens: "map" }))),
    },
    { heading: "Grid" },
    { id: "progress.grid", label: "Side by side", run: flow(set({ lens: "grid" })) },
    {
      id: "progress.grid-trail",
      label: "Side by side, following a trail",
      run: flow(set({ lens: "grid", trail: "EXA807" })),
    },
    { heading: "One discipline" },
    { id: "progress.entry-completed", label: "Completed", run: discipline("EXA801") },
    { id: "progress.entry-in-progress", label: "Being taken", run: discipline("EXA807") },
    { id: "progress.entry-available", label: "Open to take", run: discipline("EXA427") },
    {
      id: "progress.entry-available-free",
      label: "Open, no prerequisites",
      run: discipline("TEC502"),
    },
    { id: "progress.entry-blocked", label: "Blocked by one", run: discipline("TEC514") },
    { id: "progress.entry-blocked-many", label: "Blocked by several", run: discipline("TEC511") },
    { id: "progress.entry-failed", label: "Failed", run: discipline("TEC401") },
    { id: "progress.entry-withdrawn", label: "Withdrawn", run: discipline("TEC405") },
    {
      id: "progress.entry-not-taken",
      label: "Prerequisites unknown",
      run: discipline("TEC505", set({ prerequisitesKnown: false })),
    },
    {
      id: "progress.entry-together",
      label: "Taken together with another",
      run: discipline("TEC500"),
    },
    {
      id: "progress.entry-elective",
      label: "Elective, opened from what unlocks it",
      run: discipline(["EXA427", "TEC540"]),
    },
    {
      id: "progress.entry-equivalent",
      label: "Prerequisite outside the curriculum",
      note: "iOS shows its bare code; Android leaves it out.",
      run: discipline("CHF336"),
    },
    { heading: "Marking by hand" },
    {
      id: "progress.entry-marked",
      label: "Marked by you",
      run: discipline("TEC401", mark("TEC401")),
    },
    {
      id: "progress.entry-marking",
      label: "Saving the mark",
      run: discipline("TEC405", set({ toggling: "TEC405" })),
    },
    {
      id: "progress.entry-mark-failed",
      label: "Could not save the mark",
      run(app) {
        discipline("TEC405")(app);
        app.dialog("progress.mark-failed");
      },
    },
  ];

  const busySheet = (key) => (app) => Boolean(state(app)[key]);

  feature("progress", {
    data: (app) => ({
      phase: "ready",
      course: app.sample.student.course,
      record: record(),
      marked: new Set(),
      complementary: 0,
      prerequisitesKnown: true,
      breakdown: true,
      versions: versions(),
      bound: AUTOMATIC,
      manual: false,
      switching: null,
      expanded: false, // the iOS picker pulled up to its large size
      lens: "periods",
      semester: null,
      direction: "",
      trail: null,
      path: [],
      toggling: null,
    }),
    screens: {
      progress: { ios: iosProgress, android: androidProgress },
      "progress.flow": { ios: iosFlow, android: androidFlow },
    },
    sheets: {
      "progress.explainer": {
        ios: iosExplainer,
        android: androidExplainer,
        detent: (app) => (app.ios ? "medium" : "fit"),
      },
      "progress.versions": {
        ios: versionPicker,
        android: versionPicker,
        detent: (app) => (app.android ? "fit" : state(app).expanded ? "large" : "medium"),
        locked: busySheet("switching"),
        onClose(app) {
          state(app).expanded = false;
        },
      },
      "progress.entry": { ios: iosEntry, android: androidEntry, locked: busySheet("toggling") },
    },
    dialogs: {
      "progress.switch-failed": failure("Não foi possível trocar o currículo"),
      "progress.mark-failed": failure("Não foi possível atualizar a disciplina"),
    },
    actions,
    outcomes: [
      ["progress.load-error", "Course progress: it does not load"],
      ["progress.switch-error", "Course progress: switching the curriculum fails"],
      ["progress.mark-error", "Course progress: saving a mark fails"],
    ],
    catalog: [
      {
        group: "Study",
        id: "progress",
        title: "Progresso do curso",
        icon: "route",
        states: progressStates,
      },
      {
        group: "Study",
        id: "progress-flow",
        title: "Fluxograma",
        icon: "route",
        states: flowStates,
      },
    ],
  });
})();
