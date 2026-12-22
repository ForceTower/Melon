// The synthetic student every state starts from. Nothing here is a real record. Features add
// their own detail in their `data`; anything two features show lives here so it always agrees.
(() => {
  // Remote feature flags, by their PostHog keys. The two seasonal ones start off, as on a normal
  // day; the Simulate panel turns any of them on or off.
  const flags = {
    enrollment: true,
    enrollment_certificate: true,
    academic_history: true,
    paradoxo: true,
    materials: true,
    library: true,
    course_progress: true,
    commute: true,
    evaluation_reminders: true,
    qr_connect: true,
    campus_event: false,
    retrospective: false,
  };

  const grade = (label, name, value = null, date = null) => ({ label, name, value, date });

  // `color` indexes the iOS palette; Android derives its own from the code (ui.disciplineColor).
  const disciplines = () => [
    {
      id: "d1",
      code: "EXA805",
      name: "Algoritmos e Programação II",
      short: "Algoritmos II",
      teacher: "Camila Ribeiro",
      hours: 60,
      missed: 2,
      average: 8.3,
      color: 0,
      grades: [
        grade("AV1", "Avaliação I", 8.3, "2026-09-09"),
        grade("AV2", "Avaliação II", null, "2026-10-21"),
        grade("AV3", "Avaliação III", null, "2026-12-02"),
      ],
    },
    {
      id: "d2",
      code: "EXA704",
      name: "Cálculo Diferencial II",
      short: "Cálculo II",
      teacher: "Adriana Matos",
      hours: 75,
      missed: 4,
      average: 7.2,
      color: 1,
      grades: [
        grade("AV1", "Avaliação I", 7.2, "2026-09-15"),
        grade("AV2", "Avaliação II", null, "2026-10-13"),
        grade("AV3", "Avaliação III", null, "2026-12-08"),
      ],
    },
    {
      id: "d3",
      code: "EXA412",
      name: "Física II",
      short: "Física II",
      teacher: "João Nascimento",
      hours: 75,
      missed: 4,
      average: 7.9,
      color: 3,
      groups: "Te · Pr",
      grades: [
        grade("AV1", "Avaliação I", 6.8, "2026-09-22"),
        grade("AV2", "Avaliação II", null, "2026-10-27"),
        grade("LAB", "Laboratório", 9.0),
      ],
    },
    {
      id: "d4",
      code: "EXA807",
      name: "Programação Orientada a Objetos",
      short: "POO",
      teacher: "Rafael Almeida",
      hours: 60,
      missed: 8,
      average: null,
      color: 2,
      grades: [grade("AV1", "Avaliação I"), grade("AV2", "Avaliação II")],
    },
    {
      id: "d5",
      code: "EXA902",
      name: "Estatística",
      short: "Estatística",
      teacher: "Laís Pinheiro",
      hours: 60,
      missed: 1,
      average: 9.1,
      color: 4,
      grades: [
        grade("AV1", "Avaliação I", 9.1, "2026-09-11"),
        grade("AV2", "Avaliação II", null, "2026-10-23"),
      ],
    },
  ];

  const pastSemesters = () => [
    {
      id: "20252",
      code: "2025.2",
      disciplines: [
        {
          id: "p1",
          code: "EXA801",
          name: "Algoritmos e Programação I",
          teacher: "Camila Ribeiro",
          hours: 60,
          missed: 4,
          average: 7.9,
          final: 7.9,
          approved: true,
          color: 0,
          grades: [],
        },
        {
          id: "p2",
          code: "TEC401",
          name: "Circuitos Digitais",
          teacher: "Paulo Serra",
          hours: 60,
          missed: 8,
          average: 4.1,
          final: 4.4,
          approved: false,
          finals: true,
          color: 1,
          grades: [],
        },
        {
          id: "p3",
          code: "LET502",
          name: "Libras: Noções Básicas",
          teacher: "Lidineia Barreiros",
          hours: 45,
          missed: 3,
          average: 9.4,
          final: 9.4,
          approved: true,
          color: 2,
          grades: [],
        },
      ],
    },
  ];

  // Monday to Sunday. `start` and `end` are minutes into the day.
  const at = (hours, minutes = 0) => hours * 60 + minutes;
  const lesson = (id, discipline, start, end, place, topic) => ({
    id,
    discipline,
    start,
    end,
    ...place,
    topic,
  });
  const week = () => [
    [
      lesson("mon1", "d1", at(7), at(8, 40), { room: "LC-03", module: "MT", campus: "Feira" }),
      lesson("mon2", "d2", at(8, 40), at(10, 20), { room: "MT-14", module: "MT", campus: "Feira" }),
      lesson("mon3", "d4", at(14), at(15, 40), { room: "LC-01" }),
    ],
    [
      lesson("tue1", "d3", at(8, 40), at(10, 20), { room: "PV-22", module: "PV", campus: "Feira" }),
      lesson("tue2", "d2", at(10, 20), at(12), { room: "MT-14", module: "MT", campus: "Feira" }),
      lesson("tue3", "d5", at(15, 40), at(17, 20), {}),
    ],
    [
      lesson("wed1", "d1", at(7), at(8, 40), { room: "LC-03", module: "MT", campus: "Feira" }),
      lesson("wed2", "d4", at(10, 20), at(12), {
        room: "PC-12",
        module: "Pavilhão Central de aulas",
        campus: "Feira",
      }),
      lesson("wed3", "d4", at(14), at(17, 20), { title: "Laboratório de POO", campus: "Online" }),
    ],
    [
      lesson("thu1", "d1", at(8), at(9, 40), { room: "LC-03", module: "MT", campus: "Feira" }),
      lesson(
        "thu2",
        "d2",
        at(10, 20),
        at(12),
        { room: "PP-201", module: "Pavilhão de aula padrão 2° andar", campus: "Feira" },
        "Integrais por partes",
      ),
      lesson(
        "thu3",
        "d4",
        at(14),
        at(15, 40),
        { room: "LC-01", module: "LC", campus: "Feira" },
        "Herança vs composição",
      ),
      lesson("thu4", "d3", at(16, 20), at(18), { room: "PV-22", module: "PV", campus: "Feira" }),
    ],
    [
      lesson("fri1", "d5", at(8, 40), at(10, 20), { room: "MT-09" }),
      lesson("fri2", "d3", at(10, 20), at(12), {
        title: "Física II (Prática)",
        module: "PV",
        campus: "Feira",
      }),
    ],
    [],
    [],
  ];

  // origin: campus | discipline | direct | secretariat | app
  const messages = () => [
    {
      id: "m1",
      origin: "campus",
      sender: "Reitoria UEFS",
      at: "2026-10-01T05:41",
      unread: true,
      starred: false,
      body: "Prezadxs estudantes,\n\nConfirmamos o retorno das atividades presenciais na próxima terça-feira, 13 de outubro, após o recesso do feriado.\n\nA secretaria está disponível para tirar dúvidas sobre trancamento e matrícula extemporânea até sexta-feira. Confira o calendário em uefs.br/calendario-2026-2.\n\nAtenciosamente,\nReitoria UEFS",
      attachments: [],
    },
    {
      id: "m2",
      origin: "discipline",
      discipline: "d1",
      sender: "Camila Ribeiro",
      at: "2026-10-01T04:29",
      unread: true,
      starred: true,
      body: "Pessoal,\n\nSubi o gabarito comentado da primeira avaliação no moodle. Qualquer dúvida, usem o fórum da disciplina ou me procurem no início da aula de segunda.\n\nA média da turma foi 6.2 — vamos revisar ponteiros duplos com calma na quarta.\n\nAbs,\nCamila",
      attachments: [
        {
          id: "a1",
          kind: "pdf",
          name: "gabarito-av1-algi.pdf",
          url: "https://example.org/gabarito-av1-algi.pdf",
        },
      ],
    },
    {
      id: "m3",
      origin: "direct",
      sender: "Beatriz Sampaio",
      at: "2026-09-30T14:41",
      unread: true,
      starred: false,
      body: "Mariana,\n\nNotei que você não compareceu ao laboratório 03 ontem. Se foi alguma questão de saúde ou imprevisto, me avise em particular para que eu possa ajustar a nota de participação.\n\nAtt,\nBeatriz",
      attachments: [],
    },
    {
      id: "m4",
      origin: "app",
      subject: "Novidade: notas da prática e teórica separadas",
      sender: "UNES",
      at: "2026-09-30T05:41",
      unread: false,
      starred: false,
      body: "Olá,\n\nA partir desta semana, disciplinas com múltiplas turmas mostram professores, notas e anexos separados por turma.\n\nComo sempre, nos escrevam se encontrarem algo estranho — este app é feito por alunos para alunos.\n\n— UNES",
      attachments: [
        { id: "a2", kind: "image", name: "preview.png", url: "https://example.org/preview.png" },
      ],
    },
    {
      id: "m5",
      origin: "discipline",
      discipline: "d4",
      sender: "Rafael Almeida",
      at: "2026-09-28T09:41",
      unread: false,
      starred: false,
      body: "Pessoal,\n\nAdicionei dois capítulos do Bloch (Effective Java) e o slide atualizado sobre mixins ao repositório da disciplina. Recomendo muito a leitura antes da aula de quinta.",
      attachments: [
        {
          id: "a3",
          kind: "pdf",
          name: "effective-java-cap3.pdf",
          url: "https://example.org/cap3.pdf",
        },
        {
          id: "a4",
          kind: "pdf",
          name: "effective-java-cap4.pdf",
          url: "https://example.org/cap4.pdf",
        },
        {
          id: "a5",
          kind: "link",
          name: "Slides — mixins 2026",
          url: "https://drive.google.com/mixins-2026",
        },
      ],
    },
    {
      id: "m6",
      origin: "secretariat",
      sender: "Secretaria Acadêmica",
      at: "2026-09-27T09:41",
      unread: false,
      starred: false,
      body: "Caros estudantes,\n\nConvidamos vocês para uma roda de conversa sobre Transtorno do Espectro Autista (TEA), organizada pelo núcleo de acessibilidade.\n\nData: 9 de outubro, 14h.\nLocal: Auditório Central.",
      attachments: [],
    },
    {
      id: "m7",
      origin: "campus",
      sender: "Comunicação UEFS",
      at: "2026-09-20T09:41",
      unread: false,
      starred: false,
      body: "Estudantes,\n\nDevido à greve anunciada dos transportes municipais para o dia 24/09, as aulas presenciais serão opcionais. Os professores foram orientados a não aplicar avaliações.",
      attachments: [],
    },
    {
      id: "m8",
      origin: "app",
      subject: "Bem-vinda ao UNES",
      sender: "UNES",
      at: "2026-08-24T09:41",
      unread: false,
      starred: false,
      body: "Oi, Mariana!\n\nSeja bem-vinda ao UNES. Se precisar de algo ou tiver sugestões, nos mande uma mensagem direto por aqui — respondemos rápido.\n\nBons estudos!\n— Equipe UNES",
      attachments: [],
    },
  ];

  // scope: general | class | faculty · origin: manual | evaluation | finalExam | secondCall
  const events = () => [
    {
      id: "e0",
      summary: "Feriado — Independência do Brasil",
      start: "2026-09-07",
      fixed: true,
      closed: true,
      scope: "general",
      origin: "manual",
    },
    {
      id: "e1",
      summary: "Período para trancamento de disciplinas — Estudante",
      start: "2026-09-27",
      end: "2026-10-04",
      scope: "general",
      origin: "manual",
    },
    {
      id: "e3",
      summary: "Feriado — Nossa Senhora Aparecida",
      start: "2026-10-12",
      fixed: true,
      closed: true,
      scope: "general",
      origin: "manual",
    },
    {
      id: "e2",
      summary: "AV2 — Cálculo Diferencial II",
      start: "2026-10-13",
      scope: "class",
      origin: "evaluation",
      discipline: "d2",
    },
    {
      id: "e4",
      summary: "Semana de aulas especiais — Engenharia",
      start: "2026-10-19",
      end: "2026-10-23",
      scope: "faculty",
      origin: "manual",
    },
    {
      id: "e9",
      summary: "Feriado — Finados",
      start: "2026-11-02",
      fixed: true,
      closed: true,
      scope: "general",
      origin: "manual",
    },
    {
      id: "e5",
      summary: "Período de Demanda para a Matrícula Web — Estudante",
      start: "2026-09-28",
      end: "2026-10-05",
      scope: "general",
      origin: "manual",
    },
    {
      id: "e7",
      summary: "Segunda chamada",
      start: "2026-12-10",
      scope: "class",
      origin: "secondCall",
    },
    {
      id: "e6",
      summary: "Período de prova final",
      start: "2026-12-14",
      end: "2026-12-18",
      scope: "general",
      origin: "finalExam",
    },
    {
      id: "e8",
      summary: "Encerramento do semestre",
      start: "2026-12-19",
      scope: "general",
      origin: "manual",
    },
  ];

  // category: task | study | life
  const personalEvents = () => [
    {
      id: "p1",
      title: "Entregar relatório do Lab 3",
      start: "2026-10-04",
      category: "task",
      discipline: "d3",
      reminder: "dayBefore",
      notes: "Anexar os gráficos do experimento de pêndulo.",
    },
    {
      id: "p2",
      title: "Revisar listas 4 a 6 pra AV2",
      start: "2026-10-06",
      end: "2026-10-08",
      category: "study",
      discipline: "d1",
      reminder: "dayBefore",
      notes: "",
    },
    {
      id: "p3",
      title: "Consulta no dentista",
      start: "2026-10-10",
      category: "life",
      reminder: "dayBefore",
      notes: "14h30 · Centro",
    },
  ];

  // A fresh, independent copy for each launch, so changing it never leaks into the next state.
  function createSample() {
    const sample = {
      // Thursday, 39 minutes before Cálculo II starts.
      now: "2026-10-01T09:41:00",
      student: {
        name: "Mariana Nogueira",
        firstName: "Mariana",
        username: "mariana.nogueira",
        email: "mariana@example.com",
        course: "Engenharia de Computação",
        institution: "UEFS",
        campus: "UEFS · Módulo 5",
        initials: "MN",
      },
      semester: {
        id: "20262",
        code: "2026.2",
        start: "2026-08-03",
        end: "2026-12-19",
        week: 9,
        weeks: 20,
        percent: 43,
        daysLeft: 79,
      },
      // The coefficient (Score) and the attendance shown on Hoje, Turmas and Eu.
      coefficient: { value: 8.5, spark: [7.9, 8.0, 7.7, 8.2, 8.1, 8.5], delta: 0.3 },
      attendance: { percent: 96, remaining: 2 },
      disciplines: disciplines(),
      past: pastSemesters(),
      pending: [
        { id: "20242", code: "2024.2", count: 6 },
        { id: "20241", code: "2024.1", count: 5 },
      ],
      week: week(),
      messages: messages(),
      events: events(),
      personalEvents: personalEvents(),
    };
    // Any discipline by id, current or past, even in a state that empties the lists.
    const everyone = () => [
      ...sample.disciplines,
      ...sample.past.flatMap((semester) => semester.disciplines),
    ];
    const known = everyone();
    sample.discipline = (id) => [...everyone(), ...known].find((item) => item.id === id);
    // The classes of a weekday (0 = Monday) with their discipline attached.
    sample.classesOn = (day) =>
      sample.week[day]
        .map((item) => ({ ...item, day, info: sample.discipline(item.discipline) }))
        .filter(({ info }) => sample.disciplines.includes(info));
    return sample;
  }

  window.UNES = {
    ...window.UNES,
    // Pieces one feature draws inside another's screen, such as the commute card on Hoje.
    parts: {},
    flags,
    createSample,
    unreadMessages: (app) => app.sample.messages.filter(({ unread }) => unread).length,
  };
})();
