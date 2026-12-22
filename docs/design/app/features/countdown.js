// Final Countdown: the grade calculator.
// iOS: Features/FinalCountdown · Android: ui/feature/finalcountdown
(() => {
  const { feature, ui, disciplineRules: rules } = window.UNES;
  const { esc, when, each, sf, md, format } = ui;

  // ---------- Maths (FinalCountdownMath) ----------

  const decimal = (value) => format.decimal(value);

  // What was typed, as a grade; null while the field is blank, which means "still to come".
  function scoreOf({ text }) {
    const value = Number(text.replace(",", "."));
    return text === "" || Number.isNaN(value) ? null : Math.min(10, Math.max(0, value));
  }

  // Keeps digits and one comma, and never lets a grade above 10 in.
  function cleanScore(raw) {
    const [whole, ...rest] = raw
      .replaceAll(".", ",")
      .replaceAll(/[^\d,]/g, "")
      .split(",");
    const text = (rest.length ? `${whole},${rest.join("")}` : whole).slice(0, 5);
    return Number(text.replace(",", ".")) > 10 ? "10" : text;
  }

  const seedText = (value) => (value == null ? "" : `${value}`.replace(".", ","));

  // `rows` as [score, weight]; without weights every row counts the same.
  function meanOf(pairs, weighted) {
    if (!pairs.length) return null;
    const weigh = (weight) => (weighted ? weight : 1);
    const total = pairs.reduce((sum, [, weight]) => sum + weigh(weight), 0);
    return pairs.reduce((sum, [score, weight]) => sum + score * weigh(weight), 0) / total;
  }

  // The mean if every blank came back as `wildcard`, truncated as the university does.
  const projection = (rows, weighted, wildcard) =>
    rules.floorToTenth(
      meanOf(
        rows.map((row) => [scoreOf(row) ?? wildcard, row.weight]),
        weighted,
      ),
    );

  // With a single blank, the grade it needs for the mean to reach 7.
  function neededOnBlank(rows, weighted) {
    const blanks = rows.filter((row) => scoreOf(row) == null);
    if (blanks.length !== 1) return null;
    const weigh = ({ weight }) => (weighted ? weight : 1);
    const total = rows.reduce((sum, row) => sum + weigh(row), 0);
    const earned = rows.reduce((sum, row) => sum + (scoreOf(row) ?? 0) * weigh(row), 0);
    return rules.ceilToTenth((rules.passThreshold * total - earned) / weigh(blanks[0]));
  }

  function verdictOf({ rows, weighted, verdict }) {
    if (verdict) return verdict;
    const known = rows.filter((row) => scoreOf(row) != null);
    if (!known.length) return { kind: "empty", mean: null };
    const mean = rules.floorToTenth(
      meanOf(
        known.map((row) => [scoreOf(row), row.weight]),
        weighted,
      ),
    );
    if (known.length === rows.length) {
      if (mean >= rules.passThreshold) return { kind: "passed", mean };
      if (mean < rules.failThreshold) return { kind: "failed", mean };
      const need = rules.ceilToTenth(rules.neededFinal(mean));
      return { kind: need > 10 ? "impossible" : "final", mean, need };
    }
    const best = projection(rows, weighted, 10);
    const worst = projection(rows, weighted, 0);
    if (best < rules.failThreshold) return { kind: "failingTrack", mean, best };
    if (worst >= rules.passThreshold) return { kind: "passed", mean: worst };
    const need = neededOnBlank(rows, weighted);
    if (need == null) return { kind: "ontrack", mean };
    return { kind: need <= 10 ? "borderline" : "borderlineFinal", mean, need };
  }

  // ---------- Verdicts (FCVerdictStyle) ----------

  // Each family pairs an iOS mesh with Android's three blobs and the bright on-dark hue.
  const FAMILY = {
    passed: ["fresh", ["var(--success)", "var(--fc-passed)", "var(--teal)"], "var(--fc-passed)"],
    track: ["cool", ["var(--fc-cyan)", "var(--teal)", "var(--fc-track)"], "var(--fc-track)"],
    warn: ["sun", ["var(--amber)", "var(--tangerine)", "var(--fc-gold)"], "var(--fc-warn)"],
    ember: ["warm", ["var(--coral)", "var(--amber)", "var(--magenta)"], "var(--fc-ember)"],
    lost: ["rose", ["var(--magenta)", "var(--fc-purple)", "var(--coral)"], "var(--fc-lost)"],
  };

  const NEEDED_NEXT = "precisa na próxima";
  const VERDICTS = {
    passed: ({ mean }) => ({
      family: "passed",
      icon: ["trophy.fill", "Filled.EmojiEvents"],
      eyebrow: "aprovação direta",
      title: "Fechou.",
      lead: "Média acima de 7,0. Sem Prova Final.",
      stat: ["média final", decimal(mean)],
      detail: `A média de ${decimal(mean)} já garante aprovação direta. Pode respirar.`,
    }),
    ontrack: () => ({
      family: "track",
      icon: ["checkmark", "Filled.Check"],
      eyebrow: "no caminho",
      title: "Tá firme.",
      lead: "Termine as avaliações.",
      stat: ["projeção", "OK"],
      detail: "A média provável leva à aprovação direta. Continue assim.",
    }),
    borderline: ({ need }) => ({
      family: "warn",
      icon: ["bolt.fill", "Filled.Bolt"],
      eyebrow: "dá pra passar",
      title: "Dá pra passar.",
      lead: "Apertado, mas possível.",
      stat: [NEEDED_NEXT, decimal(need)],
      detail: `Você precisa de ${decimal(need)} ou mais na última avaliação pra evitar a Prova Final.`,
    }),
    borderlineFinal: () => ({
      family: "ember",
      icon: ["flag.fill", "Filled.Flag"],
      eyebrow: "rumo à final",
      title: "Vai ter Prova Final.",
      lead: "Sem tragédia. Ainda é passável.",
      stat: ["nem com 10", "> 10"],
      detail:
        "Mesmo com 10 na última avaliação a média não chega a 7,0. A Prova Final vai acontecer.",
    }),
    final: ({ mean, need }) => ({
      family: "ember",
      icon: ["flag.fill", "Filled.Flag"],
      eyebrow: "indo pra final",
      title: "Calma.",
      lead: "Passa na Prova Final.",
      stat: ["precisa na final", decimal(need)],
      detail: `Com média ${decimal(mean)}, você precisa de ${decimal(need)} na Prova Final. Fórmula: 0,6·média + 0,4·final ≥ 5.`,
      scale: need / 10,
    }),
    impossible: ({ mean, need }) => ({
      family: "lost",
      icon: ["xmark.seal.fill", "Filled.SentimentVeryDissatisfied"],
      eyebrow: "matemática perdida",
      title: "Não rola.",
      lead: "Nem com 10 na final.",
      stat: ["necessário na final", decimal(need)],
      detail: `Com média ${decimal(mean)}, seria preciso ${decimal(need)} na Prova Final. O máximo é 10, então não passa pela final.`,
    }),
    failed: ({ mean }, nextSemester) => ({
      family: "lost",
      icon: ["xmark.seal.fill", "Filled.SentimentVeryDissatisfied"],
      eyebrow: "reprovada",
      title: "Ciclo encerrado.",
      lead: nextSemester ? `Volta em ${nextSemester}.` : "Fica pra próxima.",
      stat: ["média · sem final", decimal(mean)],
      detail:
        "Média abaixo do piso de 3,0, sem direito à Prova Final. Não é o fim do mundo. Na próxima.",
    }),
    failingTrack: ({ best }) => ({
      family: "ember",
      icon: ["flag.fill", "Filled.Flag"],
      eyebrow: "caminho difícil",
      title: "Complicado.",
      lead: "Acerte a próxima.",
      stat: ["melhor cenário", decimal(best)],
      detail: `Mesmo tirando 10 na avaliação restante, a média fica em ${decimal(best)}. Dá pra ir pra final, mas caprichando.`,
    }),
    empty: () => ({
      family: "track",
      icon: ["sparkles", "Filled.AutoAwesome"],
      eyebrow: "comece a preencher",
      title: "Preencha as notas.",
      lead: "Pra ver o veredicto.",
      stat: ["média atual", "—"],
      detail:
        "Toque nos campos abaixo e preencha as avaliações que já aconteceram. Deixe em branco a que ainda vem.",
    }),
  };

  // ---------- The sandbox ----------

  // The semester whose disciplines can be picked. Android falls back to the last one that ended.
  const semester = (app) => {
    if (app.data.disciplines.running && app.sample.semester)
      return { ...app.sample.semester, disciplines: app.sample.disciplines };
    return app.android ? app.sample.past[0] : undefined;
  };
  const choices = (app) => {
    const list = semester(app)?.disciplines ?? [];
    return app.ios ? list : list.toSorted((a, b) => a.code.localeCompare(b.code));
  };

  // "20262" → "2027.1", the semester a failed discipline comes back in.
  function nextSemester(app, discipline) {
    const id = semester(app)?.id;
    if (!id || (app.ios && !discipline)) return null;
    const year = Number(id.slice(0, 4));
    return id.endsWith("1") ? `${year}.2` : `${year + 1}.1`;
  }

  const blankRows = (app) =>
    (app.ios ? ["AV1", "AV2", "Trab"] : ["VA1", "VA2", "Trab"]).map((label, index) => ({
      id: `r${index}`,
      label,
      text: "",
      weight: 1,
    }));

  function rowsFrom(app, grades) {
    if (!grades.length) return blankRows(app);
    return grades.map(({ label, value, weight = 1 }, index) => ({
      id: `r${index}`,
      label: label.slice(0, 6),
      text: seedText(value),
      weight: Math.min(9, Math.max(1, Math.round(weight))),
    }));
  }

  // iOS's picker lists the Prova Final with the other evaluations; the detail screen and
  // Android leave it out of the calculator.
  const pickedGrades = (app, { grades, exam }) =>
    app.ios && exam ? [...grades, { label: "Final", ...exam }] : grades;

  // `arg` is a discipline id, "id/group" from iOS's group filter, or nothing for free mode.
  function seed(app, arg) {
    const [id, group] = (arg ?? "").split("/");
    const discipline = app.sample.discipline(id);
    const grades = discipline?.grades.filter((grade) => !group || grade.group === group) ?? [];
    return {
      discipline: discipline?.id ?? null,
      rows: rowsFrom(app, grades),
      weighted: false,
      added: 0,
    };
  }

  // Each visit is its own sandbox, kept by route; nothing is written back.
  const sandbox = (app) => app.data.countdown.visits[app.current.key] ?? seed(app, app.current.arg);
  const edit = (app, change) => {
    app.data.countdown.visits[app.current.key] = {
      ...sandbox(app),
      verdict: undefined,
      focused: null,
      ...change,
    };
  };
  const editRow = (app, id, change) =>
    edit(app, {
      rows: sandbox(app).rows.map((row) => (row.id === id ? { ...row, ...change(row) } : row)),
    });

  // ---------- Shared pieces ----------

  // A 74% arc open at the bottom. iOS marks 7,0 on it.
  function verdictRing(app, mean) {
    const span = 0.74 * 360;
    const start = 90 + 0.13 * 360;
    const arc = (name, length) =>
      `<circle class="${name}" cx="49" cy="49" r="45" pathLength="360" stroke-dasharray="${length} 360" transform="rotate(${start} 49 49)"/>`;
    const tick = `<rect x="87" y="48" width="14" height="2" rx="1" transform="rotate(${start + 0.7 * span} 49 49)"/>`;
    return `<div class="fc-ring"><svg viewBox="0 0 98 98" width="98" height="98" aria-hidden="true">${arc("track", span)}${when(mean != null, arc("value", ((mean ?? 0) / 10) * span))}${when(app.ios, tick)}</svg><p><b>${mean == null ? "—" : decimal(mean)}</b><small>média</small></p></div>`;
  }

  // A bold outline would close the cross cut out of the seal.
  const SEAL = /seal/;

  function hero(app, state) {
    const verdict = verdictOf(state);
    const style = VERDICTS[verdict.kind](verdict, nextSemester(app, state.discipline));
    const [iosMesh, blobs, hue] = FAMILY[style.family];
    const [symbol, material] = style.icon;
    const [statLabel, statValue] = style.stat;
    return `<section class="fc-hero ${app.ios ? "scale-in" : "fade-up"}" style="--hue:${hue};--delay:.14s">${ui.mesh(app.ios ? iosMesh : blobs)}<div>
      <header><i>${app.ios ? sf(symbol, 12, { weight: SEAL.test(symbol) ? "regular" : "bold" }) : md(material, 14)}</i><strong>${style.eyebrow}</strong><small>${state.weighted ? "ponderado" : "média simples"}</small></header>
      <div class="fc-headline"><p><b>${style.title}</b><span>${style.lead}</span></p>${verdictRing(app, verdict.mean)}</div>
      <div class="fc-stat"><p><small>${statLabel}</small><b>${esc(statValue)}</b></p><span>${style.detail}</span></div>
      ${when(style.scale != null, `<div class="fc-scale" style="--at:${style.scale}"><i></i><p><span>fácil · 0</span><span>cruel · 5</span><span>brutal · 10</span></p></div>`)}</div></section>`;
  }

  function band(score) {
    if (score == null) return "blank";
    return score >= rules.passThreshold ? "pass" : score >= rules.failThreshold ? "final" : "fail";
  }

  function composition(app, { rows, weighted }) {
    const bar = (row) => {
      const score = scoreOf(row);
      return `<p data-key="${row.id}" class="${band(score)}"><span>${esc(row.label)}</span><i><b style="width:${(score ?? 0) * 10}%"></b></i><em>${score == null ? "—" : decimal(score)}${when(weighted, `<small>×${row.weight}</small>`)}</em></p>`;
    };
    const rule = (label, value, tone) =>
      `<p class="${tone}"><small>${label}</small><b>${value}</b></p>`;
    return `<section class="fc-card fc-composition fade-up" style="--delay:.24s"><header><strong>Composição</strong><small>${weighted ? "nota · peso" : "nota"}</small></header>
      <div>${each(rows, bar)}</div>
      <footer>${rule("piso final", "3,0", "floor")}${rule("aprovação", "7,0", "pass")}${rule(app.ios ? "fórmula final" : "final", "0,6m+0,4f", "formula")}</footer></section>`;
  }

  function gradeList(app, { rows, weighted, focused }) {
    const icon = (symbol, material, iosSize) =>
      app.ios ? sf(symbol, iosSize, { weight: "semibold" }) : md(material, 18);
    const row = ({ id, label, text, weight }) => `<div class="fc-row" data-key="${id}">
        <input class="fc-label" value="${esc(label)}" maxlength="6" placeholder="${app.ios ? "Nome" : ""}" aria-label="Nome da avaliação" autocomplete="off" spellcheck="false" data-input="countdown.label:${id}">
        <input class="fc-score${focused === id ? " focused" : ""}" value="${esc(text)}" placeholder="—" inputmode="decimal" aria-label="Nota de ${esc(label)}" autocomplete="off" data-keyboard="decimal" data-input="countdown.score:${id}">
        ${when(weighted, `<span class="fc-weight"><button data-act="countdown.lighter:${id}" aria-label="Diminuir peso">${icon("minus", "Filled.Remove", 12)}</button><b>×${weight}</b><button data-act="countdown.heavier:${id}" aria-label="Aumentar peso">${icon("plus", "Filled.Add", 12)}</button></span>`)}
        ${when(rows.length > 1, `<button class="fc-remove" data-act="countdown.remove:${id}" aria-label="${app.ios ? `Remover ${esc(label)}` : "Remover avaliação"}">${app.ios ? sf("xmark", 12) : md("Filled.Close", 18)}</button>`)}</div>`;
    return `<div class="fc-card fc-list">${each(rows, row)}<button class="fc-add" data-act="countdown.add"><i>${app.ios ? sf("plus", 12, { weight: "bold" }) : md("Filled.Add", 18)}</i>Adicionar avaliação</button></div>`;
  }

  // The card is the switch's target on Android; only the switch itself is on iOS.
  function weightedCard(app, weighted) {
    const label = "Modo ponderado";
    const toggle = ui.toggle(app, weighted, app.ios ? "countdown.weighted" : null, { label });
    return `<div class="fc-card fc-weighted"${when(app.android, ` role="button" tabindex="0" data-act="countdown.weighted"`)}><i>${app.ios ? sf("scalemass", 14) : md("Filled.Balance", 18)}</i><p><strong>${label}</strong><small>${weighted ? "pesos ativos · ajuste ×" : "média simples · todas valem igual"}</small></p>${toggle}</div>`;
  }

  const filledCount = ({ rows }) =>
    `${rows.filter((row) => scoreOf(row) != null).length}/${rows.length} preenchidas`;

  const SUBTITLE = "Preencha o que já rolou e veja, na matemática fria, quanto falta pra passar.";
  const QUIP = "faça as contas antes que a final faça você";
  const strongRange = (text) => `<b>${esc(text)}</b>`;

  // ---------- iOS ----------

  const CONNECTORS = new Set("a à as às e em de da das do dos para o os".split(" "));
  const shortLabel = (name) =>
    name
      .split(" ")
      .filter((word) => !CONNECTORS.has(word.toLowerCase()))
      .slice(0, 3)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  const iosTint = ({ color }) => `var(--dr${color % 5})`;
  const iosBadge = (discipline) =>
    discipline
      ? `<i style="--tint:${iosTint(discipline)}">${shortLabel(discipline.name)}</i>`
      : `<i style="--tint:var(--slate)">${sf("sparkles", 16)}</i>`;

  function iosDisciplineRow(app, discipline) {
    const canChange = discipline || choices(app).length;
    const subtitle = discipline
      ? [discipline.teacher, semester(app)?.code].filter(Boolean).join(" · ")
      : "só a matemática, sem disciplina";
    return `<div class="fc-card fc-discipline fade-up" style="--delay:.08s">${iosBadge(discipline)}<p><strong class="clamp-1">${discipline ? esc(discipline.name) : "Modo livre"}</strong><small class="clamp-1">${esc(subtitle)}</small></p>${when(canChange, `<button data-act="sheet:countdown.picker">Trocar</button>`)}</div>`;
  }

  function iosScreen(app) {
    const state = sandbox(app);
    const discipline = app.sample.discipline(state.discipline);
    const [mesh] = FAMILY[VERDICTS[verdictOf(state).kind](verdictOf(state)).family];
    const body = `<div class="fc-screen">
      <header class="fc-title fade-up" style="--delay:.02s"><h1>Final Countdown</h1><p>${SUBTITLE}</p></header>
      ${iosDisciplineRow(app, discipline)}${hero(app, state)}${composition(app, state)}
      <section class="fade-up" style="--delay:.32s"><header class="fc-section"><h2>Suas avaliações</h2><span>${filledCount(state)}</span></header>
        ${weightedCard(app, state.weighted)}${gradeList(app, state)}
        <button class="fc-card fc-clear" data-act="countdown.clear">${sf("arrow.counterclockwise", 13, { weight: "semibold" })}Limpar tudo</button></section>
      <div class="fc-card fc-info fade-up" style="--delay:.4s"><i>${sf("info.circle", 14)}</i><p>Cálculo não oficial. A UEFS considera aprovação direta com média ${strongRange("≥ 7,0")}, Prova Final para ${strongRange("3,0 ≤ m < 7,0")} e reprovação direta para ${strongRange("m < 3,0")}. Deixe uma avaliação em branco para ver quanto precisa nela.</p></div>
      <p class="fc-quip fade-up" style="--delay:.46s">${QUIP}</p></div>`;
    return ui.page(app, {
      back: true,
      className: "fc-page",
      titleHtml: `<span class="fc-nav-title">Final Countdown</span>`,
      backdrop: `<div class="fc-wash">${ui.mesh(mesh, { intensity: 0.5 })}</div>`,
      body,
    });
  }

  function iosPicker(app) {
    const { discipline: selected } = sandbox(app);
    const check = sf("checkmark", 13, { weight: "semibold", color: "var(--accent)" });
    const row = (discipline, title, detail) =>
      `<button data-act="countdown.pick:${discipline?.id ?? ""}">${iosBadge(discipline)}<span><strong class="clamp-1">${esc(title)}</strong><small>${detail}</small></span>${when((discipline?.id ?? null) === selected, check)}</button>`;
    return `<div class="scroll"><div class="fc-picker"><header><div><h2>Trocar disciplina</h2><p>as notas lançadas entram no cálculo</p></div><button data-act="close" aria-label="Fechar">${sf("xmark", 11, { weight: "semibold" })}</button></header>
      ${row(null, "Modo livre", "comece em branco e teste qualquer hipótese")}
      ${each(choices(app), (discipline) => {
        const grades = pickedGrades(app, discipline);
        const out = grades.filter(({ value }) => value != null).length;
        return row(discipline, discipline.name, `${out}/${grades.length} lançadas`);
      })}</div></div>`;
  }

  // ---------- Android ----------

  const androidTile = (app, discipline) =>
    discipline
      ? `<i style="--tint:${ui.disciplineColor(app, discipline)}">${discipline.code}</i>`
      : `<i style="--tint:var(--outline)">${md("Filled.AutoAwesome", 18)}</i>`;
  const androidSubtitle = (app, discipline) =>
    discipline
      ? [discipline.teacher, semester(app)?.code].filter(Boolean).join(" · ")
      : "Cálculo avulso · sem vínculo";
  const androidName = (discipline) => (discipline ? esc(discipline.name) : "Cálculo livre");

  function androidScreen(app) {
    const state = sandbox(app);
    const discipline = app.sample.discipline(state.discipline);
    const header = `<div class="fc-topbar fade-up" style="--delay:.02s"><button data-act="back" aria-label="Voltar">${md("Filled.ArrowBack", 24)}</button><strong>Final Countdown</strong></div>`;
    const body = `<header class="fc-title fade-up" style="--delay:.04s"><h1>Final Countdown</h1><p>${SUBTITLE}</p></header><div class="fc-screen">
      <div class="fc-card fc-discipline fade-up" style="--delay:.08s">${androidTile(app, discipline)}<p><strong class="clamp-1">${androidName(discipline)}</strong><small class="clamp-1">${esc(androidSubtitle(app, discipline))}</small></p><button data-act="sheet:countdown.picker">Trocar</button></div>
      ${hero(app, state)}${composition(app, state)}
      <section class="fade-up" style="--delay:.3s"><header class="fc-section"><h2>Suas avaliações</h2><span>${filledCount(state)}</span></header>
        ${weightedCard(app, state.weighted)}${gradeList(app, state)}
        <button class="fc-card fc-clear" data-act="countdown.clear">${md("Filled.Refresh", 18)}Limpar tudo</button></section>
      <div class="fc-card fc-info fade-up" style="--delay:.46s"><i>${md("Outlined.Info", 17)}</i><p>Cálculo não oficial. A UEFS aprova direto com média ${strongRange("≥ 7,0")}, Prova Final para ${strongRange("3,0 ≤ m < 7,0")} e reprova direto para ${strongRange("m < 3,0")}. Deixe uma avaliação em branco para ver quanto precisa nela.</p></div>
      <p class="fc-quip">${QUIP}</p></div>`;
    return ui.page(app, { header, body });
  }

  function androidPicker(app) {
    const { discipline: selected } = sandbox(app);
    const row = (discipline) =>
      `<button data-act="countdown.pick:${discipline?.id ?? ""}">${androidTile(app, discipline)}<span><strong class="clamp-1">${androidName(discipline)}</strong><small class="clamp-1">${esc(androidSubtitle(app, discipline))}</small></span>${when((discipline?.id ?? null) === selected, md("Filled.CheckCircle", 22, { color: "var(--primary)" }))}</button>`;
    return `<div class="fc-picker-head"><h2>Trocar disciplina</h2><button data-act="close" aria-label="Fechar">${md("Filled.Close", 20)}</button></div><div class="scroll"><div class="fc-picker">${each([null, ...choices(app)], row)}</div></div>`;
  }

  // ---------- Behaviour ----------

  const actions = {
    score(app, id, { value }) {
      editRow(app, id, () => ({ text: cleanScore(value) }));
    },
    label(app, id, { value }) {
      editRow(app, id, () => ({ label: value.slice(0, 6) }));
    },
    lighter(app, id) {
      editRow(app, id, ({ weight }) => ({ weight: Math.max(1, weight - 1) }));
    },
    heavier(app, id) {
      editRow(app, id, ({ weight }) => ({ weight: Math.min(9, weight + 1) }));
    },
    weighted(app) {
      edit(app, { weighted: !sandbox(app).weighted });
    },
    remove(app, id) {
      edit(app, { rows: sandbox(app).rows.filter((row) => row.id !== id) });
    },
    add(app) {
      const { rows, added } = sandbox(app);
      const label = `${app.ios ? "AV" : "VA"}${rows.length + 1}`;
      edit(app, {
        rows: [...rows, { id: `n${added}`, label, text: "", weight: 1 }],
        added: added + 1,
      });
    },
    // iOS empties the fields; Android goes back to the discipline's own evaluations, blank.
    clear(app) {
      const { rows, discipline } = sandbox(app);
      const base = app.ios ? rows : rowsFrom(app, app.sample.discipline(discipline)?.grades ?? []);
      edit(app, { rows: base.map((row) => ({ ...row, text: "" })) });
    },
    pick(app, id) {
      const discipline = app.sample.discipline(id);
      edit(app, {
        discipline: discipline?.id ?? null,
        rows: rowsFrom(app, discipline ? pickedGrades(app, discipline) : []),
      });
      app.closeSheet();
    },
  };

  // ---------- States ----------

  // Keeps the labels already there, so a discipline's own evaluations stay recognisable.
  const fill = (app, scores, weights = []) => {
    const { rows } = sandbox(app);
    return scores.map((score, index) => ({
      id: `r${index}`,
      label: rows[index]?.label ?? `${app.ios ? "AV" : "VA"}${index + 1}`,
      text: seedText(score),
      weight: weights[index] ?? 1,
    }));
  };

  // From the shortcut on Eu, with nothing attached.
  const standalone = (change) => (app) => {
    app.tab("me", ["countdown"]);
    if (change) edit(app, change(app));
  };
  // From a discipline's own screen.
  const attached = (id, change) => (app) => {
    app.tab("disciplines", [
      ["discipline", id],
      ["countdown", id],
    ]);
    if (change) edit(app, change(app));
  };
  const scores = (list, weights) => (app) => ({
    rows: fill(app, list, weights),
    weighted: Boolean(weights),
  });

  // Opens a state with the evaluations in view.
  const atEvaluations = (run) => (app) => {
    run(app);
    queueMicrotask(() => {
      const section = app.shown?.querySelector(".fc-section");
      const scroller = section?.closest(".scroll");
      if (!scroller) return;
      let top = 0;
      for (let el = section; el && el !== scroller; el = el.offsetParent) top += el.offsetTop;
      scroller.scrollTop = top - (app.ios ? 118 : 10);
    });
  };

  const states = [
    { heading: "Start" },
    { id: "countdown.empty", label: "Free mode, nothing typed", run: standalone() },
    { id: "countdown.discipline", label: "From a discipline", run: attached("d2") },
    {
      id: "countdown.group",
      label: "From one group of a discipline",
      only: "ios",
      note: "Android opens the calculator with every grade of the discipline.",
      run: (app) => {
        app.tab("disciplines", [
          ["discipline", "d3"],
          ["countdown", "d3/T01"],
        ]);
      },
    },
    { heading: "Verdicts" },
    { id: "countdown.passed", label: "Passed", run: attached("d1", scores([8.3, 7.4, 9])) },
    {
      id: "countdown.passed-early",
      label: "Passed with one to go",
      run: attached("d5", scores([9.1, 9.8, 9.6, null])),
    },
    {
      id: "countdown.ontrack",
      label: "On track, several to go",
      run: attached("d1", scores([8.3, 7.9, null, null])),
    },
    {
      id: "countdown.borderline",
      label: "Can still pass",
      run: attached("d2", scores([7.2, 6.4, null])),
    },
    {
      id: "countdown.borderline-final",
      label: "Not even a 10 avoids the final exam",
      run: attached("d2", scores([4.8, 3.9, null])),
    },
    {
      id: "countdown.final",
      label: "Final exam, needs 4,7",
      run: attached("d2", scores([5.5, 4, 6.2])),
    },
    {
      id: "countdown.final-hard",
      label: "Final exam, needs 8,0",
      run: attached("d2", scores([3.4, 2.1, 3.5])),
    },
    {
      id: "countdown.failing-track",
      label: "Failing whatever comes next",
      run: attached("d2", scores([1, 0.5, 1.2, 0.8, 1, null])),
    },
    {
      id: "countdown.failed",
      label: "Failed, back next semester",
      run: attached("d2", scores([2, 1.5, 3.1])),
    },
    {
      id: "countdown.failed-free",
      label: "Failed in free mode",
      note: "Without a discipline, iOS does not say when it comes back.",
      run: standalone(scores([2, 1.5, 3.1])),
    },
    {
      id: "countdown.impossible",
      label: "Final exam cannot save it",
      note: "Both apps have this verdict, but with today's cut-offs the maths never reaches it.",
      run: attached("d2", (app) => ({
        ...scores([1.2, 1.9, 1.5])(app),
        verdict: { kind: "impossible", mean: 1.5, need: 10.3 },
      })),
    },
    { heading: "Evaluations" },
    {
      id: "countdown.weighted",
      label: "With weights",
      run: atEvaluations(attached("d1", scores([8.3, 6.1, null], [2, 3, 5]))),
    },
    {
      id: "countdown.weighted-composition",
      label: "Weights in the breakdown",
      run: standalone(scores([8.5, 5.2, 2, null], [2, 3, 1, 9])),
    },
    {
      id: "countdown.typing",
      label: "Typing a grade",
      run: atEvaluations((app) => {
        standalone(scores([7.5, null, null]))(app);
        edit(app, { focused: "r1" });
        app.showKeyboard("decimal");
      }),
    },
    {
      id: "countdown.no-name",
      label: "Evaluation without a name",
      run: atEvaluations(
        standalone((app) => ({
          rows: fill(app, [7.5, 6, null]).map((row, index) =>
            index === 1 ? { ...row, label: "" } : row,
          ),
        })),
      ),
    },
    {
      id: "countdown.single",
      label: "One evaluation, cannot be removed",
      run: atEvaluations(standalone(scores([6.5]))),
    },
    {
      id: "countdown.many",
      label: "Many evaluations",
      run: standalone(scores([8, 7.5, 10, 6.2, 3.8, 9, 2.4, null])),
    },
    { heading: "Change discipline" },
    {
      id: "countdown.picker",
      label: "A discipline picked",
      run: (app) => {
        attached("d2")(app);
        app.sheet("countdown.picker");
      },
    },
    {
      id: "countdown.picker-free",
      label: "Free mode picked",
      run: (app) => {
        standalone()(app);
        app.sheet("countdown.picker");
      },
    },
    {
      id: "countdown.no-disciplines",
      label: "No discipline to pick",
      note: "iOS hides the button; Android still opens a list with free mode only.",
      run: (app) => {
        app.data.disciplines.running = false;
        app.sample.past = [];
        standalone()(app);
        if (app.android) app.sheet("countdown.picker");
      },
    },
  ];

  feature("countdown", {
    data: () => ({ visits: {} }),
    screens: { countdown: { ios: iosScreen, android: androidScreen } },
    sheets: {
      "countdown.picker": {
        ios: iosPicker,
        android: androidPicker,
        detent: (app) => (app.ios ? "medium" : "fit"),
      },
    },
    actions,
    catalog: [
      { group: "Study", id: "countdown", title: "Final Countdown", icon: "calculator", states },
    ],
  });
})();
