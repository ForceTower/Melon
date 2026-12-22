// Mensagens: inbox, message detail and the share sheet.
// iOS: Features/Messages · Android: ui/feature/messages
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format, disciplineColor } = ui;

  // ---------- Model, shared by both platforms ----------

  const CATEGORY = {
    discipline: "disciplines",
    direct: "disciplines",
    secretariat: "university",
    campus: "university",
    app: "app",
  };
  const CATEGORIES = ["disciplines", "university", "app"];
  const matches = (filter, message) =>
    filter === "all" ||
    (filter === "unread"
      ? message.unread
      : filter === "starred"
        ? message.starred
        : CATEGORY[message.origin] === filter);

  const daysAgo = (app, message) => -format.daysUntil(message.at.slice(0, 10), app.now);

  function relativeTime(app, message) {
    const minutes = Math.floor((app.now - new Date(message.at)) / 60_000);
    const days = daysAgo(app, message);
    if (days <= 0)
      return minutes < 1
        ? "agora"
        : minutes < 60
          ? `${minutes} min`
          : `${Math.floor(minutes / 60)}h`;
    if (days === 1) return "ontem";
    return days <= 6 ? `${days} d` : format.day(new Date(message.at));
  }

  const fullTimestamp = (message) => {
    const date = new Date(message.at);
    return `${date.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })} · ${message.at.slice(11, 16)}`;
  };

  const BUCKETS = ["Hoje", "Ontem", "Esta semana", "Este mês", "Mais antigas"];
  const bucketOf = (days) => (days <= 0 ? 0 : days === 1 ? 1 : days <= 7 ? 2 : days <= 31 ? 3 : 4);

  // The newest messages split into date sections. iOS reveals them in steps of `limit`.
  function buckets(app, list, limit = Infinity) {
    const visible = new Set(list.slice(0, limit));
    return BUCKETS.map((label, index) => {
      const all = list.filter((message) => bucketOf(daysAgo(app, message)) === index);
      return { label, count: all.length, messages: all.filter((message) => visible.has(message)) };
    }).filter(({ messages }) => messages.length);
  }

  const find = (app, id) => app.sample.messages.find((message) => message.id === id);
  const role = (app, message) =>
    ({
      discipline: app.sample.discipline(message.discipline)?.name ?? "Disciplina",
      secretariat: "Secretaria Acadêmica",
      campus: "Comunicado oficial",
      app: app.ios ? "Equipe do app" : "Equipe UNES",
      direct: "Mensagem pessoal",
    })[message.origin];

  const linkify = (text, color) =>
    esc(text).replaceAll(
      /(https?:\/\/\S+|[a-z0-9.-]+\.(?:br|com|org|edu|net|io)\/[\w./-]*\w)/gi,
      (url) =>
        `<a role="button" tabindex="0" data-act="sheet:system.browser:${url}" style="color:${color};text-decoration:underline">${url}</a>`,
    );

  const openAttachment = ({ url }) => `sheet:system.browser:${url}`;

  // ---------- iOS ----------

  const iosAccent = (app, message) =>
    message.origin === "discipline"
      ? disciplineColor(app, app.sample.discipline(message.discipline))
      : {
          secretariat: "var(--slate)",
          campus: "var(--caution)",
          app: "var(--teal-readable)",
          direct: "var(--coral)",
        }[message.origin];

  const IOS_CATEGORY = {
    disciplines: ["Disciplinas", "var(--teal-readable)"],
    university: ["Universidade", "var(--caution)"],
    app: ["App & módulos", "var(--deep-violet)"],
  };

  function iosAvatar(app, message, size = 44) {
    const color = iosAccent(app, message);
    const { origin } = message;
    const box = `width:${size}px;height:${size}px;--tint:${color}`;
    if (origin === "discipline")
      return `<i class="msg-avatar solid" style="${box};border-radius:${size * 0.29}px;font-size:${size * 0.22}px">${app.sample.discipline(message.discipline).code}</i>`;
    if (origin === "direct")
      return `<i class="msg-avatar person" style="${box}">${sf("person", size * 0.4)}</i>`;
    const symbol = { secretariat: "envelope", campus: "graduationcap", app: "bookmark" }[origin];
    return `<i class="msg-avatar" style="${box};border-radius:${size * 0.29}px">${sf(symbol, size * 0.38)}</i>`;
  }

  function iosHero(messages) {
    const unread = messages.filter((message) => message.unread).length;
    const slices = CATEGORIES.map((id) => [
      ...IOS_CATEGORY[id],
      messages.filter((message) => CATEGORY[message.origin] === id).length,
    ]);
    return `<div class="msg-hero scale-in" style="--delay:.08s">
      <p class="msg-kicker">${unread ? "Não lidas" : "Caixa de entrada"}</p>
      <div class="msg-headline">${
        unread
          ? `<b>${unread}</b><span>${unread === 1 ? "mensagem nova" : "mensagens novas"}</span>`
          : `<i>${sf("checkmark", 18, { weight: "semibold" })}</i><strong>Tudo em dia</strong>`
      }<em><b>${messages.length}</b>no total</em></div>
      <div class="msg-bar">${each(slices, ([, color, count]) => when(count, `<i style="flex:${count};background:${color}"></i>`))}</div>
      <div class="msg-legend">${each(slices, ([label, color, count]) => `<span><i style="background:${color}"></i>${label} <b>${count}</b></span>`)}</div>
      ${when(unread, `<button class="msg-read-all press" data-act="messages.readAll">${sf("checkmark", 13, { weight: "semibold", color: "var(--accent)" })}Marcar todas como lidas</button>`)}
    </div>`;
  }

  const IOS_FILTERS = [
    ["all", "Todas"],
    ["unread", "Não lidas"],
    ["starred", "Salvas"],
    ["disciplines", "Disciplinas"],
    ["university", "Universidade"],
    ["app", "App & módulos"],
  ];

  function iosHint({ attachments, starred }) {
    const images = attachments.filter(({ kind }) => kind === "image").length;
    const files = attachments.length - images;
    if (!attachments.length && !starred) return "";
    return `<div class="msg-hint">${when(files, `<span>${sf("paperclip", 12)}${files}</span>`)}${when(images, `<span>${sf("photo", 12)}${images}</span>`)}${when(starred, sf("star.fill", 12, { color: "var(--caution)" }))}</div>`;
  }

  const iosRow = (
    app,
    message,
  ) => `<button class="msg-row${message.unread ? " unread" : ""}" data-key="${message.id}" data-act="messages.open:${message.id}">
    ${iosAvatar(app, message)}
    <div><header><strong>${esc(message.sender)}</strong><time>${relativeTime(app, message)}</time>${sf("chevron.right", 11, { weight: "semibold" })}</header>
      <p class="msg-role clamp-1" style="color:${iosAccent(app, message)}">${esc(role(app, message))}</p>
      ${when(message.subject, `<p class="msg-subject clamp-1">${esc(message.subject)}</p>`)}
      <p class="msg-preview ${message.subject ? "clamp-2" : "clamp-3"}">${esc(message.body.replaceAll(/\n+/g, " "))}</p>
      ${iosHint(message)}</div></button>`;

  function iosInbox(app) {
    const { filter, phase, limit } = app.data.messages;
    const { messages } = app.sample;
    const wash = `<div class="msg-wash">${ui.mesh("warm", { intensity: 0.5 })}</div>`;
    let body;
    if (phase === "loading")
      body = `<div class="msg-center">${ui.spinner(28, { color: "var(--accent)", track: "var(--surface3)" })}</div>`;
    else if (phase === "error")
      body = `<div class="msg-center">${ui.placeholder({ title: "Não deu para carregar suas mensagens", text: "Sem conexão. Verifique sua internet.", actionLabel: "Tentar novamente", action: "messages.retry" })}</div>`;
    else if (!messages.length)
      body = `<div class="msg-center">${ui.placeholder({ title: "Sem mensagens por aqui", text: "Os recados dos professores e da universidade aparecem aqui assim que chegarem." })}</div>`;
    else {
      const list = messages.filter((message) => matches(filter, message));
      const groups = buckets(app, list, limit);
      body = `${iosHero(messages)}
        <div class="msg-chips hscroll fade-up" style="--delay:.16s">${each(
          IOS_FILTERS,
          ([id, label]) => {
            const count = messages.filter((message) => matches(id, message)).length;
            return `<button aria-pressed="${id === filter}" data-act="messages.filter:${id}">${label}${when(count, `<b>${count}</b>`)}</button>`;
          },
        )}</div>
        ${when(!groups.length, `<p class="msg-none">Nenhuma mensagem neste filtro.</p>`)}
        ${each(
          groups,
          (group, index) =>
            `<section class="msg-group fade-up" data-key="${group.label}" style="--delay:${0.22 + index * 0.06}s"><h2>${group.label} <small>${group.count}</small></h2><div class="msg-card">${each(group.messages, (message) => iosRow(app, message))}</div></section>`,
        )}
        ${when(groups.length, `<p class="msg-synced">Atualizado há 2 min</p>`)}`;
    }
    return ui.page(app, {
      title: "Mensagens",
      large: true,
      backdrop: wash,
      body,
      atEnd: "messages.more",
      refresh: true,
    });
  }

  const IOS_KIND = {
    discipline: "Disciplina",
    secretariat: "Secretaria",
    campus: "Universidade",
    app: "App",
    direct: "Pessoal · para você",
  };

  function iosDetail(app, id) {
    const message = find(app, id);
    const accent = iosAccent(app, message);
    const images = message.attachments.filter(({ kind }) => kind === "image");
    const files = message.attachments.filter(({ kind }) => kind !== "image");
    const body = `<div class="msg-detail" style="--tint:${accent}">
      <div class="msg-sender fade-up" style="--delay:.04s">${iosAvatar(app, message, 48)}<div><small>${IOS_KIND[message.origin]}</small><strong>${esc(message.sender)}</strong><p>${esc(role(app, message))}</p></div></div>
      <div class="msg-when fade-up" style="--delay:.1s">${when(message.subject, `<h1>${esc(message.subject)}</h1>`)}<time>${fullTimestamp(message)}</time></div>
      <div class="msg-body fade-up" style="--delay:.18s">${linkify(message.body, accent)}</div>
      ${when(images.length, `<div class="msg-images fade-up" data-count="${images.length}" style="--delay:.26s">${each(images, (image) => `<button class="press" data-act="${openAttachment(image)}" aria-label="${esc(image.name)}">${sf("photo", 26)}</button>`)}</div>`)}
      ${when(
        files.length,
        `<div class="fade-up" style="--delay:.32s"><h4>Anexos · ${files.length}</h4><div class="msg-files">${each(
          files,
          (file) =>
            `<button class="press" data-act="${openAttachment(file)}"><i>${sf(file.kind === "link" ? "link" : "doc.text", 17)}</i><span><strong class="clamp-1">${esc(file.name)}</strong><small>${file.kind === "link" ? new URL(file.url).host : file.kind.toUpperCase()}</small></span>${sf(file.kind === "link" ? "chevron.right" : "arrow.down", 14, { weight: "semibold" })}</button>`,
        )}</div></div>`,
      )}
    </div>`;
    return ui.page(app, {
      back: true,
      trailing: [
        { icon: "square.and.arrow.up", label: "Compartilhar", act: `sheet:messages.share:${id}` },
        {
          icon: message.starred ? "star.fill" : "star",
          label: message.starred ? "Remover dos salvos" : "Salvar",
          color: message.starred ? "var(--caution)" : "var(--ink3)",
          act: `messages.star:${id}`,
        },
      ],
      backdrop: `<div class="msg-tint" style="--tint:${accent}"></div>`,
      body,
    });
  }

  const shareText = (app, message, footer) =>
    [
      `${message.sender} — ${role(app, message)}`,
      message.subject,
      fullTimestamp(message),
      "",
      message.body,
      "",
      footer,
    ]
      .filter((line) => line != null)
      .join("\n");

  function iosShare(app, id) {
    const message = find(app, id);
    const { shareAs } = app.data.messages;
    const image = shareAs === "image";
    return `${ui.sheetBar(app, { title: "Compartilhar", leading: { icon: "xmark", act: "close", label: "Cancelar" } })}
      <div class="scroll"><div class="msg-share">
        ${ui.segmented(
          app,
          [
            { id: "image", label: "Imagem" },
            { id: "text", label: "Texto" },
          ],
          shareAs,
          "messages.shareAs",
        )}
        <p class="msg-caption">${image ? "Imagem · mensagem completa" : "Texto puro · mensagem completa"}</p>
        ${
          image
            ? `<article class="msg-share-card" style="--tint:${iosAccent(app, message)}"><header>unes<i></i></header><div>${iosAvatar(app, message, 22)}<span><strong>${esc(message.sender)}</strong><small>${esc(role(app, message))}</small></span></div>${when(message.subject, `<h3>${esc(message.subject)}</h3>`)}<time>${fullTimestamp(message)}</time><p>${esc(message.body)}</p><footer>Recebido no <b>UNES</b></footer></article>`
            : `<pre class="msg-share-text">${esc(shareText(app, message, "Recebido no UNES"))}</pre>`
        }
      </div></div>
      <div class="msg-share-bar">${ui.button(app, "Compartilhar", { tone: "accent", icon: sf("square.and.arrow.up", 15, { weight: "semibold" }), action: `messages.shareOut:${id}` })}</div>`;
  }

  // ---------- Android ----------

  const ANDROID_CATEGORY = {
    disciplines: ["Disciplinas", "var(--p-jade)"],
    university: ["Universidade", "var(--status-warn)"],
    app: ["App & módulos", "var(--p-violet)"],
  };
  const hueOf = (message) => ANDROID_CATEGORY[CATEGORY[message.origin]][1];
  const ORIGIN_ICON = {
    discipline: "Filled.MenuBook",
    secretariat: "Filled.AccountBalance",
    campus: "Filled.Campaign",
    app: "Filled.AutoAwesome",
    direct: "Filled.Person",
  };
  const ANDROID_FILTERS = [
    ["all", "Todas"],
    ["unread", "Não lidas"],
    ["starred", "Salvas"],
    ["disciplines", "Disciplinas"],
    ["university", "Universidade"],
    ["app", "App"],
  ];

  function androidHero(messages, unread) {
    const slices = CATEGORIES.map((id) => [
      ...ANDROID_CATEGORY[id],
      messages.filter((message) => CATEGORY[message.origin] === id).length,
    ]);
    return `<div class="msg-hero fade-up" style="--delay:.12s">
      <div class="msg-headline"><div><p class="msg-kicker">Não lidas</p><b>${unread}</b><span>mensagens<br>novas</span></div><em><b>${messages.length}</b>no total</em></div>
      <div class="msg-bar">${each(slices, ([, color, count]) => when(count, `<i style="flex:${count};background:${color}"></i>`))}</div>
      <div class="msg-legend">${each(slices, ([label, color, count]) => `<span><i style="background:${color}"></i>${label}<b>${count}</b></span>`)}</div>
      <hr><button class="msg-read-all" data-act="messages.readAll">${md("Filled.DoneAll", 20)}Marcar todas como lidas</button></div>`;
  }

  const androidRow = (
    app,
    message,
  ) => `<button class="msg-row${message.unread ? " unread" : ""}" data-key="${message.id}" data-act="messages.open:${message.id}" style="--tint:${hueOf(message)}">
    <i class="msg-avatar">${md(ORIGIN_ICON[message.origin], 22)}</i>
    <div><p class="msg-role"><span class="clamp-1">${esc(role(app, message))}</span>${when(message.starred, md("Filled.Bookmark", 14))}</p>
      <strong class="clamp-1">${esc(message.sender)}</strong>
      <p class="msg-preview clamp-2">${esc(message.subject ?? message.body.replaceAll(/\n+/g, " "))}</p></div>
    <aside><time>${relativeTime(app, message)}</time>${when(message.unread, "<i></i>")}</aside></button>`;

  function androidInbox(app) {
    const { filter } = app.data.messages;
    const { messages } = app.sample;
    const unread = messages.filter((message) => message.unread).length;
    const groups = buckets(
      app,
      messages.filter((message) => matches(filter, message)),
    );
    const header = `<div class="msg-header fade-up" style="--delay:.06s"><h1>Mensagens</h1><p><b>${unread} ${unread === 1 ? "não lida" : "não lidas"}</b><i></i>${messages.length} no total</p></div>`;
    const body = `${androidHero(messages, unread)}
      <div class="msg-chips hscroll fade-up" style="--delay:.16s">${each(ANDROID_FILTERS, ([id, label]) => `<button aria-pressed="${id === filter}" data-act="messages.filter:${id}">${when(id === filter, md("Filled.Check", 18))}${label}${when(id !== "all", `<b>${messages.filter((message) => matches(id, message)).length}</b>`)}</button>`)}</div>
      ${when(!groups.length, `<div class="msg-none">${md("Filled.MarkEmailRead", 44)}<strong>Nada por aqui</strong><p>Nenhuma mensagem corresponde a este filtro.</p></div>`)}
      ${each(groups, (group, index) => `<section class="msg-group fade-up" data-key="${group.label}" style="--delay:${0.2 + index * 0.06}s"><h2>${group.label}<small>${group.count}</small><i></i></h2>${each(group.messages, (message) => androidRow(app, message))}</section>`)}`;
    return ui.page(app, { header, body });
  }

  const ANDROID_KIND = {
    discipline: "Disciplina",
    secretariat: "Secretaria",
    campus: "Universidade",
    app: "App",
    direct: "Pessoal",
  };

  // The detail's bar scrolls with the content, so the screen draws it itself.
  const androidDetailBar = (message) =>
    `<div class="msg-bar-row"><button class="nav-item" data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button>${when(
      message,
      message &&
        `<span></span><button class="nav-item" data-act="sheet:messages.share:${message.id}" aria-label="Compartilhar mensagem">${md("Filled.Share", 24)}</button><button class="msg-star" aria-pressed="${message.starred}" data-act="messages.star:${message.id}" aria-label="${message.starred ? "Remover das mensagens salvas" : "Salvar mensagem"}">${md(message.starred ? "Filled.Star" : "Filled.StarBorder", 24)}</button>`,
    )}</div>`;

  function androidDetail(app, id) {
    const message = find(app, id);
    if (app.data.messages.detail === "loading")
      return ui.page(app, {
        body: `${androidDetailBar()}<div class="msg-loading">${ui.activity(app, 28)}</div>`,
      });
    const hue = hueOf(message);
    const images = message.attachments.filter(({ kind }) => kind === "image");
    const files = message.attachments.filter(({ kind }) => kind !== "image");
    const body = `${androidDetailBar(message)}<div class="msg-detail" style="--tint:${hue}">
      <div class="msg-sender fade-up" style="--delay:.06s"><i>${md(ORIGIN_ICON[message.origin], 26)}</i><div><small>${esc(role(app, message))}</small><strong>${esc(message.sender)}</strong><p>${ANDROID_KIND[message.origin]}</p></div></div>
      <time>${md("Filled.Schedule", 17)}${fullTimestamp(message)}</time><hr>
      <div class="msg-body fade-up" style="--delay:.14s">${when(message.subject, `<h1>${esc(message.subject)}</h1>`)}${each(message.body.split(/\n\s*\n/), (paragraph) => `<p>${linkify(paragraph, hue)}</p>`)}</div>
      ${when(images.length, `<div class="msg-images fade-up" data-count="${images.length}" style="--delay:.22s">${each(images, (image) => `<button data-act="${openAttachment(image)}" aria-label="${esc(image.name)}">${md("Outlined.Image", 28)}</button>`)}</div>`)}
      ${when(
        files.length,
        `<div class="msg-files fade-up" style="--delay:.28s"><h4>ANEXOS · ${files.length}</h4>${each(files, (file) => `<button data-act="${openAttachment(file)}"><i>${md(file.kind === "link" ? "Filled.Link" : "Outlined.Description", 18)}</i><span><strong class="clamp-1">${esc(file.name)}</strong><small>${file.kind === "link" ? new URL(file.url).host : file.kind.toUpperCase()}</small></span>${when(file.kind !== "link", md("Filled.ArrowDownward", 16))}</button>`)}</div>`,
      )}
      ${when(message.starred, `<p class="msg-saved">${md("Filled.Bookmark", 18)}Salva nas suas mensagens</p>`)}</div>`;
    return ui.page(app, { body });
  }

  function androidShare(app, id) {
    const message = find(app, id);
    const image = app.data.messages.shareAs === "image";
    const paragraphs = each(
      message.body.split(/\n\s*\n/),
      (paragraph) => `<p>${esc(paragraph)}</p>`,
    );
    const footer = "<footer>Compartilhado pelo UNES, app do estudante</footer>";
    const mode = (value, label) =>
      `<button aria-pressed="${value === (image ? "image" : "text")}" data-act="messages.shareAs:${value}">${when(value === (image ? "image" : "text"), md("Filled.Check", 18))}${label}</button>`;
    return `<div class="msg-share"><header><div><strong>Compartilhar</strong><small>${image ? "Imagem" : "Texto simples"} · mensagem completa</small></div><button class="nav-item" data-act="close" aria-label="Fechar">${md("Filled.Close", 24)}</button></header>
      <div class="msg-modes">${mode("image", "Imagem")}${mode("text", "Texto")}</div></div>
      <div class="scroll${image ? " msg-share-plate" : ""}">${
        image
          ? `<article class="msg-share-card" style="--tint:${hueOf(message)}"><header><i>U</i><span><b>UNES</b><small>Mensagens · UEFS</small></span></header><hr><div><i>${md(ORIGIN_ICON[message.origin], 18)}</i><span><small>${esc(role(app, message))}</small><strong>${esc(message.sender)}</strong><em>${ANDROID_KIND[message.origin]}</em><time>${fullTimestamp(message)}</time></span></div><hr>${paragraphs}<hr>${footer}</article>`
          : `<article class="msg-share-text"><strong>${esc(message.sender)}</strong><small>${esc(role(app, message))}</small><time>${fullTimestamp(message)}</time>${paragraphs}${footer}</article>`
      }</div>
      <div class="msg-share-bar"><button class="primary" data-act="messages.shareOut:${id}">${md("Filled.Share", 20)}Compartilhar</button><button data-act="messages.${image ? "saveImage" : "copyText"}">${md(image ? "Filled.Download" : "Filled.ContentCopy", 20)}${image ? "Salvar imagem" : "Copiar texto"}</button></div>`;
  }

  // ---------- Behaviour ----------

  const actions = {
    filter(app, filter) {
      app.data.messages.filter = filter;
      app.data.messages.limit = REVEAL;
    },
    // Opening marks a message read, as both apps do.
    open(app, id) {
      find(app, id).unread = false;
      app.push("messages.detail", id);
    },
    star(app, id) {
      const message = find(app, id);
      message.starred = !message.starred;
    },
    readAll(app) {
      for (const message of app.sample.messages) message.unread = false;
    },
    more(app) {
      app.data.messages.limit += REVEAL;
    },
    retry(app) {
      app.data.messages.phase = "loading";
      app.after(1100, () => {
        app.data.messages.phase =
          app.offline || app.outcome === "messages.load-error" ? "error" : "ready";
      });
    },
    shareAs(app, value) {
      app.data.messages.shareAs = value;
    },
    shareOut(app, id) {
      const message = find(app, id);
      app.closeSheet();
      app.sheet("system.share", {
        title: message.subject ?? message.sender,
        detail: app.data.messages.shareAs === "image" ? "Imagem PNG" : "Texto",
        icon: "envelope",
      });
    },
    saveImage(app) {
      app.closeSheet();
      app.toast(
        app.outcome === "messages.save-error"
          ? "Não foi possível salvar a imagem"
          : "Imagem salva em Downloads",
      );
    },
    copyText(app) {
      app.closeSheet();
      app.toast("Texto copiado para a área de transferência");
    },
  };

  const REVEAL = 40;

  // A backfilled inbox, long enough to scroll and reveal in steps.
  function fillInbox(app) {
    const { messages } = app.sample;
    const start = new Date("2026-08-23T10:00");
    for (let index = 0; index < 60; index += 1) {
      const source = messages[index % 8];
      const date = new Date(start - index * 31 * 3_600_000);
      messages.push({
        ...source,
        id: `old${index}`,
        unread: false,
        starred: false,
        at: `${date.toISOString().slice(0, 16)}`,
      });
    }
  }

  const inbox = (change) => (app) => {
    app.tab("messages");
    change?.(app);
  };
  const detail = (id, change) => (app) => {
    find(app, id).unread = false;
    app.tab("messages", [["messages.detail", id]]);
    change?.(app);
  };
  const filtered = (filter, change) =>
    inbox((app) => {
      change?.(app);
      app.data.messages.filter = filter;
    });

  feature("messages", {
    data: () => ({
      filter: "all",
      phase: "ready",
      limit: REVEAL,
      shareAs: "image",
      detail: "ready",
    }),
    screens: {
      messages: { ios: iosInbox, android: androidInbox },
      "messages.detail": { ios: iosDetail, android: androidDetail },
    },
    sheets: {
      "messages.share": {
        ios: iosShare,
        android: androidShare,
        detent: (app) => (app.ios ? "large" : "fit"),
        grabber: (app) => app.android,
      },
    },
    actions,
    outcomes: [
      ["messages.load-error", "Messages: the inbox does not load"],
      ["messages.save-error", "Messages: saving the image fails"],
    ],
    catalog: [
      {
        group: "Tabs",
        id: "messages",
        title: "Mensagens",
        icon: "message-circle",
        states: [
          { heading: "Inbox" },
          { id: "messages.populated", label: "Unread messages", run: inbox() },
          {
            id: "messages.one-unread",
            label: "One unread",
            run: inbox((app) => {
              for (const message of app.sample.messages.slice(1)) message.unread = false;
            }),
          },
          { id: "messages.all-read", label: "Everything read", run: inbox(actions.readAll) },
          {
            id: "messages.long",
            label: "Long inbox",
            note: "iOS reveals older messages in steps as you scroll.",
            run: inbox(fillInbox),
          },
          {
            id: "messages.empty",
            label: "Empty",
            run: inbox((app) => {
              app.sample.messages = [];
            }),
          },
          {
            id: "messages.loading",
            label: "First load",
            only: "ios",
            note: "Android keeps showing its empty inbox while it loads.",
            run: inbox((app) => {
              app.data.messages.phase = "loading";
            }),
          },
          {
            id: "messages.error",
            label: "Could not load",
            only: "ios",
            note: "Android has no separate error state.",
            run: inbox((app) => {
              app.data.messages.phase = "error";
            }),
          },
          { heading: "Filters" },
          { id: "messages.filter-unread", label: "Unread", run: filtered("unread") },
          { id: "messages.filter-starred", label: "Saved", run: filtered("starred") },
          { id: "messages.filter-disciplines", label: "Disciplines", run: filtered("disciplines") },
          { id: "messages.filter-university", label: "University", run: filtered("university") },
          { id: "messages.filter-app", label: "App", run: filtered("app") },
          {
            id: "messages.filter-empty",
            label: "Nothing in the filter",
            run: filtered("unread", actions.readAll),
          },
          { heading: "Message" },
          {
            id: "messages.detail-discipline",
            label: "From a teacher, saved, with a file",
            run: detail("m2"),
          },
          {
            id: "messages.detail-campus",
            label: "University notice with a link",
            run: detail("m1"),
          },
          { id: "messages.detail-direct", label: "Personal message", run: detail("m3") },
          { id: "messages.detail-app", label: "From the app, with an image", run: detail("m4") },
          { id: "messages.detail-files", label: "Several attachments", run: detail("m5") },
          { id: "messages.detail-secretariat", label: "Academic office", run: detail("m6") },
          {
            id: "messages.detail-loading",
            label: "Opened by a link, loading",
            only: "android",
            note: "iOS opens a message only once it is in the inbox.",
            run: detail("m1", (app) => {
              app.data.messages.detail = "loading";
            }),
          },
          { heading: "Share" },
          {
            id: "messages.share-image",
            label: "As an image",
            run: detail("m4", (app) => app.sheet("messages.share", "m4")),
          },
          {
            id: "messages.share-text",
            label: "As text",
            run: detail("m2", (app) => {
              app.data.messages.shareAs = "text";
              app.sheet("messages.share", "m2");
            }),
          },
          {
            id: "messages.share-saved",
            label: "Image saved",
            only: "android",
            run: detail("m4", (app) => app.toast("Imagem salva em Downloads", { sticky: true })),
          },
          {
            id: "messages.share-save-failed",
            label: "Saving failed",
            only: "android",
            run: detail("m4", (app) =>
              app.toast("Não foi possível salvar a imagem", { sticky: true }),
            ),
          },
        ],
      },
    ],
  });
})();
