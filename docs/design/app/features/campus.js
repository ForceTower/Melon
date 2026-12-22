// Campus event: an integration week that a course runs through the app, and its card on Hoje.
// iOS: Features/CampusEvent · Android: ui/feature/campusevent
(() => {
  const { feature, parts, ui } = window.UNES;
  const { esc, when, each, alpha, md, format } = ui;

  // ---------- The event ----------
  // Everything below is made up. Times are minutes into day `day` of the event, so a state can put
  // the whole week before, around or after "now" by moving its first day.

  const at = (hours, minutes = 0) => hours * 60 + minutes;
  const activity = (id, day, start, end, category, audience, fields) => ({
    id,
    day,
    start,
    end,
    category,
    audience,
    speakers: [],
    ...fields,
  });

  const activities = () => [
    activity("s1", 0, at(8), at(12), "quest", "freshmen", {
      title: "Quest: Dinâmica com o DA",
      details:
        "O DA preparou uma dinâmica interativa para dar as boas-vindas aos calouros no curso! Para fazer o cadastro no bandejão, chegue no horário.",
      venue: "Praça do Borogodó",
      speakers: ["DAECOMP"],
    }),
    activity("s2", 0, at(13, 30), at(16), "workshop", "freshmen", {
      title: "Introdução à metodologia PBL — 1º dia",
      details:
        "Introduz os alunos à metodologia PBL através de uma apresentação e um mini-projeto prático em grupos.",
      venue: "Auditório da Biblioteca",
      speakers: ["Camila Ribeiro", "Rafael Almeida"],
    }),
    activity("s3", 0, at(16), at(17), "presentation", "everyone", {
      title: "Jogo Aberto — Impulsionando talentos diversos na tecnologia",
      details:
        "Uma iniciativa voltada à formação tecnológica em games, com foco em abrir portas para quem ainda é minoria no mercado de tecnologia.",
      venue: "Auditório da Biblioteca",
      speakers: ["Joana Prado"],
    }),
    activity("s4", 0, at(19), null, "presentation", "veterans", {
      title: "Comissão de Avaliação do Curso",
      details:
        "A Comissão Permanente de Avaliação compartilhará os resultados do semestre anterior.",
      venue: "Google Meet",
      speakers: ["Laís Pinheiro"],
    }),
    activity("t1", 1, at(8), at(11), "workshop", "veterans", {
      title: "Introdução a Circuitos Digitais (Turma 1) — 1º dia",
      details:
        "Um pontapé inicial para os alunos que pegam o MI de Circuitos Digitais, reduzindo a desistência e o gargalo histórico da matéria.",
      venue: "MP 32 (LEI)",
      speakers: ["Paulo Serra"],
      signup: true,
    }),
    activity("t4", 1, at(10), at(12), "dynamic", "freshmen", {
      title: "Integração, colaboração e aprendizagem",
      details:
        "A dinâmica promove o conhecimento e a integração do grupo, refletindo sobre a importância da boa comunicação no trabalho em equipe.",
      venue: "PAT 30 — Módulo 3",
      speakers: ["Rosana Teles"],
    }),
    activity("t5", 1, at(13, 30), at(15, 30), "workshop", "veterans", {
      title: "Introdução à programação para jogos",
      details:
        "Fundamentos de Game Design e prática na engine Godot: ao final, cada participante desenvolve seu primeiro mini-jogo 2D.",
      venue: "LESS (i11) — LABOTEC III",
      speakers: ["Liga de Jogos"],
      signup: true,
    }),
    activity("t7", 1, at(15, 30), at(17, 30), "presentation", "freshmen", {
      title: "Conhecendo o DAECOMP e o DCE",
      details: "Apresentação das duas entidades estudantis mais importantes para o curso.",
      venue: "Auditório da Biblioteca",
      speakers: ["DAECOMP", "DCE"],
    }),
    activity("q1", 2, at(8), at(9, 30), "lecture", "everyone", {
      title: "Direito x IA — Aspectos cíveis e penais",
      details:
        "Os impactos da inteligência artificial no campo jurídico: desafios éticos e caminhos para uma regulação mais eficaz na era digital.",
      venue: "Auditório da Biblioteca",
      speakers: ["Helena Bastos"],
    }),
    activity("q4", 2, at(11), at(12), "lecture", "veterans", {
      title: "Guia para o Intercâmbio — Do Sonho à Realidade",
      details:
        "Orientações para realizar um intercâmbio pela AERI: inscrição, processo seletivo e dicas para escolher a universidade ideal.",
      venue: "Auditório da Biblioteca",
      speakers: ["Daniel Assis"],
    }),
    activity("q5", 2, at(13, 30), at(15, 30), "lecture", "everyone", {
      title: "AERI — Mobilidade Estudantil",
      details:
        "Participação especial da Assessoria Especial de Relações Institucionais, que fomenta a cooperação entre a UEFS e demais instituições.",
      venue: "Auditório da Biblioteca",
      speakers: ["AERI"],
    }),
    activity("q8", 2, at(15, 30), at(17, 30), "dynamic", "freshmen", {
      title: "Dinâmica: Atlética Ecomp",
      details: "Momento de apresentação da atlética e dinâmica de integração esportiva.",
      venue: "MP 32 (LEI)",
      speakers: ["Atlética Ecomp"],
    }),
    activity("u1", 3, at(8), at(9, 30), "lecture", "freshmen", {
      title: "A importância de cursos extracurriculares",
      details:
        "O que vem depois de se tornar engenheiro(a)? Um papo sobre oportunidades, desafios e como cursos extracurriculares abrem portas.",
      venue: "Auditório da Biblioteca",
      speakers: ["Helena Bastos"],
    }),
    activity("u2", 3, at(9), at(11), "workshop", "veterans", {
      title: "Introdução a Circuitos Digitais (Turma 1) — 3º dia",
      details: "Montagem e teste do primeiro circuito combinacional em bancada.",
      venue: "MP 32 (LEI)",
      speakers: ["Paulo Serra"],
      signup: true,
    }),
    activity("u3", 3, at(9, 30), at(12), "other", "everyone", {
      title: "Feira de projetos e laboratórios",
      venue: "Praça do Borogodó",
    }),
    activity("u6", 3, at(13, 30), at(14, 30), "lecture", "everyone", {
      title: "EcompJr — seu primeiro contato com o mercado",
      details:
        "Apresenta a Empresa Júnior do curso: estrutura, serviços, cargos e processo de ingresso.",
      venue: "Auditório da Biblioteca",
      speakers: ["EcompJr"],
    }),
    activity("u8", 3, at(16), at(17, 30), "lecture", "freshmen", {
      title: "IA na Programação Introdutória: Positivo ou Negativo?",
      details:
        "As ferramentas de IA Generativa são amplamente usadas — inclusive na educação. Que impactos isso traz para quem está aprendendo a programar?",
      venue: "Auditório da Biblioteca",
      speakers: ["Diego Farias", "Camila Ribeiro"],
    }),
    activity("x2", 4, at(8, 30), at(9, 30), "lecture", "everyone", {
      title: "Do Zero ao Código de Qualidade: Boas Práticas",
      details:
        "As principais boas práticas de programação para escrever códigos mais limpos, robustos e fáceis de manter.",
      venue: "Auditório da Biblioteca",
      speakers: ["Diego Farias"],
    }),
    activity("x3", 4, at(9, 30), at(12), "workshop", "freshmen", {
      title: "Introdução à metodologia PBL — encontro final",
      details:
        "Encontro final da oficina de PBL, com a apresentação dos resultados dos mini-projetos.",
      venue: "Auditório da Biblioteca",
      speakers: ["Camila Ribeiro", "Rafael Almeida"],
    }),
    activity("x6", 4, at(15, 30), at(17, 30), "lecture", "everyone", {
      title: "Desenvolvimento de Software — Como funciona no mundo real?",
      details:
        "Experiência e conhecimento de mercado a partir das dúvidas que um estudante costuma ter — com espaço para perguntas ao vivo.",
      venue: "Auditório da Biblioteca",
      speakers: ["Marcos Tavares"],
    }),
  ];

  const speakers = () => [
    {
      id: "sp1",
      name: "Laís Pinheiro",
      role: "Coordenadora do curso",
      organization: "UEFS · Ciências Exatas",
      bio: "Professora de Estatística e coordenadora do curso. Pesquisa análise de dados e sistemas distribuídos.",
      tag: "Docente",
    },
    {
      id: "sp2",
      name: "Camila Ribeiro",
      role: "Professora e pesquisadora",
      organization: "UEFS · Computação",
      bio: "Leciona Algoritmos e Programação. Pesquisa informática na educação, tecnologias educacionais e educação inclusiva.",
      tag: "Docente",
    },
    {
      id: "sp3",
      name: "Rafael Almeida",
      role: "Professor auxiliar",
      organization: "UEFS · Ciências Exatas",
      bio: "Leciona Programação Orientada a Objetos e orienta os mini-projetos da oficina de PBL.",
      tag: "Docente",
    },
    {
      id: "sp4",
      name: "Joana Prado",
      role: "Fundadora do Jogo Aberto",
      organization: "Estúdio Mandacaru",
      bio: "Gerente de projetos em um estúdio de jogos e ativista na interseção entre tecnologia, arte e inclusão.",
      tag: "Convidada",
    },
    {
      id: "sp5",
      name: "Diego Farias",
      role: "Engenheiro de Software",
      organization: "Segurança da informação",
      bio: "Egresso do curso, trabalha com segurança de aplicações e participa de projetos de extensão.",
      tag: "Convidado",
    },
    {
      id: "sp6",
      name: "Marcos Tavares",
      role: "Engenheiro de Software",
      organization: "+10 anos de experiência",
      bio: "Ex-aluno de Ecomp com mais de 10 anos de experiência como Engenheiro de Software.",
      tag: "Convidado",
    },
  ];

  const workshops = () => [
    {
      id: "of1",
      title: "Introdução à Metodologia PBL",
      details:
        "Introduz os calouros ao Problem Based Learning com apresentação e mini-projeto prático em grupos, ao longo de 4 dias.",
      audience: "freshmen",
      venue: "Auditório / Salas do Dexa",
      instructors: "Camila Ribeiro e Rafael Almeida",
    },
    {
      id: "of2",
      title: "Introdução à Eletrônica",
      details:
        "Relembra e solidifica conceitos elétricos fundamentais que acompanham o aluno durante todo o curso, com experimentos e implementações.",
      audience: "freshmen",
      venue: "MP 32 (LEI)",
      instructors: "Bruna Carvalho",
    },
    {
      id: "of3",
      title: "Introdução ao MI de Circuitos Digitais",
      details:
        "Criada para lidar com a alta demanda do MI de Circuitos Digitais, ajudando os alunos a acompanhar a disciplina e evitar desistências.",
      audience: "veterans",
      venue: "MP 32 (LEI)",
      instructors: "Paulo Serra",
      signup: true,
      slots: 14,
    },
    {
      id: "of4",
      title: "Introdução à Programação para Jogos",
      details:
        "Fundamentos de Game Design e prática na engine Godot. Ao final, cada participante desenvolve seu primeiro mini-jogo 2D.",
      audience: "veterans",
      venue: "LESS (i11) — LABOTEC III",
      instructors: "Liga de Jogos",
      signup: true,
      slots: 10,
    },
  ];

  // `x` and `y` place a venue on the campus map, 0 to 100.
  const venues = () => [
    {
      id: "v1",
      name: "Auditório da Biblioteca",
      short: "Auditório",
      hint: "Palestras e apresentações",
      x: 30,
      y: 28,
    },
    {
      id: "v2",
      name: "MP 32 (LEI)",
      short: "MP 32",
      hint: "Oficinas de eletrônica e CD",
      x: 68,
      y: 22,
    },
    {
      id: "v3",
      name: "LESS (i11) — LABOTEC III",
      short: "LESS · LABOTEC III",
      hint: "Embarcados e jogos",
      x: 74,
      y: 62,
    },
    {
      id: "v4",
      name: "PAT 30 — Módulo 3",
      short: "PAT 30",
      hint: "Dinâmicas de integração",
      x: 46,
      y: 74,
    },
    {
      id: "v5",
      name: "Praça do Borogodó",
      short: "Praça do Borogodó",
      hint: "Quest de boas-vindas",
      x: 50,
      y: 46,
    },
  ];

  const organizations = () => [
    {
      id: "og1",
      name: "DAECOMP",
      fullName: "Diretório Acadêmico de Eng. de Computação",
      tag: "Organizador",
      details: "Diretório Acadêmico do curso — realizador da SIECOMP.",
    },
    {
      id: "og2",
      name: "DCE UEFS",
      fullName: "Diretório Central dos Estudantes",
      tag: "Entidade",
      details:
        "Principal entidade representativa dos estudantes da UEFS. Defende os direitos estudantis e a participação política.",
    },
    {
      id: "og3",
      name: "IEEE UEFS",
      fullName: "IEEE Student Branch",
      tag: "Ramo estudantil",
      details:
        "Ramo estudantil do IEEE — promove conhecimento e oportunidades de melhoria profissional em ciência e tecnologia.",
    },
    {
      id: "og4",
      name: "Liga de Jogos",
      fullName: "Game League — UEFS",
      tag: "Liga",
      details:
        "Grupo de alunos que desenvolvem jogos usando Unity, Godot e Love2D, com foco em aprendizado e troca de conhecimento.",
    },
    {
      id: "og5",
      name: "EcompJr",
      fullName: "Empresa Júnior de Eng. de Computação",
      tag: "Empresa Jr.",
      details:
        "Empresa Júnior do curso — conecta os estudantes ao mercado através de projetos reais de tecnologia.",
    },
    {
      id: "og6",
      name: "Atlética Ecomp",
      fullName: "Associação Atlética Acadêmica",
      tag: "Atlética",
      details:
        "Representa os estudantes em atividades esportivas, organiza treinos e promove a integração entre os cursos.",
    },
  ];

  const createEvent = () => ({
    starts: UPCOMING,
    name: "SIECOMP",
    edition: "XXXIII",
    tagline: "Semana de Integração dos Estudantes do curso de Engenharia de Computação.",
    institution: "UEFS · Eng. de Computação",
    credit: "Uma realização do DAECOMP",
    activities: activities(),
    speakers: speakers(),
    workshops: workshops(),
    venues: venues(),
    organizations: organizations(),
  });

  // The Monday the event starts on in each phase, seen from Thursday, 1 October.
  const UPCOMING = "2026-10-05";
  const LIVE = "2026-09-28";
  const ENDED = "2026-09-21";

  // ---------- Time ----------

  const eventOf = (app) => app.data.campus.event;

  // Minutes into day `day` of the event as a Date.
  function moment(event, day, minutes) {
    const date = format.date(event.starts);
    date.setDate(date.getDate() + day);
    date.setMinutes(minutes);
    return date;
  }

  // An activity without an end counts as running for 90 minutes.
  const endOf = (item) => item.end ?? item.start + 90;
  const startsAt = (event, item) => moment(event, item.day, item.start);
  const chronological = (list) => list.toSorted((a, b) => a.day - b.day || a.start - b.start);

  const openingOf = (event) => chronological(event.activities)[0];
  const eventStart = (event) => startsAt(event, openingOf(event));
  function eventEnd(event) {
    const last = event.activities.at(-1);
    return moment(event, last.day, endOf(last));
  }

  function phaseOf(app, event) {
    if (app.now >= eventEnd(event)) return "ended";
    return app.now >= eventStart(event) ? "live" : "upcoming";
  }

  function stateOf(app, event, item) {
    if (app.now >= moment(event, item.day, endOf(item))) return "past";
    return app.now >= startsAt(event, item) ? "live" : "upcoming";
  }

  const daysOf = (event) => [...new Set(chronological(event.activities).map(({ day }) => day))];
  const todayIndex = (app, event) => -format.daysUntil(event.starts, app.now);

  // 1-based "Dia N de M".
  const dayNumber = (app, event) =>
    Math.max(1, daysOf(event).filter((day) => day <= todayIndex(app, event)).length);

  // The day the schedule opens on: today while it runs, else the first or the last one.
  function selectedDay(app, event) {
    const { day } = app.data.campus;
    const days = daysOf(event);
    if (day != null && days.includes(day)) return day;
    const phase = phaseOf(app, event);
    if (phase === "upcoming") return days[0];
    if (phase === "ended") return days.at(-1);
    return days.find((candidate) => candidate >= todayIndex(app, event)) ?? days.at(-1);
  }

  const inFilter = (filter) => (item) =>
    filter === "everyone" || item.audience === "everyone" || item.audience === filter;

  // What the live hero shows: the first activity running, else the next one, else the last.
  function spotlight(app, event) {
    const list = chronological(event.activities).filter(inFilter(app.data.campus.filter));
    const live = list.find((item) => stateOf(app, event, item) === "live");
    if (live) return { item: live, live: true };
    const next = list.find((item) => stateOf(app, event, item) === "upcoming") ?? list.at(-1);
    return next && { item: next, live: false };
  }

  const pad = (value) => `${value}`.padStart(2, "0");
  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const plural = (count, one, other) => `${count} ${count === 1 ? one : other}`;
  const weekdayShort = (date) =>
    capitalize(date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""));
  const weekdayLong = (date) => capitalize(date.toLocaleDateString("pt-BR", { weekday: "long" }));

  // "5 – 9 de outubro", or "28 de setembro – 2 de outubro" across two months.
  function dateRange(event, { year } = {}) {
    const [start, end] = [eventStart(event), eventEnd(event)];
    const last = `${format.day(end, "long")}${year ? ` de ${end.getFullYear()}` : ""}`;
    if (start.toDateString() === end.toDateString()) return last;
    const first = start.getMonth() === end.getMonth() ? start.getDate() : format.day(start, "long");
    return `${first} – ${last}`;
  }

  function countdownTo(app, event) {
    const left = Math.max(0, Math.round((eventStart(event) - app.now) / 1000));
    return {
      days: Math.floor(left / 86_400),
      hours: Math.floor((left % 86_400) / 3600),
      minutes: Math.floor((left % 3600) / 60),
      seconds: left % 60,
    };
  }

  // ---------- Tones ----------
  // Each name is a "--cam-…" color in campus.css, mapped to the platform's own token.

  const CATEGORY = {
    quest: {
      label: "Quest",
      tone: "amber",
      mesh: "sun",
      icon: { ios: "sparkles", android: "Outlined.AutoAwesome" },
    },
    workshop: {
      label: "Oficina",
      tone: "teal",
      mesh: "cool",
      icon: { ios: "wrench.and.screwdriver", android: "Outlined.Build" },
    },
    lecture: {
      label: "Palestra",
      tone: "violet",
      mesh: "rose",
      icon: { ios: "mic", android: "Outlined.Mic" },
    },
    presentation: {
      label: "Apresentação",
      tone: "magenta",
      mesh: "rose",
      icon: { ios: "star", android: "Rounded.Star" },
    },
    dynamic: {
      label: "Dinâmica",
      tone: "coral",
      mesh: "warm",
      icon: { ios: "person.2", android: "Outlined.Group" },
    },
    other: {
      label: "Atividade",
      tone: "orange",
      mesh: "warm",
      icon: { ios: "square.grid.2x2", android: "Outlined.GridView" },
    },
  };
  const AUDIENCE = {
    everyone: { label: "Todos", tone: "green" },
    freshmen: { label: "Calouros", tone: "coral" },
    veterans: { label: "Veteranos", tone: "teal" },
  };
  const PALETTE = ["violet", "teal", "amber", "magenta", "green", "coral"];
  const GRADIENTS = [
    ["coral", "amber"],
    ["violet", "magenta"],
    ["teal", "green"],
    ["magenta", "coral"],
    ["teal", "violet"],
    ["amber", "coral"],
  ];
  const PIN = { ios: "mappin.and.ellipse", android: "Outlined.LocationOn" };
  const CHECK = { ios: "checkmark", android: "Rounded.Check" };

  const color = (tone) => `var(--cam-${tone})`;
  const tint = (tone) => `--tint:${color(tone)}`;

  // The same name always gets the same colors, on both apps.
  function stableIndex(text, count) {
    let hash = 0;
    for (const char of text) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
    return hash % count;
  }

  // ---------- Pieces both apps share ----------

  const icon = (app, names, [ios, android], options = {}) =>
    ui.icon(app, names, app.ios ? ios : android, options);

  const audienceChip = (audience) =>
    `<span class="cam-audience" style="${tint(AUDIENCE[audience].tone)}"><i></i>${AUDIENCE[audience].label}</span>`;

  const categoryPill = (app, category) =>
    `<span class="cam-category" style="${tint(CATEGORY[category].tone)}">${icon(app, CATEGORY[category].icon, [9.5, 12], { weight: "bold" })}${CATEGORY[category].label}</span>`;

  function avatar(name) {
    const [from, to] = GRADIENTS[stableIndex(name, GRADIENTS.length)];
    const words = name.split(" ");
    const initials = words.length > 1 ? words[0][0] + words.at(-1)[0] : name.slice(0, 2);
    return `<i class="cam-avatar" style="background:linear-gradient(135deg,${color(from)},${color(to)})">${esc(initials.toUpperCase())}</i>`;
  }

  const sectionHeader = (title, note) =>
    `<header class="cam-section"><h2>${title}</h2>${when(note, `<p>${note}</p>`)}</header>`;

  const liveDot = (app, size) => ui.liveDot(size, app.ios ? "var(--live-green)" : "var(--live)");

  function countdownRow(app, event) {
    const { days, hours, minutes, seconds } = countdownTo(app, event);
    const cell = ([value, label]) => `<span><b>${pad(value)}</b><small>${label}</small></span>`;
    return `<div class="cam-count">${[
      [days, "dias"],
      [hours, "horas"],
      [minutes, "min"],
      [seconds, "seg"],
    ]
      .map(cell)
      .join("<i>:</i>")}</div>`;
  }

  // ---------- Card on Hoje ----------

  const PHASE = {
    upcoming: { card: "Vem aí", open: "Abrir", enter: "Explorar o evento" },
    live: { card: "Acontecendo agora", open: "Acompanhar", enter: "Entrar" },
    ended: { card: "Evento encerrado", open: "Reviver", enter: "Ver o que rolou" },
  };

  function cardPhase(app, event, phase) {
    if (phase === "ended") return `<div class="cam-card-phase"><strong>Encerrado</strong></div>`;
    if (phase === "live")
      return `<div class="cam-card-phase"><small>Dia</small><p><b>${dayNumber(app, event)}</b><span>/${daysOf(event).length}</span></p></div>`;
    const { days, hours } = countdownTo(app, event);
    const value = app.ios
      ? `<b>${days}</b><span>d</span><b class="hours">${pad(hours)}</b><span>h</span>`
      : `<b>${days}d ${pad(hours)}h</b>`;
    return `<div class="cam-card-phase"><small>Começa em</small><p>${value}</p></div>`;
  }

  // Hoje places this under its title. Empty while the flag is off or no event is featured.
  function homeCard(app) {
    const event = eventOf(app);
    if (!app.flags.campus_event || !event) return "";
    const phase = phaseOf(app, event);
    const long = event.name.length > 34 ? " long" : "";
    return `<button class="cam-card press" data-act="campus.open">${ui.mesh("warm")}<i class="cam-veil"></i>
      <div class="cam-eyebrow">${when(phase !== "ended", liveDot(app, 7))}${PHASE[phase].card}</div>
      ${when(event.edition, `<small class="cam-card-edition">${esc(event.edition)}</small>`)}
      <strong class="cam-card-name clamp-2${long}">${esc(event.name)}</strong>
      <div class="cam-card-row"><p>${esc(event.tagline)}</p>${cardPhase(app, event, phase)}</div>
      <footer>${icon(app, { ios: "calendar", android: "Outlined.CalendarMonth" }, [12, 16])}<time>${dateRange(event)}</time><span>${PHASE[phase].open}</span><i>${icon(app, { ios: "arrow.right", android: "Rounded.ArrowForward" }, [12, 16], { weight: "semibold" })}</i></footer></button>`;
  }

  // ---------- Welcome ----------

  const showsWelcome = (app) => Boolean(eventOf(app)) && !app.data.campus.seen;

  function welcomeMiddle(app, event, phase) {
    if (phase === "upcoming") return countdownRow(app, event);
    if (phase === "live")
      return `<div class="cam-glass-row">${liveDot(app, 9)}<strong>Dia ${dayNumber(app, event)} de ${daysOf(event).length}</strong></div>`;
    return `<div class="cam-glass-row done">${icon(app, CHECK, [22, 22], { weight: "bold" })}<span>Obrigado por participar!</span></div>`;
  }

  function welcome(app, event) {
    const phase = phaseOf(app, event);
    const label = {
      upcoming: "Começa em",
      live: "Está acontecendo",
      ended: "Evento encerrado",
    }[phase];
    const rise = (delay) => `class="fade-up" style="--delay:${delay}s"`;
    return `<div class="cam-welcome${app.data.campus.leaving ? " leaving" : ""}">${ui.mesh("warm")}<i class="cam-welcome-veil"></i>
      <button class="cam-skip" data-act="campus.enter">Pular</button>
      ${when(event.institution, `<div ${rise(0.15)}><p class="cam-institution">${esc(event.institution)}</p></div>`)}
      <div ${rise(0.35)}><p class="cam-greeting">Que bom te ver,</p></div>
      ${when(event.edition, `<div ${rise(0.5)}><p class="cam-edition">${esc(event.edition)}</p></div>`)}
      <h1 class="${event.name.length > 40 ? "long" : ""}">${esc(event.name)}</h1>
      ${when(event.tagline, `<div ${rise(0.86)}><p class="cam-tagline">${esc(event.tagline)}</p></div>`)}
      <div ${rise(1.06)}><div class="cam-middle"><small>${label}</small><div class="cam-glass">${welcomeMiddle(app, event, phase)}</div><time>${icon(app, { ios: "calendar", android: "Outlined.CalendarMonth" }, [12, 15])}${dateRange(event, { year: true })}</time></div></div>
      <div ${rise(1.28)}><button class="cam-enter press" data-act="campus.enter">${PHASE[phase].enter}${icon(app, { ios: "arrow.right", android: "Rounded.ArrowForward" }, [15, 18], { weight: "semibold" })}</button></div></div>`;
  }

  // ---------- Hub ----------

  function heroActivity(app, event, { item, label, live }) {
    const { tone, icon: names } = CATEGORY[item.category];
    const meta = `${weekdayShort(startsAt(event, item))} · ${format.time(item.start)} · ${item.venue}`;
    return `<div class="cam-hero-activity"><i class="cam-tile" style="${tint(tone)}">${icon(app, names, [15, 17.6], { weight: "semibold" })}</i><div><small class="${live ? "live" : ""}">${label}</small><strong class="clamp-1">${esc(item.title)}</strong><p class="clamp-1">${esc(meta)}</p></div></div>`;
  }

  function heroProgress(app, event) {
    const day = dayNumber(app, event);
    const count = daysOf(event).length;
    const segment = (_, index) =>
      `<i class="${index + 1 < day ? "done" : index + 1 === day ? "now" : ""}"></i>`;
    return `<div class="cam-day-of"><strong>Dia ${day} de ${count}</strong><time>${format.day(app.now, "long")}</time></div><div class="cam-progress">${each(Array.from({ length: count }), segment)}</div>`;
  }

  const HERO = {
    upcoming(app, event) {
      return {
        eyebrow: "Contagem regressiva",
        body: countdownRow(app, event),
        footer: heroActivity(app, event, { item: openingOf(event), label: "Abertura" }),
      };
    },
    live(app, event) {
      const running = event.activities
        .filter(inFilter(app.data.campus.filter))
        .filter((item) => stateOf(app, event, item) === "live").length;
      const current = spotlight(app, event);
      return {
        eyebrow: running
          ? plural(running, "atividade acontecendo agora", "atividades acontecendo agora")
          : "Acontecendo agora",
        body: heroProgress(app, event),
        footer: current
          ? heroActivity(app, event, { ...current, label: current.live ? "Agora" : "A seguir" })
          : "",
      };
    },
    ended(app, event) {
      const stats = [
        [event.activities.length, "atividades"],
        [event.speakers.length, "convidados"],
        [daysOf(event).length, "dias"],
      ].filter(([value]) => value);
      return {
        eyebrow: "Evento encerrado",
        body: `<div class="cam-thanks"><i>${icon(app, CHECK, [24, 28], { weight: "bold" })}</i><div><strong>Foi incrível!</strong><p>Obrigado por construir este evento com a gente.</p></div></div>`,
        footer: `<div class="cam-stats">${each(stats, ([value, label]) => `<span><b>${value}</b><small>${label}</small></span>`)}</div>`,
      };
    },
  };

  function hubHero(app, event) {
    const phase = phaseOf(app, event);
    const { eyebrow, body, footer } = HERO[phase](app, event);
    return `<div class="cam-hero-box scale-in" style="--delay:.1s"><div class="cam-hero">${ui.mesh(phase === "ended" ? "fresh" : "warm")}<i class="cam-veil"></i><div class="cam-eyebrow">${when(phase !== "ended", liveDot(app, 7))}${eyebrow}</div><div class="cam-hero-body">${body}</div><hr>${footer}</div></div>`;
  }

  const SECTIONS = [
    {
      id: "speakers",
      label: "Convidados",
      tone: "violet",
      icon: { ios: "mic", android: "Outlined.Mic" },
      note: (count) => plural(count, "convidado", "convidados"),
    },
    {
      id: "workshops",
      label: "Oficinas",
      tone: "teal",
      icon: CATEGORY.workshop.icon,
      note: (count) => plural(count, "oficina", "oficinas"),
    },
    {
      id: "venues",
      label: "Locais",
      tone: "amber",
      icon: { ios: "map", android: "Outlined.Map" },
      note: (count) => plural(count, "espaço", "espaços"),
    },
    {
      id: "organizations",
      label: "Entidades",
      tone: "magenta",
      icon: { ios: "person.3", android: "Outlined.Groups" },
      note: (count) => plural(count, "coletivo", "coletivos"),
    },
  ];

  function quickLinks(app, event) {
    const filled = SECTIONS.filter(({ id }) => event[id].length);
    if (!filled.length) return "";
    return `<div class="cam-links fade-up" style="--delay:.18s">${each(
      filled,
      ({ id, label, tone, icon: names, note }) =>
        `<button class="press" data-act="go:campus.${id}" style="${tint(tone)}"><i>${icon(app, names, [15, 18], { weight: "semibold" })}</i><strong>${label}</strong><small>${note(event[id].length)}</small></button>`,
    )}</div>`;
  }

  function dayTab(app, event, day, selected) {
    const date = moment(event, day, 0);
    const today = phaseOf(app, event) === "live" && day === todayIndex(app, event);
    const busy = event.activities
      .filter((item) => item.day === day)
      .some(inFilter(app.data.campus.filter));
    const marker = today ? "<em>hoje</em>" : `<i class="${busy ? "busy" : ""}"></i>`;
    return `<button class="press${today ? " today" : ""}" aria-pressed="${day === selected}" data-act="campus.day:${day}"><small>${weekdayShort(date)}</small><b>${pad(date.getDate())}</b><span>${marker}</span></button>`;
  }

  function activityRow(app, event, item) {
    const state = stateOf(app, event, item);
    const badge = {
      live: `<span class="cam-now">${ui.liveDot(6, color("ok"))}Agora</span>`,
      past: `<span class="cam-past">${icon(app, CHECK, [9, 11], { weight: "bold" })}Concluída</span>`,
      upcoming: "",
    }[state];
    return `<button class="cam-row ${state}" data-key="${item.id}" data-act="go:campus.activity:${item.id}" style="${tint(CATEGORY[item.category].tone)}">
      <time><b>${format.time(item.start)}</b>${when(item.end, `<small>${format.time(item.end)}</small>`)}</time><i class="cam-rail"></i>
      <div><header>${categoryPill(app, item.category)}${audienceChip(item.audience)}${badge}</header><strong>${esc(item.title)}</strong><p>${icon(app, PIN, [10, 14])}<span class="clamp-1">${esc(item.venue)}</span></p></div>
      ${icon(app, { ios: "chevron.right", android: "Rounded.ChevronRight" }, [13, 18], { weight: "semibold", className: "cam-go" })}</button>`;
  }

  function audienceFilter(app, filter) {
    const options = Object.entries(AUDIENCE).map(([id, { label, tone }]) => ({
      id,
      label,
      dot: app.android && (id === filter ? color(tone) : alpha(color(tone), 0.5)),
    }));
    return `<div class="cam-filter">${ui.segmented(app, options, filter, "campus.filter")}</div>`;
  }

  function schedule(app, event) {
    const { filter } = app.data.campus;
    const selected = selectedDay(app, event);
    const list = chronological(event.activities)
      .filter(({ day }) => day === selected)
      .filter(inFilter(filter));
    const split = event.activities.some(({ audience }) => audience !== "everyone");
    return `<section class="cam-schedule fade-up" style="--delay:.26s">${sectionHeader("Cronograma", "Toque num dia para ver as atividades")}
      <div class="cam-days hscroll">${each(daysOf(event), (day) => dayTab(app, event, day, selected))}</div>
      ${when(split, audienceFilter(app, filter))}
      <p class="cam-summary">${weekdayLong(moment(event, selected, 0))} · ${plural(list.length, "atividade", "atividades")}</p>
      <div class="cam-list">${each(list, (item) => activityRow(app, event, item)) || '<p class="cam-none">Nenhuma atividade para este filtro.</p>'}</div></section>`;
  }

  const hubHeader = (app, event) =>
    `<header class="cam-header fade-up" style="--delay:.02s">${when(event.edition, `<small>${esc(event.edition)}</small>`)}<small>${dateRange(event)}</small>${when(app.android, `<h1>${esc(event.name)}</h1>`)}${when(event.tagline, `<p>${esc(event.tagline)}</p>`)}</header>`;

  const androidBar = (title = "") =>
    `<div class="cam-bar"><button data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>${title}</strong><span></span></div>`;

  // Android draws nothing when the event or the activity it was opened with is gone.
  const blank = '<div class="cam-blank"></div>';

  function hub(app) {
    const event = eventOf(app);
    if (!event) return blank;
    const { leaving } = app.data.campus;
    const body = `${when(app.android, androidBar())}${hubHeader(app, event)}${hubHero(app, event)}${quickLinks(app, event)}${schedule(app, event)}
      ${when(event.credit, `<p class="cam-credit fade-up" style="--delay:.32s">${esc(event.credit)}</p>`)}`;
    const page = ui.page(app, {
      className: "cam-page",
      refresh: "campus.refresh",
      ...(app.ios ? { title: event.name, large: true, back: true } : {}),
      backdrop: `<div class="cam-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`,
      body,
    });
    return `${page}${when(showsWelcome(app) || leaving, welcome(app, event))}`;
  }

  // ---------- Detail pages ----------

  // iOS keeps the large title unless the page was opened from an activity, whose title is inline.
  function detailPage(app, { title, tone, inline, subtitle, body }) {
    const fromActivity = app.stack.at(-2)?.name === "campus.activity";
    const intro = when(
      subtitle,
      `<p class="cam-subtitle fade-up" style="--delay:.02s">${subtitle}</p>`,
    );
    return ui.page(app, {
      className: "cam-page",
      ...(app.ios ? { title, back: true, large: !inline && !fromActivity } : {}),
      backdrop: `<div class="cam-tint" style="${tint(tone)}"></div>`,
      body: `${when(app.android, androidBar(title))}<div class="cam-detail">${intro}${body}</div>`,
    });
  }

  function activityHero(app, event, item) {
    const { label, mesh, tone, icon: names } = CATEGORY[item.category];
    const range = item.end
      ? `${format.time(item.start)} – ${format.time(item.end)}`
      : format.time(item.start);
    const meta = (symbol, name, value) =>
      `<div><small>${icon(app, symbol, [10, 13])}${name}</small><p class="clamp-1">${esc(value)}</p></div>`;
    return `<div class="cam-activity-hero scale-in" style="--delay:.02s;${tint(tone)}">${ui.mesh(mesh)}<i class="cam-veil"></i>
      <header><span>${icon(app, names, [10, 13], { weight: "bold" })}${label}</span>${audienceChip(item.audience)}</header>
      <h1>${esc(item.title)}</h1><hr><footer>${meta({ ios: "clock", android: "Outlined.Schedule" }, "Horário", `${weekdayShort(startsAt(event, item))} · ${range}`)}${meta(PIN, "Local", item.venue)}</footer></div>`;
  }

  function activityHosts(event, item) {
    const row = (name) => {
      const role = event.speakers.find((speaker) => speaker.name === name)?.role;
      return `<div>${avatar(name)}<span><strong>${esc(name)}</strong><small>${esc(role ?? "Convidado(a) · entidade")}</small></span></div>`;
    };
    const title = item.speakers.length > 1 ? "Responsáveis" : "Responsável";
    return `<section class="fade-up" style="--delay:.18s">${sectionHeader(title)}<div class="cam-hosts">${each(item.speakers, row)}</div></section>`;
  }

  function activityVenue(app, event, item) {
    const venue = event.venues.find(({ name }) => name === item.venue);
    const tone = venue ? PALETTE[stableIndex(venue.name, PALETTE.length)] : "coral";
    return `<section class="fade-up" style="--delay:.22s">${sectionHeader("Onde acontece")}<button class="cam-where press" data-act="go:campus.venues" style="${tint(tone)}"><i>${icon(app, PIN, [17, 20], { weight: "semibold" })}</i><span><strong>${esc(item.venue)}</strong><small>${esc(venue?.hint ?? "Ver os locais do evento")}</small></span>${icon(app, { ios: "chevron.right", android: "Rounded.ChevronRight" }, [13, 18], { weight: "semibold", className: "cam-go" })}</button></section>`;
  }

  function activityPage(app, id) {
    const event = eventOf(app);
    const item = event?.activities.find((candidate) => candidate.id === id);
    if (!item) return blank;
    const { label, tone } = CATEGORY[item.category];
    const signup = `<div class="cam-signup fade-up" style="--delay:.14s"><i>${icon(app, { ios: "ticket", android: "Outlined.ConfirmationNumber" }, [16, 18], { weight: "semibold" })}</i><p>Requer inscrição prévia — vagas limitadas.</p></div>`;
    return detailPage(app, {
      title: label,
      tone,
      inline: true,
      body: `<div class="cam-activity">${activityHero(app, event, item)}
        ${when(item.details, `<p class="cam-details fade-up" style="--delay:.1s">${esc(item.details)}</p>`)}
        ${when(item.signup, signup)}
        ${when(item.speakers.length, activityHosts(event, item))}
        ${activityVenue(app, event, item)}</div>`,
    });
  }

  function speakersPage(app) {
    const { expanded } = app.data.campus;
    const card = (speaker, index) => {
      const open = speaker.id === expanded;
      const subtitle = [speaker.role, speaker.organization].filter(Boolean).join(" · ");
      return `<button class="cam-speaker fade-up${open ? " open" : ""}" data-key="${speaker.id}" data-act="campus.speaker:${speaker.id}" aria-expanded="${open}" style="--delay:${0.04 + index * 0.03}s"${when(!speaker.bio, " disabled")}>
        <header>${avatar(speaker.name)}<div><p><strong class="clamp-1">${esc(speaker.name)}</strong>${when(speaker.tag, `<em>${esc(speaker.tag)}</em>`)}</p>${when(subtitle, `<small class="clamp-1">${esc(subtitle)}</small>`)}</div>${when(speaker.bio, icon(app, { ios: "chevron.right", android: "Rounded.ChevronRight" }, [13, 18], { weight: "semibold", className: "cam-go" }))}</header>
        ${when(speaker.bio, `<div class="cam-bio"><p>${esc(speaker.bio)}</p></div>`)}</button>`;
    };
    return detailPage(app, {
      title: "Convidados",
      tone: "violet",
      subtitle: "Docentes, egressos e profissionais que compartilham o evento com você.",
      body: `<div class="cam-speakers">${(eventOf(app)?.speakers ?? []).map(card).join("")}</div>`,
    });
  }

  function workshopCard(app, workshop) {
    const { tone } = AUDIENCE[workshop.audience];
    const chip = (names, text) => `<span>${icon(app, names, [10.5, 13])}<b>${esc(text)}</b></span>`;
    const signup = workshop.slots
      ? `Inscrição · ${plural(workshop.slots, "vaga", "vagas")}`
      : "Inscrição";
    const badge = workshop.signup
      ? `<em class="signup">${icon(app, { ios: "ticket", android: "Outlined.ConfirmationNumber" }, [11, 13], { weight: "semibold" })}${signup}</em>`
      : `<em>${icon(app, CHECK, [10, 12], { weight: "bold" })}Todos já inscritos</em>`;
    return `<article class="cam-workshop" style="${tint(tone)}"><header><i>${icon(app, CATEGORY.workshop.icon, [16, 19], { weight: "semibold" })}</i><strong>${esc(workshop.title)}</strong></header>
      ${when(workshop.details, `<p>${esc(workshop.details)}</p>`)}
      <div>${when(workshop.instructors, chip({ ios: "person", android: "Outlined.Person" }, workshop.instructors))}${when(workshop.venue, chip(PIN, workshop.venue))}</div>
      <footer>${badge}${audienceChip(workshop.audience)}</footer></article>`;
  }

  function workshopsPage(app) {
    const list = eventOf(app)?.workshops ?? [];
    const groups = [
      ["freshmen", "Para calouros"],
      ["veterans", "Para veteranos"],
      ["everyone", "Para todo mundo"],
    ]
      .map(([id, title]) => [title, list.filter(({ audience }) => audience === id)])
      .filter(([, items]) => items.length);
    return detailPage(app, {
      title: "Oficinas",
      tone: "teal",
      subtitle: "Mão na massa — teoria e prática ao longo do evento.",
      body: groups
        .map(
          ([title, items], index) =>
            `<section class="cam-workshops fade-up" style="--delay:${0.06 + index * 0.06}s">${when(groups.length > 1, sectionHeader(title))}${each(items, (item) => workshopCard(app, item))}</section>`,
        )
        .join(""),
    });
  }

  // The pins follow the map as it zooms but keep their own size.
  function campusMap(app, event) {
    const { venue: selected, map } = app.data.campus;
    const pin = (venue, index) => {
      if (venue.x == null || venue.y == null) return "";
      const active = venue.id === selected;
      const place = `left:${venue.x * map.zoom + map.x}%;top:${venue.y * map.zoom + map.y}%`;
      return `<button class="cam-pin${active ? " active" : ""}" data-key="${venue.id}" data-act="campus.pin:${venue.id}" aria-label="${esc(venue.short ?? venue.name)}" style="${place};${tint(PALETTE[index % PALETTE.length])}">${when(active, `<b>${esc(venue.short ?? venue.name)}</b>`)}<i>${icon(app, { ios: "mappin", android: "Filled.LocationOn" }, active ? [14, 16] : [11, 13], { weight: "bold" })}</i></button>`;
    };
    return `<div class="cam-map scale-in${map.dragging ? " dragging" : ""}" style="--delay:.04s" data-scrub="campus.map"><i style="transform:translate(${map.x}%,${map.y}%) scale(${map.zoom})"></i>${event.venues.map(pin).join("")}</div>`;
  }

  function venuesPage(app) {
    const event = eventOf(app);
    if (!event) return blank;
    const row = (venue, index) => {
      const count = event.activities.filter((item) => item.venue === venue.name).length;
      return `<button data-act="campus.venue:${venue.id}" style="${tint(PALETTE[index % PALETTE.length])}"><i>${icon(app, PIN, [15, 18], { weight: "semibold" })}</i><span><strong class="clamp-1">${esc(venue.name)}</strong>${when(venue.hint, `<small class="clamp-1">${esc(venue.hint)}</small>`)}</span>${when(count, `<b>${count}</b>`)}</button>`;
    };
    const mapped = event.venues.some(({ x, y }) => x != null && y != null);
    return detailPage(app, {
      title: "Locais",
      tone: "amber",
      subtitle: "Onde tudo acontece no campus.",
      body: `${mapped ? campusMap(app, event) : ""}<section class="fade-up" style="--delay:.1s">${sectionHeader("Espaços")}<div class="cam-venues">${event.venues.map(row).join("")}</div></section>`,
    });
  }

  const STRIP_MESHES = ["warm", "rose", "cool", "sun", "fresh"];

  function organizationsPage(app) {
    const card = (organization, index) =>
      `<article class="cam-organization fade-up" style="--delay:${0.04 + index * 0.03}s;${tint(PALETTE[index % PALETTE.length])}"><i>${ui.mesh(STRIP_MESHES[index % STRIP_MESHES.length])}${icon(app, { ios: "person.3", android: "Outlined.Groups" }, [18, 24], { weight: "semibold" })}</i><div><header><strong class="clamp-1">${esc(organization.name)}</strong>${when(organization.tag, `<em>${esc(organization.tag)}</em>`)}</header>${when(organization.fullName, `<small>${esc(organization.fullName)}</small>`)}${when(organization.details, `<p>${esc(organization.details)}</p>`)}</div></article>`;
    return detailPage(app, {
      title: "Entidades",
      tone: "magenta",
      subtitle: "Os coletivos que constroem a vida do curso — e te esperam de braços abertos.",
      body: `<div class="cam-organizations">${(eventOf(app)?.organizations ?? []).map(card).join("")}</div>`,
    });
  }

  // ---------- Behaviour ----------

  // Moves the phone's clock second by second while an event page is open, so the countdown, the
  // live badges and the change from "upcoming" to "live" happen on screen.
  function startClock(app) {
    const data = app.data.campus;
    if (data.ticking) return;
    data.ticking = true;
    const tick = () => {
      if (!app.current?.name.startsWith("campus")) {
        data.ticking = false;
        return;
      }
      if (!document.body.classList.contains("paused")) app.setNow(app.now.getTime() + 1000);
      app.after(1000, tick);
    };
    app.after(1000, tick);
  }

  // What an organizer changed since the event was last fetched.
  function moveRoom({ activities: list }) {
    list.find(({ id }) => id === "u6").venue = "PAT 30 — Módulo 3";
  }

  // Keeps the zoomed map covering its frame.
  const clampPan = (pan, zoom) => Math.min(0, Math.max(100 * (1 - zoom), pan));

  const actions = {
    open(app) {
      app.push("campus");
      startClock(app);
    },
    enter(app) {
      const data = app.data.campus;
      Object.assign(data, { seen: true, leaving: true });
      app.after(500, () => {
        data.leaving = false;
      });
    },
    day(app, day) {
      app.data.campus.day = Number(day);
    },
    filter(app, filter) {
      app.data.campus.filter = filter;
    },
    // A failed refresh says nothing and keeps the event already on screen.
    refresh(app) {
      app.refresh(() => {
        if (!app.offline && app.outcome !== "campus.refresh-error") moveRoom(app.data.campus.event);
      });
    },
    speaker(app, id) {
      const data = app.data.campus;
      data.expanded = data.expanded === id ? null : id;
    },
    pin(app, id) {
      const data = app.data.campus;
      data.venue = data.venue === id ? null : id;
    },
    venue(app, id) {
      app.data.campus.venue = id;
    },
    // Double tap zooms the map in and out around the finger; dragging moves it while zoomed.
    map(app, _, { phase, x, y }) {
      const { map } = app.data.campus;
      const point = { x: x * 100, y: y * 100 };
      if (phase === "start") map.from = { ...point, panX: map.x, panY: map.y };
      const moved = Math.hypot(point.x - map.from.x, point.y - map.from.y) > 2;
      map.dragging = phase === "move" && moved && map.zoom > 1;
      if (map.dragging) {
        map.x = clampPan(map.from.panX + point.x - map.from.x, map.zoom);
        map.y = clampPan(map.from.panY + point.y - map.from.y, map.zoom);
      }
      if (phase !== "end" || moved) return;
      const now = performance.now();
      if (now - map.tapped < 350) zoomMap(map, point);
      map.tapped = now;
    },
  };

  function zoomMap(map, point) {
    const zoom = map.zoom > 1 ? 1 : 2;
    map.x = clampPan(point.x - (point.x - map.x) * (zoom / map.zoom), zoom);
    map.y = clampPan(point.y - (point.y - map.y) * (zoom / map.zoom), zoom);
    map.zoom = zoom;
  }

  // ---------- States ----------

  // Opens event pages over Hoje, with the welcome already seen.
  const visit = (path, change) => (app) => {
    app.flags.campus_event = true;
    app.data.campus.seen = true;
    change?.(app);
    app.tab("home", path);
    startClock(app);
  };
  const hubState = (change) => visit(["campus"], change);
  const detail = (screen, change) => visit(["campus", screen], change);
  const activityState = (id, change) => detail(["campus.activity", id], change);
  const firstVisit = (change) =>
    hubState((app) => {
      app.data.campus.seen = false;
      change?.(app);
    });
  const onHome = (change) => (app) => {
    app.flags.campus_event = true;
    change?.(app);
    app.tab("home");
  };
  const during = (starts, now) => (app) => {
    app.data.campus.event.starts = starts;
    if (now) app.setNow(now);
  };
  const withEvent = (values) => (app) => Object.assign(app.data.campus.event, values);
  const both =
    (...changes) =>
    (app) => {
      for (const change of changes) change(app);
    };
  const using = (values) => (app) => Object.assign(app.data.campus, values);

  const LONG_NAME = {
    name: "Semana Universitária de Ciência, Tecnologia e Inovação do Semiárido",
    edition: "XII",
  };
  const BARE = { edition: null, tagline: null, institution: null, credit: null };
  const NO_SECTIONS = { speakers: [], workshops: [], venues: [], organizations: [] };

  feature("campus", {
    data: () => ({
      event: createEvent(), // null when the university features none
      seen: false, // whether the welcome of this edition already played
      leaving: false, // the welcome is fading out
      day: null, // the schedule's day; null follows the clock
      filter: "everyone",
      ticking: false, // whether the per-second clock runs
      expanded: null, // the speaker whose bio is open
      venue: null, // the pin picked on the map
      map: { zoom: 1, x: 0, y: 0, dragging: false, from: null, tapped: -Infinity },
    }),
    screens: {
      campus: {
        ios: hub,
        android: hub,
        tabBar: (app) => !showsWelcome(app),
        statusBar: (app) => (showsWelcome(app) ? "light" : undefined),
      },
      "campus.activity": { ios: activityPage, android: activityPage },
      "campus.speakers": { ios: speakersPage, android: speakersPage },
      "campus.workshops": { ios: workshopsPage, android: workshopsPage },
      "campus.venues": { ios: venuesPage, android: venuesPage },
      "campus.organizations": { ios: organizationsPage, android: organizationsPage },
    },
    actions,
    outcomes: [["campus.refresh-error", "Campus event: refreshing it fails"]],
    catalog: [
      {
        group: "Campus",
        id: "campus",
        title: "SIECOMP",
        icon: "ticket",
        states: [
          { heading: "On Hoje" },
          {
            id: "campus-event.card-upcoming",
            label: "Before the event",
            note: "The card needs the campus_event flag and a featured event.",
            run: onHome(),
          },
          { id: "campus-event.card-live", label: "During the event", run: onHome(during(LIVE)) },
          { id: "campus-event.card-ended", label: "After the event", run: onHome(during(ENDED)) },
          {
            id: "campus-event.card-long-name",
            label: "Long name",
            run: onHome(withEvent(LONG_NAME)),
          },
          {
            id: "campus-event.card-bare",
            label: "Name and dates only",
            run: onHome(withEvent(BARE)),
          },
          {
            id: "campus-event.card-hidden",
            label: "No featured event",
            note: "The flag is on but the university features no event, so Hoje shows no card.",
            run: onHome(using({ event: null })),
          },
          { heading: "Welcome, first visit" },
          { id: "campus-event.welcome-upcoming", label: "Before the event", run: firstVisit() },
          {
            id: "campus-event.welcome-live",
            label: "During the event",
            run: firstVisit(during(LIVE)),
          },
          {
            id: "campus-event.welcome-ended",
            label: "After the event",
            run: firstVisit(during(ENDED)),
          },
          {
            id: "campus-event.welcome-long-name",
            label: "Long name",
            run: firstVisit(withEvent(LONG_NAME)),
          },
          {
            id: "campus-event.welcome-bare",
            label: "Name and dates only",
            run: firstVisit(withEvent(BARE)),
          },
          { heading: "Event, later visits" },
          { id: "campus-event.upcoming", label: "Counting down", run: hubState() },
          {
            id: "campus-event.starting",
            label: "Ten seconds to go",
            note: "Wait for it: the page goes live on its own.",
            run: hubState(during(UPCOMING, "2026-10-05T07:59:50")),
          },
          { id: "campus-event.live", label: "Live, two at once", run: hubState(during(LIVE)) },
          {
            id: "campus-event.live-between",
            label: "Live, next one up",
            run: hubState(during(LIVE, "2026-10-01T12:20")),
          },
          {
            id: "campus-event.live-filter-over",
            label: "Live, nothing left in the filter",
            note: "Both apps then show the last activity as “A seguir”, although it is over.",
            run: hubState(
              both(during(LIVE, "2026-10-02T18:00"), using({ filter: "veterans" }), (app) => {
                app.data.campus.event.activities.push(
                  activity("x9", 4, at(18), at(20), "dynamic", "freshmen", {
                    title: "Confraternização dos calouros",
                    venue: "Praça do Borogodó",
                    speakers: ["Atlética Ecomp"],
                  }),
                );
              }),
            ),
          },
          { id: "campus-event.ended", label: "Over", run: hubState(during(ENDED)) },
          { heading: "Schedule" },
          {
            id: "campus-event.day-past",
            label: "A day already over",
            run: hubState(both(during(LIVE), using({ day: 1 }))),
          },
          {
            id: "campus-event.day-ahead",
            label: "A day ahead",
            run: hubState(both(during(LIVE), using({ day: 4 }))),
          },
          {
            id: "campus-event.filter-freshmen",
            label: "Only for freshmen",
            run: hubState(both(during(LIVE), using({ filter: "freshmen" }))),
          },
          {
            id: "campus-event.filter-veterans",
            label: "Only for veterans",
            run: hubState(using({ filter: "veterans" })),
          },
          {
            id: "campus-event.filter-empty",
            label: "Nothing for the filter that day",
            run: hubState(
              both(using({ day: 1, filter: "freshmen" }), (app) => {
                const { event } = app.data.campus;
                event.activities = event.activities.filter(({ id }) => !["t4", "t7"].includes(id));
              }),
            ),
          },
          {
            id: "campus-event.no-audiences",
            label: "Everything is for everyone",
            note: "Without separate audiences the filter goes away.",
            run: hubState((app) => {
              for (const item of app.data.campus.event.activities) item.audience = "everyone";
            }),
          },
          { heading: "Smaller events" },
          {
            id: "campus-event.three-sections",
            label: "Three sections",
            run: hubState(withEvent({ workshops: [] })),
          },
          {
            id: "campus-event.schedule-only",
            label: "Only the schedule",
            run: hubState(both(during(ENDED), withEvent(NO_SECTIONS))),
          },
          {
            id: "campus-event.one-day",
            label: "One day, no extra texts",
            run: hubState((app) => {
              const { event } = app.data.campus;
              Object.assign(event, BARE, { organizations: event.organizations.slice(0, 1) });
              event.activities = event.activities.filter(({ day }) => day === 0);
            }),
          },
          { heading: "Refreshing" },
          {
            id: "campus-event.refreshing",
            label: "Refreshing",
            note: "Drag the page down to do it yourself. If it fails, both apps keep the saved event and say nothing.",
            run: hubState(both(during(LIVE), actions.refresh)),
          },
          {
            id: "campus-event.room-changed",
            label: "A room changed",
            note: "“EcompJr” moved to PAT 30. The new room replaces the old one, with no notice.",
            run: hubState(both(during(LIVE), (app) => moveRoom(app.data.campus.event))),
          },
          {
            id: "campus-event.no-event",
            label: "Event gone",
            only: "android",
            note: "Android draws an empty page when it has no saved event. iOS opens the copy Hoje hands it.",
            run: hubState(using({ event: null })),
          },
          { heading: "Activity" },
          { id: "campus-event.detail.activity-quest", label: "Quest", run: activityState("s1") },
          {
            id: "campus-event.detail.activity-workshop",
            label: "Workshop, sign-up needed",
            run: activityState("t1"),
          },
          {
            id: "campus-event.detail.activity-lecture",
            label: "Talk, two hosts",
            run: activityState("u8"),
          },
          {
            id: "campus-event.detail.activity-presentation",
            label: "Presentation online, no end time",
            run: activityState("s4"),
          },
          {
            id: "campus-event.detail.activity-dynamic",
            label: "Group activity",
            run: activityState("t4"),
          },
          {
            id: "campus-event.detail.activity-other",
            label: "Other, no description or host",
            run: activityState("u3"),
          },
          {
            id: "campus-event.detail.activity-gone",
            label: "Activity removed",
            only: "android",
            note: "Android draws an empty page when the activity left the event. iOS keeps the copy it opened.",
            run: activityState("removed"),
          },
          { heading: "Speakers" },
          { id: "campus-event.detail.speakers", label: "Everyone", run: detail("campus.speakers") },
          {
            id: "campus-event.detail.speakers-open",
            label: "A bio open",
            run: detail("campus.speakers", using({ expanded: "sp2" })),
          },
          {
            id: "campus-event.detail.speakers-sparse",
            label: "Missing details",
            run: detail(
              "campus.speakers",
              withEvent({
                speakers: [
                  { id: "sp7", name: "Helena Bastos", role: "Advogada" },
                  { id: "sp8", name: "AERI", organization: "UEFS", tag: "Assessoria" },
                  { id: "sp9", name: "Daniel Assis" },
                ],
              }),
            ),
          },
          { heading: "Workshops" },
          {
            id: "campus-event.detail.workshops",
            label: "By audience",
            run: detail("campus.workshops"),
          },
          {
            id: "campus-event.detail.workshops-signup",
            label: "One place left, or unknown",
            run: detail("campus.workshops", (app) => {
              const list = app.data.campus.event.workshops;
              Object.assign(list[2], { slots: 1 });
              Object.assign(list[3], { slots: undefined, audience: "everyone" });
              list.splice(0, 1);
            }),
          },
          {
            id: "campus-event.detail.workshops-one-group",
            label: "A single audience",
            run: detail("campus.workshops", (app) => app.data.campus.event.workshops.splice(2)),
          },
          { heading: "Venues" },
          { id: "campus-event.detail.venues", label: "Map and list", run: detail("campus.venues") },
          {
            id: "campus-event.detail.venues-selected",
            label: "A pin selected",
            run: detail("campus.venues", using({ venue: "v3" })),
          },
          {
            id: "campus-event.detail.venues-zoomed",
            label: "Zoomed in",
            note: "Double tap the map to zoom, then drag it.",
            run: detail("campus.venues", (app) => {
              app.data.campus.venue = "v5";
              zoomMap(app.data.campus.map, { x: 50, y: 46 });
            }),
          },
          {
            id: "campus-event.detail.venues-list",
            label: "No map",
            note: "The map shows only when the venues have coordinates.",
            run: detail("campus.venues", (app) => {
              for (const venue of app.data.campus.event.venues)
                Object.assign(venue, { x: null, y: null });
            }),
          },
          {
            id: "campus-event.detail.venues-from-activity",
            label: "Opened from an activity",
            note: "iOS then keeps the small title.",
            run: visit(["campus", ["campus.activity", "s1"], "campus.venues"]),
          },
          { heading: "Student groups" },
          {
            id: "campus-event.detail.organizations",
            label: "Everyone",
            run: detail("campus.organizations"),
          },
          {
            id: "campus-event.detail.organizations-sparse",
            label: "Missing details",
            run: detail(
              "campus.organizations",
              withEvent({
                organizations: [
                  { id: "og7", name: "Grupo de Robótica", tag: "Projeto" },
                  { id: "og8", name: "PET Engenharias", fullName: "Programa de Educação Tutorial" },
                  { id: "og9", name: "Coral Ecomp" },
                ],
              }),
            ),
          },
        ],
      },
    ],
  });

  parts.campusEventCard = homeCard;
})();
