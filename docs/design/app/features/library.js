// Biblioteca: the search entry, its results and one work of the catalogue.
// iOS: Features/Library · Android: ui/feature/library
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, icon } = ui;

  // ---------- Catalogue ----------

  // Books read neutral; the regional and academic tail gets an accent.
  const TYPES = {
    livro: ["Livro", "Livros", "book", "Filled.MenuBook", null, "var(--on-surface-variant)"],
    folheto: [
      "Folheto",
      "Folhetos",
      "doc.text",
      "Filled.Description",
      "var(--amber)",
      "var(--p-amber)",
    ],
    cordel: ["Cordel", "Cordéis", "scroll", "Filled.AutoStories", "var(--dr0)", "var(--p-coral)"],
    produto: [
      "Produto educacional",
      "Produtos educacionais",
      "shippingbox",
      "Filled.Inventory2",
      "var(--lib-purple)",
      "var(--p-violet)",
    ],
    dissertacao: [
      "Dissertação",
      "Dissertações",
      "graduationcap",
      "Filled.School",
      "var(--dr2)",
      "var(--p-magenta)",
    ],
    tese: ["Tese", "Teses", "graduationcap", "Filled.School", "var(--dr2)", "var(--p-magenta)"],
    artigo: [
      "Artigo",
      "Artigos",
      "doc.richtext",
      "Filled.Article",
      "var(--lib-teal)",
      "var(--p-teal)",
    ],
    periodico: [
      "Periódico",
      "Periódicos",
      "newspaper",
      "Filled.Newspaper",
      "var(--lib-indigo)",
      "var(--p-indigo)",
    ],
  };
  const typeOf = (id) => {
    const [label, plural, symbol, material, ios, android] = TYPES[id];
    return { label, plural, glyph: { ios: symbol, android: material }, accent: { ios, android } };
  };

  // `near`: on the student's own campus.
  const BRANCHES = {
    bcjc: {
      sigla: "BCJC",
      name: "Biblioteca Central Julieta Carteado",
      short: "Central Julieta Carteado",
      campus: "Feira de Santana",
      near: true,
    },
    saude: {
      sigla: "BSS",
      name: "Biblioteca Setorial de Saúde",
      short: "Setorial de Saúde",
      campus: "Feira de Santana",
      near: true,
    },
    lencois: {
      sigla: "BAL",
      name: "Biblioteca do Campus Avançado",
      short: "Campus de Lençóis",
      campus: "Lençóis",
    },
    saj: {
      sigla: "BSAJ",
      name: "Biblioteca do Campus Avançado",
      short: "Campus de Sto. Antônio de Jesus",
      campus: "Santo Antônio de Jesus",
    },
  };

  // "Cálculo : um novo horizonte - 6. ed / 0000" → its parts, as both apps split them.
  function parseTitle(raw) {
    const [, body, junk] = raw.match(/^(.*?)(?:\s\/\s(0+|\d{4}))?$/);
    const [, name, edition] = body.match(/^(.*?)(?:\s[-–]\s(\d+\.?\s?ed.*))?$/i);
    const [title, subtitle] = name.split(/\s+:\s+/);
    return { title, subtitle, edition, junk };
  }

  // "85-7307-655-3: (Broch.)" → the number and whatever else the field carried.
  function parseIsbn(raw) {
    if (!raw) return null;
    const pretty = raw.match(/[\dX][\dX -]{8,}[\dX]/i)?.[0].trim();
    const digits = pretty?.replaceAll(/[^\dX]/gi, "") ?? "";
    const valid = digits.length === 10 || digits.length === 13;
    const note = raw
      .replace(pretty ?? "", "")
      .replaceAll(/[():]/g, "")
      .trim();
    return { value: valid ? digits : null, pretty, note };
  }

  // Copies of one volume in one branch. `loans` holds the days until each return; a number above
  // 1900 is the year of a loan the library never closed.
  const shelf = (branch, area, call, counts) => ({
    branch,
    area,
    call,
    available: 0,
    loans: [],
    missing: 0,
    local: 0,
    note: "Consulta local",
    ...counts,
  });

  function work(id, type, raw, call, authors, subjects, copies, extra = {}) {
    const title = parseTitle(raw);
    const branches = [...new Set(copies.map(({ branch }) => branch))];
    const { rawYear, publication, pages, collection, thesis, issn } = extra;
    const isbn = parseIsbn(extra.isbn ?? issn);
    const record = [
      ["Número de Chamada", call],
      ["Autor Principal", authors[0]],
      ["Título Principal", [title.title, title.subtitle].filter(Boolean).join(" : ")],
      ["Edição", title.edition],
      ["Publicação", publication],
      ["Descrição Física", pages],
      ["Número Normalizado", issn ? `ISSN ${issn}` : isbn?.value && `ISBN ${isbn.value}`],
      ["Nota de Tese", thesis],
      ["Coleção", collection],
      ["Assuntos", subjects.join(" | ")],
      ["Biblioteca", branches.map((branch) => BRANCHES[branch].sigla).join(" | ")],
    ].filter(([, value]) => value);
    return {
      id,
      type,
      raw,
      call,
      authors,
      subjects,
      copies,
      branches,
      record,
      ...title,
      isbn,
      year: rawYear?.match(/\d{4}/)?.[0],
      badYear: rawYear && !/\d{4}/.test(rawYear) ? rawYear : null,
      language: extra.language,
      volumes: extra.volumes,
      reference: extra.reference,
    };
  }

  const PT = "Português";
  const GENERAL = "Coleção Geral";
  const CATALOGUE = [
    work(
      "4278",
      "livro",
      "Cálculo : um novo horizonte - 6. ed / 0000",
      "515 A638c",
      ["Anton, Howard", "Bivens, Irl", "Davis, Stephen"],
      ["Cálculo", "Matemática", "Geometria analítica"],
      [
        shelf("bcjc", GENERAL, "515 A638c 6. ed v. 1", { available: 51, loans: [13], missing: 14 }),
        shelf("bcjc", GENERAL, "515 A638c 6. ed v. 2", {
          available: 47,
          loans: [2011],
          missing: 8,
        }),
      ],
      {
        rawYear: "2000",
        isbn: "85-7307-655-3: (Broch.)",
        language: PT,
        volumes: "2 v.",
        publication: "Porto Alegre, RS | Bookman | 2000",
        pages: "2 v. : il.",
        reference:
          "ANTON, Howard; BIVENS, Irl; DAVIS, Stephen. **Cálculo:** um novo horizonte. 6. ed. Porto Alegre: Bookman, 2000. 2 v.",
      },
    ),
    work(
      "10233",
      "livro",
      "Um curso de cálculo, v. 1 - 5. ed / 2001",
      "515 G981c",
      ["Guidorizzi, Hamilton Luiz"],
      ["Cálculo", "Cálculo diferencial", "Análise matemática"],
      [
        shelf("bcjc", GENERAL, "515 G981c 5. ed v. 1", {
          available: 2,
          loans: [2, 6, 21, 8, 2002, 27],
          missing: 2,
        }),
        shelf("saude", GENERAL, "515 G981c 5. ed v. 1", { available: 1 }),
      ],
      {
        rawYear: "2001",
        isbn: "85-216-1258-9",
        language: PT,
        publication: "Rio de Janeiro, RJ | LTC | 2001",
        pages: "4 v.",
        reference:
          "GUIDORIZZI, Hamilton Luiz. **Um curso de cálculo.** 5. ed. Rio de Janeiro: LTC, 2001. v. 1.",
      },
    ),
    work(
      "8891",
      "livro",
      "O cálculo com geometria analítica / 0000",
      "515 L557c",
      ["Leithold, Louis"],
      ["Cálculo", "Geometria analítica"],
      [
        shelf("bcjc", GENERAL, "515 L557c v. 1", {
          loans: [5, 10, 15, 33, 2020, 16],
          missing: 2,
        }),
      ],
      {
        rawYear: "1994",
        language: PT,
        publication: "São Paulo, SP | Harbra | 1994",
        pages: "2 v.",
        reference:
          "LEITHOLD, Louis. **O cálculo com geometria analítica.** 3. ed. São Paulo: Harbra, 1994.",
      },
    ),
    work(
      "15720",
      "livro",
      "Cálculo numérico : aspectos teóricos e computacionais - 2. ed / 1996",
      "519.4 R921c",
      ["Ruggiero, Márcia A. Gomes", "Lopes, Vera Lúcia da Rocha"],
      ["Cálculo numérico", "Análise numérica", "Computação"],
      [
        shelf("bcjc", GENERAL, "519.4 R921c 2. ed", {
          available: 4,
          loans: [9, 23],
          missing: 1,
        }),
      ],
      {
        rawYear: "1996",
        isbn: "85-346-0204-2: (Broch.)",
        language: PT,
        publication: "São Paulo, SP | Makron Books | 1996",
        pages: "406 p. : il.",
        collection: "Coleção Ciência da Computação",
        reference:
          "RUGGIERO, Márcia A. Gomes; LOPES, Vera Lúcia da Rocha. **Cálculo numérico:** aspectos teóricos e computacionais. 2. ed. São Paulo: Makron Books, 1996.",
      },
    ),
    work(
      "33455",
      "livro",
      "Cálculo A : funções, limite, derivação, integração - 6. ed. rev. e ampl. / 2006",
      "515 F598c",
      ["Flemming, Diva Marília", "Gonçalves, Mírian Buss"],
      ["Cálculo", "Funções (Matemática)", "Integrais"],
      [
        shelf("bcjc", GENERAL, "515 F598c 6. ed", { available: 11, loans: [4, 20], missing: 3 }),
        shelf("lencois", GENERAL, "515 F598c 6. ed", { available: 1 }),
      ],
      {
        rawYear: "2006",
        isbn: "978-85-7605-115-1",
        language: PT,
        publication: "São Paulo, SP | Pearson Prentice Hall | 2006",
        pages: "448 p. : il.",
        reference:
          "FLEMMING, Diva Marília; GONÇALVES, Mírian Buss. **Cálculo A:** funções, limite, derivação, integração. 6. ed. rev. e ampl. São Paulo: Pearson, 2006.",
      },
    ),
    work(
      "22104",
      "livro",
      "Cálculo diferencial e integral de funções de várias variáveis / 0000",
      "515.84 G588c",
      ["Gonçalves, Mírian Buss", "Flemming, Diva Marília"],
      ["Cálculo diferencial", "Cálculo integral", "Funções de várias variáveis"],
      [shelf("bcjc", GENERAL, "515.84 G588c", { available: 1, loans: [12, 29], missing: 1 })],
      { rawYear: "m", isbn: "(Broch.)", publication: "Florianópolis, SC | UFSC" },
    ),
    work(
      "41266",
      "dissertacao",
      "O ensino de cálculo diferencial e integral mediado por tecnologias digitais : um estudo com licenciandos / 2019",
      "T 515.07 S719e",
      ["Souza, Ana Paula Ribeiro de"],
      ["Cálculo — Estudo e ensino", "Educação matemática", "Tecnologia educacional"],
      [
        shelf("bcjc", "Coleção Teses e Dissertações", "T 515.07 S719e", {
          local: 1,
          note: "Consulta local — não empresta",
        }),
      ],
      {
        rawYear: "2019",
        language: PT,
        publication: "Feira de Santana, BA | UEFS | 2019",
        pages: "142 f. : il.",
        thesis: "Dissertação (Mestrado em Educação) — UEFS, 2019",
        reference:
          "SOUZA, Ana Paula Ribeiro de. **O ensino de cálculo diferencial e integral mediado por tecnologias digitais:** um estudo com licenciandos. 2019. Dissertação (Mestrado em Educação) — Universidade Estadual de Feira de Santana, Feira de Santana, 2019.",
      },
    ),
    work(
      "30871",
      "folheto",
      "Cálculo e detalhamento de estruturas usuais de concreto armado / 0000",
      "624.183 C337c",
      ["Carvalho, Roberto Chust"],
      ["Concreto armado", "Estruturas — Cálculo"],
      [shelf("lencois", GENERAL, "624.183 C337c", { available: 2 })],
      { rawYear: "1998", language: PT, publication: "São Carlos, SP | EdUFSCar | 1998" },
    ),
    work(
      "5502",
      "cordel",
      "O cálculo do vaqueiro : peleja em versos de cordel / 0000",
      "C 869.1 M539c",
      ["Melo, José Costa de"],
      ["Literatura de cordel", "Poesia popular — Bahia"],
      [
        shelf("bcjc", "Coleção Cordel", "C 869.1 M539c", {
          local: 2,
          note: "Consulta local — acervo especial",
        }),
      ],
      {
        rawYear: "1987",
        language: PT,
        publication: "Feira de Santana, BA | [s.n.] | 1987",
        pages: "8 p.",
        collection: "Coleção Cordel — Acervo Regional",
      },
    ),
    work(
      "19003",
      "artigo",
      "Cálculo do índice de área foliar em caatinga preservada / 2014",
      "P 581.7 A538c",
      ["Almeida, Cláudia Rejane de", "Nascimento, Luciano Barbosa"],
      ["Caatinga", "Sensoriamento remoto"],
      [
        shelf("bcjc", "Periódicos", "P 581.7 A538c", {
          local: 1,
          note: "Consulta local — hemeroteca",
        }),
      ],
      {
        rawYear: "2014",
        issn: "1809-4457",
        language: PT,
        publication: "Feira de Santana, BA | Sitientibus | 2014",
      },
    ),
    work(
      "27340",
      "livro",
      "Algoritmos e estruturas de dados : uma introdução em linguagem C - 3. ed / 2018",
      "005.1 M386a",
      ["Martins, Helena Duarte", "Vale, Rogério Simas"],
      ["Algoritmos", "Estruturas de dados", "C (Linguagem de programação)"],
      [shelf("bcjc", GENERAL, "005.1 M386a 3. ed", { available: 6, loans: [3, 11], missing: 1 })],
      {
        rawYear: "2018",
        isbn: "978-85-0000-118-4",
        language: PT,
        publication: "Salvador, BA | Dendê | 2018",
        pages: "392 p. : il.",
        reference:
          "MARTINS, Helena Duarte; VALE, Rogério Simas. **Algoritmos e estruturas de dados:** uma introdução em linguagem C. 3. ed. Salvador: Dendê, 2018.",
      },
    ),
    work(
      "28915",
      "livro",
      "Programação orientada a objetos : conceitos, padrões e prática / 2021",
      "005.117 T231p",
      ["Tavares, Igor Menezes"],
      ["Programação orientada a objetos", "Java (Linguagem de programação)"],
      [shelf("bcjc", GENERAL, "005.117 T231p", { loans: [2022, 2023] })],
      {
        rawYear: "2021",
        isbn: "978-85-0000-342-3",
        language: PT,
        publication: "Recife, PE | Mangue | 2021",
        pages: "288 p.",
        reference:
          "TAVARES, Igor Menezes. **Programação orientada a objetos:** conceitos, padrões e prática. Recife: Mangue, 2021.",
      },
    ),
    work(
      "16077",
      "livro",
      "Física : oscilações, ondas e termodinâmica - 4. ed / 2012",
      "530 A474f",
      ["Alencar, Beatriz Noronha", "Prado, Caio", "Reis, Tomás", "Lins, Dora"],
      ["Física", "Oscilações", "Termodinâmica"],
      [
        shelf("bcjc", GENERAL, "530 A474f 4. ed v. 2", { loans: [6, 14] }),
        shelf("saj", GENERAL, "530 A474f 4. ed v. 2", { available: 2 }),
      ],
      {
        rawYear: "2012",
        isbn: "978-85-0000-207-5",
        language: PT,
        volumes: "4 v.",
        publication: "Belo Horizonte, MG | Serra | 2012",
        reference:
          "ALENCAR, Beatriz Noronha et al. **Física:** oscilações, ondas e termodinâmica. 4. ed. Belo Horizonte: Serra, 2012. v. 2.",
      },
    ),
    work(
      "36602",
      "livro",
      "Estatística aplicada às ciências exatas - 2. ed / 0000",
      "519.5 C824e",
      ["Costa, Marina Fraga"],
      ["Estatística", "Probabilidade", "Computação"],
      [
        shelf("bcjc", GENERAL, "519.5 C824e 2. ed", { available: 3, loans: [8] }),
        shelf("saude", GENERAL, "519.5 C824e 2. ed", { available: 1, loans: [17] }),
        shelf("saj", GENERAL, "519.5 C824e 2. ed", { available: 2 }),
      ],
      { rawYear: "2009", language: PT, publication: "Salvador, BA | Dendê | 2009" },
    ),
    work(
      "39018",
      "livro",
      "Geometria analítica : um tratamento vetorial - 2. ed / 2009",
      "516.3 B238g",
      ["Barros, Otávio Lemos"],
      ["Geometria analítica", "Cálculo vetorial"],
      [shelf("bcjc", GENERAL, "516.3 B238g 2. ed", { available: 9, loans: [19], missing: 2 })],
      {
        rawYear: "2009",
        isbn: "978-85-0000-091-0",
        language: PT,
        publication: "São Paulo, SP | Ipê | 2009",
        reference:
          "BARROS, Otávio Lemos. **Geometria analítica:** um tratamento vetorial. 2. ed. São Paulo: Ipê, 2009.",
      },
    ),
    work(
      "44120",
      "tese",
      "Modelagem da qualidade da água em reservatórios do semiárido baiano / 2022",
      "T 628.1 F866m",
      ["Freitas, Joana Coelho"],
      ["Água — Qualidade", "Modelagem matemática", "Semiárido"],
      [
        shelf("bcjc", "Coleção Teses e Dissertações", "T 628.1 F866m", {
          local: 1,
          note: "Consulta local — não empresta",
        }),
      ],
      {
        rawYear: "2022",
        language: PT,
        publication: "Feira de Santana, BA | UEFS | 2022",
        pages: "188 f.",
        thesis: "Tese (Doutorado em Recursos Naturais) — UEFS, 2022",
      },
    ),
    work(
      "48800",
      "periodico",
      "Cadernos de computação e ensino / 2024",
      "P 004.07 C122",
      [],
      ["Computação", "Ensino superior"],
      [
        shelf("bcjc", "Periódicos", "P 004.07 C122", {
          local: 6,
          note: "Consulta local — hemeroteca",
        }),
      ],
      { rawYear: "2024", issn: "2965-0010", language: PT, publication: "Feira de Santana, BA" },
    ),
    work(
      "47755",
      "folheto",
      "Caderno de exercícios de lógica / 0000",
      "511.3 C122",
      [],
      [],
      [shelf("bcjc", "", "511.3 C122", { available: 1 })],
    ),
  ];

  // The "novas no acervo" listing: fewer fields, no citation.
  const NEW = [
    work(
      "52310",
      "livro",
      "Como produzir textos acadêmicos e científicos / 2026",
      "001.8 B823c",
      ["Brasileiro, Ada Magaly Matias"],
      ["Pesquisa — Metodologia", "Redação acadêmica"],
      [shelf("bcjc", GENERAL, "001.8 B823c", { available: 3 })],
      {
        rawYear: "2026",
        isbn: "9786555410051",
        publication: "São Paulo, SP | Contexto | 2026",
        pages: "271 p.",
      },
    ),
    work(
      "52288",
      "cordel",
      "A seca de 1932 em versos : cordel do sertão baiano / 0000",
      "C 869.1 S237s",
      ["Santos, Zé do Sertão"],
      ["Literatura de cordel", "Seca — Bahia"],
      [shelf("bcjc", "Coleção Cordel", "C 869.1 S237s", { local: 1 })],
      { rawYear: "2025", publication: "Feira de Santana, BA | [s.n.] | 2025" },
    ),
    work(
      "52401",
      "produto",
      "Sequência didática para o ensino de genética no ensino médio / 2025",
      "PE 576.5 O48s",
      ["Oliveira, Tiago Ramos de"],
      ["Genética — Estudo e ensino", "Ensino médio"],
      [shelf("bcjc", "Coleção Teses e Dissertações", "PE 576.5 O48s", { available: 1 })],
      { rawYear: "2025", publication: "Feira de Santana, BA | UEFS | 2025" },
    ),
    work(
      "52377",
      "livro",
      "Semiologia médica - 8. ed / 2025",
      "616.075 P816s",
      ["Porto, Celmo Celeno"],
      ["Semiologia", "Diagnóstico clínico"],
      [shelf("saude", GENERAL, "616.075 P816s 8. ed", { available: 2, loans: [7] })],
      {
        rawYear: "2025",
        isbn: "9788527738224",
        publication: "Rio de Janeiro, RJ | Guanabara Koogan | 2025",
      },
    ),
  ];
  const WORKS = [...CATALOGUE, ...NEW];
  const findWork = (id) => WORKS.find((item) => item.id === id);

  // ---------- Search ----------

  const SCOPES = {
    all: "Tudo",
    title: "Título",
    author: "Autor",
    subject: "Assunto",
    isbn: "ISBN",
    call: "Chamada",
  };
  const OPERATORS = { and: "E", or: "OU", not: "NÃO" };
  const JOINERS = { and: " + ", or: " / ", not: " − " };
  const SORTS = {
    relevance: "Relevância",
    newest: "Mais recentes",
    oldest: "Mais antigos",
    title: "Título A–Z",
  };
  const FACETS = {
    type: "Tipo de obra",
    branch: "Biblioteca",
    subject: "Assunto",
    author: "Autor",
    language: "Idioma",
    year: "Ano de publicação",
  };
  const YEARS = {
    2020: { ios: "De 2020 em diante", android: "2020 em diante" },
    2010: "2010 — 2019",
    2000: "2000 — 2009",
    1990: "1990 — 1999",
    old: "Antes de 1990",
    none: "Sem data",
  };
  const YEAR_ORDER = ["2020", "2010", "2000", "1990", "old", "none"];

  const fold = (text) =>
    (text ?? "")
      .normalize("NFD")
      .replaceAll(/\p{Mn}/gu, "")
      .toLowerCase();

  function matches(item, { query, scope }) {
    const isbn = [item.isbn?.value, item.isbn?.pretty];
    const fields = {
      all: [item.raw, ...item.authors, ...item.subjects, item.call, isbn[0]],
      title: [item.raw],
      author: item.authors,
      subject: item.subjects,
      isbn,
      call: [item.call],
    }[scope];
    return fields.some((field) => fold(field).includes(fold(query)));
  }

  const hits = ([first, ...rest]) =>
    WORKS.filter((item) =>
      rest.reduce(
        (held, term) => {
          const matched = matches(item, term);
          return term.op === "and"
            ? held && matched
            : term.op === "or"
              ? held || matched
              : held && !matched;
        },
        matches(item, first),
      ),
    );

  function yearBucket({ year }) {
    if (!year) return "none";
    return year < 1990 ? "old" : `${Math.min(2020, Math.floor(year / 10) * 10)}`;
  }
  const facetKeys = (item, group) =>
    ({
      type: [item.type],
      branch: item.branches,
      subject: item.subjects,
      author: item.authors,
      language: item.language ? [item.language] : [],
      year: [yearBucket(item)],
    })[group];

  const facetLabel = (app, group, key) =>
    ({
      type: () => typeOf(key).plural,
      branch: () => BRANCHES[key].short,
      year: () => YEARS[key][app.platform] ?? YEARS[key],
    })[group]?.() ?? key;

  const FIXED_ORDER = {
    type: Object.keys(TYPES),
    branch: Object.keys(BRANCHES),
    year: YEAR_ORDER,
  };

  // Each option with its count over the whole answer, before any filter.
  function facetValues(session, group) {
    const counts = new Map();
    for (const item of hits(session.terms))
      for (const key of facetKeys(item, group)) counts.set(key, (counts.get(key) ?? 0) + 1);
    const order = FIXED_ORDER[group];
    return [...counts].toSorted(
      order
        ? ([a], [b]) => order.indexOf(a) - order.indexOf(b)
        : ([a, x], [b, y]) => y - x || a.localeCompare(b),
    );
  }

  const activeFacets = ({ facets }) =>
    Object.entries(facets).flatMap(([group, keys]) => keys.map((key) => [group, key]));

  const SORTERS = {
    newest: (a, b) => (b.year ?? 0) - (a.year ?? 0),
    oldest: (a, b) => (a.year ?? 0) - (b.year ?? 0),
    title: (a, b) => a.title.localeCompare(b.title, "pt-BR"),
  };

  function answer({ terms, facets, sort }) {
    const list = hits(terms).filter((item) =>
      Object.entries(facets).every(
        ([group, keys]) => !keys.length || facetKeys(item, group).some((key) => keys.includes(key)),
      ),
    );
    return SORTERS[sort] ? list.toSorted(SORTERS[sort]) : list;
  }

  // One results screen. `loaded` keeps the previous answer on screen while a new one is on its way.
  // phase: loading | reloading | ready | more | failed | more-failed
  const newSession = (terms, facets = {}) => ({
    terms,
    facets,
    sort: "relevance",
    onlyAvailable: false,
    grouped: false,
    phase: "loading",
    loaded: [],
    total: null,
  });

  // The apps page by 25; this catalogue is small, so it pages by 8.
  const PAGE = 8;
  function showPage(session, count) {
    const list = answer(session);
    session.loaded = list.slice(0, count);
    session.total = list.length;
    session.phase = "ready";
  }

  // The library's system gives up on searches this short. A filter saves them only on Android.
  const isTooBroad = (app, { terms, facets }) =>
    terms.length === 1 &&
    terms[0].query.trim().length <= 2 &&
    (app.ios || !Object.values(facets).flat().length);

  const queryOf = (app, { terms }) =>
    app.android
      ? terms.map(({ query }) => query).join(" + ")
      : terms.reduce(
          (text, { query, op }, index) => (index ? text + JOINERS[op] + query : query),
          "",
        );

  // ---------- Copies ----------

  const isClosedLoan = (loan) => loan > 1900;
  const totalOf = ({ available, loans, local }) => available + loans.length + local;
  const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

  // Missing copies never count: "98 de 100", not "98 de 122".
  function availability({ copies }) {
    const dues = copies.flatMap(({ loans }) => loans).filter((loan) => !isClosedLoan(loan));
    const free = copies.filter(({ available }) => available > 0);
    const available = sum(copies, (copy) => copy.available);
    const local = sum(copies, (copy) => copy.local);
    const total = sum(copies, totalOf);
    const verdict = total === local && local ? "local" : available ? "available" : "loaned";
    return {
      available,
      total,
      verdict,
      missing: sum(copies, ({ missing }) => missing),
      nextDue: dues.length ? Math.min(...dues) : null,
      near: free.some(({ branch }) => BRANCHES[branch].near),
      farCampus: free.length ? BRANCHES[free[0].branch].campus : "",
    };
  }

  const VERDICT_TONE = {
    available: { ios: "var(--ok)", android: "var(--status-ok)" },
    loaned: { ios: "var(--dr0)", android: "var(--status-bad)" },
    local: { ios: "var(--lib-indigo)", android: "var(--p-indigo)" },
  };
  const LOAN = { ios: "var(--caution)", android: "var(--status-warn)" };
  const DOWN = { ios: "var(--dr0)", android: "var(--status-bad)" };

  const VERDICT_TEXT = { loaned: "Nenhum disponível", local: "Só consulta local" };

  function dueDate(app, days) {
    const date = new Date(app.now);
    date.setDate(date.getDate() + days);
    const month = date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    return app.ios ? `${date.getDate()} de ${month}.` : `${date.getDate()} ${month}`;
  }

  // A reading: { kind: "fresh" | "stale" | "down", minutes } — undefined while it is being taken.
  const readingOf = (app, id) => app.data.library.readings[id];

  function ago(app, { minutes }) {
    if (minutes < 1) return "agora mesmo";
    if (minutes < 60) return `há ${minutes} min`;
    if (app.ios || minutes < 60 * 20) return `há ${Math.floor(minutes / 60)} h`;
    const at = new Date(app.now - minutes * 60_000);
    return `ontem, ${ui.format.time(at.getHours() * 60 + at.getMinutes())}`;
  }

  const worst = (readings) =>
    readings.find(({ kind }) => kind === "down") ??
    readings.find(({ kind }) => kind === "stale") ??
    readings[0];

  // ---------- Shared pieces ----------

  const frame = (app, options) => ui.page(app, { ...options, className: "lib" });
  const androidBack = `<button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button>`;
  const card = (html, className = "") => `<div class="lib-card ${className}">${html}</div>`;
  const section = (title, trailing = "") =>
    `<div class="lib-section"><h2>${title}</h2>${trailing}</div>`;
  const chevron = (app, ios = 13, android = 20) =>
    app.ios ? sf("chevron.right", ios, { weight: "semibold" }) : md("Filled.ChevronRight", android);

  const note = (app, glyph, text, tone) =>
    `<div class="lib-note${tone ? " toned" : ""}"${tone ? ` style="--tint:${tone}"` : ""}>${icon(app, glyph, app.ios ? 12 : 20, { weight: "semibold" })}<p>${text}</p></div>`;
  const INFO = { ios: "info.circle", android: "Filled.Info" };

  const toneOf = (app, type) => typeOf(type).accent[app.platform] ?? "var(--ink3)";

  // Stands in for a cover: the call number, which is what one needs at the shelf.
  function mark(app, { call, type }, small = false) {
    const [, prefix, number, rest] = call.match(/^([A-Z]{1,2})?\s*(\S+)\s*(.*)$/);
    const glyph = icon(app, typeOf(type).glyph, app.ios ? 11 : 14);
    const size = app.ios ? Math.min(13, (small ? 48 : 64) / number.length) : small ? 13 : 14;
    return `<div class="lib-mark${small ? " small" : ""}${type === "livro" ? " plain" : ""}" style="--tint:${toneOf(app, type)}"><span>${app.ios && prefix ? `<b>${prefix}</b>` : ""}${glyph}</span><strong style="font-size:${size}px">${number}</strong><small>${rest}</small></div>`;
  }

  function typeTag(app, type, size) {
    const { label, glyph, accent } = typeOf(type);
    const color = accent[app.platform] ?? "var(--ink4)";
    return app.ios
      ? `<span class="lib-type" style="color:${color};font-size:${size}px">${sf(glyph.ios, size, { weight: "semibold" })}${label}</span>`
      : `<span class="lib-type" style="color:${color}">${label}</span>`;
  }

  const authorLine = ({ authors }) =>
    authors.length
      ? `${authors.slice(0, 2).join(" · ")}${authors.length > 2 ? ` +${authors.length - 2}` : ""}`
      : "Autoria não informada";

  const chip = (label, { active, act, tone = "var(--ink)", trailing = "" }) =>
    `<button class="lib-chip press" aria-pressed="${Boolean(active)}" data-act="${esc(act)}" style="--tint:${tone}">${esc(label)}${trailing}</button>`;

  // Android's filter chip: a check leads the chosen one.
  const filterChip = (label, active, act, check = true) =>
    `<button class="lib-filter" aria-pressed="${active}" data-act="${act}">${when(active && check, md("Filled.Check", 18))}${label}</button>`;

  const chips = (html) => `<div class="lib-chips hscroll">${html}</div>`;

  function freshness(app, reading, { act, busy }) {
    const checking = !reading || busy;
    const look = !reading
      ? { text: "Consultando o Pergamum…" }
      : {
          fresh: {
            text: `Verificado ${ago(app, reading)}`,
            glyph: { ios: "clock", android: "Filled.Schedule" },
          },
          stale: {
            text: `Última leitura conhecida · ${ago(app, reading)}`,
            glyph: { ios: "hourglass", android: "Filled.HourglassTop" },
            tone: LOAN,
          },
          down: {
            text: "Pergamum não respondeu",
            glyph: { ios: "wifi.slash", android: "Filled.CloudOff" },
            tone: DOWN,
          },
        }[reading.kind];
    const lead = checking
      ? ui.spinner(app.ios ? 12 : 14, {
          color: app.ios ? "var(--ink4)" : "var(--outline)",
          track: app.ios ? "var(--surface3)" : "transparent",
        })
      : icon(app, look.glyph, app.ios ? 11 : 16);
    return `<div class="lib-fresh"${look.tone ? ` style="color:${look.tone[app.platform]}"` : ""}>${lead}<span>${look.text}</span>${when(!checking, `<button data-act="${act}">Atualizar</button>`)}</div>`;
  }

  // The one-line answer under a result.
  function rowAvailability(app, item) {
    const reading = readingOf(app, item.id);
    if (!reading)
      return `<div class="lib-line">${ui.skeleton(app.ios ? 8 : 9, app.ios ? 8 : 9)}${ui.skeleton(app.ios ? 104 : 112, 9)}</div>`;
    if (reading.kind === "down")
      return `<div class="lib-line down">${icon(app, { ios: "wifi.slash", android: "Filled.CloudOff" }, app.ios ? 11 : 16)}<b>Disponibilidade indisponível</b></div>`;
    const stale = reading.kind === "stale";
    const { verdict, available, total } = availability(item);
    const singular = app.ios ? total === 1 : available === 1;
    const text =
      VERDICT_TEXT[verdict] ??
      `${available} de ${total} ${singular ? "disponível" : "disponíveis"}`;
    const where = stale
      ? `última leitura ${ago(app, reading)}`
      : item.branches.length === 1
        ? BRANCHES[item.branches[0]].sigla
        : `${item.branches.length} bibliotecas`;
    return `<div class="lib-line${stale ? " stale" : ""}" style="--tint:${VERDICT_TONE[verdict][app.platform]}"><i></i><b>${text}</b><span>· ${where}</span></div>`;
  }

  const suggestion = (app, { glyph, label, hint, act }) =>
    `<button class="lib-suggestion press" data-act="${act}">${icon(app, glyph, app.ios ? 14 : 22)}<div><strong>${label}</strong>${when(hint, `<small>${hint}</small>`)}</div>${chevron(app, 11)}</button>`;

  const androidFailure = (act) =>
    `<div class="lib-failure"><strong>Não deu para carregar</strong><p>Verifique a conexão e tente de novo.</p><button data-act="${act}">Tentar de novo</button></div>`;

  // ---------- Search entry ----------

  const recentCount = ({ query, scope }) => hits([{ query, scope }]).length.toLocaleString("pt-BR");

  const recentRow = (app, recent, index) =>
    `<button class="lib-recent" data-act="library.recent:${index}">${icon(app, { ios: "clock", android: "Filled.History" }, app.ios ? 13 : 22)}<div><strong class="clamp-1">${esc(recent.query)}</strong>${when(recent.scope !== "all", `<small>em ${SCOPES[recent.scope].toLowerCase()}</small>`)}</div><span>${recentCount(recent)}</span></button>`;

  const newCard = (app, item) =>
    `<button class="lib-card lib-new press" data-act="library.open:${item.id}"><header>${mark(app, item, true)}<div>${typeTag(app, item.type, 9.5)}<strong class="clamp-3">${esc(item.title)}</strong></div></header><p class="clamp-1">${esc(item.authors[0])}</p><em>${icon(app, { ios: "books.vertical", android: "Filled.LibraryBooks" }, app.ios ? 11 : 15, { weight: "semibold" })}Ver disponibilidade</em></button>`;

  const SUBTITLE =
    "Ache o livro, veja se tem exemplar livre e o número da estante antes de sair de casa.";
  const NEW_NOTE =
    "A listagem de novidades vem com menos campos: sem contagem de exemplares e sem referência. A disponibilidade é consultada quando você abre a obra.";
  const CATALOGUE_NOTE =
    "O Pergamum não fornece capas nem resumos. As fichas mostram autoria, assunto, ano e localização — é por elas que a busca funciona.";

  const advancedCard = (app) =>
    `<button class="lib-card lib-advanced press fade-up" style="--delay:.16s" data-act="library.advanced"><i>${icon(app, { ios: "line.3.horizontal.decrease", android: "Filled.ManageSearch" }, app.ios ? 15 : 21)}</i><div><strong>Busca avançada</strong><small>Até 3 termos com E / OU / NÃO</small></div>${chevron(app)}</button>`;

  function recentsAndNews(app) {
    const { recents, news } = app.data.library;
    const rows = recents.map((recent, index) => recentRow(app, recent, index)).join("");
    return `${when(
      recents.length,
      `<div class="fade-up" style="--delay:.2s">${section("Buscas recentes", `<button data-act="library.clearRecents">Limpar</button>`)}${app.ios ? card(rows, "lib-recents") : `<div class="lib-recents">${rows}</div>`}</div>`,
    )}
      ${when(app.ios || news.length, `<div class="fade-up" style="--delay:.24s">${section("Novas no acervo")}<div class="lib-shelf hscroll">${each(news, (item) => newCard(app, item))}</div>${note(app, INFO, NEW_NOTE)}</div>`)}
      <div class="fade-up" style="--delay:.28s">${note(app, { ios: "book", android: "Filled.MenuBook" }, CATALOGUE_NOTE)}</div>`;
  }

  function iosSearch(app) {
    const { phase, query, scope } = app.data.library;
    // The app reuses the materials' failure view here, copy included.
    const failure = `<div class="lib-failure"><i>${sf("wifi.exclamationmark", 22)}</i><p>Não deu para carregar os materiais.</p><button data-act="library.retry">Tentar de novo</button></div>`;
    const waiting =
      phase === "loading"
        ? `<div class="lib-center">${ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" })}</div>`
        : failure;
    const body = `<div class="lib-body lib-hub"><div class="lib-intro fade-up" style="--delay:.02s"><b>Acervo UEFS · Pergamum</b><p>${SUBTITLE}</p></div>
      ${ui.searchField(app, { value: query, placeholder: "Título, autor, assunto, ISBN…", bind: "library.query", submit: "library.search", clear: "library.clearQuery" })}
      <div class="fade-up" style="--delay:.12s">${chips(each(Object.entries(SCOPES), ([id, label]) => chip(label, { active: id === scope, act: `library.scope:${id}` })))}</div>
      ${advancedCard(app)}${recentsAndNews(app)}</div>`;
    return frame(app, {
      title: "Biblioteca",
      large: true,
      back: true,
      backdrop: `<div class="lib-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`,
      body: phase === "ready" ? body : waiting,
    });
  }

  function androidSearch(app) {
    const { phase, query, scope } = app.data.library;
    const rest = {
      ready: () => recentsAndNews(app),
      loading: () => `<div class="lib-waiting">${ui.activity(app, 40)}</div>`,
      error: () => androidFailure("library.retry"),
    }[phase]();
    const clear = `<button class="nav-item" data-act="library.clearQuery" aria-label="Limpar busca">${md("Filled.Close", 24)}</button>`;
    return frame(app, {
      header: `<div class="lib-bar">${androidBack}</div>`,
      body: `<div class="lib-hub"><div class="lib-intro fade-up" style="--delay:.02s"><b>Acervo UEFS · Pergamum</b><h1>Biblioteca</h1><p>${SUBTITLE}</p></div>
        <label class="lib-field fade-up" style="--delay:.1s">${md("Filled.Search", 24)}<input type="text" autocomplete="off" value="${esc(query)}" placeholder="Título, autor, assunto, ISBN…" data-bind="library.query" data-submit="library.search">${when(query, clear)}<button class="nav-item" data-act="library.advanced" aria-label="Busca avançada">${md("Filled.Tune", 24)}</button></label>
        <div class="lib-scopes hscroll fade-up" style="--delay:.13s">${each(Object.entries(SCOPES), ([id, label]) => filterChip(label, id === scope, `library.scope:${id}`))}</div>
        ${advancedCard(app)}${rest}</div>`,
    });
  }

  // ---------- Advanced search ----------

  const searchLabel = (count) =>
    count ? `Buscar ${count} ${count === 1 ? "termo" : "termos"}` : "Buscar";
  const filledRows = ({ rows }) => rows.filter(({ query }) => query.trim());
  const FIELD_SCOPES = Object.entries(SCOPES).filter(([id]) => id !== "all");
  const RESTRICT_TYPES = ["livro", "dissertacao", "cordel", "artigo"];
  const RESTRICT_NOTE =
    "Buscas muito amplas expiram no Pergamum. Restringir aqui evita a espera de 30 s.";

  function iosAdvanced(app) {
    const form = app.data.library.form;
    const { rows, branch, type } = form;
    const operators = Object.entries(OPERATORS).map(([id, label]) => ({ id, label }));
    const term = ({ query, scope, op, key }, index) =>
      `<div data-key="${key}" class="lib-term-row">${when(index, ui.segmented(app, operators, op, `library.op:${index}`))}${card(
        `<header><div class="hscroll">${each(FIELD_SCOPES, ([id, label]) => `<button aria-pressed="${id === scope}" data-act="library.termScope:${index}:${id}">${label}</button>`)}</div>${when(index, `<button class="lib-remove" data-act="library.removeTerm:${index}" aria-label="Remover termo">${sf("xmark", 10, { weight: "bold" })}</button>`)}</header><input type="text" autocomplete="off" value="${esc(query)}" placeholder="Digite o termo" data-bind="library.form.rows.${index}.query" data-submit="library.submitAdvanced">`,
        "lib-term",
      )}</div>`;
    const count = filledRows(form).length;
    return `${ui.sheetBar(app, { title: "Busca avançada", leading: { text: "Cancelar", act: "close", color: "var(--accent)" }, trailing: { text: "Limpar", act: "library.clearAdvanced", color: "var(--ink4)" } })}
      <div class="scroll"><div class="lib-form">${rows.map(term).join("")}
        ${when(rows.length < 3, `<button class="lib-add" data-act="library.addTerm">${sf("plus", 13, { weight: "bold" })}${rows.length === 1 ? "Somar termo" : "Terceiro termo"}</button>`)}
        <div class="lib-restrict">${section("Restringir de saída")}<p>${RESTRICT_NOTE}</p>
          ${chips(each(Object.entries(BRANCHES), ([id, { sigla }]) => chip(sigla, { active: id === branch, act: `library.restrict:branch:${id}` })))}
          ${chips(each(RESTRICT_TYPES, (id) => chip(typeOf(id).plural, { active: id === type, act: `library.restrict:type:${id}`, tone: typeOf(id).accent.ios ?? "var(--ink)" })))}</div></div></div>
      <div class="lib-sheet-footer">${ui.button(app, searchLabel(count), { tone: "accent", icon: sf("magnifyingglass", 14, { weight: "bold" }), action: "library.submitAdvanced", disabled: !count })}</div>`;
  }

  function androidAdvanced(app) {
    const form = app.data.library.form;
    const { rows, branch, type } = form;
    const term = ({ query, scope, op, key }, index) =>
      `<div data-key="${key}">${when(index, `<div class="lib-operators">${each(Object.entries(OPERATORS), ([id, label]) => `<button aria-pressed="${id === op}" data-act="library.op:${index}:${id}">${when(id === op, md("Filled.Check", 18))}${label}</button>`)}</div>`)}
        <div class="lib-outlined"><input type="text" autocomplete="off" value="${esc(query)}" placeholder="Digite o termo" data-bind="library.form.rows.${index}.query" data-submit="library.submitAdvanced"><label>${SCOPES[scope]}</label>${when(index, `<button class="nav-item" data-act="library.removeTerm:${index}" aria-label="Remover termo">${md("Filled.Close", 20)}</button>`)}</div>
        <div class="lib-scopes hscroll">${each(FIELD_SCOPES, ([id, label]) => filterChip(label, id === scope, `library.termScope:${index}:${id}`, false))}</div></div>`;
    const count = filledRows(form).length;
    return `<header class="lib-sheet-title"><button class="nav-item" data-act="close" aria-label="Voltar">${md("Filled.Close", 24)}</button><strong>Busca avançada</strong><button data-act="library.clearAdvanced">Limpar</button></header>
      <div class="scroll"><div class="lib-form">${rows.map(term).join("")}
        ${when(rows.length < 3, `<button class="lib-add" data-act="library.addTerm">${md("Filled.Add", 20)}${rows.length === 1 ? "Somar termo" : "Terceiro termo"}</button>`)}
        <div class="lib-restrict">${section("Restringir de saída")}<p>${RESTRICT_NOTE}</p></div>
        <div class="lib-scopes hscroll">${each(Object.entries(BRANCHES), ([id, { sigla }]) => filterChip(sigla, id === branch, `library.restrict:branch:${id}`))}</div>
        <div class="lib-scopes hscroll">${each(RESTRICT_TYPES, (id) => filterChip(typeOf(id).plural, id === type, `library.restrict:type:${id}`))}</div></div></div>
      <div class="lib-sheet-footer"><button class="lib-cta" data-act="library.submitAdvanced"${count ? "" : " disabled"}>${md("Filled.Search", 20)}${searchLabel(count)}</button></div>`;
  }

  // ---------- Results ----------

  const sessionOf = (app, id = "0") => app.data.library.sessions[id];

  // "Só com exemplar livre" narrows what is on screen; Android waits for each reading to do it.
  const visibleWorks = (app, { loaded, onlyAvailable }) =>
    loaded.filter((item) => {
      if (!onlyAvailable) return true;
      const reading = readingOf(app, item.id);
      const read = app.ios || (reading && reading.kind !== "down");
      return read && availability(item).available > 0;
    });

  function resultRow(app, item) {
    const year = item.year ?? (item.badYear ? "ano ilegível" : "");
    return `<button class="lib-row" data-key="${item.id}" data-act="library.open:${item.id}">${mark(app, item)}<div>
      <p class="lib-meta">${typeTag(app, item.type, 10.5)}${when(year, `<span${item.year ? "" : ' class="odd"'}>${year}</span>`)}${when(item.edition, `<span class="clamp-1">· ${esc(item.edition)}</span>`)}</p>
      <strong class="clamp-2">${esc(item.title)}</strong>${when(item.subtitle, `<small class="clamp-1">${esc(item.subtitle)}</small>`)}
      <em class="clamp-1">${esc(authorLine(item))}</em>${rowAvailability(app, item)}</div></button>`;
  }

  function resultGroups(app, session, works) {
    const rows = (list) => {
      const html = each(list, (item) => resultRow(app, item));
      return app.ios ? card(html, "lib-rows") : html;
    };
    if (!session.grouped) return rows(works);
    return each(
      Object.keys(TYPES)
        .map((type) => [type, works.filter((item) => item.type === type)])
        .filter(([, list]) => list.length),
      ([type, list]) =>
        `<div class="lib-group" data-key="${type}"><h3>${typeOf(type).plural}<span>${list.length}</span><i></i></h3>${rows(list)}</div>`,
    );
  }

  const countLine = (app, id, session, count, aggregate) => {
    const context = activeFacets(session).length
      ? "após filtros"
      : `para “${esc(queryOf(app, session))}”`;
    const { refreshing } = app.data.library;
    const total =
      session.total == null
        ? ui.skeleton(180, 22)
        : `<p><b>${count}</b><span>${count === 1 ? "obra" : "obras"} ${context}</span></p>`;
    return `<div class="lib-count fade-up" style="--delay:.02s">${total}${freshness(app, aggregate, { act: `library.refresh:${id}`, busy: app.android && refreshing })}</div>`;
  };

  function iosResultsBody(app, id, session) {
    const works = visibleWorks(app, session);
    const readings = works.map((item) => readingOf(app, item.id)).filter(Boolean);
    const aggregate = worst(readings);
    const count = session.onlyAvailable ? works.length : session.total;
    const facets = activeFacets(session);
    const banner =
      aggregate?.kind === "down"
        ? note(
            app,
            { ios: "wifi.slash" },
            "O sistema da biblioteca está fora do ar. A lista abaixo é do catálogo; a contagem de exemplares não pôde ser lida — confirme no balcão antes de ir.",
            DOWN.ios,
          )
        : aggregate?.kind === "stale"
          ? note(
              app,
              { ios: "hourglass" },
              `Sem resposta do Pergamum agora. Mostrando a última leitura conhecida, de ${ago(app, aggregate)} — pode ter mudado.`,
              LOAN.ios,
            )
          : "";
    const bar = chips(
      `<button class="lib-chip press" data-act="menu:library.sort:${id}">${sf("arrow.up.arrow.down", 11, { weight: "semibold" })}${SORTS[session.sort]}</button>${each(facets, ([group, key]) => chip(facetLabel(app, group, key), { active: true, act: `library.facet:${id}:${group}:${key}`, trailing: sf("xmark", 9, { weight: "bold" }) }))}${when(facets.length > 1, `<button class="lib-clear" data-act="library.clearFacets:${id}">Limpar</button>`)}`,
    );
    const more = session.loaded.length < session.total;
    const end = more
      ? `<div class="lib-more">${ui.spinner(16, { color: "var(--ink3)", track: "var(--surface3)" })}</div>`
      : `<p class="lib-end">Fim dos resultados · ${count} ${count === 1 ? "obra" : "obras"}</p>`;
    const list = works.length
      ? `${resultGroups(app, session, works)}${end}`
      : card(
          `<p>Nenhuma obra passa pelos filtros ativos.</p><button data-act="library.clearFilters:${id}">Limpar</button>`,
          "lib-dead-end",
        );
    return `<div class="lib-body lib-results">${countLine(app, id, session, count, aggregate)}${banner}${bar}<div class="fade-up" style="--delay:.12s">${list}</div></div>`;
  }

  // Asking for less: too broad, nothing found, or the search itself failed.
  const iosStateCard = (app, glyph, tone, title, text, rows) =>
    `<div class="lib-body">${card(`<i style="--tint:${tone}">${sf(glyph, 24)}</i><h2>${title}</h2><p>${text}</p><div>${each(rows, (row) => suggestion(app, row))}</div>`, "lib-state")}</div>`;

  const BROAD_TEXT =
    "O Pergamum desiste depois de 30 s. Ele não consegue varrer o acervo inteiro — dá um recorte e ele responde na hora.";
  const EMPTY_TEXT =
    "O acervo é catalogado em português e sem resumo — a busca só acha o que está no título, no autor ou no assunto.";

  const isEmpty = (session) =>
    session.phase === "ready" && !session.total && !activeFacets(session).length;

  function iosResults(app, id) {
    const session = sessionOf(app, id);
    const query = queryOf(app, session);
    const { phase, terms } = session;
    const broad = isTooBroad(app, session);
    const empty = isEmpty(session);
    let body;
    if (broad)
      body = iosStateCard(app, "magnifyingglass", LOAN.ios, "Busca muito ampla", BROAD_TEXT, [
        {
          glyph: { ios: "person" },
          label: "Somar um autor",
          hint: "Ex.: cálculo + guidorizzi",
          act: "back",
        },
        {
          glyph: { ios: "text.magnifyingglass" },
          label: "Buscar pelo assunto",
          hint: "Termos do catálogo, não palavras soltas",
          act: "back",
        },
      ]);
    else if (phase === "loading" || phase === "reloading")
      body = `<div class="lib-center">${ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" })}</div>`;
    else if (phase === "failed")
      body = iosStateCard(
        app,
        "wifi.exclamationmark",
        "var(--ink3)",
        "Não deu para buscar no acervo",
        "Verifique a conexão e tente de novo.",
        [
          {
            glyph: { ios: "arrow.clockwise" },
            label: "Tentar de novo",
            act: `library.reload:${id}`,
          },
        ],
      );
    else if (empty)
      body = iosStateCard(
        app,
        "magnifyingglass",
        "var(--ink3)",
        `Nada com “${esc(query)}”`,
        EMPTY_TEXT,
        [
          ...(terms.length === 1 && terms[0].scope !== "all"
            ? [
                {
                  glyph: { ios: "square.grid.2x2" },
                  label: "Buscar em todos os campos",
                  hint: "Em vez de restringir a um campo só",
                  act: `library.broaden:${id}`,
                },
              ]
            : []),
          {
            glyph: { ios: "books.vertical" },
            label: "Buscar pelo número de chamada",
            hint: "Ex.: 515 A638c",
            act: "back",
          },
        ],
      );
    else body = iosResultsBody(app, id, session);
    const count = activeFacets(session).length;
    const refine = `<button class="nav-item lib-refine-button" data-act="library.refine:${id}" aria-label="Refinar" style="color:${count ? "var(--accent)" : "var(--ink2)"}">${sf("line.3.horizontal.decrease", 17, { weight: "semibold" })}${when(count, `<b>${count}</b>`)}</button>`;
    return frame(app, {
      title: query,
      back: true,
      trailing: broad || empty ? undefined : refine,
      atEnd: `library.more:${id}`,
      body,
    });
  }

  const skeletonRow = (opacity) =>
    `<div class="lib-row waiting" style="opacity:${opacity}">${ui.skeleton(56, 80, { radius: 12 })}<div>${ui.skeleton(70, 9)}${ui.skeleton(240, 13)}${ui.skeleton(150, 10)}${ui.skeleton(120, 9)}</div></div>`;

  function androidResultsList(app, id, session) {
    const { loaded, phase, total } = session;
    const works = visibleWorks(app, session);
    const aggregate = worst(loaded.map((item) => readingOf(app, item.id)).filter(Boolean));
    const facets = activeFacets(session);
    const banner =
      aggregate && aggregate.kind !== "fresh"
        ? ui.banner(app, {
            tone: aggregate.kind === "down" ? "danger" : "warn",
            title:
              aggregate.kind === "down"
                ? "Pergamum não respondeu"
                : `Última leitura conhecida · ${ago(app, aggregate)}`,
            text:
              aggregate.kind === "down"
                ? "O sistema da biblioteca está fora do ar. A lista abaixo é do catálogo; a contagem de exemplares não pôde ser lida — confirme no balcão antes de ir."
                : "Sem resposta do Pergamum agora. Mostrando a última leitura conhecida — pode ter mudado.",
            className: "lib-banner",
          })
        : "";
    const bar = `<div class="lib-scopes hscroll"><button class="lib-sort" data-act="library.refine:${id}">${md("Filled.SwapVert", 18)}${SORTS[session.sort]}</button>${each(facets, ([group, key]) => `<button class="lib-facet" data-act="${esc(`library.facet:${id}:${group}:${key}`)}" aria-label="Remover filtro">${md("Filled.Check", 16)}${esc(facetLabel(app, group, key))}${md("Filled.Close", 15)}</button>`)}${when(facets.length > 1, `<button class="lib-clear" data-act="library.clearFacets:${id}">Limpar filtros</button>`)}</div>`;
    const deadEnd = `<div class="lib-dead-end">${md("Filled.SearchOff", 34)}<p>Nenhuma obra passa pelos filtros ativos.</p><button data-act="library.clearFilters:${id}">Limpar filtros</button></div>`;
    const ended = total != null && loaded.length >= total;
    const footer = `${when(phase === "more", each([1, 0.7, 0.4], skeletonRow))}
      ${when(phase === "more-failed", `<button class="lib-append-retry" data-act="library.more:${id}">Carregar mais não funcionou — toque para tentar de novo</button>`)}
      <div class="lib-end">${when(!ended && phase !== "more-failed", '<i class="lib-linear"></i>')}${ended ? `Fim dos resultados · ${loaded.length} ${loaded.length === 1 ? "obra" : "obras"}` : when(total != null, `${loaded.length} de ${total} carregadas`)}</div>`;
    let list = `${resultGroups(app, session, works)}${footer}`;
    if (phase === "loading") list = each([1, 0.78, 0.56, 0.34], skeletonRow);
    else if (phase === "ready" && !works.length) list = deadEnd;
    return `${countLine(app, id, session, total, aggregate)}${banner}${bar}${list}`;
  }

  const androidState = (app, glyph, warn, title, text, rows) =>
    `<div class="lib-state"><i class="${warn ? "warn" : ""}">${md(glyph, 34)}</i><h2>${title}</h2><p>${text}</p></div><div class="lib-suggestions">${each(rows, (row) => suggestion(app, row))}</div>`;

  function androidResults(app, id) {
    const session = sessionOf(app, id);
    const { terms, phase } = session;
    const count = activeFacets(session).length;
    const [{ query, scope }] = terms;
    const header = `<div class="lib-query-bar"><div data-act="back" role="button" tabindex="0"><button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><p><strong class="clamp-1">${esc(queryOf(app, session))}</strong>${when(scope !== "all", `<small>${SCOPES[scope]}</small>`)}</p><button class="nav-item" data-act="back" aria-label="Editar busca">${md("Filled.Close", 20)}</button></div><button class="lib-tune${count ? " active" : ""}" data-act="library.refine:${id}" aria-label="Refinar">${md("Filled.Tune", 22)}${when(count, `<b>${count}</b>`)}</button></div>`;
    let body;
    if (isTooBroad(app, session))
      body = androidState(app, "Filled.SearchOff", true, "Busca muito ampla", BROAD_TEXT, [
        {
          glyph: { android: "Filled.ManageSearch" },
          label: "Somar um autor",
          hint: "Ex.: cálculo + guidorizzi",
          act: "back",
        },
        {
          glyph: { android: "Filled.LocationOn" },
          label: "Só na Central Julieta Carteado",
          hint: "A maior parte do acervo está lá",
          act: `library.facet:${id}:branch:bcjc`,
        },
        {
          glyph: { android: "Filled.MenuBook" },
          label: "Só livros",
          hint: "Descarta cordéis, artigos e teses",
          act: `library.facet:${id}:type:livro`,
        },
      ]);
    else if (phase === "failed")
      body = `<div class="lib-search-failed">${androidFailure(`library.reload:${id}`)}</div>`;
    else if (isEmpty(session))
      body = androidState(app, "Filled.Search", false, `Nada com “${esc(query)}”`, EMPTY_TEXT, [
        ...(scope !== "all"
          ? [
              {
                glyph: { android: "Filled.Search" },
                label: "Buscar em todos os campos",
                hint: "Em vez de um campo só",
                act: `library.broaden:${id}`,
              },
            ]
          : []),
        {
          glyph: { android: "Filled.ManageSearch" },
          label: "Ajustar a busca",
          hint: "Termos do catálogo, não palavras soltas",
          act: "back",
        },
      ]);
    else body = androidResultsList(app, id, session);
    return frame(app, {
      header,
      atEnd: `library.more:${id}`,
      body: `<div class="lib-results">${body}</div>`,
    });
  }

  // ---------- Refine ----------

  function iosRefine(app, id) {
    const session = sessionOf(app, id);
    const { open, all } = app.data.library.refine;
    const count = activeFacets(session).length;
    const shown = session.onlyAvailable ? visibleWorks(app, session).length : (session.total ?? 0);
    const toggle = (key, title, hint) =>
      `<div><span><strong>${title}</strong><small>${hint}</small></span>${ui.toggle(app, session[key], `library.toggle:${id}:${key}`, { color: "var(--success)", label: title })}</div>`;
    const group = ([key, label]) => {
      const values = facetValues(session, key);
      const selected = session.facets[key] ?? [];
      const isOpen = open.includes(key);
      const visible = all.includes(key) ? values : values.slice(0, 5);
      return `<section class="${isOpen ? "open" : ""}"><button class="lib-facet-head" data-act="library.refineOpen:${key}" aria-expanded="${isOpen}">${label}${when(selected.length, `<b>${selected.length}</b>`)}<span></span>${sf("chevron.right", 12, { weight: "semibold" })}</button>${when(
        isOpen,
        `<div>${each(visible, ([value, number]) => `<button class="lib-facet-row" role="checkbox" aria-checked="${selected.includes(value)}" data-act="${esc(`library.facet:${id}:${key}:${value}`)}">${sf(selected.includes(value) ? "checkmark.square.fill" : "square", 19)}<span class="clamp-1">${esc(facetLabel(app, key, value))}</span><small>${number}</small></button>`)}${when(visible.length < values.length, `<button class="lib-show-all" data-act="library.refineAll:${key}">Ver todos os ${values.length}</button>`)}</div>`,
      )}</section>`;
    };
    return `${ui.sheetBar(app, { title: "Refinar", leading: { text: "Limpar", act: `library.clearFacets:${id}`, color: count ? "var(--accent)" : "var(--ink4)", disabled: !count }, trailing: { text: "Pronto", act: "close", color: "var(--accent)" } })}
      <div class="scroll"><div class="lib-refine">${card(`${toggle("onlyAvailable", "Só com exemplar livre", "Filtra depois de ler a disponibilidade — some se o Pergamum estiver fora")}${toggle("grouped", "Agrupar por tipo", "Separa cordel, teses e artigos dos livros")}`, "lib-toggles")}
        <div class="lib-facets">${each(
          Object.entries(FACETS).filter(([key]) => facetValues(session, key).length),
          group,
        )}</div>
        ${note(app, INFO, "As contagens somam mais que o total: uma obra pode ter vários assuntos e estar em mais de uma biblioteca.")}</div></div>
      <div class="lib-sheet-footer">${ui.button(app, `Ver ${shown} ${shown === 1 ? "obra" : "obras"}`, { tone: "accent", action: "close" })}</div>`;
  }

  function androidRefine(app, id) {
    const session = sessionOf(app, id);
    const { open, all } = app.data.library.refine;
    const count = activeFacets(session).length;
    const toggle = (key, title, hint) =>
      `<div class="lib-switch"><span><strong>${title}</strong><small>${hint}</small></span>${ui.toggle(app, session[key], `library.toggle:${id}:${key}`, { label: title })}</div>`;
    const group = ([key, label]) => {
      const values = facetValues(session, key);
      const selected = session.facets[key] ?? [];
      const isOpen = open.includes(key);
      const visible = all.includes(key) ? values : values.slice(0, 5);
      return `<section class="${isOpen ? "open" : ""}"><button class="lib-facet-head" data-act="library.refineOpen:${key}" aria-expanded="${isOpen}">${label}${when(selected.length, `<b>${selected.length}</b>`)}<span></span>${md("Filled.ExpandMore", 22)}</button>${when(
        isOpen,
        `${each(visible, ([value, number]) => `<button class="lib-facet-row" role="checkbox" aria-checked="${selected.includes(value)}" data-act="${esc(`library.facet:${id}:${key}:${value}`)}"><i>${when(selected.includes(value), md("Filled.Check", 16))}</i><span class="clamp-1">${esc(facetLabel(app, key, value))}</span><small>${number}</small></button>`)}${when(visible.length < values.length, `<button class="lib-show-all" data-act="library.refineAll:${key}">Ver todos os ${values.length}</button>`)}`,
      )}</section>`;
    };
    const { total } = session;
    return `<header class="lib-sheet-title refine"><strong>Refinar</strong><button data-act="library.clearFacets:${id}"${count ? "" : " disabled"}>Limpar filtros</button></header>
      <div class="scroll"><div class="lib-refine"><h3>Ordenar por</h3>${each(Object.entries(SORTS), ([sort, label]) => `<button class="lib-radio" role="radio" aria-checked="${sort === session.sort}" data-act="library.sortBy:${id}:${sort}"><i></i>${label}</button>`)}
        <hr>${toggle("onlyAvailable", "Só com exemplar livre", "Filtra o que já foi consultado — some se o Pergamum estiver fora")}${toggle("grouped", "Agrupar por tipo", "Separa cordéis, teses e artigos dos livros")}<hr>
        ${each(
          Object.entries(FACETS).filter(([key]) => facetValues(session, key).length),
          group,
        )}
        ${note(app, INFO, "As contagens vêm do próprio Pergamum e somam mais que o total: uma obra pode ter vários assuntos e estar em mais de uma biblioteca.")}</div></div>
      <div class="lib-sheet-footer"><button class="lib-cta" data-act="close">${total == null ? "Aplicar" : `Ver ${total} ${total === 1 ? "obra" : "obras"}`}</button></div>`;
  }

  // ---------- One work ----------

  function answerText(app, item) {
    const state = availability(item);
    const { verdict, available, total } = state;
    const head =
      VERDICT_TEXT[verdict] ?? `${available} de ${total} ${available === 1 ? "livre" : "livres"}`;
    const hint = {
      available: state.near
        ? "Dá para pegar hoje na sua biblioteca — número de chamada abaixo."
        : `Só há exemplar livre em ${state.farCampus}.`,
      local: "Não pode sair da biblioteca. Dá para consultar e fotocopiar no local.",
      loaned:
        state.nextDue == null
          ? "Todos emprestados e sem devolução prevista."
          : `Todos emprestados. A próxima devolução prevista é ${dueDate(app, state.nextDue)}.`,
    }[verdict];
    return { head, hint, tone: VERDICT_TONE[verdict][app.platform] };
  }

  // The screen's answer: how many copies are free, and how much to trust that number.
  function answerCard(app, item) {
    const reading = readingOf(app, item.id);
    const { head, hint, tone } = answerText(app, item);
    let body;
    if (!reading)
      body = `<div class="lib-answer-wait">${app.ios ? ui.skeleton(172, 22) + ui.skeleton(118, 12) : ui.skeleton(180, 24) + ui.skeleton(124, 12)}</div>`;
    else if (reading.kind === "down")
      body = `<h2 class="down">${icon(app, { ios: "wifi.slash", android: "Filled.CloudOff" }, app.ios ? 16 : 24, { weight: "semibold" })}Não deu para verificar</h2><p>O Pergamum não respondeu. O catálogo abaixo é confiável — a contagem de exemplares, não. Pergunte no balcão antes de contar com o exemplar.</p>`;
    else {
      const stale = reading.kind === "stale";
      body = `<h2 style="--tint:${stale ? LOAN[app.platform] : tone}"><i></i>${head}</h2><p>${hint}</p>${when(stale, note(app, { ios: "hourglass", android: "Filled.HourglassTop" }, `Esta é a última leitura conhecida, de ${ago(app, reading)}. O Pergamum não respondeu agora.`, LOAN[app.platform]))}`;
    }
    return card(
      `${body}<hr>${freshness(app, reading, { act: `library.recheck:${item.id}`, busy: app.android && app.data.library.refreshing })}`,
      "lib-answer",
    );
  }

  function whereCard(app, item) {
    const places = each(item.branches, (id) => {
      const { name, campus, near } = BRANCHES[id];
      const areas = [
        ...new Set(item.copies.filter(({ branch }) => branch === id).map(({ area }) => area)),
      ].join(" · ");
      return `<div class="lib-place${near ? "" : " far"}">${icon(app, near ? { ios: "books.vertical", android: "Filled.LibraryBooks" } : { ios: "mappin.and.ellipse", android: "Filled.LocationOn" }, app.ios ? 12 : 19)}<span><strong>${areas || (app.android ? GENERAL : "")}</strong><small>${name} · ${campus}${near ? "" : " — outro campus"}</small></span></div>`;
    });
    return card(
      `<small class="lib-label">Número de chamada</small><button class="lib-call" data-act="library.copy:${item.id}:call"><strong>${item.call}</strong>${icon(app, { ios: "doc.on.doc", android: "Filled.ContentCopy" }, app.ios ? 14 : 20)}</button><div>${places}</div>`,
      "lib-where",
    );
  }

  function copyCard(app, group, down) {
    const { branch, area, call, available, loans, missing, local, note: localNote } = group;
    const { sigla, near, campus, name } = BRANCHES[branch];
    const dues = loans.filter((loan) => !isClosedLoan(loan));
    const closed = loans.filter(isClosedLoan);
    const verdict = available ? "available" : local ? "local" : "loaned";
    const line = (glyph, tone, text, hint, faded) =>
      `<div class="lib-copy-line${faded ? " faded" : ""}" style="--tint:${tone[app.platform]}">${icon(app, glyph, app.ios ? 11 : 17, { weight: "bold" })}<span><strong>${text}</strong>${when(hint, `<small>${hint}</small>`)}</span></div>`;
    const lines = [
      available &&
        line(
          { ios: "checkmark", android: "Filled.CheckCircle" },
          VERDICT_TONE.available,
          `${available} na estante agora`,
        ),
      dues.length &&
        line(
          { ios: "clock", android: "Filled.Schedule" },
          LOAN,
          `${dues.length} ${dues.length === 1 ? "emprestado" : "emprestados"}`,
          `Próxima devolução ${dueDate(app, Math.min(...dues))}`,
        ),
      closed.length &&
        line(
          { ios: "hourglass", android: "Filled.HourglassTop" },
          { ios: "var(--ink3)", android: "var(--on-surface-variant)" },
          `${closed.length} sem devolução registrada`,
          `Empréstimo vencido desde ${Math.min(...closed)} — registro nunca fechado`,
          true,
        ),
      local && line(INFO, VERDICT_TONE.local, `${local} de consulta local`, localNote),
      missing &&
        line(
          { ios: "exclamationmark.triangle", android: "Filled.Report" },
          { ios: "var(--ink4)", android: "var(--outline)" },
          `${missing} ${missing === 1 ? "desaparecido" : "desaparecidos"}`,
          "Consta no catálogo, não está na estante — fora da conta acima",
          true,
        ),
    ].filter(Boolean);
    const volume = app.android && call.match(/v\.\s?\d+/i)?.[0];
    const far = `<em>${icon(app, { ios: "mappin.and.ellipse", android: "Filled.LocationOn" }, app.ios ? 9.5 : 14, { weight: "bold" })}${campus}</em>`;
    return card(
      `<header><div><p><b>${sigla}</b>${when(volume, `<span>${volume}</span>`)}${when(!near, far)}</p><strong>${call}</strong><small>${[area, name].filter(Boolean).join(" · ")}</small></div>
        <aside style="--tint:${down ? "var(--ink4, var(--outline))" : VERDICT_TONE[verdict][app.platform]}"><b>${down ? "—" : available}</b>${when(!down, `<small>de ${totalOf(group)}</small>`)}</aside></header>${when(!down, `<div>${lines.join("")}</div>`)}`,
      "lib-copy",
    );
  }

  const boldRuns = (text) => esc(text).replaceAll(/\*\*(.+?)\*\*/g, "<b>$1</b>");

  function identifiers(app, { id, isbn }) {
    const code = (label, value, part) => {
      const tag = part ? "button" : "span";
      return `<${tag}${part ? ` data-act="library.copy:${id}:${part}"` : ""}><small>${label}</small><b>${esc(value)}</b>${when(app.ios && part, sf("doc.on.doc", 11))}</${tag}>`;
    };
    const number = isbn?.value
      ? code(isbn.value.length === 13 ? "ISBN" : "ISBN-10", isbn.pretty, "isbn")
      : isbn?.note
        ? code("Registro", isbn.note, app.android && "note")
        : "";
    return `<div class="lib-ids">${number}${code("Acervo", id, "id")}</div>`;
  }

  function workBody(app, item) {
    const { missing, available, total } = availability(item);
    const down = readingOf(app, item.id)?.kind === "down";
    const registered = total + missing;
    const { recordOpen } = app.data.library;
    const badYear = item.badYear && `ano registrado como “${item.badYear}”`;
    const meta = (
      app.ios
        ? [item.year ?? badYear, item.edition, item.language, item.volumes]
        : [item.year, item.edition, item.language, badYear]
    )
      .filter(Boolean)
      .join(" · ");
    const authors = app.ios
      ? `<div class="lib-authors">${item.authors.length ? each(item.authors, (author) => `<button data-act="${esc(`library.jump:author:${author}`)}">${esc(author)}</button>`) : "<span>Autoria não informada</span>"}</div>`
      : when(
          item.authors.length,
          `<div class="lib-scopes hscroll">${each(item.authors, (author) => `<button class="lib-sort" data-act="${esc(`library.jump:author:${author}`)}">${md("Filled.Person", 17)}${esc(author)}</button>`)}</div>`,
        );
    const recordToggle = `<button data-act="library.record">${recordOpen ? "Ocultar" : "Mostrar"}${when(app.android, md("Filled.ExpandMore", 20, { className: recordOpen ? "up" : "" }))}</button>`;
    const subjects = each(item.subjects, (subject) =>
      app.ios
        ? chip(subject, { act: `library.jump:subject:${subject}` })
        : `<button class="lib-sort" data-act="${esc(`library.jump:subject:${subject}`)}">${esc(subject)}</button>`,
    );
    const reference = item.reference
      ? card(
          `<p>${boldRuns(item.reference)}</p><button data-act="library.copy:${item.id}:reference">${icon(app, { ios: "doc.on.doc", android: "Filled.ContentCopy" }, app.ios ? 12 : 18)}Copiar ABNT</button>`,
          "lib-reference",
        )
      : note(
          app,
          INFO,
          "Este registro não traz referência pronta — só as listagens completas do Pergamum trazem. Monte a citação a partir da ficha acima.",
        );
    const missingNote = `O catálogo lista ${registered} exemplares, mas ${missing} estão registrados como desaparecidos. A conta honesta é ${available} de ${total}.`;
    return `<div class="lib-body lib-work">
      <div class="lib-title fade-up" style="--delay:.02s">${typeTag(app, item.type, 11)}<h1>${esc(item.title)}</h1>${when(item.subtitle, `<p>${esc(item.subtitle)}</p>`)}</div>
      <div class="fade-up" style="--delay:.06s">${authors}<p class="lib-work-meta">${esc(meta) || (app.android ? "Sem metadados de publicação" : "")}</p></div>
      <div class="scale-in" style="--delay:.1s">${answerCard(app, item)}</div>
      <div class="fade-up" style="--delay:.16s">${section("Onde está")}${whereCard(app, item)}</div>
      <div class="fade-up" style="--delay:.2s">${section("Exemplares", `<span>${down ? `${registered} registrados` : `${total} na conta`}</span>`)}<div class="lib-copies">${each(item.copies, (group) => copyCard(app, group, down))}${when(missing && !down, note(app, { ios: "exclamationmark.triangle", android: "Filled.Report" }, missingNote))}</div></div>
      <div class="fade-up" style="--delay:.24s">${section("Ficha do catálogo", recordToggle)}${when(
        recordOpen,
        card(
          each(
            item.record,
            ([label, value]) =>
              `<div><small class="lib-label">${label}</small><p>${esc(value)}</p></div>`,
          ),
          "lib-record",
        ),
      )}</div>
      ${when(subjects, `<div class="fade-up" style="--delay:.26s">${section("Assuntos")}<div class="${app.ios ? "lib-chips" : "lib-scopes"} hscroll">${subjects}</div></div>`)}
      <div class="fade-up" style="--delay:.28s">${section("Referência")}${reference}</div>
      ${identifiers(app, item)}
      <p class="lib-raw">O acervo não fornece capa, resumo nem número de páginas nesta consulta. Título registrado como “${esc(item.raw)}”.${when(item.junk, ` O “${item.junk}” no fim é ruído do catálogo.`)}</p></div>`;
  }

  const iosWork = (app, id) => {
    const item = findWork(id);
    return frame(app, {
      title: item.title,
      back: true,
      backdrop: `<div class="lib-tint" style="--tint:${toneOf(app, item.type)}"></div>`,
      body: workBody(app, item),
    });
  };

  // Android loses the record if the system closed the app while this screen was open.
  const androidWork = (app, id) => {
    const item = app.data.library.recordLost ? null : findWork(id);
    return frame(app, {
      header: `<div class="lib-bar">${androidBack}<strong class="clamp-1">${esc(item?.title)}</strong></div>`,
      body: item
        ? workBody(app, item)
        : `<div class="lib-search-failed"><div class="lib-failure"><strong>${esc(findWork(id)?.title ?? "Registro não carregado")}</strong><p>Volte para a busca e abra a obra de novo.</p><button data-act="back">Voltar</button></div></div>`,
    });
  };

  // ---------- Behaviour ----------

  function takeReading(app) {
    if (app.offline || app.outcome === "library.availability-down") return { kind: "down" };
    if (app.outcome === "library.availability-stale") return { kind: "stale", minutes: 970 };
    return { kind: "fresh", minutes: 0 };
  }

  // Asks the circulation system title by title, so the answers arrive one after the other.
  function consult(app, ids, done = () => {}) {
    const { readings } = app.data.library;
    ids.forEach((id, index) =>
      app.after(500 + index * 160, () => {
        readings[id] = takeReading(app);
        if (index === ids.length - 1) done();
      }),
    );
  }

  const searchFails = (app) => app.offline || app.outcome === "library.search-error";

  function fetchPage(app, session) {
    const more = session.phase === "more";
    app.after(more ? 1100 : 800, () => {
      if (searchFails(app)) {
        // iOS keeps its spinner at the end of the list when a later page fails.
        session.phase = more ? (app.ios ? "ready" : "more-failed") : "failed";
        return;
      }
      const before = new Set(session.loaded.map(({ id }) => id));
      showPage(session, more ? session.loaded.length + PAGE : PAGE);
      const fresh = session.loaded.map(({ id }) => id).filter((id) => !before.has(id));
      for (const id of fresh) delete app.data.library.readings[id];
      consult(app, fresh);
      const visible = visibleWorks(app, session).length;
      if (visible < 5 && session.loaded.length < session.total) loadMore(app, session);
    });
  }

  function reload(app, session) {
    session.phase = session.loaded.length ? "reloading" : "loading";
    if (app.android) session.total = null;
    fetchPage(app, session);
  }

  function loadMore(app, session) {
    session.phase = "more";
    fetchPage(app, session);
  }

  function openResults(app, terms, facets) {
    const { library } = app.data;
    const session = newSession(terms, facets);
    const id = `${library.nextSession++}`;
    library.sessions[id] = session;
    app.push("library.results", id);
    if (isTooBroad(app, session)) session.phase = "ready";
    else fetchPage(app, session);
  }

  const COPIED = {
    call: "Número de chamada copiado",
    isbn: "ISBN copiado",
    note: "Registro copiado",
    reference: "Referência ABNT copiada",
    id: "Código do acervo copiado",
  };
  const copied = (app, part, options) =>
    app.toast(
      COPIED[part],
      app.ios
        ? { icon: { ios: "doc.on.doc" }, className: "lib-toast", ms: 2200, ...options }
        : { ms: 4000, ...options },
    );

  const newForm = (query = "") => ({
    rows: [
      { key: "r1", query, scope: "title", op: "and" },
      { key: "r2", query: "", scope: "author", op: "and" },
    ],
    branch: null,
    type: null,
  });

  // Splits "0:type:livro" into its first parts and the rest.
  const parts = (arg, count) => {
    const list = arg.split(":");
    return [...list.slice(0, count), list.slice(count).join(":")];
  };

  const actions = {
    retry(app) {
      const { library } = app.data;
      library.phase = "loading";
      app.after(1000, () => {
        library.phase = app.offline || app.outcome === "library.load-error" ? "error" : "ready";
      });
    },
    clearQuery(app) {
      app.data.library.query = "";
    },
    scope(app, scope) {
      app.data.library.scope = scope;
    },
    search(app) {
      const { query, scope } = app.data.library;
      if (query.trim()) openResults(app, [{ query: query.trim(), scope }]);
    },
    recent(app, index) {
      const { query, scope } = app.data.library.recents[index];
      openResults(app, [{ query, scope }]);
    },
    clearRecents(app) {
      app.data.library.recents = [];
    },
    jump(app, arg) {
      const [scope, query] = parts(arg, 1);
      openResults(app, [{ query, scope }]);
    },
    // Android carries what was typed into the first term.
    advanced(app) {
      app.data.library.form = newForm(app.android ? app.data.library.query : "");
      app.sheet("library.advanced");
    },
    termScope(app, arg) {
      const [index, scope] = arg.split(":");
      app.data.library.form.rows[index].scope = scope;
    },
    op(app, arg) {
      const [index, op] = arg.split(":");
      app.data.library.form.rows[index].op = op;
    },
    addTerm(app) {
      const { rows } = app.data.library.form;
      rows.push({ key: `r${Date.now()}`, query: "", scope: "subject", op: "and" });
    },
    removeTerm(app, index) {
      app.data.library.form.rows.splice(Number(index), 1);
    },
    restrict(app, arg) {
      const [group, key] = arg.split(":");
      const { form } = app.data.library;
      form[group] = form[group] === key ? null : key;
    },
    clearAdvanced(app) {
      for (const row of app.data.library.form.rows) row.query = "";
    },
    submitAdvanced(app) {
      const { form } = app.data.library;
      const terms = filledRows(form).map(({ query, scope, op }) => ({
        query: query.trim(),
        scope,
        op,
      }));
      if (!terms.length) return;
      app.closeSheet();
      const restrictions = Object.entries({ branch: form.branch, type: form.type });
      const facets = restrictions.filter(([, key]) => key).map(([group, key]) => [group, [key]]);
      openResults(app, terms, Object.fromEntries(facets));
    },
    reload: (app, id) => reload(app, sessionOf(app, id)),
    more(app, id) {
      const session = sessionOf(app, id);
      const waiting = session.phase === "ready" || session.phase === "more-failed";
      if (waiting && session.loaded.length < session.total) loadMore(app, session);
    },
    broaden(app, id) {
      const session = sessionOf(app, id);
      session.terms[0].scope = "all";
      reload(app, session);
    },
    refresh(app, id) {
      const { library } = app.data;
      const ids = sessionOf(app, id)
        .loaded.map((item) => item.id)
        .filter((item) => library.readings[item]);
      library.refreshing = true;
      if (app.ios) for (const item of ids) delete library.readings[item];
      consult(app, ids, () => {
        library.refreshing = false;
      });
    },
    refine(app, id) {
      app.data.library.refine = { open: ["type", "branch"], all: [] };
      app.sheet("library.refine", id);
    },
    refineOpen(app, group) {
      const { refine } = app.data.library;
      refine.open = refine.open.includes(group)
        ? refine.open.filter((item) => item !== group)
        : [...refine.open, group];
    },
    refineAll(app, group) {
      app.data.library.refine.all.push(group);
    },
    sortBy(app, arg) {
      const [id, sort] = arg.split(":");
      const session = sessionOf(app, id);
      session.sort = sort;
      reload(app, session);
    },
    toggle(app, arg) {
      const [id, key] = arg.split(":");
      const session = sessionOf(app, id);
      session[key] = !session[key];
    },
    facet(app, arg) {
      const [id, group, key] = parts(arg, 2);
      const session = sessionOf(app, id);
      const keys = session.facets[group] ?? [];
      session.facets[group] = keys.includes(key)
        ? keys.filter((item) => item !== key)
        : [...keys, key].toSorted();
      reload(app, session);
    },
    // The chip row and the refine sheet drop the facets and keep the switches.
    clearFacets(app, id) {
      const session = sessionOf(app, id);
      if (!activeFacets(session).length) return;
      session.facets = {};
      reload(app, session);
    },
    // The empty list also turns off "Só com exemplar livre", which may be what emptied it.
    clearFilters(app, id) {
      sessionOf(app, id).onlyAvailable = false;
      actions.clearFacets(app, id);
    },
    // iOS asks again for every work it opens; Android keeps the reading the list took.
    open(app, id) {
      const { readings } = app.data.library;
      app.data.library.recordOpen = true;
      if (app.ios || !readings[id]) {
        delete readings[id];
        consult(app, [id]);
      }
      app.push("library.work", id);
    },
    recheck(app, id) {
      const { library } = app.data;
      library.refreshing = true;
      if (app.ios) delete library.readings[id];
      consult(app, [id], () => {
        library.refreshing = false;
      });
    },
    record(app) {
      app.data.library.recordOpen = !app.data.library.recordOpen;
    },
    copy(app, arg) {
      copied(app, arg.split(":")[1]);
    },
  };

  // ---------- States ----------

  const setData = (app, values) => Object.assign(app.data.library, values);
  const searchState = (change) => (app) => {
    app.tab("me", ["library"]);
    change?.(app);
  };
  const advancedState = (form) =>
    searchState((app) => {
      setData(app, { form: { ...newForm(), ...form } });
      app.sheet("library.advanced");
    });
  const row = (key, query, scope, op = "and") => ({ key, query, scope, op });

  // A finished search. `change` gets the session after its first page landed.
  const resultsState = (terms, change, facets = {}) =>
    searchState((app) => {
      const session = newSession(terms, facets);
      app.data.library.sessions["0"] = session;
      showPage(session, PAGE);
      app.push("library.results", "0");
      change?.(app, session);
    });
  const CALCULO = [{ query: "cálculo", scope: "all" }];
  const readAll = (app, reading) => {
    for (const item of WORKS) app.data.library.readings[item.id] = reading;
  };
  const refineState = (change, facets) =>
    resultsState(
      CALCULO,
      (app, session) => {
        setData(app, { refine: { open: ["type", "branch"], all: [] } });
        change?.(app, session);
        app.sheet("library.refine", "0");
      },
      facets,
    );
  const workState = (id, change) => (app) => {
    app.tab("me", ["library", ["library.work", id]]);
    change?.(app);
  };

  const STALE = { kind: "stale", minutes: 970 };
  const catalog = [
    { heading: "Search" },
    { id: "library.idle", label: "Before searching", run: searchState() },
    {
      id: "library.typing",
      label: "Typing",
      run: searchState((app) => {
        setData(app, { query: "estrutura" });
        app.showKeyboard("text");
      }),
    },
    {
      id: "library.scope",
      label: "Searching one field",
      run: searchState((app) => setData(app, { query: "guidorizzi", scope: "author" })),
    },
    {
      id: "library.no-recents",
      label: "No recent searches",
      run: searchState((app) => setData(app, { recents: [] })),
    },
    {
      id: "library.no-news",
      label: "Nothing new in the library",
      note: "Android hides the shelf; iOS keeps its title and note.",
      run: searchState((app) => setData(app, { news: [] })),
    },
    {
      id: "library.loading",
      label: "Loading",
      note: "Android can already search while the rest loads.",
      run: searchState((app) => setData(app, { phase: "loading" })),
    },
    {
      id: "library.error",
      label: "Could not load",
      note: "Android can still search. iOS shows the materials' message here.",
      run: searchState((app) => setData(app, { phase: "error" })),
    },
    { heading: "Advanced search" },
    { id: "library.advanced-empty", label: "Empty", run: advancedState() },
    {
      id: "library.advanced-one",
      label: "One term",
      run: advancedState({ rows: [row("r1", "cálculo", "title")] }),
    },
    {
      id: "library.advanced-two",
      label: "Two terms, either one",
      run: advancedState({
        rows: [row("r1", "cálculo", "title"), row("r2", "leithold", "author", "or")],
      }),
    },
    {
      id: "library.advanced-full",
      label: "Three terms and restrictions",
      run: advancedState({
        rows: [
          row("r1", "cálculo", "title"),
          row("r2", "flemming", "author"),
          row("r3", "integral", "subject", "not"),
        ],
        branch: "bcjc",
        type: "livro",
      }),
    },
    { heading: "Results" },
    {
      id: "library.searching",
      label: "Searching",
      run: resultsState(CALCULO, (app, session) => {
        Object.assign(session, { phase: "loading", loaded: [], total: null });
      }),
    },
    {
      id: "library.results-checking",
      label: "Found, checking the copies",
      run: resultsState(CALCULO, (app) => setData(app, { readings: {} })),
    },
    { id: "library.results-list", label: "Copies checked", run: resultsState(CALCULO) },
    {
      id: "library.results-one",
      label: "One result",
      run: resultsState([{ query: "515 A638c", scope: "call" }]),
    },
    {
      id: "library.results-terms",
      label: "Two terms",
      note: "Android always joins the terms with a plus; iOS shows the chosen operator.",
      run: resultsState([
        { query: "cálculo", scope: "title" },
        { query: "geometria", scope: "subject", op: "not" },
      ]),
    },
    {
      id: "library.results-odd-records",
      label: "Incomplete records",
      run: resultsState([
        { query: "caderno", scope: "title" },
        { query: "várias variáveis", scope: "title", op: "or" },
      ]),
    },
    {
      id: "library.results-reordering",
      label: "Changing the order",
      run: resultsState(CALCULO, (app, session) => {
        Object.assign(session, { sort: "newest", phase: "reloading" });
        if (app.android) session.total = null;
      }),
    },
    {
      id: "library.results-sort-menu",
      label: "Choosing the order",
      only: "ios",
      note: "On Android the order is part of the refine sheet.",
      run: resultsState(CALCULO, (app) => app.menu("library.sort", "0", ".lib-chip")),
    },
    {
      id: "library.results-title",
      label: "Ordered by title",
      run: resultsState(CALCULO, (app, session) => {
        session.sort = "title";
        showPage(session, PAGE);
      }),
    },
    {
      id: "library.results-grouped",
      label: "Grouped by type",
      run: resultsState(CALCULO, (app, session) => {
        session.grouped = true;
        showPage(session, WORKS.length);
      }),
    },
    {
      id: "library.results-loading-more",
      label: "Loading more",
      note: "Scroll to the end. The apps load 25 at a time, this small catalogue 8.",
      run: resultsState(CALCULO, (app, session) => {
        session.phase = "more";
      }),
    },
    {
      id: "library.results-more-failed",
      label: "Could not load more",
      only: "android",
      note: "Scroll to the end. iOS keeps its spinner there.",
      run: resultsState(CALCULO, (app, session) => {
        session.phase = "more-failed";
      }),
    },
    {
      id: "library.results-end",
      label: "All loaded",
      note: "Scroll to the end.",
      run: resultsState(CALCULO, (app, session) => showPage(session, WORKS.length)),
    },
    { heading: "Results: filters" },
    {
      id: "library.results-filtered",
      label: "One filter",
      run: resultsState(CALCULO, undefined, { type: ["livro"] }),
    },
    {
      id: "library.results-filters",
      label: "Several filters",
      run: resultsState(CALCULO, undefined, { type: ["livro"], branch: ["bcjc", "saude"] }),
    },
    {
      id: "library.results-only-available",
      label: "Only with a free copy",
      note: "iOS counts what is left; Android keeps the total of the search.",
      run: resultsState(CALCULO, (app, session) => {
        session.onlyAvailable = true;
        showPage(session, WORKS.length);
      }),
    },
    {
      id: "library.results-filtered-empty",
      label: "Filters leave nothing",
      run: resultsState(CALCULO, undefined, { type: ["cordel"], branch: ["saude"] }),
    },
    {
      id: "library.results-available-empty",
      label: "Filters leave no free copy",
      note: "Clearing here also turns off “Só com exemplar livre”. Beside the chips and in the refine sheet it clears only the filters.",
      run: resultsState(
        CALCULO,
        (app, session) => {
          session.onlyAvailable = true;
        },
        { type: ["dissertacao"] },
      ),
    },
    { heading: "Results: the library's system" },
    {
      id: "library.results-stale",
      label: "Last known copies",
      run: resultsState(CALCULO, (app) => readAll(app, STALE)),
    },
    {
      id: "library.results-down",
      label: "System down",
      run: resultsState(CALCULO, (app) => readAll(app, { kind: "down" })),
    },
    {
      id: "library.results-refreshing",
      label: "Checking again",
      run: resultsState(CALCULO, (app) => {
        setData(app, { refreshing: true });
        if (app.ios) setData(app, { readings: {} });
      }),
    },
    { heading: "Results: nothing to show" },
    {
      id: "library.too-broad",
      label: "Too broad",
      run: resultsState([{ query: "a", scope: "all" }]),
    },
    {
      id: "library.no-results",
      label: "Nothing found",
      run: resultsState([{ query: "cálculo aplicado a jogos", scope: "all" }]),
    },
    {
      id: "library.no-results-field",
      label: "Nothing found in one field",
      run: resultsState([{ query: "geometria", scope: "author" }]),
    },
    {
      id: "library.search-failed",
      label: "Could not search",
      note: "Offline looks the same.",
      run: resultsState(CALCULO, (app, session) => {
        Object.assign(session, { phase: "failed", loaded: [], total: null });
      }),
    },
    { heading: "Refine" },
    { id: "library.refine", label: "No filters", run: refineState() },
    {
      id: "library.refine-selected",
      label: "Filters chosen",
      run: refineState(undefined, { type: ["livro"], branch: ["bcjc"] }),
    },
    {
      id: "library.refine-switches",
      label: "Only free copies, grouped",
      run: refineState((app, session) => {
        Object.assign(session, { onlyAvailable: true, grouped: true });
      }),
    },
    {
      id: "library.refine-subjects",
      label: "Every subject",
      run: refineState((app) => setData(app, { refine: { open: ["subject"], all: ["subject"] } })),
    },
    {
      id: "library.refine-other-groups",
      label: "Author, language and year",
      run: refineState((app) =>
        setData(app, { refine: { open: ["author", "language", "year"], all: [] } }),
      ),
    },
    { heading: "A work" },
    { id: "library.work-available", label: "Free copies, two volumes", run: workState("4278") },
    {
      id: "library.work-branches",
      label: "Free copies in three libraries",
      run: workState("36602"),
    },
    { id: "library.work-loaned", label: "All on loan, with a return date", run: workState("8891") },
    {
      id: "library.work-loaned-no-date",
      label: "All on loan, no return date",
      run: workState("28915"),
    },
    { id: "library.work-far", label: "Free only on another campus", run: workState("16077") },
    { id: "library.work-local", label: "Reading room only", run: workState("41266") },
    { id: "library.work-cordel", label: "Cordel, special collection", run: workState("5502") },
    { id: "library.work-journal", label: "Journal without an author", run: workState("48800") },
    { id: "library.work-new", label: "New book, no citation", run: workState("52310") },
    {
      id: "library.work-odd-record",
      label: "Unreadable year and no ISBN",
      run: workState("22104"),
    },
    { id: "library.work-bare", label: "Almost empty record", run: workState("47755") },
    {
      id: "library.work-record-hidden",
      label: "Record hidden",
      run: workState("4278", (app) => setData(app, { recordOpen: false })),
    },
    {
      id: "library.work-lost",
      label: "Record not loaded",
      only: "android",
      note: "Only after the system closed the app with this screen open.",
      run: workState("4278", (app) => setData(app, { recordLost: true })),
    },
    { heading: "A work: the library's system" },
    {
      id: "library.work-checking",
      label: "Checking the copies",
      run: workState("4278", (app) => setData(app, { readings: {} })),
    },
    {
      id: "library.work-refreshing",
      label: "Checking again",
      only: "android",
      note: "iOS goes back to the first check.",
      run: workState("4278", (app) => setData(app, { refreshing: true })),
    },
    {
      id: "library.work-stale",
      label: "Last known copies",
      run: workState("10233", (app) => readAll(app, STALE)),
    },
    {
      id: "library.work-stale-yesterday",
      label: "Last known copies, from yesterday",
      run: workState("10233", (app) => readAll(app, { kind: "stale", minutes: 1500 })),
    },
    {
      id: "library.work-down",
      label: "System down",
      run: workState("4278", (app) => readAll(app, { kind: "down" })),
    },
    { heading: "Copying" },
    {
      id: "library.copied-call",
      label: "Call number copied",
      run: workState("4278", (app) => copied(app, "call", { sticky: true })),
    },
    {
      id: "library.copied-reference",
      label: "Citation copied",
      run: workState("4278", (app) => copied(app, "reference", { sticky: true })),
    },
    {
      id: "library.copied-isbn",
      label: "ISBN copied",
      run: workState("4278", (app) => copied(app, "isbn", { sticky: true })),
    },
    {
      id: "library.copied-id",
      label: "Record number copied",
      run: workState("4278", (app) => copied(app, "id", { sticky: true })),
    },
    {
      id: "library.copied-note",
      label: "Record note copied",
      only: "android",
      note: "On iOS the note is not a button.",
      run: workState("22104", (app) => copied(app, "note", { sticky: true })),
    },
  ];

  feature("library", {
    data() {
      const first = newSession(CALCULO);
      showPage(first, PAGE);
      return {
        phase: "ready",
        query: "",
        scope: "all",
        recents: [
          { query: "cálculo", scope: "all" },
          { query: "guidorizzi", scope: "author" },
          { query: "515 A638c", scope: "call" },
          { query: "literatura de cordel", scope: "subject" },
        ],
        news: NEW,
        form: newForm(),
        sessions: { 0: first },
        nextSession: 1,
        refine: { open: ["type", "branch"], all: [] },
        readings: Object.fromEntries(WORKS.map(({ id }) => [id, { kind: "fresh", minutes: 2 }])),
        refreshing: false,
        recordOpen: true,
        recordLost: false,
      };
    },
    screens: {
      library: { ios: iosSearch, android: androidSearch },
      "library.results": { ios: iosResults, android: androidResults },
      "library.work": { ios: iosWork, android: androidWork },
    },
    sheets: {
      "library.advanced": {
        ios: iosAdvanced,
        android: androidAdvanced,
        detent: (app) => (app.ios ? "large" : "fit"),
        grabber: (app) => app.android,
      },
      "library.refine": {
        ios: iosRefine,
        android: androidRefine,
        detent: (app) => (app.ios ? "large" : "fit"),
        grabber: (app) => app.android,
      },
    },
    menus: {
      "library.sort": (app, id) =>
        Object.entries(SORTS).map(([sort, label]) => ({
          label,
          checked: sessionOf(app, id).sort === sort,
          act: `library.sortBy:${id}:${sort}`,
        })),
    },
    actions,
    outcomes: [
      ["library.load-error", "Library: the search page does not load"],
      ["library.search-error", "Library: the search fails"],
      ["library.availability-stale", "Library: only the last known copies"],
      ["library.availability-down", "Library: copies cannot be checked"],
    ],
    catalog: [
      { group: "Study", id: "library", title: "Biblioteca", icon: "library", states: catalog },
    ],
  });
})();
