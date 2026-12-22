// Surfaces the phone's own system draws over the app: share sheet, browser, permission prompts,
// biometrics, passkeys and pickers. Any feature can open them:
//   app.sheet("system.share", { title, detail, icon })   app.sheet("system.browser", url)
//   app.sheet("system.passkey", { mode, action })         app.sheet("system.files", action)
//   app.sheet("system.photos", action)                    app.dialog("system.permission", { … })
//   app.sheet("system.biometrics", { reason, action })    app.sheet("system.calendar", event)
// `action` runs, after the surface closes, when the person goes through with it.
(() => {
  const { feature, ui } = window.UNES;
  const { esc, each, sf, md, act } = ui;

  const asOptions = (arg) => (typeof arg === "string" ? { title: arg } : (arg ?? {}));

  const FILES = [
    ["lista-04-calculo-ii.pdf", "2,4 MB · Ontem"],
    ["resumo-ponteiros.pdf", "860 KB · 28 set"],
    ["prova-2025-1.jpg", "1,8 MB · 21 set"],
    ["certificado-minicurso.pdf", "340 KB · 12 set"],
  ];

  const shareIos = (app, arg) => {
    const { title, detail = "uefs.br", icon = "doc.text" } = asOptions(arg);
    const people = ["Camila", "Grupo POO", "Rafael", "Laís"];
    const apps = [
      ["AirDrop", "wifi", "#0a84ff"],
      ["Mensagens", "bubble.left.fill", "#34c759"],
      ["Mail", "envelope.fill", "#0a84ff"],
      ["Notas", "note.text", "#f4b400"],
      ["Mais", "ellipsis", "#8e8e93"],
    ];
    return `<div class="sys-share"><header><i>${sf(icon, 20)}</i><div><strong class="clamp-1">${esc(title)}</strong><small>${esc(detail)}</small></div><button data-act="close" aria-label="Fechar">${sf("xmark", 13, { weight: "bold" })}</button></header>
      <div class="sys-row">${each(people, (name) => `<button data-act="close"><b>${name[0]}</b>${name}</button>`)}</div>
      <div class="sys-row">${each(apps, ([name, symbol, color]) => `<button data-act="close"><i style="background:${color}">${sf(symbol, 24)}</i>${name}</button>`)}</div>
      <div class="sys-list"><button data-act="system.copied">Copiar${sf("doc.on.doc", 17)}</button><button data-act="system.saved">Salvar em Arquivos${sf("folder", 17)}</button></div></div>`;
  };

  const shareAndroid = (app, arg) => {
    const { title, detail = "uefs.br" } = asOptions(arg);
    const apps = [
      ["Mensagens", "Filled.ChatBubble", "#1a73e8"],
      ["Gmail", "Filled.Email", "#d93025"],
      ["Drive", "Filled.Folder", "#188038"],
      ["Mais", "Filled.MoreHoriz", "#5f6368"],
    ];
    return `<div class="sys-share"><header><div><strong class="clamp-1">${esc(title)}</strong><small>${esc(detail)}</small></div><button data-act="system.copied" aria-label="Copiar">${md("Filled.ContentCopy", 20)}</button></header>
      <div class="sys-row">${each(apps, ([name, symbol, color]) => `<button data-act="close"><i style="background:${color}">${md(symbol, 26)}</i>${name}</button>`)}</div></div>`;
  };

  // A stand-in for the web page the app hands over to.
  const browser = (app, arg) => {
    const { title, page } = asOptions(arg);
    const host = title.replace(/^https?:\/\//, "").split("/")[0];
    const body = `<div class="scroll"><div class="sys-page"><i>${app.ios ? sf("globe", 26) : md("Filled.Language", 30)}</i><strong>${esc(page ?? host)}</strong><p>${esc(title)}</p><p>O app entrega a pessoa para esta página fora do UNES.</p></div></div>`;
    return app.ios
      ? `<div class="sys-browser"><header><button data-act="close">${sf("xmark", 15, { weight: "semibold" })}</button><span>${sf("lock.fill", 11)}${esc(host)}</span><button>${sf("square.and.arrow.up", 16)}</button></header>${body}</div>`
      : `<div class="sys-browser"><header><button data-act="close">${md("Filled.Close", 22)}</button><span>${esc(host)}</span><button>${md("Filled.MoreVert", 22)}</button></header>${body}</div>`;
  };

  const passkey = (app, arg) => {
    const { mode = "signin", action, account = app.sample.student.username } = asOptions(arg);
    const create = mode === "create";
    const title = create ? "Criar uma chave de acesso?" : "Usar a chave de acesso?";
    const text = create
      ? `Uma chave de acesso para “${account}” será salva ${app.ios ? "nas Senhas" : "no Gerenciador de senhas"}.`
      : `Entrar em “unes.app” com a chave de acesso salva para “${account}”.`;
    return `<div class="sys-confirm"><i>${app.ios ? sf("person.badge.key", 34) : md("Filled.Key", 34)}</i><strong>${title}</strong><p>${esc(text)}</p><button class="go"${act(`system.confirm:${action ?? ""}`)}>${app.ios ? "Continuar" : create ? "Criar" : "Continuar"}</button><button class="no" data-act="close">${app.ios ? "Agora não" : "Cancelar"}</button></div>`;
  };

  const biometrics = (app, arg) => {
    const { reason = "Confirme que é você", action } = asOptions(arg);
    return app.ios
      ? `<button class="sys-faceid"${act(`system.confirm:${action ?? ""}`)}>${sf("faceid", 58, { weight: "regular" })}<span>Face ID</span></button>`
      : `<div class="sys-confirm"><strong>UNES</strong><p>${esc(reason)}</p><button class="sys-finger"${act(`system.confirm:${action ?? ""}`)} aria-label="Tocar no sensor">${md("Filled.Fingerprint", 52)}</button><button class="no" data-act="close">Cancelar</button></div>`;
  };

  const files = (app, action) => `
    ${ui.sheetBar(app, { title: "Recentes", leading: { icon: app.ios ? "xmark" : "Filled.Close", act: "close", label: "Fechar" } })}
    <div class="scroll"><div class="sys-files">${each(
      FILES,
      ([name, detail]) =>
        `<button${act(`system.pick:${action ?? ""}|${name}`)}><i>${app.ios ? sf(name.endsWith("pdf") ? "doc.text" : "photo", 20) : md(name.endsWith("pdf") ? "Filled.PictureAsPdf" : "Filled.Image", 24)}</i><span><strong>${name}</strong><small>${detail}</small></span></button>`,
    )}</div></div>`;

  const PHOTOS = [
    "#e85d4e,#f4a23c",
    "#1e3a5f,#88d4c1",
    "#3d1b3e,#e85d4e",
    "#0f4d3a,#4aa679",
    "#2d1b4e,#b23a7a",
    "#3b5ea8,#d06aa0",
    "#c94538,#fbd9a8",
    "#3b9eae,#fbd9a8",
    "#7a6ce0,#88d4c1",
  ];
  const photos = (app, action) => `
    ${ui.sheetBar(app, { title: "Fotos", leading: { icon: app.ios ? "xmark" : "Filled.Close", act: "close", label: "Fechar" } })}
    <div class="scroll"><div class="sys-photos">${each(PHOTOS, (colors, index) => `<button aria-label="Foto ${index + 1}"${act(`system.pick:${action ?? ""}|foto-${index + 1}.jpg`)} style="background:linear-gradient(140deg,${colors})"></button>`)}</div></div>`;

  const calendarEvent = (app, arg) => {
    const { title, detail = "" } = asOptions(arg);
    return `${ui.sheetBar(app, { title: "Novo evento", leading: app.ios ? { icon: "xmark", act: "close" } : { icon: "Filled.Close", act: "close" }, trailing: { ...(app.ios ? { icon: "checkmark", filled: true } : { text: "Salvar" }), act: "close" } })}<div class="scroll"><div class="sys-files"><div class="sys-field">${esc(title)}</div><div class="sys-field muted">${esc(detail)}</div></div></div>`;
  };

  feature("system", {
    sheets: {
      "system.share": { ios: shareIos, android: shareAndroid },
      "system.browser": { ios: browser, android: browser, detent: "full", statusBar: "auto" },
      "system.passkey": { ios: passkey, android: passkey },
      "system.biometrics": { ios: biometrics, android: biometrics, grabber: false },
      "system.files": { ios: files, android: files, detent: "large" },
      "system.photos": { ios: photos, android: photos, detent: "large" },
      "system.calendar": { ios: calendarEvent, android: calendarEvent, detent: "large" },
    },
    dialogs: {
      // { title, message, allow, deny, action, denied } — the OS permission prompt. `action` and
      // `denied` are actions; `once` adds the location-style "allow once" choice.
      "system.permission": (app, { title, message, action, denied, once }) => ({
        title,
        message: app.ios ? message : undefined,
        className: "sys-permission",
        buttons: app.ios
          ? [
              ...(once ? [{ label: "Permitir uma vez", act: action }] : []),
              { label: once ? "Permitir durante o uso do app" : "Permitir", act: action },
              { label: "Não permitir", act: denied },
            ]
          : [
              ...(once
                ? [
                    { label: "Durante o uso do app", act: action },
                    { label: "Apenas esta vez", act: action },
                  ]
                : [{ label: "Permitir", act: action }]),
              { label: "Não permitir", act: denied },
            ],
      }),
    },
    actions: {
      copied(app) {
        app.closeSheet();
        app.toast("Copiado");
      },
      saved(app) {
        app.closeSheet();
        app.toast("Salvo em Arquivos");
      },
      confirm(app, action) {
        app.closeSheet();
        if (action) app.run(action);
      },
      // The chosen file's name reaches the action as its argument.
      pick(app, arg) {
        const [action, name] = arg.split("|");
        app.closeSheet();
        if (action) app.run(`${action}:${name}`);
      },
    },
  });
})();
