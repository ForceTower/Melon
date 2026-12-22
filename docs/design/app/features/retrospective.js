// Retrospectiva: a closed semester told as a story, its share image and its banner on Hoje.
// iOS only: Features/Retrospective
(() => {
  const { feature, ui } = window.UNES;
  const { esc, when, each, sf, format } = ui;

  // ---------- Model ----------

  const { grade } = format;
  const signed = (value) => `${value >= 0 ? "+" : "−"}${grade(Math.abs(value))}`;

  // The mirror's numbers for the last closed semester, plus the best rank among the student's
  // classes: the one number that needs the network.
  const deckOf = ({ sample: { coefficient }, offline }) => ({
    label: "2026.1",
    next: "2026.2",
    glance: { disciplines: 5, hours: 270 },
    grades: { mean: 8.6, best: 9.6, discipline: "Estruturas Discretas" },
    attendance: { percent: 94, missed: 16 },
    victory: { discipline: "Cálculo Diferencial I", grade: 5.8, viaFinal: true },
    score: {
      value: coefficient.value,
      previous: coefficient.value - coefficient.delta,
      series: [8.0, 7.7, 8.1, 8.2, 8.5],
    },
    turma: offline ? null : { discipline: "Estruturas Discretas", percentile: 88, cohort: 42 },
    failures: [],
  });

  const isFirst = (score) => score.previous == null;
  const deltaOf = (score) => (isFirst(score) ? 0 : score.value - score.previous);
  const isDown = (score) => deltaOf(score) < -0.005;

  // Who the closing speaks to.
  const profileOf = ({ score, failures }) => {
    if (!score || isFirst(score)) return "first";
    if (failures.length) return "tough";
    return isDown(score) ? "down" : "up";
  };

  // A card is only there when its numbers are.
  const cardsOf = (deck) => [
    "opening",
    ...["grades", "attendance", "victory", "score", "turma"].filter((id) => deck[id]),
    "closing",
  ];
  const currentCard = ({ deck, index }) => cardsOf(deck)[index];

  const DWELL = 7;
  // Paused motion stands for Reduce Motion: bars full and no advancing alone.
  const isStill = ({ reduceMotion }) => reduceMotion || document.body.classList.contains("paused");

  // ---------- Pieces ----------

  const gap = '<div class="ret-gap"></div>';
  const wordmark = (size) =>
    `<span class="ret-mark" style="font-size:${size}px">unes<i></i></span>`;
  const eyebrow = (text) => `<p class="ret-eyebrow fade-up" style="--delay:.05s">${esc(text)}</p>`;
  const caption = (text, delay) =>
    `<p class="ret-caption fade-up" style="--delay:${delay}s">${esc(text)}</p>`;

  // A number that counts up from zero, in CSS. Grades count in tenths.
  function countUp(value, { decimals = 0, suffix = "", delay = 0.12, duration = 1.15 } = {}) {
    const text = decimals ? grade(value) : String(value);
    const to = decimals ? Math.floor(value * 10 + 1e-9) : value;
    return `<span class="ret-count${decimals ? " tenths" : ""}" role="img" aria-label="${text}${suffix}" style="--to:${to};--delay:${delay}s;--for:${duration}s">${suffix}</span>`;
  }

  const shell = (name, mesh, dim, content) =>
    `<div class="ret-shell ret-is-${name}">${ui.mesh(mesh)}<div class="ret-dim" style="--dim:${dim * 100}%"></div><div class="ret-content">${content}</div></div>`;

  function scoreChart({ series }, down) {
    const [width, height] = [260, 92];
    const [min, max] = [Math.min(...series) - 0.4, Math.max(...series) + 0.4];
    const points = series.map((value, index) => [
      (index / (series.length - 1)) * width,
      height - ((value - min) / (max - min)) * height,
    ]);
    const line = points.map((point) => point.join(",")).join(" ");
    const [x, y] = points.at(-1);
    return `<svg class="ret-chart${down ? " down" : ""}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
      <polygon points="${line} ${width},${height} 0,${height}"/><polyline points="${line}" pathLength="1"/>
      <circle class="dot" cx="${x}" cy="${y}" r="6.5"/><circle class="ping" cx="${x}" cy="${y}" r="5.5"/></svg>`;
  }

  const trendChip = (score) =>
    isFirst(score)
      ? `<span class="ret-chip first fade-up" style="--delay:.62s">${sf("sparkle", 12, { weight: "bold" })}Seu ponto de partida</span>`
      : `<span class="ret-chip ${isDown(score) ? "down" : "up"} fade-up" style="--delay:.62s">${sf("arrowtriangle.up.fill", 11, { weight: "regular" })}${signed(deltaOf(score))} neste semestre</span>`;

  // ---------- The cards ----------

  const openingCard = ({ label, glance }) =>
    shell(
      "opening",
      "warm",
      0.66,
      `${eyebrow("Retrospectiva do Semestre")}${gap}
      <h1 class="fade-up" style="--delay:.18s">${label}</h1>
      <h2 class="fade-up" style="--delay:.42s">O seu semestre, revisitado.</h2>${gap}
      <div class="ret-glance fade-up" style="--delay:.6s">
        <span><b>${countUp(glance.disciplines, { delay: 0.5, duration: 1 })}</b>disciplinas</span>
        <span><b>${countUp(glance.hours, { delay: 0.62, duration: 1 })}</b>horas de aula</span></div>`,
    );

  const gradesCard = ({ grades: { mean, best, discipline } }) =>
    shell(
      "grades",
      "sun",
      0.74,
      `${eyebrow("Suas notas")}${gap}
      <p class="ret-lead fade-up" style="--delay:.16s">Sua média no semestre foi</p>
      <div class="ret-big">${countUp(mean, { decimals: 1, delay: 0.34 })}</div>${gap}
      <div class="ret-best fade-up" style="--delay:.56s"><i>${sf("star", 20)}</i><div><small>Sua maior nota</small><p><b>${grade(best)}</b>em ${esc(discipline)}</p></div></div>`,
    );

  const missedHeadline = (missed) =>
    missed === 0
      ? "Você não perdeu nenhuma hora de aula."
      : `Você faltou só ${missed === 1 ? "1 hora" : `${missed} horas`} o semestre todo.`;
  const attendanceNote = (percent) =>
    percent >= 95
      ? "Você quase não perdeu aula."
      : percent >= 90
        ? "Presença firme do começo ao fim do semestre."
        : "Mesmo nos dias difíceis, você continuou aparecendo.";

  const attendanceCard = ({ attendance: { percent, missed } }) =>
    shell(
      "attendance",
      "cool",
      0.74,
      `${eyebrow("Presença & consistência")}${gap}
      <div class="ret-ring" style="--off:${1 - percent / 100}"><svg width="214" height="214" viewBox="0 0 214 214" aria-hidden="true"><circle cx="107" cy="107" r="100"/><circle class="value" cx="107" cy="107" r="100" pathLength="1"/></svg><div><b>${countUp(percent, { suffix: "%", delay: 0.38, duration: 1.25 })}</b>de presença</div></div>${gap}
      <h3 class="fade-up" style="--delay:.62s">${missedHeadline(missed)}</h3>${caption(attendanceNote(percent), 0.78)}`,
    );

  const victoryCard = ({ victory: { discipline, grade: value, viaFinal } }) =>
    shell(
      "victory",
      "warm",
      0.78,
      `${eyebrow("Sua maior virada")}${gap}
      <span class="ret-passed fade-up" style="--delay:.16s">${sf("checkmark", 13, { weight: "heavy" })}${viaFinal ? "Aprovada na Final" : "Aprovada"}</span>
      <h2 class="fade-up" style="--delay:.28s">${esc(discipline)}</h2>
      <p class="ret-final fade-up" style="--delay:.5s">Nota final<b>${grade(value)}</b></p>${gap}
      ${caption(viaFinal ? "A matéria que mais tirou seu sono. Você foi pra Final e passou. Isso conta muito." : "A disciplina que mais te fez suar — e você fechou.", 0.66)}`,
    );

  const scoreCaption = (score) =>
    isFirst(score)
      ? "Ainda não dá pra comparar — este é o primeiro. A partir de agora, cada semestre conta uma história."
      : isDown(score)
        ? "O Score oscila, como todo semestre. O que importa é que você segue no jogo."
        : "Subiu. Cada disciplina fechada empurrou esse número pra cima.";

  const scoreCard = ({ score }) =>
    shell(
      "score",
      isDown(score) ? "sun" : "fresh",
      0.72,
      `${eyebrow(isFirst(score) ? "Seu Score" : "Seu Score acumulado")}${gap}
      <div class="ret-score"><div class="ret-big">${countUp(score.value, { decimals: 1, delay: 0.34 })}</div>${trendChip(score)}
        <div class="ret-trend fade-up" style="--delay:.8s">${isFirst(score) ? '<i class="ret-start"></i><small>Começa aqui. O resto é história.</small>' : scoreChart(score, isDown(score))}</div></div>${gap}
      ${caption(scoreCaption(score), 0.9)}`,
    );

  const turmaCard = ({ turma: { discipline, percentile, cohort } }) =>
    shell(
      "turma",
      "sun",
      0.72,
      `${eyebrow("Você e a turma")}${gap}
      <p class="ret-lead fade-up" style="--delay:.16s">Sua melhor marca ficou acima de</p>
      <div class="ret-big">${countUp(percentile, { suffix: "%", delay: 0.34 })}</div>
      <h3 class="fade-up" style="--delay:.56s">da turma em ${esc(discipline)}</h3>${gap}
      ${caption(`Entre ${cohort} alunos com nota publicada.`, 0.72)}`,
    );

  const CLOSING = {
    first: () => ["Primeiro semestre no bolso.", "Ficou pra trás — e foi só o começo."],
    tough: ({ label, next }) => [
      `${label} foi pesado. Você chegou até aqui.`,
      `${next} te espera — com tudo que você aprendeu no caminho.`,
    ],
    down: ({ label, next }) => [
      `${label} teve seus perrengues.`,
      `Nem todo semestre é de subida — e tá tudo bem. ${next} te espera.`,
    ],
    up: ({ label }) => [`${label}, foi lindo.`, "Mais um semestre no bolso. Bora pro próximo."],
  };

  // [label, value, small print]
  const recap = ({ grades, score, glance, attendance }) =>
    [
      grades && ["Média", grade(grades.mean)],
      score && ["Score", grade(score.value), isFirst(score) ? "1º" : signed(deltaOf(score))],
      ["Disciplinas", glance.disciplines],
      attendance && ["Presença", attendance.percent, "%"],
    ].filter(Boolean);

  function closingCard(deck) {
    const [headline, text] = CLOSING[profileOf(deck)](deck);
    return shell(
      "closing",
      "warm",
      0.72,
      `<header class="fade-up" style="--delay:.05s">${wordmark(22)}<span>${deck.label}</span></header>${gap}
      <h2 class="fade-up" style="--delay:.16s">${headline}</h2>${caption(text, 0.4)}
      <div class="ret-recap fade-up" style="--delay:.56s">${each(recap(deck), ([label, value, extra]) => `<div><small>${label}</small><p><b>${value}</b>${extra ?? ""}</p></div>`)}</div>
      ${when(deck.failures.length, `<p class="ret-retakes fade-up" style="--delay:.66s">${deck.failures.length} pra refazer. ${deck.next} é sua.</p>`)}${gap}
      <button class="ret-share-button fade-up" style="--delay:.8s" data-act="retrospective.share">${sf("square.and.arrow.up", 15, { weight: "bold" })}Compartilhar retrospectiva</button>`,
    );
  }

  const CARDS = {
    opening: openingCard,
    grades: gradesCard,
    attendance: attendanceCard,
    victory: victoryCard,
    score: scoreCard,
    turma: turmaCard,
    closing: closingCard,
  };

  // ---------- The player ----------

  // The bar of the card on screen runs in CSS from where it was last held.
  function runningBar(app, story) {
    if (isStill(story)) return '<b style="width:100%"></b>';
    if (story.playback === "playing" && !app.frozen)
      return `<b class="run" data-key="run${story.run}" style="--from:${(story.elapsed / DWELL) * 100}%;--left:${DWELL - story.elapsed}s"></b>`;
    const elapsed = app.frozen && story.playback === "playing" ? DWELL * 0.4 : story.elapsed;
    return `<b style="width:${Math.min(100, (elapsed / DWELL) * 100)}%"></b>`;
  }

  function chrome(app, story, cards) {
    const bar = (index) =>
      index < story.index
        ? '<b style="width:100%"></b>'
        : index === story.index
          ? runningBar(app, story)
          : "";
    const sharing = app.sheetStack.some(({ name }) => name === "retrospective.share");
    return `<div class="ret-chrome"><div class="ret-bars">${each(cards, (_, index) => `<i>${bar(index)}</i>`)}</div>
      <div class="ret-tools"><button data-act="retrospective.close" aria-label="Fechar">${sf("xmark", 16, { weight: "bold" })}</button><span></span>${when(story.playback === "paused" && !sharing, "<em>Pausado</em>")}<button data-act="retrospective.share" aria-label="Compartilhar">${sf("square.and.arrow.up", 16, { weight: "bold" })}</button></div></div>`;
  }

  // Shown once a semester, before the story starts.
  const announce = ({ label, glance }) =>
    `<div class="ret-announce" data-key="announce">${ui.mesh("warm")}<div class="ret-dim"></div>
      <div class="ret-reveal"><div class="fade-up" style="--delay:.15s">${wordmark(22)}</div>
        <p class="lead fade-up" style="--delay:.34s">Chegou a hora de olhar pra trás.</p>
        <p class="kicker fade-up" style="--delay:.52s">Sua Retrospectiva</p>
        <h1 class="fade-up" style="--delay:.68s">${label}</h1>
        <p class="sub fade-up" style="--delay:.9s">${glance.disciplines} disciplinas, ${glance.hours} horas e uma porção de conquistas. Vem ver.</p>
        <button class="ret-enter fade-up" style="--delay:1.12s" data-act="retrospective.enter">Começar${sf("arrow.right", 14, { weight: "bold" })}</button>
        <p class="hint fade-up" style="--delay:1.28s">Toque pra avançar · segure pra pausar</p></div>
      <button class="ret-skip" data-act="retrospective.enter">Pular</button></div>`;

  const empty = `<div class="ret-empty"><h2>Nada por aqui ainda</h2><p>Este semestre ainda não está espelhado neste aparelho.</p><button data-act="retrospective.close">Fechar</button></div>`;

  function player(app) {
    const { retrospective: story } = app.data;
    const { deck, index, previous } = story;
    if (!deck) return ui.page(app, { className: "ret-screen", scroll: false, body: empty });
    const cards = cardsOf(deck);
    // The card being left stays under the one arriving, so the change is a crossfade.
    const layers = [previous, index].filter((layer) => layer != null);
    const body = `${each(layers, (layer) => `<section class="ret-card" data-key="card${layer}">${CARDS[cards[layer]](deck)}</section>`)}
      <div class="ret-press${currentCard(story) === "closing" ? " short" : ""}" data-scrub="retrospective.press"></div>
      ${chrome(app, story, cards)}${when(!story.seen, announce(deck))}`;
    return ui.page(app, { className: "ret-screen", scroll: false, body });
  }

  // ---------- Share ----------

  const missedStory = (missed) =>
    missed === 0
      ? "Não perdi nenhuma hora de aula"
      : `Faltei só ${missed === 1 ? "1 hora" : `${missed} horas`} o semestre todo`;

  // One 9:16 frame per card: [mesh, kicker, number, unit, line].
  const FRAMES = {
    opening: ({ glance }) => [
      "warm",
      "Meu semestre em números",
      glance.disciplines,
      "disc.",
      `${glance.hours} horas de aula`,
    ],
    grades: ({ grades }) => [
      "sun",
      "Minha média no semestre",
      grade(grades.mean),
      "",
      `Maior nota ${grade(grades.best)} · ${grades.discipline}`,
    ],
    attendance: ({ attendance }) => [
      "cool",
      "Presença no semestre",
      attendance.percent,
      "%",
      missedStory(attendance.missed),
    ],
    score: ({ score }) => [
      isDown(score) ? "sun" : "fresh",
      "Meu Score",
      grade(score.value),
      "",
      isFirst(score) ? "Meu primeiro Score" : `${signed(deltaOf(score))} neste semestre`,
    ],
    turma: ({ turma }) => [
      "sun",
      "Você e a turma",
      turma.percentile,
      "%",
      `acima da turma em ${turma.discipline}`,
    ],
  };

  function frameContent(deck, card) {
    if (card === "victory") {
      const { discipline, grade: value, viaFinal } = deck.victory;
      return `<small>Minha maior virada</small><strong>${esc(discipline)}</strong><p>${viaFinal ? "Aprovada na Final" : "Aprovada"} · nota ${grade(value)}</p>`;
    }
    if (card === "closing")
      return `<h1>${deck.label}</h1><div>${each(recap(deck), ([label, value]) => `<span><small>${label}</small><b>${value}${when(label === "Presença", "%")}</b></span>`)}</div>`;
    const [, kicker, big, unit, line] = FRAMES[card](deck);
    return `<small>${kicker}</small><p class="big"><b>${big}</b>${unit}</p><p>${esc(line)}</p>`;
  }

  function shareSheet(app) {
    const { retrospective: story } = app.data;
    const card = currentCard(story);
    const mesh = FRAMES[card]?.(story.deck)[0] ?? "warm";
    return `<div class="ret-share"><header><strong>Compartilhar</strong><small>Formato Story · 9:16</small></header>
      <div class="ret-frame"><article>${ui.mesh(mesh)}<div class="ret-dim"></div><div>
        <header>${wordmark(20)}<span>Retrospectiva</span></header>${gap}<section>${frameContent(story.deck, card)}</section>${gap}
        <footer><b>${esc(app.sample.student.firstName)}</b>${story.deck.label}</footer></div></article></div>
      <button data-act="retrospective.shareOut">${sf("square.and.arrow.up", 15, { weight: "bold" })}Compartilhar imagem</button></div>`;
  }

  // ---------- The banner on Hoje ----------

  // Five flecks that fall over the banner: [left, color, seconds, drift, where one rests when still].
  const CONFETTI = [
    ["12%", "var(--amber)", 3, -30, "38%"],
    ["34%", "#5ce07a", 3.3, 18, "14%"],
    ["58%", "var(--coral)", 3.6, -12, "30%"],
    ["80%", "var(--peach)", 3.9, 24, "56%"],
    ["92%", "var(--magenta)", 4.2, -20, "24%"],
  ];

  const announcement = ({ label }) =>
    `<div class="ret-banner">${ui.mesh("warm")}<div class="ret-banner-veil"></div>
      ${each(CONFETTI, ([left, color, seconds, drift, rest]) => `<i class="ret-fleck" style="left:${left};--rest:${rest};--drift:${drift}px;background:${color};animation-duration:${seconds}s"></i>`)}
      <div class="ret-banner-body"><p class="eyebrow-line"><i></i>Novidade · semestre encerrado</p>
        <div class="ret-banner-title"><div><h3>Sua Retrospectiva chegou</h3><p>Um resumo do seu ${label}, feito pra guardar e compartilhar.</p></div><b>${label}</b></div>
        <button class="ret-banner-go press" data-act="retrospective.open">Ver retrospectiva${sf("arrow.right", 13, { weight: "bold" })}</button></div>
      <button class="ret-banner-close" data-act="retrospective.dismissBanner" aria-label="Fechar">${sf("xmark", 10, { weight: "bold" })}</button></div>`;

  const seenRow = ({ label }) =>
    `<button class="ret-seen press" data-act="retrospective.open"><i>${ui.mesh("warm")}</i><span><strong>Retrospectiva ${label}</strong><small>Você já viu · toque pra rever</small></span><em>${sf("chevron.right", 12, { weight: "bold" })}</em></button>`;

  // Dismissing only hides the announcement; once seen, the row stays while the story is open.
  window.UNES.parts.retrospectiveCard = (app) => {
    const { deck, seen, dismissed } = app.data.retrospective;
    if (app.android || !app.flags.retrospective || !deck || (dismissed && !seen)) return "";
    return `<div class="ret-slot scale-in" style="--delay:.06s">${seen ? seenRow(deck) : announcement(deck)}</div>`;
  };

  // ---------- Behaviour ----------

  // Gives the current card its seven seconds, or what is left of them.
  function play(app, elapsed = 0) {
    const { retrospective: story } = app.data;
    app.cancel(story.timer);
    Object.assign(story, {
      playback: "playing",
      elapsed,
      startedAt: Date.now(),
      run: story.run + 1,
    });
    if (isStill(story)) return;
    story.timer = app.after(Math.max(0.05, DWELL - elapsed) * 1000, () => {
      if (story.index < cardsOf(story.deck).length - 1) moveTo(app, story.index + 1);
      else hold(app, "parked");
    });
  }

  function hold(app, playback = "paused") {
    const { retrospective: story } = app.data;
    if (story.playback !== "playing") return;
    app.cancel(story.timer);
    story.elapsed += (Date.now() - story.startedAt) / 1000;
    story.playback = playback;
  }

  function moveTo(app, index) {
    const { retrospective: story } = app.data;
    if (index !== story.index) Object.assign(story, { previous: story.index, index });
    play(app);
  }

  const TAP = { seconds: 0.26, slop: 12, rewind: 0.32 };

  const actions = {
    open(app) {
      const { retrospective: story } = app.data;
      Object.assign(story, { index: 0, previous: null });
      app.push("retrospective");
      if (story.deck && story.seen) play(app);
    },
    enter(app) {
      app.data.retrospective.seen = true;
      play(app);
    },
    close(app) {
      const { retrospective: story } = app.data;
      app.cancel(story.timer);
      Object.assign(story, { index: 0, previous: null, playback: "playing", elapsed: 0 });
      app.pop();
    },
    // A quick tap moves (the left third goes back); a longer press or a drag only pauses.
    press(app, arg, { el, x, phase }) {
      const { retrospective: story } = app.data;
      if (phase === "start") {
        story.pressed = { at: Date.now(), x };
        hold(app);
      }
      if (phase !== "end" || !story.pressed) return;
      const held = (Date.now() - story.pressed.at) / 1000;
      const moved = Math.abs(x - story.pressed.x) * el.offsetWidth > TAP.slop;
      story.pressed = null;
      if (held >= TAP.seconds || moved) play(app, story.elapsed);
      else if (x < TAP.rewind) moveTo(app, Math.max(0, story.index - 1));
      else moveTo(app, Math.min(cardsOf(story.deck).length - 1, story.index + 1));
    },
    share(app) {
      hold(app);
      app.sheet("retrospective.share");
    },
    shareOut(app) {
      app.sheet("system.share", {
        title: "Retrospectiva",
        detail: "Imagem PNG · 1080 × 1920",
        icon: "photo",
      });
    },
    dismissBanner(app) {
      app.data.retrospective.dismissed = true;
    },
  };

  // ---------- States ----------

  // Opens the story from Eu on one card, already past the reveal.
  const story = (card, change, after) => (app) => {
    app.flags.retrospective = true;
    const { retrospective } = app.data;
    Object.assign(retrospective.deck, change);
    Object.assign(retrospective, { seen: true, index: cardsOf(retrospective.deck).indexOf(card) });
    app.tab("me", ["retrospective"]);
    play(app);
    after?.(app, retrospective);
  };
  const sharing = (card) => story(card, {}, (app) => actions.share(app));
  const home = (change) => (app) => {
    app.flags.retrospective = true;
    Object.assign(app.data.retrospective, change);
    app.tab("home");
  };

  const FIRST = { score: { value: 7.6, previous: null, series: [7.6] } };
  const DOWN = { score: { value: 8.1, previous: 8.5, series: [8.0, 8.3, 8.2, 8.5, 8.1] } };
  const NO_NUMBERS = { grades: null, attendance: null, victory: null, score: null, turma: null };

  feature("retrospective", {
    data: (app) => ({
      deck: deckOf(app),
      seen: false,
      dismissed: false,
      index: 0,
      previous: null,
      // playing | paused (held or sharing) | parked (the closing card ran out)
      playback: "playing",
      elapsed: 0,
      startedAt: 0,
      run: 0,
      timer: null,
      pressed: null,
      reduceMotion: false,
    }),
    screens: {
      retrospective: { ios: player, tabBar: false, statusBar: "light" },
    },
    sheets: {
      "retrospective.share": {
        ios: shareSheet,
        detent: "large",
        onClose: (app) => play(app, app.data.retrospective.elapsed),
      },
    },
    actions,
    catalog: [
      {
        group: "Study",
        id: "retrospective",
        title: "Retrospectiva",
        icon: "sparkles",
        states: [
          { heading: "On Hoje" },
          {
            id: "retrospective.banner",
            label: "Banner, not seen yet",
            only: "ios",
            note: "It shows from the 7th to the 14th day after a semester ends, once most results are out. Android has no retrospective.",
            run: home(),
          },
          {
            id: "retrospective.banner-seen",
            label: "Row to see it again",
            only: "ios",
            run: home({ seen: true }),
          },
          {
            id: "retrospective.banner-dismissed",
            label: "Banner dismissed",
            only: "ios",
            note: "The tile in Eu still opens it.",
            run: home({ dismissed: true }),
          },
          { heading: "Story" },
          {
            id: "retrospective.announce",
            label: "Reveal, once a semester",
            only: "ios",
            run: (app) => {
              app.flags.retrospective = true;
              app.tab("me", ["retrospective"]);
            },
          },
          { id: "retrospective.opening", label: "Opening", only: "ios", run: story("opening") },
          { id: "retrospective.grades", label: "Grades", only: "ios", run: story("grades") },
          {
            id: "retrospective.attendance",
            label: "Attendance, 90% to 94%",
            only: "ios",
            run: story("attendance"),
          },
          {
            id: "retrospective.attendance-high",
            label: "Attendance, 95% or more",
            only: "ios",
            run: story("attendance", { attendance: { percent: 97, missed: 8 } }),
          },
          {
            id: "retrospective.attendance-one",
            label: "One hour missed",
            only: "ios",
            run: story("attendance", { attendance: { percent: 100, missed: 1 } }),
          },
          {
            id: "retrospective.attendance-perfect",
            label: "No hour missed",
            only: "ios",
            run: story("attendance", { attendance: { percent: 100, missed: 0 } }),
          },
          {
            id: "retrospective.attendance-tough",
            label: "Attendance, under 90%",
            only: "ios",
            run: story("attendance", { attendance: { percent: 86, missed: 38 } }),
          },
          {
            id: "retrospective.victory-final",
            label: "Turnaround, passed in the final exam",
            only: "ios",
            run: story("victory"),
          },
          {
            id: "retrospective.victory",
            label: "Turnaround, passed without it",
            only: "ios",
            run: story("victory", {
              victory: { discipline: "Física I", grade: 7.2, viaFinal: false },
            }),
          },
          { id: "retrospective.score-up", label: "Score up", only: "ios", run: story("score") },
          {
            id: "retrospective.score-down",
            label: "Score down",
            only: "ios",
            run: story("score", DOWN),
          },
          {
            id: "retrospective.score-first",
            label: "First score",
            only: "ios",
            run: story("score", FIRST),
          },
          {
            id: "retrospective.class",
            label: "You and the class",
            only: "ios",
            run: story("turma"),
          },
          { heading: "Closing" },
          {
            id: "retrospective.closing-up",
            label: "Score went up",
            only: "ios",
            run: story("closing"),
          },
          {
            id: "retrospective.closing-down",
            label: "Score went down",
            only: "ios",
            run: story("closing", DOWN),
          },
          {
            id: "retrospective.closing-tough",
            label: "Disciplines to retake",
            only: "ios",
            run: story("closing", { failures: ["Circuitos Digitais", "Física I"] }),
          },
          {
            id: "retrospective.closing-first",
            label: "First semester",
            only: "ios",
            run: story("closing", FIRST),
          },
          { heading: "Playing" },
          {
            id: "retrospective.paused",
            label: "Held, paused",
            only: "ios",
            note: "A press longer than a tap pauses until it is released. Here it stays until you tap.",
            run: story("score", {}, (app, retrospective) => {
              hold(app);
              retrospective.elapsed = DWELL * 0.6;
            }),
          },
          {
            id: "retrospective.parked",
            label: "The story is over",
            only: "ios",
            note: "The closing card stays with its bar full.",
            run: story("closing", {}, (app, retrospective) => {
              hold(app, "parked");
              retrospective.elapsed = DWELL;
            }),
          },
          {
            id: "retrospective.reduced-motion",
            label: "Reduce Motion on",
            only: "ios",
            note: "The bar is full from the start and cards only move when tapped.",
            run: (app) => {
              app.data.retrospective.reduceMotion = true;
              story("grades")(app);
            },
          },
          {
            id: "retrospective.offline",
            label: "Offline, no class comparison",
            only: "ios",
            note: "Only that card needs the network, so the story is one card shorter.",
            run: story("score", { turma: null }),
          },
          {
            id: "retrospective.short",
            label: "Semester without numbers",
            only: "ios",
            note: "Without grades or class hours only the opening and the closing are left.",
            run: story("closing", NO_NUMBERS),
          },
          {
            id: "retrospective.empty",
            label: "Semester not on this phone",
            only: "ios",
            note: "The same screen shows for an instant while the database answers.",
            run: story("opening", {}, (app, retrospective) => {
              app.cancel(retrospective.timer);
              retrospective.deck = null;
            }),
          },
          { heading: "Share" },
          {
            id: "retrospective.share-opening",
            label: "Semester in numbers",
            only: "ios",
            run: sharing("opening"),
          },
          { id: "retrospective.share-grades", label: "Mean", only: "ios", run: sharing("grades") },
          {
            id: "retrospective.share-attendance",
            label: "Attendance",
            only: "ios",
            run: sharing("attendance"),
          },
          {
            id: "retrospective.share-victory",
            label: "Turnaround",
            only: "ios",
            run: sharing("victory"),
          },
          { id: "retrospective.share-score", label: "Score", only: "ios", run: sharing("score") },
          { id: "retrospective.share-class", label: "Class", only: "ios", run: sharing("turma") },
          {
            id: "retrospective.share-closing",
            label: "Summary",
            only: "ios",
            run: sharing("closing"),
          },
        ],
      },
    ],
  });
})();
