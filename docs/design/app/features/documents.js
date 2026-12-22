// Documentos: the sheet that asks the portal for the comprovante or the histórico, and the PDF.
// iOS: Features/Me/Documents · Android: ui/feature/me/documents
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format } = ui;

  // ---------- Model, shared by both platforms ----------

  // `ios` and `android` are [icon, tint].
  const DOCUMENTS = {
    certificate: {
      title: "Comprovante de matrícula",
      subtitle: "vínculo ativo",
      file: "comprovante-matricula.pdf",
      ios: ["doc.text", "#0a84ff"],
      android: ["Filled.Description", "var(--p-indigo)"],
    },
    history: {
      title: "Histórico escolar",
      subtitle: "notas e créditos",
      file: "historico-escolar.pdf",
      ios: ["chart.bar.doc.horizontal", "#7a5ad0"],
      android: ["Filled.ReceiptLong", "var(--p-violet)"],
    },
  };

  // Until something is asked for, the sheet offers the copy kept on the device, if there is one.
  const stageOf = ({ stage, saved }, kind) =>
    stage?.kind === kind ? stage : { name: saved[kind] ? "saved" : "intro" };

  // Always the registry's name: a display name never reaches an official document.
  function summary(app, kind) {
    const { me } = app.data;
    const program = me.programs[app.android ? me.shown : 0];
    return [
      ["Aluno", me.portalName],
      ["Curso", me.hasProfile ? app.sample.student.course : "—"],
      kind === "certificate"
        ? ["Situação", "Vínculo regular"]
        : ["Score", program ? format.grade(program.value) : app.ios ? "—" : "–"],
    ];
  }
  const rows = (app, kind) =>
    `<dl>${each(summary(app, kind), ([label, value]) => `<div><dt>${label}</dt><dd class="clamp-1">${esc(value)}</dd></div>`)}</dl>`;

  // ---------- The captcha: Google's widget in a web view on both apps ----------

  const CHALLENGE = ["bus", "", "bus", "", "", "bus", "", "", ""];
  const spinner = () => ui.spinner(24, { color: "#4a90e2", width: 3 });

  function captchaWidget(app, kind) {
    const { captcha, picked } = app.data.documents;
    if (app.offline || captcha === "blank") return "";
    if (captcha === "challenge")
      return `<div class="doc-challenge"><header>Selecione todas as imagens com<strong>ônibus</strong></header>
        <div>${each(CHALLENGE, (tile, index) => `<button data-act="documents.pickTile:${index}" aria-pressed="${picked.includes(index)}" aria-label="Imagem ${index + 1}">${when(tile, app.ios ? sf("bus", 38) : md("Filled.DirectionsBus", 48))}</button>`)}</div>
        <footer><button data-act="documents.verifyTiles:${kind}">Verificar</button></footer></div>`;
    return `<div class="doc-robot"><button data-act="documents.checkBox:${kind}" aria-label="Não sou um robô">${when(captcha === "checking", spinner())}</button><span>Não sou um robô</span><small><b>reCAPTCHA</b>Privacidade - Termos</small></div>`;
  }

  const captchaArea = (app, kind) =>
    `<p class="doc-prompt">Confirme que você não é um robô</p><div class="doc-captcha">${captchaWidget(app, kind)}</div>`;

  // ---------- iOS ----------

  const iosAction = (label, icon, act) =>
    `<button class="doc-action press" data-act="${act}">${sf(icon, 13, { weight: "semibold" })}${label}</button>`;
  const iosGhost = (label, icon, act) =>
    `<button class="doc-ghost press" data-act="${act}">${when(icon, sf(icon || "xmark", 12, { weight: "semibold" }))}${label}</button>`;

  const iosDate = (iso) =>
    new Date(iso).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" });

  function iosCard(app, kind, { name, at }) {
    const { version, savedAt } = app.data.documents.saved[kind];
    const stale = name === "stale";
    const line = {
      saved: `disponível offline · salvo em ${iosDate(savedAt)}`,
      fresh: "versão atualizada · salva agora no dispositivo",
      stale: `servidor indisponível · versão salva de ${iosDate(at ?? savedAt)}`,
    }[name];
    return `<div class="doc-file${stale ? " stale" : ""}"><i>PDF</i><div><p><strong class="clamp-1">${DOCUMENTS[kind].file}</strong><b>v${version}</b></p><small><i></i>${line}</small></div></div>
      ${iosAction(stale ? "Abrir versão salva" : "Abrir PDF", "arrow.up.forward.square", `sheet:documents.preview:${kind}`)}
      ${iosGhost(stale ? "Tentar atualizar de novo" : "Buscar versão atualizada", "arrow.triangle.2.circlepath", `documents.request:${kind}`)}`;
  }

  const FAILURES = {
    connection: [
      "Sem conexão com o servidor",
      "não há cópia salva neste dispositivo para abrir offline",
    ],
    unavailable: [
      "Documento não disponível",
      "o portal não emitiu este documento para a sua matrícula",
    ],
  };

  function iosStage(app, kind) {
    const { documents } = app.data;
    const stage = stageOf(documents, kind);
    const copy = documents.saved[kind];
    if (stage.name === "intro")
      return `${iosAction("Baixar PDF", "arrow.down.circle", `documents.request:${kind}`)}<p class="doc-footnote">fica salvo no dispositivo para acesso offline</p>`;
    if (stage.name === "captcha")
      return `${captchaArea(app, kind)}${when(copy, iosGhost("Cancelar", null, "documents.cancelCaptcha"))}`;
    if (stage.name === "generating")
      return `<div class="doc-generating">${ui.spinner(40, { color: "var(--tint)", track: "color-mix(in srgb, var(--tint) 19%, transparent)", width: 3 })}<strong>${copy ? "Buscando versão atualizada…" : "Gerando documento…"}</strong><small>conectando ao servidor da UEFS</small></div>`;
    if (stage.name === "failed") {
      const [title, text] = FAILURES[stage.reason];
      return `<div class="doc-failure"><i>!</i><div><strong>${title}</strong><small>${text}.</small></div></div>${iosAction("Tentar novamente", "arrow.clockwise", `documents.request:${kind}`)}`;
    }
    return iosCard(app, kind, stage);
  }

  function iosDocument(app, kind) {
    const { title, subtitle, ios } = DOCUMENTS[kind];
    const [icon, tint] = ios;
    return `<div class="scroll"><div class="doc-sheet" style="--tint:${tint}">
      <header><i>${sf(icon, 20)}</i><div><strong>${title}</strong><small>${subtitle}</small></div><button data-act="close" aria-label="Fechar">${sf("xmark", 11, { weight: "semibold" })}</button></header>
      ${rows(app, kind)}<div class="doc-stage" data-key="${stageOf(app.data.documents, kind).name}">${iosStage(app, kind)}</div></div></div>`;
  }

  // ---------- Android ----------

  const androidAction = (label, icon, act, tone = "var(--tint)") =>
    `<button class="doc-action" data-act="${act}" style="background:${tone}">${md(icon, 20)}${label}</button>`;
  const androidGhost = (label, icon, act) =>
    `<button class="doc-ghost" data-act="${act}">${when(icon, md(icon || "Filled.Close", 19))}${label}</button>`;

  const androidDate = (iso) => `${format.day(new Date(iso))} ${new Date(iso).getFullYear()}`;

  function androidCard(app, kind, { name }) {
    const { version, savedAt } = app.data.documents.saved[kind];
    const line = {
      saved: `disponível offline · salvo em ${androidDate(savedAt)}`,
      fresh: "versão atualizada · salva agora no dispositivo",
      stale: "exibindo versão salva no dispositivo",
    }[name];
    return `<div class="doc-file"><i>PDF</i><div><p><strong class="clamp-1">${DOCUMENTS[kind].file}</strong><b>v${version}</b></p><small><i></i><span class="clamp-1">${line}</span></small></div></div>
      ${when(name === "stale", `<div class="doc-stale">${md("Filled.CloudOff", 20)}<div><strong>Não foi possível atualizar</strong><small>exibindo a cópia salva no dispositivo</small></div></div>`)}
      ${androidAction("Abrir PDF", "Filled.OpenInNew", `sheet:documents.preview:${kind}`)}
      ${androidGhost("Buscar versão atualizada", "Filled.Sync", `documents.request:${kind}`)}`;
  }

  function androidStage(app, kind) {
    const { documents } = app.data;
    const stage = stageOf(documents, kind);
    const copy = documents.saved[kind];
    if (stage.name === "intro")
      return `${androidAction("Baixar PDF", "Filled.Download", `documents.request:${kind}`)}<p class="doc-footnote">fica salvo no dispositivo para acesso offline</p>`;
    if (stage.name === "captcha")
      return `${captchaArea(app, kind)}${when(copy, androidGhost("Cancelar", null, "documents.cancelCaptcha"))}`;
    if (stage.name === "generating") {
      const first = kind === "certificate" ? "Baixando comprovante…" : "Gerando documento…";
      return `<div class="doc-generating">${ui.spinner(46, { color: "var(--tint)", track: "color-mix(in srgb, var(--on-background) 12%, transparent)", width: 4 })}<strong>${copy ? "Buscando versão atualizada…" : first}</strong><small>${copy ? "conectando ao servidor da UEFS" : "gerando documento no portal da UEFS"}</small></div>`;
    }
    if (stage.name === "failed") {
      const [title, text] = FAILURES[stage.reason];
      return `<div class="doc-failure">${md("Filled.Error", 22)}<div><strong>${title}</strong><small>${text}</small></div></div>${androidAction("Tentar novamente", "Filled.Refresh", `documents.request:${kind}`, "var(--primary)")}`;
    }
    return androidCard(app, kind, stage);
  }

  function androidDocument(app, kind) {
    const { title, subtitle, android } = DOCUMENTS[kind];
    const [icon, tint] = android;
    return `<div class="scroll"><div class="doc-sheet" style="--tint:${tint}">
      <header><i>${md(icon, 26)}</i><div><strong>${title}</strong><small>${subtitle}</small></div><button data-act="close" aria-label="Fechar">${md("Filled.Close", 21)}</button></header>
      ${rows(app, kind)}<div class="doc-stage" data-key="${stageOf(app.data.documents, kind).name}">${androidStage(app, kind)}</div></div></div>`;
  }

  // ---------- The PDF, in the system's own viewer ----------

  const table = (heads, lines) =>
    `<table><thead><tr>${each(heads, (head) => `<th>${head}</th>`)}</tr></thead><tbody>${each(lines, (cells) => `<tr>${each(cells, (cell) => `<td>${esc(cell)}</td>`)}</tr>`)}</tbody></table>`;

  function certificatePage({ disciplines, semester }) {
    const hours = disciplines.reduce((sum, item) => sum + item.hours, 0);
    return `${when(semester, `<h3>Semestre ${semester?.code}</h3>`)}${table(
      ["Código", "Disciplina", "CH"],
      [
        ...disciplines.map(({ code, name, hours: load }) => [code, name, `${load}h`]),
        ["", "Total", `${hours}h`],
      ],
    )}`;
  }

  const historyPage = ({ past }) =>
    each(
      past,
      ({ code, disciplines }) =>
        `<h3>Semestre ${code}</h3>${table(
          ["Código", "Disciplina", "CH", "Média", "Resultado"],
          disciplines.map(({ code: id, name, hours, final, approved }) => [
            id,
            name,
            `${hours}h`,
            format.grade(final),
            approved ? "Aprovado" : "Reprovado",
          ]),
        )}`,
    );

  function paper(app, kind) {
    const { title } = DOCUMENTS[kind];
    const { sample } = app;
    return `<article class="doc-paper"><header>Universidade Estadual de Feira de Santana<strong>${title}</strong></header>
      ${each(summary(app, kind), ([label, value]) => `<p><b>${label}</b>${esc(value)}</p>`)}
      ${kind === "certificate" ? certificatePage(sample) : historyPage(sample)}
      <footer>Documento de exemplo — gerado localmente</footer></article>`;
  }

  function preview(app, kind) {
    const { file } = DOCUMENTS[kind];
    const share = `documents.share:${kind}`;
    const bar = app.ios
      ? `<div class="glass-group">${ui.navItem(app, { icon: "xmark", act: "close", label: "Fechar" })}</div><strong class="clamp-1">${file}</strong><div class="glass-group">${ui.navItem(app, { icon: "square.and.arrow.up", act: share, label: "Compartilhar" })}</div>`
      : `${ui.navItem(app, { icon: "Filled.ArrowBack", act: "close", label: "Voltar" })}<strong class="clamp-1">${file}</strong>${ui.navItem(app, { icon: "Filled.Share", act: share, label: "Compartilhar" })}`;
    return `<div class="doc-viewer"><header>${bar}</header><div class="scroll">${paper(app, kind)}</div></div>`;
  }

  // ---------- Behaviour ----------

  const SERVER_COPY_DATE = "2026-09-12T14:32";

  function keepCopy(app, kind) {
    const { saved } = app.data.documents;
    saved[kind] = { version: (saved[kind]?.version ?? 0) + 1, savedAt: app.now.toISOString() };
  }

  // With a copy on the device a failure only marks it as old.
  const failure = ({ saved }, kind, reason) =>
    saved[kind] ? { name: "stale" } : { name: "failed", reason };

  function answer(app, kind) {
    const { documents } = app.data;
    if (app.offline || app.outcome === "documents.error")
      return failure(documents, kind, "connection");
    if (app.outcome === "documents.unavailable") return failure(documents, kind, "unavailable");
    keepCopy(app, kind);
    return app.outcome === "documents.server-copy"
      ? { name: "stale", at: SERVER_COPY_DATE }
      : { name: "fresh" };
  }

  function fetchDocument(app, kind) {
    const { documents } = app.data;
    documents.stage = { name: "generating", kind };
    documents.request = app.after(2200, () => {
      documents.stage = { ...answer(app, kind), kind };
    });
  }

  const freshCaptcha = () => ({ captcha: "idle", picked: [] });

  const actions = {
    // Download, refresh and retry are the same request; the captcha comes first when it is on.
    request(app, kind) {
      const { documents } = app.data;
      if (documents.needsCaptcha)
        Object.assign(documents, { stage: { name: "captcha", kind }, ...freshCaptcha() });
      else fetchDocument(app, kind);
    },
    checkBox(app, kind) {
      const { documents } = app.data;
      if (documents.captcha !== "idle") return;
      documents.captcha = "checking";
      documents.request = app.after(1000, () => {
        if (app.outcome === "documents.captcha-challenge") documents.captcha = "challenge";
        else fetchDocument(app, kind);
      });
    },
    pickTile(app, tile) {
      const { documents } = app.data;
      const index = Number(tile);
      documents.picked = documents.picked.includes(index)
        ? documents.picked.filter((other) => other !== index)
        : [...documents.picked, index];
    },
    verifyTiles(app, kind) {
      const { documents } = app.data;
      const right = CHALLENGE.every(
        (tile, index) => Boolean(tile) === documents.picked.includes(index),
      );
      if (right) fetchDocument(app, kind);
      else documents.picked = [];
    },
    cancelCaptcha(app) {
      const { documents } = app.data;
      app.cancel(documents.request);
      documents.stage = null;
    },
    share(app, kind) {
      app.sheet("system.share", {
        title: DOCUMENTS[kind].file,
        detail: "Documento PDF · 184 KB",
        icon: "doc.text",
      });
    },
  };

  // ---------- States ----------

  const SAVED = { version: 2, savedAt: "2026-09-21T10:04" };
  const open =
    (kind, change = {}) =>
    (app) => {
      Object.assign(app.data.documents, change);
      if (change.stage) app.data.documents.stage = { ...change.stage, kind };
      app.tab("me").sheet("me.document", kind);
    };
  // The same with a copy already on the device.
  const openSaved = (kind, change) => open(kind, { saved: { [kind]: { ...SAVED } }, ...change });
  const at = (name, detail) => ({ stage: { name, ...detail } });
  const opened = (kind, change) => (app) => {
    openSaved(kind)(app);
    app.sheet("documents.preview", kind);
    change?.(app);
  };

  feature("documents", {
    data: () => ({
      saved: {},
      stage: null,
      // Remote config decides whether the portal's captcha has to be solved.
      needsCaptcha: true,
      request: null,
      ...freshCaptcha(),
    }),
    sheets: {
      "me.document": {
        ios: iosDocument,
        android: androidDocument,
        onClose(app) {
          const { documents } = app.data;
          app.cancel(documents.request);
          Object.assign(documents, { stage: null, ...freshCaptcha() });
        },
      },
      "documents.preview": { ios: preview, android: preview, detent: "full" },
    },
    actions,
    outcomes: [
      ["documents.error", "Documents: the server does not answer"],
      ["documents.unavailable", "Documents: the portal did not issue it"],
      ["documents.server-copy", "Documents: the portal is down, the server sends its last copy"],
      ["documents.captcha-challenge", "Documents: the captcha asks for pictures"],
    ],
    catalog: [
      {
        group: "Account",
        id: "documents",
        title: "Documentos",
        icon: "file-text",
        states: [
          { heading: "First time" },
          { id: "documents.intro", label: "Comprovante, before asking", run: open("certificate") },
          {
            id: "documents.captcha",
            label: "Captcha",
            note: "It only shows while remote config asks for it.",
            run: open("certificate", at("captcha")),
          },
          {
            id: "documents.captcha-checking",
            label: "Captcha, checking",
            run: open("certificate", { ...at("captcha"), captcha: "checking" }),
          },
          {
            id: "documents.captcha-challenge",
            label: "Captcha, choose the pictures",
            run: open("certificate", { ...at("captcha"), captcha: "challenge", picked: [0, 2] }),
          },
          {
            id: "documents.captcha-blank",
            label: "Captcha did not load",
            note: "Offline the web view stays empty, with no message of its own.",
            run: open("certificate", { ...at("captcha"), captcha: "blank" }),
          },
          {
            id: "documents.generating",
            label: "Generating",
            run: open("certificate", at("generating")),
          },
          {
            id: "documents.fresh",
            label: "Ready",
            run: open("certificate", {
              saved: { certificate: { version: 1, savedAt: "2026-10-01T09:41" } },
              ...at("fresh"),
            }),
          },
          { heading: "First time, failed" },
          {
            id: "documents.failed",
            label: "No connection, nothing saved",
            note: "A rejected captcha ends here too: the app does not tell them apart.",
            run: open("certificate", at("failed", { reason: "connection" })),
          },
          {
            id: "documents.unavailable",
            label: "Not issued for this student",
            run: open("certificate", at("failed", { reason: "unavailable" })),
          },
          { heading: "Copy on the device" },
          { id: "documents.saved", label: "Saved copy", run: openSaved("certificate") },
          {
            id: "documents.captcha-refresh",
            label: "Captcha to refresh it",
            note: "With a copy to go back to, the captcha can be cancelled.",
            run: openSaved("certificate", at("captcha")),
          },
          {
            id: "documents.refreshing",
            label: "Looking for a new version",
            run: openSaved("certificate", at("generating")),
          },
          {
            id: "documents.refreshed",
            label: "Updated",
            run: openSaved("certificate", {
              saved: { certificate: { version: 3, savedAt: "2026-10-01T09:41" } },
              ...at("fresh"),
            }),
          },
          {
            id: "documents.stale",
            label: "Could not refresh",
            run: openSaved("certificate", at("stale")),
          },
          {
            id: "documents.server-copy",
            label: "Portal down, older copy from the server",
            only: "ios",
            note: "iOS dates it by when the server made it. Android shows the same warning as when it could not refresh.",
            run: openSaved("certificate", at("stale", { at: SERVER_COPY_DATE })),
          },
          { heading: "Histórico" },
          { id: "documents.history", label: "Before asking", run: open("history") },
          {
            id: "documents.history-generating",
            label: "Generating",
            run: open("history", at("generating")),
          },
          { id: "documents.history-saved", label: "Saved copy", run: openSaved("history") },
          {
            id: "documents.history-stale",
            label: "Could not refresh",
            run: openSaved("history", at("stale")),
          },
          {
            id: "documents.history-incomplete",
            label: "Course and score missing",
            only: "ios",
            note: "The course comes from a request that offline misses. On Android both come from the database.",
            run: (app) => {
              Object.assign(app.data.me, { hasProfile: false, programs: [] });
              open("history")(app);
            },
          },
          { heading: "The PDF" },
          {
            id: "documents.preview",
            label: "Comprovante",
            note: "iOS opens it over the app; Android hands it to the phone's PDF viewer.",
            run: opened("certificate"),
          },
          { id: "documents.preview-history", label: "Histórico", run: opened("history") },
          {
            id: "documents.share",
            label: "Sharing it",
            run: opened("certificate", (app) => actions.share(app, "certificate")),
          },
          { heading: "Turned off" },
          {
            id: "documents.off",
            label: "Both flags off",
            note: "The two tiles leave Eu.",
            run: (app) => {
              Object.assign(app.flags, { enrollment_certificate: false, academic_history: false });
              app.tab("me");
            },
          },
          {
            id: "documents.history-off",
            label: "Only the comprovante on",
            run: (app) => {
              app.flags.academic_history = false;
              app.tab("me");
            },
          },
        ],
      },
    ],
  });
})();
