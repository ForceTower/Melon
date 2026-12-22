// Paradoxo: the university's grade averages, by discipline and by teacher.
// iOS: Features/Paradoxo · Android: ui/feature/paradoxo
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format } = ui;

  // ---------- Statistics, shared by both platforms ----------

  // The five severity bands, by mean.
  const TIERS = [
    { from: 8.5, id: "generous", label: "generoso" },
    { from: 7, id: "fair", label: "justo" },
    { from: 5.5, id: "balanced", label: "equilibrado" },
    { from: 3.5, id: "demanding", label: "exigente" },
    { from: -Infinity, id: "strict", label: "rigoroso" },
  ];
  const tierOf = (mean) => TIERS.find(({ from }) => mean >= from);
  const toneOf = (mean) => `var(--px-${tierOf(mean).id})`;

  const count = (value) => value.toLocaleString("pt-BR", { useGrouping: "always" });
  const signed = (value) => `${value < 0 ? "−" : "+"}${format.grade(Math.abs(value))}`;
  const metric = ({ kind, metric: value }) =>
    kind === "trend" || kind === "rising" ? signed(value) : format.grade(value);

  // How a 0–10 histogram reads: two humps, a low or high peak, or a mass around the middle.
  function shapeOf(distribution) {
    const top = distribution.indexOf(Math.max(...distribution));
    const mean = distribution.reduce((sum, share, grade) => sum + share * grade, 0);
    const humps = distribution.filter(
      (share, i) =>
        i > 0 &&
        i < distribution.length - 1 &&
        share > distribution[i - 1] &&
        share > distribution[i + 1] &&
        share > 0.08,
    );
    if (humps.length >= 2) return "bimodal";
    if (top <= 2) return "rigorosa";
    if (top >= 8) return "generosa";
    return mean >= 6 && mean <= 7.5 ? "equilibrada" : "regular";
  }

  const percentile = (grade, distribution) =>
    Math.round(
      distribution.slice(0, Math.round(grade)).reduce((sum, share) => sum + share, 0) * 100,
    );

  function consistency(means) {
    if (means.length < 2) return null;
    const average = means.reduce((sum, mean) => sum + mean, 0) / means.length;
    const variance = means.reduce((sum, mean) => sum + (mean - average) ** 2, 0) / means.length;
    return Math.round(Math.min(100, Math.max(0, (1 - Math.sqrt(variance) / 2.5) * 100)));
  }

  const approval = ({ approved, failed, quit }) =>
    Math.round((approved / Math.max(1, approved + failed + quit)) * 100);

  const best = (history) => history.reduce((a, b) => (b.mean > a.mean ? b : a));
  const worst = (history) => history.reduce((a, b) => (b.mean < a.mean ? b : a));
  const spread = (teachers) => {
    const means = teachers.map(({ mean }) => mean);
    return means.length > 1 ? Math.max(...means) - Math.min(...means) : 0;
  };

  const fold = (text) =>
    text
      .normalize("NFD")
      .replaceAll(/\p{Mn}/gu, "")
      .toLowerCase();

  // ---------- The made-up university ----------

  const SHAPES = {
    strict: [0.2, 0.18, 0.16, 0.13, 0.1, 0.08, 0.06, 0.04, 0.03, 0.01, 0.01],
    regular: [0.06, 0.07, 0.09, 0.12, 0.15, 0.16, 0.13, 0.1, 0.07, 0.03, 0.02],
    bimodal: [0.07, 0.05, 0.07, 0.11, 0.07, 0.06, 0.09, 0.13, 0.17, 0.12, 0.06],
    balanced: [0.01, 0.01, 0.01, 0.03, 0.05, 0.08, 0.15, 0.25, 0.22, 0.13, 0.06],
    lenient: [0.01, 0.005, 0.005, 0.01, 0.01, 0.02, 0.05, 0.12, 0.26, 0.31, 0.2],
  };

  // Means of consecutive semesters, the last one being 2026.1, the latest closed semester.
  function semesters(means) {
    return means.map((mean, index) => {
      const back = means.length - 1 - index;
      const half = 2026 * 2 - back;
      return { semester: `${Math.floor(half / 2)}.${(half % 2) + 1}`, mean };
    });
  }
  // "2012.2 1.7, 2015.1 3.1": the semesters a teacher taught, which can skip some.
  const taught = (text) =>
    text.split(", ").map((pair) => {
      const [semester, mean] = pair.split(" ");
      return { semester, mean: Number(mean) };
    });

  const EXACT = "Departamento de Ciências Exatas";
  const TECH = "Departamento de Tecnologia";
  const HUMAN = "Departamento de Ciências Humanas e Filosofia";
  const LETTERS = "Departamento de Letras e Artes";

  // Current and past disciplines take their code and name from the sample student.
  const DISCIPLINES = {
    d1: {
      department: EXACT,
      mean: 5.7,
      outcomes: [633, 301, 145],
      shape: "bimodal",
      history: [4.8, 5.1, 4.9, 5.3, 6.4, 6.6, 6.1, 5.9, 5.6, 5.4, 5.5, 6.1, 5.6, 5.4, 5.9, 5.8],
    },
    d2: {
      department: EXACT,
      mean: 3.4,
      outcomes: [2477, 3743, 648],
      shape: "strict",
      history: [
        4.0, 3.5, 3.1, 2.9, 2.5, 3.1, 3.5, 3.3, 3.0, 3.5, 3.9, 3.8, 3.3, 3.5, 4.7, 4.1, 3.5, 2.9,
        3.3, 3.1, 4.9, 5.2, 4.8, 4.6, 4.6, 4.1, 3.5, 2.6, 3.2, 3.5, 2.9,
      ],
    },
    d3: {
      department: "Departamento de Física",
      mean: 4.6,
      outcomes: [1628, 1402, 382],
      shape: "regular",
      history: [4.1, 4.4, 5.6, 5.2, 4.9, 4.3, 4.5, 4.7, 4.2, 4.6],
    },
    d4: {
      department: EXACT,
      mean: 7.1,
      outcomes: [611, 88, 43],
      shape: "balanced",
      history: [6.8, 7.4, 7.0, 7.3, 7.1],
    },
    d5: {
      department: EXACT,
      mean: 6.8,
      outcomes: [44, 9, 5],
      shape: "balanced",
      history: [6.5, 7.1],
    },
    p1: {
      department: EXACT,
      mean: 5.2,
      outcomes: [1190, 760, 260],
      shape: "regular",
      history: [4.4, 4.9, 5.1, 5.4, 5.2, 5.5, 5.6],
    },
    p2: {
      department: TECH,
      mean: 4.9,
      outcomes: [700, 440, 170],
      shape: "regular",
      history: [5.3, 5.0, 4.6, 4.8, 4.9],
    },
    p3: {
      department: LETTERS,
      mean: 8.9,
      outcomes: [618, 8, 14],
      shape: "lenient",
      history: [8.6, 8.8, 9.1, 9.0, 8.9, 9.2, 8.8],
    },
    x1: {
      code: "EXA702",
      name: "Álgebra Vetorial e Geometria Analítica",
      department: EXACT,
      mean: 2.6,
      outcomes: [1105, 2480, 535],
      shape: "strict",
      history: [3.0, 2.7, 2.4, 2.9, 2.6, 2.2, 2.5],
    },
    x2: {
      code: "EXA703",
      name: "Álgebra Linear",
      department: EXACT,
      mean: 3.9,
      outcomes: [1290, 1322, 278],
      shape: "regular",
      history: [3.6, 3.8, 4.4, 4.1, 3.7],
    },
    x3: {
      code: "TEC498",
      name: "MI — Programação",
      department: TECH,
      mean: 6.3,
      outcomes: [702, 178, 78],
      shape: "balanced",
      history: [4.9, 5.2, 5.6, 5.9, 6.2, 6.4, 6.7],
    },
    x4: {
      code: "HUM412",
      name: "Ética em Computação",
      department: HUMAN,
      mean: 7.2,
      outcomes: [171, 12, 7],
      shape: "balanced",
      history: [7.5, 7.1, 6.8, 7.0, 7.3],
    },
    x5: {
      code: "EXA813",
      name: "Estruturas Discretas",
      department: EXACT,
      mean: 4.8,
      outcomes: [655, 440, 145],
      shape: "regular",
      history: [4.8, 5.1, 4.7, 4.3, 4.8],
    },
    x6: {
      code: "EXA441",
      name: "Orientação à Pesquisa",
      department: EXACT,
      mean: 7.3,
      outcomes: [7, 0, 1],
      history: [7.3],
    },
    x7: {
      code: "CHF102",
      name: "História do Brasil",
      department: HUMAN,
      mean: 9.0,
      outcomes: [1469, 21, 40],
      shape: "lenient",
      history: [8.8, 9.0, 8.9, 9.1, 9.2],
    },
    x8: {
      code: "LET101",
      name: "Oficina de Leitura e Produção de Textos",
      department: LETTERS,
      mean: 8.2,
      outcomes: [1890, 74, 80],
      shape: "lenient",
      history: [8.0, 8.4, 8.1, 8.2, 8.3],
    },
    x9: {
      code: "EXA198",
      name: "Cálculo Diferencial",
      department: EXACT,
      mean: 3.1,
      outcomes: [112, 228, 36],
      shape: "strict",
      history: [3.4, 2.8, 3.0, 3.2],
    },
    x10: {
      code: "TEC502",
      name: "MI — Concorrência e Conectividade",
      department: TECH,
      mean: 5.9,
      outcomes: [430, 131, 51],
      shape: "regular",
      history: [4.9, 5.3, 5.8, 6.1, 6.3],
    },
    x11: {
      code: "TEC900",
      name: "Tópicos Especiais em Computação",
      mean: 8.0,
      outcomes: [3, 0, 0],
      history: [],
    },
  };

  const TEACHERS = {
    t1: {
      name: "Camila Ribeiro",
      mean: 6.0,
      outcomes: [980, 320, 120],
      shape: "balanced",
      last: "2026.1",
      history: [5.4, 5.8, 6.2, 6.4, 6.0, 5.9, 6.1],
    },
    t2: {
      name: "Adriana Matos",
      mean: 5.8,
      outcomes: [566, 246, 80],
      shape: "bimodal",
      last: "2026.1",
      history: [5.2, 6.0, 6.3, 6.1, 5.8, 5.9],
    },
    t3: {
      name: "João Nascimento",
      mean: 4.6,
      outcomes: [612, 540, 131],
      shape: "regular",
      last: "2026.1",
      history: [4.9, 4.3, 4.5, 4.7, 4.2, 4.6],
    },
    t4: {
      name: "Rafael Almeida",
      mean: 7.4,
      outcomes: [498, 52, 31],
      shape: "balanced",
      last: "2026.1",
      history: [6.8, 7.4, 7.6, 7.3, 7.5],
    },
    t5: {
      name: "Laís Pinheiro",
      mean: 6.8,
      outcomes: [44, 9, 5],
      shape: "balanced",
      last: "2026.1",
      history: [6.5, 7.1],
    },
    t6: {
      name: "Laura Cerqueira",
      mean: 9.1,
      outcomes: [415, 5, 12],
      shape: "lenient",
      last: "2025.2",
      history: [8.8, 9.2, 9.0, 9.1, 9.3],
    },
    t7: {
      name: "Joana Siqueira Couto",
      mean: 2.9,
      outcomes: [402, 793, 140],
      shape: "strict",
      last: "2026.1",
      history: [4.2, 3.8, 3.1, 2.6, 2.3, 3.0],
    },
    t8: {
      name: "Alexandre Moura Falcão",
      mean: 3.0,
      outcomes: [166, 298, 48],
      shape: "strict",
      last: "2024.1",
      history: [3.2, 3.0, 2.8, 2.5, 2.9],
    },
    t9: {
      name: "Paulo Serra",
      mean: 5.1,
      outcomes: [356, 180, 70],
      shape: "regular",
      last: "2025.2",
      history: [5.3, 5.0, 5.2],
    },
    t10: {
      name: "Lidineia Barreiros",
      mean: 8.9,
      outcomes: [601, 6, 13],
      shape: "lenient",
      last: "2026.1",
      history: [8.8, 9.1, 8.7],
    },
    t11: {
      name: "Aline Bastos Freitas",
      mean: 8.2,
      outcomes: [176, 5, 7],
      shape: "lenient",
      last: "2026.1",
      history: [8.0, 8.4, 8.2],
    },
    t12: { name: "Marcos Tavares", mean: 7.3, outcomes: [7, 0, 1], history: [7.3] },
  };

  // Who taught what: teacher, mean in the discipline, grades counted, semesters taught.
  const TEACHING = {
    d1: [
      ["t1", 5.9, 612, "2022.2 5.4, 2023.2 6.1, 2024.2 5.6, 2025.2 5.9, 2026.1 5.8"],
      ["t9", 5.1, 240, "2021.1 5.3, 2022.1 5.0, 2023.1 5.0"],
    ],
    d2: [
      ["t7", 2.9, 324, "2012.2 1.7, 2015.1 3.1, 2020.2 3.6, 2024.2 2.5, 2025.2 3.1, 2026.1 3.0"],
      ["t2", 5.9, 428, "2016.1 5.2, 2018.2 6.0, 2020.1 6.3, 2022.2 6.1, 2024.1 5.8, 2025.1 5.9"],
      ["t8", 3.0, 512, "2014.1 3.2, 2017.2 3.0, 2020.2 2.8, 2022.1 2.5, 2024.1 2.9"],
    ],
    d3: [
      ["t3", 4.6, 903, "2022.1 4.9, 2023.1 4.3, 2024.1 4.5, 2025.1 4.7, 2026.1 4.6"],
      ["t8", 2.4, 118, "2021.2 2.4"],
    ],
    d4: [["t4", 7.4, 402, "2024.1 6.8, 2024.2 7.4, 2025.1 7.6, 2025.2 7.3, 2026.1 7.5"]],
    d5: [["t5", 6.8, 58, "2025.2 6.5, 2026.1 7.1"]],
    p1: [["t1", 6.1, 808, "2023.1 5.8, 2024.1 6.4, 2025.1 6.0, 2026.1 6.1"]],
    p2: [["t9", 5.1, 366, "2024.2 5.0, 2025.2 5.2"]],
    p3: [["t10", 8.9, 620, "2025.1 8.8, 2025.2 9.1, 2026.1 8.7"]],
    x1: [
      ["t7", 2.3, 640, "2023.1 2.9, 2024.1 2.6, 2025.1 2.2, 2026.1 2.3"],
      ["t2", 4.7, 210, "2022.1 4.9, 2023.2 4.5"],
    ],
    x2: [["t7", 3.9, 284, "2022.2 3.6, 2023.2 4.1"]],
    x3: [["t4", 7.2, 179, "2024.2 7.0, 2025.2 7.4"]],
    x4: [["t11", 7.6, 60, "2025.1 7.6"]],
    x5: [["t3", 4.8, 380, "2024.2 4.8, 2025.2 4.9"]],
    x6: [["t12", 7.3, 8, "2024.2 7.3", null]],
    x7: [["t6", 9.1, 432, "2023.2 8.8, 2024.2 9.2, 2025.2 9.3"]],
    x8: [["t11", 8.4, 128, "2025.1 8.0, 2025.2 8.4, 2026.1 8.6"]],
    x9: [["t7", 2.8, 87, "2023.2 2.8"]],
    x10: [["t9", 5.6, 90, "2025.1 5.4, 2025.2 5.8"]],
    x11: [],
  };

  const outcomes = ([approved, failed, quit]) => ({
    approved,
    failed,
    quit,
    students: approved + failed + quit,
  });

  function buildDiscipline(sample, id) {
    const { outcomes: results, shape, history, ...stats } = DISCIPLINES[id];
    const own = sample.discipline(id);
    return {
      id,
      ...stats,
      code: stats.code ?? own.code,
      name: stats.name ?? own.name,
      ...outcomes(results),
      history: semesters(history),
      distribution: SHAPES[shape] ?? [],
      myGrade: own?.average ?? null,
      teachers: TEACHING[id].map(([teacher, mean, samples, history_, last]) => ({
        id: teacher,
        name: TEACHERS[teacher].name,
        mean,
        samples,
        history: taught(history_),
        last: last === null ? null : taught(history_).at(-1).semester,
      })),
    };
  }

  function buildTeacher(disciplines, id) {
    const { outcomes: results, shape, history, ...stats } = TEACHERS[id];
    return {
      id,
      ...stats,
      ...outcomes(results),
      history: semesters(history),
      distribution: SHAPES[shape] ?? [],
      disciplines: Object.values(disciplines).flatMap((discipline) =>
        discipline.teachers
          .filter((teacher) => teacher.id === id)
          .map(({ mean, samples }) => ({ ...discipline, mean, samples })),
      ),
    };
  }

  const PULSE = [
    {
      kind: "brutal",
      metric: 3.4,
      title: "Cálculo Diferencial II",
      subtitle: "54% reprovam · 6.868 alunos",
      ref: "discipline:d2",
    },
    {
      kind: "kind",
      metric: 9.1,
      title: "Laura Cerqueira",
      subtitle: "96% aprovados · História do Brasil",
      ref: "teacher:t6",
    },
    {
      kind: "trend",
      metric: -1.7,
      title: "Cálculo II · últimos 6 sem.",
      subtitle: "de 4,6 (2023.1) para 2,9 (2026.1)",
      ref: "discipline:d2",
    },
    {
      kind: "rising",
      metric: 1.8,
      title: "MI — Programação",
      subtitle: "última década · +38% aprovação",
      ref: "discipline:x3",
    },
    {
      kind: "surprise",
      metric: 5.9,
      title: "Adriana Matos no Cálculo II",
      subtitle: "média 5,9 onde a disciplina é 3,4",
      ref: "teacher:t2",
    },
    {
      kind: "gap",
      metric: 3.0,
      title: "Cálculo Diferencial II",
      subtitle: "de 2,9 a 5,9 entre os professores",
      ref: "discipline:d2",
    },
    {
      kind: "signature",
      metric: 5.7,
      title: "Algoritmos e Programação II",
      subtitle: "dois picos, no 3 e no 8",
      ref: "discipline:d1",
    },
  ];

  // [entity id, change since the first semester, or the distance between teachers]
  const RANKINGS = {
    brutal: [["x1"], ["t7"], ["t8"], ["x9"], ["d2"], ["x2"], ["d3"], ["t3"], ["x5"], ["p2"]],
    kind: [["t6"], ["x7"], ["p3"], ["t10"], ["x8"], ["t11"], ["t4"], ["t12"], ["x4"]],
    rising: [
      ["x3", 1.8],
      ["x10", 1.4],
      ["p1", 1.2],
      ["d1", 1.0],
      ["t1", 0.7],
    ],
    gap: [
      ["d2", 3.0],
      ["x1", 2.4],
      ["d3", 2.2],
      ["d1", 0.8],
    ],
  };

  const kindOf = (id) => (id.startsWith("t") ? "teacher" : "discipline");

  function buildData(app) {
    const { sample } = app;
    const disciplines = Object.fromEntries(
      Object.keys(DISCIPLINES).map((id) => [id, buildDiscipline(sample, id)]),
    );
    const teachers = Object.fromEntries(
      Object.keys(TEACHERS).map((id) => [id, buildTeacher(disciplines, id)]),
    );
    return {
      disciplines,
      teachers,
      mine: sample.disciplines.map(({ id }) => id),
      facts: PULSE,
      rankings: { ...RANKINGS },
      totals: { students: 42_318, means: 3912 },
      index: [...Object.values(disciplines), ...Object.values(teachers)],
      phases: {},
      expanded: [],
      query: "",
      searching: false,
      fact: 0,
    };
  }

  // Other features may name a teacher by the discipline they teach: "d1" is the teacher of d1.
  function teacherId(app, arg) {
    const { teachers, disciplines } = app.data.paradoxo;
    if (teachers[arg]) return arg;
    const name = app.sample.discipline(arg)?.teacher;
    return (
      Object.values(teachers).find((teacher) => teacher.name === name)?.id ??
      disciplines[arg]?.teachers[0]?.id ??
      arg
    );
  }

  // ---------- Loading ----------

  const LOAD_MS = 850;

  function load(app, key) {
    const { phases } = app.data.paradoxo;
    phases[key] = app.frozen ? "ready" : "loading";
    app.after(LOAD_MS, () => {
      const outcome = key === "overview" ? "paradoxo.load-error" : "paradoxo.detail-error";
      phases[key] = app.offline || app.outcome === outcome ? "error" : "ready";
    });
  }

  // Pages fetch when they appear, and the prototype has no such hook: the first time a page is
  // drawn it asks for its data.
  function phaseOf(app, key) {
    const { phases } = app.data.paradoxo;
    if (!phases[key]) load(app, key);
    return phases[key];
  }

  // An id the server does not know ends in the same failure as a lost connection.
  function detailPhase(app, id) {
    const phase = phaseOf(app, id);
    return phase === "ready" && !entity(app, id) ? "error" : phase;
  }

  const PULSE_MS = 4600;

  // While the home is on screen the hero moves to its next fact.
  function rotatePulse(app) {
    const data = app.data.paradoxo;
    if (data.rotating || app.frozen || data.facts.length < 2) return;
    data.rotating = true;
    app.after(PULSE_MS, () => {
      data.rotating = false;
      if (app.current.name === "paradoxo" && !document.body.classList.contains("paused"))
        data.fact = (data.fact + 1) % data.facts.length;
    });
  }

  function search(app) {
    const { index, query } = app.data.paradoxo;
    const terms = fold(query).split(" ").filter(Boolean);
    const matches = index.filter(({ code = "", name }) =>
      terms.every((term) => fold(`${code} ${name}`).includes(term)),
    );
    return {
      disciplines: matches.filter(({ code }) => code).slice(0, 10),
      teachers: matches.filter(({ code }) => !code).slice(0, 12),
    };
  }

  // ---------- Pieces both platforms draw the same way ----------

  const open = (id) => `go:paradoxo.${kindOf(id)}:${id}`;
  const entity = (app, id) =>
    app.data.paradoxo.disciplines[id] ?? app.data.paradoxo.teachers[id] ?? null;

  const tile = (mean, size) =>
    `<i class="px-tile" style="--tone:${toneOf(mean)};width:${size}px;height:${size}px;border-radius:${size * 0.28}px;font-size:${size * 0.4}px">${format.grade(mean)}</i>`;

  const chip = (mean) =>
    `<span class="px-chip" style="--tone:${toneOf(mean)}"><i></i>${tierOf(mean).label}</span>`;

  const shapeChip = (distribution, tone) =>
    `<span class="px-shape" style="--tone:${tone}">${shapeOf(distribution)}</span>`;

  function outcomesBar({ approved, failed, quit }) {
    const parts = [
      [approved, "var(--px-generous)", "aprovados"],
      [failed, "var(--px-strict)", "reprovados"],
      [quit, "var(--px-quit)", "abandonos"],
    ];
    return `<div class="px-outcomes"><div>${each(parts, ([value, color]) => when(value, `<i style="flex:${value};background:${color}"></i>`))}</div>
      <dl>${each(parts, ([value, color, label]) => `<div><dt><i style="background:${color}"></i>${count(value)}</dt><dd>${label}</dd></div>`)}</dl></div>`;
  }

  function sparkline(values, { width, height, stroke, dot, color }) {
    const low = Math.min(...values);
    const span = Math.max(Math.max(...values) - low, 0.1);
    const pad = dot ? 0 : stroke;
    const x = (i) => pad + (i / (values.length - 1)) * (width - pad * 2);
    const y = (value) => height - pad - ((value - low) / span) * (height - pad * 2);
    const points = values.map((value, i) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
    return `<svg class="px-spark" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="color:${color}"><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>${when(dot, `<circle cx="${width}" cy="${y(values.at(-1)).toFixed(1)}" r="3" fill="currentColor"/>`)}</svg>`;
  }

  const donut = (mean, students) =>
    `<div class="px-donut" style="--tone:${toneOf(mean)};--share:${mean * 10}"><svg viewBox="0 0 185 185" fill="none" stroke-width="13"><circle cx="92.5" cy="92.5" r="86"/><circle cx="92.5" cy="92.5" r="86" pathLength="100" transform="rotate(-90 92.5 92.5)"/></svg><b>${format.grade(mean)}</b><small>${count(students)} alunos</small></div>`;

  // Long series label every sixth, third or second semester, and always the last one.
  const labelEvery = (length) => (length > 16 ? 6 : length > 8 ? 3 : length > 4 ? 2 : 1);
  const isLabelled = (history, i) =>
    i % labelEvery(history.length) === 0 || i === history.length - 1;

  const polyline = (points) =>
    `<polyline class="px-line" points="${points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}"/>`;

  // The histogram's bars; the one the student's own grade falls in is solid.
  const bars = (distribution, grade) =>
    each(
      distribution,
      (share, bucket) =>
        `<i class="${grade != null && bucket === Math.round(grade) ? "mine" : ""}" style="height:${(share / Math.max(...distribution)) * 100}%"></i>`,
    );

  const PULSE_LABEL = {
    brutal: ["Mais rigoroso agora", "rose", "var(--px-strict)"],
    kind: ["Mais generoso agora", "fresh", "var(--px-generous)"],
    trend: ["Em queda livre", "sun", "var(--px-demanding)"],
    rising: ["Em ascensão", "cool", "var(--px-fair)"],
    surprise: ["Índice de surpresa", "sun", "var(--amber)"],
    gap: ["Maior disparidade", "rose", "var(--px-contrast)"],
    signature: ["Assinatura rara", "rose", "var(--px-contrast)"],
  };

  function pulseHero(app) {
    const { facts, fact: index } = app.data.paradoxo;
    const fact = facts[index];
    if (!fact) return "";
    rotatePulse(app);
    const [label, mesh, tone] = PULSE_LABEL[fact.kind];
    const chevron = app.ios
      ? sf("chevron.right", 10, { weight: "bold" })
      : md("Filled.ChevronRight", 16);
    return `<div class="px-pulse press scale-in" style="--delay:.1s;--tone:${tone}" role="button" tabindex="0" data-act="go:paradoxo.${fact.ref}">
      ${ui.mesh(mesh)}<i class="px-veil"></i>
      <header><i></i><span>${label}</span><nav>${each(facts, (_, i) => `<i class="${i === index ? "on" : ""}" data-act="paradoxo.fact:${i}"></i>`)}</nav></header>
      <div class="px-fact" data-key="${fact.kind}"><p><b>${metric(fact)}</b><strong class="clamp-3">${esc(fact.title)}</strong></p>
        <footer><span>${esc(fact.subtitle)}</span><em>Explorar${chevron}</em></footer></div></div>`;
  }

  const EXPLORE = {
    brutal: ["Mais rigorosos", "menores médias", "bolt.fill", "Filled.Bolt", "var(--px-strict)"],
    kind: [
      "Mais generosos",
      "maiores médias",
      "sun.max.fill",
      "Filled.WbSunny",
      "var(--px-generous)",
    ],
    rising: [
      "Em ascensão",
      "subindo há anos",
      "chart.line.uptrend.xyaxis",
      "Filled.TrendingUp",
      "var(--px-fair)",
    ],
    gap: [
      "Contraste",
      "maior disparidade",
      "circle.righthalf.filled",
      "Filled.Contrast",
      "var(--px-contrast)",
    ],
  };
  const exploreIcon = (app, kind, size) => {
    const [, , ios, android, tone] = EXPLORE[kind];
    return `<i class="px-badge" style="--tone:${tone}">${ui.icon(app, { ios, android }, size, { weight: "semibold" })}</i>`;
  };

  const exploreGrid = (app) =>
    `<div class="px-grid">${each(
      Object.entries(EXPLORE),
      ([kind, [title, subtitle, , , tone]]) =>
        `<button class="press" style="--tone:${tone}" data-act="paradoxo.explore:${kind}">${exploreIcon(app, kind, app.ios ? 16 : 20)}<strong>${title}</strong><small>${subtitle}</small></button>`,
    )}</div>`;

  const topPercent = ({ myGrade, distribution }) =>
    myGrade == null || !distribution.length ? null : 100 - percentile(myGrade, distribution);

  // ---------- iOS ----------

  const iosChevron = () => sf("chevron.right", 12, { weight: "semibold", className: "px-go" });
  const dot = "<u>·</u>";

  const iosRow = ({ mean, title, subtitle, act, accessory = "" }) =>
    `<button class="px-row" data-act="${act}">${tile(mean, 46)}<div><strong>${esc(title)}</strong><p>${subtitle}</p></div>${accessory}${iosChevron()}</button>`;

  const iosSection = (title, note) =>
    `<h2 class="px-section">${title}${when(note, `<small>${note}</small>`)}</h2>`;

  const iosMine = (app) =>
    each(app.data.paradoxo.mine, (id) => {
      const item = entity(app, id);
      const top = topPercent(item);
      return iosRow({
        mean: item.mean,
        title: item.name,
        subtitle: `${count(item.students)} médias${when(top != null, `${dot}<b class="good">top ${top}%</b>`)}`,
        act: open(id),
        accessory: sparkline(
          item.history.slice(-6).map(({ mean }) => mean),
          { width: 40, height: 16, stroke: 1.75, dot: true, color: "var(--ink4)" },
        ),
      });
    });

  const iosIndexRow = ({ id, code, name, mean, students }) =>
    iosRow({
      mean,
      title: name,
      subtitle: code
        ? `<span>${code}</span>${dot}${count(students)} médias`
        : `${count(students)} alunos${dot}<b style="color:${toneOf(mean)}">${tierOf(mean).label}</b>`,
      act: open(id),
    });

  function iosResults(app) {
    const { disciplines, teachers } = search(app);
    const group = (title, entries) =>
      when(
        entries.length,
        `<section><h3>${title}</h3><div class="px-card">${each(entries, iosIndexRow)}</div></section>`,
      );
    if (!disciplines.length && !teachers.length)
      return `<div class="px-nothing"><i>${sf("magnifyingglass", 20)}</i><p>Nenhum resultado para “${esc(app.data.paradoxo.query)}”</p></div>`;
    return `<div class="px-results">${group("Disciplinas", disciplines)}${group("Professores", teachers)}</div>`;
  }

  const iosFailure = (action) =>
    `<div class="px-failure"><i>${sf("wifi.exclamationmark", 22)}</i><p>Não deu para carregar</p><button data-act="${action}">Tentar novamente</button></div>`;
  const iosLoading = (app) => `<div class="px-loading">${ui.activity(app, 37)}</div>`;

  function iosHome(app) {
    const { mine, totals } = app.data.paradoxo;
    return `<div class="px-intro fade-up" style="--delay:.02s"><b>Pulso da universidade</b><p>As médias reais de cada matéria e professor, semestre a semestre.</p></div>
      ${pulseHero(app)}
      <section class="fade-up" style="--delay:.2s">${iosSection("Explorar")}${exploreGrid(app)}</section>
      ${when(mine.length, `<section class="fade-up" style="--delay:.28s">${iosSection("Suas disciplinas", "Médias históricas do que você cursa")}<div class="px-card">${iosMine(app)}</div></section>`)}
      ${when(totals.students, `<p class="px-footer fade-up" style="--delay:.36s">${count(totals.students)} alunos · ${count(totals.means)} médias somadas</p>`)}`;
  }

  function iosParadoxo(app) {
    const phase = phaseOf(app, "overview");
    const { query, searching } = app.data.paradoxo;
    const active = searching || query.trim();
    const content = query.trim()
      ? iosResults(app)
      : phase === "ready"
        ? iosHome(app)
        : phase === "error"
          ? iosFailure("paradoxo.retry:overview")
          : iosLoading(app);
    const field = ui.searchField(app, {
      value: query,
      placeholder: "Buscar matéria ou professor",
      bind: "paradoxo.query",
      submit: "none",
      clear: "paradoxo.clearSearch",
    });
    return ui.page(app, {
      className: "px-page",
      title: "Paradoxo",
      large: true,
      back: true,
      refresh: true,
      backdrop: `<div class="px-ambient">${ui.mesh("cool", { intensity: 0.5 })}</div>`,
      body: `<div class="px-find${active ? " active" : ""}">${field}<button class="glass" data-act="paradoxo.closeSearch" aria-label="Fechar">${sf("xmark", 15, { weight: "semibold" })}</button></div><div class="px-home">${content}</div>`,
    });
  }

  function iosExplore(app, kind = "brutal") {
    const [title, subtitle] = EXPLORE[kind];
    const rows = each(app.data.paradoxo.rankings[kind], ([id, delta]) => {
      const { code, name, mean, students } = entity(app, id);
      return iosRow({
        mean,
        title: name,
        subtitle: `${when(code, `<span>${code}</span>${dot}`)}${count(students)} alunos${when(delta, `${dot}<b class="good">${signed(delta ?? 0)}</b>`)}`,
        act: open(id),
      });
    });
    return ui.page(app, {
      className: "px-page",
      title,
      large: true,
      back: true,
      body: `<div class="px-home"><p class="px-lead fade-up" style="--delay:.02s">${exploreIcon(app, kind, 15)}${subtitle}</p><div class="px-card fade-up" style="--delay:.1s">${rows}</div></div>`,
    });
  }

  // Swift Charts: one band per semester, the scale on the right, peak and trough marked.
  function iosHistory(history, tone, { width = 338, height = 178 } = {}) {
    if (!history.length) return `<svg class="px-chart" viewBox="0 0 ${width} ${height}"></svg>`;
    const plot = { width: width - 18, height: height - 19 };
    const y = (mean) => 2 + (1 - mean / 10) * (plot.height - 2);
    const points = history.map(({ semester, mean }, i) => ({
      semester,
      mean,
      x: ((i + 0.5) / history.length) * plot.width,
      y: y(mean),
    }));
    const extremes = [best(points), worst(points)];
    const marked = history.length <= 20 ? points : extremes;
    const labelled = (point) => history.length <= 12 || extremes.includes(point);
    return `<svg class="px-chart" viewBox="0 0 ${width} ${height}" style="--tone:${tone}">
      ${each([0, 5, 10], (tick) => `<path class="px-gridline" d="M0 ${y(tick)}H${plot.width}"/><text class="px-tick" x="${plot.width + 5}" y="${y(tick) + 3.5}">${tick}</text>`)}
      ${polyline(points)}
      ${each(marked, (point) => `<circle cx="${point.x}" cy="${point.y}" r="4"/>${when(labelled(point), `<text class="px-value${extremes.includes(point) ? " extreme" : ""}" x="${point.x}" y="${point.y - 9}">${format.grade(point.mean)}</text>`)}`)}
      ${each(points, (point, i) => when(isLabelled(history, i), `<text class="px-semester" x="${Math.max(point.x, 15)}" y="${height - 4}">${point.semester}</text>`))}</svg>`;
  }

  function iosDistribution(distribution, tone, { grade = null, height = 140 } = {}) {
    const rule = `calc(var(--slot) / 2 + ${(grade ?? 0) / 10} * (100% - var(--slot)))`;
    return `<div class="px-dist" style="--tone:${tone};height:${height}px"><div class="px-bars${grade == null ? "" : " ruled"}"><div>${bars(distribution, grade)}</div>${when(grade != null, `<s style="left:${rule}"></s><b style="left:clamp(44px, ${rule}, 100% - 44px)">sua nota ${format.grade(grade)}</b>`)}</div>
      <ol>${each(distribution, (_, bucket) => `<li>${bucket % 2 ? "" : bucket}</li>`)}</ol></div>`;
  }

  const iosInsight = (icon, tone, text) =>
    `<div class="px-insight"><i style="--tone:${tone}">${sf(icon, 14, { weight: "semibold" })}</i><p>${text}</p></div>`;

  const iosMini = (icon, tone, label, { mean, semester }) =>
    `<div><i style="--tone:${tone}">${sf(icon, 12, { weight: "bold" })}</i><p><small>${label}</small><b>${format.grade(mean)} · ${semester}</b></p></div>`;

  function iosTeacherCard(app, discipline, teacher) {
    const expandable = teacher.history.length > 1;
    const expanded = expandable && isExpanded(app, discipline.id, teacher.id);
    const page = open(teacher.id);
    return `<div class="px-card px-teacher${expanded ? " expanded" : ""}"><div class="px-row" role="button" tabindex="0" data-act="${expandable ? `paradoxo.expand:${discipline.id}/${teacher.id}` : page}">${tile(teacher.mean, 46)}<div><strong>${esc(teacher.name)}</strong><p>${count(teacher.samples)} médias · ${teacher.last ?? "—"}</p></div><button data-act="${page}" aria-label="${esc(teacher.name)}">${sf("chevron.right", 12, { weight: "semibold" })}</button>${when(expandable, sf("chevron.down", 12, { weight: "semibold", className: "px-expand" }))}</div>
      ${when(expandable, `<div class="px-drawer"><div>${iosHistory(teacher.history, toneOf(teacher.mean), { width: 346, height: 130 })}</div></div>`)}</div>`;
  }

  function iosInsights({ history, teachers }) {
    const gap = spread(teachers);
    return `<section class="fade-up" style="--delay:.22s">${iosSection("Curiosidades")}<div class="px-card">
      ${iosInsight("arrow.up", "var(--px-generous)", `Melhor momento em ${best(history).semester} — média chegou a ${format.grade(best(history).mean)}`)}
      ${iosInsight("arrow.down", "var(--px-strict)", `Pior semestre foi ${worst(history).semester}, com média ${format.grade(worst(history).mean)}`)}
      ${when(gap > 1.5, iosInsight("circle.righthalf.filled", "var(--px-contrast)", `Disparidade de ${format.grade(gap)} pontos entre o professor mais rigoroso e o mais generoso`))}</div></section>`;
  }

  function iosDisciplineBody(app, item) {
    const tone = toneOf(item.mean);
    const { history, distribution, myGrade, teachers } = item;
    const top = topPercent(item);
    return `<div class="px-detail" style="--tone:${tone}">
      <div class="px-hero scale-in" style="--delay:.02s"><header><b>${item.code}</b>${when(item.department, `<span>${esc(item.department)}</span>`)}</header><h1>${esc(item.name)}</h1><p class="px-mean"><b>${format.grade(item.mean)}</b><span>/10</span>${chip(item.mean)}</p><small>Calculado com ${count(item.students)} alunos avaliados</small>${outcomesBar(item)}</div>
      <div class="px-card px-pad fade-up" style="--delay:.1s"><h3>Média por semestre</h3>${iosHistory(history, tone)}${history.length ? `<div class="px-minis">${iosMini("arrow.up", "var(--px-generous)", "Melhor", best(history))}${iosMini("arrow.down", "var(--px-strict)", "Pior", worst(history))}</div>` : ""}</div>
      ${distribution.length ? `<div class="px-card px-pad fade-up" style="--delay:.16s"><h3>Distribuição das notas${shapeChip(distribution, tone)}</h3>${iosDistribution(distribution, tone, { grade: myGrade })}${when(top != null, `<p class="px-caption">Você está no top ${top}% da turma</p>`)}</div>` : ""}
      ${history.length ? iosInsights(item) : ""}
      ${when(teachers.length, `<section class="fade-up" style="--delay:.28s">${iosSection("Professores", "Média de cada um nesta disciplina")}<div class="px-stack">${each(teachers, (teacher) => iosTeacherCard(app, item, teacher))}</div></section>`)}</div>`;
  }

  const iosStat = (label, value, tone, extra = "") =>
    `<div class="px-card"><small>${label}</small><b style="color:${tone}">${value}</b>${extra}</div>`;

  function iosTeacherBody(app, item) {
    const tone = toneOf(item.mean);
    const means = item.history.map(({ mean }) => mean);
    const steady = consistency(means);
    const most = item.disciplines.reduce((a, b) => (b.samples > a.samples ? b : a));
    return `<div class="px-detail" style="--tone:${tone}">
      <div class="px-card px-person scale-in" style="--delay:.02s">${donut(item.mean, item.students)}<h1>${esc(item.name)}</h1>${chip(item.mean)}</div>
      <div class="px-stats fade-up" style="--delay:.1s">${iosStat("Aprovação", `${approval(item)}%`, approval(item) >= 60 ? "var(--px-generous)" : "var(--px-strict)")}${when(steady != null, iosStat("Consistência", `${steady}%`, "var(--teal)", means.length > 1 ? sparkline(means, { width: 54, height: 14, stroke: 1.75, dot: true, color: "var(--teal)" }) : ""))}${when(item.last, iosStat("Último sem.", item.last, "var(--ink2)"))}</div>
      <div class="px-card px-pad fade-up" style="--delay:.16s"><h3>Resultados dos alunos</h3>${outcomesBar(item)}</div>
      <div class="px-card fade-up" style="--delay:.22s">${iosInsight("star.fill", tone, `Mais leciona ${esc(most.name)} — ${count(most.samples)} alunos avaliados`)}</div>
      ${item.distribution.length ? `<div class="px-card px-pad fade-up" style="--delay:.28s"><h3>Assinatura de notas${shapeChip(item.distribution, tone)}</h3>${iosDistribution(item.distribution, tone, { height: 120 })}<p class="px-caption small">Como as notas se espalham entre ${count(item.students)} alunos</p></div>` : ""}
      <section class="fade-up" style="--delay:.34s">${iosSection("Disciplinas", "Média nas matérias que leciona")}<div class="px-card">${each(item.disciplines, ({ id, code, name, mean, samples }) => iosRow({ mean, title: name, subtitle: `<span>${code}</span>${dot}${count(samples)} médias`, act: open(id) }))}</div></section></div>`;
  }

  // The bar carries the name the previous row had until the page loads. A discipline then shows
  // its code.
  function iosDetail(app, id, body) {
    const item = entity(app, id);
    const phase = detailPhase(app, id);
    const ready = phase === "ready";
    return ui.page(app, {
      className: "px-page",
      title: ready ? (item.code ?? item.name) : (item?.name ?? ""),
      back: true,
      backdrop: when(
        ready,
        item && `<div class="px-wash" style="--tone:${toneOf(item.mean)}"></div>`,
      ),
      body: ready
        ? body(app, item)
        : phase === "error"
          ? iosFailure(`paradoxo.retry:${id}`)
          : iosLoading(app),
    });
  }

  // ---------- Android ----------

  const androidRow = ({ mean, title, subtitle, act, trailing = "", size = 44, lead = "" }) =>
    `<button class="px-row" data-act="${act}">${lead}${tile(mean, size)}<div><strong>${esc(title)}</strong><p>${subtitle}</p></div>${trailing}${md("Filled.ChevronRight", 18, { className: "px-go" })}</button>`;

  const androidIndexRow = ({ id, code, name, mean, students }) =>
    androidRow({
      mean,
      title: name,
      subtitle: code
        ? `${code} · ${count(students)} médias`
        : `${count(students)} alunos · <b style="color:${toneOf(mean)}">${tierOf(mean).label}</b>`,
      act: open(id),
    });

  const androidLoading = () =>
    `<div class="px-loading">${ui.spinner(40, { color: "var(--primary)", width: 4 })}</div>`;
  const androidFailure = (action) =>
    `<div class="px-failure"><p>Não deu para carregar</p><button data-act="${action}">Tentar novamente</button></div>`;

  const androidMine = (app) =>
    each(app.data.paradoxo.mine, (id) => {
      const item = entity(app, id);
      const top = topPercent(item);
      const spark = item.history.slice(-6).map(({ mean }) => mean);
      return androidRow({
        mean: item.mean,
        title: item.name,
        subtitle: `${count(item.students)} médias${when(top != null, ` · <b class="good">top ${top}%</b>`)}`,
        act: open(id),
        size: 46,
        trailing: sparkline(spark, {
          width: 42,
          height: 18,
          stroke: 1.6,
          color: "var(--outline-variant)",
        }),
      });
    });

  function androidHome(app) {
    const phase = phaseOf(app, "overview");
    const { mine, totals } = app.data.paradoxo;
    const ready = phase === "ready";
    const { firstName } = app.sample.student;
    const header = `<div class="px-bar fade-up" style="--delay:.02s"><button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><b class="px-avatar">${firstName[0] ?? ""}</b></div>`;
    const body = `<div class="px-intro fade-up" style="--delay:.04s"><b>Pulso da universidade</b><h1>Paradoxo</h1><p>As médias reais de cada matéria e professor, semestre a semestre.</p></div>
      <div class="px-home"><button class="px-pill fade-up" style="--delay:.08s" data-act="paradoxo.openSearch">${md("Filled.Search", 20)}Buscar matéria ou professor</button>
      ${ready ? pulseHero(app) : phase === "error" ? androidFailure("paradoxo.retry:overview") : androidLoading()}
      <section class="fade-up" style="--delay:.2s"><h2 class="px-label">Explorar</h2>${exploreGrid(app)}</section>
      ${when(ready && mine.length, `<section class="fade-up" style="--delay:.26s"><h2 class="px-label">Suas disciplinas<small>Médias históricas do que você cursa</small></h2><div class="px-card">${androidMine(app)}</div></section>`)}
      ${when(ready && totals.students, `<p class="px-footer">${count(totals.students)} alunos · ${count(totals.means)} médias somadas</p>`)}</div>`;
    return ui.page(app, { header, body });
  }

  function androidSearch(app) {
    const { query, index } = app.data.paradoxo;
    const group = (title, entries) =>
      when(
        entries.length,
        `<section><h3>${title}</h3><div class="px-card">${each(entries, androidIndexRow)}</div></section>`,
      );
    const suggestions = () =>
      group("Sugestões", index.filter(({ code }) => code).slice(0, 3)) +
      group("Professores", index.filter(({ code }) => !code).slice(0, 4));
    const { disciplines, teachers } = search(app);
    const results = !query.trim()
      ? suggestions()
      : disciplines.length || teachers.length
        ? group(`Disciplinas · ${disciplines.length}`, disciplines) +
          group(`Professores · ${teachers.length}`, teachers)
        : `<div class="px-nothing"><i>${md("Filled.SearchOff", 24)}</i><p>Nenhum resultado para “${esc(query.trim())}”</p></div>`;
    const header = `<div class="px-search"><label>${md("Filled.Search", 18)}<input type="text" autocomplete="off" spellcheck="false" value="${esc(query)}" placeholder="Buscar matéria ou professor" data-bind="paradoxo.query" data-submit="none"></label><button data-act="paradoxo.closeSearch">Cancelar</button></div>`;
    return ui.page(app, { header, body: `<div class="px-results">${results}</div>` });
  }

  const androidParadoxo = (app) =>
    app.data.paradoxo.searching ? androidSearch(app) : androidHome(app);

  const androidDetailBar = (title) =>
    `<div class="px-bar"><button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>${esc(title)}</strong><span></span></div>`;

  // A category missing from the payload is a failure; one that came empty keeps the spinner.
  function androidExplore(app, kind = "brutal") {
    const phase = phaseOf(app, "overview");
    const [title, subtitle] = EXPLORE[kind];
    const ranking = app.data.paradoxo.rankings[kind];
    const rows = (entries) =>
      each(entries, ([id, delta], index) => {
        const { code, name, mean, students } = entity(app, id);
        return androidRow({
          mean,
          title: name,
          subtitle: `${when(code, `${code} · `)}${count(students)} alunos`,
          act: open(id),
          lead: `<em>${index + 1}</em>`,
          trailing: when(delta, `<b class="px-delta">${signed(delta ?? 0)}</b>`),
        });
      });
    const content =
      phase === "ready" && ranking?.length
        ? `<div class="px-card fade-up" style="--delay:.12s">${rows(ranking)}</div>`
        : phase === "error" || (phase === "ready" && !ranking)
          ? androidFailure("paradoxo.retry:overview")
          : androidLoading();
    return ui.page(app, {
      header: androidDetailBar(title),
      body: `<div class="px-lead fade-up" style="--delay:.04s">${exploreIcon(app, kind, 22)}<p><strong>${title}</strong>${subtitle}</p></div><div class="px-ranking">${content}</div>`,
    });
  }

  // Drawn on a canvas in the app: every point carries its value, alternating above and below.
  function androidHistory(history, tone, { width = 348, height = 172 } = {}) {
    const top = height * (20 / 172);
    const bottom = height * (156 / 172);
    const left = 16;
    const right = width - 26;
    const y = (mean) => bottom - (mean / 10) * (bottom - top);
    const clampText = (x, half) => Math.min(width - half, Math.max(half, x));
    const points = history.map(({ semester, mean }, i) => ({
      semester,
      mean,
      x:
        history.length === 1
          ? (left + right) / 2
          : left + (i / (history.length - 1)) * (right - left),
      y: y(mean),
    }));
    const extremes = [best(points), worst(points)];
    const values = points.map((point, i) => {
      const extreme = extremes.includes(point);
      const offset = i % 2 === 0 || extreme ? -9 : 13;
      return `<text class="px-value${extreme ? " extreme" : ""}" x="${clampText(point.x, 7)}" y="${point.y + offset + 3}">${format.grade(point.mean)}</text>`;
    });
    return `<svg class="px-chart" viewBox="0 0 ${width} ${height + 36}" style="--tone:${tone}">
      ${each([10, 5, 0], (tick) => `<path class="px-gridline" d="M${left} ${y(tick)}H${right}"/><text class="px-tick" x="${width}" y="${y(tick) + 3.5}">${tick}</text>`)}
      ${points.length > 1 ? polyline(points) : `<circle cx="${points[0].x}" cy="${points[0].y}" r="3"/>`}
      ${values.join("")}
      ${each(points, (point, i) => when(isLabelled(history, i), `<text class="px-semester" x="${clampText(point.x, 17)}" y="${height + 15}">${point.semester}</text>`))}
      <text class="px-axis" x="${(left + right) / 2}" y="${height + 33}">SEMESTRE</text><text class="px-axis" transform="translate(-3 ${height / 2}) rotate(-90)">MÉDIA</text></svg>`;
  }

  function androidDistribution(distribution, tone, { grade = null, height = 128 } = {}) {
    return `<div class="px-dist" style="--tone:${tone}"><div class="px-bars${grade == null ? "" : " ruled"}" style="height:${height}px"><div>${bars(distribution, grade)}</div>${when(grade != null, `<s style="left:${(grade ?? 0) * 10}%"></s>`)}</div><ol>${each(distribution, (_, bucket) => `<li>${bucket}</li>`)}</ol></div>`;
  }

  const androidMini = (icon, tone, label, { mean, semester }) =>
    `<div><i style="--tone:${tone}">${md(icon, 15)}</i><p><small>${label}</small><b>${format.grade(mean)} · ${semester}</b></p></div>`;
  const androidInsight = (icon, tone, text) =>
    `<div class="px-insight"><i style="--tone:${tone}">${md(icon, 16)}</i><p>${text}</p></div>`;

  function androidTeacherCard(app, discipline, teacher) {
    const expandable = teacher.history.length > 1;
    const expanded = expandable && isExpanded(app, discipline.id, teacher.id);
    return `<div class="px-card px-teacher${expanded ? " expanded" : ""}"><div class="px-row"${when(expandable, ` role="button" tabindex="0" data-act="paradoxo.expand:${discipline.id}/${teacher.id}"`)}>${tile(teacher.mean, 46)}<div><strong>${esc(teacher.name)}</strong><p>${count(teacher.samples)} médias${when(teacher.last, ` · ${teacher.last}`)}</p></div><button data-act="${open(teacher.id)}" aria-label="Abrir professor">${md("Filled.ChevronRight", 17)}</button>${when(expandable, md("Filled.ExpandMore", 22, { className: "px-expand" }))}</div>
      ${when(expandable, `<div class="px-drawer"><div>${androidHistory(teacher.history, toneOf(teacher.mean), { width: 352, height: 150 })}</div></div>`)}</div>`;
  }

  function androidInsights({ history, teachers }) {
    const gap = spread(teachers);
    return `<section class="fade-up" style="--delay:.28s"><h2 class="px-section">Curiosidades</h2><div class="px-card">
      ${androidInsight("Filled.TrendingUp", "var(--px-generous)", `Melhor momento em ${best(history).semester} — média chegou a ${format.grade(best(history).mean)}`)}
      ${androidInsight("Filled.TrendingDown", "var(--px-strict)", `Pior semestre foi ${worst(history).semester}, com média ${format.grade(worst(history).mean)}`)}
      ${when(gap > 1.5, androidInsight("Filled.Contrast", "var(--px-contrast)", `Disparidade de ${format.grade(gap)} pontos entre o professor mais rigoroso e o mais generoso`))}</div></section>`;
  }

  function androidDisciplineBody(app, item) {
    const tone = toneOf(item.mean);
    const { history, distribution, myGrade, teachers } = item;
    const top = topPercent(item);
    return `<div class="px-detail" style="--tone:${tone}">
      <div class="px-hero scale-in" style="--delay:.04s"><header><b>${item.code}</b>${when(item.department, item.department && `<span>Dep. de ${esc(item.department.replace("Departamento de ", ""))}</span>`)}</header><h1>${esc(item.name)}</h1><p class="px-mean"><b>${format.grade(item.mean)}</b><span>/10</span>${chip(item.mean)}</p><small>Calculado com ${count(item.students)} alunos avaliados</small>${outcomesBar(item)}</div>
      ${history.length ? `<div class="px-card px-pad fade-up" style="--delay:.14s"><h3>Média por semestre</h3>${androidHistory(history, tone)}<div class="px-minis">${androidMini("Filled.TrendingUp", "var(--px-generous)", "Melhor", best(history))}${androidMini("Filled.TrendingDown", "var(--px-strict)", "Pior", worst(history))}</div></div>` : ""}
      ${distribution.length ? `<div class="px-card px-pad fade-up" style="--delay:.22s"><h3>Distribuição das notas${shapeChip(distribution, tone)}</h3>${androidDistribution(distribution, tone, { grade: myGrade })}${when(top != null, `<p class="px-caption">Você está no top ${top}% da turma</p>`)}</div>` : ""}
      ${history.length ? androidInsights(item) : ""}
      ${when(teachers.length, `<section class="fade-up" style="--delay:.34s"><h2 class="px-section">Professores<small>Média de cada um nesta disciplina</small></h2><div class="px-stack">${each(teachers, (teacher) => androidTeacherCard(app, item, teacher))}</div></section>`)}</div>`;
  }

  const androidStat = (label, value, tone, extra = "") =>
    `<div class="px-card"><small>${label}</small><b style="color:${tone}">${value}</b>${extra}</div>`;

  function androidTeacherBody(app, item) {
    const tone = toneOf(item.mean);
    const means = item.history.map(({ mean }) => mean);
    const steady = consistency(means);
    return `<div class="px-detail" style="--tone:${tone}">
      <div class="px-card px-person scale-in" style="--delay:.04s">${donut(item.mean, item.students)}<h1>${esc(item.name)}</h1>${chip(item.mean)}</div>
      <div class="px-stats fade-up" style="--delay:.14s">${androidStat("Aprovação", `${approval(item)}%`, approval(item) >= 60 ? "var(--px-generous)" : "var(--px-strict)")}${androidStat("Consistência", steady == null ? "—" : `${steady}%`, "var(--p-teal)", means.length > 1 ? sparkline(means, { width: 54, height: 14, stroke: 1.75, color: "var(--p-teal)" }) : "")}${androidStat("Último sem.", item.last ?? "—", "var(--on-surface-variant)")}</div>
      <div class="px-card px-pad fade-up" style="--delay:.2s"><h3>Resultados dos alunos</h3>${outcomesBar(item)}</div>
      ${item.distribution.length ? `<div class="px-card px-pad fade-up" style="--delay:.26s"><h3>Assinatura de notas${shapeChip(item.distribution, tone)}</h3>${androidDistribution(item.distribution, tone, { height: 112 })}<p class="px-caption small">Como as notas se espalham entre ${count(item.students)} alunos</p></div>` : ""}
      <section class="fade-up" style="--delay:.32s"><h2 class="px-section">Disciplinas<small>Média nas matérias que leciona</small></h2><div class="px-card">${each(item.disciplines, ({ id, code, name, mean, samples }) => androidRow({ mean, title: name, subtitle: `${code} · ${count(samples)} médias`, act: open(id), size: 46 }))}</div></section></div>`;
  }

  function androidDetail(app, id, body) {
    const item = entity(app, id);
    const phase = detailPhase(app, id);
    const ready = phase === "ready";
    return ui.page(app, {
      header: androidDetailBar(ready ? (item.code ?? item.name) : (item?.name ?? "")),
      backdrop: when(
        ready,
        item && `<div class="px-wash" style="--tone:${toneOf(item.mean)}"></div>`,
      ),
      body: ready
        ? body(app, item)
        : phase === "error"
          ? androidFailure(`paradoxo.retry:${id}`)
          : androidLoading(),
    });
  }

  // ---------- Behaviour ----------

  const isExpanded = (app, discipline, teacher) =>
    app.data.paradoxo.expanded.includes(`${discipline}/${teacher}`);

  const actions = {
    retry(app, key) {
      load(app, key);
    },
    fact(app, index) {
      app.data.paradoxo.fact = Number(index);
    },
    explore(app, kind) {
      // iOS has nothing to open until the ranking arrives.
      if (app.ios && !app.data.paradoxo.rankings[kind]?.length) return;
      app.push("paradoxo.explore", kind);
    },
    // iOS keeps one teacher open at a time; on Android each card opens on its own.
    expand(app, key) {
      const data = app.data.paradoxo;
      const isOpen = data.expanded.includes(key);
      const others = app.ios ? [] : data.expanded.filter((other) => other !== key);
      data.expanded = isOpen ? others : [...others, key];
    },
    openSearch(app) {
      app.data.paradoxo.searching = true;
      queueMicrotask(() => app.el.querySelector(".px-search input")?.focus());
    },
    clearSearch(app) {
      app.data.paradoxo.query = "";
      queueMicrotask(() => app.el.querySelector(".px-find input")?.focus());
    },
    closeSearch(app) {
      Object.assign(app.data.paradoxo, { query: "", searching: false });
      app.showKeyboard(null);
    },
  };

  // ---------- States ----------

  const home = (change) => (app) => {
    app.data.paradoxo.phases.overview = "ready";
    app.tab("me", ["paradoxo"]);
    change?.(app.data.paradoxo, app);
  };
  const searching = (query, change) =>
    home((data, app) => {
      Object.assign(data, { searching: true, query });
      app.showKeyboard();
      change?.(data);
    });
  const explore = (kind, change) => (app) => {
    app.data.paradoxo.phases.overview = "ready";
    app.tab("me", ["paradoxo", ["paradoxo.explore", kind]]);
    change?.(app.data.paradoxo);
  };
  const detail = (id, change) => (app) => {
    Object.assign(app.data.paradoxo.phases, { overview: "ready", [id]: "ready" });
    app.tab("me", ["paradoxo", [`paradoxo.${kindOf(id)}`, id]]);
    change?.(app.data.paradoxo);
  };
  const inPhase = (id, phase) =>
    detail(id, (data) => {
      data.phases[id] = phase;
    });
  const pulse = (kind) =>
    home((data) => {
      data.fact = PULSE.findIndex((fact) => fact.kind === kind);
    });

  feature("paradoxo", {
    data: buildData,
    screens: {
      paradoxo: { ios: iosParadoxo, android: androidParadoxo },
      "paradoxo.explore": { ios: iosExplore, android: androidExplore },
      "paradoxo.discipline": {
        ios: (app, id) => iosDetail(app, id, iosDisciplineBody),
        android: (app, id) => androidDetail(app, id, androidDisciplineBody),
      },
      "paradoxo.teacher": {
        ios: (app, id) => iosDetail(app, teacherId(app, id), iosTeacherBody),
        android: (app, id) => androidDetail(app, teacherId(app, id), androidTeacherBody),
      },
    },
    actions,
    outcomes: [
      ["paradoxo.load-error", "Paradoxo: the averages do not load"],
      ["paradoxo.detail-error", "Paradoxo: a discipline or teacher does not load"],
    ],
    catalog: [
      {
        group: "Study",
        id: "paradoxo",
        title: "Paradoxo",
        icon: "chart-spline",
        states: [
          { heading: "Home" },
          { id: "paradoxo.home", label: "Everything loaded", run: home() },
          {
            id: "paradoxo.home-loading",
            label: "Loading",
            run: home((data) => {
              data.phases.overview = "loading";
            }),
          },
          {
            id: "paradoxo.home-error",
            label: "Could not load",
            note: "Android keeps the four categories below the message.",
            run: home((data) => {
              data.phases.overview = "error";
            }),
          },
          {
            id: "paradoxo.home-no-disciplines",
            label: "Not enrolled in anything",
            run: home((data) => {
              data.mine = [];
            }),
          },
          {
            id: "paradoxo.home-minimal",
            label: "No facts and no totals",
            run: home((data) => {
              data.facts = [];
              data.totals = { students: 0, means: 0 };
            }),
          },
          { heading: "University pulse" },
          { id: "paradoxo.pulse-brutal", label: "Strictest right now", run: pulse("brutal") },
          { id: "paradoxo.pulse-kind", label: "Most generous right now", run: pulse("kind") },
          { id: "paradoxo.pulse-trend", label: "In free fall", run: pulse("trend") },
          { id: "paradoxo.pulse-rising", label: "On the rise", run: pulse("rising") },
          { id: "paradoxo.pulse-surprise", label: "Surprise", run: pulse("surprise") },
          { id: "paradoxo.pulse-gap", label: "Widest gap", run: pulse("gap") },
          { id: "paradoxo.pulse-signature", label: "Rare signature", run: pulse("signature") },
          { heading: "Search" },
          {
            id: "paradoxo.search-open",
            label: "Nothing typed yet",
            note: "Android suggests a few disciplines and teachers; iOS keeps the home below the field.",
            run: searching(""),
          },
          {
            id: "paradoxo.search-results",
            label: "Disciplines and teachers",
            run: searching("al"),
          },
          { id: "paradoxo.search-disciplines", label: "Only disciplines", run: searching("exa7") },
          { id: "paradoxo.search-teachers", label: "Only teachers", run: searching("ribeiro") },
          { id: "paradoxo.search-empty", label: "No results", run: searching("astronomia") },
          {
            id: "paradoxo.search-no-index",
            label: "The search list did not load",
            note: "The rest of Paradoxo works; Android then has nothing to suggest.",
            run: searching("", (data) => {
              data.index = [];
              data.query = "cálculo";
            }),
          },
          { heading: "Explore" },
          {
            id: "paradoxo.explore-brutal",
            label: "Strictest",
            run: explore("brutal"),
          },
          { id: "paradoxo.explore-kind", label: "Most generous", run: explore("kind") },
          { id: "paradoxo.explore-rising", label: "On the rise", run: explore("rising") },
          { id: "paradoxo.explore-gap", label: "Contrast between teachers", run: explore("gap") },
          {
            id: "paradoxo.explore-loading",
            label: "Opened before the averages loaded",
            only: "android",
            note: "iOS opens a category only once its ranking is there.",
            run: explore("brutal", (data) => {
              data.phases.overview = "loading";
            }),
          },
          {
            id: "paradoxo.explore-error",
            label: "Ranking missing or not loaded",
            only: "android",
            note: "iOS opens a category only once its ranking is there.",
            run: explore("brutal", (data) => {
              delete data.rankings.brutal;
            }),
          },
          {
            id: "paradoxo.explore-empty",
            label: "Ranking with nobody in it",
            only: "android",
            note: "The app keeps showing the spinner. On iOS the category does not open.",
            run: explore("rising", (data) => {
              data.rankings.rising = [];
            }),
          },
        ],
      },
      {
        group: "Study",
        id: "paradoxo.discipline",
        title: "Paradoxo · Disciplina",
        icon: "chart-spline",
        states: [
          { heading: "Severity" },
          {
            id: "paradoxo.discipline-strict",
            label: "Strict, 31 semesters, three teachers",
            run: detail("d2"),
          },
          { id: "paradoxo.discipline-demanding", label: "Demanding", run: detail("d3") },
          {
            id: "paradoxo.discipline-balanced",
            label: "Balanced, grades with two peaks",
            run: detail("d1"),
          },
          {
            id: "paradoxo.discipline-fair",
            label: "Fair, one teacher, without my grade",
            run: detail("d4"),
          },
          { id: "paradoxo.discipline-generous", label: "Generous", run: detail("p3") },
          { heading: "Little data" },
          { id: "paradoxo.discipline-two", label: "Two semesters", run: detail("d5") },
          {
            id: "paradoxo.discipline-one",
            label: "One semester, no distribution",
            run: detail("x6"),
          },
          {
            id: "paradoxo.discipline-bare",
            label: "Only the average",
            note: "iOS keeps the empty chart card; Android leaves it out.",
            run: detail("x11"),
          },
          { heading: "Teachers" },
          {
            id: "paradoxo.discipline-teacher-open",
            label: "A teacher's history open",
            run: detail("d3", (data) => {
              data.expanded = ["d3/t3"];
            }),
          },
          { heading: "Loading" },
          {
            id: "paradoxo.discipline-loading",
            label: "Loading, with the name it came from",
            run: inPhase("d2", "loading"),
          },
          {
            id: "paradoxo.discipline-error",
            label: "Could not load",
            run: inPhase("d2", "error"),
          },
        ],
      },
      {
        group: "Study",
        id: "paradoxo.teacher",
        title: "Paradoxo · Professor",
        icon: "chart-spline",
        states: [
          { heading: "Severity" },
          { id: "paradoxo.teacher-strict", label: "Strict, under 60% approval", run: detail("t7") },
          { id: "paradoxo.teacher-demanding", label: "Demanding", run: detail("t3") },
          { id: "paradoxo.teacher-balanced", label: "Balanced", run: detail("t1") },
          { id: "paradoxo.teacher-fair", label: "Fair", run: detail("t4") },
          { id: "paradoxo.teacher-generous", label: "Generous", run: detail("t6") },
          { heading: "Little data" },
          {
            id: "paradoxo.teacher-one-semester",
            label: "One semester, no consistency",
            note: "iOS hides the tiles it has no value for; Android shows a dash.",
            run: detail("t12"),
          },
          { heading: "Loading" },
          { id: "paradoxo.teacher-loading", label: "Loading", run: inPhase("t2", "loading") },
          { id: "paradoxo.teacher-error", label: "Could not load", run: inPhase("t2", "error") },
          {
            id: "paradoxo.teacher-unknown",
            label: "Not found",
            note: "A teacher the server does not know ends in the same message.",
            run: (app) => {
              Object.assign(app.data.paradoxo.phases, { overview: "ready", nobody: "ready" });
              app.tab("me", ["paradoxo", ["paradoxo.teacher", "nobody"]]);
            },
          },
        ],
      },
    ],
  });
})();
