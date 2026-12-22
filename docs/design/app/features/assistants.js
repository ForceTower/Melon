// Assistentes de IA: the guide, the connected assistants, the QR code reader, and the request to
// approve an assistant's sign-in. Both screens are pushed on the Eu tab.
// iOS: Features/Assistants · Android: ui/feature/assistants
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, attr, sf, md, format } = ui;

  // ---------- Model, shared by both platforms ----------

  const ADDRESS = "https://mcp.unes.forcetower.dev/mcp";
  const SITE = "https://unes.forcetower.dev/assistentes";

  const FOOTNOTE =
    "O nome é o que o assistente informou ao se conectar. Uma conexão sem uso por 90 dias se encerra sozinha.";
  const INTRO =
    "Conecte o Claude, o ChatGPT, o Gemini ou outro assistente à sua conta e pergunte ao seu semestre.";

  const SIGN_IN = [
    "Entre com a sua conta",
    "O assistente abre a página de entrada do UNES. Você escolhe o que permitir e entra com passkey ou com o usuário e a senha do SAGRES.",
  ];
  const ASK = [
    "Pergunte",
    "Pronto. É só perguntar em português, do jeito que você perguntaria pra um colega.",
  ];

  const GUIDES = [
    {
      id: "claude",
      label: "Claude",
      steps: [
        [
          "Abra os conectores",
          "Nas configurações do Claude, vá em Conectores e escolha adicionar um conector personalizado.",
        ],
        [
          "Cole o endereço",
          "Dê o nome UNES e cole o endereço do conector. Não precisa preencher mais nada.",
        ],
        SIGN_IN,
        ASK,
      ],
    },
    {
      id: "chatgpt",
      label: "ChatGPT",
      steps: [
        [
          "Abra os servidores MCP",
          "No app do ChatGPT para computador, abra as Configurações e vá em Servidores MCP (MCP servers).",
        ],
        [
          "Adicione o UNES",
          "Escolha adicionar um servidor, dê o nome unes, marque Streamable HTTP e cole o endereço do conector. Salve e reinicie o app.",
        ],
        [
          "Entre com a sua conta",
          "Na lista de servidores, escolha Autenticar (Authenticate) ao lado do UNES. Você escolhe o que permitir e entra com passkey ou com o usuário e a senha do SAGRES.",
        ],
        ASK,
      ],
    },
    {
      id: "gemini",
      label: "Gemini",
      steps: [
        [
          "Abra os apps conectados",
          "Nas configurações do Gemini, vá em Apps conectados e escolha adicionar um app personalizado.",
        ],
        ["Cole o endereço", "Cole o endereço do conector e avance para autorizar a conexão."],
        SIGN_IN,
        ASK,
      ],
    },
    {
      id: "other",
      label: "Outro",
      steps: [
        [
          "Procure por MCP",
          "Nas configurações do assistente, procure a opção de adicionar um servidor ou conector MCP remoto.",
        ],
        [
          "Cole o endereço",
          "Use o endereço do conector, com transporte HTTP e login por OAuth. O assistente se registra sozinho.",
        ],
        SIGN_IN,
        ASK,
      ],
    },
  ];

  const CONTROL = [
    {
      icon: { ios: "eye", android: "Filled.Visibility" },
      tone: { ios: "var(--teal)", android: "var(--p-teal)" },
      title: "Só leitura por padrão",
      text: "O assistente consulta os seus dados. Nada chega ao portal da universidade.",
    },
    {
      icon: { ios: "lock", android: "Filled.Lock" },
      tone: { ios: "var(--violet)", android: "var(--p-violet)" },
      title: "Sua senha não é compartilhada",
      text: "Você entra numa página do UNES. O assistente recebe só uma chave daquela conexão.",
    },
  ];

  const READ = {
    title: "Consultar os seus dados",
    text: "Notas, horários, mensagens e o resto do que o app mostra. Sempre ligado.",
  };
  // The optional permissions, in the order the request lists them. The icons are Android's.
  const SCOPES = [
    {
      id: "materials",
      icon: "Filled.UploadFile",
      tone: "var(--p-amber)",
      title: "Enviar materiais de estudo",
      text: "Em seu nome. Todo envio passa pela moderação antes de aparecer pra alguém.",
    },
    {
      id: "profile",
      icon: "Filled.Badge",
      tone: "var(--p-sky)",
      title: "Alterar o nome de exibição",
      text: "Só no UNES. O seu nome no cadastro da universidade não muda.",
    },
    {
      id: "personal",
      icon: "Filled.Checklist",
      tone: "var(--p-jade)",
      title: "Organizar as suas coisas",
      text: "Ponto de ônibus salvo, mensagens lidas ou favoritas, disciplinas marcadas como concluídas e atividades complementares.",
    },
  ];
  const EVERY_SCOPE = SCOPES.map(({ id }) => id);

  // The sign-ins waiting on a computer's screen, by request id.
  const REQUESTS = {
    claude: {
      name: "Claude",
      host: "claude.ai",
      scopes: EVERY_SCOPE,
      device: ["Chrome", "macOS", "Feira de Santana"],
    },
    chatgpt: {
      name: "ChatGPT",
      host: "chatgpt.com",
      scopes: EVERY_SCOPE,
      device: ["Safari", "macOS", "Feira de Santana"],
    },
    google: {
      name: "Google",
      host: "gemini.google.com",
      scopes: EVERY_SCOPE,
      device: ["Edge", "Windows", "Feira de Santana"],
    },
  };

  const freshRequest = (id, phase) => ({
    id,
    phase,
    details: REQUESTS[id] ?? REQUESTS.claude,
    granted: [],
    submission: null,
  });

  // A request opened from outside this feature starts with its answer already in.
  const requestOf = (app, id) => {
    const { request } = app.data.assistants;
    return request?.id === id ? request : freshRequest(id, "ready");
  };

  const OUTCOMES = {
    approved: {
      icon: { ios: "checkmark.circle.fill", android: "Filled.CheckCircle" },
      tone: { ios: "var(--success)", android: "var(--status-ok)" },
      title: "Assistente conectado",
      text: "Volte ao computador: a conexão termina sozinha por lá.",
    },
    denied: {
      icon: { ios: "xmark.circle.fill", android: "Filled.Block" },
      tone: { ios: "var(--ink3)", android: "var(--p-violet)" },
      title: "Pedido recusado",
      text: "Nada foi compartilhado. Pode fechar a página no computador.",
    },
    expired: {
      icon: { ios: "clock.badge.xmark", android: "Filled.TimerOff" },
      tone: { ios: "var(--caution)", android: "var(--status-warn)" },
      title: "Esse QR code não vale mais",
      text: "Ele dura poucos minutos e só funciona uma vez. Atualize a página no computador e escaneie de novo.",
    },
    claimed: {
      icon: { ios: "person.crop.circle.badge.exclamationmark", android: "Filled.PersonOff" },
      tone: { ios: "var(--caution)", android: "var(--status-bad)" },
      title: "Outra conta já escaneou esse QR code",
      text: "Se não foi você, toque em “Não é você?” no computador para gerar outro.",
    },
    limited: {
      icon: { ios: "hourglass", android: "Filled.HourglassTop" },
      tone: { ios: "var(--caution)", android: "var(--status-warn)" },
      title: "Muitas tentativas",
      text: "Espere alguns minutos antes de escanear de novo.",
    },
    failed: {
      icon: { ios: "wifi.exclamationmark", android: "Filled.CloudOff" },
      tone: { ios: "var(--ink3)", android: "var(--status-bad)" },
      title: "Não deu pra carregar o pedido",
      text: "Confira a sua conexão e tente de novo.",
    },
  };

  const WARNING =
    "Só continue se foi você que abriu a página de entrada do UNES agora, neste computador. Se alguém te mandou esse QR code, recuse.";
  const NOT_OURS = "Esse QR code não é de uma página de entrada do UNES.";
  const DISCONNECT_FAILED = "Não deu pra desconectar. Tenta de novo.";
  const ANSWER_FAILED = {
    approving: "Não deu pra aprovar. Tente de novo.",
    denying: "Não deu pra recusar. Tente de novo.",
  };

  // Without access to the camera iOS drops the card; Google's scanner needs no permission.
  const canScan = (app) =>
    app.flags.qr_connect && (app.android || app.data.assistants.camera !== "denied");

  // ---------- Formatting ----------

  const countLine = (count) =>
    count === 1
      ? "1 assistente tem acesso à sua conta."
      : `${count} assistentes têm acesso à sua conta.`;

  function permissionsLine({ scopes }) {
    if (!scopes.length) return "Só leitura";
    return `Leitura e ${scopes.length} ${scopes.length === 1 ? "permissão" : "permissões"}`;
  }

  // iOS says "1 de out.", Android "1 out"; the year shows only once it is not this one.
  function sinceDate(app, date) {
    const thisYear = date.getFullYear() === app.now.getFullYear();
    if (app.android) return `${format.day(date)}${thisYear ? "" : ` ${date.getFullYear()}`}`;
    return date.toLocaleDateString("pt-BR", {
      day: "numeric",
      month: "short",
      ...(thisYear ? {} : { year: "numeric" }),
    });
  }

  const relative = new Intl.RelativeTimeFormat("pt-BR", { style: "short" });
  const UNITS = [
    ["month", 30 * 1440],
    ["week", 7 * 1440],
    ["day", 1440],
    ["hour", 60],
    ["minute", 1],
  ];

  // The system's own wording. iOS never goes under a minute, and only iOS counts in weeks.
  function lastUse(app, date) {
    const minutes = Math.floor((app.now - date) / 60_000);
    if (app.android && minutes < 1) return "agora";
    const elapsed = Math.max(1, minutes);
    const [unit, size] = UNITS.find(
      ([name, length]) => elapsed >= length && (app.ios || name !== "week"),
    );
    const text = relative.format(-Math.floor(elapsed / size), unit);
    return app.ios ? text : text.replaceAll(".", "");
  }

  const detailLine = (app, { connectedAt, usedAt }) =>
    `desde ${sinceDate(app, connectedAt)}${when(usedAt, usedAt && ` · último uso ${lastUse(app, usedAt)}`)}`;

  const deviceLine = ({ device }) => device.join(" · ");

  // ---------- iOS ----------

  const divider = "<hr>";
  const iosHeading = (text) => `<h2 class="ai-heading">${text}</h2>`;
  const iosAvatar = (name, size) =>
    `<i class="ai-avatar" style="width:${size}px;height:${size}px;font-size:${size === 40 ? 17 : 20}px">${esc(name.trim()[0]?.toUpperCase() ?? "•")}</i>`;
  const iosText = (title, text) =>
    `<div class="ai-text"><strong>${title}</strong><p>${text}</p></div>`;

  // SwiftUI's bordered (secondary) and borderedProminent (primary) buttons. `busy` is the spinner
  // that stands in for the label.
  const iosButton = (label, act, { primary, symbol, small, busy, disabled } = {}) =>
    `<button class="ai-button${when(primary, " primary")}${when(small, " small")}" data-act="${act}"${when(disabled, " disabled")}>${when(symbol, symbol && sf(symbol, 16, { weight: "semibold" }))}${busy || label}</button>`;

  const iosExample = `<div class="ai-card ai-example"><small class="ai-caption">Exemplo</small>
    <p class="question">Quanto preciso tirar na final de Cálculo II?</p>
    <p>Sua média parcial é 6,2. Pra passar, você precisa de pelo menos 3,2 na final.</p></div>`;

  const iosAddress = ({ copied }) =>
    `<div class="ai-card ai-block"><small class="ai-caption">Endereço do conector</small><code>${ADDRESS}</code>${iosButton(copied ? "Copiado" : "Copiar endereço", "assistants.copyAddress", { primary: true, symbol: copied ? "checkmark" : "doc.on.doc" })}</div>`;

  const iosScan = `<div class="ai-card ai-block"><small class="ai-caption">Já está na página de entrada?</small><p>Escaneie o QR code com o app e entre sem digitar senha.</p>${iosButton("Ler QR code", "assistants.scan", { symbol: "qrcode.viewfinder" })}</div>`;

  const iosSteps = (
    app,
    { guide },
  ) => `<section class="ai-steps">${iosHeading("Como conectar")}${ui.segmented(app, GUIDES, guide, "assistants.pickGuide")}
    <div class="ai-card">${GUIDES.find(({ id }) => id === guide)
      .steps.map(
        ([title, text], index) =>
          `<div class="ai-row"><b class="ai-number">${index + 1}</b>${iosText(title, text)}</div>`,
      )
      .join(divider)}</div></section>`;

  const iosControl = `<section>${iosHeading("Você no controle")}<div class="ai-card">${CONTROL.map(
    ({ icon: glyph, tone, title, text }) =>
      `<div class="ai-row"><i class="ai-tile" style="background:${tone.ios}">${sf(glyph.ios, 15, { weight: "semibold" })}</i>${iosText(title, text)}</div>`,
  ).join(divider)}</div></section>`;

  const iosConnection = (app, connection, leaving) =>
    `<div class="ai-connection" data-key="${connection.id}">${iosAvatar(connection.name, 40)}<div><strong>${esc(connection.name)}</strong><p>${permissionsLine(connection)}</p><small>${detailLine(app, connection)}</small></div>${
      leaving.includes(connection.id)
        ? ui.activity(app, 20)
        : `<button data-act="dialog:assistants.disconnect:${connection.id}">Desconectar</button>`
    }</div>`;

  function iosStatus(app, phase) {
    if (phase === "loading")
      return `<div class="ai-card ai-status loading">${ui.activity(app, 20)}</div>`;
    if (phase === "failed")
      return `<div class="ai-card ai-status failed"><p>Não deu pra carregar as conexões.</p>${iosButton("Tentar de novo", "assistants.retry", { small: true })}</div>`;
    return `<div class="ai-card ai-status"><strong>Nenhum assistente conectado</strong><p>Quando você conectar um, ele aparece aqui, e dá pra desconectar a qualquer momento.</p></div>`;
  }

  const iosConnected = (app, { apps, leaving, phase }) =>
    `<section>${iosHeading("Conectados")}${
      apps.length
        ? `<div class="ai-card">${apps.map((connection) => iosConnection(app, connection, leaving)).join(divider)}</div><p class="ai-footnote">${FOOTNOTE}</p>`
        : iosStatus(app, phase)
    }</section>`;

  function iosAssistants(app) {
    const state = app.data.assistants;
    const { apps } = state;
    const scan = when(canScan(app), iosScan);
    const lead = `<p class="ai-lead">${apps.length ? countLine(apps.length) : INTRO}</p>`;
    const guide = `${iosSteps(app, state)}${iosControl}`;
    const sections = apps.length
      ? `${iosConnected(app, state)}<section>${iosHeading("Conectar outro")}<div class="ai-stack">${iosAddress(state)}${scan}</div></section>${guide}`
      : `${iosExample}${iosAddress(state)}${scan}${guide}${iosConnected(app, state)}`;
    return ui.page(app, {
      title: "Assistentes de IA",
      large: true,
      back: true,
      className: "ai-page",
      background: "var(--surface)",
      backdrop: `<div class="ai-wash">${ui.mesh("cool", { intensity: 0.5 })}</div>`,
      refresh: "assistants.refresh",
      body: `<div class="ai-content">${lead}${sections}<button class="ai-site" data-act="sheet:system.browser:${SITE}">Ver mais no site</button></div>`,
    });
  }

  // The site's name shrinks to 70% before it is cut.
  function hostSize(host) {
    const fits = 276 / (host.length * 11.6);
    return Math.round(22 * Math.min(1, Math.max(0.7, fits)) * 10) / 10;
  }

  function iosClient({ details }) {
    const device = deviceLine(details);
    return `<div class="ai-card"><div class="ai-client">${iosAvatar(details.name, 48)}<div><strong class="clamp-1" style="font-size:${hostSize(details.host)}px">${esc(details.host)}</strong><p class="clamp-2">Se apresenta como ${esc(details.name)}</p></div></div>${when(device, `<hr><div class="ai-origin"><small class="ai-caption">Pedido feito de</small><strong>${esc(device)}</strong></div>`)}</div>`;
  }

  const iosPermissions = (app, { details, granted, submission }) =>
    `<section>${iosHeading("O que ele vai poder fazer")}<div class="ai-card"><div class="ai-row">${iosText(READ.title, READ.text)}${sf("checkmark", 15, { weight: "bold", color: "var(--accent)" })}</div>${each(
      SCOPES.filter(({ id }) => details.scopes.includes(id)),
      ({ id, title, text }) =>
        `<hr><div class="ai-row toggle">${iosText(title, text)}${ui.toggle(app, granted.includes(id), `assistants.toggleScope:${id}`, { color: "var(--accent)", disabled: submission, label: title })}</div>`,
    )}</div></section>`;

  function iosAnswers(app, { submission }) {
    const answer = (label, act, name, primary) =>
      iosButton(label, act, {
        primary,
        busy: submission === name && ui.activity(app, 20, "currentcolor"),
        disabled: submission,
      });
    return `<div class="ai-answers">${answer("Aprovar", "assistants.approve", "approving", true)}${answer("Recusar", "assistants.deny", "denying")}</div>`;
  }

  const iosReady = (app, request) =>
    `<div class="ai-content ai-request">${iosClient(request)}
      <div class="ai-warning">${sf("exclamationmark.shield.fill", 18, { weight: "semibold", color: "var(--caution)" })}<p>${WARNING}</p></div>
      ${iosPermissions(app, request)}
      ${iosAnswers(app, request)}</div>`;

  function iosOutcome(phase) {
    const { icon: glyph, tone, title, text } = OUTCOMES[phase];
    return `<div class="ai-outcome">${sf(glyph.ios, 48, { weight: "semibold", color: tone.ios })}<strong>${title}</strong><p>${text}</p><div class="ai-answers">${when(phase === "failed", iosButton("Tentar de novo", "assistants.claimAgain", { primary: true }))}${iosButton("Concluir", "back")}</div></div>`;
  }

  function iosConnect(app, id) {
    const request = requestOf(app, id);
    const body =
      request.phase === "loading"
        ? `<div class="ai-center">${ui.activity(app, 20)}</div>`
        : request.phase === "ready"
          ? iosReady(app, request)
          : iosOutcome(request.phase);
    return ui.page(app, {
      title: "Conectar assistente",
      back: true,
      className: "ai-page",
      background: "var(--surface)",
      body,
    });
  }

  // ---------- Android ----------

  const androidHeader = (className = "") =>
    `<div class="ai-bar ${className}"><button data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button></div>`;
  const androidLabel = (text) => `<h2 class="ai-label">${text}</h2>`;
  const androidTile = (tone, body) => `<i class="ai-tile" style="--tone:${tone}">${body}</i>`;

  const androidMonogram = (name) =>
    androidTile(
      "var(--p-violet)",
      esc(name.trim()[0]?.toUpperCase()) || md("Filled.Assistant", 20),
    );

  // Material's Button (filled), OutlinedButton (outlined) and TextButton (text).
  const androidButton = (kind, label, act, { symbol, disabled, className = "" } = {}) =>
    `<button class="ai-button ${kind} ${className}" data-act="${act}"${when(disabled, " disabled")}>${when(symbol, symbol && md(symbol, 20))}${label}</button>`;

  // Material's ListItem. `lead` and `trail` are [height, html], the height being what centers them.
  // `key` makes it the row of a list, whose title keeps to one line.
  const beside = ([height, html]) =>
    `<span class="ai-beside" style="--height:${height}px">${html}</span>`;
  const androidRow = ({ key, lead, title, text, detail, trail, act }) =>
    `<div class="ai-row"${attr("data-key", key)}${when(act, ` role="button" tabindex="0" data-act="${act}"`)}>${beside(lead)}<div class="ai-text"><strong${when(key, ' class="clamp-1"')}>${esc(title)}</strong><p>${text}</p>${when(detail, `<small>${detail}</small>`)}</div>${when(trail, trail && beside(trail))}</div>`;

  const androidExample = `<div class="ai-example">${ui.mesh("hero")}<div><small>Exemplo</small>
    <p class="question">Quanto preciso tirar na final de Cálculo II?</p>
    <p>Sua média parcial é 6,2. Pra passar, você precisa de pelo menos 3,2 na final.</p></div></div>`;

  const androidAddress = `<div class="ai-outlined ai-block"><small>Endereço do conector</small><code>${ADDRESS}</code>${androidButton("filled", "Copiar endereço", "assistants.copyAddress", { symbol: "Filled.ContentCopy" })}</div>`;

  const androidScan = `<div class="ai-outlined ai-block ai-scan"><small>Já está na página de entrada?</small><p>Escaneie o QR code com o app e entre sem digitar senha.</p>${androidButton("outlined", "Ler QR code", "assistants.scan", { symbol: "Filled.QrCodeScanner" })}</div>`;

  const androidSteps = ({
    guide,
  }) => `<div class="ai-steps">${androidLabel("Como conectar")}<div class="ai-chips">${each(GUIDES, ({ id, label }) => `<button aria-pressed="${id === guide}" data-act="assistants.pickGuide:${id}"><span>${label}</span></button>`)}</div>
    <div class="ai-card">${GUIDES.find(({ id }) => id === guide)
      .steps.map(([title, text], index) =>
        androidRow({ lead: [28, `<b class="ai-number">${index + 1}</b>`], title, text }),
      )
      .join(divider)}</div></div>`;

  const androidControl = `${androidLabel("Você no controle")}<div class="ai-card">${CONTROL.map(
    ({ icon: glyph, tone, title, text }) =>
      androidRow({ lead: [40, androidTile(tone.android, md(glyph.android, 20))], title, text }),
  ).join(divider)}</div>`;

  const androidConnection = (app, connection, leaving) =>
    androidRow({
      key: connection.id,
      lead: [40, androidMonogram(connection.name)],
      title: connection.name,
      text: permissionsLine(connection),
      detail: detailLine(app, connection),
      trail: leaving.includes(connection.id)
        ? [24, ui.spinner(24, { color: "var(--primary)", width: 2.5 })]
        : [
            48,
            androidButton("text", "Desconectar", `dialog:assistants.disconnect:${connection.id}`, {
              className: "danger",
            }),
          ],
    });

  function androidStatus(phase) {
    if (phase === "loading")
      return `<div class="ai-card ai-status loading">${ui.spinner(28, { color: "var(--primary)", width: 2.5 })}</div>`;
    if (phase === "failed")
      return `<div class="ai-card ai-status failed"><p>Não deu pra carregar as conexões.</p>${androidButton("text", "Tentar de novo", "assistants.retry")}</div>`;
    return `<div class="ai-outlined ai-status empty"><strong>Nenhum assistente conectado</strong><p>Quando você conectar um, ele aparece aqui, e dá pra desconectar a qualquer momento.</p></div>`;
  }

  function androidAssistants(app) {
    const state = app.data.assistants;
    const { apps, leaving, phase } = state;
    const start = apps.length
      ? `${androidLabel("Conectados")}<div class="ai-card">${apps.map((connection) => androidConnection(app, connection, leaving)).join(divider)}</div><p class="ai-footnote">${FOOTNOTE}</p>${androidLabel("Conectar outro")}`
      : androidExample;
    const end = apps.length ? "" : `${androidLabel("Conectados")}${androidStatus(phase)}`;
    return ui.page(app, {
      header: androidHeader("fade-up"),
      body: `<div class="ai-content">
        <header class="fade-up" style="--delay:.04s"><h1>Assistentes de IA</h1><p>${apps.length ? countLine(apps.length) : INTRO}</p></header>
        <div class="ai-sections fade-up" style="--delay:.08s">${start}${androidAddress}${when(canScan(app), androidScan)}${androidSteps(state)}${androidControl}${end}
          ${androidButton("text", "Ver mais no site", `sheet:system.browser:${SITE}`, { className: "ai-site" })}</div></div>`,
    });
  }

  function androidClient({ details }) {
    const device = deviceLine(details);
    return `<div class="ai-card"><div class="ai-client">${androidMonogram(details.name)}<div><strong class="clamp-1">${esc(details.host)}</strong><p class="clamp-2">Se apresenta como ${esc(details.name)}</p></div></div>${when(device, `<hr><div class="ai-origin"><small>Pedido feito de</small><p>${esc(device)}</p></div>`)}</div>`;
  }

  // The whole row switches a permission, not only its switch.
  const androidPermissions = (app, { details, granted, submission }) =>
    `${androidLabel("O que ele vai poder fazer")}<div class="ai-card">${androidRow({ ...READ, lead: [40, androidTile("var(--p-teal)", md("Filled.Visibility", 20))], trail: [24, md("Filled.Check", 24, { color: "var(--status-ok)" })] })}${each(
      SCOPES.filter(({ id }) => details.scopes.includes(id)),
      ({ id, icon: glyph, tone, title, text }) =>
        divider +
        androidRow({
          lead: [40, androidTile(tone, md(glyph, 20))],
          title,
          text,
          trail: [
            32,
            ui.toggle(app, granted.includes(id), `assistants.toggleScope:${id}`, {
              disabled: submission,
              label: title,
            }),
          ],
          act: submission ? null : `assistants.toggleScope:${id}`,
        }),
    )}</div>`;

  const androidReady = (app, request) =>
    `<div class="fade-up" style="--delay:.06s">${androidClient(request)}
      <div class="ai-warning">${md("Filled.Warning", 20, { color: "var(--status-warn)" })}<p>${WARNING}</p></div>
      ${androidPermissions(app, request)}
      <div class="ai-answers">${when(request.submission, `<div class="ai-progress" role="progressbar"><i></i></div>`)}${androidButton("filled", "Aprovar", "assistants.approve", { disabled: request.submission })}${androidButton("text", "Recusar", "assistants.deny", { disabled: request.submission })}</div></div>`;

  function androidOutcome(phase) {
    const { icon: glyph, tone, title, text } = OUTCOMES[phase];
    const buttons =
      phase === "failed"
        ? `${androidButton("filled", "Tentar de novo", "assistants.claimAgain")}${androidButton("text", "Concluir", "back")}`
        : androidButton("filled", "Concluir", "back");
    return `<div class="fade-up" data-key="${phase}" style="--delay:.06s"><div class="ai-card ai-outcome">${androidTile(tone.android, md(glyph.android, 20))}<strong>${title}</strong><p>${text}</p></div>${buttons}</div>`;
  }

  function androidConnect(app, id) {
    const request = requestOf(app, id);
    const content =
      request.phase === "loading"
        ? `<div class="ai-loading">${ui.spinner(28, { color: "var(--primary)", width: 2.5 })}</div>`
        : request.phase === "ready"
          ? androidReady(app, request)
          : androidOutcome(request.phase);
    return ui.page(app, {
      header: androidHeader("still"),
      body: `<div class="ai-content"><header class="fade-up" style="--delay:.02s"><h1>Conectar assistente</h1></header>${content}</div>`,
    });
  }

  // ---------- QR code reader: VisionKit in a sheet on iOS, Google's own full screen on Android ----------

  const QR_SIZE = 25;

  // Three finder squares and noise: it reads as a QR code to a person and holds nothing.
  function qrCode(seed) {
    let noise = seed;
    const random = () => {
      noise = (noise * 48_271) % 2_147_483_647;
      return noise % 100 < 48;
    };
    const finder = (x, y) => {
      const corner = [
        [0, 0],
        [QR_SIZE - 7, 0],
        [0, QR_SIZE - 7],
      ].find(([left, top]) => x >= left - 1 && x <= left + 7 && y >= top - 1 && y <= top + 7);
      if (!corner) return null;
      const distance = Math.max(Math.abs(x - corner[0] - 3), Math.abs(y - corner[1] - 3));
      return distance === 3 || distance <= 1;
    };
    let path = "";
    for (let y = 0; y < QR_SIZE; y += 1)
      for (let x = 0; x < QR_SIZE; x += 1)
        if (finder(x, y) ?? random()) path += `M${x} ${y}h1v1h-1z`;
    return `<svg viewBox="-2 -2 ${QR_SIZE + 4} ${QR_SIZE + 4}" aria-hidden="true"><path d="${path}"/></svg>`;
  }
  const SIGN_IN_CODE = qrCode(20_261);
  const POSTER_CODE = qrCode(7_919);

  // What the camera sees: the computer with the sign-in page, and a poster with a code that is not
  // ours. Tapping a code points the camera at it.
  const room = (reading) => {
    const code = (id, label, art) =>
      `<button class="ai-code" data-act="assistants.point:${id}" aria-label="${label}">${art}${when(reading === id, "<i></i>")}</button>`;
    return `<div class="ai-room"><div class="ai-poster"><b>Wi-Fi</b>${code("other", "Apontar para o cartaz", POSTER_CODE)}</div>
      <div class="ai-monitor"><div><b>UNES</b><s></s>${code("ours", "Apontar para a página de entrada", SIGN_IN_CODE)}<s></s><s></s></div></div></div>`;
  };

  function iosScanner(app) {
    const { camera, reading, rejected } = app.data.assistants;
    return `${ui.sheetBar(app, { title: "Ler QR code", leading: { text: "Cancelar", act: "close" } })}
      <div class="ai-camera">${when(camera === "allowed", room(reading))}<p>${rejected ? NOT_OURS : "Aponte a câmera para o QR code da página de entrada."}</p></div>`;
  }

  const androidScanner = (app) =>
    `<div class="ai-camera">${room(app.data.assistants.reading)}<i class="ai-viewfinder"></i><button class="ai-close" data-act="close" aria-label="Fechar">${md("Filled.Close", 24)}</button></div>`;

  // ---------- Behaviour ----------

  const data = (app) => app.data.assistants;

  // iOS says it in an alert, Android in a snackbar.
  const report = (app, text, options) =>
    app.ios ? app.dialog("assistants.alert", text) : app.toast(text, options);

  const listFails = (app) => app.offline || app.outcome === "assistants.load-error";

  function connect(app, { name }, scopes) {
    data(app).apps.push({
      id: `${name}${data(app).apps.length}${app.now.getTime()}`.replaceAll(/\W/g, ""),
      name,
      connectedAt: new Date(app.now),
      usedAt: null,
      scopes,
    });
  }

  // How the server turned a claim or an answer down, or undefined when it did not.
  function refusal(app) {
    if (app.offline) return "failed";
    return {
      "connect.error": "failed",
      "connect.expired": "expired",
      "connect.claimed": "claimed",
      "connect.limited": "limited",
    }[app.outcome];
  }

  function claim(app) {
    const { request } = data(app);
    request.phase = "loading";
    app.after(1000, () => {
      request.phase = refusal(app) ?? "ready";
    });
  }

  function openRequest(app, id) {
    data(app).request = freshRequest(id, "loading");
    app.closeToast().push("connect", id);
    claim(app);
  }

  // The request on screen, kept from now on so that it can change.
  function activeRequest(app) {
    const request = requestOf(app, app.current.arg);
    data(app).request = request;
    return request;
  }

  // A request the server no longer holds ends the screen; anything else can be tried again.
  function submit(app, submission) {
    const request = activeRequest(app);
    request.submission = submission;
    app.after(1100, () => {
      request.submission = null;
      const refused = refusal(app);
      if (refused === "expired" || refused === "claimed") request.phase = refused;
      else if (refused) {
        if (app.current.name === "connect") report(app, ANSWER_FAILED[submission]);
      } else if (submission === "approving") {
        request.phase = "approved";
        connect(app, request.details, request.granted);
      } else request.phase = "denied";
    });
  }

  // The next sign-in to scan is one that is not connected yet.
  const nextRequest = (app) =>
    Object.keys(REQUESTS).find(
      (id) => !data(app).apps.some(({ name }) => name === REQUESTS[id].name),
    ) ?? "claude";

  function finishReading(app) {
    const state = data(app);
    const ours = state.reading === "ours";
    // The iOS reader stays open for another code; Google's closes with whatever it read.
    if (app.ios && !ours) {
      state.rejected = true;
      return;
    }
    app.closeSheet();
    if (ours) openRequest(app, nextRequest(app));
    else app.toast(NOT_OURS);
  }

  function pointAt(app, code) {
    const state = data(app);
    app.cancel(state.scanTimer);
    state.reading = code;
    state.scanTimer = app.after(450, () => finishReading(app));
  }

  // With the camera open, the code in front of it is found by itself after a moment.
  function startCamera(app) {
    data(app).scanTimer = app.after(2200, () =>
      pointAt(app, app.outcome === "assistants.scan-not-ours" ? "other" : "ours"),
    );
  }

  const askForCamera = (app) =>
    app.dialog("system.permission", {
      title: "“UNES” deseja acessar a câmera",
      message:
        "A câmera tira sua foto de perfil, digitaliza folhas de material de estudo para envio em PDF e lê o QR code da página de entrada dos assistentes de IA.",
      action: "assistants.allowCamera",
      denied: "assistants.denyCamera",
    });

  const SCAN_UNAVAILABLE = "Não deu pra abrir o leitor de QR code.";

  // Android 13 and later confirm a copy with the system's own overlay.
  const showClipboard = (app, options) =>
    app.toast(ADDRESS, {
      className: "ai-clipboard",
      html: `<b>${ADDRESS}</b><button data-act="sheet:system.share:${ADDRESS}" aria-label="Compartilhar">${md("Filled.Share", 20)}</button>`,
      ...options,
    });

  const actions = {
    pickGuide(app, guide) {
      data(app).guide = guide;
    },
    copyAddress(app) {
      if (app.android) {
        showClipboard(app, { ms: 4000 });
        return;
      }
      const state = data(app);
      app.cancel(state.copyTimer);
      state.copied = true;
      state.copyTimer = app.after(2000, () => {
        state.copied = false;
      });
    },
    // A refresh that fails keeps the list already on screen.
    refresh(app) {
      const state = data(app);
      app.refresh(() => {
        if (!listFails(app)) state.phase = "loaded";
        else if (state.phase !== "loaded") state.phase = "failed";
      });
    },
    retry(app) {
      const state = data(app);
      state.phase = "loading";
      app.after(1100, () => {
        state.phase = listFails(app) ? "failed" : "loaded";
      });
    },
    disconnect(app, id) {
      const state = data(app);
      state.leaving.push(id);
      app.after(1100, () => {
        state.leaving = state.leaving.filter((other) => other !== id);
        const failed = app.offline || app.outcome === "assistants.disconnect-error";
        if (!failed) state.apps = state.apps.filter((other) => other.id !== id);
        else if (app.current.name === "assistants") report(app, DISCONNECT_FAILED);
      });
    },
    scan(app) {
      if (app.android && app.outcome === "assistants.scan-unavailable") {
        app.toast(SCAN_UNAVAILABLE);
        return;
      }
      app.sheet("assistants.scanner");
      if (app.ios && data(app).camera === "ask") askForCamera(app);
      else startCamera(app);
    },
    allowCamera(app) {
      data(app).camera = "allowed";
      startCamera(app);
    },
    denyCamera(app) {
      data(app).camera = "denied";
    },
    point: pointAt,
    claimAgain(app) {
      activeRequest(app);
      claim(app);
    },
    toggleScope(app, scope) {
      const request = activeRequest(app);
      request.granted = request.granted.includes(scope)
        ? request.granted.filter((other) => other !== scope)
        : [...request.granted, scope];
    },
    approve: (app) => submit(app, "approving"),
    deny: (app) => submit(app, "denying"),
  };

  // ---------- States ----------

  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  // An assistant connected `since` ago and last used `used` ago, both in milliseconds.
  const connection = (app, name, { since, used, scopes = [] }) => ({
    id: `${name}${since}`.replaceAll(/\W/g, ""),
    name,
    connectedAt: new Date(app.now - since),
    usedAt: used === undefined ? null : new Date(app.now - used),
    scopes,
  });

  const CLAUDE = ["Claude", { since: 17 * HOUR, used: 2 * HOUR, scopes: EVERY_SCOPE }];
  const CHATGPT = ["ChatGPT", { since: 16 * HOUR, used: 40 * MINUTE }];
  const GOOGLE = ["Google", { since: 9 * DAY }];
  const SEVERAL = [CLAUDE, CHATGPT, GOOGLE];

  // Scrolls a state to the part it is about, once it is on screen.
  const scrollTo = (app, selector) =>
    queueMicrotask(() => {
      const el = app.shown?.querySelector(selector);
      const scroller = el?.closest(".scroll");
      if (!scroller) return;
      const distance = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      scroller.scrollTop += distance / app.scale - (app.ios ? 124 : 20);
    });

  const list =
    (connected = [], change) =>
    (app) => {
      data(app).apps = connected.map((entry) => connection(app, ...entry));
      app.tab("me", ["assistants"]);
      change?.(app, data(app));
    };
  const guide = (id) =>
    list([], (app, state) => {
      state.guide = id;
      scrollTo(app, ".ai-steps");
    });
  const status = (phase) =>
    list([], (app, state) => {
      state.phase = phase;
      scrollTo(app, ".ai-status");
    });
  const scanner = (change) =>
    list([], (app, state) => {
      state.camera = "allowed";
      app.sheet("assistants.scanner");
      change?.(app, state);
    });

  const request =
    (phase, change = {}, then) =>
    (app) => {
      const { details, ...rest } = change;
      const fresh = freshRequest("claude", phase);
      data(app).request = { ...fresh, ...rest, details: { ...fresh.details, ...details } };
      app.tab("me", ["assistants", ["connect", "claude"]]);
      then?.(app);
    };
  const client = (details) => request("ready", { details });

  // Every set of optional permissions an assistant can ask for.
  const OFFERS = [
    ["all", "All three", EVERY_SCOPE],
    ["materials-profile", "Materials and name", ["materials", "profile"]],
    ["materials-personal", "Materials and the student's things", ["materials", "personal"]],
    ["profile-personal", "Name and the student's things", ["profile", "personal"]],
    ["materials", "Materials only", ["materials"]],
    ["profile", "Name only", ["profile"]],
    ["personal", "The student's things only", ["personal"]],
    ["none", "Reading only", []],
  ];

  const LONG_NAME = "Assistente de Estudos da Turma de Engenharia de Computação";

  const assistantStates = [
    { heading: "Nothing connected" },
    { id: "assistants.empty", label: "Guide first", run: list() },
    {
      id: "assistants.scanner-off",
      label: "QR code reader turned off",
      note: "The qr_connect flag hides only this card: a code read by the phone's camera still opens. iOS also hides it without a camera or access to it.",
      run: list([], (app) => {
        app.flags.qr_connect = false;
      }),
    },
    { id: "assistants.empty-list", label: "Empty list", run: status("loaded") },
    { id: "assistants.loading", label: "List loading", run: status("loading") },
    { id: "assistants.load-error", label: "List did not load", run: status("failed") },
    { heading: "Step by step" },
    { id: "assistants.guide-claude", label: "Claude", run: guide("claude") },
    { id: "assistants.guide-chatgpt", label: "ChatGPT", run: guide("chatgpt") },
    { id: "assistants.guide-gemini", label: "Gemini", run: guide("gemini") },
    { id: "assistants.guide-other", label: "Another assistant", run: guide("other") },
    { heading: "Connector address" },
    {
      id: "assistants.copied",
      label: "Copied",
      note: "On Android 13 and later the system confirms the copy itself.",
      run: list([], (app, state) => {
        if (app.ios) state.copied = true;
        else showClipboard(app, { sticky: true });
      }),
    },
    {
      id: "assistants.copied-older",
      label: "Copied, Android 12 and older",
      only: "android",
      run: list([], (app) => app.toast("Endereço copiado", { sticky: true })),
    },
    { heading: "Connected" },
    {
      id: "assistants.one",
      label: "One, just connected",
      run: list([["Claude", { since: 0, scopes: ["personal"] }]]),
    },
    { id: "assistants.connected", label: "Several", run: list(SEVERAL) },
    {
      id: "assistants.permissions",
      label: "Every number of permissions",
      run: list([
        ["Claude", { since: 3 * DAY, used: 2 * HOUR, scopes: EVERY_SCOPE }],
        ["Google", { since: 5 * DAY, used: 3 * HOUR, scopes: ["materials", "personal"] }],
        ["ChatGPT", { since: 6 * DAY, used: 4 * HOUR, scopes: ["profile"] }],
        ["Caderno de estudos", { since: 8 * DAY, used: 5 * HOUR }],
      ]),
    },
    {
      id: "assistants.last-use",
      label: "Last use, from now to two months ago",
      note: "Only iOS counts in weeks, and only Android says “agora”. After 90 days without use a connection ends by itself.",
      run: list([
        ["Claude", { since: 2 * HOUR, used: 0 }],
        ["ChatGPT", { since: 9 * DAY, used: 40 * MINUTE }],
        ["Google", { since: 20 * DAY, used: 3 * DAY }],
        ["Caderno de estudos", { since: 40 * DAY, used: 16 * DAY }],
        ["Assistente da turma", { since: 282 * DAY, used: 65 * DAY }],
      ]),
    },
    {
      id: "assistants.names",
      label: "Long name and no name",
      note: "The name is whatever the assistant sent.",
      run: list([
        [LONG_NAME, { since: 2 * DAY, used: 5 * HOUR }],
        ["", { since: 4 * DAY, used: 1 * DAY }],
      ]),
    },
    {
      id: "assistants.refreshing",
      label: "Pulling to refresh",
      only: "ios",
      note: "Android reads the list again when the screen comes back.",
      run: list(SEVERAL, actions.refresh),
    },
    { heading: "Disconnect" },
    {
      id: "assistants.disconnect",
      label: "Confirmation",
      run: list(SEVERAL, (app, { apps }) => app.dialog("assistants.disconnect", apps[0].id)),
    },
    {
      id: "assistants.disconnecting",
      label: "Disconnecting",
      run: list(SEVERAL, (app, state) => {
        state.leaving = [state.apps[0].id];
      }),
    },
    { id: "assistants.disconnected", label: "Gone from the list", run: list([CHATGPT, GOOGLE]) },
    {
      id: "assistants.disconnect-error",
      label: "Could not disconnect",
      run: list(SEVERAL, (app) => report(app, DISCONNECT_FAILED, { sticky: true })),
    },
    { heading: "QR code reader" },
    {
      id: "assistants.camera-permission",
      label: "Camera permission",
      only: "ios",
      note: "Google's scanner needs no camera permission from the app.",
      run: scanner((app, state) => {
        state.camera = "ask";
        askForCamera(app);
      }),
    },
    {
      id: "assistants.camera-denied",
      label: "Camera not allowed",
      only: "ios",
      note: "The reader stays black, and once it closes its card is gone from the screen.",
      run: scanner((app, state) => {
        state.camera = "denied";
      }),
    },
    {
      id: "assistants.scanner",
      label: "Looking for a code",
      note: "Tap a code to point the camera at it. The Android screen is a stand-in for Google's scanner.",
      run: scanner(),
    },
    {
      id: "assistants.scanned",
      label: "Code found",
      run: scanner((app, state) => {
        state.reading = "ours";
      }),
    },
    {
      id: "assistants.scan-not-ours",
      label: "A code that is not ours",
      note: "iOS keeps the camera open; on Android the scanner has already closed.",
      run: (app) => {
        if (app.ios)
          scanner((_, state) => {
            Object.assign(state, { reading: "other", rejected: true });
          })(app);
        else list([], () => app.toast(NOT_OURS, { sticky: true }))(app);
      },
    },
    {
      id: "assistants.scan-unavailable",
      label: "Reader did not open",
      only: "android",
      note: "iOS does not offer the reader when the phone cannot run it.",
      run: list([], (app) => app.toast(SCAN_UNAVAILABLE, { sticky: true })),
    },
  ];

  const connectStates = [
    { heading: "The request" },
    {
      id: "connect.loading",
      label: "Loading",
      note: "A code read by the phone's own camera opens here too, over Assistentes de IA.",
      run: request("loading"),
    },
    { id: "connect.ready", label: "Waiting for an answer", run: request("ready") },
    {
      id: "connect.granted-one",
      label: "One permission turned on",
      run: request("ready", { granted: ["personal"] }, (app) => scrollTo(app, ".ai-warning")),
    },
    {
      id: "connect.granted-all",
      label: "Every permission turned on",
      run: request("ready", { granted: EVERY_SCOPE }, (app) => scrollTo(app, ".ai-warning")),
    },
    { heading: "Who is asking" },
    {
      id: "connect.mismatch",
      label: "Another site under a known name",
      note: "The site leads because the name is whatever the assistant sent.",
      run: client({ host: "assistente-gratis.example", name: "Claude" }),
    },
    {
      id: "connect.long",
      label: "Long site and name",
      run: client({ host: "assistente.estudos.universidade.example", name: LONG_NAME }),
    },
    {
      id: "connect.device-partial",
      label: "No city",
      run: client({ device: ["Firefox", "Windows"] }),
    },
    { id: "connect.device-unknown", label: "Unknown computer", run: client({ device: [] }) },
    { heading: "Permissions it asks for" },
    ...OFFERS.map(([id, label, scopes]) => ({
      id: `connect.offers-${id}`,
      label,
      run: client({ scopes }),
    })),
    { heading: "Answer" },
    {
      id: "connect.approving",
      label: "Approving",
      run: request("ready", { granted: ["personal"], submission: "approving" }, (app) =>
        scrollTo(app, ".ai-answers"),
      ),
    },
    {
      id: "connect.approve-error",
      label: "Could not approve",
      run: request("ready", { granted: ["personal"] }, (app) => {
        scrollTo(app, ".ai-answers");
        report(app, ANSWER_FAILED.approving, { sticky: true });
      }),
    },
    {
      id: "connect.approved",
      label: "Approved",
      run: request("approved", { granted: ["personal"] }, (app) =>
        connect(app, REQUESTS.claude, ["personal"]),
      ),
    },
    {
      id: "connect.denying",
      label: "Refusing",
      note: "Android shows the same progress for both answers.",
      run: request("ready", { submission: "denying" }, (app) => scrollTo(app, ".ai-answers")),
    },
    {
      id: "connect.deny-error",
      label: "Could not refuse",
      run: request("ready", {}, (app) => {
        scrollTo(app, ".ai-answers");
        report(app, ANSWER_FAILED.denying, { sticky: true });
      }),
    },
    { id: "connect.denied", label: "Refused", run: request("denied") },
    { heading: "Problems" },
    {
      id: "connect.expired",
      label: "Expired or already used",
      note: "The server gives one answer for an old, a used and an unknown code. It can also come after answering.",
      run: request("expired"),
    },
    {
      id: "connect.claimed",
      label: "Scanned by another account",
      run: request("claimed"),
    },
    { id: "connect.limited", label: "Too many attempts", run: request("limited") },
    {
      id: "connect.failed",
      label: "Could not load",
      note: "No connection, a server error and a lapsed session all end here.",
      run: request("failed"),
    },
  ];

  feature("assistants", {
    data: () => ({
      apps: [],
      phase: "loaded",
      leaving: [],
      guide: "claude",
      copied: false,
      copyTimer: null,
      // The iOS camera permission: "ask", "allowed" or "denied".
      camera: "ask",
      // The code in front of the camera: "ours", "other" or null while it looks for one.
      reading: null,
      rejected: false,
      scanTimer: null,
      request: null,
    }),
    screens: {
      assistants: { ios: iosAssistants, android: androidAssistants },
      connect: { ios: iosConnect, android: androidConnect },
    },
    sheets: {
      "assistants.scanner": {
        ios: iosScanner,
        android: androidScanner,
        detent: (app) => (app.ios ? "large" : "full"),
        grabber: false,
        statusBar: "light",
        onClose(app) {
          const state = data(app);
          app.cancel(state.scanTimer);
          Object.assign(state, { reading: null, rejected: false });
        },
      },
    },
    dialogs: {
      "assistants.alert": (app, title) => ({ title }),
      "assistants.disconnect"(app, id) {
        const { name } = data(app).apps.find((connection) => connection.id === id);
        const confirm = {
          label: "Desconectar",
          act: `assistants.disconnect:${id}`,
          role: "destructive",
        };
        const cancel = { label: "Cancelar", role: "cancel" };
        return {
          title: `Desconectar ${name}?`,
          message:
            "Ele deixa de acessar os seus dados do UNES na hora. Pra usar de novo, é só conectar outra vez.",
          style: "sheet",
          className: "ai-dialog",
          buttons: app.ios ? [confirm, cancel] : [cancel, confirm],
        };
      },
    },
    actions,
    outcomes: [
      ["assistants.load-error", "Assistants: the list does not load"],
      ["assistants.disconnect-error", "Assistants: disconnecting fails"],
      ["assistants.scan-not-ours", "Assistants: the QR code is not ours"],
      ["assistants.scan-unavailable", "Assistants: the Android QR reader does not open"],
      ["connect.expired", "Connect request: the code expired"],
      ["connect.claimed", "Connect request: another account scanned it"],
      ["connect.limited", "Connect request: too many attempts"],
      ["connect.error", "Connect request: the server does not answer"],
    ],
    catalog: [
      {
        group: "Account",
        id: "assistants",
        title: "Assistentes de IA",
        icon: "sparkles",
        states: assistantStates,
      },
      {
        group: "Account",
        id: "connect",
        title: "Conectar assistente",
        icon: "log-in",
        states: connectStates,
      },
    ],
  });
})();
