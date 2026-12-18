// Hermetic API by default; --proxy explicitly enables production passthrough.
// Run bun run mock. See docs/scenarios.md for controls and device launch commands.

import {
  connectRequests,
  connectedApps,
  disciplines as semesters,
  isDisciplinesScenario,
  isScenarioId,
  messages,
  pilot,
  scenarioCatalog,
  type ScenarioId,
} from "./scenarios";
import {
  enrollmentFixture,
  parseEnrollmentSelections,
  type EnrollmentSelection,
} from "./enrollment-scenarios";

const UPSTREAM = "https://melon.forcetower.dev";

export function createMockHandler(options: { proxy?: boolean; now?: string } = {}) {
  const clockValue = options.now ?? pilot.clock;
  const pinnedNow = Date.parse(clockValue);
  if (!Number.isFinite(pinnedNow) || !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(clockValue))
    throw new Error("Invalid mock clock: use an ISO-8601 timestamp with an explicit offset");
  const now = () => pinnedNow;
  let scenario: ScenarioId = "home.populated";
  const unexpectedRequests: string[] = [];
  const requestCounts: Record<string, number> = {};

  function pad(n: number) {
    return String(n).padStart(2, "0");
  }
  function offsetDate(daysFromNow: number, hour: number, minute: number) {
    const d = new Date(now() - 3 * 3_600_000 + daysFromNow * 86_400_000);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(hour)}:${pad(minute)}:00-03:00`;
  }

  let submitted: { sectionId: number; allowsOther: boolean; waitlist: boolean }[] | null = null;
  const submissionAttempts: EnrollmentSelection[][] = [];

  const disconnectedApps = new Set<string>();
  // The one synthetic connect request: answered once, then gone.
  let connectRequest: { answer: "approved" | "denied" | null; scopes: string[] } = {
    answer: null,
    scopes: [],
  };
  const approvedConnection = (): (typeof connectedApps.list.apps)[number][] =>
    connectRequest.answer === "approved"
      ? [
          {
            id: "4a7c1e9b-2d3f-4b8a-9c6e-1f0a2b3c4d5e",
            name: connectRequests.claim.client.name,
            connectedAt: new Date(now()).toISOString(),
            lastRefreshedAt: null,
            scopes: connectRequest.scopes,
          },
        ]
      : [];
  const liveConnectedApps = () => [
    ...(scenario === "assistants.empty" || scenario === "assistants.connect"
      ? []
      : connectedApps.list.apps.filter((app) => !disconnectedApps.has(app.id))),
    ...approvedConnection(),
  ];

  const slot = (day: number, start: string, end: string) => ({ day, start, end });
  const meeting = (
    kind: string,
    shift: string,
    professors: string[],
    room: string | null,
    slots: ReturnType<typeof slot>[],
  ) => ({ kind, shift, professors, room, slots });

  // day: 1=Mon … 6=Sat. Deliberate test cases: EXA866 T01 is full+queued,
  // TEC502 T01 clashes with EXA427 T01 on Monday, TEC505 T02 has no schedule,
  // CHF336/TEC540 carry unmet prereqs, EXA427 T02 + TEC540 T01 are "quase cheia".
  const disciplines = [
    {
      id: 8000000201,
      code: "EXA427",
      name: "Estruturas de Dados",
      workload: 60,
      mandatory: true,
      gradePeriod: 4,
      suggestion: true,
      prereqs: [{ code: "EXA418", name: "Algoritmos e Programação II", met: true }],
      sections: [
        {
          id: 8000030101,
          label: "T01",
          coursePreferential: true,
          suggestion: true,
          vacancies: 50,
          proposalsCount: 31,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: true,
          meetings: [
            meeting("Teórica", "AFTERNOON", ["Matheus Andrade"], "PAT76 · UEFS", [
              slot(1, "13:30", "15:30"),
              slot(3, "13:30", "15:30"),
            ]),
          ],
        },
        {
          id: 8000030102,
          label: "T02",
          coursePreferential: false,
          suggestion: false,
          vacancies: 50,
          proposalsCount: 47,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "NIGHT", ["Cláudia Ribeiro"], "MA09 · UEFS", [
              slot(2, "18:50", "20:50"),
              slot(4, "18:50", "20:50"),
            ]),
          ],
        },
      ],
    },
    {
      id: 8000000202,
      code: "TEC499",
      name: "Sistemas Digitais",
      workload: 60,
      mandatory: true,
      gradePeriod: 4,
      suggestion: true,
      prereqs: [],
      sections: [
        {
          id: 8000030201,
          label: "T01P01",
          coursePreferential: true,
          suggestion: true,
          vacancies: 40,
          proposalsCount: 22,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "AFTERNOON", ["Roberto Sales"], "PAT54 · UEFS", [
              slot(1, "13:30", "15:30"),
            ]),
            meeting("Prática", "AFTERNOON", ["Roberto Sales"], "Lab. Hardware · UEFS", [
              slot(5, "15:30", "17:30"),
            ]),
          ],
        },
        {
          id: 8000030202,
          label: "T02P02",
          coursePreferential: false,
          suggestion: false,
          vacancies: 40,
          proposalsCount: 12,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "MORNING", ["Roberto Sales"], "PAT55 · UEFS", [
              slot(2, "07:30", "09:30"),
            ]),
            meeting("Prática", "MORNING", ["Helena Past"], "Lab. Hardware · UEFS", [
              slot(4, "09:30", "11:30"),
            ]),
          ],
        },
      ],
    },
    {
      id: 8000000203,
      code: "EXA866",
      name: "Probabilidade e Estatística",
      workload: 60,
      mandatory: true,
      gradePeriod: 4,
      suggestion: true,
      prereqs: [{ code: "EXA412", name: "Cálculo Diferencial e Integral I", met: true }],
      sections: [
        {
          id: 8000030301,
          label: "T01",
          coursePreferential: true,
          suggestion: true,
          vacancies: 45,
          proposalsCount: 45,
          allowsOtherDefault: true,
          waitlistCount: 6,
          selected: true,
          meetings: [
            meeting("Teórica", "MORNING", ["Sônia Vasconcelos"], "MA12 · UEFS", [
              slot(2, "07:30", "09:30"),
              slot(4, "07:30", "09:30"),
            ]),
          ],
        },
        {
          id: 8000030302,
          label: "T02",
          coursePreferential: false,
          suggestion: false,
          vacancies: 45,
          proposalsCount: 39,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "NIGHT", ["Ivan Coutinho"], "MA08 · UEFS", [
              slot(3, "20:50", "22:50"),
              slot(5, "20:50", "22:50"),
            ]),
          ],
        },
      ],
    },
    {
      id: 8000000204,
      code: "TEC502",
      name: "Concorrência e Conectividade",
      workload: 60,
      mandatory: true,
      gradePeriod: 4,
      suggestion: true,
      prereqs: [],
      sections: [
        {
          id: 8000030401,
          label: "T01",
          coursePreferential: true,
          suggestion: false,
          vacancies: 40,
          proposalsCount: 18,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "AFTERNOON", ["Gustavo Lemos"], "PAT80 · UEFS", [
              slot(1, "13:30", "15:30"),
              slot(4, "13:30", "15:30"),
            ]),
          ],
        },
        {
          id: 8000030402,
          label: "T02",
          coursePreferential: false,
          suggestion: false,
          vacancies: 40,
          proposalsCount: 25,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "NIGHT", ["Gustavo Lemos"], "PAT81 · UEFS", [
              slot(1, "18:50", "20:50"),
              slot(3, "18:50", "20:50"),
            ]),
          ],
        },
      ],
    },
    {
      id: 8000000205,
      code: "TEC505",
      name: "Banco de Dados",
      workload: 60,
      mandatory: true,
      gradePeriod: 4,
      suggestion: false,
      prereqs: [],
      sections: [
        {
          id: 8000030501,
          label: "T01",
          coursePreferential: true,
          suggestion: false,
          vacancies: 45,
          proposalsCount: 20,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: true,
          meetings: [
            meeting("Teórica", "MORNING", ["Letícia Moura"], "LCC1 · UEFS", [
              slot(3, "09:30", "11:30"),
              slot(5, "09:30", "11:30"),
            ]),
          ],
        },
        {
          id: 8000030502,
          label: "T02",
          coursePreferential: false,
          suggestion: false,
          vacancies: 45,
          proposalsCount: 3,
          allowsOtherDefault: true,
          waitlistCount: 0,
          selected: false,
          meetings: [meeting("Teórica", "UNDEFINED", [], null, [])],
        },
      ],
    },
    {
      id: 8000000301,
      code: "LET021",
      name: "Inglês Instrumental",
      workload: 30,
      mandatory: false,
      gradePeriod: 0,
      suggestion: false,
      prereqs: [],
      sections: [
        {
          id: 8000030601,
          label: "T01",
          coursePreferential: false,
          suggestion: false,
          vacancies: 35,
          proposalsCount: 14,
          allowsOtherDefault: false,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "AFTERNOON", ["Marina Coelho"], "MOD7 · UEFS", [
              slot(5, "13:30", "15:30"),
            ]),
          ],
        },
      ],
    },
    {
      id: 8000000162,
      code: "CHF336",
      name: "Psicologia Social Comunitária",
      workload: 30,
      mandatory: false,
      gradePeriod: 0,
      suggestion: false,
      prereqs: [{ code: "CHF330", name: "Psicologia Social", met: false }],
      sections: [
        {
          id: 8000030701,
          label: "T01",
          coursePreferential: false,
          suggestion: false,
          vacancies: 50,
          proposalsCount: 8,
          allowsOtherDefault: false,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "NIGHT", ["José Andrade"], "MOD3 · UEFS", [
              slot(2, "18:50", "20:50"),
            ]),
          ],
        },
      ],
    },
    {
      id: 8000000302,
      code: "TEC540",
      name: "Introdução à Inteligência Artificial",
      workload: 60,
      mandatory: false,
      gradePeriod: 0,
      suggestion: false,
      prereqs: [{ code: "EXA427", name: "Estruturas de Dados", met: false }],
      sections: [
        {
          id: 8000030801,
          label: "T01",
          coursePreferential: false,
          suggestion: false,
          vacancies: 30,
          proposalsCount: 27,
          allowsOtherDefault: false,
          waitlistCount: 0,
          selected: false,
          meetings: [
            meeting("Teórica", "AFTERNOON", ["Daniel Prado"], "LCC2 · UEFS", [
              slot(2, "15:30", "17:30"),
              slot(4, "15:30", "17:30"),
            ]),
          ],
        },
      ],
    },
  ];

  // `upcoming` starts in 2 days; `live` started yesterday (today = day 2 of 5)
  // with today's schedule anchored to the current clock — two activities
  // already done, two happening right now, one later today; `ended` wrapped
  // TODAY, 2 hours ago (today = day 5, closing talk just finished). Switching
  // phases bumps the revision so clients replace their (id, revision)-deduped
  // snapshot instead of ignoring the new dates.
  type CampusPhase = "upcoming" | "live" | "ended";
  let campusPhase: CampusPhase = "upcoming";
  // Minutes-since-epoch base so a server restart never reissues a revision the
  // client already stored — clients dedupe snapshots by (id, revision).
  let campusRevision = Math.floor(now() / 60_000) % 1_000_000;

  // Now + `hours`, snapped to the half-hour so mocked times read naturally.
  function offsetHours(hours: number) {
    const d = new Date(now() - 3 * 3_600_000 + hours * 3_600_000);
    d.setUTCMinutes(d.getUTCMinutes() >= 30 ? 30 : 0, 0, 0);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00-03:00`;
  }

  function campusEventPayload() {
    const dayShift = { upcoming: 2, live: -1, ended: -4 }[campusPhase];
    const at = (day: number, hour: number, minute = 0) => offsetDate(dayShift + day, hour, minute);

    const activities = [
      {
        id: "act-quest-da",
        title: "Quest: Dinâmica com o DA",
        details:
          "O DA Ecomp preparou uma dinâmica interativa para dar as boas-vindas aos calouros no curso! Para fazer o cadastro no bandejão, chegue no horário.",
        category: "quest",
        audience: "freshmen",
        venueId: "ven-praca",
        venueName: "Praça do Borogodó",
        speakerNames: ["DAECOMP"],
        startsAt: at(0, 8),
        endsAt: at(0, 12),
      },
      {
        id: "act-pbl-1",
        title: "Introdução à metodologia PBL — 1º dia",
        details:
          "Introduz os alunos à metodologia PBL através de uma apresentação e um mini-projeto prático em grupos.",
        category: "workshop",
        audience: "freshmen",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerIds: ["spk-claudia", "spk-claudio"],
        speakerNames: ["Claudia P. Pereira", "Cláudio Sérgio"],
        startsAt: at(0, 13, 30),
        endsAt: at(0, 16),
      },
      {
        id: "act-blackxp",
        title: "Black XP — Impulsionando Talentos Dissidentes na Tecnologia",
        details:
          "O Black XP é uma iniciativa voltada à formação tecnológica em games, com foco na inserção de jovens negros, indígenas e mulheres no mercado de tecnologia.",
        category: "presentation",
        audience: "everyone",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerIds: ["spk-tais"],
        speakerNames: ["Taís Rocha Ribeiro"],
        startsAt: at(0, 16),
        endsAt: at(0, 17),
      },
      {
        id: "act-comissao",
        title: "Comissão de Avaliação do Curso",
        details:
          "A Comissão Permanente de Avaliação compartilhará os resultados do semestre anterior.",
        category: "presentation",
        audience: "veterans",
        venueName: "Google Meet",
        speakerIds: ["spk-joao"],
        speakerNames: ["João B. Rocha"],
        startsAt: at(0, 19),
      },
      {
        id: "act-cd-1",
        title: "Introdução a Circuitos Digitais (Turma 1) — 1º dia",
        details:
          "Um pontapé inicial para os alunos que pegam o MI de Circuitos Digitais, reduzindo a desistência e o gargalo histórico da matéria.",
        category: "workshop",
        audience: "veterans",
        venueId: "ven-mp32",
        venueName: "MP 32 (LEI)",
        speakerNames: ["Paulo Queiroz de Carvalho"],
        startsAt: at(1, 8),
        endsAt: at(1, 11),
        requiresSignup: true,
      },
      {
        id: "act-integracao",
        title: "Integração, colaboração e aprendizagem",
        details:
          "A dinâmica promove o conhecimento e a integração do grupo, refletindo sobre a importância da boa comunicação no trabalho em equipe.",
        category: "dynamic",
        audience: "freshmen",
        venueId: "ven-pat30",
        venueName: "PAT 30 — Módulo 3",
        speakerNames: ["Rosaria Trindade"],
        startsAt: at(1, 10),
        endsAt: at(1, 12),
      },
      {
        id: "act-jogos",
        title: "Introdução à programação para jogos",
        details:
          "Fundamentos de Game Design e prática na engine Godot: ao final, cada participante desenvolve seu primeiro mini-jogo 2D.",
        category: "workshop",
        audience: "veterans",
        venueId: "ven-less",
        venueName: "LESS (i11) — LABOTEC III",
        speakerNames: ["Liga de Jogos"],
        startsAt: at(1, 13, 30),
        endsAt: at(1, 15, 30),
        requiresSignup: true,
      },
      {
        id: "act-entidades",
        title: "Conhecendo o DAECOMP e o DCE",
        details: "Apresentação das duas entidades estudantis mais importantes para o curso.",
        category: "presentation",
        audience: "freshmen",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerNames: ["DAECOMP", "DCE"],
        startsAt: at(1, 15, 30),
        endsAt: at(1, 17, 30),
      },
      {
        id: "act-maratona",
        title: "Mini-maratona de programação",
        details:
          "Duplas enfrentam problemas curtos de programação em ritmo de maratona — vale ponto pra Atlética.",
        category: "dynamic",
        audience: "everyone",
        venueId: "ven-less",
        venueName: "LESS (i11) — LABOTEC III",
        speakerNames: ["Liga de Jogos"],
        startsAt: at(1, 19),
        endsAt: at(1, 20, 30),
      },
      {
        id: "act-direito-ia",
        title: "Direito x IA — Aspectos cíveis e penais",
        details:
          "Os impactos da inteligência artificial no campo jurídico: desafios éticos e caminhos para uma regulação mais eficaz na era digital.",
        category: "lecture",
        audience: "everyone",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerNames: ["Anderson Lopes"],
        startsAt: at(2, 8),
        endsAt: at(2, 9, 30),
      },
      {
        id: "act-intercambio",
        title: "Guia para o Intercâmbio — Do Sonho à Realidade",
        details:
          "Orientações para realizar um intercâmbio pela AERI: inscrição, processo seletivo e dicas para escolher a universidade ideal.",
        category: "lecture",
        audience: "veterans",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerNames: ["Douglas Oliveira"],
        startsAt: at(2, 11),
        endsAt: at(2, 12),
      },
      {
        id: "act-atletica",
        title: "Dinâmica: Atlética Ecomp",
        details: "Momento de apresentação da atlética e dinâmica de integração esportiva.",
        category: "dynamic",
        audience: "freshmen",
        venueId: "ven-mp32",
        venueName: "MP 32 (LEI)",
        speakerNames: ["Atlética Ecomp"],
        startsAt: at(2, 15, 30),
        endsAt: at(2, 17, 30),
      },
      {
        id: "act-extracurriculares",
        title: "A importância de cursos extracurriculares",
        details:
          "O que vem depois de se tornar engenheiro(a)? Um papo sobre oportunidades, desafios e como cursos extracurriculares abrem portas.",
        category: "lecture",
        audience: "freshmen",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerNames: ["Pâmela M. C. Cortez"],
        startsAt: at(3, 8),
        endsAt: at(3, 9, 30),
      },
      {
        id: "act-ecompjr",
        title: "EcompJr — seu primeiro contato com o mercado",
        details:
          "Apresenta a Empresa Júnior do curso: estrutura, serviços, cargos e processo de ingresso.",
        category: "lecture",
        audience: "everyone",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerNames: ["Cláudio Daniel Peruna"],
        startsAt: at(3, 13, 30),
        endsAt: at(3, 14, 30),
      },
      {
        id: "act-ia-intro",
        title: "IA na Programação Introdutória: Positivo ou Negativo?",
        details:
          "Desde o ChatGPT, as ferramentas de IA Generativa são amplamente usadas — inclusive na educação. Que impactos isso traz para quem está aprendendo a programar?",
        category: "lecture",
        audience: "freshmen",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerIds: ["spk-diego", "spk-claudia"],
        speakerNames: ["Diego do Carmo", "Claudia P. Pereira"],
        startsAt: at(3, 16),
        endsAt: at(3, 17, 30),
      },
      {
        id: "act-boas-praticas",
        title: "Do Zero ao Código de Qualidade: Boas Práticas",
        details:
          "As principais boas práticas de programação para escrever códigos mais limpos, robustos e fáceis de manter.",
        category: "lecture",
        audience: "everyone",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerNames: ["Francisco Pereira"],
        startsAt: at(4, 8, 30),
        endsAt: at(4, 9, 30),
      },
      {
        id: "act-pbl-final",
        title: "Introdução à metodologia PBL — encontro final",
        details:
          "Encontro final da oficina de PBL, com a apresentação dos resultados dos mini-projetos.",
        category: "workshop",
        audience: "freshmen",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerIds: ["spk-claudia", "spk-claudio"],
        speakerNames: ["Claudia P. Pereira", "Cláudio Sérgio"],
        startsAt: at(4, 9, 30),
        endsAt: at(4, 12),
      },
      {
        id: "act-mundo-real",
        title: "Desenvolvimento de Software — Como funciona no mundo real?",
        details:
          "Experiência e conhecimento de mercado a partir das dúvidas que um estudante costuma ter — com espaço para perguntas ao vivo.",
        category: "lecture",
        audience: "everyone",
        venueId: "ven-aud",
        venueName: "Auditório da Biblioteca",
        speakerIds: ["spk-matheus"],
        speakerNames: ["Matheus Oliveira Borges"],
        startsAt: at(4, 15, 30),
        endsAt: at(4, 17, 30),
      },
    ];

    // Live/ended phases re-anchor "today" to the current clock so the states
    // are guaranteed whenever you test.
    const anchored: Record<string, [string, string | null]> | null =
      campusPhase === "live"
        ? {
            "act-cd-1": [offsetHours(-4), offsetHours(-2.5)],
            "act-integracao": [offsetHours(-3), offsetHours(-1.5)],
            "act-jogos": [offsetHours(-1), offsetHours(1)],
            "act-entidades": [offsetHours(-0.5), offsetHours(1.5)],
            "act-maratona": [offsetHours(2.5), offsetHours(4)],
          }
        : campusPhase === "ended"
          ? {
              "act-boas-praticas": [offsetHours(-8), offsetHours(-6.5)],
              "act-pbl-final": [offsetHours(-6.5), offsetHours(-4.5)],
              "act-mundo-real": [offsetHours(-4), offsetHours(-2)],
            }
          : null;
    if (anchored) {
      for (const activity of activities) {
        const times = anchored[activity.id];
        if (times) {
          activity.startsAt = times[0];
          activity.endsAt = times[1];
        }
      }
    }

    return {
      event: {
        id: "siecomp-33",
        revision: campusRevision,
        name: "SIECOMP",
        edition: "XXXIII",
        tagline: "Semana de Integração dos Estudantes do curso de Engenharia de Computação.",
        institution: "UEFS · Eng. de Computação",
        credit: "Uma realização do DAECOMP · Gestão Bittencourt",
        timezone: "America/Bahia",
        startsAt: at(0, 8),
        // Freshly-ended events must place the end alongside the re-anchored
        // closing talk, exactly 2h in the past.
        endsAt: campusPhase === "ended" ? offsetHours(-2) : at(4, 17, 30),
        activities,
        speakers: [
          {
            id: "spk-joao",
            name: "João B. Rocha",
            role: "Coordenador do curso",
            organization: "UEFS · PGCC",
            bio: "Doutor em Ciências da Computação pela NTNU e professor na UEFS desde 2004. Coordenador do curso, pesquisa big data, análise de dados e sistemas distribuídos.",
            tag: "Docente",
          },
          {
            id: "spk-claudia",
            name: "Claudia P. Pereira",
            role: "Professora e pesquisadora",
            organization: "UEFS · Mestrado em CC",
            bio: "Doutora em Difusão do Conhecimento (UFBA) e Mestre em Sistemas e Computação. Pesquisa informática na educação, tecnologias educacionais e educação inclusiva.",
            tag: "Docente",
          },
          {
            id: "spk-claudio",
            name: "Cláudio Sérgio",
            role: "Professor auxiliar",
            organization: "UEFS · Ciências Exatas",
            bio: "Mestrando em Educação Científica, Inclusão e Diversidade (UFRB) e pós-graduado em Informática (UNIFACS).",
            tag: "Docente",
          },
          {
            id: "spk-tais",
            name: "Taís Rocha Ribeiro",
            role: "Fundadora do Black XP",
            organization: "AimoTech",
            bio: "Gerente de projetos do gamestudio AimoTech e ativista na interseção entre tecnologia, arte e inclusão. Forma jovens negros em games e inovação digital.",
            tag: "Convidada",
          },
          {
            id: "spk-diego",
            name: "Diego do Carmo",
            role: "Engenheiro de Software",
            organization: "Tempest Secure Intelligence",
            bio: "Graduando em Eng. de Computação na UEFS e Engenheiro de Software na Tempest. Egresso do PET Engenharias.",
            tag: "Convidado",
          },
          {
            id: "spk-matheus",
            name: "Matheus Oliveira Borges",
            role: "Engenheiro de Software",
            organization: "+10 anos de experiência",
            bio: "Ex-aluno de Ecomp com mais de 10 anos de experiência como Engenheiro de Software.",
            tag: "Convidado",
          },
        ],
        workshops: [
          {
            id: "wsh-pbl",
            title: "Introdução à Metodologia PBL",
            details:
              "Introduz os calouros ao Problem Based Learning com apresentação e mini-projeto prático em grupos, ao longo de 4 dias.",
            audience: "freshmen",
            venueName: "Auditório / Salas do Dexa",
            instructors: "Claudia P. Pereira e Cláudio Sérgio",
          },
          {
            id: "wsh-eletronica",
            title: "Introdução à Eletrônica",
            details:
              "Relembra e solidifica conceitos elétricos fundamentais que acompanham o aluno durante todo o curso, com experimentos e implementações.",
            audience: "freshmen",
            venueName: "MP 32 (LEI)",
            instructors: "Brenda Barbosa de Oliveira",
          },
          {
            id: "wsh-cd",
            title: "Introdução ao MI de Circuitos Digitais",
            details:
              "Criada para lidar com a alta demanda do MI de Circuitos Digitais, ajudando os alunos a acompanhar a disciplina e evitar desistências.",
            audience: "veterans",
            venueName: "MP 32 (LEI)",
            instructors: "Paulo Queiroz de Carvalho",
            requiresSignup: true,
            slots: 14,
          },
          {
            id: "wsh-jogos",
            title: "Introdução à Programação para Jogos",
            details:
              "Fundamentos de Game Design e prática na engine Godot. Ao final, cada participante desenvolve seu primeiro mini-jogo 2D.",
            audience: "veterans",
            venueName: "LESS (i11) — LABOTEC III",
            instructors: "Liga de Jogos",
            requiresSignup: true,
            slots: 10,
          },
        ],
        venues: [
          {
            id: "ven-aud",
            name: "Auditório da Biblioteca",
            shortName: "Auditório",
            hint: "Palestras e apresentações",
            mapX: 30,
            mapY: 28,
          },
          {
            id: "ven-mp32",
            name: "MP 32 (LEI)",
            shortName: "MP 32",
            hint: "Oficinas de eletrônica e CD",
            mapX: 68,
            mapY: 22,
          },
          {
            id: "ven-less",
            name: "LESS (i11) — LABOTEC III",
            shortName: "LESS · LABOTEC III",
            hint: "Embarcados e jogos",
            mapX: 74,
            mapY: 62,
          },
          {
            id: "ven-pat30",
            name: "PAT 30 — Módulo 3",
            shortName: "PAT 30",
            hint: "Dinâmicas de integração",
            mapX: 46,
            mapY: 74,
          },
          {
            id: "ven-praca",
            name: "Praça do Borogodó",
            shortName: "Praça do Borogodó",
            hint: "Quest de boas-vindas",
            mapX: 50,
            mapY: 46,
          },
        ],
        organizations: [
          {
            id: "org-daecomp",
            name: "DAECOMP",
            fullName: "Diretório Acadêmico de Eng. de Computação",
            tag: "Organizador",
            details: "Diretório Acadêmico do curso — realizador da SIECOMP. Gestão Bittencourt.",
          },
          {
            id: "org-dce",
            name: "DCE UEFS",
            fullName: "Diretório Central dos Estudantes",
            tag: "Entidade",
            details:
              "Principal entidade representativa dos estudantes da UEFS. Defende os direitos estudantis e a participação política.",
          },
          {
            id: "org-ieee",
            name: "IEEE UEFS",
            fullName: "IEEE Student Branch",
            tag: "Ramo estudantil",
            details:
              "Ramo estudantil do IEEE — promove conhecimento e oportunidades de melhoria profissional em ciência e tecnologia.",
          },
          {
            id: "org-liga",
            name: "Liga de Jogos",
            fullName: "Game League — UEFS",
            tag: "Liga",
            details:
              "Grupo de alunos que desenvolvem jogos usando Unity, Godot e Love2D, com foco em aprendizado e troca de conhecimento.",
          },
          {
            id: "org-ecompjr",
            name: "EcompJr",
            fullName: "Empresa Júnior de Eng. de Computação",
            tag: "Empresa Jr.",
            details:
              "Empresa Júnior do curso — conecta os estudantes ao mercado através de projetos reais de tecnologia.",
          },
          {
            id: "org-atletica",
            name: "Atlética Ecomp",
            fullName: "Imperador do Sertão",
            tag: "Atlética",
            details:
              "Representa os estudantes em atividades esportivas, organiza treinos e promove a integração entre os cursos.",
          },
        ],
      },
    };
  }

  function windowPayload() {
    if (!options.proxy) return enrollmentFixture(scenario, now(), submitted).window;
    return {
      available: true,
      window: {
        semester: "2026.2",
        state: submitted ? "CLOSED" : "OPEN",
        startDate: offsetDate(-2, 8, 0),
        endDate: offsetDate(5, 23, 59),
        minHours: 240,
        maxHours: 420,
        useQueue: true,
        courseId: 1,
      },
    };
  }

  function offersPayload() {
    if (!options.proxy) return enrollmentFixture(scenario, now(), submitted).offers;
    const submittedIds = new Set((submitted ?? []).map((s) => s.sectionId));
    return {
      disciplines: disciplines.map((d) => ({
        ...d,
        sections: d.sections.map((s) => ({
          ...s,
          selected: submitted ? submittedIds.has(s.id) : s.selected,
          meetings: s.meetings.map((m) => ({
            ...m,
            professors: m.professors.map((_, i) => `Docente Exemplo ${i + 1}`),
          })),
        })),
      })),
    };
  }

  function ok(data: unknown) {
    return Response.json({ ok: true, message: null, data });
  }

  // `expired` makes every session-bearing route answer 401 so the clients are
  // forced down the refresh path; `refreshMode` decides what
  // `api/auth/token/refresh` answers — a rotated pair (recovers silently), 400
  // (terminal → "Sessão expirada" banner) or 503 (stays retryable).
  type RefreshMode = "rotate" | "reject" | "unavailable";
  let sessionExpired = false;
  let refreshMode: RefreshMode = "rotate";
  let rotations = 0;
  let tokenVersion = 0;

  function isRefreshMode(value: string): value is RefreshMode {
    return value === "rotate" || value === "reject" || value === "unavailable";
  }

  // `credentialsStatus` is what GET /api/me/status reports; `reauthMode` decides
  // how POST /api/me/credentials answers. Accepting a password flips the status
  // back to ok, so the banner clears the way it will in production.
  type CredentialsStatus = "ok" | "invalid" | "none";
  type ReauthMode = "accept" | "reject" | "unavailable";
  let credentialsStatus: CredentialsStatus = "ok";
  let reauthMode: ReauthMode = "accept";
  const UPSTREAM_USERNAME = pilot.account.username;

  function isCredentialsStatus(v: string): v is CredentialsStatus {
    return v === "ok" || v === "invalid" || v === "none";
  }
  function isReauthMode(v: string): v is ReauthMode {
    return v === "accept" || v === "reject" || v === "unavailable";
  }

  async function passthrough(req: Request, url: URL): Promise<Response> {
    const headers = new Headers(req.headers);
    headers.delete("host");
    headers.delete("accept-encoding");
    const body =
      req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
    const upstream = await fetch(UPSTREAM + url.pathname + url.search, {
      method: req.method,
      headers,
      body,
      redirect: "manual",
    });
    const outHeaders = new Headers(upstream.headers);
    // fetch already decompressed the body — drop stale framing headers.
    outHeaders.delete("content-encoding");
    outHeaders.delete("content-length");
    outHeaders.delete("transfer-encoding");
    return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
  }

  function reset(next: ScenarioId = "home.populated", clearEvidence = true) {
    submitted = null;
    submissionAttempts.length = 0;
    disconnectedApps.clear();
    connectRequest = { answer: null, scopes: [] };
    campusPhase = "upcoming";
    campusRevision = Math.floor(now() / 60_000) % 1_000_000;
    sessionExpired = next === "auth.session-expired";
    refreshMode = sessionExpired ? "reject" : "rotate";
    rotations = 0;
    tokenVersion = 0;
    credentialsStatus = "ok";
    reauthMode = "accept";
    scenario = next;
    if (clearEvidence) unexpectedRequests.length = 0;
    for (const key of Object.keys(requestCounts)) delete requestCounts[key];
  }

  return async function handle(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const tag = `${req.method} ${url.pathname}`;
    if (url.pathname.startsWith("/api/")) requestCounts[tag] = (requestCounts[tag] ?? 0) + 1;

    if (url.pathname === "/debug/state" && req.method === "GET") {
      return ok({
        scenario,
        clock: new Date(now()).toISOString(),
        timezone: pilot.timezone,
        mode: options.proxy ? "proxy" : "hermetic",
        rotations,
        sessionExpired,
        refreshMode,
        credentialsStatus,
        reauthMode,
        campusPhase,
        campusRevision,
        submitted,
        submissionAttempts,
        connectedApps: liveConnectedApps().map((app) => app.id),
        connectRequest,
        unexpectedRequests,
        requestCounts,
      });
    }
    if (url.pathname === "/debug/scenarios" && req.method === "GET") return ok(scenarioCatalog);
    if (url.pathname === "/debug/reset" && req.method === "POST") {
      reset();
      return ok({ reset: true });
    }
    if (url.pathname.startsWith("/debug/scenario/") && req.method === "POST") {
      const id = url.pathname.slice("/debug/scenario/".length);
      if (!isScenarioId(id))
        return Response.json(
          { ok: false, message: "Unknown scenario", data: null },
          { status: 400 },
        );
      reset(id, false);
      return ok({ scenario });
    }
    const knownApi = new Set([
      "POST /api/auth/login",
      "POST /api/auth/token/refresh",
      "POST /api/auth/companion-session",
      "GET /api/sync/profile",
      "GET /api/sync/semesters",
      `GET /api/sync/semesters/${pilot.semester.semester.id}`,
      `GET /api/sync/semesters/${semesters.past.semester.id}`,
      "GET /api/sync/onboarding-status",
      "GET /api/sync/messages",
      "POST /api/sync/messages/read",
      "GET /api/sync/events",
      "GET /api/me/status",
      "GET /api/me/credentials",
      "POST /api/me/credentials",
      "POST /api/me/ping",
      "GET /api/campus-events/current",
      "GET /api/enrollment/window",
      "GET /api/enrollment/offers",
      "POST /api/enrollment/submit",
      "GET /api/connected-apps",
      "POST /api/connect-requests/claim",
    ]);
    // Any id is a deliberate route: one that is not connected answers 404.
    const connectedAppId =
      req.method === "DELETE" ? url.pathname.match(/^\/api\/connected-apps\/([^/]+)$/)?.[1] : null;
    const connectAnswer =
      req.method === "POST"
        ? url.pathname.match(/^\/api\/connect-requests\/([^/]+)\/(approve|deny)$/)
        : null;
    if (
      !options.proxy &&
      url.pathname.startsWith("/api/") &&
      !knownApi.has(tag) &&
      !connectedAppId &&
      !connectAnswer
    ) {
      unexpectedRequests.push(tag);
      return Response.json(
        { ok: false, message: `Unmocked request: ${tag}`, data: null },
        { status: 501 },
      );
    }
    if (!options.proxy && url.pathname === "/api/auth/login" && req.method === "POST") {
      const body: unknown = await req.json().catch(() => null);
      if (
        scenario === "auth.invalid-credentials" ||
        !isRecord(body) ||
        body.username !== pilot.account.username ||
        body.password !== pilot.account.password
      ) {
        return Response.json(
          { ok: false, message: "Invalid credentials", data: null },
          { status: 400 },
        );
      }
      sessionExpired = false;
      tokenVersion = 0;
      return ok(pilot.login);
    }
    if (
      sessionExpired &&
      url.pathname.startsWith("/api/") &&
      url.pathname !== "/api/auth/token/refresh"
    ) {
      return Response.json(
        { ok: false, message: "Invalid or expired access token", data: null },
        { status: 401 },
      );
    }
    if (
      !options.proxy &&
      url.pathname.startsWith("/api/") &&
      url.pathname !== "/api/auth/token/refresh"
    ) {
      if (!req.headers.get("authorization")?.startsWith("Bearer synthetic-access-")) {
        return Response.json(
          { ok: false, message: "Synthetic session required", data: null },
          { status: 401 },
        );
      }
      if (scenario === "home.offline-with-cache" || scenario === "sync.unavailable") {
        return Response.json(
          { ok: false, message: "Synthetic service unavailable", data: null },
          { status: 503 },
        );
      }
      if (req.method === "GET") {
        // The Disciplines journeys replace the pilot semester (same id and
        // Friday class) with a richer one, plus a past semester.
        const withHistory = isDisciplinesScenario(scenario);
        if (url.pathname === "/api/sync/profile") return ok(pilot.profile);
        if (url.pathname === "/api/sync/semesters") {
          const listed = withHistory
            ? [semesters.current.semester, semesters.past.semester]
            : [pilot.semester.semester];
          return ok({ semesters: listed.map((semester) => ({ ...semester, dirtyAt: null })) });
        }
        if (url.pathname === `/api/sync/semesters/${pilot.semester.semester.id}`)
          return ok(withHistory ? semesters.current : pilot.semester);
        if (withHistory && url.pathname === `/api/sync/semesters/${semesters.past.semester.id}`) {
          if (scenario === "disciplines.download-retry")
            return Response.json(
              { ok: false, message: "Synthetic semester unavailable", data: null },
              { status: 503 },
            );
          return ok(semesters.past);
        }
        if (url.pathname === "/api/sync/onboarding-status") return ok(pilot.onboarding);
        if (url.pathname === "/api/sync/messages")
          return ok(
            scenario === "notification.message-after-refresh" ? messages.page : pilot.messages,
          );
        if (url.pathname === "/api/sync/events") return ok(pilot.events);
        if (url.pathname === "/api/me/credentials")
          return ok({ credentials: credentialsStatus === "ok" ? pilot.account : null });
        if (url.pathname === "/api/campus-events/current") return ok({ event: null });
        if (url.pathname === "/api/connected-apps") return ok({ apps: liveConnectedApps() });
      }
      if (connectedAppId) {
        if (!liveConnectedApps().some((app) => app.id === connectedAppId)) {
          return Response.json(
            { ok: false, message: "Connected app not found", data: null },
            { status: 404 },
          );
        }
        disconnectedApps.add(connectedAppId);
        return ok({});
      }
      if (url.pathname === "/api/connect-requests/claim" && req.method === "POST") {
        const body: unknown = await req.json().catch(() => null);
        if (
          !isRecord(body) ||
          body.code !== connectRequests.claimBody.code ||
          connectRequest.answer !== null
        ) {
          return Response.json(
            { ok: false, message: "Connect request not found", data: null },
            { status: 404 },
          );
        }
        return ok(connectRequests.claim);
      }
      if (connectAnswer) {
        const [, id, answer] = connectAnswer;
        if (id !== connectRequests.claim.id || connectRequest.answer !== null) {
          return Response.json(
            { ok: false, message: "Connect request not found", data: null },
            { status: 404 },
          );
        }
        if (answer === "deny") {
          connectRequest = { answer: "denied", scopes: [] };
          return ok(null);
        }
        const body: unknown = await req.json().catch(() => null);
        const sent: unknown = isRecord(body) ? body.scopes : null;
        const offered: string[] = connectRequests.claim.scopes;
        const scopes = Array.isArray(sent)
          ? sent.filter(
              (scope): scope is string => typeof scope === "string" && offered.includes(scope),
            )
          : [];
        if (
          !Array.isArray(sent) ||
          scopes.length !== sent.length ||
          !scopes.includes("student:read")
        ) {
          return Response.json(
            { ok: false, message: "Scope not offered", data: null },
            { status: 400 },
          );
        }
        connectRequest = { answer: "approved", scopes };
        return ok(null);
      }
      if (url.pathname === "/api/auth/companion-session" && req.method === "POST") {
        const body: unknown = await req.json().catch(() => null);
        if (!isRecord(body) || body.refreshToken !== `synthetic-refresh-${tokenVersion}`) {
          return Response.json(
            { ok: false, message: "Refresh token does not match this session", data: null },
            { status: 403 },
          );
        }
        return ok({
          ...pilot.login,
          accessToken: "synthetic-access-companion",
          refreshToken: "synthetic-refresh-companion",
        });
      }
      if (url.pathname === "/api/me/ping" && req.method === "POST") return ok({});
      if (url.pathname === "/api/sync/messages/read" && req.method === "POST") {
        const body: unknown = await req.json().catch(() => null);
        const ids = isRecord(body) && Array.isArray(body.ids) ? body.ids : [];
        return ok({ updated: ids.length });
      }
    }

    if (url.pathname === "/api/me/status") {
      console.log(`[mock] ${tag} → credentials=${credentialsStatus}`);
      return ok({
        credentials: {
          status: credentialsStatus,
          username: credentialsStatus === "none" ? null : UPSTREAM_USERNAME,
        },
      });
    }
    if (url.pathname === "/api/me/credentials" && req.method === "POST") {
      console.log(`[mock] ${tag} → ${reauthMode}`);
      if (reauthMode === "reject") {
        return Response.json(
          {
            ok: false,
            message: "Senha incorreta",
            data: null,
            errorCode: "UPSTREAM_CREDENTIALS_INVALID",
          },
          { status: 400 },
        );
      }
      if (reauthMode === "unavailable") {
        return Response.json(
          { ok: false, message: "Upstream unavailable", data: null },
          { status: 503 },
        );
      }
      credentialsStatus = "ok";
      return ok({ status: "ok" });
    }
    const credsMatch = url.pathname.match(/^\/debug\/credentials\/([a-z]+)$/);
    if (req.method === "POST" && credsMatch && isCredentialsStatus(credsMatch[1])) {
      credentialsStatus = credsMatch[1];
      console.log(`[mock] credentials status → ${credentialsStatus}`);
      return ok({ status: credentialsStatus });
    }
    const reauthMatch = url.pathname.match(/^\/debug\/reauth-mode\/([a-z]+)$/);
    if (req.method === "POST" && reauthMatch && isReauthMode(reauthMatch[1])) {
      reauthMode = reauthMatch[1];
      console.log(`[mock] reauth mode → ${reauthMode}`);
      return ok({ mode: reauthMode });
    }

    if (url.pathname === "/api/auth/token/refresh" && req.method === "POST") {
      rotations += 1;
      console.log(`[mock] ${tag} → ${refreshMode} (call #${rotations})`);
      if (refreshMode === "reject") {
        return Response.json(
          { ok: false, message: "Invalid refresh token", data: null },
          { status: 400 },
        );
      }
      if (refreshMode === "unavailable") {
        return Response.json(
          { ok: false, message: "Service Unavailable", data: null },
          { status: 503 },
        );
      }
      // Manual proxy mode retains the real access token for upstream reads.
      const refreshBody: unknown = await req.json().catch(() => null);
      if (
        !options.proxy &&
        (!isRecord(refreshBody) ||
          refreshBody.refreshToken !== `synthetic-refresh-${tokenVersion}` ||
          refreshBody.accessToken !== `synthetic-access-${tokenVersion}`)
      ) {
        return Response.json(
          { ok: false, message: "Invalid refresh token", data: null },
          { status: 400 },
        );
      }
      sessionExpired = false;
      tokenVersion += 1;
      return ok({
        accessToken:
          options.proxy && isRecord(refreshBody)
            ? refreshBody.accessToken
            : `synthetic-access-${tokenVersion}`,
        refreshToken: `synthetic-refresh-${tokenVersion}`,
      });
    }
    const sessionMatch = url.pathname.match(/^\/debug\/session\/(expire|restore)$/);
    if (req.method === "POST" && sessionMatch) {
      sessionExpired = sessionMatch[1] === "expire";
      console.log(`[mock] session expired → ${sessionExpired}`);
      return ok({ expired: sessionExpired });
    }
    const refreshMatch = url.pathname.match(/^\/debug\/refresh-mode\/([a-z]+)$/);
    if (req.method === "POST" && refreshMatch && isRefreshMode(refreshMatch[1])) {
      refreshMode = refreshMatch[1];
      rotations = 0;
      console.log(`[mock] refresh mode → ${refreshMode}`);
      return ok({ mode: refreshMode });
    }
    if (url.pathname === "/api/enrollment/window") {
      console.log(`[mock] ${tag} → ${submitted ? "CLOSED" : "OPEN"}`);
      return ok(windowPayload());
    }
    if (url.pathname === "/api/enrollment/offers") {
      console.log(`[mock] ${tag}`);
      return ok(offersPayload());
    }
    if (url.pathname === "/api/enrollment/submit" && req.method === "POST") {
      const selections = parseEnrollmentSelections(await req.json().catch(() => null));
      if (selections === null) {
        return Response.json({ ok: false, message: "Proposta vazia", data: null }, { status: 400 });
      }
      const knownSections = new Set(
        offersPayload().disciplines.flatMap((discipline) =>
          discipline.sections.map((section) => section.id),
        ),
      );
      if (selections.some((selection) => !knownSections.has(selection.sectionId))) {
        return Response.json(
          { ok: false, message: "Turma desconhecida", data: null },
          { status: 422 },
        );
      }
      submissionAttempts.push(selections);
      if (scenario === "enrollment.submit-retry" && submissionAttempts.length === 1) {
        return Response.json(
          { ok: false, message: "Synthetic enrollment unavailable", data: null },
          { status: 503 },
        );
      }
      submitted = selections;
      console.log(`[mock] ${tag} → accepted`, JSON.stringify(submitted));
      return ok({});
    }

    if (url.pathname === "/api/campus-events/current") {
      console.log(`[mock] ${tag} → ${campusPhase} (rev ${campusRevision})`);
      return ok(campusEventPayload());
    }
    const phaseMatch = url.pathname.match(/^\/debug\/campus-phase\/(upcoming|live|ended)$/);
    const phase = phaseMatch?.[1];
    if (req.method === "POST" && (phase === "upcoming" || phase === "live" || phase === "ended")) {
      campusPhase = phase;
      campusRevision += 1;
      console.log(`[mock] campus phase → ${campusPhase} (rev ${campusRevision})`);
      return ok({ phase: campusPhase, revision: campusRevision });
    }

    if (!options.proxy || url.pathname.startsWith("/debug/")) {
      unexpectedRequests.push(tag);
      return Response.json(
        { ok: false, message: `Unmocked request: ${tag}`, data: null },
        { status: 501 },
      );
    }
    console.log(`[proxy] ${tag}`);
    try {
      return await passthrough(req, url);
    } catch (error) {
      console.error(`[proxy] ${tag} failed:`, error);
      return Response.json(
        { ok: false, message: "upstream unreachable", data: null },
        { status: 502 },
      );
    }
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

if (import.meta.main) {
  const proxy = process.argv.includes("--proxy");
  const server = Bun.serve({
    port: Number(process.env.MELON_MOCK_PORT ?? 8787),
    hostname: "127.0.0.1",
    fetch: createMockHandler({ proxy, now: process.env.MELON_MOCK_NOW }),
  });
  console.log(
    `mock-melon on ${server.url} (${proxy ? "production proxy explicitly enabled" : "hermetic"})`,
  );
}
