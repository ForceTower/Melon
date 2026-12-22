// Entry: splash, welcome, intro, login, first sync and ready.
// iOS: Features/Onboarding, App/{RootFeature,LaunchCover}, DesignSystem/Launch
// Android: ui/feature/{splash,onboarding}, ui/navigation, restore
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, alpha, format } = ui;

  const PORTAL = "https://academico.uefs.br/PortalSagres/Acesso.aspx";
  const data = (app) => app.data.onboarding;

  // ---------- Moving through the flow ----------

  // iOS keeps the whole flow on one stack. Android clears it at each milestone.
  function advance(app, screen, arg) {
    app.push(screen, arg);
    if (app.android) app.stack.splice(0, app.stack.length - 1);
  }

  function openWelcome(app) {
    if (app.ios) app.root("welcome");
    else advance(app, "welcome");
  }

  // ---------- Shared pieces ----------

  const eyebrow = (text, { color = "var(--accent)", dot, delay = 0 } = {}) =>
    `<p class="ob-eyebrow fade-up" style="color:${color};--delay:${delay}s">${when(dot, liveDot(dot))}${esc(text)}</p>`;

  const liveDot = (color) => `<i class="ob-live" style="--dot:${color}"></i>`;

  // The always-dark ground of splash, welcome and sync.
  const night = (veil, { intensity = 1, className = "" } = {}) =>
    `<div class="ob-night ${className}">${ui.mesh("warm", { intensity })}<i style="background:${veil}"></i></div>`;

  // A mesh that fades into the page from the top.
  const wash = (variant, intensity, className) =>
    `<div class="ob-wash ${className}">${ui.mesh(variant, { intensity })}</div>`;

  // Android's 56 dp pill.
  const pill = (label, { tone = "ink", act, arrow, icon, disabled, loading } = {}) =>
    `<button class="ob-pill ${tone}${loading ? " loading" : ""}" data-act="${act}"${disabled || loading ? " disabled" : ""}>${
      loading
        ? ui.spinner(20)
        : `${icon ? md(icon, 22) : ""}<span>${label}</span>${when(arrow, md("Filled.ArrowForward", 20))}`
    }</button>`;

  // The check that draws itself, on the ready badge and on finished steps.
  const drawnCheck = (points, width) =>
    `<svg class="ob-check" viewBox="0 0 1 1" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M${points}"/></svg>`;
  const IOS_CHECK = ".275 .5 .425 .65 .725 .35";
  const ANDROID_CHECK = ".26 .51 .41 .66 .74 .32";

  // ---------- Splash ----------

  // Android's cold-start icon, from drawable/splash_icon.xml.
  const androidLaunchIcon = () => {
    const dots = [
      ["coral", 268.5],
      ["amber", 431.1],
      ["magenta", 593.8],
      ["violet", 756.5],
    ];
    return `<svg class="ob-launch-icon" width="288" height="288" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(204.800 204.800) scale(.6)"><path fill="var(--paper)" d="M317 174v257a195 195 0 0 0 390 0V174a8 8 0 0 0-8-8H597v265a85 85 0 0 1-170 0V166H325a8 8 0 0 0-8 8Z"/>${each(dots, ([color, x]) => `<circle cx="${x}" cy="797.500" r="61.400" fill="var(--${color})"/>`)}</g></svg>`;
  };

  const splashTile = (app) =>
    app.ios
      ? `<img class="ob-tile" src="assets/icon-aurora.png" alt="">`
      : `<i class="ob-tile">u</i>`;

  // `moment`: "launch" is the still image the system shows first, "cover" is iOS's signed-in cold
  // start, which holds the tile alone over the app. Without one it is the full splash.
  function splash(app, moment) {
    if (moment === "launch" && app.android)
      return ui.page(app, {
        scroll: false,
        background: "var(--night)",
        body: androidLaunchIcon(),
      });
    const cream = app.ios ? "var(--paper)" : "var(--surface-light)";
    const veil = app.ios
      ? `linear-gradient(160deg, ${alpha("var(--night-veil)", 0.2)}, ${alpha("var(--night-veil)", 0.55)})`
      : `linear-gradient(${alpha("var(--night-veil)", 0.2)}, ${alpha("var(--night-veil)", 0.58)})`;
    const wordmark = `<div class="ob-wordmark fade-up" style="--delay:.25s"><strong>${app.ios ? "unes" : "UNES"}<i></i></strong><p>Universidade · Notas · Semestre</p></div>`;
    const footer = `<footer class="fade-up" style="--delay:.9s">${ui.spinner(app.ios ? 26 : 30, {
      color: alpha(cream, app.ios ? 0.75 : 0.8),
      track: alpha(cream, 0.2),
      width: app.ios ? 2 : 3,
    })}<p>para <b>UEFS</b> · Feira de Santana</p></footer>`;
    return ui.page(app, {
      scroll: false,
      background: "var(--night)",
      backdrop: when(moment !== "launch", night(veil, { className: "ob-bloom" })),
      body: `<div class="ob-splash ${moment ?? "full"}">${splashTile(app)}${when(!moment, wordmark)}</div>${when(!moment, `<div class="ob-splash-foot">${footer}</div>`)}`,
    });
  }

  // ---------- Welcome ----------

  function welcome(app) {
    const veil = app.ios ? [0.35, 0.15, 0.72] : [0.4, 0.12, 0.74];
    const [top, middle, bottom] = veil.map((opacity) => alpha("var(--night-veil)", opacity));
    const actions = app.ios
      ? ui.button(app, "Conhecer o app", { tone: "light", arrow: true, action: "go:intro" }) +
        ui.button(app, "Já tenho matrícula", { tone: "glass", action: "onboarding.openLogin" })
      : pill("Conhecer o app", { tone: "cream", arrow: true, act: "go:intro" }) +
        pill("Já tenho matrícula", { tone: "glass", act: "onboarding.openLogin" });
    return ui.page(app, {
      scroll: false,
      background: "var(--night)",
      backdrop: night(`linear-gradient(${top}, ${middle} 42%, ${bottom})`),
      body: `<div class="ob-welcome">
        ${eyebrow("Boas vindas ao UNES", { color: "rgb(255 255 255 / 92%)", delay: 0.1 })}
        <h1 class="fade-up" style="--delay:.22s">Seu semestre,<br><em>num só</em><br>lugar.</h1>
        <p class="fade-up" style="--delay:.36s">Horários, notas, recados da coordenação e turmas da UEFS. Tudo conectado à sua matrícula.</p>
        <div class="ob-actions fade-up" style="--delay:.5s">${actions}</div></div>`,
    });
  }

  // ---------- Intro illustrations ----------

  const WEEKDAYS = ["SEG", "TER", "QUA"];

  function iosScheduleArt() {
    // [column, row, rows tall, color, code, room]
    const blocks = [
      [0, 0, 2, "coral", "ALGI", 112],
      [1, 1, 1, "amber", "CALC", 108],
      [2, 0, 1, "magenta", "LPOO", 121],
      [2, 2, 2, "plum", "FIS2", 137],
      [0, 3, 1, "amber", "PROJ", 104],
    ];
    const rows = Array.from({ length: 6 }, (_, i) => `M20 ${30 + i * 40}H240`).join("");
    const columns = Array.from({ length: 4 }, (_, i) => `M${20 + i * 73} 30V230`).join("");
    return `<div class="ob-schedule"><svg width="260" height="260" fill="none" aria-hidden="true"><path stroke="var(--ink)" opacity=".1" d="${rows}${columns}"/></svg>
      ${each(WEEKDAYS, (day) => `<span class="day" style="left:${56 + WEEKDAYS.indexOf(day) * 73}px">${day}</span>`)}
      ${each(["08", "10", "12", "14", "16"], (hour) => `<span class="hour" style="top:${32 + (Number(hour) - 8) * 20}px">${hour}</span>`)}
      ${each(blocks, ([column, row, tall, color, code, room]) => `<div class="fade-up" style="--delay:${0.1 + blocks.findIndex((block) => block[4] === code) * 0.12}s;left:${21 + column * 73}px;top:${31 + row * 40}px;height:${tall * 40 - 2}px;background:var(--${color})"><b>${code}</b><small>Sala ${room}</small></div>`)}
      <svg class="now" width="260" height="260" fill="none" aria-hidden="true"><path stroke="var(--coral)" stroke-width="1.500" stroke-dasharray="3 2" d="M20 110H240"/><circle cx="20" cy="110" r="3" fill="var(--coral)"/></svg></div>`;
  }

  function androidScheduleArt() {
    const block = (color, code, delay, room) =>
      `<div class="block fade-up${room ? " tall" : ""}" style="--delay:${delay}s;--tint:var(--${color})"><b>${code}</b>${when(room, `<small>${room}</small>`)}</div>`;
    const gap = "<i></i>";
    return `<div class="ob-schedule"><header><span></span>${each(WEEKDAYS, (day) => `<b>${day}</b>`)}</header><div>
      <aside>${each(["08", "10", "12", "14"], (hour) => `<b>${hour}</b>`)}</aside>
      <section>${block("coral", "ALGI", 0.1, "sala 214")}${gap}${block("amber", "PROJ", 0.58)}</section>
      <section>${gap}${block("amber", "CALC", 0.34)}</section>
      <section>${block("magenta", "LPOO", 0.22)}${gap}${block("plum", "FIS2", 0.46, "sala 312")}</section></div></div>`;
  }

  function gradesArt(app) {
    // [height, color, value]
    const bars = app.ios
      ? [
          [55, "amber", "7.5"],
          [72, "coral", "8.8"],
          [88, "magenta", "9.4"],
          [65, "amber", "8.1"],
          [80, "coral", "9.0"],
        ]
      : [
          [58, "amber", "7,5"],
          [76, "coral", "8,8"],
          [92, "magenta", "9,4"],
          [66, "amber", "8,1"],
          [84, "coral", "9,0"],
        ];
    return `<div class="ob-grades"><strong class="fade-up" style="--delay:.1s">8<em>,</em>5<small>/10</small></strong>
      <p class="ob-fade" style="--delay:.3s">coeficiente · 2026.1</p>
      <div>${bars.map(([height, color, value], index) => `<span><b class="ob-fade" style="--delay:${0.6 + index * 0.1}s">${value}</b><i style="--delay:${0.3 + index * 0.08}s;height:${height}px;background:var(--${color})"></i></span>`).join("")}</div></div>`;
  }

  function messagesArt(app) {
    const cards = [
      ["Prof. Adriana", "ag.", "Gabarito da P1 liberado", "magenta", -1.5],
      [
        "Coordenação CC",
        "09:14",
        app.ios ? "Matrícula em optativas" : "Matrícula em optativas abriu",
        "coral",
        1.5,
      ],
      [
        "DCE UEFS",
        "ont.",
        app.ios ? "Assembleia geral quinta…" : "Assembleia geral quinta-feira",
        "amber",
        app.ios ? -1.5 : -1,
      ],
    ];
    return `<div class="ob-messages">${cards
      .map(
        ([from, time, preview, color, tilt], index) =>
          `<div style="--delay:${0.1 + index * 0.15}s;--tilt:${tilt}deg"><i style="background:var(--${color})">${from[0]}</i><span><header><b>${from}</b><time>${time}</time></header><p class="ob-line">${preview}</p></span>${when(index === 0, "<u></u>")}</div>`,
      )
      .join("")}</div>`;
  }

  function notificationsArt(app) {
    const pushes = app.ios
      ? [
          [
            "Nota publicada",
            "CÁLCULO II · P2",
            "8,7 lançado por Prof. Ribamar",
            "amber",
            "<em>9</em>",
          ],
          [
            "Novo recado",
            "Prof. Adriana Souza",
            "Gabarito da P1 está disponível no mural.",
            "magenta",
            sf("bubble.left", 12),
          ],
          [
            "Mudança de horário",
            "ALGI II · quinta",
            "Remanejada: sala 204 → sala 312",
            "coral",
            sf("clock", 12),
          ],
          ["Material novo", "FÍSICA II", "Lista de exercícios · cap. 7", "plum", sf("doc", 12)],
        ]
      : [
          [
            "Nota publicada",
            "Cálculo II · P2",
            "8,7 lançado por Prof. Ribamar",
            "amber",
            md("Filled.Grade", 18),
          ],
          [
            "Novo recado",
            "Prof. Adriana Souza",
            "Gabarito da P1 disponível no mural",
            "magenta",
            md("Filled.Forum", 18),
          ],
          [
            "Mudança de horário",
            "ALGI II · quinta",
            "Remanejada: sala 204 → 312",
            "coral",
            md("Filled.Schedule", 18),
          ],
        ];
    return `<div class="ob-pushes"><header class="ob-fade" style="--delay:.05s"><strong>9<em>:</em>14</strong><small>qui · 23 abr</small></header>${pushes
      .map(
        ([category, title, text, color, glyph], index) =>
          `<div class="fade-up" style="--delay:${0.15 + index * 0.12}s"><i style="background:var(--${color})">${glyph}</i><span><small>${category}${when(app.ios, "<time>agora</time>")}</small><b class="ob-line">${title}</b><p class="ob-line">${text}</p></span></div>`,
      )
      .join("")}</div>`;
  }

  // ---------- Intro ----------

  const SLIDES = [
    {
      mesh: "cool",
      accent: { ios: "var(--teal)", android: "var(--p-teal)" },
      eyebrow: "Horário",
      title: ["Sua semana,", "organizada."],
      text: "A grade da UEFS puxada direto do SAGRES. Aulas canceladas, salas trocadas e provas em tempo real.",
      art: (app) => (app.ios ? iosScheduleArt() : androidScheduleArt()),
    },
    {
      mesh: "sun",
      accent: { ios: "var(--tangerine)", android: "var(--p-orange)" },
      eyebrow: "Notas",
      title: ["Acompanhe seu", "desempenho."],
      text: "Notas parciais, coeficiente e histórico. Sem precisar entrar no SAGRES pelo navegador toda semana.",
      art: gradesArt,
    },
    {
      mesh: "rose",
      accent: { ios: "var(--magenta)", android: "var(--p-magenta)" },
      eyebrow: "Recados",
      title: ["Tudo o que você", "precisa saber."],
      text: "Recados de professores, coordenação e DCE. Sem perder prazos nem assembleias importantes.",
      art: messagesArt,
    },
    {
      mesh: "warm",
      accent: { ios: "var(--accent)", android: "var(--primary)" },
      eyebrow: "Notificações",
      title: ["Avisa no instante", "acontece."],
      text: "Nota nova, recado de professor, material publicado, sala trocada. Um toque no bolso antes de você abrir o app.",
      art: notificationsArt,
    },
  ];
  const LAST_SLIDE = SLIDES.length - 1;

  // "que" sits before the accent on iOS and ends the first line on Android.
  function slideTitle(app, slide, index) {
    const [first, second] = slide.title;
    if (index !== LAST_SLIDE) return `${first}<br><em>${second}</em>`;
    return app.ios ? `${first}<br>que <em>${second}</em>` : `${first} que<br><em>${second}</em>`;
  }

  const introButton = (app, last) => {
    const label = last ? "Entrar na conta" : "Continuar";
    return app.ios
      ? ui.button(app, label, { arrow: true, action: "onboarding.nextSlide" })
      : pill(label, { arrow: true, act: "onboarding.nextSlide" });
  };

  function introTrack(app) {
    const { slide: current } = data(app);
    return `<div class="ob-pager" data-swipe="onboarding.swipe"><div class="ob-track" style="--slide:${current}">${SLIDES.map(
      (slide, index) =>
        `<section class="ob-slide${index === current ? " active" : ""}" style="--tint:${slide.accent[app.platform]}"${index === current ? "" : " inert"}>
          <div class="ob-art"><div class="ob-plate scale-in">${ui.mesh(slide.mesh, { intensity: app.ios ? 0.62 : 0.65 })}<i></i></div>${slide.art(app)}</div>
          <div class="ob-copy">${eyebrow(slide.eyebrow, { color: "var(--tint)", delay: 0.08 })}
            <h1 class="fade-up" style="--delay:.16s">${slideTitle(app, slide, index)}</h1>
            <p class="fade-up" style="--delay:.26s">${slide.text}</p>
            ${when(app.ios, `<div class="fade-up" style="--delay:.36s">${introButton(app, index === LAST_SLIDE)}</div>`)}</div>
        </section>`,
    ).join("")}</div></div>`;
  }

  const introDots = (app) =>
    `<div class="ob-dots" role="img" aria-label="Página ${data(app).slide + 1} de ${SLIDES.length}">${SLIDES.map((_, index) => `<i class="${index === data(app).slide ? "on" : ""}"></i>`).join("")}</div>`;

  const iosIntro = (app) =>
    ui.page(app, {
      className: "ob-intro",
      background: "var(--surface)",
      back: "onboarding.back",
      titleHtml: introDots(app),
      trailing: { text: "Pular", act: "onboarding.openLogin", color: "var(--ink3)" },
      scroll: false,
      body: introTrack(app),
    });

  const androidIntro = (app) =>
    ui.page(app, {
      className: "ob-intro",
      scroll: false,
      body: `<header class="ob-intro-bar"><button data-act="onboarding.previousSlide" aria-label="Voltar">${md("Filled.ArrowBack", 22)}</button>${introDots(app)}<button class="skip" data-act="onboarding.finishIntro">Pular</button></header>
        ${introTrack(app)}<div class="ob-intro-foot">${introButton(app, data(app).slide === LAST_SLIDE)}</div>`,
    });

  // ---------- Login ----------

  const IOS_SERVER_ERROR = "Não foi possível entrar agora. Tente novamente em instantes.";
  const LOGIN_ERRORS = {
    invalid: {
      ios: "Usuário ou senha incorretos. Confira suas credenciais do SAGRES.",
      android: "Usuário ou senha incorretos.",
    },
    network: {
      ios: "Sem conexão. Verifique sua internet e tente de novo.",
      android: "Sem conexão. Verifique sua internet.",
    },
    // Android repeats the server's own message, if it sent one; this one is made up.
    server: {
      ios: IOS_SERVER_ERROR,
      android: "O portal acadêmico está em manutenção. Tente novamente mais tarde.",
    },
    unexpected: { ios: IOS_SERVER_ERROR, android: "Algo deu errado. Tente novamente." },
    differentAccount: {
      ios: "Essa é outra conta. Para trocar de conta, saia primeiro em Eu.",
      android: "Essa é outra conta. Para trocar de conta, saia primeiro em Eu.",
    },
    unsupported: {
      ios: "Passkey não é suportada neste dispositivo.",
      android: "Passkey não é suportada neste dispositivo.",
    },
    expired: { ios: "Sua sessão expirou. Entre novamente." },
    email: { android: "Use o nome de usuário, email geralmente não funciona aqui" },
    noCredential: { android: "Nenhuma credencial foi retornada." },
    challenge: { ios: IOS_SERVER_ERROR, android: "Desafio inválido recebido do servidor." },
    tlsNamed: {
      android:
        "Fortinet parece estar interceptando o tráfego e impedindo a conexão segura. Você está em uma rede corporativa ou com antivírus que inspeciona HTTPS?",
    },
    tlsUnnamed: {
      android:
        "Algo na sua rede está interceptando o tráfego e impedindo a conexão segura. Verifique se você está em uma rede corporativa ou com antivírus que inspeciona HTTPS.",
    },
    clockSkew: {
      android:
        "A data e hora do seu dispositivo parecem estar incorretas. Verifique e tente novamente.",
    },
    tlsGeneric: {
      android: "Não foi possível estabelecer uma conexão segura. Tente novamente em outra rede.",
    },
  };

  const passkeySheetOpen = (app) => app.sheetStack.some(({ name }) => name === "system.passkey");
  const loginBusy = (app) => data(app).login.loading || passkeySheetOpen(app);

  // Closing the system sheet without an answer is a cancellation: silent on iOS, an error on Android.
  function loginError(app) {
    const { error, askedPasskey } = data(app).login;
    const cancelled = app.android && askedPasskey && !loginBusy(app);
    return LOGIN_ERRORS[error ?? (cancelled ? "noCredential" : "")]?.[app.platform];
  }

  const canSubmit = (app) => {
    const { username, password } = data(app).login;
    return Boolean(username.trim() && password.trim()) && !loginBusy(app);
  };

  // `focus` lights a field in the states that start with the keyboard up.
  function loginField(app, { name, label, placeholder, icon, submit, accessory = "" }) {
    const { login } = data(app);
    const secret = name === "password" && !login.showPassword;
    return `<label class="ob-field${login.focus === name ? " focused" : ""}">${icon}<span><small>${label}</small><input class="${secret ? "ob-secret" : ""}" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="${label}" placeholder="${placeholder}" value="${esc(login[name])}" data-bind="onboarding.login.${name}" data-input="onboarding.typed" data-submit="onboarding.${submit}"></span>${accessory}</label>`;
  }

  function loginFields(app) {
    const { showPassword } = data(app).login;
    const eye = app.ios
      ? sf(showPassword ? "eye.slash" : "eye", 15, { weight: "regular" })
      : md(showPassword ? "Filled.VisibilityOff" : "Filled.Visibility", 22);
    return `<div class="ob-fields fade-up" style="--delay:.28s">${loginField(app, {
      name: "username",
      label: "Usuário",
      placeholder: "seu.usuario",
      icon: app.ios ? sf("person", 16, { weight: "regular" }) : md("Filled.Person", 22),
      submit: "focusPassword",
    })}${loginField(app, {
      name: "password",
      label: "Senha",
      placeholder: "••••••••",
      icon: app.ios ? sf("lock", 16, { weight: "regular" }) : md("Filled.Lock", 22),
      submit: "submit",
      accessory: `<button class="ob-eye" data-act="onboarding.togglePassword" aria-label="${showPassword ? "Ocultar senha" : "Mostrar senha"}">${eye}</button>`,
    })}</div>`;
  }

  const loginHeading = `${eyebrow("UEFS · SAGRES", { delay: 0.04 })}
    <h1 class="fade-up" style="--delay:.12s">Entre com seu<br><em>usuário.</em></h1>
    <p class="ob-lead fade-up" style="--delay:.2s">As mesmas credenciais do SAGRES.</p>`;
  const loginDivider = `<div class="ob-or fade-up" style="--delay:.46s">ou</div>`;
  const errorText = (app) => {
    const error = loginError(app);
    return when(error, `<p class="ob-error" role="alert">${error}</p>`);
  };

  function iosLogin(app) {
    const busy = loginBusy(app);
    const { loading } = data(app).login;
    return ui.page(app, {
      className: "ob-login",
      background: "var(--surface)",
      backdrop: wash("warm", 0.55, "login"),
      back: "onboarding.back",
      body: `<div class="ob-form">${loginHeading}${loginFields(app)}${errorText(app)}
        <button class="ob-forgot fade-up" style="--delay:.34s" data-act="sheet:system.browser:${PORTAL}">Esqueci minha senha</button></div>`,
      footer: `<div class="fade-up" style="--delay:.4s">${ui.button(app, "Entrar", { arrow: true, loading: busy, disabled: !canSubmit(app), action: "onboarding.submit" })}</div>
        ${loginDivider}
        <div class="fade-up" style="--delay:.52s">${ui.button(app, "Entrar com passkey", { tone: "neutral", icon: sf("person.badge.key", 17), disabled: busy || loading, action: "onboarding.passkey" })}</div>
        <p class="ob-terms fade-up" style="--delay:.6s">Ao continuar, você concorda com nossos <b>Termos</b> e <b>Privacidade</b>.</p>`,
    });
  }

  function androidLogin(app) {
    const link = (label, path) =>
      `<a role="button" tabindex="0" data-act="sheet:system.browser:https://unes.forcetower.dev/${path}">${label}</a>`;
    return ui.page(app, {
      className: "ob-login",
      scroll: false,
      body: `<div class="scroll">${wash("sun", 0.4, "login")}<div class="ob-form">${loginHeading}${loginFields(app)}
        <button class="ob-forgot fade-up" style="--delay:.34s" data-act="sheet:login.forgot">Esqueci minha senha</button>
        ${errorText(app)}
        <div class="ob-submit fade-up" style="--delay:.4s">${pill("Entrar", { tone: "accent", arrow: true, loading: loginBusy(app), disabled: !canSubmit(app), act: "onboarding.submit" })}</div>
        ${loginDivider}
        <div class="fade-up" style="--delay:.52s">${pill("Entrar com passkey", { tone: "outline", icon: "Filled.Key", act: "onboarding.passkey" })}</div>
        <p class="ob-terms ob-fade" style="--delay:.6s">Ao continuar, você concorda com nossos ${link("Termos", "terms")} e ${link("Privacidade", "privacy")}.</p></div></div>
        <button class="ob-back" data-act="onboarding.back" aria-label="Voltar">${md("Filled.ArrowBack", 22)}</button>`,
    });
  }

  const forgotSheet = (app) => {
    const steps = [
      "Abra o Portal Acadêmico",
      "Use o link “Esqueci minha senha”",
      "Defina a nova senha e volte ao UNES",
    ];
    return `<div class="ob-forgot-sheet"><header><i></i><div><small>RECUPERAÇÃO · PORTAL UEFS</small><strong>Esqueci minha senha</strong></div></header>
      <p>O UNES não gerencia sua senha. A recuperação é feita direto no portal acadêmico da UEFS — depois de redefinir por lá, volte aqui e entre normalmente.</p>
      <ol>${each(steps, (step) => `<li><b>${steps.indexOf(step) + 1}</b>${step}</li>`)}</ol>
      ${ui.button(app, "Abrir portal da UEFS", { arrow: true, action: "onboarding.openPortal" })}
      ${ui.button(app, "Voltar", { tone: "neutral", action: "close" })}</div>`;
  };

  // ---------- Sync ----------

  const STEPS = [
    "Verificando matrícula",
    "Carregando seu perfil",
    "Montando seu horário",
    "Conectando às turmas",
    "Baixando notas do semestre",
    "Sincronizando recados",
  ];

  function stepMark(app, phase) {
    if (phase === "active")
      return ui.spinner(15, { color: "var(--accent)", track: "rgb(255 255 255 / 30%)" });
    if (phase === "pending") return '<i class="ob-pending"></i>';
    if (phase === "failed") return md("Filled.Cancel", 20, { color: "var(--status-bad)" });
    return app.ios
      ? `<i class="ob-done">${drawnCheck(IOS_CHECK, 0.11)}</i>`
      : md("Filled.CheckCircle", 20, { color: "var(--accent)" });
  }

  function syncRing(app, done) {
    const percent = Math.round((done / STEPS.length) * 100);
    const ring = app.ios ? { size: 128, width: 8 } : { size: 123, width: 9 };
    const halo = app.ios ? 128 : 132;
    return `<div class="ob-ring"><svg class="halo" width="${halo}" height="${halo}" fill="none" aria-hidden="true"><circle cx="${halo / 2}" cy="${halo / 2}" r="${halo / 2 - 0.5}" stroke="#fff" stroke-opacity=".1" stroke-dasharray="2 5"/></svg>${ui.ring(
      done / STEPS.length,
      ring.size,
      {
        width: ring.width,
        track: "rgb(255 255 255 / 14%)",
        body: `<strong>${percent}<small>%</small></strong><em>${done}/${STEPS.length}</em>`,
      },
    )}</div>`;
  }

  function sync(app) {
    const { done, failed, greeting } = data(app).sync;
    const phaseOf = (index) =>
      index < done ? "done" : index > done ? "pending" : failed ? "failed" : "active";
    const [top, bottom] = [app.ios ? 0.25 : 0.28, 0.68].map((opacity) =>
      alpha("var(--night-veil)", opacity),
    );
    const steps = STEPS.map((label, index) => {
      const phase = phaseOf(index);
      return `<li class="${phase}"${phase === "failed" ? ' aria-label="Falha nesta etapa"' : ""}><span>${stepMark(app, phase)}</span>${label}</li>`;
    }).join("");
    const failure = `<div class="ob-sync-failed"><p role="alert">Não foi possível preparar seu semestre. Verifique sua conexão e tente novamente.</p><button data-act="onboarding.retrySync">Tentar novamente</button></div>`;
    return ui.page(app, {
      scroll: false,
      background: "var(--night)",
      backdrop: night(`linear-gradient(${app.ios ? "175deg, " : ""}${top}, ${bottom})`, {
        intensity: app.ios ? 0.95 : 1,
      }),
      body: `<div class="ob-sync">
        ${eyebrow("Preparando seu semestre", { color: "rgb(255 255 255 / 92%)", dot: app.ios ? "var(--live-green)" : "var(--live)" })}
        <h1 class="fade-up" style="--delay:.1s">Quase lá,<br><em class="${app.ios ? "ob-line" : ""}">${esc(greeting)}.</em></h1>
        <div class="ob-ring-slot">${syncRing(app, done)}</div>
        <ul>${steps}</ul>${when(failed, failure)}</div>`,
    });
  }

  // ---------- Ready ----------

  // The first class still ahead, looking up to a week forward.
  function nextClass(app) {
    const today = (app.now.getDay() + 6) % 7;
    const minutesNow = app.now.getHours() * 60 + app.now.getMinutes();
    for (let ahead = 0; ahead <= 7; ahead += 1) {
      const lesson = app.sample
        .classesOn((today + ahead) % 7)
        .find(({ start }) => ahead > 0 || start > minutesNow);
      if (lesson)
        return {
          name: lesson.info.name,
          start: format.time(lesson.start),
          end: format.time(lesson.end),
          room: lesson.room,
          teacher: lesson.info.teacher,
          minutes: ahead * 24 * 60 + lesson.start - minutesNow,
        };
    }
    return null;
  }

  function readyOverview(app) {
    const { disciplines, semester, coefficient, attendance } = app.sample;
    return {
      semester: semester?.code ?? null,
      classes: disciplines.length,
      credits: disciplines.reduce((sum, { hours }) => sum + hours / 15, 0),
      next: nextClass(app),
      score: coefficient?.value ?? null,
      spark: coefficient?.spark ?? [],
      attendance: attendance?.percent ?? null,
    };
  }

  const EMPTY_OVERVIEW = { classes: 0, credits: 0, spark: [] };
  // Portuguese uses the singular for zero too.
  const count = (value, one, many) => `${value} ${value <= 1 ? one : many}`;

  function readySummary(app, { classes, credits, semester }) {
    const parts = [
      (app.android || classes > 0) && count(classes, "turma", "turmas"),
      (app.android || credits > 0) && count(credits, "crédito", "créditos"),
      semester && `semestre ${semester}`,
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : "Tudo sincronizado e pronto.";
  }

  // iOS counts down from the moment the screen opens; Android fills the ring as the class nears.
  function readyCountdown(app, minutes) {
    const hours = Math.floor(minutes / 60);
    if (app.ios)
      return minutes < 100
        ? { value: minutes, unit: "min", fraction: 1 }
        : { value: hours, unit: "h", fraction: 1 };
    if (minutes < 60) return { value: minutes, unit: "min", fraction: (60 - minutes) / 60 };
    if (hours < 24) return { value: hours, unit: "h", fraction: (24 - hours) / 24 };
    return { value: Math.floor(hours / 24), unit: "d", fraction: 0.1 };
  }

  function readyHero(app, next) {
    const { value, unit, fraction } = readyCountdown(app, next.minutes);
    const teacher = app.ios ? next.teacher?.split(" ").slice(0, 2).join(" ") : next.teacher;
    const place = [next.room && `Sala ${next.room}`, teacher].filter(Boolean).join(" · ");
    const detail = place || (app.android ? "Sala a definir" : "");
    const veil = app.ios
      ? `linear-gradient(155deg, ${alpha("var(--night-veil)", 0.15)}, ${alpha("var(--night-veil)", 0.62)})`
      : `linear-gradient(${alpha("var(--night-veil)", 0.15)}, ${alpha("var(--night-veil)", 0.6)})`;
    return `<article class="ob-next scale-in" style="--delay:1.12s"><div class="ob-night">${ui.mesh("cool")}<i style="background:${veil}"></i></div>
      <header>${liveDot(app.ios ? "var(--live-green)" : "var(--live)")}<b>Próxima aula</b><time>${next.start} – ${next.end}</time></header>
      <div><span><strong class="clamp-2">${esc(next.name)}</strong>${when(detail, `<p class="ob-line">${esc(detail)}</p>`)}</span>${ui.ring(
        fraction,
        66,
        {
          width: 5,
          color: "#fff",
          track: "rgb(255 255 255 / 16%)",
          body: `<b>${value}</b><small>${unit}</small>`,
        },
      )}</div></article>`;
  }

  function sparkline(app, values) {
    const points = ui.polyline(values, 96, app.ios ? 32 : 26, { inset: 3 });
    const [x, y] = points.split(" ").at(-1).split(",");
    return `<svg class="ob-spark" width="96" height="${app.ios ? 32 : 26}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="${points}"/><circle cx="${x}" cy="${y}" r="3" fill="currentColor" stroke="none"/></svg>`;
  }

  function readyWidgets(app, { score, spark, attendance }) {
    const icon = (ios, android) =>
      app.ios ? sf(ios, 11, { weight: "semibold" }) : md(android, 16);
    // Android leaves out a card it has no number for; iOS shows a dash.
    const scoreCard = `<div class="score"><h3>${icon("chart.line.uptrend.xyaxis", "Filled.TrendingUp")}${app.ios ? "Média atual" : "Coeficiente"}</h3><strong>${format.grade(score)}</strong>${when(spark.length > 1, spark.length > 1 && sparkline(app, spark))}</div>`;
    const attendanceCard = `<div class="attendance"><h3>${icon("flame", "Filled.WaterDrop")}Frequência</h3><footer><strong>${attendance == null ? "—" : `${attendance}<small>%</small>`}</strong>${ui.ring((attendance ?? 0) / 100, 46, { width: 6, color: "currentColor", track: app.ios ? "var(--surface3)" : "var(--surface-container-highest)" })}</footer></div>`;
    const cards = [
      (app.ios || score != null) && scoreCard,
      (app.ios || attendance != null) && attendanceCard,
    ].filter(Boolean);
    return when(
      cards.length,
      `<div class="ob-widgets fade-up" style="--delay:1.22s">${cards.join("")}</div>`,
    );
  }

  function ready(app) {
    const overview = data(app).ready ?? readyOverview(app);
    const enter = app.ios
      ? ui.button(app, "Ver meu semestre", { arrow: true, action: "onboarding.enter" })
      : pill("Ver meu semestre", { arrow: true, act: "onboarding.enter" });
    const button = `<div class="ob-enter fade-up" style="--delay:1.34s">${enter}</div>`;
    const crown = wash("fresh", app.ios ? 0.85 : 0.5, "ready");
    const body = `<div class="ob-ready">
      <div class="ob-badge">${drawnCheck(app.ios ? IOS_CHECK : ANDROID_CHECK, 0.094)}</div>
      ${eyebrow("Conectado", { color: "var(--success)", dot: app.ios ? "var(--live-green)" : "var(--success)", delay: 0.85 })}
      <h1 class="fade-up" style="--delay:.95s">Prontinho, <em>${esc(app.sample.student.firstName)}.</em></h1>
      <p class="fade-up" style="--delay:1.02s">${readySummary(app, overview)}</p>
      ${when(overview.next, overview.next && readyHero(app, overview.next))}
      ${readyWidgets(app, overview)}${when(app.android, button)}</div>`;
    return app.ios
      ? ui.page(app, {
          className: "ob-ready-page",
          background: "var(--surface)",
          backdrop: crown,
          body,
          footer: button,
        })
      : ui.page(app, { body: crown + body });
  }

  // ---------- Behaviour ----------

  const LOGIN_OUTCOMES = {
    "auth.invalid-credentials": "invalid",
    "auth.server-error": "server",
    "auth.server-error-silent": "unexpected",
    "auth.rate-limited": "unexpected",
  };

  function failLogin(app, error) {
    Object.assign(data(app).login, { loading: false, askedPasskey: false, error });
  }

  function signedIn(app, greeting) {
    Object.assign(data(app).login, { loading: false, askedPasskey: false, error: null });
    startSync(app, app.ios ? greeting : app.sample.student.firstName);
  }

  function requestLogin(app) {
    const { login } = data(app);
    Object.assign(login, { loading: true, error: null, askedPasskey: false });
    app.after(1200, () => {
      const error = app.offline ? "network" : LOGIN_OUTCOMES[app.outcome];
      if (error) failLogin(app, error);
      else signedIn(app, login.username);
    });
  }

  function startSync(app, greeting) {
    data(app).sync = { done: 0, failed: false, greeting };
    advance(app, "sync");
    runStep(app);
  }

  // Each step holds long enough to be read, as Android's own minimum durations do.
  function runStep(app, ms = data(app).sync.done === 0 ? 1200 : 800) {
    app.after(ms, () => {
      const { sync: state } = data(app);
      if (app.outcome === "sync.session-expired") {
        expireSession(app);
        return;
      }
      // Android checks the session loosely, then needs every other step. iOS skips what fails.
      const unreachable = app.offline || app.outcome === "sync.unavailable";
      if (app.android && unreachable && state.done > 0) {
        state.failed = true;
        return;
      }
      state.done += 1;
      if (state.done < STEPS.length) runStep(app);
      else app.after(750, () => finishSync(app, unreachable));
    });
  }

  function finishSync(app, unreachable) {
    data(app).ready = unreachable ? EMPTY_OVERVIEW : readyOverview(app);
    advance(app, "ready");
  }

  function expireSession(app) {
    if (app.android) {
      advance(app, "welcome");
      app.toast("Sua sessão expirou. Entre novamente.", { ms: 3500 });
      return;
    }
    failLogin(app, "expired");
    if (app.stack.some(({ name }) => name === "login")) app.popTo("login");
    else app.root("login");
  }

  function askNotifications(app, action) {
    data(app).askedNotifications = true;
    app.dialog("system.permission", {
      title: app.ios
        ? "“UNES” deseja enviar notificações para você"
        : "Permitir que o app UNES envie notificações para você?",
      message:
        "Notificações podem incluir avisos, sons e avisos nos ícones. Elas podem ser configuradas nos Ajustes.",
      action,
      denied: action,
    });
  }

  const showSlide = (app, index) => {
    data(app).slide = Math.max(0, Math.min(LAST_SLIDE, index));
  };

  const actions = {
    back(app) {
      if (app.stack.length > 1) app.pop();
      else app.root("welcome");
    },
    openLogin(app) {
      app.push("login");
    },
    swipe(app, _arg, { dir }) {
      showSlide(app, data(app).slide + (dir === "left" ? 1 : -1));
    },
    nextSlide(app) {
      if (data(app).slide < LAST_SLIDE) showSlide(app, data(app).slide + 1);
      else actions.finishIntro(app);
    },
    previousSlide(app) {
      if (data(app).slide > 0) showSlide(app, data(app).slide - 1);
      else actions.back(app);
    },
    // iOS waits for the answer before moving on. Android opens login under the question.
    finishIntro(app) {
      const { askedNotifications } = data(app);
      if (app.ios) {
        if (askedNotifications) app.push("login");
        else askNotifications(app, "onboarding.openLogin");
        return;
      }
      app.push("login");
      if (!askedNotifications) askNotifications(app, "dismiss");
    },
    // Android clears the error as soon as either field changes; iOS keeps it until the next try.
    typed(app) {
      const { login } = data(app);
      if (app.android) Object.assign(login, { error: null, askedPasskey: false });
    },
    focusPassword(app) {
      app.shown.querySelector('[data-bind="onboarding.login.password"]')?.focus();
    },
    togglePassword(app) {
      const { login } = data(app);
      login.showPassword = !login.showPassword;
    },
    submit(app) {
      if (!canSubmit(app)) return;
      const { login } = data(app);
      const username = login.username.trim();
      // The warning shows once per address; a second try goes through.
      if (app.android && username.includes("@") && login.warnedEmail !== username) {
        Object.assign(login, { error: "email", warnedEmail: username });
        return;
      }
      requestLogin(app);
    },
    passkey(app) {
      const { login } = data(app);
      if (loginBusy(app)) return;
      Object.assign(login, { loading: true, error: null, askedPasskey: false });
      app.after(500, () => {
        if (app.offline) failLogin(app, "network");
        else if (app.outcome === "auth.passkey-unavailable") failLogin(app, "unsupported");
        else {
          Object.assign(login, { loading: false, askedPasskey: true });
          app.sheet("system.passkey", { action: "onboarding.passkeyConfirmed" });
        }
      });
    },
    passkeyConfirmed(app) {
      Object.assign(data(app).login, { loading: true, askedPasskey: false });
      app.after(800, () => {
        // A refused passkey is a plain server error on iOS and bad credentials on Android.
        if (app.outcome === "auth.passkey-failed") failLogin(app, app.ios ? "server" : "invalid");
        else signedIn(app, "estudante");
      });
    },
    openPortal(app) {
      app.closeSheet();
      app.sheet("system.browser", PORTAL);
    },
    retrySync(app) {
      Object.assign(data(app).sync, { done: 0, failed: false });
      runStep(app);
    },
    enter(app) {
      app.tab("home");
    },
  };

  // ---------- States ----------

  // Scrolls a state to the part it is about, once it is on screen.
  const scrollTo = (app, selector, gap) =>
    queueMicrotask(() => {
      const el = app.shown?.querySelector(selector);
      const scroller = el?.closest(".scroll");
      if (!scroller) return;
      const distance = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      scroller.scrollTop += distance / app.scale - gap;
    });

  const splashState = (moment, ms, next) => (app) => {
    app.root("splash", moment);
    if (next) app.after(ms, () => next(app));
  };

  const introState = (slide, change) => (app) => {
    app.root("welcome").push("intro");
    showSlide(app, slide);
    change?.(app);
  };

  const FILLED = { username: "mariana.nogueira", password: "ma·nogue!ra·2024" };
  const loginState =
    (login = {}, change) =>
    (app) => {
      app.root("welcome").push("login");
      Object.assign(data(app).login, login);
      change?.(app);
    };
  const loginFailure = (error) => loginState({ ...FILLED, error });
  const typing = (login) =>
    loginState(login, (app) => {
      app.showKeyboard();
      if (app.ios) scrollTo(app, ".ob-fields", 128);
    });

  const syncState =
    (done, { ms, failed = false, greeting } = {}) =>
    (app) => {
      if (app.ios) app.root("welcome").push("login").push("sync");
      else app.root("sync");
      const { username, firstName } = app.sample.student;
      data(app).sync = { done, failed, greeting: greeting ?? (app.ios ? username : firstName) };
      if (failed) return;
      if (done < STEPS.length) runStep(app, ms);
      else app.after(750, () => finishSync(app));
    };

  const readyState = (change) => (app) => {
    app.root("ready");
    const overview = readyOverview(app);
    data(app).ready = { ...overview, ...change?.(app, overview) };
  };
  const readyAt = (iso) => (app) => {
    app.setNow(iso);
    app.root("ready");
  };

  feature("onboarding", {
    data: () => ({
      slide: 0,
      askedNotifications: false,
      login: {
        username: "",
        password: "",
        showPassword: false,
        focus: null,
        loading: false,
        error: null,
        askedPasskey: false,
        warnedEmail: null,
      },
      sync: { done: 0, failed: false, greeting: "estudante" },
      ready: null,
    }),
    screens: {
      splash: { ios: splash, android: splash, statusBar: "light" },
      welcome: { ios: welcome, android: welcome, statusBar: "light" },
      intro: { ios: iosIntro, android: androidIntro },
      login: { ios: iosLogin, android: androidLogin },
      sync: { ios: sync, android: sync, statusBar: "light" },
      ready: { ios: ready, android: ready },
    },
    sheets: { "login.forgot": { android: forgotSheet } },
    actions,
    outcomes: [
      ["auth.invalid-credentials", "Login: wrong username or password"],
      ["auth.server-error", "Login: the server fails"],
      ["auth.server-error-silent", "Login: the server fails without a message"],
      ["auth.rate-limited", "Login: too many tries"],
      ["auth.passkey-unavailable", "Login: passkeys are not supported"],
      ["auth.passkey-failed", "Login: the passkey is refused"],
      ["sync.unavailable", "First sync: the data does not arrive"],
      ["sync.session-expired", "First sync: the session has expired"],
    ],
    catalog: [
      {
        group: "Entry",
        id: "splash",
        title: "Splash",
        icon: "rocket",
        states: [
          {
            id: "splash.launch-image",
            label: "First frame, drawn by the system",
            note: "The app's own first frame matches it, so the handover is invisible.",
            run: splashState("launch"),
          },
          {
            id: "splash.signed-out",
            label: "Signed out",
            note: "Holds for 2.6 seconds, then opens the welcome screen.",
            run: splashState(undefined, 2600, openWelcome),
          },
          {
            id: "splash.signed-in",
            label: "Signed in",
            note: "iOS lifts the launch image off Hoje. Android goes there as soon as it finds the session.",
            run: (app) => {
              app.root("splash", app.ios ? "cover" : undefined);
              app.after(app.ios ? 850 : 700, () => app.tab("home"));
            },
          },
          {
            id: "splash.restored",
            label: "Signed in by a restore key",
            only: "android",
            note: "A new phone signs in with the key backed up from the old one, then runs the first sync.",
            run: splashState(undefined, 1600, (app) =>
              startSync(app, app.sample.student.firstName),
            ),
          },
          {
            id: "splash.migrated",
            label: "Session kept from the previous app",
            only: "ios",
            note: "After an update from the old version, the splash gives way to Hoje without a login.",
            run: splashState(undefined, 1600, (app) => app.tab("home")),
          },
        ],
      },
      {
        group: "Entry",
        id: "welcome",
        title: "Welcome",
        icon: "smartphone",
        states: [
          { id: "welcome.default", label: "Welcome", run: (app) => app.root("welcome") },
          {
            id: "welcome.session-expired",
            label: "Back from a first sync that was signed out",
            only: "android",
            note: "iOS returns to the login form with the same message.",
            run: (app) => {
              app.root("welcome");
              app.toast("Sua sessão expirou. Entre novamente.", { sticky: true });
            },
          },
        ],
      },
      {
        group: "Entry",
        id: "intro",
        title: "Intro",
        icon: "layers",
        states: [
          { id: "intro.schedule", label: "Schedule", run: introState(0) },
          { id: "intro.grades", label: "Grades", run: introState(1) },
          { id: "intro.messages", label: "Messages", run: introState(2) },
          { id: "intro.notifications", label: "Notifications", run: introState(3) },
          {
            id: "intro.permission",
            label: "Asking to send notifications",
            note: "Login comes next whatever the answer. Android asks over it, and also after Pular.",
            run: introState(3, actions.finishIntro),
          },
        ],
      },
      {
        group: "Entry",
        id: "login",
        title: "Login",
        icon: "log-in",
        states: [
          { heading: "Form" },
          { id: "auth.login", label: "Empty", run: loginState() },
          {
            id: "auth.typing",
            label: "Typing the username",
            run: typing({ username: "mariana.nog", focus: "username" }),
          },
          {
            id: "auth.typing-password",
            label: "Typing the password",
            run: typing({ ...FILLED, password: "ma·nogue", focus: "password" }),
          },
          {
            id: "auth.partial",
            label: "Only the username",
            run: loginState({ username: FILLED.username }),
          },
          { id: "auth.filled", label: "Ready to submit", run: loginState(FILLED) },
          {
            id: "auth.password-visible",
            label: "Password shown",
            run: loginState({ ...FILLED, showPassword: true }),
          },
          {
            id: "auth.submitting",
            label: "Signing in",
            run: loginState(FILLED, requestLogin),
          },
          {
            id: "auth.prefilled",
            label: "Username kept from the previous app",
            only: "ios",
            note: "Shown when the old version's saved password no longer works.",
            run: loginState({ username: FILLED.username }),
          },
          {
            id: "auth.forgot-password",
            label: "Forgot password",
            note: "iOS opens the university portal straight away.",
            run: loginState({}, (app) =>
              app.ios ? app.sheet("system.browser", PORTAL) : app.sheet("login.forgot"),
            ),
          },
          { heading: "Errors" },
          {
            id: "auth.invalid-credentials",
            label: "Wrong username or password",
            run: loginFailure("invalid"),
          },
          { id: "auth.offline", label: "Offline", run: loginFailure("network") },
          {
            id: "auth.server-error",
            label: "Server error",
            note: "Android repeats the message the server sends.",
            run: loginFailure("server"),
          },
          {
            id: "auth.server-error-silent",
            label: "Server error without a message",
            note: "iOS says the same with or without one.",
            run: loginFailure("unexpected"),
          },
          {
            id: "auth.rate-limited",
            label: "Too many tries",
            note: "Neither app has a message of its own for this answer.",
            run: loginFailure("unexpected"),
          },
          {
            id: "auth.different-account",
            label: "Another account",
            note: "Only when the saved data belongs to someone else.",
            run: loginFailure("differentAccount"),
          },
          {
            id: "auth.session-expired",
            label: "Session expired during the first sync",
            only: "ios",
            note: "Android returns to the welcome screen with the same message.",
            run: loginFailure("expired"),
          },
          {
            id: "auth.email-warning",
            label: "Email instead of username",
            only: "android",
            note: "Submitting again goes through.",
            run: loginState({
              ...FILLED,
              username: "mariana@example.com",
              warnedEmail: "mariana@example.com",
              error: "email",
            }),
          },
          {
            id: "auth.intercepted-named",
            label: "Traffic intercepted by a known product",
            only: "android",
            run: loginFailure("tlsNamed"),
          },
          {
            id: "auth.intercepted",
            label: "Traffic intercepted",
            only: "android",
            run: loginFailure("tlsUnnamed"),
          },
          {
            id: "auth.clock-skew",
            label: "Wrong date and time on the phone",
            only: "android",
            run: loginFailure("clockSkew"),
          },
          {
            id: "auth.insecure",
            label: "No secure connection",
            only: "android",
            run: loginFailure("tlsGeneric"),
          },
          { heading: "Passkey" },
          {
            id: "auth.passkey-prompt",
            label: "System passkey sheet",
            run: loginState({ askedPasskey: true }, (app) =>
              app.sheet("system.passkey", { action: "onboarding.passkeyConfirmed" }),
            ),
          },
          {
            id: "auth.passkey-verifying",
            label: "Checking the passkey",
            run: loginState({}, actions.passkeyConfirmed),
          },
          {
            id: "auth.passkey-cancelled",
            label: "Cancelled, or no passkey on this phone",
            note: "iOS says nothing and keeps the form as it was.",
            run: loginState({ askedPasskey: true }),
          },
          {
            id: "auth.passkey-unavailable",
            label: "Passkeys not supported",
            run: loginState({ error: "unsupported" }),
          },
          {
            id: "auth.passkey-failed",
            label: "Passkey refused",
            run: (app) => loginState({ error: app.ios ? "server" : "invalid" })(app),
          },
          {
            id: "auth.passkey-challenge",
            label: "Invalid answer from the server",
            run: loginState({ error: "challenge" }),
          },
        ],
      },
      {
        group: "Entry",
        id: "sync",
        title: "Sync",
        icon: "refresh-cw",
        states: [
          { heading: "Steps" },
          { id: "sync.auth", label: "Checking the enrollment", run: syncState(0) },
          { id: "sync.profile", label: "Loading the profile", run: syncState(1) },
          { id: "sync.schedule", label: "Building the schedule", run: syncState(2) },
          { id: "sync.classes", label: "Connecting to the classes", run: syncState(3) },
          { id: "sync.grades", label: "Downloading grades", run: syncState(4) },
          { id: "sync.messages", label: "Syncing messages", run: syncState(5) },
          { id: "sync.done", label: "Everything done", run: syncState(6) },
          { heading: "Variants" },
          {
            id: "sync.slow",
            label: "Waiting for the university portal",
            note: "The step stays active while the server imports the classes: up to 2 minutes on Android and 5 on iOS.",
            run: syncState(3, { ms: 30_000 }),
          },
          {
            id: "sync.passkey",
            label: "After signing in with a passkey",
            only: "ios",
            note: "iOS greets with the typed username, which a passkey does not have.",
            run: syncState(1, { greeting: "estudante" }),
          },
          {
            id: "sync.long-name",
            label: "Long username",
            only: "ios",
            run: syncState(2, { greeting: "maria.eduarda.albuquerque" }),
          },
          { heading: "Failures" },
          {
            id: "sync.unavailable",
            label: "Failed at the profile",
            only: "android",
            note: "iOS skips a step that fails and ends on a Ready screen with less in it.",
            run: syncState(1, { failed: true }),
          },
          {
            id: "sync.failed-late",
            label: "Failed at the grades",
            only: "android",
            note: "Trying again starts from the first step.",
            run: syncState(4, { failed: true }),
          },
        ],
      },
      {
        group: "Entry",
        id: "ready",
        title: "Ready",
        icon: "sparkles",
        states: [
          {
            id: "ready.next-class",
            label: "Next class in minutes",
            run: (app) => app.root("ready"),
          },
          {
            id: "ready.next-hours",
            label: "Next class in hours",
            run: readyAt("2026-10-01T10:30"),
          },
          {
            id: "ready.next-days",
            label: "Next class after the weekend",
            note: "iOS keeps counting in hours.",
            run: readyAt("2026-10-02T13:00"),
          },
          {
            id: "ready.no-room",
            label: "Next class without a room",
            run: readyState((_app, { next }) => ({ next: { ...next, room: null } })),
          },
          {
            id: "ready.no-details",
            label: "Next class without room or teacher",
            run: readyState((_app, { next }) => ({ next: { ...next, room: null, teacher: null } })),
          },
          {
            id: "ready.no-class",
            label: "No class ahead",
            run: readyState(() => ({ next: null })),
          },
          {
            id: "ready.one-class",
            label: "One discipline, one grade",
            run: readyState((app) => ({
              classes: 1,
              credits: 4,
              spark: [app.sample.coefficient.value],
            })),
          },
          {
            id: "ready.no-grades",
            label: "No grades yet",
            run: readyState(() => ({ score: null, spark: [] })),
          },
          {
            id: "ready.no-attendance",
            label: "No classes held yet",
            run: readyState(() => ({ attendance: null })),
          },
          {
            id: "ready.no-semester",
            label: "No active semester",
            note: "Also what Android shows for a moment before the summary loads.",
            run: (app) => {
              app.root("ready");
              data(app).ready = EMPTY_OVERVIEW;
            },
          },
        ],
      },
    ],
  });
})();
