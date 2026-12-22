// Account: Configurações, Chaves de acesso and Licenças.
// iOS: Features/{Settings,Licenses} · Android: ui/feature/{settings,licenses}
//
// Other features read two of these preferences: app.data.settings.scheduleView ("grid" or "list")
// for Horário and app.data.settings.commuteOnHome for the bus line on Hoje.
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, alpha } = ui;
  const data = (app) => app.data.settings;

  const VERSION = {
    ios: "UNES v1.12.1 · build 1842",
    android: "UNES v12.13.0 · build 2131842",
  };
  const PASSWORD = "ma·nogue!ra·2024";

  // "12 de mar. de 2026"
  const longDate = (date) =>
    new Date(`${date}T12:00`).toLocaleDateString("pt-BR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  // ---------- Pages ----------

  // iOS draws its own large header; the bar's title appears once that header scrolls away.
  function iosPage(app, { title, subtitle, mesh, body, small }) {
    return ui.page(app, {
      className: "set-page",
      background: "var(--surface)",
      back: true,
      title,
      backdrop: `<div class="set-wash ${mesh}">${ui.mesh(mesh, { intensity: 0.5 })}</div>`,
      body: `<header class="set-header fade-up${small ? " small" : ""}" style="--delay:.02s"><h1>${title}</h1><p>${subtitle}</p></header><div class="set-body">${body}</div>`,
    });
  }

  function androidPage(app, { title, subtitle, icon, body }) {
    return ui.page(app, {
      className: "set-page",
      header: `<button class="nav-item set-back" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button>`,
      body: `<header class="set-header fade-up" style="--delay:.04s">${when(icon, icon && `<i>${md(icon, 20)}</i>`)}<h1>${title}</h1><p>${subtitle}</p></header><div class="set-body">${body}</div>`,
    });
  }

  const section = ({ id, title, meta, delay, body }) =>
    `<section class="set-section fade-up" id="set-${id}" style="--delay:${delay}s"><h2>${title}${when(meta, `<small>${meta}</small>`)}</h2><div>${body}</div></section>`;

  // A pill picker. options: [[value, label]]
  const picker = (app, options, selected, action) =>
    `<div class="set-picker" role="tablist">${each(
      options,
      ([value, label]) =>
        `<button role="tab" aria-selected="${value === selected}" data-act="settings.${action}:${value}">${when(app.android && value === selected, md("Filled.Check", 18))}${label}</button>`,
    )}</div>`;

  // The icon, title and subtitle that lead a card.
  const cardHead = (glyph, tint, title, subtitle) =>
    `<header class="set-card-head"><i class="set-tile" style="--tint:${tint}">${glyph}</i><span><strong>${title}</strong>${when(subtitle, `<small>${subtitle}</small>`)}</span></header>`;

  // Android's switch shows a check on its thumb.
  const androidSwitch = (on, action, label) =>
    `<button class="switch set-switch" role="switch" aria-checked="${on}" aria-label="${label}" data-act="${action}"><i>${when(on, md("Filled.Check", 16))}</i></button>`;

  function toggleRow(app, { glyph, tint, label, hint, on, action }) {
    const control = app.ios
      ? ui.toggle(app, on, action, { label })
      : androidSwitch(on, action, label);
    return `<div class="set-row"><i class="set-tile" style="--tint:${tint}">${glyph}</i><span><strong>${label}</strong><small>${hint}</small></span>${control}</div>`;
  }

  // ---------- Credentials ----------

  // Without a profile yet, iOS falls back to a word and Android to nothing.
  function identity(app) {
    const { student } = app.sample;
    if (data(app).profileLoaded)
      return {
        name: student.name,
        initial: student.name[0] ?? "",
        detail: app.ios ? student.email : `Conta acadêmica ${student.campus}`,
      };
    return app.ios
      ? { name: "Estudante", initial: "E" }
      : { name: "", initial: "?", detail: "Conta acadêmica UEFS" };
  }

  function credentialRow(app, { id, label, value, canCopy }) {
    const copied = data(app).copied === id;
    const glyph = app.ios
      ? copied
        ? `${sf("checkmark", 11, { weight: "semibold" })}copiado`
        : sf("doc.on.doc", 12.5)
      : md(copied ? "Filled.Check" : "Filled.ContentCopy", 18);
    return `<div class="set-field"><small>${label}</small><b class="set-line">${esc(value)}</b><button class="${copied ? "copied" : ""}" data-act="settings.copy:${id}" aria-label="${copied ? "Copiado" : "Copiar"}"${canCopy ? "" : " disabled"}>${glyph}</button></div>`;
  }

  function credentialRows(app) {
    const { credentials, revealed } = data(app);
    const { username, password } = credentials ?? {};
    const missing = app.ios ? "—" : "";
    // iOS masks as many characters as there are; Android never gives the length away.
    const masked = app.ios ? (password ? "•".repeat(password.length) : missing) : "•".repeat(8);
    return `<div class="set-fields">${credentialRow(app, { id: "username", label: "Usuário", value: username ?? missing, canCopy: Boolean(username) })}${credentialRow(
      app,
      {
        id: "password",
        label: "Senha",
        value: revealed ? (password ?? missing) : masked,
        canCopy: revealed && Boolean(password),
      },
    )}</div>`;
  }

  function iosHero(app) {
    const { revealed, credentials } = data(app);
    const { name, initial, detail } = identity(app);
    return `<article class="set-hero scale-in" style="--delay:.1s">${ui.mesh("cool")}<i class="veil"></i>
      <header>${ui.liveDot()}<b>Credenciais</b><small>${revealed ? "visível · oculta em 30s" : "criptografada · Face ID"}</small></header>
      <div class="set-identity"><i>${initial}</i><span><strong class="set-line">${esc(name)}</strong>${when(detail, `<small class="set-line">${esc(detail)}</small>`)}</span>
        <button class="press${revealed ? " on" : ""}" data-act="settings.reveal"${credentials?.password ? "" : " disabled"}>${sf(revealed ? "eye.slash" : "eye", 12, { weight: "semibold" })}${revealed ? "Ocultar" : "Ver"}</button></div>
      ${credentialRows(app)}</article>`;
  }

  // The colors of the vault's mesh, MelonVaultColors.
  const VAULT_MESH = ["#1f7a5e", "#2f9e6e", "#1b5c6e"];

  function androidVault(app) {
    const { revealed, keys } = data(app);
    const { name, initial, detail } = identity(app);
    const active = `${keys.length} ${keys.length === 1 ? "ativa" : "ativas"}`;
    return `<article class="set-hero fade-up" style="--delay:.12s">${ui.mesh(VAULT_MESH)}<i class="veil"></i>
      <header><b><i></i>Credenciais</b><small>${md("Filled.Fingerprint", 16)}criptografada · biometria</small></header>
      <div class="set-identity"><i>${initial}</i><span><strong class="set-line">${esc(name)}</strong><small class="set-line">${esc(detail)}</small></span>
        <button data-act="settings.reveal">${md(revealed ? "Filled.VisibilityOff" : "Filled.Visibility", 17)}${revealed ? "Ocultar" : "Ver"}</button></div>
      ${credentialRows(app)}
      <button class="set-vault-keys" data-act="go:settings.passkeys"><i>${md("Filled.Key", 20)}</i><span><strong>Chaves de acesso</strong><small>Entre sem senha, com biometria</small></span>${when(keys.length, `<b>${active}</b>`)}${md("Filled.KeyboardArrowRight", 20)}</button></article>`;
  }

  // ---------- Appearance ----------

  const THEMES = [
    ["light", "Claro"],
    ["system", "Sistema"],
    ["dark", "Escuro"],
  ];

  // The app icons, drawn in place: only iOS's Aurora ships as an image.
  const LETTER_U = "M286 246h146v300a80 80 0 0 0 160 0V246h146v300a226 226 0 0 1-452 0Z";
  const iconArt = {
    aurora: () => `<img src="assets/icon-aurora.png" alt="">`,
    ocean: () =>
      `<span class="ocean"><svg viewBox="0 0 1024 1024" aria-hidden="true"><path fill="#fff" d="${LETTER_U}"/></svg></span>`,
    stripped: (id) => {
      const stripes = ["d0", "d4", "d1", "d2", "d3"];
      return `<span class="stripped"><svg viewBox="0 0 1024 1024" aria-hidden="true"><clipPath id="${id}"><path d="${LETTER_U}"/></clipPath><g clip-path="url(#${id})">${stripes.map((color, index) => `<rect x="${286 + index * 90.4}" y="200" width="92" height="640" fill="var(--${color})"/>`).join("")}</g></svg></span>`;
    },
  };
  // Android's launcher icon: ic_launcher_foreground over its night ground.
  const LAUNCHER_DOTS = ["coral", "amber", "magenta", "violet"];
  const launcherArt = `<span class="launcher"><svg viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(51.2 51.2) scale(.9)"><path fill="var(--paper)" d="M317 174v257a195 195 0 0 0 390 0V174a8 8 0 0 0-8-8H597v265a85 85 0 0 1-170 0V166H325a8 8 0 0 0-8 8Z"/>${LAUNCHER_DOTS.map((color, index) => `<circle cx="${268.5 + index * 162.7}" cy="797.5" r="61.4" fill="var(--${color})"/>`).join("")}</g></svg></span>`;
  const AURORA = ["aurora", "Aurora"];
  const APP_ICONS = {
    ios: [AURORA, ["ocean", "Oceano"], ["stripped", "Listras"]],
    android: [AURORA],
  };

  // Clip paths need an id of their own per phone and place, as the Map shows many phones at once.
  const appIcon = (app, icon, place) =>
    `<i class="set-icon ${place}">${app.android ? launcherArt : iconArt[icon](`${app.uid}-${icon}-${place}`)}</i>`;

  function appIconCard(app) {
    const { appIcon: selected } = data(app);
    const check = app.ios ? sf("checkmark", 9, { weight: "bold" }) : md("Filled.Check", 11);
    return `<div class="set-card set-icons"><header class="set-card-head">${appIcon(app, selected, "small")}<span><strong>Ícone do app</strong><small>como o UNES aparece na tela inicial</small></span></header>
      <div class="hscroll">${each(APP_ICONS[app.platform], ([id, label]) => `<button aria-pressed="${id === selected}" data-act="settings.icon:${id}"><span>${appIcon(app, id, "large")}${when(id === selected, `<b>${check}</b>`)}</span>${label}</button>`)}</div></div>`;
  }

  // The two schedules at a squint.
  const GRID_BLOCKS = [0.9, 0, 0.5, 0, 0.7, 0, 0.8, 0.45, 0, 0.6, 0.55, 0, 0.9, 0.5, 0];
  const gridThumb = `<span class="grid">${each(GRID_BLOCKS, (opacity) => `<i${opacity ? ` style="background:${alpha("var(--accent)", opacity)}"` : ""}></i>`)}</span>`;
  const listThumb = `<span class="list">${each([0.9, 0.65, 0.45], (opacity) => `<b><i></i><i style="background:${alpha("var(--accent)", opacity)}"></i></b>`)}</span>`;

  function iosScheduleCard(app) {
    const { scheduleView } = data(app);
    const thumb = (value, art) =>
      `<button class="press" aria-pressed="${value === scheduleView}" data-act="settings.schedule:${value}" aria-label="${value === "grid" ? "Grade semanal" : "Lista diária"}">${art}</button>`;
    return `<div class="set-card set-schedule"><strong>Horário</strong><small>${scheduleView === "grid" ? "Abre a semana inteira em grade" : "Abre o dia atual em lista"}</small>
      <div class="set-thumbs">${thumb("grid", gridThumb)}${thumb("list", listThumb)}</div>${picker(
        app,
        [
          ["grid", "Grade semanal"],
          ["list", "Lista diária"],
        ],
        scheduleView,
        "schedule",
      )}</div>`;
  }

  const commuteCard = (app) =>
    when(
      app.flags.commute,
      `<div class="set-card flush">${toggleRow(app, {
        glyph: app.ios ? sf("bus", 14) : md("Filled.DirectionsBus", 21),
        tint: app.ios ? "var(--coral)" : "var(--p-coral)",
        label: "Meu trajeto em Hoje",
        hint: "Desligue se não vai de ônibus; continua em Eu",
        on: data(app).commuteOnHome,
        action: "settings.commute",
      })}</div>`,
    );

  const iosAppearance = (app) =>
    `<div class="set-card">${cardHead(sf("paintpalette", 15), "var(--accent)", "Tema")}${picker(app, THEMES, app.theme, "theme")}</div>${appIconCard(app)}${iosScheduleCard(app)}${commuteCard(app)}`;

  function androidAppearance(app) {
    const { scheduleView } = data(app);
    return `<div class="set-card">${cardHead(md("Filled.Palette", 21), "var(--status-warn)", "Tema", "Como o UNES se adapta ao sistema")}${picker(app, THEMES, app.theme, "theme")}<hr>
      ${cardHead(md("Filled.CalendarViewWeek", 21), "var(--p-teal)", "Visão do horário", scheduleView === "grid" ? "A semana inteira em colunas de hora" : "Um dia por vez, em linha do tempo")}${picker(
        app,
        [
          ["grid", "Grade da semana"],
          ["list", "Lista do dia"],
        ],
        scheduleView,
        "schedule",
      )}</div>${appIconCard(app)}${commuteCard(app)}`;
  }

  // ---------- Grade privacy ----------

  const PRIVACY = [
    ["value", "Valor"],
    ["summary", "Resumo"],
    ["discreet", "Discreto"],
  ];
  const IOS_PREVIEW = {
    value: "Cálculo Diferencial B2 · 8,5",
    summary: "nova nota em Cálc. Diferencial B2",
    discreet: "uma nota foi publicada",
  };
  const ANDROID_PREVIEW = {
    value: ["Cálc. Diferencial B2", "Nova nota lançada — você tirou 8,5"],
    summary: ["Nova nota publicada", "em Cálc. Diferencial B2"],
    discreet: ["UNES", "Você tem uma nova notificação"],
  };

  function iosPrivacy(app) {
    const { privacy } = data(app);
    const date = app.now.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    return `<div class="set-lock">${ui.mesh("rose", { intensity: 0.35 })}<i class="veil"></i><time>${date}<b>9:41</b></time>
      <div><i>U</i><span><header><b>UNES</b><small>Agora</small></header><p class="set-line">${IOS_PREVIEW[privacy]}</p></span></div></div>
      <div class="set-card">${cardHead(sf("checkmark.shield", 15), "var(--coral)", "Privacidade das notas", "o que aparece nas notificações")}${picker(app, PRIVACY, privacy, "privacy")}</div>`;
  }

  function androidPrivacy(app) {
    const { privacy } = data(app);
    const [title, text] = ANDROID_PREVIEW[privacy];
    const clock = app.now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    return `<div class="set-lock"><header>Tela de bloqueio · agora<b>${clock}</b></header>
      <div><i>U</i><span><header><b>UNES</b><i></i><small>agora</small></header><strong class="set-line">${title}</strong><p class="set-line">${text}</p></span></div></div>
      <div class="set-card">${cardHead(md("Filled.Shield", 21), "var(--p-coral)", "Privacidade das notas", "O que aparece nas notificações")}${picker(app, PRIVACY, privacy, "privacy")}</div>`;
  }

  // ---------- Notifications ----------

  // [id, label, hint, SF Symbol, iOS tint, Material icon, Android tint]
  const NOTIFICATIONS = [
    {
      title: "Mensagens",
      rows: [
        [
          "broadcast",
          "Broadcasts",
          "Avisos da universidade",
          "megaphone",
          "var(--tangerine)",
          "Filled.Campaign",
          "var(--p-coral)",
        ],
        [
          "messageClass",
          "Da turma",
          "Mensagens enviadas à classe",
          "person.2",
          "var(--set-cyan)",
          "Filled.Groups",
          "var(--p-jade)",
        ],
        [
          "messageDirect",
          "Diretas",
          "Professor ou secretaria",
          "envelope",
          "var(--set-violet)",
          "Filled.Mail",
          "var(--p-violet)",
        ],
      ],
    },
    {
      title: "Notas",
      rows: [
        [
          "gradePosted",
          "Publicada",
          "Uma nota nova apareceu",
          "sparkle",
          "var(--coral)",
          "Filled.AutoAwesome",
          "var(--p-coral)",
        ],
        [
          "gradeChanged",
          "Alterada",
          "O valor foi corrigido",
          "pencil",
          "var(--dr2)",
          "Filled.Edit",
          "var(--p-magenta)",
        ],
        [
          "gradeDate",
          "Data alterada",
          "Prazo da avaliação mudou",
          "calendar",
          "var(--set-violet)",
          "Filled.Event",
          "var(--p-violet)",
        ],
      ],
    },
    {
      title: "Aulas",
      rows: [
        [
          "classLocation",
          "Sala alterada",
          "Mudança de localização",
          "mappin.and.ellipse",
          "var(--set-cyan)",
          "Filled.LocationOn",
          "var(--p-jade)",
        ],
        [
          "classMaterial",
          "Material publicado",
          "Slides, enunciados, listas",
          "book",
          "var(--tangerine)",
          "Filled.MenuBook",
          "var(--status-warn)",
        ],
        [
          "classSubject",
          "Assunto da aula",
          "O tópico previsto mudou",
          "tag",
          "var(--coral)",
          "Filled.Sell",
          "var(--p-coral)",
        ],
      ],
    },
  ];

  const activeCount = (app) => Object.values(data(app).notify).filter(Boolean).length;

  function notifications(app) {
    const { notify, reminders } = data(app);
    const group = ({ title, rows }) => {
      const active = rows.filter(([id]) => notify[id]).length;
      return `<div class="set-card flush set-group"><header><strong>${title}</strong><small class="${active === rows.length ? "all" : ""}">${active}/${rows.length} ativas</small></header>${each(
        rows,
        ([id, label, hint, symbol, iosTint, icon, androidTint]) =>
          toggleRow(app, {
            glyph: app.ios ? sf(symbol, 14) : md(icon, 21),
            tint: app.ios ? iosTint : androidTint,
            label,
            hint,
            on: notify[id],
            action: `settings.notify:${id}`,
          }),
      )}</div>`;
    };
    const reminder = `<div class="set-card flush">${toggleRow(app, {
      glyph: app.ios ? sf("alarm", 14) : md("Filled.Alarm", 21),
      tint: app.ios ? "var(--set-violet)" : "var(--p-violet)",
      label: "Lembrete de avaliação",
      hint: "Às 20h da véspera, neste aparelho",
      on: reminders,
      action: "settings.reminders",
    })}</div>`;
    return each(NOTIFICATIONS, group) + when(app.flags.evaluation_reminders, reminder);
  }

  // ---------- Configurações ----------

  const SUBTITLE = "Suas credenciais, privacidade e o que te interrompe durante o dia.";
  const settingsFooter = (app, delay) =>
    `<footer class="set-footer fade-up" style="--delay:${delay}s"><p>${VERSION[app.platform]}</p><p>sinc. e cadência no servidor · o cliente só escuta</p></footer>`;

  const iosSettings = (app) =>
    iosPage(app, {
      title: "Configurações",
      subtitle: SUBTITLE,
      mesh: "cool",
      body: `${iosHero(app)}
        ${section({ id: "security", title: "Segurança", delay: 0.16, body: `<button class="set-card set-link press" data-act="go:settings.passkeys"><i class="set-tile" style="--tint:var(--success)">${sf("key.fill", 15)}</i><span><strong>Chaves de acesso</strong><small>Entre sem senha com o Face ID</small></span>${sf("chevron.right", 13, { weight: "semibold" })}</button>` })}
        ${section({ id: "appearance", title: "Aparência", delay: 0.2, body: iosAppearance(app) })}
        ${section({ id: "grades", title: "Notas", meta: "privacidade", delay: 0.28, body: iosPrivacy(app) })}
        ${section({ id: "notifications", title: "Notificações", meta: `${activeCount(app)}/9 ativas`, delay: 0.36, body: notifications(app) })}
        ${settingsFooter(app, 0.44)}`,
    });

  const androidSettings = (app) =>
    androidPage(app, {
      title: "Configurações",
      subtitle: SUBTITLE,
      body: `${androidVault(app)}
        ${section({ id: "appearance", title: "Aparência", delay: 0.2, body: androidAppearance(app) })}
        ${section({ id: "grades", title: "Notas", meta: "privacidade", delay: 0.26, body: androidPrivacy(app) })}
        ${section({ id: "notifications", title: "Notificações", meta: `${activeCount(app)}/9 ativas`, delay: 0.32, body: notifications(app) })}
        ${settingsFooter(app, 0.4)}`,
    });

  // ---------- Passkeys: list ----------

  const keyName = (key) => key.name ?? "Chave de acesso";
  const findKey = (app, id) => data(app).keys.find((key) => key.id === id);

  function keyTile(app, synced, size, radius) {
    const glyph = app.ios
      ? sf(synced ? "key.icloud.fill" : "key.fill", size * 0.5, { weight: "semibold" })
      : md(synced ? "Filled.Smartphone" : "Filled.VpnKey", size * 0.52);
    const tint = app.ios
      ? `var(--${synced ? "violet" : "tangerine"})`
      : `var(--p-${synced ? "violet" : "orange"})`;
    return `<i class="set-key-tile" style="--tint:${tint};--size:${size}px;border-radius:${radius}px">${glyph}</i>`;
  }

  const SYNC_LABEL = {
    ios: ["Somente neste dispositivo", "iCloud Keychain"],
    android: ["Só neste aparelho", "Senhas do Google"],
  };
  const syncLabel = (app, synced) => SYNC_LABEL[app.platform][Number(synced)];

  const androidSyncLine = (app, { synced, created }, withDate) =>
    `<small class="set-sync${synced ? " synced" : ""}">${md(synced ? "Filled.CloudDone" : "Filled.Lock", 14)}<span>${syncLabel(app, synced)}</span>${when(withDate, `<em>·</em><span>${longDate(created)}</span>`)}</small>`;

  function keyRow(app, key) {
    const isNew = key.id === data(app).newKey;
    const detail = app.ios
      ? `<small class="set-sync">${sf(key.synced ? "icloud" : "key", 11)}<span>${syncLabel(app, key.synced)}</span><em>·</em><span>${longDate(key.created)}</span></small>`
      : androidSyncLine(app, key, true);
    const mark = app.ios
      ? sf(isNew ? "checkmark.circle.fill" : "chevron.forward", isNew ? 16 : 13, {
          weight: "semibold",
          color: isNew ? "var(--success)" : undefined,
        })
      : md("Filled.KeyboardArrowRight", 22);
    return `<button class="set-key${isNew ? " new" : ""}" data-key="${key.id}" data-act="settings.openKey:${key.id}">${keyTile(app, key.synced, app.ios ? 38 : 40, app.ios ? 10 : 12)}<span><strong class="set-line">${esc(keyName(key))}</strong>${detail}</span>${mark}</button>`;
  }

  const emptyKeys = (app) =>
    `<div class="set-keys-empty"><i>${app.ios ? sf("key.fill", 26) : md("Filled.Key", 30)}</i><strong>Nenhuma chave de acesso</strong><p>${
      app.ios
        ? "Crie uma chave para entrar com o Face ID, sem digitar sua senha."
        : "Crie uma chave para entrar no UNES com a biometria, sem digitar a senha."
    }</p></div>`;

  // iOS has no error of its own: a list that fails to load looks like an empty one.
  function keyList(app) {
    const { keys, keysPhase } = data(app);
    if (keysPhase === "loading")
      return when(
        app.android,
        `<div class="set-keys-status">${ui.spinner(28, { color: "var(--primary)", width: 2.5 })}</div>`,
      );
    if (keysPhase === "error" && app.android)
      return `<div class="set-keys-status"><p>Não foi possível carregar suas chaves.</p><button data-act="settings.loadKeys">Tentar de novo</button></div>`;
    if (keysPhase === "error" || !keys.length) return emptyKeys(app);
    return each(keys, (key) => keyRow(app, key));
  }

  function passkeys(app) {
    const add = `<button class="set-add-key fade-up${app.ios ? " press" : ""}" style="--delay:${app.ios ? 0.18 : 0.14}s" data-act="settings.addKey">${app.ios ? sf("plus", 15, { weight: "bold" }) : md("Filled.Add", 21)}Adicionar chave de acesso</button>`;
    const footnote = `<p class="set-footnote fade-up" style="--delay:${app.ios ? 0.26 : 0.2}s">${app.ios ? sf("checkmark.shield", 15) : md("Filled.VerifiedUser", 19)}<span>${
      app.ios
        ? "Chaves de acesso são à prova de phishing e nunca deixam seus dispositivos."
        : "Chaves de acesso são à prova de phishing e nunca saem dos seus aparelhos. As sincronizadas ficam protegidas na sua Conta Google."
    }</span></p>`;
    const body = `<div class="set-keys fade-up" style="--delay:${app.ios ? 0.1 : 0.08}s">${keyList(app)}</div>${add}${footnote}`;
    return app.ios
      ? iosPage(app, {
          title: "Chaves de acesso",
          subtitle:
            "Entre no UNES sem digitar senha — o Face ID ou Touch ID deste dispositivo confirma que é você.",
          mesh: "cool",
          small: true,
          body,
        })
      : androidPage(app, {
          title: "Chaves de acesso",
          subtitle:
            "Entre no UNES sem digitar senha — a biometria deste aparelho confirma que é você.",
          icon: "Filled.Key",
          body,
        });
  }

  // ---------- Passkeys: add ----------

  const systemSheetOpen = (app) => app.sheetStack.some(({ name }) => name === "system.passkey");

  // Closing the system sheet without an answer cancels, which returns to the choice.
  function addingKey(app) {
    const { phase } = data(app).add;
    return phase === "requesting" || phase === "verifying" || systemSheetOpen(app);
  }

  const TARGETS = [
    {
      id: "device",
      synced: true,
      title: "Este dispositivo",
      ios: "Face ID · iCloud Keychain",
      android: "Biometria · Senhas do Google",
    },
    {
      id: "securityKey",
      synced: false,
      title: "Chave de segurança física",
      ios: "YubiKey ou NFC · somente neste dispositivo",
      android: "USB ou NFC · só neste aparelho",
    },
  ];

  function targetCards(app) {
    const { target } = data(app).add;
    return `<div class="set-targets" role="radiogroup">${each(
      TARGETS,
      ({ id, synced, title, ...hint }) => {
        const tile = app.ios
          ? `<i class="set-key-tile" style="--tint:var(--${synced ? "violet" : "tangerine"});--size:36px;border-radius:10px">${sf(synced ? "iphone" : "key.fill", 17, { weight: "semibold" })}</i>`
          : keyTile(app, synced, 36, 10);
        const check = app.ios ? sf("checkmark", 11, { weight: "bold" }) : md("Filled.Check", 14);
        return `<button role="radio" aria-checked="${id === target}" data-act="settings.target:${id}">${tile}<span><strong>${title}</strong><small class="set-line">${hint[app.platform]}</small></span><u>${when(id === target, check)}</u></button>`;
      },
    )}</div>`;
  }

  const addDone = (app) =>
    `<div class="set-added"><i>${app.ios ? sf("checkmark", 36, { weight: "bold" }) : md("Filled.Check", 42)}</i><strong>Chave de acesso criada</strong><p>Já pode entrar sem senha</p></div>`;

  function iosAddKey(app) {
    const { phase, error } = data(app).add;
    const { student } = app.sample;
    const creating = addingKey(app);
    const account = `<div class="set-account"><i>${student.name[0] ?? ""}</i><strong class="set-line">${esc(student.name)}</strong>${sf("key.fill", 17, { color: "var(--accent)" })}</div>`;
    const choose = `<h2>Criar chave de acesso</h2><p>Escolha onde salvar. Uma chave de acesso substitui sua senha ao entrar.</p>${targetCards(app)}
      ${when(error, `<p class="set-error" role="alert">${error}</p>`)}
      <button class="set-continue press" data-act="settings.createKey"${creating ? " disabled" : ""}>${creating ? ui.activity(app, 20, "#fff") : "Continuar"}</button>
      <button class="set-cancel" data-act="close">Cancelar</button>`;
    return `<div class="set-sheet">${account}${phase === "success" ? addDone(app) : choose}</div>`;
  }

  function androidAddKey(app) {
    if (data(app).add.phase === "success") return `<div class="set-sheet">${addDone(app)}</div>`;
    if (addingKey(app))
      return `<div class="set-sheet"><div class="set-confirming"><i>${md("Filled.Fingerprint", 50)}</i><strong>Confirme no seu aparelho</strong><p>Siga as instruções do sistema</p></div></div>`;
    return `<div class="set-sheet"><h2>Criar chave de acesso</h2><p>Escolha onde salvar. Depois é só usar a chave para entrar sem senha.</p>${targetCards(app)}
      <button class="set-continue" data-act="settings.createKey">Continuar</button><button class="set-cancel" data-act="close">Cancelar</button></div>`;
  }

  // ---------- Passkeys: detail ----------

  const renameInput = (app) =>
    `<input type="text" autocomplete="off" aria-label="Nome da chave" placeholder="${app.ios ? "Nome da chave" : ""}" value="${esc(data(app).detail.name)}" data-bind="settings.detail.name" data-submit="settings.saveName">`;

  function iosKeyDetail(app, id) {
    const key = findKey(app, id);
    if (!key) return "";
    const { editing, busy, error } = data(app).detail;
    const identityBlock = `<h2>${esc(keyName(key))}</h2><p class="set-key-sync${key.synced ? " synced" : ""}">${sf(key.synced ? "icloud" : "lock.shield", 12, { weight: "semibold" })}${key.synced ? "Sincronizada via iCloud Keychain" : "Somente neste dispositivo"}</p>
      <dl><div><dt>Sincronização</dt><dd>${syncLabel(app, key.synced)}</dd></div><div><dt>Criada em</dt><dd>${longDate(key.created)}</dd></div></dl>
      ${when(error, `<p class="set-error" role="alert">${error}</p>`)}
      <footer class="${busy ? "busy" : ""}"><button class="press" data-act="settings.rename"${busy ? " disabled" : ""}>${sf("pencil", 15, { weight: "semibold" })}Renomear</button><button class="danger press" data-act="dialog:settings.deleteKey:${id}"${busy ? " disabled" : ""}>${sf("trash", 15, { weight: "semibold" })}Excluir</button></footer>`;
    const rename = `${renameInput(app)}<footer class="rename"><button class="press" data-act="settings.cancelRename">Cancelar</button><button class="save press" data-act="settings.saveName">Salvar</button></footer>`;
    return `<div class="set-sheet set-detail">${keyTile(app, key.synced, 62, 16)}${editing ? rename : identityBlock}</div>`;
  }

  function androidKeyDetail(app, id) {
    const key = findKey(app, id);
    if (!key) return "";
    const { editing, saving } = data(app).detail;
    if (editing)
      return `<div class="set-sheet set-detail">${keyTile(app, key.synced, 64, 18)}<div class="set-rename">${renameInput(app)}<button data-act="settings.saveName"${saving ? " disabled" : ""}>${saving ? ui.spinner(18) : "Salvar"}</button></div></div>`;
    return `<div class="set-sheet set-detail">${keyTile(app, key.synced, 64, 18)}<h2 class="clamp-2">${esc(keyName(key))}</h2>${androidSyncLine(app, key, false)}
      <dl><div>${md("Filled.Schedule", 18)}<dt>Criada em</dt><dd>${longDate(key.created)}</dd></div><div>${md(key.synced ? "Filled.CloudDone" : "Filled.Lock", 18)}<dt>Sincronização</dt><dd>${syncLabel(app, key.synced)}</dd></div></dl>
      <footer><button data-act="settings.rename">${md("Filled.Edit", 19)}Renomear</button><button class="danger" data-act="dialog:settings.deleteKey:${id}">${md("Filled.Delete", 19)}Excluir</button></footer></div>`;
  }

  function deleteDialog(app, id) {
    const key = findKey(app, id);
    if (app.ios)
      return {
        title: "Excluir chave de acesso?",
        message: `Você não poderá mais usar esta chave para entrar. ${key.synced ? "Ela será removida de todos os seus dispositivos via iCloud." : "Certifique-se de ter outra forma de acesso."}`,
        buttons: [
          { label: "Cancelar", role: "cancel", act: "dismiss" },
          { label: "Excluir", role: "destructive", act: `settings.deleteKey:${id}` },
        ],
      };
    const { deleting } = data(app).detail;
    return {
      className: `set-dialog${deleting ? " deleting" : ""}`,
      buttons: [],
      html: `<i>${md("Filled.Delete", 24)}</i><strong>Excluir “${esc(keyName(key))}”?</strong><p>Você não poderá mais usar esta chave para entrar. ${key.synced ? "Ela será removida dos aparelhos conectados à sua Conta Google." : "Confira se você tem outra forma de acesso."}</p>
        <div><button data-act="dismiss"${deleting ? " disabled" : ""}>Cancelar</button><button class="danger" data-stay data-act="settings.deleteKey:${id}"${deleting ? " disabled" : ""}>${deleting ? ui.spinner(18) : "Excluir"}</button></div>`,
    };
  }

  // ---------- Licences: catalog ----------

  const FAMILIES = {
    ios: {
      MIT: { blurb: "Permissiva · atribuição · sem garantia", tint: "var(--tangerine)" },
      "Apache-2.0": { blurb: "Permissiva · concessão de patentes", tint: "var(--set-cyan)" },
    },
    android: {
      "Apache-2.0": { blurb: "permissiva · patentes · atribuição", tint: "var(--p-jade)" },
      MIT: { blurb: "permissiva · atribuição · sem garantia", tint: "var(--primary)" },
      "BSD-3-Clause": { blurb: "permissiva · atribuição · sem endosso", tint: "var(--plum)" },
      Outras: { blurb: "licença declarada", tint: "var(--plum)" },
    },
  };
  const LICENSE_TEXT = {
    MIT: "https://opensource.org/license/mit",
    "Apache-2.0": "https://www.apache.org/licenses/LICENSE-2.0",
    "BSD-3-Clause": "https://opensource.org/licenses/BSD-3-Clause",
  };

  const swiftPackage = (name, version, category, repo, extra) => ({
    id: name,
    name,
    version,
    category,
    author: "Point-Free, Inc.",
    license: "MIT",
    repo: `github.com/${repo ?? `pointfreeco/${name}`}`,
    ...extra,
  });
  const APPLE = { author: "Apple & projeto Swift", license: "Apache-2.0" };
  const IOS_PACKAGES = [
    swiftPackage("swift-composable-architecture", "1.26.2", "Arquitetura"),
    swiftPackage("GRDB.swift", "7.12.1", "Banco de dados", "groue/GRDB.swift", {
      author: "Gwendal Roué",
    }),
    swiftPackage("combine-schedulers", "1.2.2", "Concorrência"),
    swiftPackage("swift-case-paths", "1.10.0", "Arquitetura"),
    swiftPackage("swift-clocks", "1.1.1", "Concorrência"),
    swiftPackage("swift-concurrency-extras", "1.4.3", "Concorrência"),
    swiftPackage("swift-custom-dump", "1.7.3", "Diagnóstico"),
    swiftPackage("swift-dependencies", "1.17.2", "Arquitetura"),
    swiftPackage("swift-identified-collections", "1.1.1", "Estruturas de dados"),
    swiftPackage("swift-navigation", "2.11.2", "Navegação"),
    swiftPackage("swift-perception", "2.0.12", "Arquitetura"),
    swiftPackage("swift-sharing", "2.10.1", "Arquitetura"),
    swiftPackage("swift-issue-reporting", "2.1.2", "Diagnóstico"),
    swiftPackage(
      "swift-collections",
      "1.7.7",
      "Estruturas de dados",
      "apple/swift-collections",
      APPLE,
    ),
    swiftPackage("swift-syntax", "604.0.0", "Macros", "swiftlang/swift-syntax", APPLE),
  ];

  // A sample of what the build writes to artifacts.json, which lists every library shipped.
  const mavenPackage = ([group, name, version, repo, license = "Apache-2.0"]) => ({
    id: `${group}:${name}`,
    name,
    version,
    author: group,
    license,
    repo,
  });
  const ANDROIDX = "cs.android.com/androidx/platform/frameworks/support";
  const ANDROID_PACKAGES = [
    ["androidx.compose.ui", "ui", "1.13.1", ANDROIDX],
    ["androidx.compose.material3", "material3", "1.5.0", ANDROIDX],
    ["androidx.room3", "room3-runtime", "3.0.3", ANDROIDX],
    ["androidx.credentials", "credentials", "1.6.0", ANDROIDX],
    ["androidx.glance", "glance-appwidget", "1.2.0", ANDROIDX],
    ["com.squareup.okhttp3", "okhttp", "5.5.1", "github.com/square/okhttp"],
    ["com.google.dagger", "hilt-android", "2.61", "github.com/google/dagger"],
    ["com.google.code.gson", "gson", "2.13.2", "github.com/google/gson"],
    ["com.jakewharton.timber", "timber", "5.0.1", "github.com/JakeWharton/timber"],
    ["io.coil-kt.coil3", "coil-compose", "3.6.3", "github.com/coil-kt/coil"],
    ["io.ktor", "ktor-client-core", "3.6.2", "github.com/ktorio/ktor"],
    ["co.touchlab", "kermit", "2.2.0", "github.com/touchlab/Kermit"],
    [
      "org.jetbrains.kotlinx",
      "kotlinx-coroutines-core",
      "1.11.0",
      "github.com/Kotlin/kotlinx.coroutines",
    ],
    [
      "org.jetbrains.kotlinx",
      "kotlinx-serialization-json",
      "1.13.0",
      "github.com/Kotlin/kotlinx.serialization",
    ],
    ["com.posthog", "posthog-android", "4.2.3", "github.com/PostHog/posthog-android", "MIT"],
    ["org.slf4j", "slf4j-api", "2.0.20", "github.com/qos-ch/slf4j", "MIT"],
    [
      "com.google.protobuf",
      "protobuf-javalite",
      "4.33.2",
      "github.com/protocolbuffers/protobuf",
      "BSD-3-Clause",
    ],
    ["com.google.android.gms", "play-services-basement", "18.10.0", null, "Outras"],
  ].map(mavenPackage);

  const packagesOf = (app) => (app.ios ? IOS_PACKAGES : ANDROID_PACKAGES);
  const familyOf = (app, license) => FAMILIES[app.platform][license];

  // [license, how many packages], largest first.
  function breakdown(app) {
    const counts = new Map();
    for (const { license } of packagesOf(app)) counts.set(license, (counts.get(license) ?? 0) + 1);
    return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  }

  function licenseGroups(app) {
    const { query, family } = data(app).licenses;
    const normalize = (text) =>
      text
        .normalize("NFD")
        .replaceAll(/\p{Diacritic}/gu, "")
        .toLowerCase();
    const needle = normalize(query.trim());
    // iOS looks in the name, author and category; Android in the name, group and license.
    const matches = ({ name, author, category, license }) =>
      [name, author, app.ios ? category : license].some((text) => normalize(text).includes(needle));
    const list = packagesOf(app).filter(
      (item) => (!family || item.license === family) && matches(item),
    );
    if (app.android) list.sort((a, b) => a.name.localeCompare(b.name));
    return breakdown(app)
      .map(([license, total]) => ({
        license,
        total,
        packages: list.filter((item) => item.license === license),
      }))
      .filter((group) => group.packages.length);
  }

  // ---------- Licences: screens ----------

  const openUrl = (url) => `sheet:system.browser:https://${url.replace(/^https:\/\//, "")}`;

  function licensesHero(app) {
    const shares = breakdown(app);
    const total = packagesOf(app).length;
    const tint = (license) =>
      app.ios && license !== "MIT" ? "#2aa5b8" : familyOf(app, license).tint;
    const bar = `<div class="set-share-bar">${each(shares, ([license, count]) => `<i style="flex:${count};background:${tint(license)}"></i>`)}</div>
      <div class="set-share-legend">${each(shares, ([license, count]) => `<span><i style="background:${tint(license)}"></i><code>${license}</code><b>${count}</b></span>`)}</div>`;
    const text = "Nada disso existiria sem quem publicou seu código de graça.";
    return app.ios
      ? `<article class="set-hero set-thanks scale-in" style="--delay:.1s">${ui.mesh("rose")}<i class="veil"></i><header>${ui.liveDot()}<b>Código aberto</b></header><h2>${total}<small>pacotes</small></h2><p>${text}</p>${bar}</article>`
      : `<article class="set-thanks fade-up" style="--delay:.08s"><header><i></i>Código aberto</header><h2>${total}<small>pacotes</small>${md("Filled.VolunteerActivism", 34)}</h2><p>${text}</p>${bar}</article>`;
  }

  function licenseSearch(app) {
    const { query } = data(app).licenses;
    const field = {
      value: query,
      bind: "settings.licenses.query",
      clear: "settings.clearSearch",
      className: "set-search",
    };
    if (app.ios) return ui.searchField(app, { ...field, placeholder: "Buscar pacote ou autor" });
    return `<label class="set-search">${md("Filled.Search", 22)}<input type="text" autocomplete="off" spellcheck="false" placeholder="Buscar pacote ou licença" value="${esc(query)}" data-bind="${field.bind}">${when(query, `<button data-act="${field.clear}" aria-label="Limpar busca">${md("Filled.Close", 20)}</button>`)}</label>`;
  }

  function licenseChips(app) {
    const { family } = data(app).licenses;
    const chip = (id, label, tint) =>
      `<button aria-pressed="${id === (family ?? "")}" data-act="settings.family:${id}" style="--tint:${tint}">${when(app.android && id === (family ?? ""), md("Filled.Check", 18))}${label}</button>`;
    return `<div class="set-chips hscroll fade-up" style="--delay:${app.ios ? 0.2 : 0.17}s">${chip("", "Tudo", "var(--accent)")}${each(breakdown(app), ([license]) => chip(license, license, familyOf(app, license).tint))}</div>`;
  }

  function licenseDetails(app, item) {
    const copied = data(app).licenses.copied === item.id;
    const pin = app.ios ? `${item.name}@${item.version}` : `${item.id}:${item.version}`;
    const url = LICENSE_TEXT[item.license];
    if (app.ios)
      return `<div class="set-license-more"><p>© <b>${esc(item.author)}</b>. Distribuído sob a licença <b>${item.license}</b>. Fornecido “como está”, sem garantia de qualquer espécie.</p>
        <div><button class="repo press" data-act="${openUrl(item.repo)}">${sf("arrow.up.right", 11, { weight: "semibold" })}<span>${item.repo}</span></button><button class="press" data-act="settings.copyPackage:${item.id}">${sf(copied ? "checkmark" : "doc.on.doc", 11, { weight: "semibold" })}<span>${copied ? "copiado" : pin}</span></button><button class="press" data-act="${openUrl(url)}">${sf("doc.plaintext", 11, { weight: "semibold" })}<span>Texto · ${item.license}</span></button></div>
        <small>Categoria · ${item.category}</small></div>`;
    return `<div class="set-license-more"><p>© ${esc(item.author)}. Distribuído sob a licença ${item.license}. Fornecido "como está", sem garantia de qualquer espécie.</p>
      ${when(item.repo, item.repo && `<button class="repo" data-act="${openUrl(item.repo)}">${md("Filled.NorthEast", 17)}<span>${item.repo}</span></button>`)}
      <div><button data-act="settings.copyPackage:${item.id}">${md(copied ? "Filled.Check" : "Filled.ContentCopy", 15)}<span>${copied ? "Copiado" : pin}</span></button>${when(url, url && `<button data-act="${openUrl(url)}">${md("Filled.Description", 15)}<span>Texto · ${item.license}</span></button>`)}</div></div>`;
  }

  function licenseRow(app, item) {
    const open = data(app).licenses.open === item.id;
    return `<div class="set-license" data-key="${item.id}"><button data-act="settings.togglePackage:${item.id}" aria-expanded="${open}"><i></i><span><header><strong>${item.name}</strong><em>${item.version}</em></header><small class="set-line">${esc(item.author)}</small></span>${app.ios ? sf("chevron.down", 12, { weight: "semibold" }) : md("Filled.ExpandMore", 22)}</button>${when(open, open && licenseDetails(app, item))}</div>`;
  }

  function licenseGroup(app, { license, total, packages }) {
    const { blurb, tint } = familyOf(app, license);
    const glyph = app.ios ? sf("doc.plaintext", 15) : md("Filled.Description", 24);
    return `<section class="set-license-group" data-key="${license}" style="--tint:${tint}"><header><i>${glyph}</i><span><strong>${license}</strong><small class="set-line">${blurb}</small></span><b>${packages.length} de ${total}</b></header><div>${each(packages, (item) => licenseRow(app, item))}</div></section>`;
  }

  const licensesEmpty = (app) =>
    app.ios
      ? `<div class="set-none"><strong>Nada por aqui</strong><p>Tente outra busca ou filtro.</p></div>`
      : `<div class="set-none">${md("Filled.SearchOff", 42)}<strong>Nenhum pacote encontrado</strong><p>Ajuste a busca ou o filtro de licença.</p></div>`;

  function licensesFooter(app) {
    const row = app.ios
      ? {
          icon: sf("square.and.arrow.down", 15),
          title: "Baixar SBOM completo",
          meta: "CycloneDX · JSON · 6 KB",
        }
      : {
          icon: md("Filled.Download", 24),
          title: "Baixar manifesto de licenças",
          meta: "Licensee · JSON · 135 KB",
        };
    return `<button class="set-export press" data-act="settings.exportLicenses"><i>${row.icon}</i><span><strong>${row.title}</strong><small>${row.meta}</small></span>${app.ios ? sf("chevron.right", 11, { weight: "semibold" }) : md("Filled.ChevronRight", 22)}</button>
      <footer class="set-colophon"><strong>${VERSION[app.platform]}</strong><p>Em conformidade com os termos de cada${app.ios ? "<br>" : " "}licença reproduzida acima.</p></footer>`;
  }

  function licenseResults(app) {
    const groups = licenseGroups(app);
    return groups.length ? each(groups, (group) => licenseGroup(app, group)) : licensesEmpty(app);
  }

  const iosLicenses = (app) =>
    iosPage(app, {
      title: "Licenças",
      subtitle:
        "UNES é construído sobre o trabalho de pessoas que compartilham seu código abertamente. Aqui está quem.",
      mesh: "warm",
      body: `${licensesHero(app)}<div class="set-deps fade-up" style="--delay:.2s"><h2>Dependências</h2>${licenseSearch(app)}</div>${licenseChips(app)}
        <div class="fade-up" style="--delay:.28s">${licenseResults(app)}</div><div class="fade-up" style="--delay:.36s">${licensesFooter(app)}</div>`,
    });

  function androidLicenses(app) {
    const { phase } = data(app).licenses;
    const content = {
      loading: () => `<div class="set-loading">${ui.activity(app, 40)}</div>`,
      missing: () =>
        `<div class="set-missing"><strong>Sem licenças bundladas</strong><p>Rode o build uma vez para gerar artifacts.json no diretório de assets do app.</p></div>`,
      ready: () =>
        `${licensesHero(app)}<div class="set-deps fade-up" style="--delay:.14s"><h2>Dependências</h2>${licenseSearch(app)}</div>${licenseChips(app)}${licenseResults(app)}${licensesFooter(app)}`,
    }[phase]();
    return ui.page(app, {
      className: "set-licenses",
      title: "Sobre o app",
      back: true,
      body: `<header class="set-header fade-up" style="--delay:.02s"><h1>Licenças</h1><p>O UNES é construído sobre o trabalho de quem compartilha código abertamente. Aqui está quem.</p></header>${content}`,
    });
  }

  // Android hands the file to the system's own "save to" screen.
  const saveManifest = (app) =>
    `${ui.sheetBar(app, { title: "Downloads", leading: { icon: "Filled.Close", act: "close", label: "Fechar" } })}<div class="scroll set-save-list"><p>${md("Filled.Folder", 24)}Materiais UNES</p><p>${md("Filled.Folder", 24)}Documentos</p></div><footer class="set-save-bar"><span>unes-licencas-manifesto.json</span><button data-act="close">Salvar</button></footer>`;

  // ---------- Behaviour ----------

  const SAVE_FAILED = "Não deu para salvar a preferência. Tente de novo.";

  // Applies a preference at once and takes it back when the server refuses it. Only Android says so.
  function savePreference(app, apply, revert) {
    apply();
    app.after(700, () => {
      if (!app.offline && app.outcome !== "settings.save-error") return;
      revert();
      if (app.android) app.toast(SAVE_FAILED, { ms: 4000 });
    });
  }
  // Shows "copied" on one thing for a moment.
  function flash(app, holder, value) {
    holder.copied = value;
    app.after(1400, () => {
      if (holder.copied === value) holder.copied = null;
    });
  }

  const REVEAL_MS = 30_000;

  const KEY_TOASTS = {
    created: { ios: "Chave de acesso criada ✦", android: "Chave de acesso criada" },
    renamed: { ios: "Chave renomeada", android: "Chave renomeada" },
    deleted: { ios: "Chave de acesso excluída", android: "Chave de acesso excluída" },
    error: { android: "Algo deu errado. Tente de novo." },
  };
  const KEY_TOAST_ICON = { deleted: "Filled.Delete", error: "Filled.ErrorOutline" };

  // The confirmation belongs to the list, so an open sheet covers it.
  function keyToast(app, kind, options) {
    app.toast(KEY_TOASTS[kind][app.platform], {
      ms: app.ios ? 2600 : 2200,
      className: `set-toast ${kind}${app.sheetStack.length ? " behind" : ""}`,
      icon: app.android ? { android: KEY_TOAST_ICON[kind] ?? "Filled.CheckCircle" } : undefined,
      ...options,
    });
  }

  const keyRequestFails = (app) => app.offline || app.outcome === "passkeys.error";
  const freshDetail = () => ({
    editing: false,
    name: "",
    saving: false,
    busy: false,
    deleting: false,
    error: null,
  });
  const freshAdd = () => ({ target: "device", phase: "choose", error: null, timer: null });

  function failNewKey(app, message = "Tente novamente em instantes.") {
    if (app.ios) {
      Object.assign(data(app).add, { phase: "choose", error: message });
      return;
    }
    app.closeSheets();
    keyToast(app, "error");
  }

  // The new key goes on top of the list, highlighted for a moment.
  function finishNewKey(app) {
    const state = data(app);
    const synced = state.add.target === "device";
    const deviceName = app.ios ? "iPhone de Mariana" : "Pixel 10";
    const id = `key${state.keys.length + 1}-${Date.now()}`;
    state.keys.unshift({
      id,
      name: app.ios && !synced ? "Chave de segurança" : deviceName,
      synced,
      created: app.sample.now.slice(0, 10),
    });
    state.add.phase = "success";
    if (app.ios) state.newKey = id;
    app.after(app.ios ? 1050 : 1100, () => {
      if (state.add.phase === "success") app.closeSheets();
      state.newKey = id;
      keyToast(app, "created");
      app.after(app.ios ? 2000 : 1800, () => {
        state.newKey = null;
      });
    });
  }

  const focusName = (app) =>
    queueMicrotask(() => {
      const input = app.sheetsEl.querySelector(".set-detail input");
      input?.focus();
      input?.select();
    });

  const actions = {
    // ---------- Configurações ----------
    reveal(app) {
      const state = data(app);
      if (state.revealed) {
        state.revealed = false;
        app.cancel(state.revealTimer);
      } else
        app.sheet("system.biometrics", {
          reason: "Autentique para visualizar a senha",
          action: "settings.revealed",
        });
    },
    // iOS hides the password again by itself; Android waits for a tap.
    revealed(app) {
      const state = data(app);
      state.revealed = true;
      if (app.ios)
        state.revealTimer = app.after(REVEAL_MS, () => {
          state.revealed = false;
        });
    },
    copy(app, field) {
      flash(app, data(app), field);
    },
    theme(app, theme) {
      app.theme = theme;
    },
    icon(app, icon) {
      const state = data(app);
      const previous = state.appIcon;
      if (icon === previous) return;
      state.appIcon = icon;
      if (app.outcome === "settings.icon-error")
        app.after(500, () => {
          state.appIcon = previous;
        });
      else app.dialog("settings.iconChanged");
    },
    schedule(app, view) {
      data(app).scheduleView = view;
    },
    commute(app) {
      data(app).commuteOnHome = !data(app).commuteOnHome;
    },
    reminders(app) {
      data(app).reminders = !data(app).reminders;
    },
    privacy(app, value) {
      const state = data(app);
      const previous = state.privacy;
      if (value === previous) return;
      savePreference(
        app,
        () => (state.privacy = value),
        () => (state.privacy = previous),
      );
    },
    notify(app, id) {
      const { notify } = data(app);
      const flip = () => (notify[id] = !notify[id]);
      savePreference(app, flip, flip);
    },

    // ---------- Passkeys ----------
    loadKeys(app) {
      data(app).keysPhase = "loading";
      app.after(900, () => {
        data(app).keysPhase = keyRequestFails(app) ? "error" : "ready";
      });
    },
    addKey(app) {
      data(app).add = freshAdd();
      app.sheet("settings.addKey");
    },
    target(app, target) {
      data(app).add.target = target;
    },
    createKey(app) {
      const { add } = data(app);
      Object.assign(add, { phase: "requesting", error: null });
      add.timer = app.after(500, () => {
        if (keyRequestFails(app)) {
          failNewKey(app);
          return;
        }
        if (app.outcome === "passkeys.unsupported") {
          failNewKey(app, "Passkey não é suportada neste dispositivo.");
          return;
        }
        add.phase = "choose";
        app.sheet("system.passkey", { mode: "create", action: "settings.keyConfirmed" });
      });
    },
    keyConfirmed(app) {
      const { add } = data(app);
      add.phase = "verifying";
      add.timer = app.after(900, () => {
        if (app.outcome === "passkeys.register-error") failNewKey(app);
        else finishNewKey(app);
      });
    },
    openKey(app, id) {
      data(app).detail = freshDetail();
      app.sheet("settings.keyDetail", id);
    },
    rename(app) {
      const { detail } = data(app);
      const key = findKey(app, app.sheetStack.at(-1).arg);
      Object.assign(detail, { editing: true, name: key.name ?? "", error: null });
      focusName(app);
    },
    cancelRename(app) {
      data(app).detail.editing = false;
    },
    saveName(app) {
      const { detail } = data(app);
      const key = findKey(app, app.sheetStack.at(-1).arg);
      const name = detail.name.trim();
      if (!name || (app.ios && name === key.name)) {
        detail.editing = false;
        return;
      }
      // iOS leaves the field right away; Android keeps it open with a spinner until the answer.
      if (app.ios) Object.assign(detail, { editing: false, busy: true });
      else detail.saving = true;
      app.after(800, () => {
        Object.assign(detail, { busy: false, saving: false });
        if (keyRequestFails(app)) {
          if (app.ios) detail.error = "Não foi possível concluir. Tente novamente.";
          else keyToast(app, "error");
          return;
        }
        key.name = name;
        detail.editing = false;
        keyToast(app, "renamed");
      });
    },
    deleteKey(app, id) {
      const state = data(app);
      const { detail } = state;
      Object.assign(detail, app.ios ? { busy: true, error: null } : { deleting: true });
      app.after(900, () => {
        const failed = keyRequestFails(app);
        Object.assign(detail, { busy: false, deleting: false });
        if (failed && app.ios) {
          detail.error = "Não foi possível concluir. Tente novamente.";
          return;
        }
        // Android closes the sheet either way.
        app.closeDialog();
        app.closeSheets();
        if (!failed) state.keys = state.keys.filter((key) => key.id !== id);
        keyToast(app, failed ? "error" : "deleted");
      });
    },

    // ---------- Licences ----------
    clearSearch(app) {
      data(app).licenses.query = "";
    },
    // Tapping the active chip clears it on Android.
    family(app, family) {
      const { licenses } = data(app);
      const same = app.android && licenses.family === family;
      licenses.family = same ? null : family || null;
    },
    togglePackage(app, id) {
      const { licenses } = data(app);
      licenses.open = licenses.open === id ? null : id;
    },
    copyPackage(app, id) {
      flash(app, data(app).licenses, id);
    },
    exportLicenses(app) {
      if (app.ios)
        app.sheet("system.share", { title: "SBOM · UNES", detail: "unes-sbom.cdx.json" });
      else app.sheet("settings.saveManifest");
    },
  };

  // ---------- States ----------

  // Scrolls a state to the part it is about, once it is on screen.
  const scrollTo = (app, selector) =>
    queueMicrotask(() => {
      const el = app.shown?.querySelector(selector);
      const scroller = el?.closest(".scroll");
      if (!scroller) return;
      const distance = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      scroller.scrollTop += distance / app.scale - (app.ios ? 124 : 20);
    });

  const settingsState = (change, part) => (app) => {
    app.tab("me", ["settings"]);
    change?.(app, data(app));
    if (part) scrollTo(app, part);
  };
  const keysState = (change) => (app) => {
    app.tab("me", ["settings", "settings.passkeys"]);
    change?.(app, data(app));
  };
  const addState = (add, change) =>
    keysState((app) => {
      data(app).add = { ...freshAdd(), ...add };
      app.sheet("settings.addKey");
      change?.(app);
    });
  const detailState = (id, detail, change) =>
    keysState((app) => {
      data(app).detail = { ...freshDetail(), ...detail };
      app.sheet("settings.keyDetail", id);
      change?.(app);
    });
  const licensesState = (licenses, part) => (app) => {
    app.tab("me", ["licenses"]);
    Object.assign(data(app).licenses, typeof licenses === "function" ? licenses(app) : licenses);
    if (part) scrollTo(app, part);
  };

  // The iPhone and the Pixel this student carries, plus a hardware key.
  const sampleKeys = (app) => [
    {
      id: "k1",
      name: app.ios ? "iPhone de Mariana" : "Pixel 10",
      synced: true,
      created: "2026-08-24",
    },
    { id: "k2", name: "Chave de segurança", synced: false, created: "2026-05-28" },
    { id: "k3", name: null, synced: true, created: "2025-03-12" },
  ];

  const allNotifications = (on) =>
    Object.fromEntries(NOTIFICATIONS.flatMap(({ rows }) => rows.map(([id]) => [id, on])));

  feature("settings", {
    data: (app) => ({
      profileLoaded: true,
      credentials: { username: app.sample.student.username, password: PASSWORD },
      revealed: false,
      revealTimer: null,
      copied: null,
      appIcon: "aurora",
      scheduleView: "grid",
      commuteOnHome: true,
      privacy: "summary",
      notify: { ...allNotifications(true), gradeDate: false, classSubject: false },
      reminders: true,
      keys: sampleKeys(app),
      keysPhase: "ready",
      newKey: null,
      add: freshAdd(),
      detail: freshDetail(),
      licenses: { phase: "ready", query: "", family: null, open: null, copied: null },
    }),
    screens: {
      settings: { ios: iosSettings, android: androidSettings },
      "settings.passkeys": { ios: passkeys, android: passkeys },
      licenses: { ios: iosLicenses, android: androidLicenses },
    },
    sheets: {
      // Closing it before the server accepts the key abandons the attempt.
      "settings.addKey": {
        ios: iosAddKey,
        android: androidAddKey,
        onClose(app) {
          const { add } = data(app);
          if (add.phase !== "success") app.cancel(add.timer);
          data(app).add = freshAdd();
        },
      },
      "settings.keyDetail": { ios: iosKeyDetail, android: androidKeyDetail },
      "settings.saveManifest": { android: saveManifest, detent: "full" },
    },
    dialogs: {
      "settings.deleteKey": deleteDialog,
      // The system's own notice after an icon change.
      "settings.iconChanged": () => ({
        title: "Você alterou o ícone de “UNES”.",
        buttons: [{ label: "OK", role: "cancel", act: "dismiss" }],
      }),
    },
    actions,
    outcomes: [
      ["settings.save-error", "Settings: a preference is not saved"],
      ["settings.icon-error", "Settings: the app icon does not change"],
      ["passkeys.error", "Passkeys: every request fails"],
      ["passkeys.unsupported", "Passkeys: this phone does not support them"],
      ["passkeys.register-error", "Passkeys: the new key is refused"],
    ],
    catalog: [
      {
        group: "Account",
        id: "settings",
        title: "Ajustes",
        icon: "settings",
        states: [
          { heading: "Credentials" },
          { id: "settings.default", label: "Password hidden", run: settingsState() },
          {
            id: "settings.unlocking",
            label: "Confirming who you are",
            run: settingsState((app) => actions.reveal(app)),
          },
          {
            id: "settings.revealed",
            label: "Password shown",
            note: "iOS hides it again after 30 seconds.",
            run: settingsState((app) => actions.revealed(app)),
          },
          {
            id: "settings.copied",
            label: "Username copied",
            run: settingsState((_app, state) => {
              state.copied = "username";
            }),
          },
          {
            id: "settings.password-copied",
            label: "Password shown and copied",
            run: settingsState((_app, state) => {
              Object.assign(state, { revealed: true, copied: "password" });
            }),
          },
          {
            id: "settings.no-credentials",
            label: "Signed in with a passkey, nothing stored",
            run: settingsState((_app, state) => {
              state.credentials = null;
            }),
          },
          {
            id: "settings.no-password",
            label: "Only the username is known",
            only: "ios",
            run: settingsState((_app, state) => {
              delete state.credentials.password;
            }),
          },
          {
            id: "settings.no-profile",
            label: "Before the profile loads",
            run: settingsState((_app, state) => {
              Object.assign(state, { profileLoaded: false, credentials: null });
            }),
          },
          {
            id: "settings.no-passkeys",
            label: "No passkeys yet",
            only: "android",
            note: "iOS does not count them here.",
            run: settingsState((_app, state) => {
              state.keys = [];
            }),
          },
          {
            id: "settings.one-passkey",
            label: "One passkey",
            only: "android",
            run: settingsState((_app, state) => {
              state.keys = state.keys.slice(0, 1);
            }),
          },
          { heading: "Appearance" },
          {
            id: "settings.theme-system",
            label: "Theme follows the phone",
            run: settingsState(undefined, "#set-appearance"),
          },
          {
            id: "settings.theme-light",
            label: "Light theme",
            run: settingsState((app) => actions.theme(app, "light"), "#set-appearance"),
          },
          {
            id: "settings.theme-dark",
            label: "Dark theme",
            run: settingsState((app) => actions.theme(app, "dark"), "#set-appearance"),
          },
          {
            id: "settings.schedule-list",
            label: "Schedule as a daily list",
            run: settingsState((app) => actions.schedule(app, "list"), "#set-appearance"),
          },
          {
            id: "settings.icon",
            label: "App icon",
            run: settingsState(undefined, ".set-icons"),
          },
          {
            id: "settings.icon-ocean",
            label: "App icon: Ocean",
            only: "ios",
            run: settingsState((_app, state) => {
              state.appIcon = "ocean";
            }, "#set-appearance"),
          },
          {
            id: "settings.icon-stripped",
            label: "App icon: Stripped",
            only: "ios",
            run: settingsState((_app, state) => {
              state.appIcon = "stripped";
            }, "#set-appearance"),
          },
          {
            id: "settings.icon-changed",
            label: "App icon just changed",
            only: "ios",
            note: "iOS shows this notice itself.",
            run: settingsState((app) => actions.icon(app, "ocean"), "#set-appearance"),
          },
          {
            id: "settings.commute-off",
            label: "Bus line off Hoje",
            run: settingsState((app) => actions.commute(app), "#set-appearance > div > .flush"),
          },
          { heading: "Grade privacy" },
          {
            id: "settings.privacy-value",
            label: "Shows the grade",
            run: settingsState((_app, state) => {
              state.privacy = "value";
            }, "#set-grades"),
          },
          {
            id: "settings.privacy-summary",
            label: "Shows the discipline",
            run: settingsState(undefined, "#set-grades"),
          },
          {
            id: "settings.privacy-discreet",
            label: "Shows nothing",
            run: settingsState((_app, state) => {
              state.privacy = "discreet";
            }, "#set-grades"),
          },
          { heading: "Notifications" },
          {
            id: "settings.notifications",
            label: "Default choices",
            run: settingsState(undefined, "#set-notifications"),
          },
          {
            id: "settings.notifications-on",
            label: "Everything on",
            run: settingsState((_app, state) => {
              state.notify = allNotifications(true);
            }, "#set-notifications"),
          },
          {
            id: "settings.notifications-off",
            label: "Everything off",
            run: settingsState((_app, state) => {
              Object.assign(state, { notify: allNotifications(false), reminders: false });
            }, "#set-notifications"),
          },
          {
            id: "settings.reminders",
            label: "Evaluation reminder and version",
            run: settingsState(undefined, ".set-footer"),
          },
          {
            id: "settings.flags-off",
            label: "Bus line and reminder turned off remotely",
            note: "Both rows leave the screen.",
            run: settingsState((app) => {
              Object.assign(app.flags, { commute: false, evaluation_reminders: false });
            }, "#set-grades"),
          },
          {
            id: "settings.save-error",
            label: "A choice was not saved",
            only: "android",
            note: "Both apps take the choice back. iOS does not say why.",
            run: settingsState(
              (app) => app.toast(SAVE_FAILED, { sticky: true }),
              "#set-notifications",
            ),
          },
        ],
      },
      {
        group: "Account",
        id: "passkeys",
        title: "Chaves de acesso",
        icon: "key-round",
        states: [
          { heading: "List" },
          {
            id: "passkeys.list",
            label: "Three keys, one without a name",
            run: keysState(),
          },
          {
            id: "passkeys.empty",
            label: "No keys",
            run: keysState((_app, state) => {
              state.keys = [];
            }),
          },
          {
            id: "passkeys.loading",
            label: "Loading",
            note: "iOS leaves the list out until it arrives.",
            run: keysState((_app, state) => {
              state.keysPhase = "loading";
            }),
          },
          {
            id: "passkeys.load-error",
            label: "Could not load",
            note: "iOS shows the same as having no keys.",
            run: keysState((_app, state) => {
              state.keysPhase = "error";
            }),
          },
          { heading: "Add" },
          { id: "passkeys.add", label: "On this phone", run: addState() },
          {
            id: "passkeys.add-security-key",
            label: "On a security key",
            run: addState({ target: "securityKey" }),
          },
          {
            id: "passkeys.system-sheet",
            label: "System sheet",
            note: "Cancelling it goes back to the choice without a message.",
            run: addState({}, (app) =>
              app.sheet("system.passkey", { mode: "create", action: "settings.keyConfirmed" }),
            ),
          },
          {
            id: "passkeys.creating",
            label: "Creating",
            run: addState({}, actions.keyConfirmed),
          },
          {
            id: "passkeys.created",
            label: "Created",
            run: addState({}, finishNewKey),
          },
          {
            id: "passkeys.created-toast",
            label: "New key in the list",
            run: keysState((app, state) => {
              state.newKey = "k1";
              keyToast(app, "created", { sticky: true });
            }),
          },
          {
            id: "passkeys.create-error",
            label: "Could not create",
            run: (app) => {
              if (app.ios) addState({ error: "Tente novamente em instantes." })(app);
              else keysState(() => keyToast(app, "error", { sticky: true }))(app);
            },
          },
          {
            id: "passkeys.unsupported",
            label: "Not supported on this phone",
            only: "ios",
            note: "Android shows its general error.",
            run: addState({ error: "Passkey não é suportada neste dispositivo." }),
          },
          { heading: "Detail" },
          { id: "passkeys.detail-synced", label: "Synced key", run: detailState("k1") },
          { id: "passkeys.detail-local", label: "Key on one device", run: detailState("k2") },
          { id: "passkeys.detail-unnamed", label: "Key without a name", run: detailState("k3") },
          {
            id: "passkeys.rename",
            label: "Renaming",
            run: detailState("k2", { editing: true, name: "YubiKey" }, (app) => app.showKeyboard()),
          },
          {
            id: "passkeys.renaming",
            label: "Saving the new name",
            run: (app) =>
              detailState(
                "k2",
                app.ios ? { busy: true } : { editing: true, name: "YubiKey", saving: true },
              )(app),
          },
          {
            id: "passkeys.renamed",
            label: "Renamed",
            note: "The confirmation belongs to the list, so the open sheet covers it.",
            run: detailState("k2", {}, (app) => {
              findKey(app, "k2").name = "YubiKey";
              keyToast(app, "renamed", { sticky: true });
            }),
          },
          {
            id: "passkeys.rename-error",
            label: "Could not rename",
            note: "Android keeps the field open. Its message is behind the sheet.",
            run: (app) =>
              detailState(
                "k2",
                app.ios
                  ? { error: "Não foi possível concluir. Tente novamente." }
                  : { editing: true, name: "YubiKey" },
                () => {
                  if (app.android) keyToast(app, "error", { sticky: true });
                },
              )(app),
          },
          { heading: "Delete" },
          {
            id: "passkeys.delete-synced",
            label: "Confirm, synced key",
            run: detailState("k1", {}, (app) => app.dialog("settings.deleteKey", "k1")),
          },
          {
            id: "passkeys.delete-local",
            label: "Confirm, key on one device",
            run: detailState("k2", {}, (app) => app.dialog("settings.deleteKey", "k2")),
          },
          {
            id: "passkeys.deleting",
            label: "Deleting",
            run: (app) =>
              detailState("k2", app.ios ? { busy: true } : { deleting: true }, () => {
                if (app.android) app.dialog("settings.deleteKey", "k2");
              })(app),
          },
          {
            id: "passkeys.deleted",
            label: "Deleted",
            run: keysState((app, state) => {
              state.keys = state.keys.filter(({ id }) => id !== "k2");
              keyToast(app, "deleted", { sticky: true });
            }),
          },
          {
            id: "passkeys.delete-error",
            label: "Could not delete",
            run: (app) => {
              if (app.ios)
                detailState("k2", { error: "Não foi possível concluir. Tente novamente." })(app);
              else keysState(() => keyToast(app, "error", { sticky: true }))(app);
            },
          },
        ],
      },
      {
        group: "Account",
        id: "licenses",
        title: "Licenças",
        icon: "scale",
        states: [
          { id: "licenses.all", label: "Every package", run: licensesState() },
          {
            id: "licenses.expanded",
            label: "Package open",
            run: licensesState(
              (app) => ({ open: app.ios ? "GRDB.swift" : "io.coil-kt.coil3:coil-compose" }),
              ".set-license-group",
            ),
          },
          {
            id: "licenses.copied",
            label: "Package copied",
            run: licensesState((app) => {
              const id = app.ios ? "GRDB.swift" : "io.coil-kt.coil3:coil-compose";
              return { open: id, copied: id };
            }, ".set-license-group"),
          },
          {
            id: "licenses.no-license-text",
            label: "Package without a repository or license text",
            only: "android",
            run: licensesState(
              { family: "Outras", open: "com.google.android.gms:play-services-basement" },
              ".set-deps",
            ),
          },
          {
            id: "licenses.filtered",
            label: "One license",
            run: licensesState((app) => ({ family: app.ios ? "Apache-2.0" : "MIT" }), ".set-deps"),
          },
          {
            id: "licenses.search",
            label: "Search",
            run: licensesState(
              (app) => ({ query: app.ios ? "arquitetura" : "kotlin" }),
              ".set-deps",
            ),
          },
          {
            id: "licenses.empty",
            label: "Nothing found",
            run: licensesState({ query: "flutter" }, ".set-deps"),
          },
          {
            id: "licenses.export",
            label: "Export the list",
            run: (app) => {
              licensesState({}, ".set-export")(app);
              actions.exportLicenses(app);
            },
          },
          {
            id: "licenses.footer",
            label: "End of the list",
            run: licensesState({}, ".set-export"),
          },
          {
            id: "licenses.loading",
            label: "Loading",
            only: "android",
            note: "iOS carries the list in the app itself.",
            run: licensesState({ phase: "loading" }),
          },
          {
            id: "licenses.missing",
            label: "Built without the list",
            only: "android",
            note: "Only in a development build.",
            run: licensesState({ phase: "missing" }),
          },
        ],
      },
    ],
  });
})();
