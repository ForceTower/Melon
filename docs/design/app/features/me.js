// Eu: the hub, the profile editor with its photo crop, the about sheet, signing out and the farewell.
// iOS: Features/Me · Android: ui/feature/me
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, md, format } = ui;

  // ---------- Model, shared by both platforms ----------

  const NAME_LIMIT = 24;
  const ZOOM = { min: 1, max: 2.6, initial: 1.24 };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const APP_INFO = {
    ios: {
      version: "1.12.1",
      build: "1842",
      machineId: "7c3a9f1eb204d8a65f4e0d2c9b817a36",
      device: "iPhone17,3",
      system: "iOS 26.0",
      channels: {
        stable: ["estável", "App Store"],
        testflight: ["TestFlight", "TestFlight"],
        development: ["desenvolvimento", "Xcode"],
      },
    },
    android: {
      version: "12.13.0",
      build: "2131842",
      machineId: "7c3a9f1eb204d8a6",
      device: "Pixel 9",
      system: "Android 16",
      channels: { stable: ["estável", "Play Store"], development: ["desenvolvimento", "Debug"] },
    },
  };
  const appInfo = (app) => {
    const info = APP_INFO[app.platform];
    const [channel, source] = info.channels[app.data.me.channel];
    return { ...info, channel, source };
  };

  // Where today sits between the semester's dates. Null while the semester is not known.
  function semesterProgress(app) {
    if (!app.data.me.hasSemester || !app.sample.semester) return null;
    const { start, end } = app.sample.semester;
    const totalDays = format.daysUntil(end, format.date(start));
    const elapsed = clamp(-format.daysUntil(start, app.now), 0, totalDays);
    const weeks = Math.floor((totalDays + 6) / 7);
    return {
      week: Math.min(weeks, Math.floor(elapsed / 7) + 1),
      weeks,
      percent: Math.round((elapsed / totalDays) * 100),
      started: elapsed > 0,
      start: format.day(start),
      end: format.day(end),
    };
  }

  // Both apps wait for a first class before showing the attendance.
  const attendance = (app, progress) =>
    progress?.started && app.data.me.loaded ? (app.sample.attendance?.percent ?? null) : null;

  const shownProgram = ({ programs, shown }) => programs[shown] ?? { value: null, delta: null };
  // A change that disappears once truncated to one decimal is not shown.
  const visibleDelta = ({ delta }) => (delta != null && Math.abs(delta) >= 0.1 ? delta : null);

  // `photo` is { index, zoom, x, y }: a picture of the library and how it sits in the circle, with
  // the offsets in circle diameters. The colors are those of the system's photo picker.
  const PHOTOS = [
    ["#e85d4e", "#f4a23c"],
    ["#1e3a5f", "#88d4c1"],
    ["#3d1b3e", "#e85d4e"],
    ["#0f4d3a", "#4aa679"],
    ["#2d1b4e", "#b23a7a"],
    ["#3b5ea8", "#d06aa0"],
    ["#c94538", "#fbd9a8"],
    ["#3b9eae", "#fbd9a8"],
    ["#7a6ce0", "#88d4c1"],
  ];
  const freshCrop = (index) => ({ index, zoom: ZOOM.initial, x: 0, y: 0 });
  const picture = ({ index, zoom, x, y }) =>
    `<span class="me-picture" style="--zoom:${zoom};--x:${x};--y:${y}"><i style="--a:${PHOTOS[index][0]};--b:${PHOTOS[index][1]}"></i></span>`;

  // The gradient initial stays under the photo, as the loading and error fallback.
  const avatar = (name, photo, size) =>
    `<i class="me-avatar" style="--size:${size}px"><b>${esc((name[0] ?? "•").toUpperCase())}</b>${when(photo, photo && picture(photo))}</i>`;

  // A draft of the alternate name and photo; an empty name means the portal's is in charge.
  const freshEdit = ({ alternateName }) => ({
    name: alternateName,
    photoAction: "keep",
    photo: null,
    saving: false,
    failed: false,
  });
  const visiblePhoto = ({ photo, edit }) =>
    edit.photoAction === "keep" ? photo : edit.photoAction === "replace" ? edit.photo : null;

  // ---------- Hub · shared catalogue ----------

  // `ios` and `android` are [icon, tint, hint]; one without a flag is always there.
  const SHORTCUTS = {
    assistants: {
      label: "Assistentes de IA",
      tag: "Novo",
      act: "go:assistants",
      ios: ["bubble.left.and.bubble.right", "var(--violet)", "pergunte ao seu semestre"],
      android: ["Filled.Assistant", "var(--p-violet)", "pergunte ao seu semestre"],
    },
    commute: {
      flag: "commute",
      label: "Meu trajeto",
      act: "go:commute",
      ios: ["bus", "var(--coral)", "quando o seu passa"],
      android: ["Filled.DirectionsBus", "var(--p-coral)", "quando o seu passa"],
    },
    enrollment: {
      flag: "enrollment",
      label: "Matrícula",
      act: "go:enrollment",
      ios: ["checklist", "var(--teal-readable)", "montar proposta"],
      android: ["Filled.EditNote", "var(--p-teal)", "montar proposta"],
    },
    calendar: {
      label: "Calendário",
      act: "go:calendar",
      ios: ["calendar", "var(--coral)", "datas acadêmicas"],
      android: ["Filled.CalendarMonth", "var(--p-coral)", "datas acadêmicas"],
    },
    countdown: {
      label: "Final Countdown",
      act: "go:countdown",
      ios: ["timer", "var(--dr2)"],
      android: ["Filled.HourglassTop", "var(--p-magenta)"],
    },
    progress: {
      flag: "course_progress",
      label: "Progresso",
      act: "go:progress",
      ios: ["graduationcap", "var(--caution)", "Quanto falta pra formar"],
      android: ["Filled.School", "var(--p-mustard)", "Quanto falta pra formar"],
    },
    certificate: {
      flag: "enrollment_certificate",
      label: "Comprovante de matrícula",
      act: "sheet:me.document:certificate",
      ios: ["doc.text", "#0a84ff"],
      android: ["Filled.Description", "var(--p-indigo)"],
    },
    history: {
      flag: "academic_history",
      label: "Histórico escolar",
      act: "sheet:me.document:history",
      ios: ["chart.bar.doc.horizontal", "#7a5ad0"],
      android: ["Filled.ReceiptLong", "var(--p-violet)"],
    },
    paradoxo: {
      flag: "paradoxo",
      label: "Paradoxo",
      act: "go:paradoxo",
      ios: ["chart.xyaxis.line", "var(--amber)", "médias da universidade"],
      android: ["Filled.Insights", "var(--p-amber)", "médias da universidade"],
    },
    materials: {
      flag: "materials",
      label: "Materiais",
      act: "go:materials",
      ios: ["books.vertical", "var(--ok)", "Provas e resumos"],
      android: ["Filled.MenuBook", "var(--p-green)", "Provas e resumos das disciplinas"],
    },
    library: {
      flag: "library",
      label: "Biblioteca",
      act: "go:library",
      ios: ["building.columns", "var(--me-library)", "Acervo e exemplares"],
      android: ["Filled.LocalLibrary", "var(--p-teal)", "acervo e disponibilidade"],
    },
    retrospective: {
      flag: "retrospective",
      label: "Retrospectiva",
      act: "retrospective.open",
      ios: ["sparkles.rectangle.stack", "var(--dr2)", "Seu semestre em números"],
      android: ["Filled.AutoAwesomeMotion", "var(--p-magenta)", "Seu semestre em números"],
    },
  };
  const FIRST_TILES =
    "assistants commute enrollment calendar countdown progress certificate history paradoxo".split(
      " ",
    );
  const TILES = {
    ios: [...FIRST_TILES, "materials", "library", "retrospective"],
    android: [...FIRST_TILES, "library", "materials", "retrospective"],
  };

  const shortcuts = (app) =>
    TILES[app.platform]
      .map((id) => ({ id, ...SHORTCUTS[id] }))
      .filter(({ flag }) => !flag || app.flags[flag])
      .map((shortcut) => {
        const [icon, tint, hint] = shortcut[app.platform];
        return { ...shortcut, icon, tint, hint };
      });

  const SETTINGS = [
    {
      label: "Configurações",
      hint: () => "tema, notificações, dados",
      act: "go:settings",
      ios: ["gearshape", "#8e8e93"],
      android: ["Filled.Settings", "var(--outline)"],
    },
    {
      label: "Sobre o aplicativo",
      hint: ({ version, build }) => `versão ${version} · build ${build}`,
      act: "sheet:me.about",
      ios: ["info.circle", "#0a84ff"],
      android: ["Filled.Info", "var(--p-indigo)"],
    },
    {
      label: "Erros & sugestões",
      hint: () => "fale com os mantenedores",
      act: "sheet:me.feedback",
      ios: ["ladybug", "var(--tangerine)"],
      android: ["Filled.BugReport", "var(--p-amber)"],
    },
    {
      label: "Licenças open source",
      hint: () => "pacotes open source",
      act: "go:licenses",
      ios: ["c.circle", "#7a5ad0"],
      android: ["Filled.Copyright", "var(--p-violet)"],
    },
  ];

  const CREDIT = `feito com <b>♥</b> em Feira de Santana`;

  // ---------- Hub · iOS ----------

  const iosStat = (label, value, sub, extra = "") =>
    `<span><small>${label}</small><b>${value}${when(sub, `<em>${sub}</em>`)}</b>${extra}</span>`;

  function iosScore(me) {
    const program = shownProgram(me);
    const several = me.programs.length > 1;
    const delta = visibleDelta(program);
    const content = iosStat(
      several ? esc(program.track) : "Score",
      format.grade(program.value),
      several ? sf("arrow.trianglehead.2.clockwise", 10, { weight: "semibold" }) : "",
      when(
        delta != null,
        `<i class="${delta < 0 ? "falling" : ""}">${sf(delta < 0 ? "arrow.down" : "arrow.up", 8.5, { weight: "bold" })}${delta < 0 ? "−" : "+"}${format.grade(Math.abs(delta))}</i>`,
      ),
    );
    return several
      ? `<button data-act="me.nextProgram" aria-label="Ver o coeficiente do outro programa">${content}</button>`
      : content;
  }

  function iosHero(app, progress) {
    const { me } = app.data;
    const { student } = app.sample;
    const percent = attendance(app, progress);
    return `<section class="me-hero scale-in" style="--delay:.1s">${ui.mesh("rose")}<div class="me-hero-body">
      <button class="me-identity" data-act="me.editProfile" aria-label="Editar perfil">
        <span class="me-portrait">${avatar(student.name || "Estudante", me.photo, 62)}<i class="me-pencil">${sf("pencil", 11, { weight: "bold" })}</i></span>
        <span class="me-who"><strong>${esc(student.name || "Estudante")}</strong>${when(me.hasProfile, `<span>${esc(student.course)}</span>`)}${when(me.loaded && me.hasCampus, `<small>${esc(student.campus)}</small>`)}</span>
      </button>
      <div class="me-stats">${iosScore(me)}
        ${iosStat("Frequência", percent ?? "—", percent == null ? "" : "%")}
        ${iosStat("Semestre", progress?.week ?? "—", progress ? `/ ${progress.weeks} sem` : "")}</div>
    </div></section>`;
  }

  function iosSemester({ week, weeks, percent, start, end }) {
    const block = (index) => {
      const state = index < week - 1 ? "done" : index === week - 1 ? "current" : "";
      const opacity = state === "done" ? ` style="opacity:${0.32 + (index / weeks) * 0.5}"` : "";
      return `<i class="${state}"${opacity}></i>`;
    };
    return `<section class="me-semester fade-up" style="--delay:.2s">
      <header><strong>Semana <b>${week}</b> de ${weeks}</strong><span>${percent}%</span></header>
      <div class="me-blocks">${each(Array.from({ length: weeks }), (_, index) => block(index))}</div>
      <footer><span>Início · ${start}</span><span>Fim · ${end}</span></footer></section>`;
  }

  const iosTile = ({ id, icon, tint, label, hint, tag, act }) =>
    `<button class="me-tile press" data-key="${id}" data-act="${act}" style="--tint:${tint}"><header><i>${sf(icon, 20)}</i>${when(tag, `<em class="me-tag">${tag}</em>`)}</header><strong>${label}</strong>${when(hint, `<small>${hint}</small>`)}</button>`;

  const iosSettingsRow = ({ label, hint, act, ios: [icon, tint] }, info) =>
    `<button data-act="${act}"><i style="background:${tint}">${sf(icon, 15)}</i><span><strong>${esc(label)}</strong><small>${hint(info)}</small></span>${sf("chevron.right", 11, { weight: "semibold" })}</button>`;

  function iosHub(app) {
    const { me } = app.data;
    const info = appInfo(app);
    const progress = me.loaded ? semesterProgress(app) : null;
    const body = `<div class="me-body">${iosHero(app, progress)}
      ${when(progress, progress && iosSemester(progress))}
      <section class="fade-up" style="--delay:.28s"><h2>Atalhos</h2><div class="me-grid">${each(shortcuts(app), iosTile)}</div></section>
      <section class="fade-up" style="--delay:.36s"><h2>Definições</h2><div class="me-settings">${each(SETTINGS, (row) => iosSettingsRow(row, info))}</div></section>
      <button class="me-sign-out press fade-up" style="--delay:.44s" data-act="me.askToSignOut"${me.signingOut ? " disabled" : ""}>${
        me.signingOut
          ? ui.activity(app, 16, "currentColor")
          : sf("rectangle.portrait.and.arrow.right", 14, { weight: "semibold" })
      }Sair da conta</button>
      <p class="me-footer fade-up" style="--delay:.5s">UNES v${info.version} · ${CREDIT}</p></div>`;
    return ui.page(app, {
      className: "me-hub",
      title: "Eu",
      large: true,
      backdrop: `<div class="me-wash">${ui.mesh("rose", { intensity: 0.55 })}</div>`,
      body,
    });
  }

  // ---------- Hub · Android ----------

  function androidScore(me) {
    const program = shownProgram(me);
    const several = me.programs.length > 1;
    const delta = visibleDelta(program);
    const tag = several ? "button" : "span";
    const footer =
      delta == null
        ? "<em>geral</em>"
        : `<em class="${delta < 0 ? "falling" : "rising"}">${md(delta < 0 ? "Filled.ArrowDownward" : "Filled.ArrowUpward", 14)}${format.grade(Math.abs(delta))}</em>`;
    return `<${tag}${when(several, ' data-act="me.nextProgram"')}><small>${several ? esc(program.track) : "Score"}</small><b>${program.value == null ? "–" : format.grade(program.value)}${when(several, md("Filled.Autorenew", 13))}</b>${footer}</${tag}>`;
  }

  function androidHero(app, progress) {
    const { me } = app.data;
    const { student } = app.sample;
    const percent = attendance(app, progress);
    return `<section class="me-hero">${ui.mesh("hero")}<div class="me-hero-body">
      <button class="me-identity" data-act="me.editProfile" aria-label="Editar perfil">
        <span class="me-portrait">${avatar(student.firstName, me.photo, 66)}<i class="me-pencil">${md("Filled.Edit", 13)}</i></span>
        <span class="me-who"><strong>${esc(student.name)}</strong><span>${esc(student.course)}</span><em class="me-campus">${md("Filled.School", 14)}${esc(me.hasCampus ? student.campus : "UEFS")}</em></span>
      </button><hr>
      <div class="me-stats">${androidScore(me)}
        <span><small>Frequência</small><b>${percent ?? "–"}${when(percent != null, "<i>%</i>")}</b><em>presença</em></span>
        <span><small>Semestre</small><b>${progress ? `${me.ordinal}º` : "–"}</b><em>atual</em></span></div>
    </div></section>`;
  }

  const androidSemester = ({
    week,
    weeks,
    percent,
    start,
    end,
  }) => `<section class="me-semester fade-up" style="--delay:.2s">
    <header><strong>Semana <b>${week}</b> de ${weeks}</strong>${when(week >= weeks, `<em>${md("Filled.Flag", 13)}Última</em>`)}<span>${percent}%</span></header>
    <div class="me-meter"><i style="width:${percent}%"></i></div>
    <footer>${md("Outlined.Flag", 15)}<span>Início · <b>${start}</b></span><span>Fim · <b>${end}</b></span>${md("Filled.SportsScore", 15)}</footer></section>`;

  const androidTile = ({ id, icon, tint, label, hint, tag, act }) =>
    `<button class="me-tile press" data-key="${id}" data-act="${act}" style="--tint:${tint}"><header><i>${md(icon, 21)}</i>${when(tag, `<em class="me-tag">${tag}</em>`)}</header><strong>${label}</strong>${when(hint, `<small>${hint}</small>`)}</button>`;

  const androidSettingsRow = ({ label, hint, act, android: [icon, tint] }, info) =>
    `<button data-act="${act}" class="${tint === "var(--outline)" ? "neutral" : ""}" style="--tint:${tint}"><i>${md(icon, 21)}</i><span><strong>${esc(label)}</strong><small>${hint(info)}</small></span>${md("Filled.ChevronRight", 20)}</button>`;

  function androidHub(app) {
    const { me } = app.data;
    const info = appInfo(app);
    const progress = semesterProgress(app);
    const header = `<div class="me-header"><h1>Eu</h1><p>Perfil, atalhos e definições</p></div>`;
    const body = `<div class="me-body">${when(
      me.loaded,
      `${androidHero(app, progress)}${when(progress, progress && androidSemester(progress))}<div class="me-gap"></div>`,
    )}
      <section class="fade-up" style="--delay:.28s"><h2>Atalhos</h2><div class="me-grid">${each(shortcuts(app), androidTile)}</div></section>
      <section class="fade-up" style="--delay:.38s"><h2>Definições</h2><div class="me-settings">${each(SETTINGS, (row) => androidSettingsRow(row, info))}</div></section>
      <button class="me-sign-out fade-up" style="--delay:.46s" data-act="me.askToSignOut">${md("Filled.Logout", 20)}Sair da conta</button>
      <p class="me-footer fade-up" style="--delay:.54s">UNES v${info.version} · build ${info.build}<br>${CREDIT}</p></div>`;
    return ui.page(app, { className: "me-hub", header, body });
  }

  // ---------- Edit profile ----------

  const LOCK_NOTE =
    "Vale só dentro do UNES. Documentos e tudo que vem da universidade continuam com o seu nome do portal — ";
  const SAVE_ERROR = "Não foi possível salvar. Verifique a conexão e tente de novo.";
  const previewName = ({ edit, portalName }) => edit.name.trim() || portalName;

  const nameInput = ({ edit }) =>
    `<input type="text" autocomplete="off" spellcheck="false" aria-label="Nome de exibição" placeholder="Como quer ser chamado" value="${esc(edit.name)}" data-input="me.typeName">`;

  function iosProfile(app) {
    const { me } = app.data;
    const { edit } = me;
    const photo = visiblePhoto(me);
    const save = edit.saving
      ? `<span class="nav-item">${ui.activity(app, 20)}</span>`
      : { text: "Salvar", act: "me.saveProfile", filled: true };
    return `${ui.sheetBar(app, {
      title: "Editar perfil",
      leading: { text: "Cancelar", act: "close", disabled: edit.saving },
      trailing: save,
    })}
      <div class="scroll"><div class="me-form">
        <div class="me-form-photo"><button data-act="dialog:me.photoSource" aria-hidden="true" tabindex="-1">${avatar(previewName(me), photo, 104)}<i>${sf("camera.fill", 13, { weight: "semibold" })}</i></button>
          <button data-act="dialog:me.photoSource">${photo ? "Alterar foto" : "Adicionar foto"}</button></div>
        <h3>Nome de exibição</h3>
        <div class="me-cells"><label>${nameInput(me)}</label>${when(edit.name.trim(), `<button data-act="me.clearName">${sf("arrow.uturn.backward", 17)}Voltar ao nome do portal</button>`)}</div>
        <p>${LOCK_NOTE}${esc(me.portalName)}.</p>${when(edit.failed, `<p class="me-error">${SAVE_ERROR}</p>`)}
      </div></div>`;
  }

  const androidSheetHeader = ({ icon, tint, title, subtitle, close = true, disabled }) =>
    `<header class="me-sheet-header" style="--tint:${tint}"><i>${md(icon, 26)}</i><div><strong>${title}</strong><small>${esc(subtitle)}</small></div>${when(close, `<button data-act="close" aria-label="Fechar"${disabled ? " disabled" : ""}>${md("Filled.Close", 21)}</button>`)}</header>`;

  function androidProfile(app) {
    const { me } = app.data;
    const { edit } = me;
    const photo = visiblePhoto(me);
    return `<div class="scroll"><div class="me-sheet">
      ${androidSheetHeader({ icon: "Filled.Face", tint: "var(--primary)", title: "Editar perfil", subtitle: "como o UNES te chama", disabled: edit.saving })}
      <div class="me-edit-photo"><div>${avatar(app.sample.student.firstName, photo, 108)}<button data-act="sheet:me.photoSource" aria-label="Alterar foto de perfil">${md("Filled.PhotoCamera", 19)}</button></div>
        ${when(photo, `<button class="me-remove-photo" data-act="me.removePhoto">${md("Filled.Delete", 17)}Remover foto</button>`)}</div>
      <h3>Nome de exibição</h3>
      <label class="me-field">${md("Filled.Badge", 21)}${nameInput(me)}${when(edit.name, `<button data-act="me.clearName" aria-label="Limpar nome">${md("Filled.Close", 16)}</button>`)}</label>
      ${when(edit.name.trim(), `<button class="me-restore" data-act="me.clearName">${md("Filled.History", 18)}Voltar ao nome do portal</button>`)}
      <p class="me-note">${md("Filled.Lock", 19)}<span>${LOCK_NOTE}<b>${esc(me.portalName)}</b>.</span></p>
      ${when(edit.failed, `<p class="me-note me-error">${md("Filled.ErrorOutline", 19)}<span>${SAVE_ERROR}</span></p>`)}
      <footer class="me-actions" style="--tint:var(--primary)"><button data-act="close"${edit.saving ? " disabled" : ""}>Cancelar</button><button class="go" data-act="me.saveProfile"${edit.saving ? " disabled" : ""}>${
        edit.saving ? ui.spinner(20, { width: 2.5 }) : `${md("Filled.Check", 19)}Salvar`
      }</button></footer>
    </div></div>`;
  }

  // Android's own sheet; iOS asks with a dialog.
  const androidPhotoSource = () => {
    const row = (icon, tint, title, hint, act) =>
      `<button data-act="${act}" style="--tint:${tint}"><i>${md(icon, 22)}</i><span><strong>${title}</strong><small>${hint}</small></span></button>`;
    return `<div class="me-source"><h3>Foto de perfil</h3><div>
      ${row("Filled.PhotoLibrary", "var(--p-teal)", "Escolher da galeria", "fotos do aparelho", "me.chooseFromLibrary")}
      ${row("Filled.PhotoCamera", "var(--p-amber)", "Tirar uma foto", "abre a câmera", "me.takePhoto")}</div></div>`;
  };

  const photoSourceDialog = (app) => ({
    title: "Foto de perfil",
    style: "sheet",
    className: "me-bubble",
    buttons: [
      { label: "Tirar foto", act: "me.takePhoto" },
      { label: "Escolher da galeria", act: "me.chooseFromLibrary" },
      ...(visiblePhoto(app.data.me)
        ? [{ label: "Remover foto atual", act: "me.removePhoto", role: "destructive" }]
        : []),
    ],
  });

  // A stand-in for the system camera. "denied" leaves the viewfinder black.
  const camera = (app, access) => `<div class="me-camera">
    <div class="me-viewfinder">${when(access !== "denied", picture({ index: 5, zoom: 1.6, x: 0, y: 0 }))}</div>
    <footer><button data-act="close">Cancelar</button><button class="shutter" data-act="${access === "denied" ? "none" : "me.photoTaken"}" aria-label="Tirar foto"></button><span></span></footer></div>`;

  // Drag to position, slide to zoom: the photo moves under a fixed circle.
  const cropStage = (crop) =>
    `<div class="me-stage" data-scrub="me.panPhoto"><div>${picture(crop)}</div><i></i><p>belisque para aproximar · arraste para posicionar</p></div>`;
  const zoomSlider = ({ zoom }) =>
    `<input type="range" min="${ZOOM.min}" max="${ZOOM.max}" step="0.01" value="${zoom}" aria-label="Zoom" data-input="me.zoomPhoto" style="--fill:${((zoom - ZOOM.min) / (ZOOM.max - ZOOM.min)) * 100}%">`;

  const iosCrop = (app) => {
    const { crop } = app.data.me;
    return `<div class="me-crop"><h2>Ajustar foto</h2>${cropStage(crop)}
      <div class="me-crop-bar"><div class="me-zoom">${sf("photo", 13, { weight: "regular" })}${zoomSlider(crop)}${sf("photo", 19, { weight: "regular" })}</div>
        <footer><button data-act="close">Cancelar</button><button class="go" data-act="me.confirmCrop">Concluir</button></footer></div></div>`;
  };

  const androidCrop = (app) => {
    const { crop } = app.data.me;
    const bar = `<header><button class="nav-item" data-act="close" aria-label="Cancelar">${md("Filled.Close", 24)}</button><h2>Ajustar foto</h2></header>`;
    if (crop.loading)
      return `<div class="me-crop">${bar}<div class="me-stage">${ui.spinner(40, { width: 4 })}</div></div>`;
    return `<div class="me-crop">${bar}${cropStage(crop)}
      <div class="me-crop-bar"><div class="me-zoom">${md("Filled.Image", 18)}${zoomSlider(crop)}${md("Filled.Image", 24)}</div>
        <button class="go" data-act="me.confirmCrop"${crop.exporting ? " disabled" : ""}>${crop.exporting ? ui.spinner(20, { width: 2.5 }) : `${md("Filled.Check", 20)}Concluir`}</button></div></div>`;
  };

  // ---------- About and feedback ----------

  function iosAbout(app) {
    const info = appInfo(app);
    const { copied } = app.data.me;
    const cell = (label, value, sub, mono = "") =>
      `<div class="${mono}"><small>${label}</small><strong class="clamp-1">${value}</strong><small>${sub}</small></div>`;
    return `<div class="scroll"><div class="me-about">
      <header><i>${sf("info.circle", 21)}</i><div><strong>Sobre o aplicativo</strong><small>versão, build e depuração</small></div><button data-act="close" aria-label="Fechar">${sf("xmark", 11, { weight: "semibold" })}</button></header>
      <section>${ui.mesh("rose", { intensity: 0.9 })}<div><i>U</i><span><strong>UNES</strong><small>o semestre da UEFS no bolso</small></span><b>${info.version}</b></div></section>
      <div class="me-cells-grid">${cell("Build", info.build, `origem · ${info.source}`)}${cell("Canal", info.channel, `versão ${info.version}`)}${cell("Aparelho", info.device, info.system)}${cell("Machine ID", `${info.machineId.slice(0, 9)}…`, "para depuração", "mono")}</div>
      <button class="me-copy press${copied ? " done" : ""}" data-act="me.copyInfo">${sf(copied ? "checkmark" : "doc.on.doc", 13, { weight: "semibold" })}${copied ? "Copiado para a área de transferência" : "Copiar informações de depuração"}</button>
      <p>${CREDIT}</p></div></div>`;
  }

  function androidAbout(app) {
    const info = appInfo(app);
    const { copied } = app.data.me;
    const cell = (label, value, sub, mono = "") =>
      `<div class="${mono}"><small>${label}</small><strong class="clamp-1">${value}</strong><em class="clamp-1">${sub}</em></div>`;
    return `<div class="scroll"><div class="me-about">
      ${androidSheetHeader({ icon: "Filled.Info", tint: "var(--p-indigo)", title: "Sobre o aplicativo", subtitle: "versão, build e depuração" })}
      <section>${ui.mesh("rose", { intensity: 0.7 })}<div><i>U</i><span><strong>UNES</strong><small class="clamp-2">o semestre da UEFS no bolso</small></span><b>${info.version}</b></div></section>
      <div class="me-cells-grid">${cell("Build", info.build, `origem · ${info.source}`)}${cell("Canal", info.channel, `versão ${info.version}`)}${cell("Aparelho", info.device, info.system)}${cell("Machine ID", info.machineId, "para depuração", "mono")}</div>
      <button class="me-copy" data-act="me.copyInfo">${md(copied ? "Filled.Check" : "Filled.ContentCopy", 20)}${copied ? "Copiado!" : "Copiar informações de depuração"}</button>
      <p>${CREDIT}</p></div></div>`;
  }

  // The app hands over to Mensagens on iOS and to the e-mail app on Android, with this text ready.
  function feedbackText(app) {
    const { version, build, device, machineId } = appInfo(app);
    const model = app.ios ? `${device} pt_BR` : `Google ${device} · Android 16 pt-BR`;
    return `UNES ${version}(${build}) - ${model}\nid: ${machineId}\nOs dados acima me ajudam a encontrar o erro, não apaga se puder :)`;
  }

  const iosFeedback = (app) =>
    `<div class="me-compose"><header><span></span><strong>Nova Mensagem</strong><button data-act="close">Cancelar</button></header><p>Para: <b>Mantenedores do UNES</b></p><div class="fill"></div><footer><span>${esc(feedbackText(app))}</span><button data-act="close" aria-label="Enviar">${sf("arrow.up", 15, { weight: "bold" })}</button></footer></div>`;

  const androidFeedback = (app) =>
    `<div class="me-compose"><header><button data-act="close" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>Escrever</strong><button data-act="close" aria-label="Enviar">${md("Filled.ArrowUpward", 24)}</button></header><p>Para <b>Mantenedores do UNES</b></p><p>Assunto</p><div class="fill">${esc(feedbackText(app))}</div></div>`;

  // ---------- Signing out ----------

  const iosSignOut = (app) => `<div class="me-out">
    <header><i>${sf("rectangle.portrait.and.arrow.right", 18)}</i><div><strong>Sair da conta?</strong><small class="clamp-1">Sessão · ${esc(app.sample.student.name)}</small></div></header>
    <p>Seus dados serão removidos deste aparelho. Você precisará entrar com as suas informações novamente para ver a matrícula, notas e mensagens.</p>
    <footer><button class="press" data-act="close">Cancelar</button><button class="go press" data-act="me.signOut">${sf("rectangle.portrait.and.arrow.right", 13, { weight: "semibold" })}Sair agora</button></footer></div>`;

  const androidSignOut = (app) => `<div class="me-sheet">
    ${androidSheetHeader({ icon: "Filled.Logout", tint: "var(--status-bad)", title: "Sair da conta?", subtitle: `Sessão · ${app.sample.student.name}`, close: false })}
    <p class="me-out-text">Você precisará entrar com as suas credenciais do SAGRES novamente para ver matrícula, notas e mensagens. Nada é guardado neste aparelho.</p>
    <footer class="me-actions" style="--tint:var(--status-bad)"><button data-act="close">Cancelar</button><button class="go" data-act="me.signOut">${md("Filled.Logout", 19)}Sair agora</button></footer></div>`;

  function iosFarewell(app) {
    if (app.data.me.farewell === "flash")
      return ui.page(app, {
        className: "me-farewell",
        scroll: false,
        body: `<div class="me-flash"><i>${sf("rectangle.portrait.and.arrow.right", 19)}</i>Encerrando sessão…</div>`,
      });
    return ui.page(app, {
      className: "me-farewell",
      scroll: false,
      body: `<div class="me-goodbye fade-up" data-key="goodbye"><div class="me-goodbye-mesh">${ui.mesh("rose", { intensity: 0.7 })}</div>
        <small>Sessão encerrada</small><h1>Até logo,<br><b>${esc(app.sample.student.firstName || "estudante")}.</b></h1>
        <p>Seus dados foram removidos deste aparelho. Quando quiser voltar, o idUEFS te espera.</p>
        <button class="press" data-act="me.signIn">Entrar com idUEFS${sf("arrow.right", 12, { weight: "semibold" })}</button>
        <em>UNES v${appInfo(app).version}</em></div>`,
    });
  }

  function androidFarewell(app) {
    if (app.data.me.farewell === "flash")
      return ui.page(app, {
        className: "me-farewell",
        scroll: false,
        body: `<div class="me-flash"><i>${md("Filled.Logout", 26)}</i><span>${ui.spinner(16, { color: "var(--status-bad)", track: "color-mix(in srgb, var(--on-background) 16%, transparent)" })}Encerrando sessão…</span></div>`,
      });
    return ui.page(app, {
      className: "me-farewell",
      scroll: false,
      body: `<div class="me-goodbye" data-key="goodbye"><div class="me-goodbye-mesh">${ui.mesh(["var(--magenta)", "var(--coral)"], { intensity: 0.5 })}</div>
        <small class="fade-up" style="--delay:.05s">Sessão encerrada</small>
        <h1 class="fade-up" style="--delay:.12s">Até logo,<br><b>${esc(app.sample.student.firstName || "Estudante")}</b>.</h1>
        <p class="fade-up" style="--delay:.22s">Sua sessão foi encerrada e os dados deste aparelho foram limpos. Quando quiser voltar, a sua matrícula te espera.</p>
        <div class="me-wiped"><i></i><span><strong>Dados locais limpos</strong><small>nada fica salvo neste aparelho</small></span></div>
        <div class="fade-up" style="--delay:.4s">${ui.button(app, "Entrar novamente", { arrow: true, action: "me.signIn" })}</div>
        <em class="fade-up" style="--delay:.5s">UNES v${appInfo(app).version}</em></div>`,
    });
  }

  // ---------- Behaviour ----------

  // The display name is the student's name everywhere in the app except on official documents.
  function rename(app, alternateName) {
    const { me } = app.data;
    me.alternateName = alternateName;
    const name = alternateName || me.portalName;
    Object.assign(app.sample.student, {
      name,
      firstName: name.split(" ")[0],
      initials: format.initials(name),
    });
  }

  const SAVED_TOAST = {
    name: (firstName) => `Agora o UNES te chama de ${firstName}`,
    restored: () => "Nome do portal restaurado",
    photo: () => "Foto de perfil atualizada",
    removed: () => "Foto de perfil removida",
  };

  // iOS confirms a save with a haptic only.
  function confirmSave(app, kind, options) {
    if (app.ios) return;
    app.toast(SAVED_TOAST[kind](app.sample.student.firstName), {
      icon: { android: "Filled.CheckCircle" },
      className: "me-toast",
      ...options,
    });
  }

  function applyEdit(app, { name, photoAction, photo }) {
    const { me } = app.data;
    const alternateName = name.trim();
    const nameChanged = alternateName !== me.alternateName;
    if (photoAction !== "keep") me.photo = photo;
    rename(app, alternateName);
    if (!nameChanged) return photoAction === "remove" ? "removed" : "photo";
    return alternateName ? "name" : "restored";
  }

  const isEditing = (app, edit) =>
    app.data.me.edit === edit && app.sheetStack.at(-1)?.name === "me.profile";

  // The offset never lets the circle see past the edge of the 3:2 photo.
  function moveCrop(crop, x, y) {
    const maxX = (crop.zoom * 1.5 - 1) / 2;
    const maxY = (crop.zoom - 1) / 2;
    crop.x = clamp(x, -maxX, maxX);
    crop.y = clamp(y, -maxY, maxY);
  }

  function startCrop(app, index) {
    const { me } = app.data;
    me.crop = { ...freshCrop(index), loading: app.android };
    app.sheet("me.crop");
    const { crop } = me;
    if (crop.loading) app.after(450, () => (crop.loading = false));
  }

  function stagePhoto(app) {
    const { me } = app.data;
    const { index, zoom, x, y } = me.crop;
    Object.assign(me.edit, {
      photoAction: "replace",
      photo: { index, zoom, x, y },
      failed: false,
    });
    app.closeSheet();
  }

  function sayGoodbye(app) {
    const { me, documents } = app.data;
    documents.saved = {};
    me.farewell = "flash";
    app.root("farewell");
    app.after(900, () => (me.farewell = "ready"));
  }

  const actions = {
    // Walks the Score to the student's next program.
    nextProgram(app) {
      const { me } = app.data;
      me.shown = (me.shown + 1) % me.programs.length;
    },
    // The iOS sheet needs the fetched profile, so before it lands the tap does nothing.
    editProfile(app) {
      if (app.data.me.hasProfile) app.sheet("me.profile");
    },
    typeName(app, arg, { value }) {
      Object.assign(app.data.me.edit, { name: value.slice(0, NAME_LIMIT), failed: false });
    },
    clearName(app) {
      Object.assign(app.data.me.edit, { name: "", failed: false });
    },
    chooseFromLibrary(app) {
      if (app.android) app.closeSheet();
      app.sheet("system.photos", "me.photoPicked");
    },
    photoPicked(app, file) {
      startCrop(app, Number(file.match(/\d+/)[0]) - 1);
    },
    // iOS asks for the camera the first time; Android's camera app needs no permission.
    takePhoto(app) {
      if (app.android) app.closeSheet().sheet("me.camera");
      else if (app.data.me.cameraAllowed) app.sheet("me.camera");
      else app.dialog("system.permission", CAMERA_PROMPT);
    },
    allowCamera(app) {
      app.data.me.cameraAllowed = true;
      app.sheet("me.camera");
    },
    denyCamera(app) {
      app.sheet("me.camera", "denied");
    },
    photoTaken(app) {
      app.closeSheet();
      startCrop(app, 5);
    },
    removePhoto(app) {
      Object.assign(app.data.me.edit, { photoAction: "remove", photo: null, failed: false });
    },
    panPhoto(app, arg, { el, x, y, phase }) {
      const { crop } = app.data.me;
      const circle = Math.min(el.offsetWidth, el.offsetHeight) * 0.72;
      if (phase === "start") crop.grip = { x, y, from: { x: crop.x, y: crop.y } };
      if (!crop.grip) return;
      const { grip } = crop;
      moveCrop(
        crop,
        grip.from.x + ((x - grip.x) * el.offsetWidth) / circle,
        grip.from.y + ((y - grip.y) * el.offsetHeight) / circle,
      );
      if (phase === "end") crop.grip = null;
    },
    zoomPhoto(app, arg, { value }) {
      const { crop } = app.data.me;
      const ratio = Number(value) / crop.zoom;
      crop.zoom = Number(value);
      moveCrop(crop, crop.x * ratio, crop.y * ratio);
    },
    confirmCrop(app) {
      const { crop } = app.data.me;
      if (app.ios) {
        stagePhoto(app);
        return;
      }
      crop.exporting = true;
      app.after(500, () => {
        if (app.data.me.crop === crop) stagePhoto(app);
      });
    },
    saveProfile(app) {
      const { me } = app.data;
      const { edit } = me;
      const nameChanged = edit.name.trim() !== me.alternateName;
      const photoChanged =
        edit.photoAction === "replace" || (edit.photoAction === "remove" && me.photo);
      if (!nameChanged && !photoChanged) {
        app.closeSheet();
        return;
      }
      Object.assign(edit, { saving: true, failed: false });
      app.after(1300, () => {
        edit.saving = false;
        if (app.offline || app.outcome === "me.save-error") {
          edit.failed = true;
          return;
        }
        const editing = isEditing(app, edit);
        const kind = applyEdit(app, edit);
        if (editing) app.closeSheet();
        confirmSave(app, kind);
      });
    },
    copyInfo(app) {
      const { me } = app.data;
      me.copied = true;
      app.cancel(me.copyTimer);
      me.copyTimer = app.after(1800, () => (me.copied = false));
    },
    // Android's sheet names the session owner, so it waits for the profile.
    askToSignOut(app) {
      if (app.ios || app.data.me.loaded) app.sheet("me.logout");
    },
    signOut(app) {
      app.closeSheet();
      if (app.android) {
        sayGoodbye(app);
        return;
      }
      const { me } = app.data;
      me.signingOut = true;
      app.theme = "system";
      app.after(700, () => {
        me.signingOut = false;
        if (app.outcome !== "me.logout-error") sayGoodbye(app);
      });
    },
    // iOS lands on the login with the welcome under it, Android on the welcome.
    signIn(app) {
      app.root("welcome");
      if (app.ios) app.push("login");
    },
  };

  const CAMERA_PROMPT = {
    title: "“UNES” gostaria de acessar a câmera",
    message:
      "A câmera tira sua foto de perfil, digitaliza folhas de material de estudo para envio em PDF e lê o QR code da página de entrada dos assistentes de IA.",
    action: "me.allowCamera",
    denied: "me.denyCamera",
  };

  // ---------- States ----------

  const hub = (change) => (app) => {
    app.tab("me");
    change?.(app, app.data.me);
  };
  // Runs after the state's first render, so what it is about is not below the fold.
  const scrollToEnd = (app, host) =>
    queueMicrotask(() => {
      const scroll = app.el.querySelector(`${host} .scroll`);
      if (!scroll) return;
      scroll.scrollTop = scroll.scrollHeight;
      app.trackScroll(scroll);
    });
  const hubEnd = (change) => (app) => {
    hub(change)(app);
    scrollToEnd(app, '.page[data-screen="me"]');
  };
  const on = (iso) =>
    hub((app) => {
      app.setNow(iso);
    });
  const withScore = (programs, shown = 0) =>
    hub((app, me) => {
      Object.assign(me, { programs, shown });
    });
  const TWO_PROGRAMS = [
    { track: "RUE", value: 9.0, delta: null },
    { track: "Graduação", value: 8.5, delta: 0.3 },
  ];

  const editing = (change) =>
    hub((app, me) => {
      app.sheet("me.profile");
      change?.(app, me);
    });
  const savedPhoto = (app, me) => {
    me.photo = freshCrop(1);
  };
  const cropping = (change) =>
    editing((app, me) => {
      me.crop = { ...freshCrop(5), ...change };
      app.sheet("me.crop");
    });
  const saved = (kind, change) =>
    hub((app, me) => {
      change(app, me);
      confirmSave(app, kind, { sticky: true });
    });
  const farewell = (stage, change) => (app) => {
    app.data.me.farewell = stage;
    change?.(app);
    app.root("farewell");
  };

  feature("me", {
    data: (app) => ({
      portalName: app.sample.student.name,
      alternateName: "",
      photo: null,
      // Whether the local database answered; iOS also fetches the profile, which offline misses.
      loaded: true,
      hasProfile: app.android || !app.offline,
      hasSemester: true,
      hasCampus: true,
      ordinal: 6,
      programs: [
        {
          track: null,
          value: app.sample.coefficient?.value ?? null,
          delta: app.sample.coefficient?.delta ?? null,
        },
      ],
      shown: 0,
      edit: freshEdit({ alternateName: "" }),
      crop: null,
      cameraAllowed: false,
      channel: "stable",
      copied: false,
      signingOut: false,
      farewell: "ready",
    }),
    screens: {
      me: { ios: iosHub, android: androidHub },
      farewell: { ios: iosFarewell, android: androidFarewell },
    },
    sheets: {
      "me.profile": {
        ios: iosProfile,
        android: androidProfile,
        detent: (app) => (app.ios ? "medium" : "fit"),
        onClose(app) {
          app.data.me.edit = freshEdit(app.data.me);
        },
      },
      "me.photoSource": { android: androidPhotoSource },
      "me.camera": { ios: camera, android: camera, detent: "full", statusBar: "light" },
      "me.crop": { ios: iosCrop, android: androidCrop, detent: "full", statusBar: "light" },
      "me.about": {
        ios: iosAbout,
        android: androidAbout,
        onClose(app) {
          app.data.me.copied = false;
        },
      },
      "me.feedback": { ios: iosFeedback, android: androidFeedback, detent: "full" },
      "me.logout": { ios: iosSignOut, android: androidSignOut },
    },
    dialogs: { "me.photoSource": photoSourceDialog },
    actions,
    outcomes: [
      ["me.save-error", "Profile: saving fails"],
      ["me.logout-error", "Sign out: the session does not clear (iOS)"],
    ],
    catalog: [
      {
        group: "Tabs",
        id: "me",
        title: "Eu",
        icon: "user-round",
        states: [
          { heading: "Hub" },
          { id: "me.populated", label: "Everything on", run: hub() },
          { id: "me.photo", label: "With a photo", run: hub(savedPhoto) },
          {
            id: "me.long-name",
            label: "Long name",
            run: hub((app) => {
              Object.assign(app.sample.student, {
                name: "Maria Eduarda Albuquerque de Vasconcelos",
                course: "Licenciatura em Letras com a Língua Inglesa e Literaturas",
              });
            }),
          },
          {
            id: "me.end",
            label: "Settings list and sign out",
            run: hubEnd(),
          },
          { heading: "Loading and missing data" },
          {
            id: "me.loading",
            label: "First moment",
            note: "iOS shows the session's name with empty numbers; Android hides the card until the profile is read.",
            run: hub((app, me) => {
              Object.assign(me, { loaded: false, hasProfile: false, programs: [] });
            }),
          },
          {
            id: "me.offline",
            label: "Opened offline",
            only: "ios",
            note: "The course comes from a request, so it is missing and the profile cannot be edited. Android reads both from its database.",
            run: hub((app, me) => {
              me.hasProfile = false;
            }),
          },
          {
            id: "me.unnamed",
            label: "No name yet",
            only: "ios",
            note: "Android waits for the name before drawing the card.",
            run: hub((app, me) => {
              Object.assign(app.sample.student, { name: "", firstName: "" });
              me.hasProfile = false;
            }),
          },
          {
            id: "me.no-semester",
            label: "No semester data",
            run: hub((app, me) => {
              Object.assign(me, { hasSemester: false, hasCampus: false, programs: [] });
            }),
          },
          { heading: "Semester" },
          {
            id: "me.semester-ahead",
            label: "Before it starts",
            run: on("2026-07-30T09:41"),
          },
          { id: "me.semester-first-week", label: "First week", run: on("2026-08-05T09:41") },
          { id: "me.semester-last-week", label: "Last week", run: on("2026-12-17T09:41") },
          { id: "me.semester-over", label: "Over", run: on("2026-12-22T09:41") },
          { heading: "Score" },
          {
            id: "me.score-falling",
            label: "Went down",
            run: withScore([{ track: null, value: 8.1, delta: -0.4 }]),
          },
          {
            id: "me.score-steady",
            label: "Did not move",
            run: withScore([{ track: null, value: 8.5, delta: 0.04 }]),
          },
          { id: "me.no-score", label: "No score yet", run: withScore([]) },
          {
            id: "me.two-programs",
            label: "Two programs",
            note: "Tapping the number goes to the next program.",
            run: withScore(TWO_PROGRAMS),
          },
          {
            id: "me.second-program",
            label: "Two programs, the other one",
            run: withScore(TWO_PROGRAMS, 1),
          },
          { heading: "Shortcuts" },
          {
            id: "me.flags-off",
            label: "Every flag off",
            run: hub((app) => {
              for (const flag of Object.keys(app.flags)) app.flags[flag] = false;
            }),
          },
          {
            id: "me.enrollment-off",
            label: "Enrollment and library off",
            run: hub((app) => {
              Object.assign(app.flags, { enrollment: false, library: false });
            }),
          },
          {
            id: "me.retrospective",
            label: "Retrospective open",
            note: "The tile shows only for the week the retrospective is open.",
            run: hubEnd((app) => {
              app.flags.retrospective = true;
            }),
          },
          { heading: "About and feedback" },
          { id: "me.about", label: "About", run: hub((app) => app.sheet("me.about")) },
          {
            id: "me.about-copied",
            label: "Debug info copied",
            run: hub((app, me) => {
              me.copied = true;
              app.sheet("me.about");
            }),
          },
          {
            id: "me.about-testflight",
            label: "TestFlight build",
            only: "ios",
            note: "Android only tells store builds from debug builds.",
            run: hub((app, me) => {
              me.channel = "testflight";
              app.sheet("me.about");
            }),
          },
          {
            id: "me.about-development",
            label: "Development build",
            run: hub((app, me) => {
              me.channel = "development";
              app.sheet("me.about");
            }),
          },
          {
            id: "me.feedback",
            label: "Bugs and suggestions",
            note: "iOS opens Mensagens and Android the e-mail app, with the device data filled in.",
            run: hub((app) => app.sheet("me.feedback")),
          },
        ],
      },
      {
        group: "Account",
        id: "profile",
        title: "Perfil",
        icon: "user-round",
        states: [
          { heading: "Edit" },
          { id: "profile.edit", label: "No photo, portal name", run: editing() },
          {
            id: "profile.customised",
            label: "Display name and photo set",
            run: hub((app, me) => {
              savedPhoto(app, me);
              rename(app, "Mari Nogueira");
              me.edit = freshEdit(me);
              app.sheet("me.profile");
            }),
          },
          {
            id: "profile.typing",
            label: "Typing a name",
            run: editing((app, me) => {
              me.edit.name = "Mari";
              app.showKeyboard();
            }),
          },
          {
            id: "profile.name-limit",
            label: "Name at 24 characters",
            note: "The field stops accepting text there.",
            run: editing((app, me) => {
              me.edit.name = "Mariana Nogueira dos San";
              app.showKeyboard();
            }),
          },
          { heading: "Photo" },
          {
            id: "profile.photo-source",
            label: "Where the photo comes from",
            run: editing((app) =>
              app.ios ? app.dialog("me.photoSource") : app.sheet("me.photoSource"),
            ),
          },
          {
            id: "profile.photo-source-remove",
            label: "Remove among the choices",
            only: "ios",
            note: "Android removes the photo from a button under it.",
            run: editing((app, me) => {
              savedPhoto(app, me);
              app.dialog("me.photoSource");
            }),
          },
          {
            id: "profile.camera-permission",
            label: "Camera permission",
            only: "ios",
            note: "Android hands over to the camera app, which needs no permission.",
            run: editing((app) => app.dialog("system.permission", CAMERA_PROMPT)),
          },
          {
            id: "profile.camera-denied",
            label: "Camera denied",
            only: "ios",
            note: "The system camera opens black; UNES has no message of its own.",
            run: editing((app) => app.sheet("me.camera", "denied")),
          },
          { id: "profile.camera", label: "Camera", run: editing((app) => app.sheet("me.camera")) },
          {
            id: "profile.library",
            label: "Photo library",
            run: editing((app) => app.sheet("system.photos", "me.photoPicked")),
          },
          {
            id: "profile.crop-loading",
            label: "Reading the photo",
            only: "android",
            note: "iOS shows an empty stage for an instant instead.",
            run: cropping({ loading: true }),
          },
          { id: "profile.crop", label: "Adjusting the photo", run: cropping() },
          {
            id: "profile.crop-zoomed",
            label: "Zoomed in and moved",
            run: cropping({ zoom: 2.1, x: 0.35, y: 0.3 }),
          },
          {
            id: "profile.crop-saving",
            label: "Cutting the photo",
            only: "android",
            note: "iOS cuts it at once.",
            run: cropping({ exporting: true }),
          },
          {
            id: "profile.photo-staged",
            label: "New photo, not saved",
            run: editing((app, me) => {
              Object.assign(me.edit, { photoAction: "replace", photo: freshCrop(5) });
            }),
          },
          {
            id: "profile.photo-removed",
            label: "Photo removed, not saved",
            run: editing((app, me) => {
              savedPhoto(app, me);
              me.edit.photoAction = "remove";
            }),
          },
          { heading: "Save" },
          {
            id: "profile.saving",
            label: "Saving",
            run: editing((app, me) => {
              Object.assign(me.edit, {
                name: "Mari Nogueira",
                photoAction: "replace",
                photo: freshCrop(5),
                saving: true,
              });
            }),
          },
          {
            id: "profile.save-failed",
            label: "Could not save",
            run: editing((app, me) => {
              Object.assign(me.edit, { name: "Mari Nogueira", failed: true });
              scrollToEnd(app, ".sheet-panel");
            }),
          },
          {
            id: "profile.name-saved",
            label: "New name saved",
            note: "iOS confirms with a vibration only.",
            run: saved("name", (app) => rename(app, "Mari Nogueira")),
          },
          {
            id: "profile.photo-saved",
            label: "New photo saved",
            note: "iOS confirms with a vibration only.",
            run: saved("photo", (app, me) => {
              me.photo = freshCrop(5);
            }),
          },
          {
            id: "profile.name-restored",
            label: "Portal name restored",
            only: "android",
            note: "On iOS the sheet closes and the portal name is back, with no message.",
            run: saved("restored", (app) => rename(app, "")),
          },
          {
            id: "profile.photo-deleted",
            label: "Photo removal saved",
            only: "android",
            note: "On iOS the sheet closes and the initial is back, with no message.",
            run: saved("removed", (app, me) => {
              me.photo = null;
            }),
          },
        ],
      },
      {
        group: "Account",
        id: "logout",
        title: "Sair",
        icon: "log-out",
        states: [
          { heading: "Sign out" },
          {
            id: "logout.confirm",
            label: "Are you sure",
            run: hubEnd((app) => app.sheet("me.logout")),
          },
          {
            id: "logout.working",
            label: "Signing out",
            only: "ios",
            note: "Android covers the screen as soon as it is confirmed.",
            run: hubEnd((app, me) => {
              me.signingOut = true;
            }),
          },
          {
            id: "logout.failed",
            label: "Could not sign out",
            only: "ios",
            note: "The session is still in the Keychain, so the button comes back and the account stays. There is no message.",
            run: hubEnd(),
          },
          { heading: "Farewell" },
          {
            id: "farewell.closing",
            label: "Closing the session",
            run: (app) => {
              farewell("flash")(app);
              app.after(900, () => (app.data.me.farewell = "ready"));
            },
          },
          { id: "farewell.goodbye", label: "Goodbye", run: farewell("ready") },
          {
            id: "farewell.unnamed",
            label: "Goodbye without a name",
            run: farewell("ready", (app) => {
              app.sample.student.firstName = "";
            }),
          },
        ],
      },
    ],
  });
})();
