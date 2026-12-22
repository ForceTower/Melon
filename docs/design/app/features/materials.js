// Materiais: the hub, a discipline's shelf, one material, the saved shelf and the upload wizard.
// iOS: Features/Materials · Android: ui/feature/materials
(() => {
  const { feature, ui, parts } = window.UNES;
  const { esc, when, each, sf, md, icon, alpha, disciplineColor } = ui;

  // ---------- Model, shared by both platforms ----------

  const KINDS = {
    exam: {
      label: "Prova",
      plural: "Provas",
      hint: "provas antigas",
      example: "Ex: Prova 1 — listas e pilhas",
      glyph: { ios: "doc.text", android: "Filled.Quiz" },
      tone: { ios: "var(--dr0)", android: "var(--p-coral)" },
    },
    list: {
      label: "Lista",
      plural: "Listas",
      hint: "listas resolvidas",
      example: "Ex: Lista 3 resolvida",
      glyph: { ios: "list.bullet.rectangle", android: "Filled.Checklist" },
      tone: { ios: "var(--dr1)", android: "var(--p-teal)" },
    },
    summary: {
      label: "Resumo",
      plural: "Resumos",
      hint: "resumos de conteúdo",
      example: "Descreva o material",
      glyph: { ios: "doc.plaintext", android: "Filled.StickyNote2" },
      tone: { ios: "var(--dr2)", android: "var(--p-magenta)" },
    },
    formula: {
      label: "Formulário",
      plural: "Formulários",
      hint: "formulários",
      example: "Descreva o material",
      glyph: { ios: "function", android: "Filled.Functions" },
      tone: { ios: "var(--caution)", android: "var(--p-amber)" },
    },
  };
  const KIND_IDS = Object.keys(KINDS);
  const FILES = {
    pdf: { label: "PDF", glyph: { ios: "doc", android: "Filled.Description" }, open: "Abrir PDF" },
    photo: {
      label: "Foto",
      glyph: { ios: "camera", android: "Filled.PhotoCamera" },
      open: "Abrir foto",
    },
  };
  const STATUS = {
    pending: {
      label: "Em análise",
      glyph: { ios: "clock", android: "Filled.Schedule" },
      tone: { ios: "var(--caution)", android: "var(--status-warn)" },
    },
    rejected: {
      label: "Não aprovado",
      glyph: { ios: "exclamationmark.triangle", android: "Filled.Warning" },
      tone: { ios: "var(--dr0)", android: "var(--status-bad)" },
    },
  };
  const REPORT_REASONS = [
    ["illegible", "Arquivo de baixa qualidade ou ilegível"],
    ["ongoing_exam", "Prova do semestre atual em andamento"],
    ["restricted_by_teacher", "Conteúdo restrito pelo professor"],
    ["wrong_discipline", "Não corresponde à disciplina"],
    ["other", "Outro motivo"],
  ];

  // uploader: course and entry year, never a name.
  const shared = (id, discipline, kind, title, semester, extra = {}) => ({
    id,
    discipline,
    kind,
    title,
    semester,
    teacher: null,
    pages: 1,
    file: "pdf",
    useful: 0,
    downloads: 0,
    course: "Ciência da Computação",
    entryYear: 2024,
    note: null,
    status: "published",
    mine: false,
    voted: false,
    saved: false,
    ...extra,
  });

  const createItems = () => [
    shared("a1", "d1", "exam", "Prova 1 — Listas e pilhas", "2026.1", {
      teacher: "Camila Ribeiro",
      pages: 4,
      useful: 128,
      downloads: 412,
      note: "Prova completa com o espelho de correção da professora nas duas últimas páginas.",
      saved: true,
    }),
    shared("a2", "d1", "exam", "Prova 2 — Árvores e recursão", "2025.2", {
      teacher: "Camila Ribeiro",
      pages: 3,
      useful: 86,
      downloads: 274,
      course: "Eng. de Computação",
      entryYear: 2023,
    }),
    shared("a3", "d1", "list", "Lista 3 resolvida — pilhas e filas", "2026.1", {
      teacher: "Camila Ribeiro",
      pages: 7,
      useful: 64,
      downloads: 190,
      entryYear: 2025,
      note: "Resolução comentada de todos os 12 exercícios, feita em grupo de estudos.",
      voted: true,
    }),
    shared("a4", "d1", "list", "Lista 4 — árvores binárias", "2026.1", {
      pages: 5,
      file: "photo",
      useful: 22,
      downloads: 71,
      course: "Sistemas de Informação",
    }),
    shared("a5", "d1", "summary", "Resumão — estruturas lineares", "2026.1", {
      pages: 6,
      useful: 173,
      downloads: 520,
      entryYear: 2023,
      note: "Mapa mental + tabela de complexidade Big-O de cada operação.",
      saved: true,
    }),
    shared("a6", "d1", "formula", "Complexidade Big-O — cola", "2025.1", {
      file: "photo",
      useful: 95,
      downloads: 340,
      course: "Eng. de Computação",
      entryYear: 2022,
    }),
    shared("a7", "d1", "list", "Lista 5 resolvida — grafos", "2026.1", {
      teacher: "Camila Ribeiro",
      pages: 8,
      mine: true,
      status: "pending",
    }),
    shared("a8", "d1", "exam", "Prova 1 — turma da manhã", "2026.2", {
      teacher: "Camila Ribeiro",
      pages: 4,
      file: "photo",
      mine: true,
      status: "rejected",
      reason:
        "Provas do semestre atual (2026.2) não podem ser compartilhadas enquanto a avaliação estiver em andamento.",
    }),
    shared("b1", "d2", "exam", "Prova 1 — integrais definidas", "2026.1", {
      teacher: "Adriana Matos",
      pages: 2,
      useful: 241,
      downloads: 980,
      course: "Engenharia Civil",
    }),
    shared("b2", "d2", "exam", "Prova 2 — séries e sequências", "2025.2", {
      teacher: "Adriana Matos",
      pages: 3,
      useful: 118,
      downloads: 402,
      course: "Física",
      entryYear: 2023,
    }),
    shared("b3", "d2", "list", "Lista 2 resolvida — substituição trigonométrica", "2026.1", {
      teacher: "Adriana Matos",
      pages: 11,
      useful: 77,
      downloads: 233,
      course: "Matemática",
    }),
    shared("b4", "d2", "summary", "Técnicas de integração em 4 páginas", "2025.2", {
      pages: 4,
      useful: 312,
      downloads: 1280,
      course: "Eng. de Computação",
      entryYear: 2022,
      note: "Quando usar cada técnica, com um exemplo resolvido por página.",
      saved: true,
    }),
    shared("b5", "d2", "formula", "Tabela de derivadas e integrais", "2024.2", {
      useful: 420,
      downloads: 2140,
      course: "Engenharia Civil",
      entryYear: 2021,
    }),
    shared("c1", "d3", "exam", "Prova 1 — oscilações e ondas", "2026.1", {
      teacher: "João Nascimento",
      pages: 4,
      useful: 58,
      downloads: 161,
      course: "Física",
    }),
    shared("c2", "d3", "summary", "Termodinâmica sem sofrimento", "2025.2", {
      teacher: "João Nascimento",
      pages: 9,
      useful: 102,
      downloads: 377,
      course: "Engenharia de Alimentos",
      entryYear: 2023,
    }),
    shared("c3", "d3", "formula", "Formulário de ondas e calor", "2025.2", {
      pages: 2,
      file: "photo",
      useful: 66,
      downloads: 208,
      course: "Física",
    }),
    shared("e1", "d4", "list", "Lista 1 resolvida — classes e objetos", "2026.1", {
      teacher: "Rafael Almeida",
      pages: 6,
      useful: 31,
      downloads: 94,
    }),
    shared("e2", "d4", "summary", "Herança, composição e interfaces", "2026.1", {
      pages: 5,
      useful: 49,
      downloads: 137,
      course: "Sistemas de Informação",
    }),
    shared("g1", "p1", "exam", "Prova final — laços e vetores", "2025.1", {
      teacher: "Camila Ribeiro",
      pages: 3,
      useful: 40,
      downloads: 115,
    }),
  ];

  const plural = (count, one, other) => `${count} ${count === 1 ? one : other}`;
  const compact = (value) =>
    value < 1000
      ? `${value}`
      : `${(value / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  const fold = (text) =>
    (text ?? "")
      .normalize("NFD")
      .replaceAll(/\p{Mn}/gu, "")
      .toLowerCase()
      .trim();

  const toneOf = (app, { tone }) => tone[app.platform];
  const glyphOf = (app, { glyph }, ios, android, options) =>
    icon(app, glyph, app.ios ? ios : android, options);

  const byId = (app, id) => app.data.materials.items.find((item) => item.id === id);
  // Each discipline's shelf keeps its own search and filter.
  const shelfOf = (app, id) =>
    (app.data.materials.shelves[id] ??= { phase: "ready", query: "", kind: null });
  const publishedIn = (app, disciplineId) =>
    app.data.materials.items.filter(
      (item) => item.discipline === disciplineId && item.status === "published",
    );
  const countOf = (items, kind) => items.filter((item) => item.kind === kind).length;
  const requestFails = (app, outcome) => app.offline || app.outcome === outcome;

  // Newest semester first, searched by title or teacher.
  function visibleItems(app, disciplineId) {
    const { query, kind } = shelfOf(app, disciplineId);
    const words = fold(query);
    return publishedIn(app, disciplineId)
      .filter((item) => !kind || item.kind === kind)
      .filter(
        (item) => !words || fold(item.title).includes(words) || fold(item.teacher).includes(words),
      )
      .toSorted((a, b) => b.semester.localeCompare(a.semester));
  }

  // ---------- Shared pieces ----------

  const frame = (app, options) =>
    ui.page(app, { ...options, className: `mat ${options.className ?? ""}` });

  // Android pins a bare back button; the headline scrolls with the content.
  const androidBar = ({ title = "", trailing = "" } = {}) =>
    `<div class="mat-bar"><button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>${title}</strong>${trailing}</div>`;

  const card = (html, className = "") => `<div class="mat-card ${className}">${html}</div>`;
  const section = (title, trailing = "") =>
    `<div class="mat-section"><h2>${esc(title)}</h2>${when(trailing, `<span>${trailing}</span>`)}</div>`;

  const badge = (app, kind, size = 44) =>
    `<i class="mat-badge" style="--tint:${toneOf(app, KINDS[kind])};--size:${size}px">${glyphOf(app, KINDS[kind], size * 0.42, 20, { weight: "semibold" })}</i>`;

  const pill = (app, status) =>
    `<span class="mat-pill" style="--tint:${toneOf(app, STATUS[status])}">${glyphOf(app, STATUS[status], 10, 12, { weight: "bold" })}${STATUS[status].label}</span>`;

  const chevron = (app, ios = 13, android = 18) =>
    app.ios ? sf("chevron.right", ios, { weight: "semibold" }) : md("Filled.ChevronRight", android);

  // The main button of a screen or step.
  function cta(app, label, { symbol, action, disabled, busy, height = 54 }) {
    if (app.ios)
      return ui.button(app, label, {
        tone: "accent",
        action,
        disabled: disabled || busy,
        icon: busy
          ? ui.spinner(16, { color: "#fff", track: alpha("#fff", 0.4) })
          : symbol && sf(symbol.ios, 15, { weight: "bold" }),
      });
    const face = busy
      ? ui.spinner(20, { color: "var(--on-primary)" })
      : `${symbol ? md(symbol.android, 20) : ""}${label}`;
    return `<button class="mat-cta" style="height:${height}px" data-act="${action}"${disabled || busy ? " disabled" : ""}>${face}</button>`;
  }
  const PLUS = { ios: "plus", android: "Filled.Add" };

  const loading = (app) =>
    `<div class="mat-loading">${app.ios ? ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" }) : ui.activity(app, 40)}</div>`;

  const failure = (app, action) =>
    app.ios
      ? `<div class="mat-notice"><i>${sf("wifi.exclamationmark", 22)}</i><p>Não deu para carregar os materiais.</p><button data-act="${action}">Tentar de novo</button></div>`
      : `<div class="mat-notice"><strong>Não deu pra carregar</strong><p>Verifique sua conexão e tente novamente.</p><button data-act="${action}">Tentar novamente</button></div>`;

  // The always-dark mesh plate of the hub and the empty shelf.
  const plate = (app, className, body, tint = "var(--plum)") =>
    `<div class="mat-plate ${className} scale-in" style="--delay:.1s;--tint:${tint}">${ui.mesh(app.ios ? "warm" : ["var(--coral)", "var(--amber)", "var(--magenta)"])}<div class="mat-veil"></div><div class="mat-plate-body">${body}</div></div>`;

  const plateButton = (app, label, action) =>
    `<button class="mat-plate-button press" data-act="${action}">${app.ios ? sf("plus", 13, { weight: "bold" }) : md("Filled.Add", 18)}${label}</button>`;

  function row(app, item) {
    const kind = KINDS[item.kind];
    const meta = [
      item.semester,
      plural(item.pages, "pág", "págs"),
      item.teacher?.split(" ")[0],
    ].filter(Boolean);
    const thumb = app.ios
      ? sf(item.voted ? "hand.thumbsup.fill" : "hand.thumbsup", 12, { weight: "semibold" })
      : md("Filled.ThumbUp", 13);
    return `<button class="mat-row" data-key="${item.id}" data-act="materials.open:${item.id}" style="--tint:${toneOf(app, kind)}">
      ${badge(app, item.kind)}
      <div><p class="mat-kind">${kind.label}${when(item.saved, icon(app, { ios: "bookmark.fill", android: "Filled.Bookmark" }, app.ios ? 9 : 13))}</p>
        <strong class="clamp-1">${esc(item.title)}</strong>
        <small>${meta.map((text) => `<span>${esc(text)}</span>`).join(app.ios ? "<i>·</i>" : " · ")}</small></div>
      <aside><span class="${item.voted ? "voted" : ""}">${thumb}${app.ios ? compact(item.useful) : item.useful}</span>${glyphOf(app, FILES[item.file], 11, 13)}</aside></button>`;
  }

  const mineRow = (app, item) =>
    `<button class="mat-row mine" data-key="${item.id}" data-act="materials.open:${item.id}">
      ${badge(app, item.kind)}
      <div><strong class="clamp-1">${esc(item.title)}</strong>${pill(app, item.status)}${when(app.ios && item.reason, `<p class="mat-reason">${esc(item.reason)}</p>`)}</div>
      ${chevron(app, 12, 16)}</button>`;

  // ---------- Hub ----------

  function hubHero(app, saved) {
    const chip = `<button class="mat-plate-saved press" data-act="materials.openSaved" aria-label="Materiais salvos">${icon(app, { ios: "bookmark.fill", android: "Filled.Bookmark" }, app.ios ? 12 : 18)}${saved}</button>`;
    return plate(
      app,
      "hero",
      `<span class="mat-plate-badge">${app.ios ? sf("sparkles", 10, { weight: "semibold" }) : md("Filled.AutoAwesome", 13)}Feito por estudantes</span>
      <strong>Provas antigas, listas resolvidas e resumos, compartilhados pela sua turma.</strong>
      <p>Contribua com um arquivo e desbloqueie o acervo das suas turmas.</p>
      <div class="mat-plate-actions">${plateButton(app, "Contribuir", "sheet:materials.upload")}${when(saved || app.android, chip)}</div>`,
    );
  }

  function hubDiscipline(app, discipline, index) {
    const items = publishedIn(app, discipline.id);
    const tally = each(
      KIND_IDS.filter((kind) => countOf(items, kind)),
      (kind) =>
        `<span><i style="background:${toneOf(app, KINDS[kind])}"></i>${plural(countOf(items, kind), KINDS[kind].label, KINDS[kind].plural).toLowerCase()}</span>`,
    );
    return `<button class="mat-card mat-discipline press fade-up" style="--tint:${disciplineColor(app, discipline)};--delay:${0.2 + (app.ios ? 0 : index * 0.05)}s" data-act="materials.openDiscipline:${discipline.id}">
      <i class="mat-code">${discipline.code}</i>
      <div><strong class="clamp-2">${esc(discipline.name)}</strong>${items.length ? `<p class="mat-tally">${tally}</p>` : "<small>Sem materiais ainda · seja o primeiro</small>"}</div>
      <aside>${when(app.android && !items.length, "vazia")}${chevron(app)}</aside></button>`;
  }

  function hub(app) {
    const { phase, items } = app.data.materials;
    const { disciplines, semester } = app.sample;
    const total = disciplines.flatMap(({ id }) => publishedIn(app, id)).length;
    const saved = items.filter((item) => item.saved).length;
    const loaded = phase === "ready";
    const subtitle = `<p class="mat-subtitle fade-up" style="--delay:.04s">${plural(total, app.ios ? "material" : "materiais", "materiais")} nas suas ${disciplines.length} disciplinas${when(semester, ` de ${semester?.code}`)}</p>`;
    const content = `${hubHero(app, saved)}${section("Suas disciplinas")}
      <div class="mat-stack">${each(disciplines, (discipline) => hubDiscipline(app, discipline, disciplines.indexOf(discipline)))}</div>
      <p class="mat-footnote fade-up" style="--delay:.3s">Materiais são enviados por estudantes e passam por moderação antes de aparecer aqui.</p>`;
    const body = loaded
      ? `${subtitle}${content}`
      : phase === "loading"
        ? loading(app)
        : failure(app, "materials.retryHub");
    if (app.android)
      return frame(app, {
        header: androidBar(),
        body: `<div class="mat-body"><h1 class="mat-title">Materiais</h1>${body}</div>`,
      });
    return frame(app, {
      refresh: true,
      title: "Materiais",
      large: true,
      back: true,
      backdrop: `<div class="mat-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`,
      body: `<div class="mat-body">${body}</div>`,
    });
  }

  // ---------- A discipline's shelf ----------

  const shelfHeader = (app, discipline, count) =>
    `<header class="mat-shelf-header fade-up" style="--delay:.02s;--tint:${disciplineColor(app, discipline)}"><p><b>${discipline.code}</b>Materiais da turma</p><h1>${esc(discipline.name)}</h1>${when(count != null, `<small>${plural(count, "material disponível", "materiais disponíveis")}</small>`)}</header>`;

  function kindChips(app, id, items) {
    const { kind: active } = shelfOf(app, id);
    const chip = (kind, label, count, glyph, tint) =>
      `<button class="press" aria-pressed="${kind === (active ?? "all")}" data-act="materials.filter:${id}:${kind}" style="--tint:${tint}">${glyph}${label} <b>${count}</b></button>`;
    return `<div class="mat-chips hscroll fade-up" style="--delay:.1s">${chip("all", "Tudo", items.length, "", app.ios ? "var(--ink)" : "var(--primary)")}${each(
      KIND_IDS.filter((kind) => countOf(items, kind)),
      (kind) =>
        chip(
          kind,
          KINDS[kind].plural,
          countOf(items, kind),
          app.ios ? sf(KINDS[kind].glyph.ios, 11, { weight: "semibold" }) : "",
          toneOf(app, KINDS[kind]),
        ),
    )}</div>`;
  }

  function shelfContent(app, id) {
    const { items: all } = app.data.materials;
    const { query, kind } = shelfOf(app, id);
    const published = publishedIn(app, id);
    const mine = all.filter((item) => item.discipline === id && item.status !== "published");
    const found = visibleItems(app, id);
    const search = ui.searchField(app, {
      value: query,
      placeholder: "Buscar por título ou professor",
      bind: `materials.shelves.${id}.query`,
      clear: app.ios ? `materials.clearQuery:${id}` : undefined,
      className: "mat-search",
    });
    const results = found.length
      ? card(
          each(found, (item) => row(app, item)),
          "rows",
        )
      : card(
          `<strong>Nada encontrado</strong><p>Ajuste os filtros ou envie você mesmo esse material.</p>`,
          "mat-no-results",
        );
    return {
      search,
      body: `${kindChips(app, id, published)}
        ${when(
          mine.length,
          `<div class="fade-up" style="--delay:.14s">${section("Meus envios")}${card(
            each(mine, (item) => mineRow(app, item)),
            "rows wide",
          )}</div>`,
        )}
        <div class="fade-up" style="--delay:.2s">${section(kind ? KINDS[kind].plural : "Acervo", plural(found.length, "item", "itens"))}${results}</div>`,
    };
  }

  function emptyShelf(app, discipline) {
    const pitch = plate(
      app,
      "pitch",
      `<i>${app.ios ? sf("sparkles", 26) : md("Filled.AutoAwesome", 28)}</i><strong>Seja o primeiro a contribuir</strong><p>Ainda não há materiais de ${esc(discipline.name)}. Sua prova antiga ou lista resolvida pode salvar a próxima turma na véspera da prova.</p>${plateButton(app, "Enviar primeiro material", `sheet:materials.upload:${discipline.id}`)}`,
      app.ios ? `var(--d${discipline.color % 5})` : undefined,
    );
    if (app.android) return pitch;
    const kinds = each(
      KIND_IDS,
      (kind) =>
        `<div class="mat-row what">${badge(app, kind, 38)}<div><strong>${KINDS[kind].plural}</strong><small>${KINDS[kind].hint}</small></div></div>`,
    );
    return `${pitch}<div class="fade-up" style="--delay:.2s">${section("O que você pode enviar")}${card(kinds, "rows what")}</div>`;
  }

  function shelf(app, id) {
    const discipline = app.sample.discipline(id);
    const { phase } = shelfOf(app, id);
    const tint = disciplineColor(app, discipline);
    const ready = phase === "ready";
    const empty =
      ready && !app.data.materials.items.some(({ discipline: owner }) => owner === discipline.id);
    const waiting = phase === "loading" ? loading(app) : failure(app, `materials.retryShelf:${id}`);
    const { search, body } = ready && !empty ? shelfContent(app, id) : { search: "" };
    const header = shelfHeader(
      app,
      discipline,
      ready && !empty ? publishedIn(app, id).length : null,
    );
    const content = !ready ? waiting : empty ? emptyShelf(app, discipline) : body;
    const footer =
      ready && !empty
        ? cta(app, "Contribuir com material", {
            symbol: PLUS,
            action: `sheet:materials.upload:${id}`,
          })
        : undefined;
    return frame(app, {
      className: footer ? "mat-floating" : "",
      refresh: app.ios,
      ...(app.ios ? { title: discipline.code, back: true } : { header: androidBar() }),
      backdrop: `<div class="mat-tint shelf" style="--tint:${tint}"></div>`,
      // iOS keeps the search under the bar and, until the shelf loads, shows nothing but the wait.
      body: `<div class="mat-body">${app.ios ? `${search}${when(ready, header)}` : `${header}${search}`}${content}</div>`,
      footer,
    });
  }

  // ---------- Saved ----------

  function saved(app) {
    const { savedPhase, items } = app.data.materials;
    const list = items.filter((item) => item.saved);
    const groups = [...Map.groupBy(list, (item) => item.discipline)];
    let content;
    if (savedPhase !== "ready")
      content = savedPhase === "loading" ? loading(app) : failure(app, "materials.retrySaved");
    else if (!list.length)
      content = app.ios
        ? `<div class="mat-notice saved"><i>${sf("bookmark", 22)}</i><p>Nada salvo ainda. Toque em Salvar em um material para guardá-lo aqui.</p></div>`
        : `<div class="mat-notice"><strong>Nada salvo ainda</strong><p>Toque em Salvar num material para guardá-lo aqui.</p></div>`;
    else
      content = `${when(app.ios, `<p class="mat-subtitle">Materiais que você guardou, de todas as disciplinas.</p>`)}<div class="mat-groups">${groups
        .map(([id, group], index) => {
          const { code, name } = app.sample.discipline(id);
          return `<div class="fade-up" data-key="${id}" style="--delay:${0.08 + (app.ios ? index * 0.05 : 0)}s">${section(app.ios ? `${code} · ${name}` : name)}${card(
            each(group, (item) => row(app, item)),
            "rows",
          )}</div>`;
        })
        .join("")}</div>`;
    return app.ios
      ? frame(app, {
          title: "Salvos",
          large: true,
          back: true,
          refresh: true,
          body: `<div class="mat-body">${content}</div>`,
        })
      : frame(app, {
          header: androidBar(),
          body: `<div class="mat-body"><h1 class="mat-title">Salvos</h1>${content}</div>`,
        });
  }

  // ---------- One material ----------

  // A hint of the file, not a render of it.
  function documentArt(app, item) {
    const lines = [88, 96, 72, 90, 60, 84, 94, 68, ...(app.ios ? [80] : [])];
    return `<div class="mat-paper"><b></b>${each(lines, (width) => `<s style="width:${width}%"></s>`)}<i>${glyphOf(app, KINDS[item.kind], 11, 14, { weight: "bold" })}</i><footer>${glyphOf(app, FILES[item.file], 10, 13, { weight: "semibold" })}${FILES[item.file].label.toUpperCase()} · ${item.pages}</footer></div>`;
  }

  const toggleAction = (app, { on, label, symbol, material, action }) =>
    `<button class="press" aria-pressed="${on}" data-act="${action}">${app.ios ? sf(on ? `${symbol}.fill` : symbol, 14, { weight: "semibold" }) : md(material, 17)}${label}</button>`;

  function details(app, item) {
    const rows = [
      [
        { ios: "square.grid.2x2", android: "Filled.GridView" },
        "Disciplina",
        app.sample.discipline(item.discipline).code,
      ],
      [{ ios: "clock", android: "Filled.Schedule" }, "Semestre", item.semester],
      [{ ios: "person", android: "Filled.Person" }, "Professor", item.teacher ?? "Não informado"],
      [
        FILES[item.file].glyph,
        "Arquivo",
        `${FILES[item.file].label} · ${plural(item.pages, "página", "páginas")}`,
      ],
    ];
    return `<dl class="mat-card mat-meta">${each(rows, ([glyph, label, value]) => `<div><i>${icon(app, glyph, app.ios ? 13 : 16)}</i><dt>${label}</dt><dd>${esc(value)}</dd></div>`)}</dl>`;
  }

  function publicDetail(app, item) {
    const kind = KINDS[item.kind];
    const thumb = item.voted && app.ios ? "hand.thumbsup.fill" : "hand.thumbsup";
    const body = `<div class="mat-body mat-detail">
      <div class="mat-hero">${documentArt(app, item)}<div class="fade-up" style="--delay:.06s"><span class="mat-kind-pill">${glyphOf(app, kind, 10, 12, { weight: "bold" })}${kind.label}</span><h1>${esc(item.title)}</h1>
        <p><span class="${item.voted ? "voted" : ""}">${icon(app, { ios: thumb, android: "Filled.ThumbUp" }, app.ios ? 14 : 15, { weight: "semibold" })}${app.ios ? compact(item.useful) : item.useful}</span>·<span>${icon(app, { ios: "arrow.down.circle", android: "Filled.Download" }, app.ios ? 12 : 14, { weight: "semibold" })}${compact(item.downloads)}</span></p></div></div>
      ${when(app.ios && item.saved, `<p class="mat-saved-banner fade-up" style="--delay:.1s">${sf("bookmark.fill", 13, { weight: "semibold" })}Salvo na sua lista, acesse rápido a qualquer momento.</p>`)}
      <div class="mat-toggles fade-up" style="--delay:.12s">${toggleAction(app, { on: item.voted, label: "Útil", symbol: "hand.thumbsup", material: "Filled.ThumbUp", action: `materials.vote:${item.id}` })}${toggleAction(app, { on: item.saved, label: item.saved ? "Salvo" : "Salvar", symbol: "bookmark", material: "Filled.Bookmark", action: `materials.save:${item.id}` })}</div>
      ${when(item.note, `<div class="fade-up" style="--delay:.16s">${section("Sobre o material")}${card(`<p>${esc(item.note)}</p>`, "mat-note")}</div>`)}
      <div class="fade-up" style="--delay:.2s">${section("Detalhes")}${details(app, item)}</div>
      <div class="mat-card mat-uploader fade-up" style="--delay:.24s;--tint:${disciplineColor(app, app.sample.discipline(item.discipline))}"><i>${icon(app, { ios: "person.fill", android: "Filled.Person" }, app.ios ? 17 : 20)}</i><div><strong>Colega de ${esc(item.course)}</strong><small>Entrou em ${item.entryYear} · identidade preservada</small></div></div>
      <p class="mat-footnote">Respeite direitos autorais e restrições do professor ao usar este material.</p></div>`;
    return { kind, body };
  }

  const TIMELINE = [
    ["done", "Enviado", { ios: "envio concluído", android: "recebido pela plataforma" }],
    ["active", "Em análise pela moderação", { ios: "em até 48h", android: "em até 48h" }],
    [
      "upcoming",
      "Publicado no acervo",
      { ios: "visível para a turma", android: "visível para a turma" },
    ],
  ];

  function moderation(app, item) {
    const pending = item.status === "pending";
    const timeline = card(
      each(
        TIMELINE,
        ([step, title, note]) =>
          `<li class="${step}"><i>${when(step === "done", app.ios ? sf("checkmark", 9, { weight: "heavy" }) : md("Filled.Check", 12))}</i><div><strong>${title}</strong><small>${note[app.platform]}</small></div></li>`,
      ),
      "mat-timeline",
    );
    const verdict = `${when(item.reason, `<div class="mat-reason-card"><i>${icon(app, { ios: "exclamationmark.triangle.fill", android: "Filled.Warning" }, app.ios ? 11 : 14)}</i><div><strong>Motivo da moderação</strong><p>${esc(item.reason)}</p></div></div>`)}${cta(app, "Reenviar ajustado", { symbol: PLUS, action: `materials.resend:${item.id}`, height: 52 })}`;
    return `<div class="mat-body mat-moderation" style="--tint:${toneOf(app, STATUS[item.status])}">
      <i class="mat-moderation-icon scale-in">${glyphOf(app, STATUS[item.status], 34, 38)}</i>
      <h1 class="fade-up" style="--delay:.1s">${pending ? "Seu material está em análise" : "Este material não foi aprovado"}</h1>
      <p class="fade-up" style="--delay:.14s">${pending ? "A moderação costuma revisar novos envios em até 48 horas. Você recebe uma notificação assim que ele for publicado." : "Ele não entrou no acervo público. Veja o motivo abaixo e reenvie ajustado, se fizer sentido."}</p>
      <div class="fade-up" style="--delay:.18s">${card(`${badge(app, item.kind)}<div><strong>${esc(item.title)}</strong><small>${KINDS[item.kind].label} · ${item.semester} · ${plural(item.pages, "pág", "págs")}</small></div>`, "mat-file")}</div>
      <div class="fade-up" style="--delay:.22s">${pending ? timeline : verdict}</div></div>`;
  }

  // Android opens a link before it knows the material; iOS always arrives with it.
  const androidDetailWait = (app, phase) =>
    frame(app, {
      header: androidBar(),
      body:
        phase === "loading"
          ? `<div class="mat-center">${ui.activity(app, 40)}</div>`
          : `<div class="mat-body"><div class="mat-notice"><strong>Não deu pra carregar</strong><p>Verifique sua conexão e tente novamente.</p><button data-act="back">Voltar</button></div></div>`,
    });

  function detail(app, id) {
    const { detailPhase, opening } = app.data.materials;
    const item = byId(app, id);
    if (app.android && (detailPhase !== "ready" || !item))
      return androidDetailWait(app, item ? detailPhase : "missing");
    if (item.mine && item.status !== "published") {
      const title = STATUS[item.status].label;
      return frame(app, {
        ...(app.ios
          ? { title, back: true }
          : { header: androidBar({ title, trailing: "<s></s>" }) }),
        body: moderation(app, item),
      });
    }
    const { kind, body } = publicDetail(app, item);
    const report = {
      icon: app.ios ? "flag" : "Outlined.Flag",
      label: "Denunciar material",
      color: app.ios ? "var(--ink4)" : "var(--outline)",
      act: `materials.report:${id}`,
    };
    return frame(app, {
      className: "mat-floating",
      ...(app.ios
        ? { back: true, trailing: report }
        : { header: androidBar({ trailing: ui.navItem(app, report) }) }),
      backdrop: `<div class="mat-tint detail" style="--tint:${toneOf(app, kind)}"></div>`,
      body: `<div style="--tint:${toneOf(app, kind)}">${body}</div>`,
      footer: cta(app, FILES[item.file].open, {
        symbol: { ios: "arrow.up.forward.square", android: "Filled.OpenInNew" },
        action: `materials.openFile:${id}`,
        busy: opening === id,
      }),
    });
  }

  function reportSheet(app, id) {
    const { reason } = app.data.materials;
    const mark = (on) =>
      app.ios
        ? sf(on ? "checkmark.circle.fill" : "circle", 20)
        : `<i>${when(on, md("Filled.Check", 13))}</i>`;
    return `<div class="mat-report"><h2>Denunciar material</h2><p>Sua denúncia é anônima e ajuda a moderação a manter o acervo confiável.</p>
      ${card(
        each(
          REPORT_REASONS,
          ([value, label]) =>
            `<button role="radio" aria-checked="${value === reason}" data-act="materials.reason:${value}"><span>${label}</span>${mark(value === reason)}</button>`,
        ),
        "mat-reasons",
      )}
      ${cta(app, "Enviar denúncia", { action: `materials.sendReport:${id}`, disabled: !reason, height: 52 })}</div>`;
  }

  // The system viewer the app hands the file to: QuickLook on iOS, the phone's PDF app on Android.
  function viewer(app, id) {
    const item = byId(app, id);
    const pages = each(
      Array.from({ length: Math.min(item.pages, 4) }),
      (_, page) =>
        `<div class="mat-sheet-page ${item.file}">${when(page === 0, `<strong>${esc(item.title)}</strong>`)}${each([92, 78, 96, 64, 88, 71, 94, 83, 58], (width) => `<s style="width:${width}%"></s>`)}</div>`,
    );
    const share = `data-act="materials.shareFile:${id}" aria-label="Compartilhar"`;
    const bar = app.ios
      ? `<header class="sheet-bar"><div class="nav-side"><div class="glass-group">${ui.navItem(app, { icon: "xmark", label: "Fechar", act: "close" })}</div></div><div class="nav-title">${esc(item.title)}</div><div class="nav-side end"><div class="glass-group"><button class="nav-item" ${share}>${sf("square.and.arrow.up", 17)}</button></div></div></header>`
      : `<header class="topbar">${ui.navItem(app, { icon: "Filled.ArrowBack", label: "Voltar", act: "close" })}<div class="topbar-title"><div>${esc(item.title)}</div></div><button class="nav-item" ${share}>${md("Filled.Share", 24)}</button></header>`;
    return `<div class="mat-viewer">${bar}<div class="scroll">${pages}</div></div>`;
  }

  // ---------- Upload wizard ----------

  const semesterOptions = ({ sample }) =>
    [sample.semester, ...sample.past, ...sample.pending].filter(Boolean).map(({ code }) => code);

  function newUpload(app, disciplineId, semester) {
    const options = semesterOptions(app);
    return {
      discipline: disciplineId ?? null,
      locked: Boolean(disciplineId),
      step: disciplineId ? "source" : "pick",
      file: null,
      readFailed: false,
      kind: "exam",
      title: "",
      semester: semester ?? options[0],
      semesters: !semester || options.includes(semester) ? options : [semester, ...options],
      teacher: "",
      accepted: false,
      sending: false,
      failed: false,
    };
  }

  // The wizard starts when its sheet first shows and ends when the sheet closes.
  const uploadOf = (app) =>
    (app.data.materials.upload ??= newUpload(
      app,
      app.sheetStack.find(({ name }) => name === "materials.upload")?.arg,
    ));

  const canContinue = ({ title, file, semester }) =>
    title.trim().length > 1 &&
    Boolean(file) &&
    semester.trim().length > 0 &&
    semester.trim().length <= 32;

  const STEP_TITLES = {
    pick: "Nova contribuição",
    source: "Novo material",
    details: "Detalhes do material",
    guidelines: "Diretrizes da comunidade",
  };

  function wizardBar(app, upload) {
    const discipline = upload.step !== "pick" && app.sample.discipline(upload.discipline);
    const title = `<div class="mat-wizard-title"><strong>${STEP_TITLES[upload.step]}</strong>${when(discipline, `<small class="clamp-1">${esc(`${discipline?.code} · ${discipline?.name}`)}</small>`)}</div>`;
    const back = !(upload.step === "pick" || (upload.step === "source" && upload.locked));
    if (app.android)
      return `<header class="mat-wizard-bar">${back ? `<button data-act="materials.uploadBack" aria-label="Voltar">${md("Filled.ChevronLeft", 19)}</button>` : "<s></s>"}${title}<button data-act="close" aria-label="Fechar">${md("Filled.Close", 19)}</button></header>`;
    const glass = (item) => `<div class="glass-group">${ui.navItem(app, item)}</div>`;
    return `<header class="sheet-bar"><div class="nav-side">${when(back, glass({ icon: "chevron.left", label: "Voltar", act: "materials.uploadBack" }))}</div>${title}<div class="nav-side end">${glass({ icon: "xmark", label: "Fechar", act: "close", color: "var(--ink3)" })}</div></header>`;
  }

  const pickStep = (app) =>
    `<p class="mat-lead">Para qual disciplina é este material?</p><div class="mat-stack">${each(
      app.sample.disciplines,
      (discipline) => {
        const count = plural(publishedIn(app, discipline.id).length, "material", "materiais");
        return `<button class="mat-card mat-discipline option press" style="--tint:${disciplineColor(app, discipline)}" data-act="materials.pickDiscipline:${discipline.id}"><i class="mat-code">${discipline.code}</i><div><strong class="clamp-1">${esc(discipline.name)}</strong><small>${app.ios ? count : `${discipline.code} · ${count}`}</small></div><aside>${chevron(app, 13, 17)}</aside></button>`;
      },
    )}</div>`;

  function sourceStep(app, upload) {
    const option = (glyph, tint, title, hint, action) =>
      `<button class="mat-card mat-source press" style="--tint:${tint}" data-act="${action}"><i>${icon(app, glyph, app.ios ? 22 : 26)}</i><div><strong>${title}</strong><small>${hint}</small></div>${chevron(app)}</button>`;
    return `<p class="mat-lead">Envie um PDF já pronto ou digitalize suas folhas com a câmera.</p>
      <div class="mat-stack sources">${option({ ios: "doc", android: "Filled.Description" }, toneOf(app, KINDS.list), "Escolher arquivo", "PDF do seu dispositivo ou nuvem", "materials.chooseFile")}${option({ ios: "camera", android: "Filled.PhotoCamera" }, toneOf(app, KINDS.summary), "Digitalizar com a câmera", "Fotografe as folhas — vira PDF", "materials.scan")}</div>
      ${when(upload.readFailed, `<p class="mat-error">${app.ios ? "Não deu para ler esse arquivo. Tente outro." : "Não foi possível ler o arquivo. Tente outro."}</p>`)}
      <p class="mat-tip">${icon(app, { ios: "info.circle", android: "Filled.Info" }, app.ios ? 13 : 17)}<span>Só envie material que você tem permissão de compartilhar. Nada de provas do semestre atual em andamento.</span></p>`;
  }

  function detailsStep(app, upload) {
    const { file, kind, semester, semesters } = upload;
    const field = (label, html, optional) =>
      `<div class="mat-field"><label>${label}${when(optional, "<small>opcional</small>")}</label>${html}</div>`;
    const input = (key, placeholder, limit) =>
      `<input class="mat-input" type="text" autocomplete="off" value="${esc(upload[key])}" placeholder="${esc(placeholder)}" data-bind="materials.upload.${key}"${limit ? ` maxlength="${limit}"` : ""}>`;
    const { teacher } = app.sample.discipline(upload.discipline);
    return `${when(
      file,
      card(
        `<i>${icon(app, file?.scan ? { ios: "camera", android: "Filled.PhotoCamera" } : FILES.pdf.glyph, app.ios ? 17 : 20)}</i><div><strong class="clamp-1">${esc(file?.name)}</strong><small>${plural(file?.pages, "página", "páginas")} · ${file?.size}</small></div>${icon(app, { ios: "checkmark", android: "Filled.CheckCircle" }, app.ios ? 14 : 18, { weight: "heavy" })}`,
        "mat-picked",
      ),
    )}
      ${field(
        "Tipo de material",
        `<div class="mat-kinds">${each(KIND_IDS, (id) => `<button class="press" aria-pressed="${id === kind}" data-act="materials.kind:${id}" style="--tint:${toneOf(app, KINDS[id])}"><i>${glyphOf(app, KINDS[id], 13, 16, { weight: "semibold" })}</i>${KINDS[id].label}</button>`)}</div>`,
      )}
      ${field("Título", input("title", app.ios ? KINDS[kind].example : KINDS.exam.example))}
      ${field("Semestre", `${when(semesters.length, `<div class="mat-semesters hscroll">${each(semesters, (code) => `<button class="press" aria-pressed="${code === semester.trim()}" data-act="materials.semester:${code}">${code}</button>`)}</div>`)}${input("semester", "Ex: 2025.2", app.android && 32)}<p>Use o semestre como ele aparece nas suas turmas.</p>`)}
      ${field("Professor", input("teacher", app.ios && teacher ? `Ex: ${teacher}` : "Nome do professor"), true)}`;
  }

  const RULES = [
    {
      glyph: { ios: "exclamationmark.triangle", android: "Filled.Warning" },
      tone: { ios: "var(--dr0)", android: "var(--status-bad)" },
      title: "Nada do semestre atual",
      text: "Não compartilhe provas de avaliações que ainda estão em andamento neste período.",
    },
    {
      glyph: { ios: "checkmark.shield", android: "Filled.Shield" },
      tone: { ios: "var(--caution)", android: "var(--status-warn)" },
      title: "Respeite o professor",
      text: "Alguns professores restringem a circulação do próprio material. Na dúvida, não publique.",
    },
    {
      glyph: { ios: "sparkles", android: "Filled.AutoAwesome" },
      tone: { ios: "var(--ok)", android: "var(--status-ok)" },
      title: "Qualidade ajuda todo mundo",
      text: "Prefira arquivos legíveis e completos. Resoluções comentadas valem ouro na véspera.",
    },
  ];

  const guidelinesStep = (app, { accepted }) =>
    `<p class="mat-lead">Antes de publicar, confirme que seu envio segue as diretrizes da comunidade.</p>
    <div class="mat-stack rules">${each(RULES, (rule) => card(`<i style="--tint:${toneOf(app, rule)}">${glyphOf(app, rule, 15, 18, { weight: "semibold" })}</i><div><strong>${rule.title}</strong><p>${rule.text}</p></div>`, "mat-rule"))}</div>
    <button class="mat-accept press" role="checkbox" aria-checked="${accepted}" data-act="materials.accept">${app.ios ? sf(accepted ? "checkmark.circle.fill" : "circle", 22) : `<i>${when(accepted, md("Filled.Check", 14))}</i>`}<span>Li e concordo com as diretrizes. Este material pode ser compartilhado.</span></button>`;

  const successStep = (
    app,
    { sent },
  ) => `<div class="mat-success"><i class="scale-in" style="--delay:.05s">${icon(app, { ios: "clock", android: "Filled.Schedule" }, app.ios ? 34 : 38)}</i>
    <h2 class="fade-up" style="--delay:.1s">Enviado! Agora é com a moderação</h2>
    <p class="fade-up" style="--delay:.14s">Seu material está em análise e aparece no acervo assim que for aprovado — normalmente em até 48h.</p>
    <div class="fade-up" style="--delay:.18s">${card(`${badge(app, sent.kind, 42)}<div><strong class="clamp-1">${esc(sent.title)}</strong><small>${KINDS[sent.kind].label} · ${esc(sent.semester)}</small></div>${pill(app, "pending")}`, "mat-file")}</div>
    <div class="mat-success-actions fade-up" style="--delay:.22s">${app.ios ? `${cta(app, "Acompanhar meus envios", { action: "materials.track" })}${ui.button(app, "Concluir", { tone: "neutral", action: "close" })}` : cta(app, "Concluir", { action: "close", height: 52 })}</div></div>`;

  function wizardFooter(app, upload) {
    const { step, sending, failed, accepted } = upload;
    const last = step === "guidelines" || (app.ios && app.data.materials.guidelinesRead);
    const label = app.ios && sending ? "Enviando…" : last ? "Enviar para análise" : "Continuar";
    return `<div class="mat-wizard-footer">${when(failed, `<p class="mat-error">Não foi possível enviar. Verifique ${app.ios ? "sua" : "a"} conexão e tente de novo.</p>`)}${cta(app, label, { action: step === "details" ? "materials.continue" : "materials.submit", busy: sending, disabled: step === "details" ? !canContinue(upload) : !accepted, height: 52 })}</div>`;
  }

  function uploadSheet(app) {
    const upload = uploadOf(app);
    const { step } = upload;
    const content = {
      pick: pickStep,
      source: sourceStep,
      details: detailsStep,
      guidelines: guidelinesStep,
      success: successStep,
    }[step](app, upload);
    const form = step === "details" || step === "guidelines";
    return `<div class="mat-wizard">${when(step !== "success", wizardBar(app, upload))}${when(form, `<div class="mat-steps"><i class="on"></i><i class="${step === "guidelines" ? "on" : ""}"></i></div>`)}
      <div class="scroll" data-key="${step}"><div class="mat-step${app.ios && step !== "success" ? " slide-in" : ""}">${content}</div></div>
      ${when(form, wizardFooter(app, upload))}</div>`;
  }

  // The system's document camera (VisionKit on iOS, the ML Kit scanner on Android).
  function scannerSheet(app) {
    const { scanned } = app.data.materials;
    return `<div class="mat-scanner"><header><button data-act="close">${app.ios ? "Cancelar" : md("Filled.Close", 24)}</button><span>${app.ios ? "Automático" : "Digitalizar"}</span></header>
      <div class="mat-viewfinder"><div class="mat-scan-page">${each([70, 92, 84, 96, 60, 88, 90, 74, 95, 66], (width) => `<s style="width:${width}%"></s>`)}</div><u data-key="shot${scanned}"></u><p>${scanned ? plural(scanned, "página digitalizada", "páginas digitalizadas") : "Posicione o documento no visor"}</p></div>
      <footer><i>${when(scanned, `<b>${scanned}</b>`)}</i><button class="mat-shutter" data-act="materials.capture" aria-label="Capturar página"></button><button data-act="materials.keepScan"${scanned ? "" : " disabled"}>${app.ios ? "Salvar" : "Concluir"}</button></footer></div>`;
  }

  // ---------- The card on a discipline ----------

  // Both apps show it once the count has loaded and leave no gap when it has not.
  function entryCard(app, disciplineId) {
    if (!app.flags.materials || !app.data.materials.entryLoaded) return "";
    const discipline = app.sample.discipline(disciplineId);
    const count = publishedIn(app, disciplineId).length;
    const title = count
      ? plural(count, "material da turma", "materiais da turma")
      : "Seja o primeiro a contribuir";
    const pitch = "Compartilhe uma prova antiga ou lista resolvida e ajude a próxima turma.";
    const act = `data-act="materials.openDiscipline:${disciplineId}"`;
    if (app.ios)
      return `<button class="mat-entry press" ${act} style="--tint:${disciplineColor(app, discipline)}">${ui.mesh("warm", { intensity: 0.9 })}<div class="mat-veil"></div><header><i>${sf("books.vertical", 19)}</i><div><small>Materiais</small><strong class="clamp-1">${title}</strong></div>${sf("chevron.right", 13, { weight: "semibold" })}</header><p>${count ? "Provas antigas, listas resolvidas, resumos e formulários compartilhados pela turma." : pitch}</p></button>`;
    return `<button class="mat-entry" ${act} style="--tint:${disciplineColor(app, discipline)}"><i>${md("Filled.Groups", 22)}</i><div><small>Colaborativo</small><strong>${title}</strong>${when(!count, `<p>${pitch}</p>`)}</div>${md(count ? "Filled.ChevronRight" : "Filled.Add", 22)}</button>`;
  }

  // ---------- Behaviour ----------

  const TOASTS = {
    saved: {
      tone: "ok",
      icon: { ios: "bookmark.fill", android: "Filled.Bookmark" },
      text: "Salvo na sua lista",
    },
    unsaved: {
      tone: "ok",
      icon: { ios: "bookmark.slash", android: "Filled.BookmarkRemove" },
      text: "Removido dos salvos",
    },
    reported: {
      tone: "sent",
      icon: { ios: "checkmark.shield", android: "Filled.VerifiedUser" },
      text: "Denúncia enviada — obrigado",
    },
    syncFailed: {
      tone: "failed",
      icon: { ios: "wifi.exclamationmark", android: "Filled.CloudOff" },
      text: {
        ios: "Não deu para sincronizar. Tente de novo.",
        android: "Não foi possível sincronizar. Tente de novo.",
      },
    },
    openFailed: {
      tone: "failed",
      icon: { ios: "wifi.exclamationmark", android: "Filled.ErrorOutline" },
      text: {
        ios: "Não deu para abrir o arquivo. Tente de novo.",
        android: "Não foi possível abrir o arquivo.",
      },
    },
  };

  function flash(app, id, options) {
    const { tone, icon: glyph, text } = TOASTS[id];
    app.toast(text[app.platform] ?? text, {
      icon: glyph,
      className: `mat-toast ${tone}`,
      ms: 2200,
      ...options,
    });
  }

  // Loads a list into `target[key]`: "loading", then "ready" or "error".
  function load(app, target, key, wait = 900) {
    target[key] = "loading";
    app.after(wait, () => {
      target[key] = requestFails(app, "materials.load-error") ? "error" : "ready";
    });
  }

  // Optimistic: flips now, and flips back if the server never hears of it.
  function toggleField(app, item, flip) {
    flip(item);
    if (!requestFails(app, "materials.sync-error")) return;
    app.after(900, () => {
      flip(item);
      flash(app, "syncFailed");
    });
  }

  const flipVote = (item) => {
    item.voted = !item.voted;
    item.useful += item.voted ? 1 : -1;
  };
  const flipSaved = (item) => {
    item.saved = !item.saved;
  };

  const PICKED = {
    "lista-04-calculo-ii.pdf": { pages: 7, size: "2,4 MB" },
    "resumo-ponteiros.pdf": { pages: 5, size: "860 KB" },
    "certificado-minicurso.pdf": { pages: 1, size: "340 KB" },
  };

  function acceptFile(app, file) {
    const upload = uploadOf(app);
    upload.readFailed = !file;
    if (!file) return;
    upload.file = file;
    upload.step = "details";
  }

  const sentItem = ({ discipline, kind, title, semester, teacher, file }, id) =>
    shared(id, discipline, kind, title.trim(), semester.trim(), {
      teacher: teacher.trim() || null,
      pages: file.pages,
      mine: true,
      status: "pending",
    });

  function submit(app) {
    const { materials } = app.data;
    const upload = uploadOf(app);
    upload.sending = true;
    upload.failed = false;
    app.after(1800, () => {
      const open = materials.upload === upload;
      upload.sending = false;
      if (requestFails(app, "materials.submit-error")) {
        upload.failed = true;
        return;
      }
      // iOS drops an upload when its sheet closes; Android lets it finish.
      if (!open && app.ios) return;
      const item = sentItem(upload, `n${materials.items.length}`);
      materials.items.push(item);
      materials.guidelinesRead = true;
      upload.sent = item;
      upload.step = "success";
    });
  }

  const actions = {
    retryHub: (app) => load(app, app.data.materials, "phase"),
    retrySaved: (app) => load(app, app.data.materials, "savedPhase"),
    retryShelf: (app, id) => load(app, shelfOf(app, id), "phase"),
    openSaved(app) {
      load(app, app.data.materials, "savedPhase", 500);
      app.push("materials.saved");
    },
    openDiscipline(app, id) {
      const shelfState = shelfOf(app, id);
      Object.assign(shelfState, { query: "", kind: null });
      load(app, shelfState, "phase", 500);
      app.push("materials.discipline", id);
    },
    open(app, id) {
      app.data.materials.detailPhase = "ready";
      app.push("materials.detail", id);
    },
    filter(app, arg) {
      const [id, kind] = arg.split(":");
      const shelfState = shelfOf(app, id);
      // On iOS a second tap on the active chip clears it.
      const cleared = kind === "all" || (app.ios && shelfState.kind === kind);
      shelfState.kind = cleared ? null : kind;
    },
    clearQuery(app, id) {
      shelfOf(app, id).query = "";
    },
    vote(app, id) {
      toggleField(app, byId(app, id), flipVote);
    },
    save(app, id) {
      const item = byId(app, id);
      toggleField(app, item, flipSaved);
      flash(app, item.saved ? "saved" : "unsaved");
    },
    openFile(app, id) {
      const { materials } = app.data;
      materials.opening = id;
      app.after(1200, () => {
        materials.opening = null;
        if (requestFails(app, "materials.open-error")) {
          flash(app, "openFailed");
          return;
        }
        byId(app, id).downloads += 1;
        app.sheet("materials.viewer", id);
      });
    },
    shareFile(app, id) {
      app.sheet("system.share", { title: byId(app, id).title, detail: "Documento PDF" });
    },
    report(app, id) {
      app.data.materials.reason = null;
      app.sheet("materials.report", id);
    },
    reason(app, reason) {
      app.data.materials.reason = reason;
    },
    sendReport(app) {
      app.closeSheet();
      const failed = requestFails(app, "materials.sync-error");
      // Android thanks at once; iOS waits for the server.
      if (app.android) flash(app, "reported");
      if (app.ios || failed) app.after(700, () => flash(app, failed ? "syncFailed" : "reported"));
    },
    resend(app, id) {
      const { discipline, semester } = byId(app, id);
      app.data.materials.upload = newUpload(app, discipline, app.ios ? semester : undefined);
      app.sheet("materials.upload", discipline);
    },
    pickDiscipline(app, id) {
      Object.assign(uploadOf(app), { discipline: id, step: "source" });
    },
    uploadBack(app) {
      const upload = uploadOf(app);
      if (upload.step === "source") upload.discipline = null;
      upload.step = { source: "pick", details: "source", guidelines: "details" }[upload.step];
    },
    chooseFile(app) {
      uploadOf(app).readFailed = false;
      app.sheet("system.files", "materials.picked");
    },
    // Both apps read PDFs only, so a photo ends in the "could not read" message.
    picked(app, name) {
      const file = app.outcome === "materials.read-error" ? null : PICKED[name];
      acceptFile(app, file && { name, ...file });
    },
    scan(app) {
      const { materials } = app.data;
      uploadOf(app).readFailed = false;
      materials.scanned = 0;
      if (app.ios && !materials.cameraAllowed)
        app.dialog("system.permission", {
          title: "“UNES” deseja acessar a câmera",
          message:
            "A câmera tira sua foto de perfil, digitaliza folhas de material de estudo para envio em PDF e lê o QR code da página de entrada dos assistentes de IA.",
          action: "materials.allowCamera",
          denied: "materials.denyCamera",
        });
      else app.sheet("materials.scanner");
    },
    allowCamera(app) {
      app.data.materials.cameraAllowed = true;
      app.sheet("materials.scanner");
    },
    denyCamera: (app) => acceptFile(app, null),
    capture(app) {
      app.data.materials.scanned += 1;
    },
    keepScan(app) {
      const { scanned: pages } = app.data.materials;
      app.closeSheet();
      acceptFile(
        app,
        app.outcome === "materials.read-error"
          ? null
          : { name: "digitalizacao.pdf", pages, size: `${pages * 640} KB`, scan: true },
      );
    },
    kind(app, kind) {
      uploadOf(app).kind = kind;
    },
    semester(app, semester) {
      uploadOf(app).semester = semester;
    },
    continue(app) {
      const upload = uploadOf(app);
      if (app.data.materials.guidelinesRead) {
        submit(app);
        return;
      }
      if (app.ios) upload.accepted = false;
      upload.step = "guidelines";
    },
    accept(app) {
      const upload = uploadOf(app);
      upload.accepted = !upload.accepted;
    },
    submit,
    // From the hub this lands on the shelf that now lists the upload under "Meus envios".
    track(app) {
      const { discipline } = uploadOf(app).sent;
      app.closeSheet();
      if (app.current.name === "materials") app.push("materials.discipline", discipline);
    },
  };

  // ---------- States ----------

  const setData = (app, values) => Object.assign(app.data.materials, values);
  const at = (path, change) => (app) => {
    app.tab("me", ["materials", ...path]);
    change?.(app);
  };
  const hubState = (change) => at([], change);
  const shelfState = (id, change) =>
    at([["materials.discipline", id]], (app) => {
      Object.assign(shelfOf(app, id), change);
    });
  const savedState = (change) =>
    at(["materials.saved"], (app) => {
      change?.(app);
    });
  const detailState = (id, change) =>
    at(
      [
        ["materials.discipline", "d1"],
        ["materials.detail", id],
      ],
      (app) => change?.(app, byId(app, id)),
    );
  // The wizard at one step, over the shelf it was opened from (or over the hub).
  const uploadState = (values, { hub: fromHub, change } = {}) =>
    at(fromHub ? [] : [["materials.discipline", "d1"]], (app) => {
      const id = fromHub ? undefined : "d1";
      setData(app, { upload: { ...newUpload(app, id), ...values } });
      app.sheet("materials.upload", id);
      change?.(app);
    });
  const FILE = { name: "resumo-ponteiros.pdf", pages: 5, size: "860 KB" };
  const FILLED = {
    step: "details",
    file: FILE,
    kind: "summary",
    title: "Resumo — ponteiros e alocação",
    semester: "2025.2",
    teacher: "Camila Ribeiro",
  };
  const entryState = (id, change) => (app) => {
    change?.(app);
    app.tab("disciplines", [["discipline", id]]);
  };
  const empty = (app) => setData(app, { items: [] });

  const catalog = [
    { heading: "Hub" },
    { id: "materials.populated", label: "Materials in most disciplines", run: hubState() },
    {
      id: "materials.saved-none",
      label: "Nothing saved",
      note: "iOS drops the saved button; Android keeps it with a zero.",
      run: hubState((app) => {
        for (const item of app.data.materials.items) item.saved = false;
      }),
    },
    { id: "materials.empty", label: "No materials anywhere", run: hubState(empty) },
    {
      id: "materials.no-disciplines",
      label: "No disciplines this semester",
      run: hubState((app) => {
        app.sample.disciplines = [];
        empty(app);
      }),
    },
    {
      id: "materials.loading",
      label: "Loading",
      run: hubState((app) => setData(app, { phase: "loading" })),
    },
    {
      id: "materials.error",
      label: "Could not load",
      note: "Offline looks the same: neither app keeps a copy of the materials on the phone.",
      run: hubState((app) => setData(app, { phase: "error" })),
    },
    { heading: "A discipline's shelf" },
    { id: "materials.list-populated", label: "Shelf and own uploads", run: shelfState("d1") },
    { id: "materials.list-shared-only", label: "No own uploads", run: shelfState("d2") },
    {
      id: "materials.list-one",
      label: "A single material",
      run: shelfState("p1"),
    },
    {
      id: "materials.list-mine-only",
      label: "Only own uploads",
      run: at([["materials.discipline", "d1"]], (app) => {
        setData(app, { items: app.data.materials.items.filter((item) => item.mine) });
      }),
    },
    {
      id: "materials.list-kind-exam",
      label: "Only exams",
      run: shelfState("d1", { kind: "exam" }),
    },
    {
      id: "materials.list-kind-list",
      label: "Only lists",
      run: shelfState("d1", { kind: "list" }),
    },
    {
      id: "materials.list-kind-summary",
      label: "Only summaries",
      run: shelfState("d1", { kind: "summary" }),
    },
    {
      id: "materials.list-kind-formula",
      label: "Only formula sheets",
      run: shelfState("d1", { kind: "formula" }),
    },
    {
      id: "materials.list-search",
      label: "Search with results",
      run: shelfState("d1", { query: "arvores" }),
    },
    {
      id: "materials.list-no-results",
      label: "Nothing matches",
      run: shelfState("d1", { query: "compiladores" }),
    },
    { id: "materials.list-empty", label: "Empty shelf", run: shelfState("d5") },
    {
      id: "materials.list-loading",
      label: "Loading",
      note: "Android already knows the discipline's name; iOS shows only its code.",
      run: shelfState("d1", { phase: "loading" }),
    },
    {
      id: "materials.list-error",
      label: "Could not load",
      run: shelfState("d1", { phase: "error" }),
    },
    { heading: "A material" },
    { id: "materials.detail-exam", label: "Exam, saved, with a note", run: detailState("a1") },
    { id: "materials.detail-list", label: "Solved list, voted useful", run: detailState("a3") },
    {
      id: "materials.detail-summary",
      label: "Summary, very popular",
      run: at(["materials.saved", ["materials.detail", "b4"]]),
    },
    {
      id: "materials.detail-formula",
      label: "Formula sheet, one-page photo",
      run: detailState("a6"),
    },
    {
      id: "materials.detail-photo",
      label: "Photos, teacher unknown, no note",
      run: detailState("a4"),
    },
    {
      id: "materials.detail-saved-voted",
      label: "Saved and voted useful",
      run: detailState("a5", (app, item) => flipVote(item)),
    },
    {
      id: "materials.detail-loading",
      label: "Opened by a link, loading",
      only: "android",
      note: "iOS only opens a material from a list, so it already has it.",
      run: detailState("a1", (app) => setData(app, { detailPhase: "loading" })),
    },
    {
      id: "materials.detail-not-found",
      label: "Opened by a link, not found",
      only: "android",
      note: "iOS only opens a material from a list, so it already has it.",
      run: detailState("a1", (app) => setData(app, { detailPhase: "error" })),
    },
    { heading: "Its messages" },
    {
      id: "materials.toast-saved",
      label: "Saved",
      run: detailState("a2", (app, item) => {
        flipSaved(item);
        flash(app, "saved", { sticky: true });
      }),
    },
    {
      id: "materials.toast-unsaved",
      label: "Removed from saved",
      run: detailState("a1", (app, item) => {
        flipSaved(item);
        flash(app, "unsaved", { sticky: true });
      }),
    },
    {
      id: "materials.toast-reported",
      label: "Report sent",
      run: detailState("a2", (app) => flash(app, "reported", { sticky: true })),
    },
    {
      id: "materials.toast-sync-failed",
      label: "Could not sync",
      note: "A vote, a save or a report did not reach the server; the button flips back.",
      run: detailState("a2", (app) => flash(app, "syncFailed", { sticky: true })),
    },
    { heading: "Opening the file" },
    {
      id: "materials.file-opening",
      label: "Downloading",
      run: detailState("a1", (app) => setData(app, { opening: "a1" })),
    },
    {
      id: "materials.file-open",
      label: "Open in the viewer",
      note: "The phone's own viewer: Quick Look on iOS, the PDF app on Android.",
      run: detailState("a1", (app) => app.sheet("materials.viewer", "a1")),
    },
    {
      id: "materials.file-failed",
      label: "Could not open",
      run: detailState("a1", (app) => flash(app, "openFailed", { sticky: true })),
    },
    { heading: "Report" },
    {
      id: "materials.report",
      label: "No reason chosen",
      run: detailState("a2", (app) => app.sheet("materials.report", "a2")),
    },
    {
      id: "materials.report-reason",
      label: "Reason chosen",
      run: detailState("a2", (app) => {
        setData(app, { reason: "illegible" });
        app.sheet("materials.report", "a2");
      }),
    },
    { heading: "Own uploads" },
    { id: "materials.review-pending", label: "Being reviewed", run: detailState("a7") },
    { id: "materials.review-rejected", label: "Not approved", run: detailState("a8") },
    {
      id: "materials.review-rejected-plain",
      label: "Not approved, no reason given",
      run: detailState("a8", (app, item) => {
        item.reason = null;
      }),
    },
    {
      id: "materials.review-resend",
      label: "Sending it again",
      note: "iOS starts from the rejected material's semester, Android from the newest one.",
      run: detailState("a8", (app) => actions.resend(app, "a8")),
    },
    { heading: "Saved" },
    { id: "materials.saved-populated", label: "Two disciplines", run: savedState() },
    {
      id: "materials.saved-empty",
      label: "Empty",
      run: savedState((app) => {
        for (const item of app.data.materials.items) item.saved = false;
      }),
    },
    {
      id: "materials.saved-loading",
      label: "Loading",
      run: savedState((app) => setData(app, { savedPhase: "loading" })),
    },
    {
      id: "materials.saved-error",
      label: "Could not load",
      run: savedState((app) => setData(app, { savedPhase: "error" })),
    },
    { heading: "Upload: the file" },
    {
      id: "materials.upload-discipline",
      label: "Choosing the discipline",
      note: "Only from the hub; a shelf already knows its discipline.",
      run: uploadState({}, { hub: true }),
    },
    { id: "materials.upload-source", label: "File or camera", run: uploadState({}) },
    {
      id: "materials.upload-source-hub",
      label: "File or camera, after choosing",
      run: uploadState({ discipline: "d2", step: "source" }, { hub: true }),
    },
    {
      id: "materials.upload-files",
      label: "Picking a file",
      note: "The phone's own picker. Both apps take PDFs only.",
      run: uploadState({}, { change: (app) => app.sheet("system.files", "materials.picked") }),
    },
    {
      id: "materials.upload-camera-permission",
      label: "Camera permission",
      only: "ios",
      note: "The Android scanner is a Google service with its own access to the camera.",
      run: uploadState({}, { change: (app) => actions.scan(app) }),
    },
    {
      id: "materials.upload-scanner",
      label: "Scanner, no pages yet",
      run: uploadState({}, { change: (app) => app.sheet("materials.scanner") }),
    },
    {
      id: "materials.upload-scanner-pages",
      label: "Scanner with pages",
      run: uploadState(
        {},
        {
          change: (app) => {
            setData(app, { scanned: 3 });
            app.sheet("materials.scanner");
          },
        },
      ),
    },
    {
      id: "materials.upload-read-failed",
      label: "File could not be read",
      run: uploadState({ readFailed: true }),
    },
    { heading: "Upload: the details" },
    {
      id: "materials.upload-details",
      label: "Just picked",
      run: uploadState({ step: "details", file: FILE }),
    },
    {
      id: "materials.upload-details-scan",
      label: "From the scanner",
      run: uploadState({
        step: "details",
        file: { name: "digitalizacao.pdf", pages: 3, size: "1,9 MB", scan: true },
      }),
    },
    {
      id: "materials.upload-details-invalid",
      label: "Semester missing",
      run: uploadState({ ...FILLED, semester: "" }),
    },
    {
      id: "materials.upload-details-no-semesters",
      label: "No known semesters",
      note: "A student with no enrolled semesters on the phone types the label.",
      run: uploadState({ step: "details", file: FILE, semester: "", semesters: [] }),
    },
    { id: "materials.upload-details-filled", label: "Filled in", run: uploadState(FILLED) },
    {
      id: "materials.upload-details-returning",
      label: "Filled in, guidelines already accepted",
      note: "After the first upload the guidelines are skipped. Android keeps “Continuar”.",
      run: uploadState(FILLED, { change: (app) => setData(app, { guidelinesRead: true }) }),
    },
    { heading: "Upload: sending" },
    {
      id: "materials.upload-guidelines",
      label: "Guidelines",
      run: uploadState({ ...FILLED, step: "guidelines" }),
    },
    {
      id: "materials.upload-guidelines-accepted",
      label: "Guidelines accepted",
      run: uploadState({ ...FILLED, step: "guidelines", accepted: true }),
    },
    {
      id: "materials.upload-sending",
      label: "Sending",
      run: uploadState({ ...FILLED, step: "guidelines", accepted: true, sending: true }),
    },
    {
      id: "materials.upload-failed",
      label: "Could not send",
      note: "Every refusal looks like this, including a file the server finds too large.",
      run: uploadState({ ...FILLED, step: "guidelines", accepted: true, failed: true }),
    },
    {
      id: "materials.upload-success",
      label: "Sent for review",
      run: uploadState(
        { ...FILLED, step: "success", sent: sentItem({ ...FILLED, discipline: "d1" }, "n1") },
        { change: (app) => app.data.materials.items.push(app.data.materials.upload.sent) },
      ),
    },
    { heading: "Card on a discipline" },
    {
      id: "materials.entry-count",
      label: "Several materials",
      note: "On Android the card sits further down the page.",
      run: entryState("d1"),
    },
    { id: "materials.entry-one", label: "One material", run: entryState("p1") },
    { id: "materials.entry-empty", label: "Nothing shared yet", run: entryState("d5") },
    {
      id: "materials.entry-hidden",
      label: "Loading, failed or switched off",
      note: "The card only appears once its count has loaded.",
      run: entryState("d1", (app) => setData(app, { entryLoaded: false })),
    },
  ];

  feature("materials", {
    data: () => ({
      items: createItems(),
      phase: "ready",
      savedPhase: "ready",
      detailPhase: "ready",
      entryLoaded: true,
      shelves: {},
      opening: null,
      reason: null,
      upload: null,
      scanned: 0,
      cameraAllowed: false,
      guidelinesRead: false,
    }),
    screens: {
      materials: { ios: hub, android: hub },
      "materials.discipline": { ios: shelf, android: shelf },
      "materials.detail": { ios: detail, android: detail },
      "materials.saved": { ios: saved, android: saved },
    },
    sheets: {
      "materials.upload": {
        ios: uploadSheet,
        android: uploadSheet,
        detent: (app) => (app.ios ? "large" : "fit"),
        onClose: (app) => setData(app, { upload: null }),
      },
      "materials.report": { ios: reportSheet, android: reportSheet },
      "materials.viewer": {
        ios: viewer,
        android: viewer,
        detent: (app) => (app.ios ? "large" : "full"),
        grabber: false,
      },
      "materials.scanner": {
        ios: scannerSheet,
        android: scannerSheet,
        detent: (app) => (app.ios ? "large" : "full"),
        grabber: false,
        statusBar: "light",
      },
    },
    actions,
    outcomes: [
      ["materials.load-error", "Materials: a list does not load"],
      ["materials.sync-error", "Materials: a vote, save or report does not go through"],
      ["materials.open-error", "Materials: the file does not open"],
      ["materials.read-error", "Materials: the picked file cannot be read"],
      ["materials.submit-error", "Materials: sending the file fails"],
    ],
    catalog: [
      { group: "Study", id: "materials", title: "Materiais", icon: "folder-open", states: catalog },
    ],
  });

  parts.materialsEntry = entryCard;
})();
