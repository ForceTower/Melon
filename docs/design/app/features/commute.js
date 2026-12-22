// Meu trajeto: the arrivals board, following a bus, the setup steps, the line on Hoje and the
// followed bus outside the app.
// iOS: Features/Commute, Widgets/CommuteLiveActivity · Android: ui/feature/commute, commute/
(() => {
  const { feature, ui, parts } = window.UNES;
  const { esc, when, each, sf, md, icon, format } = ui;

  const SECOND = 1000;
  const MINUTE = 60 * SECOND;

  // ---------- The network: the apps' own fixtures ----------

  const place = (id, name, area, lat, lon) => ({ id, name, area, lat, lon });
  const STOPS = {
    terminal: place("4975", "Terminal Central", null, -12.2545, -38.9718),
    getulio: place("3174", "Av. Getúlio Vargas", "Mercado de Artes", -12.2553, -38.9655),
    oi: place("2011", "Ponto da Oi", "Centro", -12.2571, -38.9641),
    camara: place("1963", "Ponto da Câmara", "Centro", -12.2512, -38.9629),
    mine: place("3203", "Av. Maria Quitéria, 3203", "Queimadinha", -12.2385, -38.9597),
    fragaMaia: place("5451", "Av. Francisco Fraga Maia", "Parque Ipê", -12.2262, -38.9581),
    lucas: place("3723", "Comunidade Lucas da Feira", "Parque Ipê", -12.2158, -38.9612),
    novoHorizonte: place("2241", "Av. Transnordestina", "Novo Horizonte", -12.2061, -38.9662),
    uefs: place("5670", "PC UEFS", "Novo Horizonte", -12.1986, -38.9657),
    falcao: place("1989", "Av. José Falcão da Silva", "Queimadinha", -12.2386, -38.9637),
    transnordestina: place("2031", "Av. Transnordestina", "Campo Limpo", -12.2239, -38.965),
    departure: place("2452", "Av. Transnordestina", "Novo Horizonte (Saída)", -12.2019, -38.9741),
    frente: place("5788", "Frente da UEFS", "Novo Horizonte", -12.2, -38.9656),
  };
  const HERE = { lat: -12.2391, lon: -38.9603 };

  const LINES = [
    { number: "003", name: "UEFS Direta via Terminal Norte" },
    { number: "087", name: "Expresso Universitário" },
    { number: "088", name: "UEFS via Sobradinho" },
  ];

  const ROUTES = (() => {
    const inbound = {
      "003": ["terminal", "oi", "falcao", "transnordestina", "uefs"],
      "087": "terminal getulio oi camara mine fragaMaia lucas novoHorizonte uefs".split(" "),
      "088": "terminal getulio oi camara mine transnordestina novoHorizonte frente".split(" "),
    };
    const minutes = {
      "003": { toCampus: [24, 28], fromCampus: [24, 29] },
      "087": { toCampus: [35, 40], fromCampus: [33, 39] },
      "088": { toCampus: [38, 45], fromCampus: [36, 44] },
    };
    return Object.fromEntries(
      Object.entries(inbound).map(([line, names]) => [
        line,
        {
          toCampus: {
            stops: names.map((name) => STOPS[name]),
            campus: names.length - 1,
            minutes: minutes[line].toCampus,
          },
          fromCampus: {
            stops: ["departure", ...names.toReversed().slice(1)].map((name) => STOPS[name]),
            campus: 0,
            minutes: minutes[line].fromCampus,
          },
        },
      ]),
    );
  })();

  const lineName = (number) => LINES.find((line) => line.number === number).name;
  const indexOnRoute = (route, stopId) => route.stops.findIndex(({ id }) => id === stopId);
  const linesServing = (stopId, direction) =>
    LINES.map(({ number }) => number).filter(
      (number) => indexOnRoute(ROUTES[number][direction], stopId) >= 0,
    );
  const BOARDING_STOPS = [
    ...new Set(LINES.flatMap(({ number }) => ROUTES[number].toCampus.stops.slice(0, -1))),
  ];

  // Haversine, in metres.
  function distance(a, b) {
    const rad = Math.PI / 180;
    const h =
      Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
    return 6_371_000 * 2 * Math.asin(Math.sqrt(h));
  }

  // Where a fractional stop index falls on the ground, and which way the bus points there.
  function locate(route, position) {
    const index = Math.min(Math.floor(position), route.stops.length - 2);
    const from = route.stops[index];
    const to = route.stops[index + 1];
    const between = (key) => from[key] + (to[key] - from[key]) * (position - index);
    const heading = (Math.atan2(to.lon - from.lon, to.lat - from.lat) * 180) / Math.PI;
    return { lat: between("lat"), lon: between("lon"), heading };
  }

  const leg = (stop, lines, walk) => ({ stopId: stop.id, lines, walk });
  const createPlan = () => ({
    toCampus: leg(STOPS.mine, ["087", "088"], 5),
    fromCampus: leg(STOPS.departure, ["087", "088", "003"], 4),
  });
  const DIRECTIONS = ["toCampus", "fromCampus"];
  const DIRECTION_NAME = { toCampus: "Chegar na UEFS", fromCampus: "Sair da UEFS" };
  const savedDirections = (plan) => DIRECTIONS.filter((direction) => plan[direction]);
  const stopById = (id) => Object.values(STOPS).find((stop) => stop.id === id);

  // ---------- The clock ----------

  // The buses run while a commute screen (or the line on Hoje) is showing. Every refresh there
  // also moves the clock a minute ahead, so a whole trip can be watched. Hoje keeps real time.
  const REFRESH = {
    home: 30,
    commute: 20,
    "commute.follow": 10,
    "commute.live.lock": 10,
    "commute.live.home": 10,
  };

  const isFailing = (app) =>
    app.data.commute.failing || app.offline || app.outcome === "commute.load-error";

  function isWatched(app) {
    if (app.unavailable || app.dialogState || app.menuState || app.keyboard) return false;
    if (app.sheetStack.some(({ name }) => name !== "commute.how")) return false;
    const { name } = app.current;
    return name === "home" ? heroIsShown(app) && hasPlan(app.data.commute) : name in REFRESH;
  }

  function beat(app) {
    const data = read(app);
    const { name } = app.current;
    let now = +app.now + SECOND;
    data.beats += 1;
    if (data.beats >= REFRESH[name]) {
      if (name !== "home") now = Math.max(now, data.asked + MINUTE);
      data.beats = 0;
      data.asked = now;
      if (!isFailing(app)) {
        data.received = now;
        data.answer = "ready";
      }
    }
    app.now = new Date(now);
    data.clock = now;
    app.render();
  }

  function startClock(app, data) {
    if (app.frozen) return;
    const tick = () => {
      if (app.data.commute !== data) return; // The phone was launched again.
      if (!document.body.classList.contains("paused") && isWatched(app)) beat(app);
      setTimeout(tick, SECOND);
    };
    setTimeout(tick, SECOND);
  }

  // Lays the day's trips out around the current time.
  function anchor(app) {
    const now = +app.now;
    Object.assign(app.data.commute, {
      trips: now,
      received: now,
      asked: now,
      clock: now,
      lostAt: now - 2 * MINUTE,
    });
  }

  // Someone else may have moved the phone's clock since; the trips move with it.
  function read(app) {
    const data = app.data.commute;
    if (data.clock !== +app.now) anchor(app);
    return data;
  }

  const hasPlan = (data) => savedDirections(data.plan).length > 0;
  // An answer older than a minute stops counting down.
  const isOutdated = (app) => +app.now - read(app).received > MINUTE;

  // ---------- The trips ----------

  // `at` is when the bus is at the student's stop, in minutes from the start of the timetable;
  // `ran` is on how many of the last ten days that trip happened.
  const trip = (line, at, ran = 10) => ({ line, at, ran });
  const TRIPS = {
    toCampus: [
      trip("087", -38),
      trip("088", -10),
      trip("087", 9),
      trip("088", 15, 9),
      trip("003", 22),
      trip("087", 30),
      trip("088", 45, 6),
      trip("003", 58),
      trip("087", 75),
      trip("088", 110),
      trip("087", 140),
      trip("088", 170),
    ],
    fromCampus: [
      trip("088", 12),
      trip("087", 19),
      trip("003", 34, 5),
      trip("088", 49),
      trip("087", 64),
      trip("003", 94),
      trip("088", 109),
      trip("087", 139),
    ],
  };
  const RIDE = 10; // Minutes from the Terminal to the student's stop.
  const CAMPUS_RIDE = { "003": 12, "087": 13, "088": 23 }; // From the stop to the campus.

  const tripId = (direction, { line, at }) => `${direction}.${line}.${at}`;
  function parseTrip(id) {
    const [direction, line, at] = id.split(".");
    const known = TRIPS[direction].find((item) => item.line === line && item.at === Number(at));
    return { direction, ...known };
  }

  // The official table only knows round times.
  const roundTime = (time) => Math.round(time / (5 * MINUTE)) * 5 * MINUTE;

  // The bus on its way to the student's stop: where it is `left` minutes before getting there.
  function busPosition(route, mine, line, left) {
    if (left >= 0) return Math.max(0, mine * (1 - left / RIDE));
    const beyond = Math.min(1, -left / CAMPUS_RIDE[line]);
    return mine + (route.campus - mine) * beyond;
  }

  // Each of these describes a trip as it was at `seenAt`: normally the last answer, or the moment
  // its bus stopped reporting.
  function inboundArrival(data, item, seenAt) {
    const time = (minutes) => data.trips + minutes * MINUTE;
    const left = item.at - (seenAt - data.trips) / MINUTE;
    const route = ROUTES[item.line].toCampus;
    const mine = indexOnRoute(route, data.plan.toCampus?.stopId ?? STOPS.mine.id);
    const campusArrival = time(item.at + CAMPUS_RIDE[item.line]);
    if (left > 20 || data.quirks.has("noBusYet")) return { state: "historical", band: 3 };
    if (left > RIDE)
      return {
        state: "waiting",
        phase: "atOrigin",
        band: 3,
        position: 0,
        originDeparture: time(item.at - (mine ? RIDE : 0)),
        campusArrival: data.quirks.has("noCampusTime") ? undefined : campusArrival,
        fixAt: seenAt - 14 * SECOND,
      };
    const position = busPosition(route, mine, item.line, left);
    const atStop = left <= 0;
    return {
      state: "live",
      phase: atStop ? "atStop" : "enRoute",
      band: left > 3 ? 1 : left > 1 ? 0.5 : 0,
      position,
      stopsAway: atStop ? 0 : mine - Math.floor(position),
      campusArrival,
      fixAt: seenAt - 8 * SECOND,
      hasBasis: true,
    };
  }

  function outboundArrival(data, item, seenAt) {
    const left = item.at - (seenAt - data.trips) / MINUTE;
    if (left > 22) return { state: "historical", band: 3 };
    if (left > 14)
      return {
        state: "waiting",
        phase: "inbound",
        band: 2,
        originArrival: data.quirks.has("noOriginArrival")
          ? undefined
          : data.trips + (item.at - 13) * MINUTE,
        fixAt: seenAt - 17 * SECOND,
      };
    return {
      state: "live",
      phase: "atStop",
      band: 1,
      position: Math.max(0, -left / 4),
      fixAt: seenAt - 11 * SECOND,
    };
  }

  // One departure as the server's last answer describes it.
  function arrivalOf(data, direction, item, isLost = false) {
    const expected = data.trips + item.at * MINUTE;
    const describe = direction === "toCampus" ? inboundArrival : outboundArrival;
    const now = describe(data, item, isLost ? data.lostAt : data.received);
    const arrival = {
      id: tripId(direction, item),
      line: item.line,
      direction,
      ...now,
      expected,
      earliest: expected - now.band * MINUTE,
      latest: expected + now.band * MINUTE,
      scheduled: roundTime(expected - (direction === "toCampus" ? 10 * MINUTE : 0)),
      ran: item.ran,
      isFlaky: item.ran < 8,
    };
    if (!isLost) return arrival;
    const lastSeen = ROUTES[item.line][direction].stops[Math.floor(now.position)]?.name;
    return { ...arrival, signalLost: true, fixAt: data.lostAt, lastSeen };
  }

  const hasLostBus = ({ quirks }) =>
    ["signalLost", "feedDown", "feedBlank"].some((quirk) => quirks.has(quirk));

  const isWeekend = (time) => [0, 6].includes(new Date(time).getDay());
  const isNight = (time) => new Date(time).getHours() >= 22 || new Date(time).getHours() < 5;

  function nextService(time) {
    const date = new Date(time);
    if (date.getHours() >= 5) date.setDate(date.getDate() + 1);
    while (isWeekend(date)) date.setDate(date.getDate() + 1);
    return { line: "087", usual: date.setHours(5, 40, 0, 0) };
  }

  // Everything the board shows for one leg, as of the last answer.
  function boardOf(app, direction) {
    const data = read(app);
    const { quirks, received, trips } = data;
    const { lines } = data.plan[direction];
    const mine = TRIPS[direction].filter(({ line }) => lines.includes(line));
    const age = (received - trips) / MINUTE;
    const closed = isWeekend(received);
    const quiet = closed || isNight(received) || quirks.has("nothingSoon");
    let arrivals = quiet
      ? []
      : mine
          .filter(({ at }) => at - age > -0.5 && at - age <= 55)
          .slice(0, 4)
          .map((item, index) => arrivalOf(data, direction, item, index === 0 && hasLostBus(data)));
    if (quirks.has("missing")) arrivals = withMissing(data, arrivals);
    const isDown = quirks.has("feedDown") || quirks.has("feedBlank");
    return {
      arrivals,
      today: quirks.has("noHistory") ? [] : todaySlots(mine, { trips, age, quiet }),
      feed: { ok: !isDown, lastUpdate: quirks.has("feedBlank") ? null : data.lostAt },
      serviceToday: !closed,
      next: closed || isNight(received) ? nextService(received) : null,
    };
  }

  // A usual departure is due, but no bus carries it.
  function withMissing(data, arrivals) {
    const due = arrivalOf(data, "toCampus", trip("087", 15, 9));
    const missing = {
      ...due,
      state: "historical",
      earliest: due.expected - 2 * MINUTE,
      latest: due.expected + 2 * MINUTE,
      missing: true,
    };
    return arrivals.toSpliced(2, 1, missing);
  }

  function todaySlots(mine, { trips, age, quiet }) {
    const slots = mine.map(({ line, at, ran }) => ({
      line,
      usual: trips + at * MINUTE,
      scheduled: roundTime(trips + (at - 10) * MINUTE),
      isFlaky: ran < 8,
      passed: at <= age,
    }));
    return quiet ? slots.filter(({ passed }) => passed) : slots;
  }

  // ---------- Formatting ----------

  const pad = (number) => `${number}`.padStart(2, "0");
  // "07h02" on iOS, "07:02" on Android. Never seconds.
  function clock(app, time) {
    const date = new Date(time);
    return `${pad(date.getHours())}${app.ios ? "h" : ":"}${pad(date.getMinutes())}`;
  }
  function clockRange(app, from, to) {
    const [start, end] = [clock(app, from), clock(app, to)];
    return start === end ? start : `${start}–${end}`;
  }

  // The number that matters: a minute band while the bus is on its way, a clock band while it
  // waits, and only an approximate time without a bus or more than 30 minutes out. `frozen` is
  // for data the phone could no longer refresh.
  function estimate(app, arrival, frozen = false) {
    const minutes = (time) => (time - app.now) / MINUTE;
    if (arrival.state === "historical" || minutes(arrival.expected) > 30)
      return { text: clock(app, arrival.expected), approximate: true };
    if (arrival.state === "waiting" || arrival.signalLost || frozen)
      return { text: clockRange(app, arrival.earliest, arrival.latest), isRange: true };
    if (arrival.phase === "atStop") return { text: "no ponto" };
    const high = Math.ceil(minutes(arrival.latest));
    if (high <= 1) return { text: "chegando" };
    const low = Math.max(1, Math.floor(minutes(arrival.earliest)));
    const digits = `${low}–${high}`;
    return { text: `${digits} min`, digits };
  }

  const about = (app, time, approximate = true) => ({ text: clock(app, time), approximate });
  const minutesUntil = (app, time) => Math.max(1, Math.round((time - app.now) / MINUTE));

  function freshness(app, fixAt, short) {
    const seconds = Math.max(0, Math.floor((app.now - fixAt) / SECOND));
    const age = seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min`;
    return `${short ? "" : "atualizado "}há ${age}`;
  }

  const lineList = (numbers) =>
    numbers.length < 2
      ? numbers.join("")
      : `${numbers.slice(0, -1).join(", ")} e ${numbers.at(-1)}`;

  // The provider marks the campus departure stop "(Saída)", which the screens say in words.
  const departureName = ({ name, area }) => `${name} · ${area.replace(" (Saída)", "")}`;
  const weekday = (app, time) => {
    const name = format.day(new Date(time), "weekday");
    return app.ios ? name.replace("-feira", "") : name;
  };
  const stopsAway = (count) => (count === 1 ? "próxima parada" : `a ${count} paradas`);

  // ---------- Pieces every screen shares ----------

  const lineColor = (line) => `var(--transit-${line})`;

  const badge = (line, { size = "", ghost } = {}) =>
    `<b class="bus-badge ${size}${ghost ? " ghost" : ""}" style="--bus:${lineColor(line)}" aria-label="Linha ${line}">${line}</b>`;

  const CHIPS = {
    live: ["Ao vivo", "dot.radiowaves.left.and.right", "Filled.Sensors"],
    waiting: ["Aguardando saída", "parkingsign.circle", "Filled.LocalParking"],
    historical: ["Pelo histórico", "clock", "Filled.History"],
    stale: ["Sem sinal", "antenna.radiowaves.left.and.right.slash", "Filled.SensorsOff"],
    flaky: ["Nem sempre roda", "circle.dashed", "Outlined.HelpOutline"],
  };

  function chip(app, kind, { text, small, dark } = {}) {
    const [label, ios, android] = CHIPS[kind];
    const size = (small ? 10 : 11) + (app.ios ? 0 : 1);
    return `<span class="bus-chip ${kind}${small ? " small" : ""}${dark ? " dark" : ""}">${icon(app, { ios, android }, size, { weight: "semibold" })}${text ?? label}</span>`;
  }

  const chipKind = (arrival) => (arrival.signalLost ? "stale" : arrival.state);
  const offlineChip = (app, options) => chip(app, "stale", { ...options, text: "Sem conexão" });

  function fixStamp(app, arrival, { short, dark } = {}) {
    if (!arrival.fixAt || arrival.state === "historical") return "";
    const lost = arrival.signalLost;
    const text = lost
      ? `Sem sinal do ônibus há ${Math.max(1, Math.floor((app.now - arrival.fixAt) / MINUTE))} min`
      : freshness(app, arrival.fixAt, short);
    const mark = lost
      ? icon(app, { ios: CHIPS.stale[1], android: CHIPS.stale[2] }, 11, { weight: "semibold" })
      : "<i></i>";
    return `<span class="bus-fresh${lost ? " lost" : ""}${dark ? " dark" : ""}">${mark}<span>${text}</span></span>`;
  }

  // Approximate times get a smaller, dimmer "~".
  const number = ({ text, approximate }, size, { dim, stale, dark } = {}) =>
    `<strong class="bus-number${dim ? " dim" : ""}${stale ? " stale" : ""}${dark ? " dark" : ""}" style="--size:${size}px">${when(approximate, "<i>~</i>")}${text}</strong>`;

  const spinner = (app) => `<div class="bus-loading">${ui.activity(app, app.ios ? 20 : 40)}</div>`;

  const sectionHeader = (title, hint, action) =>
    `<header class="bus-section"><div><h2>${title}</h2>${when(hint, `<p>${hint}</p>`)}</div>${when(action, `<button data-act="${action}">Como calculamos</button>`)}</header>`;

  const notice = (app, { title, text, ios, android, className = "", ...rest }) =>
    ui.banner(app, {
      tone: app.ios ? "neutral" : "var(--outline)",
      title,
      text,
      symbol: app.ios ? ios : android,
      className: `bus-notice ${className}`,
      ...rest,
    });

  const offlineNotice = (app) =>
    notice(app, {
      title: "Sem conexão com o UNES",
      text: `Mostrando o que recebemos às ${clock(app, read(app).received)}. As previsões param de contar até a conexão voltar.`,
      ios: "wifi.slash",
      android: "Filled.WifiOff",
    });

  const feedNotice = (app, lastUpdate) =>
    notice(app, {
      title: "Dados de ônibus indisponíveis agora",
      text: `O serviço de posição dos ônibus não responde. ${
        lastUpdate
          ? `Abaixo está a última informação que recebemos, às ${clock(app, lastUpdate)}.`
          : "Tentamos de novo em instantes."
      }`,
      ios: "icloud.slash",
      android: "Filled.CloudOff",
    });

  // The route as a straight line: the bus on it and the student's stop ringed. `width` is its
  // rough size on screen, to know when an end label would print over "seu ponto".
  function routeLine(app, { names, position, mine, line, dark, labels = true, width = 342 }) {
    const last = Math.max(1, names.length - 1);
    const x = (index) => 8 + (84 * index) / last;
    const placed = position !== undefined;
    const clear = (index) => (Math.abs(x(index) - x(mine)) * width) / 100 > (app.ios ? 80 : 72);
    const dots = each(
      names,
      (_, index) =>
        `<i class="dot${placed && index <= position ? " passed" : ""}${index === mine ? " mine" : ""}" style="left:${x(index)}%"></i>`,
    );
    return `<div class="bus-route${dark ? " dark" : ""}${labels ? "" : " bare"}" style="--bus:${lineColor(line)}" aria-hidden="true">
      <i class="track"></i>${when(placed, `<i class="done" style="width:${x(position) - 8}%"></i>`)}${dots}
      ${when(placed, `<i class="bus" style="--x:${x(position) / 100}">${icon(app, { ios: "bus.fill", android: "Filled.DirectionsBus" }, app.ios ? 11 : 13, { weight: "semibold" })}</i>`)}
      ${when(labels, `${when(clear(0), `<span class="from">${esc(names[0])}</span>`)}<b style="left:${x(mine)}%">seu ponto</b>${when(clear(last), `<span class="to">${esc(names.at(-1))}</span>`)}`)}</div>`;
  }

  // "UEFS" and "Terminal" at the ends, the street in between.
  function shortNames(route, direction) {
    const terminal = direction === "toCampus" ? 0 : route.stops.length - 1;
    return route.stops.map(({ name }, index) =>
      index === route.campus ? "UEFS" : index === terminal ? "Terminal" : name,
    );
  }

  // ---------- The board ----------

  // The leg a student needs next: getting in until the first class (or noon), then going home.
  function directionByTime(app, firstClass = 12 * 60) {
    const { plan } = app.data.commute;
    const saved = savedDirections(plan);
    if (saved.length < 2) return saved[0] ?? "toCampus";
    return app.now.getHours() * 60 + app.now.getMinutes() < firstClass ? "toCampus" : "fromCampus";
  }

  // `arg` is where the screen was opened; the student may have switched since.
  function boardDirection(app, arg) {
    const { plan, picked } = app.data.commute;
    const direction = picked ?? arg;
    return plan[direction] ? direction : directionByTime(app);
  }

  function boardHeader(app, direction) {
    const { stopId, walk, lines } = read(app).plan[direction];
    const stop = stopById(stopId);
    const toCampus = direction === "toCampus";
    const mark = toCampus
      ? { ios: "mappin", android: "Filled.LocationOn" }
      : { ios: "figure.walk.departure", android: "Filled.Logout" };
    const detail = [stop.area, `${walk} min a pé`, `linhas ${lineList(lines)}`];
    return `<header class="bus-head"><p>${icon(app, mark, app.ios ? 12.5 : 15, { weight: "semibold" })}${toCampus ? "Seu ponto · Chegar na UEFS" : "Sair da UEFS"}</p>
      <h1>${esc(toCampus ? stop.name : departureName(stop))}</h1>
      <small>${esc(toCampus ? detail.filter(Boolean).join(" · ") : "Ponto de saída · todas as linhas partem daqui")}</small></header>`;
  }

  function inboundDetail(app, arrival) {
    if (arrival.signalLost && arrival.lastSeen)
      return `visto perto de ${arrival.lastSeen} às ${clock(app, arrival.fixAt)}`;
    return {
      live: `chega na UEFS ~${clock(app, arrival.campusArrival)}`,
      waiting: `costuma sair do Terminal ${clock(app, arrival.originDeparture)}`,
      historical: `costuma passar por volta de ${clock(app, arrival.expected)}`,
    }[arrival.state];
  }

  function inboundRow(app, arrival, frozen) {
    const faded = arrival.signalLost || frozen;
    const isLive = arrival.state === "live";
    const title = arrival.missing
      ? `<strong class="bus-missing">O ${arrival.line} das ${clock(app, arrival.scheduled)} não aparece no sinal</strong><p>Pode estar sem GPS ou ainda não ter saído. Pelo histórico, costuma passar por volta de ${clock(app, arrival.expected)}.</p>`
      : `<div class="bus-when">${number(estimate(app, arrival, frozen), isLive ? 30 : 26, { dim: arrival.state === "historical" || faded, stale: faded })}${when(isLive && !faded && arrival.stopsAway, `<span>${stopsAway(arrival.stopsAway)}</span>`)}</div>
        <p class="${arrival.state}">${esc(inboundDetail(app, arrival))}</p>`;
    return `${title}<div class="bus-chips">${frozen ? offlineChip(app, { small: true }) : chip(app, chipKind(arrival), { small: true })}${when(arrival.isFlaky, chip(app, "flaky", { small: true }))}${when(!frozen, fixStamp(app, arrival))}</div>`;
  }

  // What a bus leaving the campus is doing right now.
  function departureChip(app, arrival, options) {
    if (arrival.phase === "atStop")
      return chip(app, "live", {
        ...options,
        text: options.dark ? "Ônibus já no ponto" : "Ônibus no ponto",
      });
    if (arrival.originArrival) {
      const minutes = minutesUntil(app, arrival.originArrival);
      const from = options.dark ? "Chegando na UEFS" : "Chegando do Terminal";
      return chip(app, "live", { ...options, text: `${from} em ~${minutes} min` });
    }
    const flaky = arrival.isFlaky && arrival.phase !== "inbound";
    return chip(app, flaky ? "flaky" : chipKind(arrival), options);
  }

  const departureRow = (app, arrival, frozen) =>
    `${number(about(app, arrival.expected, false), 24, { dim: arrival.state === "historical" || frozen })}
      <div class="bus-chips">${frozen ? offlineChip(app, { small: true }) : `${departureChip(app, arrival, { small: true })}${fixStamp(app, arrival, { short: true })}`}</div>`;

  function arrivalRow(app, arrival, frozen) {
    const toCampus = arrival.direction === "toCampus";
    return `<button class="bus-row ${arrival.direction}" data-key="${arrival.id}" data-act="commute.open:${arrival.id}">${badge(arrival.line)}<div>${(toCampus ? inboundRow : departureRow)(app, arrival, frozen)}</div>${icon(app, { ios: "chevron.right", android: "Filled.ChevronRight" }, app.ios ? 13 : 20, { weight: "semibold" })}</button>`;
  }

  function arrivalsSection(app, direction, board) {
    const frozen = isOutdated(app);
    const degraded = frozen || !board.feed.ok;
    const toCampus = direction === "toCampus";
    // Without fresh data, a bus whose window already closed can't be vouched for.
    const arrivals = board.arrivals.filter(({ latest }) => !frozen || latest >= app.now);
    const lastInfo = board.feed.ok ? read(app).received : board.feed.lastUpdate;
    const hint =
      degraded && lastInfo
        ? `última informação · ${clock(app, lastInfo)}`
        : toCampus
          ? "no seu ponto, agora"
          : "Horários previstos, não é o horário da tabela oficial";
    const explained = board.arrivals.find(({ hasBasis }) => hasBasis) ?? board.arrivals[0];
    return `<section class="bus-block">${sectionHeader(toCampus ? "Próximos" : "Próximas saídas", hint, `sheet:commute.how:${explained?.id ?? ""}`)}
      ${
        arrivals.length
          ? `<div class="bus-card${degraded ? " degraded" : ""}">${each(arrivals, (arrival) => arrivalRow(app, arrival, frozen))}</div>`
          : `<p class="bus-none">Nenhum ônibus destas linhas previsto por enquanto.</p>`
      }</section>`;
  }

  // The whole day is known; a couple of passed slots give the next one its context.
  function todaySection(app, { today }) {
    const next = today.findIndex(({ passed }) => !passed);
    const pivot = next < 0 ? today.length : next;
    const tiles = each(
      today.slice(Math.max(0, pivot - 2), pivot + 8),
      (slot) =>
        `<div class="bus-slot${slot.passed ? " passed" : ""}${slot === today[next] ? " next" : ""}${slot.isFlaky ? " flaky" : ""}" data-key="${slot.line}-${slot.usual}" style="--bus:${lineColor(slot.line)}"><span><b>${slot.line}</b>${when(slot.isFlaky, icon(app, { ios: "circle.dashed", android: "Outlined.HelpOutline" }, app.ios ? 10 : 12, { weight: "semibold" }))}</span><strong>${clock(app, slot.usual)}</strong><small>oficial ${clock(app, slot.scheduled)}</small></div>`,
    );
    return `<section class="bus-block">${sectionHeader("Hoje", "saídas que costumam acontecer")}${
      tiles
        ? `<div class="bus-today hscroll">${tiles}</div><p class="bus-foot">Horários em que o ônibus costuma passar aqui, pelo que vimos nos últimos dias. Tracejado: nem sempre roda.</p>`
        : `<p class="bus-none">Nenhuma saída observada hoje.</p>`
    }</section>`;
  }

  function flakyNotice(app, arrival) {
    const unit = new Date(arrival.expected).getHours() >= 18 ? "noites" : "dias";
    return notice(app, {
      title: "Nem sempre roda",
      text: `Em alguns dias a linha fica com um ônibus a menos e algumas saídas não acontecem. O ${arrival.line} das ${clock(app, arrival.scheduled)} saiu em ${arrival.ran} de 10 ${unit}.`,
      ios: "circle.dashed",
      android: "Outlined.HelpOutline",
    });
  }

  function noServiceCard(app, direction, { next }) {
    const { lines } = read(app).plan[direction];
    return `<div class="bus-card bus-closed"><div><i>${icon(app, { ios: "calendar", android: "Filled.EventBusy" }, app.ios ? 19 : 22)}</i><span><h2>Sem viagens destas linhas hoje</h2><p>Pelo que vimos nas últimas semanas, não há viagens de ${lineList(lines)} neste dia.</p></span></div>
      ${when(next && !read(app).quirks.has("noNextService"), `<footer><span>Próxima viagem · ${weekday(app, next?.usual)}</span>${badge(next?.line, { size: "small" })}${number(about(app, next?.usual), 22, { dim: true })}</footer>`)}</div>`;
  }

  function boardBody(app, direction) {
    const { answer } = read(app);
    if (answer === "loading") return spinner(app);
    if (answer === "none") return feedNotice(app, null);
    const board = boardOf(app, direction);
    const toCampus = direction === "toCampus";
    const flaky = !toCampus && board.arrivals.find(({ isFlaky }) => isFlaky);
    const warning =
      isFailing(app) || isOutdated(app)
        ? offlineNotice(app)
        : when(!board.feed.ok, feedNotice(app, board.feed.lastUpdate));
    const content = board.serviceToday
      ? `${arrivalsSection(app, direction, board)}${when(toCampus, todaySection(app, board))}${flaky ? flakyNotice(app, flaky) : ""}`
      : noServiceCard(app, direction, board);
    return `${when(warning, `<div class="bus-warning">${warning}</div>`)}${content}${when(toCampus, `<p class="bus-foot last">Seguir um ônibus não é estar nele. Nunca marcamos embarque nem trocamos você de ônibus sozinhos.</p>`)}`;
  }

  const directionPicker = (app, direction) =>
    app.ios
      ? ui.segmented(
          app,
          DIRECTIONS.map((id) => ({ id, label: DIRECTION_NAME[id] })),
          direction,
          "commute.pickDirection",
        )
      : `<div class="bus-picker" role="tablist">${each(DIRECTIONS, (id) => `<button role="tab" aria-selected="${id === direction}" data-act="commute.pickDirection:${id}">${when(id === direction, md("Filled.Check", 18))}${DIRECTION_NAME[id]}</button>`)}</div>`;

  // First use: what the screen will show, and the way into setup.
  function intro(app) {
    const bullet = (kind, text) => {
      const [title, ios, android] = CHIPS[kind];
      return `<li><i>${icon(app, { ios, android }, 15)}</i><span><b>${title}</b>${text}</span></li>`;
    };
    return `<div class="bus-intro"><i>${icon(app, { ios: "bus", android: "Filled.DirectionsBus" }, app.ios ? 25 : 28)}</i><h1>Qual é o seu ponto?</h1>
      <p>Diga onde você embarca e a gente mostra quando o 003, o 087 ou o 088 passam por lá, pelo que o ônibus está fazendo agora, não pela tabela.</p>
      <ul>${bullet("live", "o ônibus está a caminho do seu ponto")}${bullet("waiting", "ainda parado no início da linha")}${bullet("historical", "nenhum ônibus visível; só o costume")}</ul>
      ${ui.button(app, "Escolher meu ponto", { arrow: app.android, action: "commute.edit" })}<small>Funciona sem localização.</small></div>`;
  }

  function boardScreen(app, arg) {
    const data = read(app);
    const known = hasPlan(data) && !data.planLoading;
    const direction = boardDirection(app, arg);
    const body = data.planLoading
      ? spinner(app)
      : known
        ? `${when(savedDirections(data.plan).length > 1, directionPicker(app, direction))}${boardHeader(app, direction)}${boardBody(app, direction)}`
        : intro(app);
    return ui.page(app, {
      title: "Meu trajeto",
      back: "commute.leave",
      trailing: known && {
        icon: app.ios ? "gearshape" : "Filled.Settings",
        act: "commute.edit",
        label: "Ajustes do trajeto",
        color: app.android && "var(--on-surface-variant)",
      },
      className: "bus-page",
      body: `<div class="bus-board">${body}</div>`,
    });
  }

  // ---------- "Como calculamos" ----------

  const HISTOGRAM = [1, 2, 4, 7, 11, 9, 5, 3, 2, 1, 1];

  // Past trips, one bar a minute, with the band on screen highlighted.
  function distribution(app, arrival) {
    const start = arrival.expected - 5 * MINUTE;
    const end = start + HISTOGRAM.length * MINUTE;
    const inBand = HISTOGRAM.map((_, index) => {
      const from = start + index * MINUTE;
      return (
        from + MINUTE > arrival.earliest && from < Math.max(arrival.latest, arrival.earliest + 1)
      );
    });
    const max = Math.max(...HISTOGRAM);
    const band = `left:${(inBand.indexOf(true) / HISTOGRAM.length) * 100}%;right:${(1 - (inBand.lastIndexOf(true) + 1) / HISTOGRAM.length) * 100}%`;
    return `<div class="bus-card bus-chart" style="--bus:${lineColor(arrival.line)}"><div><i class="band" style="${band}"></i>${each(HISTOGRAM, (count, index) => `<b class="${inBand[index] ? "in" : ""}" style="height:${(count / max) * 100}%"></b>`)}</div><footer><span>${clock(app, start)}</span><strong>${clockRange(app, arrival.earliest, arrival.latest)}</strong><span>${clock(app, end)}</span></footer></div>`;
  }

  function howSheet(app, id) {
    const arrival = id && arrivalForTrip(app, id);
    const strong = (text) => (app.ios ? `<b>${text}</b>` : text);
    const reason = (ios, android, title, text) =>
      `<li><i>${icon(app, { ios, android }, app.ios ? 13 : 16, { weight: "semibold" })}</i><span><b>${title}</b>${text}</span></li>`;
    const value = arrival && estimate(app, arrival);
    const example =
      arrival &&
      `<div class="bus-example">${badge(arrival.line)}${number(value, app.ios && value.isRange ? 24 : 26)}${chip(app, chipKind(arrival), { small: true })}</div>${when(
        arrival.hasBasis,
        `<p>Baseado em ${strong("34 viagens")} desta linha em 7 dias, neste horário.</p><p>Em ${strong("9 de cada 10")}, o ônibus passou dentro dessa faixa.</p>${distribution(app, arrival)}`,
      )}`;
    return `<div class="scroll"><div class="bus-how"><header><h2>Como calculamos</h2><button data-act="close" aria-label="Fechar">${icon(app, { ios: "xmark", android: "Filled.Close" }, app.ios ? 11 : 24, { weight: "semibold" })}</button></header>
      ${example ?? ""}
      <ul>${reason("dot.radiowaves.left.and.right", "Filled.Sensors", "Onde o ônibus está agora", "A posição ao vivo ao longo da rota, atualizada a cada 10–20 s.")}${reason("clock", "Filled.History", "Quanto demoraram as viagens recentes", "Do ponto em que ele está até o seu, nos mesmos dias e horários.")}${reason("calendar", "Filled.CalendarMonth", "E a tabela oficial?", "Ela e a contagem do app da prefeitura ficam em segundo plano. Partimos do que os ônibus realmente fizeram.")}</ul>
      <footer>Quanto mais longe o ônibus, mais larga a faixa. Acima de 30 min, mostramos só um horário aproximado.</footer></div></div>`;
  }

  // ---------- Maps ----------

  // Fits `points` into `share` of a canvas, one scale for both axes.
  function projection(points, width, height, share) {
    const range = (key, least) => {
      const values = points.map((point) => point[key]);
      const [min, max] = [Math.min(...values), Math.max(...values)];
      return { mid: (min + max) / 2, span: Math.max(least, max - min) };
    };
    const lat = range("lat", 0.004);
    const lon = range("lon", 0.004);
    const squash = Math.cos((lat.mid * Math.PI) / 180);
    const scale = Math.min((width * share) / (lon.span * squash), (height * share) / lat.span);
    const round = (value) => Math.round(value * 10) / 10;
    return (point) => [
      round(width / 2 + (point.lon - lon.mid) * squash * scale),
      round(height / 2 - (point.lat - lat.mid) * scale),
    ];
  }

  const svgPath = (project, points) => points.map((point) => project(point).join(",")).join(" ");
  const canvas = (width, height, className, body, background = "none") =>
    `<svg class="bus-map ${className}" viewBox="0 0 ${width} ${height}" height="${height}" data-act="${background}">${body}</svg>`;

  const AREAS = [
    ["Centro", -12.2495, -38.973],
    ["Queimadinha", -12.247, -38.948],
    ["Parque Ipê", -12.2205, -38.95],
    ["Campo Limpo", -12.2275, -38.975],
    ["Novo Horizonte", -12.2115, -38.9775],
  ];

  // A stand-in for the system's map: a loose street grid, the lines' avenues and the campus.
  function cityMap(project) {
    const street = (from, to) => `<polyline points="${svgPath(project, [from, to])}"/>`;
    const steps = Array.from({ length: 26 }, (_, index) => index);
    const grid = each(
      steps,
      (step) =>
        street(
          { lat: -12.29 + step * 0.0058, lon: -39.04 },
          { lat: -12.28 + step * 0.0058, lon: -38.89 },
        ) +
        street(
          { lat: -12.29, lon: -39.045 + step * 0.0062 },
          { lat: -12.16, lon: -39.035 + step * 0.0062 },
        ),
    );
    const avenues = each(
      LINES,
      ({ number }) => `<polyline points="${svgPath(project, ROUTES[number].toCampus.stops)}"/>`,
    );
    const [x, y] = project({ lat: -12.1975, lon: -38.971 });
    const [edge] = project({ lat: -12.1975, lon: -38.9665 });
    return `<circle class="park" cx="${x}" cy="${y}" r="${edge - x}"/><g class="streets">${grid}</g><g class="avenues">${avenues}</g>
      ${each(AREAS, ([name, lat, lon]) => `<text class="area" x="${project({ lat, lon })[0]}" y="${project({ lat, lon })[1]}">${name}</text>`)}`;
  }

  // Android's own drawing: gently bowed avenues and a few blocks. Never a real map.
  function schematicStreets(width, height) {
    const rows = each([0, 1, 2, 3, 4], (index) => {
      const y = height * (0.09 + 0.2 * index);
      return `<path d="M0 ${y}Q${width / 2} ${y - height * 0.06} ${width} ${y + height * 0.04}"/>`;
    });
    const columns = each([0, 1, 2, 3, 4, 5, 6], (index) => {
      const x = width * (0.1 + 0.14 * index);
      return `<path d="M${x} 0Q${x + width * 0.025} ${height / 2} ${x - width * 0.015} ${height}"/>`;
    });
    const blocks = [
      [0.13, 0.14, 0.09, 0.11],
      [0.29, 0.69, 0.08, 0.13],
      [0.54, 0.5, 0.1, 0.1],
      [0.69, 0.68, 0.09, 0.14],
      [0.82, 0.32, 0.08, 0.09],
      [0.41, 0.18, 0.07, 0.09],
    ];
    return `<g class="streets">${rows}${columns}</g><g class="blocks">${each(blocks, ([x, y, w, h]) => `<rect x="${x * width}" y="${y * height}" width="${w * width}" height="${h * height}" rx="3"/>`)}</g>`;
  }

  // Marks are drawn around 0,0 and moved, so a bus glides between two positions.
  const mark = (project, point, className, body, attributes = "") => {
    const [x, y] = project(point);
    return `<g class="mark ${className}" style="transform:translate(${x}px,${y}px)"${attributes}>${body}</g>`;
  };
  const ringedStop = (radius, halo) =>
    `<circle class="halo" r="${halo}"/><circle class="ring" r="${radius}"/><circle class="pip" r="2.3"/>`;
  const youMark = (project) =>
    mark(project, HERE, "you", `<circle class="halo" r="12"/><circle class="body" r="6"/>`);

  function routeStop(app, project, { stop, index, mine, campus }) {
    if (index === mine)
      return mark(
        project,
        stop,
        "mine",
        `${app.ios ? ringedStop(5.3, 12) : ringedStop(7, 12)}${when(app.ios, `<text y="24">seu ponto</text>`)}`,
      );
    if (index === campus)
      return mark(
        project,
        stop,
        "campus",
        app.ios
          ? `<rect x="-13" y="-13" width="26" height="26" rx="8"/><g transform="translate(-7 -7)">${sf("graduationcap.fill", 11, { weight: "semibold" })}</g><text y="25">UEFS</text>`
          : `<rect x="-9" y="-9" width="18" height="18" rx="5"/><circle class="pip" r="3"/>`,
      );
    return mark(project, stop, "stop", `<circle r="${app.ios ? 2.5 : 3.5}"/>`);
  }

  function busMark(app, project, { id, location, followed }) {
    const heading = location.heading ?? 0;
    const parked = location.heading === undefined;
    const shape = app.ios ? "M0-9.5 6.6 7.6 0 4.3-6.6 7.6Z" : "M0-9 6 6 0 3-6 6Z";
    return mark(
      project,
      location,
      `vehicle${followed ? "" : " other"}`,
      `<circle class="plate" r="${app.ios && parked ? 11 : app.ios ? 14.5 : 12}"/>${parked ? '<circle class="body" r="6"/>' : `<path class="body" transform="rotate(${heading.toFixed(0)})" d="${shape}"/>`}`,
      ` data-key="${id}"`,
    );
  }

  function followMap(app, { route, mine, line, vehicles, showsMe }) {
    const [width, height] = app.ios ? [370, 332] : [380, 332];
    const points = route?.stops ?? BOARDING_STOPS;
    const extra = app.ios
      ? []
      : [...vehicles.map((bus) => bus.location), ...(showsMe ? [HERE] : [])];
    const project = projection([...points, ...extra], width, height, app.ios ? 0.78 : 0.76);
    const path = route && svgPath(project, route.stops);
    const marks = route
      ? `<polyline class="casing" points="${path}"/><polyline class="path" points="${path}"/>${each(route.stops, (stop, index) => routeStop(app, project, { stop, index, mine, campus: route.campus }))}${each(vehicles, (bus) => busMark(app, project, bus))}`
      : "";
    const base = app.ios ? cityMap(project) : schematicStreets(width, height);
    return `<div class="bus-frame" style="--bus:${lineColor(line)}">${canvas(width, height, "follow", `${base}${marks}${when(showsMe, youMark(project))}`)}${when(app.android, locationFab(app, showsMe))}</div>`;
  }

  function locationFab(app, isOn) {
    const { status } = read(app).location;
    return `<button class="bus-fab${isOn ? " on" : ""}" data-act="commute.toggleLocation" aria-label="${isOn ? "Ocultar" : "Mostrar"} minha localização">${status === "locating" ? ui.spinner(18, { color: "var(--on-surface-variant)" }) : md(isOn ? "Filled.LocationDisabled" : "Filled.MyLocation", 24)}</button>`;
  }

  // ---------- Following a bus ----------

  // The followed trip in the last answer, wherever its bus is; `arrival` is gone once it passed.
  function followed(app, id) {
    const data = read(app);
    const item = parseTrip(id);
    const { line, direction } = item;
    const route = ROUTES[line][direction];
    const home = direction === "toCampus" ? STOPS.mine : STOPS.departure;
    const mine = Math.max(0, indexOnRoute(route, data.plan?.[direction]?.stopId ?? home.id));
    const arrival = arrivalOf(data, direction, item, hasLostBus(data));
    const isGone = item.at - (data.received - data.trips) / MINUTE < -0.5;
    const isUnknown = data.quirks.has("noEstimate");
    return {
      line,
      direction,
      route,
      mine,
      arrival: isGone || isUnknown ? null : arrival,
      position: isUnknown ? undefined : arrival.position,
      hasPassed: !isUnknown && arrival.position > mine,
      minutesToOrigin: arrival.originArrival && minutesUntil(app, arrival.originArrival),
    };
  }

  const arrivalForTrip = (app, id) => followed(app, id).arrival;

  // The line's buses on the map: another waiting at the origin, and the followed one over it.
  function vehiclesOf({ route, line, position, minutesToOrigin, arrival }) {
    const parked = {
      id: "parked",
      followed: arrival?.state === "historical",
      location: { ...route.stops[0] },
    };
    const bus = (location) => ({ id: "bus", followed: true, location });
    if (position === 0) return [bus({ ...route.stops[0] })];
    if (position !== undefined) return [parked, bus(locate(route, position))];
    if (!minutesToOrigin) return [parked];
    // Still finishing the opposite trip towards this route's origin.
    const inbound = ROUTES[line].toCampus;
    const from = inbound.stops.length - 1 - minutesToOrigin / 5;
    return [parked, bus(locate(inbound, Math.max(0, from)))];
  }

  function followDetail(app, arrival) {
    const details = [];
    if (arrival.stopsAway && arrival.state === "live")
      details.push(
        arrival.stopsAway === 1
          ? "seu ponto é a próxima parada"
          : `a ${arrival.stopsAway} paradas do seu ponto`,
      );
    if (arrival.campusArrival) details.push(`chega na UEFS ~${clock(app, arrival.campusArrival)}`);
    else if (arrival.state === "waiting" && arrival.originDeparture)
      details.push(`costuma sair ${clock(app, arrival.originDeparture)}`);
    return details.join(" · ");
  }

  function followHeadline(app, bus) {
    const { arrival } = bus;
    const { answer } = read(app);
    if (answer !== "ready")
      return `<div class="bus-headline">${answer === "loading" ? ui.spinner(22, { color: "var(--primary)" }) : `<h3>Não deu para ver os ônibus agora</h3>`}</div>`;
    if (!arrival)
      return `<div class="bus-headline"><h2>${bus.hasPassed ? "Este ônibus já passou pelo seu ponto" : "Sem previsão para este ônibus agora"}</h2></div>`;
    const frozen = isOutdated(app);
    const detail = followDetail(app, arrival);
    const isDeparture = bus.direction === "fromCampus" && bus.mine === 0;
    const value = estimate(app, arrival, frozen);
    // SwiftUI shrinks a clock band to keep the words beside it on one line; Compose wraps them.
    const size = app.ios && value.isRange ? 38 : 46;
    return `<div class="bus-headline${arrival.signalLost ? " lost" : ""}"><div class="bus-when">${number(value, size, { dim: arrival.state === "historical" || frozen, stale: arrival.signalLost || frozen })}<span>${isDeparture ? "até a saída" : "até o seu ponto"}</span></div>${when(detail, `<p>${detail}</p>`)}</div>
      <div class="bus-status">${frozen ? offlineChip(app) : `${chip(app, chipKind(arrival))}${fixStamp(app, arrival)}`}</div>`;
  }

  // The lock screen on iOS, the notification shade on Android.
  function liveButton(app, id, canStart) {
    const data = read(app);
    // Android forgets the trip as soon as the bus passed.
    const isOn = data.live?.id === id && (app.ios || canStart);
    if (!isOn && (!canStart || !data.canGoLive)) return "";
    const where = app.ios ? "na tela bloqueada" : "nas notificações";
    const glyph = app.ios
      ? sf("platter.filled.bottom.iphone", 15, { weight: "semibold" })
      : md(isOn ? "Filled.NotificationsOff" : "Filled.NotificationsActive", 24);
    return ui.button(app, `${isOn ? "Parar de acompanhar" : "Acompanhar"} ${where}`, {
      tone: "neutral",
      className: "bus-quiet",
      icon: glyph,
      action: `commute.toggleLive:${id}`,
    });
  }

  function locationButton(app, isOn) {
    return ui.button(app, `${isOn ? "Ocultar" : "Mostrar"} minha localização`, {
      tone: "neutral",
      className: "bus-quiet",
      icon: sf("location", 15, { weight: "semibold" }),
      action: "commute.toggleLocation",
    });
  }

  const locationDenied = (app, text) =>
    notice(app, {
      title: "Sem acesso à localização",
      text,
      ios: "location.slash",
      android: "Filled.LocationOff",
      action: "commute.openSettings:location",
      actionLabel: "Permitir em Ajustes",
    });

  // Opened without a trip (a link), the screen follows the first one on the board.
  const followId = (app, id) =>
    id ?? app.data.commute.live?.id ?? tripId("toCampus", trip("087", 9));

  function followScreen(app, arg) {
    const id = followId(app, arg);
    const data = read(app);
    const bus = followed(app, id);
    const { line, direction, mine, position } = bus;
    const hasRoute = data.network === "ready";
    const vehicles = data.answer === "ready" && hasRoute ? vehiclesOf(bus) : [];
    const { status, isShown } = data.location;
    const names = shortNames(bus.route, direction);
    const caption = `Só os ônibus do ${line} · ${vehicles.length} na linha agora`;
    const warning = when(
      data.answer === "ready" && (isFailing(app) || isOutdated(app)),
      `<div class="bus-warning">${offlineNotice(app)}</div>`,
    );
    const body = `<div class="bus-follow">${warning}${followHeadline(app, bus)}
      ${followMap(app, { route: hasRoute && bus.route, mine, line, vehicles, showsMe: isShown })}
      <p class="bus-caption"><span>${caption}</span>${when(app.android, "<span>Mapa esquemático</span>")}</p>
      ${when(hasRoute, `<div class="bus-card bus-line-card">${routeLine(app, { names, position, mine, line })}</div>`)}
      ${liveButton(app, id, hasRoute && Boolean(bus.arrival))}
      ${when(app.android && data.notificationsOff, notice(app, { title: "Notificações desligadas", text: "Ative as notificações do UNES para acompanhar o ônibus fora do app.", android: "Filled.NotificationsOff", action: "commute.openSettings:notifications" }))}
      ${when(app.ios, locationButton(app, isShown))}
      ${when(status === "denied", locationDenied(app, "Tudo bem: o mapa e a previsão funcionam sem ela."))}</div>`;
    return ui.page(app, {
      title: `Seguindo o ${line}`,
      back: true,
      trailing: {
        icon: app.ios ? "info.circle" : "Outlined.Info",
        act: `sheet:commute.how:${bus.arrival ? id : ""}`,
        label: "Como calculamos",
        color: app.android && "var(--on-surface-variant)",
      },
      className: "bus-page",
      body,
    });
  }

  // ---------- Setup ----------

  const beginSetup = ({ plan }) => {
    const saved = savedDirections(plan);
    return {
      existing: plan,
      directions: saved.length ? saved : ["toCampus"],
      stopId: plan.toCampus?.stopId ?? null,
      query: "",
      showsAll: false,
      isNear: false,
      picks: {},
      busy: null,
    };
  };
  // The three steps share one session, started by whichever of them opens first.
  const setupOf = (data) => (data.setup ??= beginSetup(data));

  const totalSteps = ({ directions }) =>
    1 + (directions.includes("toCampus") ? 2 : 0) + (directions.includes("fromCampus") ? 1 : 0);
  const directionAfter = ({ directions }, direction) =>
    directions[directions.indexOf(direction) + 1];

  // What the lines step starts from: the saved lines when the stop is the same, else all of them.
  function picksOf(data, direction) {
    const setup = setupOf(data);
    const stopId = direction === "toCampus" ? setup.stopId : STOPS.departure.id;
    if (setup.picks[direction]?.stopId !== stopId) {
      const saved = setup.existing[direction];
      const serving = linesServing(stopId, direction);
      const kept = saved?.stopId === stopId ? saved.lines.filter((l) => serving.includes(l)) : [];
      setup.picks[direction] = {
        stopId,
        lines: kept.length ? kept : serving,
        walk: saved?.walk ?? (direction === "toCampus" ? 5 : 3),
      };
    }
    return setup.picks[direction];
  }

  function setupPage(app, { step, barTitle, title, subtitle, body, footer, back = true }) {
    const total = totalSteps(setupOf(read(app)));
    const progress = `<div class="bus-steps">${each(Array.from({ length: total }), (_, index) => `<i class="${index < step ? "on" : ""}"></i>`)}</div>`;
    return ui.page(app, {
      title: barTitle,
      back,
      className: "bus-page bus-setup",
      body: `${when(app.android, progress)}<div class="bus-form"><small>${step} de ${total}</small><h1>${title}</h1><p>${subtitle}</p>${body}</div>`,
      footer,
    });
  }

  const checkmark = (app, isOn) =>
    `<i class="bus-check${isOn ? " on" : ""}">${when(isOn, icon(app, { ios: "checkmark", android: "Filled.Check" }, app.ios ? 11 : 16, { weight: "bold" }))}</i>`;

  function directionOption(app, direction, { ios, android, text }) {
    const isOn = setupOf(read(app)).directions.includes(direction);
    return `<button class="bus-option${when(app.ios, " press")}${isOn ? " on" : ""}" role="checkbox" aria-checked="${isOn}" data-act="commute.toggleDirection:${direction}"><i>${icon(app, { ios, android }, app.ios ? 19 : 22, { weight: "semibold" })}</i><span><b>${DIRECTION_NAME[direction]}</b>${text}</span>${checkmark(app, isOn)}</button>`;
  }

  function directionScreen(app) {
    const setup = setupOf(read(app));
    const removing = setup.busy === "removing";
    const body = `<div class="bus-options">
      ${directionOption(app, "toCampus", { ios: "figure.walk.arrival", android: "Filled.Login", text: "Do seu ponto até o campus, antes da primeira aula." })}
      ${directionOption(app, "fromCampus", { ios: "figure.walk.departure", android: "Filled.Logout", text: "Da Av. Transnordestina · Novo Horizonte (Saída), depois da última aula." })}</div>
      ${notice(app, {
        title: app.ios ? undefined : "Funciona sem localização.",
        text: app.ios
          ? "Funciona sem localização. Você só diz onde costuma embarcar."
          : "Você só diz onde costuma embarcar.",
        ios: "location.slash",
        android: "Filled.LocationOff",
      })}
      ${when(savedDirections(setup.existing).length, `<button class="bus-remove" data-act="dialog:commute.remove"${removing ? " disabled" : ""}>${removing ? (app.ios ? ui.activity(app, 20) : ui.spinner(18, { color: "var(--primary)" })) : "Remover meu trajeto"}</button>`)}`;
    return setupPage(app, {
      step: 1,
      barTitle: "Meu trajeto",
      title: "Quando você quer saber do ônibus?",
      subtitle: "Pode marcar os dois. Cada direção tem o seu ponto.",
      body,
      back: "commute.leaveSetup",
      footer: ui.button(app, "Continuar", {
        arrow: app.android,
        action: "commute.continueFromDirection",
      }),
    });
  }

  // Accent- and case-insensitive, so "quiteria" finds "Quitéria".
  const normalize = (text) => text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase().trim();

  function visibleStops({ query, isNear, stopId }) {
    const needle = normalize(query);
    const stops = BOARDING_STOPS.filter(({ name, area }) =>
      normalize(`${name} ${area ?? ""}`).includes(needle),
    );
    if (isNear) return stops.toSorted((a, b) => distance(a, HERE) - distance(b, HERE));
    // Otherwise the chosen stop leads the list.
    return [...stops.filter(({ id }) => id === stopId), ...stops.filter(({ id }) => id !== stopId)];
  }

  function distanceLabel(app, stop) {
    const metres = distance(stop, HERE);
    if (metres >= 1000) return `${format.decimal(metres / 1000)} km`;
    return `${app.ios ? Math.round(metres / 10) * 10 : Math.round(metres)} m`;
  }

  function stopRow(app, stop, { stopId, isNear }) {
    const isOn = stop.id === stopId;
    return `<button class="bus-stop${isOn ? " on" : ""}" data-key="${stop.id}" role="radio" aria-checked="${isOn}" data-act="commute.pickStop:${stop.id}">${icon(app, { ios: "mappin", android: "Filled.LocationOn" }, app.ios ? 16 : 20)}<span><b>${esc(stop.name)}</b><small>${when(stop.area, `<em>${esc(stop.area)}</em>`)}${when(isNear, `<u>· ${distanceLabel(app, stop)}</u>`)}${each(linesServing(stop.id, "toCampus"), (line) => badge(line, { size: "small" }))}</small></span>${app.ios ? checkmark(app, isOn) : `<i class="bus-radio${isOn ? " on" : ""}"></i>`}</button>`;
  }

  function pickerMap(app, stops, { stopId, isNear }) {
    const [width, height] = app.ios ? [362, 188] : [372, 188];
    const near = (metres) => metres / 111_000;
    const around = [
      { lat: HERE.lat - near(1200), lon: HERE.lon },
      { lat: HERE.lat + near(1200), lon: HERE.lon },
    ];
    const points =
      app.ios && isNear
        ? around
        : [...(stops.length ? stops : BOARDING_STOPS), ...(isNear ? [HERE] : [])];
    const project = projection(points, width, height, app.ios ? (isNear ? 1 : 0.7) : 0.76);
    // The chosen stop draws last, over its neighbours.
    const ordered = stops.toSorted((a, b) => (a.id === stopId) - (b.id === stopId));
    const marks = each(ordered, (stop) => {
      const isOn = stop.id === stopId;
      const pin = app.ios
        ? `<g transform="scale(${isOn ? 1.35 : 1})"><path class="pin" d="M0 0C-3-4-12-7-12-16A12 12 0 0 1 12-16C12-7 3-4 0 0Z"/><g class="glyph" transform="translate(-7.5 -23.5)">${sf("bus.fill", 11.5)}</g></g>${when(isOn, `<text y="13">${esc(stop.name)}</text>`)}`
        : `<circle class="touch" r="20"/>${isOn ? ringedStop(7, 12) : '<circle r="3.5"/>'}`;
      const act = ` data-key="${stop.id}" data-act="commute.pickStop:${stop.id}"`;
      return mark(
        project,
        stop,
        `${app.ios ? "balloon" : isOn ? "mine" : "stop"}${isOn ? " on" : ""}`,
        pin,
        act,
      );
    });
    const base = app.ios ? cityMap(project) : schematicStreets(width, height);
    return `<div class="bus-frame picker">${canvas(width, height, "picker", `${base}${marks}${when(isNear, youMark(project))}`, app.ios ? "commute.pickStop:" : "none")}</div><p class="bus-caption">${app.ios ? "Toque em um ponto no mapa para escolher" : "Mapa esquemático · toque em um ponto para escolher"}</p>`;
  }

  function locationRow(app, { isNear }) {
    const { status } = read(app).location;
    if (status === "denied")
      return locationDenied(app, "Tudo bem: procure seu ponto pelo nome ou toque nele no mapa.");
    const label =
      status === "unavailable"
        ? "Localização indisponível · tentar de novo"
        : isNear
          ? "Pontos perto de você"
          : "Usar minha localização";
    const isLocating = status === "locating";
    const glyph = app.ios
      ? isLocating
        ? ui.activity(app, 20)
        : sf(isNear ? "location.fill" : "location", 15, { weight: "semibold" })
      : isLocating
        ? ui.spinner(18, { color: "var(--primary)" })
        : md("Filled.MyLocation", 18);
    return ui.button(app, label, {
      tone: "neutral",
      className: "bus-quiet",
      icon: glyph,
      disabled: app.ios && isLocating,
      action: "commute.useLocation",
    });
  }

  const loadFailed = (app) =>
    notice(app, {
      title: "Não deu para ver os ônibus agora",
      text: "Não deu para carregar os pontos. Verifique a conexão.",
      ios: "icloud.slash",
      android: "Filled.Warning",
      action: "commute.loadNetwork",
      actionLabel: "Tentar novamente",
    });

  function stopScreen(app) {
    const data = read(app);
    const setup = setupOf(data);
    const stops = visibleStops(setup);
    const shown = setup.showsAll || setup.query ? stops : stops.slice(0, 8);
    const heading = setup.isNear ? "Pontos próximos" : "Pontos";
    const list = `<section class="bus-stops">${app.ios ? sectionHeader(heading) : `<h2>${heading}</h2>`}
      ${stops.length ? `<div class="bus-card">${each(shown, (stop) => stopRow(app, stop, setup))}</div>` : `<p class="bus-none">Nenhum ponto com esse nome.</p>`}
      ${when(shown.length < stops.length, `<button class="bus-more" data-act="commute.showAllStops">Ver todos os ${stops.length} pontos</button>`)}</section>`;
    const content = {
      ready: () => `${pickerMap(app, stops, setup)}${list}`,
      loading: () => spinner(app),
      failed: () => loadFailed(app),
    }[data.network]();
    return setupPage(app, {
      step: 2,
      barTitle: DIRECTION_NAME.toCampus,
      title: "Onde você embarca?",
      subtitle: "O ponto onde você realmente pega o ônibus, não o terminal.",
      body: `${ui.searchField(app, { value: setup.query, placeholder: "Rua, avenida ou nome do ponto", bind: "commute.setup.query", clear: "commute.clearSearch", className: "bus-search" })}${locationRow(app, setup)}${content}`,
      footer: ui.button(app, setup.stopId ? "Continuar" : "Escolha um ponto", {
        arrow: app.android,
        disabled: !setup.stopId || data.network !== "ready",
        action: "commute.continueFromStop",
      }),
    });
  }

  function lineRow(app, { number, name }, { direction, stopId, lines }) {
    const serves = linesServing(stopId, direction).includes(number);
    const isOn = lines.includes(number);
    const [least, most] = ROUTES[number][direction].minutes;
    const box = checkmark(app, isOn);
    return `<button class="bus-pick${serves ? "" : " off"}" data-key="${number}" role="checkbox" aria-checked="${isOn}" data-act="commute.toggleLine:${direction}.${number}"${serves ? "" : " disabled"}>${badge(number, { size: "large", ghost: !isOn })}<span><b>${name}</b>${serves ? `${least}–${most} min de ponta a ponta` : "não passa neste ponto"}</span>${when(serves, box)}</button>`;
  }

  function walkCard(app, direction, walk) {
    const hint =
      direction === "toCampus"
        ? "Quanto você leva a pé, de casa até lá."
        : "Quanto você leva a pé, da sala até lá.";
    const step = (by, label, sign) =>
      `<button data-act="commute.stepWalk:${direction}.${by}" aria-label="${label}"${walk + by < 0 || walk + by > 30 ? " disabled" : ""}>${sign}</button>`;
    if (app.ios)
      return `<section class="bus-walk">${sectionHeader("Até o ponto", hint)}<div class="bus-card"><i>${sf("figure.walk", 17)}</i><b>Caminhada</b><strong>${walk} min</strong><span class="bus-stepper">${step(-1, "Menos", "−")}${step(1, "Mais", "+")}</span></div></section>`;
    return `<section class="bus-walk"><h2>Até o ponto</h2><p>${hint}</p><div class="bus-card"><div>${md("Filled.DirectionsWalk", 21)}<b>Caminhada</b><strong>${walk} min</strong></div>
      <div class="bus-slider" data-scrub="commute.slideWalk:${direction}" role="slider" aria-valuemin="0" aria-valuemax="30" aria-valuenow="${walk}" style="--value:${walk / 30}"><i></i><u></u><b></b></div><footer><span>0 min</span><span>30 min</span></footer></div></section>`;
  }

  function linesScreen(app, arg) {
    const direction = arg ?? "toCampus";
    const data = read(app);
    const setup = setupOf(data);
    const picks = picksOf(data, direction);
    const isLast = !directionAfter(setup, direction);
    const saving = setup.busy === "saving";
    const serving = linesServing(picks.stopId, direction);
    const ordered = LINES.toSorted(
      (a, b) => serving.includes(b.number) - serving.includes(a.number),
    );
    const isReady = data.network === "ready" && !data.quirks.has("noStop");
    const content = {
      ready: () =>
        isReady
          ? `<div class="bus-card">${each(ordered, (line) => lineRow(app, line, { direction, ...picks }))}</div>${walkCard(app, direction, picks.walk)}`
          : notice(app, {
              title: "Não deu para ver os ônibus agora",
              text: "As linhas deste trajeto não estão disponíveis agora.",
              android: "Filled.Warning",
            }),
      loading: () => spinner(app),
      failed: () => loadFailed(app),
    }[data.network]();
    const label = isLast ? "Salvar meu trajeto" : "Continuar";
    return setupPage(app, {
      step: direction === "toCampus" ? 3 : totalSteps(setup),
      barTitle: isReady ? (stopById(picks.stopId)?.name ?? "") : "",
      title: direction === "toCampus" ? "Suas linhas neste ponto" : "Suas linhas para voltar",
      subtitle: "Marque as que você realmente pega. As outras ficam de fora.",
      body: content,
      footer:
        saving && app.ios
          ? `<button class="btn dark" disabled>${ui.activity(app, 20, "var(--surface)")}</button>`
          : ui.button(app, label, {
              arrow: app.android,
              loading: saving,
              disabled: !isReady || !picks.lines.length,
              action: `commute.save:${direction}`,
            }),
    });
  }

  // ---------- The line on Hoje ----------

  // "Meu trajeto em Hoje", in the settings, turns it off.
  const heroIsShown = (app) => app.flags.commute && app.data.settings?.commuteOnHome !== false;

  function heroDirection(app) {
    const today = app.sample.classesOn((app.now.getDay() + 6) % 7);
    const starts = today.map(({ start }) => start);
    return directionByTime(app, starts.length ? Math.min(...starts) : undefined);
  }

  const heroIcon = (app, ios, android) =>
    `<i>${icon(app, { ios, android }, app.ios ? 16 : 20)}</i>`;

  const heroInvite = (app) =>
    `<div class="bus-hero-row">${app.ios ? `<i>${sf("bus", 17)}</i>` : `<i class="bright">${md("Outlined.DirectionsBus", 22)}</i>`}<span><b>Vai de ônibus?</b><small>Salve seu ponto e veja aqui quando o seu passa.</small></span><button class="bus-hero-go" data-act="commute.edit">Configurar</button></div>`;

  function heroInbound(app, arrival, stop) {
    const frozen = isOutdated(app);
    const tail =
      arrival.signalLost && arrival.lastSeen
        ? `visto perto de ${arrival.lastSeen}`
        : {
            live: `chega na UEFS ~${clock(app, arrival.campusArrival)}`,
            waiting: `costuma sair ${clock(app, arrival.originDeparture)}`,
            historical: "nenhum ônibus visível ainda",
          }[arrival.state];
    const where =
      arrival.state === "historical"
        ? `costuma passar em ${stop.name}`
        : `no seu ponto · ${stop.name}`;
    return `<div class="bus-hero-inbound">${badge(arrival.line)}<div>${number(estimate(app, arrival, frozen), arrival.state === "live" ? 30 : 26, { stale: arrival.signalLost || frozen, dark: true })}<small>${esc(where)}</small><small>${esc(tail)}</small>
      <p>${frozen ? offlineChip(app, { dark: true }) : chip(app, chipKind(arrival), { dark: true })}${when(arrival.isFlaky, chip(app, "flaky", { dark: true }))}<s></s>${when(!frozen, fixStamp(app, arrival, { dark: true, short: true }))}</p></div>${when(app.android, md("Filled.ChevronRight", 20, { className: "go" }))}</div>`;
  }

  function heroGoingHome(app, arrival, stop) {
    const time = number(about(app, arrival.expected, arrival.state === "historical"), 24, {
      dark: true,
    });
    return `<div class="bus-hero-home"><div>${badge(arrival.line)}<span><b>Voltando?</b><small>O ${arrival.line} sai da UEFS</small>${time}</span>${when(app.android, md("Filled.ChevronRight", 20, { className: "go" }))}</div>
      <p>${isOutdated(app) ? offlineChip(app, { dark: true }) : departureChip(app, arrival, { dark: true })}<small class="clamp-1">${esc(departureName(stop))}</small></p></div>`;
  }

  const heroQuiet = (glyph, title, detail) =>
    `<div class="bus-hero-row">${glyph}<span><b>${title}</b><small>${esc(detail)}</small></span></div>`;

  function heroPlaceholder(app, { lines }, stop) {
    const failed = read(app).answer === "none";
    return `<div class="bus-hero-inbound waiting">${app.ios ? '<i class="bus-badge"></i>' : badge(lines[0])}<div>${failed ? "<b>Não deu para ver os ônibus agora</b>" : "<u></u>"}<small>${esc(`no seu ponto · ${stop.name}`)}</small></div></div>`;
  }

  function heroContent(app, direction) {
    const data = read(app);
    const saved = data.plan[direction];
    const stop = stopById(saved.stopId);
    const stopName = direction === "fromCampus" ? departureName(stop) : stop.name;
    if (data.answer !== "ready") return heroPlaceholder(app, saved, stop);
    const board = boardOf(app, direction);
    const outdated = isOutdated(app);
    // The next one worth a glance, skipping buses already gone.
    const arrival = board.arrivals.find(
      ({ latest, phase }) => latest > app.now || (phase === "atStop" && !outdated),
    );
    if (arrival)
      return (direction === "toCampus" ? heroInbound : heroGoingHome)(app, arrival, stop);
    if (outdated)
      return heroQuiet(
        heroIcon(app, "wifi.slash", "Filled.WifiOff"),
        "Sem conexão com o UNES",
        stopName,
      );
    const { next, serviceToday } = board;
    return heroQuiet(
      serviceToday
        ? heroIcon(app, "clock", "Outlined.Schedule")
        : heroIcon(app, "calendar", "Outlined.CalendarMonth"),
      serviceToday ? "Nenhum ônibus previsto agora" : "Sem viagens destas linhas hoje",
      next
        ? `Próximo: o ${next.line} de ${weekday(app, next.usual)}, ~${clock(app, next.usual)}`
        : stopName,
    );
  }

  // The last row of the class hero, on its mesh, below a hairline. On a day whose hero has no
  // class it is a card of its own: commuteHero(app, { card: true }).
  parts.commuteHero = (app, { card = false } = {}) => {
    if (!heroIsShown(app)) return "";
    const direction = heroDirection(app);
    const line = hasPlan(read(app))
      ? `<div class="bus-hero-tap" role="button" tabindex="0" data-act="commute.openBoard:${direction}">${heroContent(app, direction)}</div>`
      : heroInvite(app);
    return card
      ? `<div class="bus-hero bus-hero-card scale-in" style="--delay:${app.ios ? 0.1 : 0.14}s">${ui.mesh("warm")}<i class="veil"></i>${line}</div>`
      : `<div class="bus-hero">${line}</div>`;
  };

  // ---------- Outside the app ----------

  // What the Live Activity (iOS) or the ongoing notification (Android) knows. It goes stale
  // after three minutes without a push.
  function liveContent(app) {
    const data = read(app);
    if (!data.live) return null;
    const { id, hasEnded } = data.live;
    const bus = followed(app, id);
    const isStale = +app.now - data.received > 3 * MINUTE;
    const last = bus.mine > 0 ? bus.mine : bus.route.stops.length - 1;
    const arrival = hasEnded ? null : bus.arrival;
    return {
      ...bus,
      id,
      arrival,
      hasEnded,
      isStale,
      isFrozen: isStale || arrival?.signalLost,
      stops: bus.route.stops.slice(0, last + 1),
      names: shortNames(bus.route, bus.direction).slice(0, last + 1),
      position: bus.position === undefined ? undefined : Math.min(bus.position, last),
    };
  }

  function activityCaption(app, live) {
    if (live.isFrozen)
      return `<small class="frozen">${sf(live.isStale ? "wifi.slash" : CHIPS.stale[1], 11, { weight: "semibold" })}${live.isStale ? "Sem conexão" : "Sem sinal"}</small>`;
    if (live.mine > 0) return "<small>até o ponto</small>";
    return `<small>${live.direction === "toCampus" ? "sai do Terminal" : "sai da UEFS"}</small>`;
  }

  // The body the lock screen and the expanded island share; the island drops the stop names.
  function activityBody(app, live, isIsland) {
    const { arrival, names, position, mine, line } = live;
    const board =
      arrival &&
      `<div class="bus-activity-board"><div>${activityCaption(app, live)}${number(estimate(app, arrival, live.isStale), 30, { dim: arrival.state === "historical", stale: live.isFrozen, dark: isIsland })}</div>${when(arrival.campusArrival, `<div><small>chega na UEFS</small>${number(about(app, arrival.campusArrival), 20, { dark: isIsland })}</div>`)}</div>`;
    return `${board || `<p>${live.hasPassed && !live.hasEnded ? "Este ônibus já passou pelo seu ponto" : "Sem previsão para este ônibus agora"}</p>`}
      ${when(!live.hasEnded, routeLine(app, { names, position, mine, line, dark: isIsland, labels: !isIsland, width: 346 }))}`;
  }

  const activityBanner = (app, live) =>
    `<button class="bus-activity" data-act="commute.openLive"><header>${badge(live.line)}<span>${lineName(live.line)}</span></header>${activityBody(app, live, false)}</button>`;

  // Beside the camera there is no room for a clock band: the most likely time stands in for it.
  function compactEstimate(app, live) {
    const { arrival } = live;
    if (!arrival)
      return `<em>${live.hasPassed && !live.hasEnded ? "já passou" : "sem previsão"}</em>`;
    if (live.isFrozen) return `<em>${live.isStale ? "Sem conexão" : "Sem sinal"}</em>`;
    const value =
      arrival.state === "waiting" ? about(app, arrival.expected) : estimate(app, arrival);
    return number(value, 16, { dark: true });
  }

  function minimalGlyph(app, live) {
    const { digits } = (live.arrival && !live.isFrozen && estimate(app, live.arrival)) || {};
    if (digits) return `<b>${digits}</b>`;
    return live.arrival && live.isFrozen
      ? sf(CHIPS.stale[1], 11, { weight: "semibold" })
      : sf("bus.fill", 12, { weight: "semibold", color: lineColor(live.line) });
  }

  // The Dynamic Island in its three sizes. Press and hold expands it, as on the phone.
  function island(app) {
    const live = liveContent(app);
    if (!live) return undefined;
    const { island: size } = read(app);
    if (size === "expanded")
      return {
        expanded: true,
        html: `<button class="bus-island large" data-act="commute.openLive"><header>${badge(live.line)}<span>${lineName(live.line)}</span></header>${activityBody(app, live, true)}</button>`,
      };
    if (size === "minimal")
      return {
        html: `<button class="bus-island minimal" data-act="commute.openLive">${minimalGlyph(app, live)}</button>`,
      };
    return {
      html: `<button class="bus-island" data-act="commute.openLive" data-hold="commute.resizeIsland:expanded">${badge(live.line, { size: "small" })}${compactEstimate(app, live)}</button>`,
    };
  }

  function liveTitle(app, live) {
    const value = estimate(app, live.arrival, live.isStale);
    if (value.text === "no ponto") return "Ônibus no ponto";
    const until =
      live.direction === "fromCampus" && live.mine === 0 ? "até a saída" : "até o seu ponto";
    return `${value.approximate ? "~" : ""}${value.text} ${until}`;
  }

  // The route as the platform's progress track: one segment per stop-to-stop span, in metres.
  function liveTrack({ stops, position, mine, line }, isPlain) {
    const spans = stops.slice(1).map((stop, index) => distance(stops[index], stop));
    const total = spans.reduce((sum, span) => sum + span, 0);
    const upTo = (index) =>
      spans.reduce((sum, span, at) => sum + span * Math.min(1, Math.max(0, index - at)), 0) / total;
    const progress = position === undefined ? 0 : upTo(position);
    if (isPlain)
      return `<div class="bus-track plain" style="--bus:${lineColor(line)}"><div><i style="width:${progress * 100}%"></i></div></div>`;
    const pin = `<u>${md("Filled.LocationOn", 18)}</u>`;
    let start = 0;
    const segments = each(spans, (span) => {
      const share = span / total;
      const filled = Math.min(1, Math.max(0, (progress - start) / share));
      start += share;
      return `<i style="flex:${share}"><b style="width:${filled * 100}%"></b></i>`;
    });
    return `<div class="bus-track" style="--bus:${lineColor(line)}">${when(mine === 0, pin)}<div>${segments}${when(position !== undefined, `<em style="left:${progress * 100}%">${md("Filled.DirectionsBus", 16)}</em>`)}</div>${when(mine === stops.length - 1, pin)}</div>`;
  }

  // Android 16 pins this as a Live Update; earlier versions draw a plain progress bar.
  function liveNotification(app, live) {
    const { arrival, line } = live;
    const { isPlain } = read(app).live;
    const degraded = live.isStale ? "Sem conexão" : arrival?.signalLost && "Sem sinal";
    const title = arrival
      ? liveTitle(app, live)
      : live.hasPassed && !live.hasEnded
        ? "Este ônibus já passou pelo seu ponto"
        : "Sem previsão para este ônibus agora";
    const text = arrival
      ? [degraded, followDetail(app, arrival)].filter(Boolean).join(" · ") || lineName(line)
      : `Linha ${line}`;
    return `<div class="bus-live" role="button" tabindex="0" data-act="commute.openLive" style="--bus:${lineColor(line)}"><i>${md("Filled.DirectionsBus", 16)}</i><div><header>UNES${when(arrival, ` · Linha ${line}`)} · agora</header><strong>${title}</strong><p>${text}</p>${when(arrival, `${liveTrack(live, isPlain)}<button data-act="commute.toggleLive:${live.id}">Parar</button>`)}</div></div>`;
  }

  // The status bar chip is cut past about seven characters, so a long band keeps its digits.
  function liveChip(app, live) {
    if (!live.arrival || read(app).live.isPlain) return "";
    const value = estimate(app, live.arrival, live.isStale);
    const { text, digits, approximate } = value.isRange ? about(app, live.arrival.expected) : value;
    const label = `${approximate ? "~" : ""}${text}`;
    return `<button class="bus-live-chip" data-act="commute.toggleShade" style="--bus:${lineColor(live.line)}">${md("Filled.DirectionsBus", 13)}${label.length > 7 && digits ? digits : label}</button>`;
  }

  function lockScreen(app) {
    const live = liveContent(app);
    const html = live ? (app.ios ? activityBanner : liveNotification)(app, live) : "";
    return ui.lockScreen(app, { html });
  }

  function outsideScreen(app) {
    const live = liveContent(app);
    if (app.ios)
      return `<div class="bus-outside" data-act="commute.resizeIsland:compact">${ui.homeScreen(app)}</div>`;
    const { isShadeOpen } = read(app);
    return `<div class="bus-outside">${ui.homeScreen(app)}${live ? liveChip(app, live) : ""}${when(live && isShadeOpen, `<div class="bus-shade" data-act="commute.toggleShade">${live && liveNotification(app, live)}</div>`)}</div>`;
  }

  // ---------- Behaviour ----------

  // A request the student is waiting for.
  function answerLater(app, ms, settle) {
    app.after(ms, () => settle(!isFailing(app)));
  }

  function loadBoard(app) {
    const data = read(app);
    data.answer = "loading";
    data.beats = 0;
    answerLater(app, 650, (ok) => {
      data.answer = ok ? "ready" : "none";
      if (ok) data.received = +app.now;
    });
  }

  function loadNetwork(app) {
    const data = read(app);
    data.network = "loading";
    answerLater(app, 700, (ok) => {
      data.network = ok ? "ready" : "failed";
    });
  }

  const requestPermission = (app, name) => {
    const prompts = {
      location: {
        title: app.ios
          ? "Permitir que “UNES” use sua localização?"
          : "Permitir que o UNES acesse a localização deste dispositivo?",
        message:
          "Sua localização mostra os pontos de ônibus mais perto e você no mapa do trajeto. Ela não sai do aparelho.",
        once: true,
      },
      notifications: { title: "Permitir que o UNES envie notificações para você?" },
    };
    app.dialog("system.permission", {
      ...prompts[name],
      action: `commute.allow:${name}`,
      denied: `commute.deny:${name}`,
    });
  };

  // Finds the student: in the stop list, or on the followed bus' map.
  function findMe(app) {
    const { location, setup } = read(app);
    const inSetup = app.current.name === "commute.setup.stop";
    location.status = "locating";
    app.after(900, () => {
      const found = app.outcome !== "commute.location-error";
      location.status = found || !inSetup ? "idle" : "unavailable";
      if (!found) return;
      if (inSetup) Object.assign(setup, { isNear: true, query: "" });
      else location.isShown = true;
    });
  }

  function goLive(app, id) {
    const data = read(app);
    data.live = { id };
    data.notificationsOff = false;
  }

  const actions = {
    // ----- The board -----
    leave(app) {
      app.data.commute.picked = null;
      app.pop();
    },
    pickDirection(app, direction) {
      const data = read(app);
      if (boardDirection(app, app.current.arg) === direction) return;
      data.picked = direction;
      loadBoard(app);
    },
    open: (app, id) => app.push("commute.follow", id),
    openBoard(app, direction) {
      app.data.commute.picked = null;
      app.push("commute", direction);
    },
    edit(app) {
      const data = read(app);
      data.setup = beginSetup(data);
      app.push("commute.setup.direction");
    },

    // ----- Following -----
    toggleLocation(app) {
      const { location } = read(app);
      if (location.isShown) location.isShown = false;
      else actions.useLocation(app);
    },
    toggleLive(app, id) {
      const data = read(app);
      if (data.live?.id === id) data.live = null;
      else if (app.ios || data.notifications === "granted") goLive(app, id);
      else if (data.notifications === "denied") data.notificationsOff = true;
      else {
        data.wantsLive = id;
        requestPermission(app, "notifications");
      }
    },
    openSettings: (app, name) => requestPermission(app, name),

    // ----- Permissions -----
    useLocation(app) {
      const { location } = read(app);
      if (location.status === "locating") return;
      if (location.permission === "granted") findMe(app);
      else if (location.permission === "denied") location.status = "denied";
      else requestPermission(app, "location");
    },
    allow(app, name) {
      const data = read(app);
      if (name === "location") {
        data.location.permission = "granted";
        findMe(app);
      } else {
        data.notifications = "granted";
        data.notificationsOff = false;
        if (data.wantsLive) goLive(app, data.wantsLive);
      }
    },
    deny(app, name) {
      const data = read(app);
      if (name === "location")
        Object.assign(data.location, { permission: "denied", status: "denied" });
      else Object.assign(data, { notifications: "denied", notificationsOff: true });
    },

    // ----- Setup -----
    leaveSetup(app) {
      app.data.commute.setup = null;
      app.pop();
    },
    // At least one direction stays on.
    toggleDirection(app, direction) {
      const setup = setupOf(read(app));
      const isOn = setup.directions.includes(direction);
      if (isOn && setup.directions.length === 1) return;
      setup.directions = DIRECTIONS.filter((id) =>
        id === direction ? !isOn : setup.directions.includes(id),
      );
    },
    continueFromDirection(app) {
      const { directions } = setupOf(read(app));
      if (directions.includes("toCampus")) app.push("commute.setup.stop");
      else app.push("commute.setup.lines", "fromCampus");
      if (isFailing(app) || app.data.commute.network === "failed") loadNetwork(app);
    },
    loadNetwork,
    clearSearch(app) {
      setupOf(read(app)).query = "";
    },
    pickStop(app, id) {
      setupOf(read(app)).stopId = id || null;
    },
    showAllStops(app) {
      setupOf(read(app)).showsAll = true;
    },
    continueFromStop: (app) => app.push("commute.setup.lines", "toCampus"),
    toggleLine(app, arg) {
      const [direction, line] = arg.split(".");
      const picks = picksOf(read(app), direction);
      picks.lines = linesServing(picks.stopId, direction).filter((number) =>
        number === line ? !picks.lines.includes(number) : picks.lines.includes(number),
      );
    },
    stepWalk(app, arg) {
      const [direction, by] = arg.split(".");
      const picks = picksOf(read(app), direction);
      picks.walk = Math.min(30, Math.max(0, picks.walk + Number(by)));
    },
    slideWalk(app, direction, { x }) {
      picksOf(read(app), direction).walk = Math.round(x * 30);
    },
    save(app, direction) {
      const data = read(app);
      const setup = setupOf(data);
      const next = directionAfter(setup, direction);
      if (next) {
        app.push("commute.setup.lines", next);
        return;
      }
      setup.busy = "saving";
      app.after(900, () => {
        setup.busy = null;
        if (app.offline || app.outcome === "commute.save-error") app.dialog("commute.save-failed");
        else finishSetup(app, setup);
      });
    },
    remove(app) {
      const data = read(app);
      const setup = setupOf(data);
      setup.busy = "removing";
      app.after(900, () => {
        setup.busy = null;
        if (app.offline || app.outcome === "commute.remove-error") {
          app.dialog("commute.remove-failed");
          return;
        }
        Object.assign(data, { plan: {}, setup: null, picked: null });
        app.popToRoot();
      });
    },

    // ----- Outside the app -----
    // Opens the bus, or the board once there is nothing left to follow.
    openLive(app) {
      const { id, direction, arrival } = liveContent(app);
      const path = [["commute", direction]];
      if (arrival) path.push(["commute.follow", id]);
      app.tab("me", path);
    },
    resizeIsland(app, size) {
      read(app).island = size;
    },
    toggleShade(app) {
      const data = read(app);
      data.isShadeOpen = !data.isShadeOpen;
    },
  };

  // The saved plan's board takes the place of the setup steps.
  function finishSetup(app, setup) {
    const data = read(app);
    data.plan = Object.fromEntries(
      setup.directions.map((direction) => {
        const { stopId, lines, walk } = picksOf(data, direction);
        return [direction, { stopId, lines, walk }];
      }),
    );
    Object.assign(data, { setup: null, picked: null });
    app.popToRoot();
    app.push("commute", setup.directions[0]);
    loadBoard(app);
  }

  const failure = (app, title) => ({
    title,
    message: "Nada foi alterado. Verifique a conexão e tente de novo.",
    buttons: [{ label: app.ios ? "OK" : "Entendi", role: "cancel" }],
  });
  const dialogs = {
    "commute.remove": (app) => {
      const remove = { label: "Remover meu trajeto", act: "commute.remove", role: "destructive" };
      const cancel = { label: "Cancelar", role: "cancel" };
      return {
        title: "Remover seu trajeto?",
        message:
          "Seu ponto e suas linhas saem deste aparelho. Você pode configurar de novo quando quiser.",
        style: "sheet",
        buttons: app.ios ? [remove, cancel] : [cancel, remove],
      };
    },
    "commute.remove-failed": (app) => failure(app, "Não deu para remover seu trajeto"),
    "commute.save-failed": (app) => failure(app, "Não deu para salvar seu trajeto"),
  };

  function createData(app) {
    const now = +app.now;
    const data = {
      plan: createPlan(),
      planLoading: false,
      // When the timetable starts, when the last answer came, when it was last asked for.
      trips: now,
      received: now,
      asked: now,
      clock: now,
      lostAt: now, // When the bus without a signal was last seen.
      beats: 0,
      answer: "ready", // "loading", or "none" when the first one failed.
      network: "ready", // The lines and stops: "loading" | "failed".
      failing: false,
      quirks: new Set(), // What is odd about the buses; see boardOf.
      picked: null, // The direction switched to on the board.
      setup: null,
      location: { permission: "undetermined", status: "idle", isShown: false },
      notifications: "undetermined",
      notificationsOff: false,
      wantsLive: null,
      canGoLive: true, // iOS: Live Activities can be off in the system's settings.
      live: null, // The trip on the lock screen: { id, hasEnded, isPlain }.
      island: "compact",
      isShadeOpen: false,
    };
    startClock(app, data);
    return data;
  }

  // ---------- States ----------

  // Sets the time, how many minutes of the trips already went by, how long ago the last answer
  // came (longer means the connection is gone) and what is odd about the buses.
  function setScene(app, { now, passed = 0, silentFor = 0, quirks = [], ...rest } = {}) {
    if (now) app.setNow(now.includes("T") ? now : `2026-10-01T${now}`);
    anchor(app);
    const data = app.data.commute;
    data.received -= silentFor * SECOND;
    data.trips = data.received - passed * MINUTE;
    data.failing = silentFor > 0;
    data.lostAt = data.received - (quirks.includes("signalLost") ? 2 : 4) * MINUTE;
    data.quirks = new Set(quirks);
    Object.assign(data, rest);
  }

  const SUNDAY = "2026-10-04T09:41";
  const FIRST = "toCampus.087.9";
  const WAITING = "toCampus.088.15";

  const board = (direction, scene, change) => (app) => {
    setScene(app, scene);
    app.tab("me", [["commute", direction]]);
    change?.(app);
  };
  const follow = (id, scene, change) => (app) => {
    setScene(app, scene);
    app.tab("me", [
      ["commute", parseTrip(id).direction],
      ["commute.follow", id],
    ]);
    change?.(app);
  };
  // The setup steps up to `screen`, with a session that differs by `changes`.
  const setup =
    (screen, { plan = {}, changes, ...scene } = {}, after) =>
    (app) => {
      setScene(app, { ...scene, plan });
      const { commute } = app.data;
      commute.setup = Object.assign(beginSetup(commute), changes);
      const [name, arg] = screen.split(":");
      const steps = {
        direction: [],
        stop: ["commute.setup.stop"],
        lines: [
          ...(commute.setup.directions.includes("toCampus") ? ["commute.setup.stop"] : []),
          ...(arg === "fromCampus" && commute.setup.directions.includes("toCampus")
            ? [["commute.setup.lines", "toCampus"]]
            : []),
          ["commute.setup.lines", arg],
        ],
      };
      app.tab("me", ["commute", "commute.setup.direction", ...steps[name]]);
      after?.(app);
    };
  const home = (scene, change) => (app) => {
    setScene(app, scene);
    app.tab("home");
    change?.(app);
  };
  const outside =
    (screen, id, scene, live = {}) =>
    (app) => {
      setScene(app, { ...scene, live: { id, ...live } });
      app.root(`commute.live.${screen}`);
    };
  const lock = (...options) => outside("lock", ...options);
  const beside = (...options) => outside("home", ...options);

  const onlyIn = (plan) => ({ plan });
  const homeOn = (...lines) => ({ ...createPlan(), fromCampus: leg(STOPS.departure, lines, 4) });
  const BOTH = { directions: DIRECTIONS };
  const atMyStop = { ...BOTH, stopId: STOPS.mine.id };
  const dayOff = (app) => {
    app.sample.week = [[], [], [], [], [], [], []];
  };

  const BOARD_STATES = [
    { heading: "At my stop" },
    {
      id: "commute.board",
      label: "Live, waiting and usual buses",
      note: "While this plays, every refresh moves the clock a minute ahead.",
      run: board("toCampus"),
    },
    {
      id: "commute.next-stop",
      label: "My stop is the next one",
      run: board("toCampus", { passed: 7 }),
    },
    { id: "commute.arriving", label: "Arriving now", run: board("toCampus", { passed: 8 }) },
    { id: "commute.at-stop", label: "Bus at my stop", run: board("toCampus", { passed: 9 }) },
    {
      id: "commute.usual-times",
      label: "No bus visible yet",
      run: board("toCampus", { quirks: ["noBusYet"] }),
    },
    {
      id: "commute.signal-lost",
      label: "A bus lost its signal",
      run: board("toCampus", { passed: 4, quirks: ["signalLost"] }),
    },
    {
      id: "commute.missing",
      label: "A bus is due but not visible",
      run: board("toCampus", { quirks: ["missing"] }),
    },
    {
      id: "commute.nothing-soon",
      label: "Nothing soon, late at night",
      run: board("toCampus", { now: "22:48" }),
    },
    {
      id: "commute.no-history",
      label: "No departures seen today",
      run: board("toCampus", { quirks: ["nothingSoon", "noHistory"] }),
    },
    { id: "commute.no-service", label: "No trips today", run: board("toCampus", { now: SUNDAY }) },
    {
      id: "commute.no-next-service",
      label: "No trips today, next one unknown",
      run: board("toCampus", { now: SUNDAY, quirks: ["noNextService"] }),
    },
    { heading: "Leaving the campus" },
    { id: "commute.from-campus", label: "Next departures", run: board("fromCampus") },
    {
      id: "commute.from-campus-waiting",
      label: "Waiting, arrival at the campus unknown",
      run: board("fromCampus", { quirks: ["noOriginArrival"] }),
    },
    {
      id: "commute.from-campus-signal-lost",
      label: "A bus lost its signal",
      run: board("fromCampus", {
        plan: homeOn("087", "003"),
        quirks: ["signalLost", "noOriginArrival"],
      }),
    },
    {
      id: "commute.from-campus-evening",
      label: "Evening, some nights without a bus",
      run: board("fromCampus", { now: "18:20" }),
    },
    {
      id: "commute.from-campus-offline",
      label: "Offline, times stopped",
      run: board("fromCampus", { silentFor: 90 }),
    },
    {
      id: "commute.from-campus-no-service",
      label: "No trips today",
      run: board("fromCampus", { now: SUNDAY }),
    },
    { heading: "Connection" },
    { id: "commute.loading", label: "Loading", run: board("toCampus", { answer: "loading" }) },
    {
      id: "commute.error",
      label: "Could not load",
      run: board("toCampus", { answer: "none", failing: true }),
    },
    {
      id: "commute.offline",
      label: "Connection just lost",
      run: board("toCampus", { silentFor: 25 }),
    },
    {
      id: "commute.outdated",
      label: "Offline, estimates stopped",
      run: board("toCampus", { silentFor: 150 }),
    },
    {
      id: "commute.outdated-empty",
      label: "Offline, every bus already gone",
      run: board("toCampus", { silentFor: 3200 }),
    },
    {
      id: "commute.feed-unavailable",
      label: "Bus positions are down",
      run: board("toCampus", { passed: 4, quirks: ["feedDown"] }),
    },
    {
      id: "commute.feed-blank",
      label: "Bus positions are down, no last update",
      run: board("toCampus", { passed: 4, quirks: ["feedBlank"] }),
    },
    { heading: "Plans" },
    {
      id: "commute.one-line",
      label: "A single line",
      run: board("toCampus", onlyIn({ toCampus: leg(STOPS.mine, ["087"], 8) })),
    },
    {
      id: "commute.three-lines",
      label: "Boarding at the Terminal, three lines",
      run: board("toCampus", onlyIn({ toCampus: leg(STOPS.terminal, ["003", "087", "088"], 12) })),
    },
    {
      id: "commute.only-from-campus",
      label: "Only the way home",
      run: board("fromCampus", onlyIn({ fromCampus: createPlan().fromCampus })),
    },
    { id: "commute.intro", label: "First use", run: board("toCampus", onlyIn({})) },
    {
      id: "commute.plan-loading",
      label: "Reading the saved plan",
      only: "android",
      note: "iOS opens the board with the plan already in hand.",
      run: board("toCampus", { planLoading: true }),
    },
    { heading: "Como calculamos" },
    {
      id: "commute.how-live",
      label: "A bus on its way, with past trips",
      run: board("toCampus", {}, (app) => app.sheet("commute.how", FIRST)),
    },
    {
      id: "commute.how-waiting",
      label: "A bus still waiting",
      run: board("toCampus", {}, (app) => app.sheet("commute.how", WAITING)),
    },
    {
      id: "commute.how-empty",
      label: "No bus to explain",
      run: board("toCampus", { now: "22:48" }, (app) => app.sheet("commute.how", "")),
    },
  ];

  const FOLLOW_STATES = [
    { heading: "Following a bus" },
    { id: "commute.follow-approaching", label: "Four stops away", run: follow(FIRST) },
    {
      id: "commute.follow-next-stop",
      label: "My stop is the next one",
      run: follow(FIRST, { passed: 7 }),
    },
    { id: "commute.follow-arriving", label: "Arriving now", run: follow(FIRST, { passed: 8 }) },
    { id: "commute.follow-at-stop", label: "Bus at my stop", run: follow(FIRST, { passed: 9 }) },
    { id: "commute.follow-passed", label: "It passed my stop", run: follow(FIRST, { passed: 14 }) },
    {
      id: "commute.follow-no-estimate",
      label: "No estimate any more",
      run: follow(FIRST, { quirks: ["noEstimate"] }),
    },
    { id: "commute.follow-waiting", label: "Waiting at the Terminal", run: follow(WAITING) },
    {
      id: "commute.follow-waiting-departure",
      label: "Waiting, arrival at the campus unknown",
      run: follow(WAITING, { quirks: ["noCampusTime"] }),
    },
    {
      id: "commute.follow-usual",
      label: "Usual time, no bus yet",
      run: follow("toCampus.087.30"),
    },
    {
      id: "commute.follow-departure",
      label: "At the campus stop, about to leave",
      run: follow("fromCampus.088.12"),
    },
    {
      id: "commute.follow-inbound",
      label: "Still coming to the campus",
      run: follow("fromCampus.087.19"),
    },
    { id: "commute.follow-003", label: "Line 003", run: follow("fromCampus.003.34") },
    {
      id: "commute.follow-signal-lost",
      label: "The bus lost its signal",
      run: follow(FIRST, { passed: 4, quirks: ["signalLost"] }),
    },
    {
      id: "commute.follow-outdated",
      label: "Offline, estimate stopped",
      run: follow(FIRST, { silentFor: 90 }),
    },
    {
      id: "commute.follow-route-loading",
      label: "Route still loading",
      run: follow(FIRST, { network: "loading" }),
    },
    {
      id: "commute.follow-restored",
      label: "Restored, first answer pending",
      only: "android",
      note: "On iOS the screen always opens with the board's estimate.",
      run: follow(FIRST, { network: "loading", answer: "loading" }),
    },
    {
      id: "commute.follow-error",
      label: "Could not load",
      only: "android",
      note: "Only when Android restores the screen without a connection; iOS keeps the board's estimate.",
      run: follow(FIRST, { network: "loading", answer: "none", failing: true }),
    },
    { heading: "Follow outside the app" },
    {
      id: "commute.follow-live-on",
      label: "On the lock screen or in the notifications",
      run: follow(FIRST, { live: { id: FIRST }, notifications: "granted" }),
    },
    {
      id: "commute.follow-live-off",
      label: "Live Activities turned off",
      only: "ios",
      note: "The button is gone while Live Activities are off in the system's settings.",
      run: follow(FIRST, { canGoLive: false }),
    },
    {
      id: "commute.follow-notification-prompt",
      label: "Asking for notifications",
      only: "android",
      note: "iOS starts a Live Activity without asking.",
      run: follow(FIRST, { wantsLive: FIRST }, (app) => requestPermission(app, "notifications")),
    },
    {
      id: "commute.follow-notifications-off",
      label: "Notifications not allowed",
      only: "android",
      run: follow(FIRST, { notifications: "denied", notificationsOff: true }),
    },
    { heading: "My location on the map" },
    {
      id: "commute.follow-location-prompt",
      label: "Asking for the location",
      run: follow(FIRST, {}, (app) => requestPermission(app, "location")),
    },
    {
      id: "commute.follow-locating",
      label: "Finding me",
      only: "android",
      note: "iOS shows no progress here.",
      run: follow(FIRST, {
        location: { permission: "granted", status: "locating", isShown: false },
      }),
    },
    {
      id: "commute.follow-location",
      label: "Me on the map",
      run: follow(FIRST, { location: { permission: "granted", status: "idle", isShown: true } }),
    },
    {
      id: "commute.follow-location-denied",
      label: "Location not allowed",
      run: follow(FIRST, { location: { permission: "denied", status: "denied", isShown: false } }),
    },
  ];

  const HOME_STATES = [
    { heading: "On Hoje" },
    { id: "commute.home-leaving", label: "Going home, bus at the stop", run: home() },
    {
      id: "commute.home-leaving-inbound",
      label: "Going home, bus on its way to the campus",
      run: home({ plan: homeOn("087") }),
    },
    {
      id: "commute.home-leaving-usual",
      label: "Going home, not every day",
      run: home({ now: "17:10", plan: homeOn("003") }),
    },
    {
      id: "commute.home-live",
      label: "Before class, bus on its way",
      run: home({ now: "07:20" }),
    },
    {
      id: "commute.home-waiting",
      label: "Before class, bus still waiting",
      run: home({ now: "07:20", plan: { toCampus: leg(STOPS.mine, ["088"], 5) } }),
    },
    {
      id: "commute.home-usual",
      label: "Before class, no bus yet",
      run: home({ now: "06:40", quirks: ["noBusYet"] }),
    },
    {
      id: "commute.home-signal-lost",
      label: "The bus lost its signal",
      run: home({ now: "07:20", passed: 4, quirks: ["signalLost"] }),
    },
    { id: "commute.home-offline", label: "Offline", run: home({ now: "07:20", silentFor: 90 }) },
    {
      id: "commute.home-offline-empty",
      label: "Offline, nothing left to show",
      run: home({ now: "07:20", silentFor: 3200 }),
    },
    {
      id: "commute.home-nothing-soon",
      label: "Nothing soon",
      run: home({ quirks: ["nothingSoon"] }),
    },
    { id: "commute.home-no-service", label: "No trips today", run: home({ now: SUNDAY }) },
    {
      id: "commute.home-loading",
      label: "Loading",
      run: home({ now: "07:20", answer: "loading" }),
    },
    {
      id: "commute.home-error",
      label: "Could not load",
      run: home({ now: "07:20", answer: "none", failing: true }),
    },
    { id: "commute.home-invite", label: "Not set up yet", run: home(onlyIn({})) },
    {
      id: "commute.home-card",
      label: "Its own card without a class",
      run: home({ now: "07:20" }, dayOff),
    },
    {
      id: "commute.home-card-invite",
      label: "Its own card, not set up",
      run: home(onlyIn({}), dayOff),
    },
    {
      id: "commute.home-hidden",
      label: "Turned off by the student",
      note: "“Meu trajeto em Hoje”, in the settings, hides the line.",
      run: home({}, (app) => {
        app.data.settings.commuteOnHome = false;
      }),
    },
  ];

  const SETUP_STATES = [
    { heading: "1. When" },
    { id: "commute.setup-direction", label: "First setup", run: setup("direction") },
    {
      id: "commute.setup-direction-home",
      label: "Only the way home",
      run: setup("direction", { changes: { directions: ["fromCampus"] } }),
    },
    {
      id: "commute.setup-edit",
      label: "Editing a saved plan",
      run: setup("direction", { plan: createPlan() }),
    },
    {
      id: "commute.setup-remove",
      label: "Remove, asking first",
      run: setup("direction", { plan: createPlan() }, (app) => app.dialog("commute.remove")),
    },
    {
      id: "commute.setup-removing",
      label: "Removing",
      run: setup("direction", { plan: createPlan(), changes: { busy: "removing" } }),
    },
    {
      id: "commute.setup-remove-failed",
      label: "Could not remove",
      run: setup("direction", { plan: createPlan() }, (app) => app.dialog("commute.remove-failed")),
    },
    { heading: "2. Where" },
    { id: "commute.setup-stop", label: "No stop chosen", run: setup("stop", { changes: BOTH }) },
    {
      id: "commute.setup-stop-chosen",
      label: "Stop chosen",
      run: setup("stop", { changes: atMyStop }),
    },
    {
      id: "commute.setup-stop-all",
      label: "Every stop listed",
      run: setup("stop", { changes: { ...BOTH, showsAll: true } }),
    },
    {
      id: "commute.setup-stop-search",
      label: "Searching",
      run: setup("stop", { changes: { ...BOTH, query: "transnord" } }, (app) => app.showKeyboard()),
    },
    {
      id: "commute.setup-stop-no-match",
      label: "No stop found",
      run: setup("stop", { changes: { ...BOTH, query: "aeroporto" } }),
    },
    {
      id: "commute.setup-location-prompt",
      label: "Asking for the location",
      run: setup("stop", { changes: BOTH }, (app) => requestPermission(app, "location")),
    },
    {
      id: "commute.setup-locating",
      label: "Finding me",
      run: setup("stop", {
        changes: BOTH,
        location: { permission: "granted", status: "locating", isShown: false },
      }),
    },
    {
      id: "commute.setup-nearby",
      label: "Stops sorted by distance",
      run: setup("stop", {
        changes: { ...BOTH, isNear: true },
        location: { permission: "granted", status: "idle", isShown: false },
      }),
    },
    {
      id: "commute.setup-location-denied",
      label: "Location not allowed",
      run: setup("stop", {
        changes: BOTH,
        location: { permission: "denied", status: "denied", isShown: false },
      }),
    },
    {
      id: "commute.setup-location-unavailable",
      label: "Location not found",
      run: setup("stop", {
        changes: BOTH,
        location: { permission: "granted", status: "unavailable", isShown: false },
      }),
    },
    {
      id: "commute.setup-stop-loading",
      label: "Loading the stops",
      run: setup("stop", { changes: BOTH, network: "loading" }),
    },
    {
      id: "commute.setup-stop-error",
      label: "Stops did not load",
      run: setup("stop", { changes: BOTH, network: "failed" }),
    },
    { heading: "3. Which lines" },
    {
      id: "commute.setup-lines",
      label: "Way in, one line does not stop here",
      run: setup("lines:toCampus", { changes: atMyStop }),
    },
    {
      id: "commute.setup-lines-some",
      label: "A line left out",
      run: setup("lines:toCampus", {
        changes: {
          ...atMyStop,
          picks: { toCampus: { stopId: STOPS.mine.id, lines: ["087"], walk: 12 } },
        },
      }),
    },
    {
      id: "commute.setup-lines-none",
      label: "No line chosen",
      run: setup("lines:toCampus", {
        changes: {
          ...atMyStop,
          picks: { toCampus: { stopId: STOPS.mine.id, lines: [], walk: 0 } },
        },
      }),
    },
    {
      id: "commute.setup-lines-home",
      label: "Way home, last step",
      run: setup("lines:fromCampus", { changes: atMyStop }),
    },
    {
      id: "commute.setup-saving",
      label: "Saving",
      run: setup("lines:fromCampus", { changes: { ...atMyStop, busy: "saving" } }),
    },
    {
      id: "commute.setup-save-failed",
      label: "Could not save",
      run: setup("lines:fromCampus", { changes: atMyStop }, (app) =>
        app.dialog("commute.save-failed"),
      ),
    },
    {
      id: "commute.setup-lines-loading",
      label: "Loading the lines",
      run: setup("lines:toCampus", { changes: atMyStop, network: "loading" }),
    },
    {
      id: "commute.setup-lines-error",
      label: "Lines did not load",
      run: setup("lines:toCampus", { changes: atMyStop, network: "failed" }),
    },
    {
      id: "commute.setup-lines-unavailable",
      label: "No campus stop in the answer",
      only: "android",
      note: "iOS shows the lines greyed out instead.",
      run: setup("lines:fromCampus", {
        changes: { directions: ["fromCampus"] },
        quirks: ["noStop"],
      }),
    },
  ];

  const DEPARTURE = "fromCampus.088.12";
  const LIVE_STATES = [
    { heading: "Lock screen" },
    { id: "commute.live-lock", label: "Four stops away", run: lock(FIRST) },
    {
      id: "commute.live-lock-next-stop",
      label: "My stop is the next one",
      run: lock(FIRST, { passed: 7 }),
    },
    { id: "commute.live-lock-at-stop", label: "Bus at my stop", run: lock(FIRST, { passed: 9 }) },
    { id: "commute.live-lock-waiting", label: "Waiting at the Terminal", run: lock(WAITING) },
    {
      id: "commute.live-lock-usual",
      label: "Usual time, no bus yet",
      run: lock("toCampus.087.30"),
    },
    { id: "commute.live-lock-leaving", label: "Leaving the campus", run: lock(DEPARTURE) },
    {
      id: "commute.live-lock-terminal",
      label: "Boarding at the Terminal",
      run: lock(WAITING, onlyIn({ toCampus: leg(STOPS.terminal, ["087", "088"], 6) })),
    },
    {
      id: "commute.live-lock-signal-lost",
      label: "The bus lost its signal",
      run: lock(FIRST, { passed: 4, quirks: ["signalLost"] }),
    },
    {
      id: "commute.live-lock-offline",
      label: "No update for three minutes",
      run: lock(FIRST, { silentFor: 200 }),
    },
    {
      id: "commute.live-lock-passed",
      label: "It passed my stop",
      run: lock(FIRST, { passed: 14 }),
    },
    {
      id: "commute.live-lock-ended",
      label: "Following ended",
      run: lock(FIRST, {}, { hasEnded: true }),
    },
    {
      id: "commute.live-lock-plain",
      label: "Before Android 16",
      only: "android",
      note: "Android 15 and older draw the same notification with a plain progress bar.",
      run: lock(FIRST, {}, { isPlain: true }),
    },
    { heading: "Dynamic Island and status bar" },
    {
      id: "commute.live-island",
      label: "On its way",
      note: "Press and hold the island to expand it. On Android, tap the chip to open the notification.",
      run: beside(FIRST),
    },
    {
      id: "commute.live-island-expanded",
      label: "Expanded",
      run: beside(FIRST, { island: "expanded", isShadeOpen: true }),
    },
    {
      id: "commute.live-island-expanded-lost",
      label: "Expanded, signal lost",
      run: beside(FIRST, {
        passed: 4,
        quirks: ["signalLost"],
        island: "expanded",
        isShadeOpen: true,
      }),
    },
    { id: "commute.live-island-waiting", label: "Waiting at the Terminal", run: beside(WAITING) },
    {
      id: "commute.live-island-at-stop",
      label: "Bus at my stop",
      run: beside(FIRST, { passed: 9 }),
    },
    {
      id: "commute.live-island-signal-lost",
      label: "The bus lost its signal",
      run: beside(FIRST, { passed: 4, quirks: ["signalLost"] }),
    },
    {
      id: "commute.live-island-offline",
      label: "No update for three minutes",
      run: beside(FIRST, { silentFor: 200 }),
    },
    {
      id: "commute.live-island-passed",
      label: "It passed my stop",
      note: "Android drops the status bar chip once the bus passed.",
      run: beside(FIRST, { passed: 14 }),
    },
    {
      id: "commute.live-island-ended",
      label: "Following ended",
      note: "Android drops the status bar chip here too.",
      run: beside(FIRST, {}, { hasEnded: true }),
    },
    ...[
      ["", "Beside another activity", {}],
      ["-lost", "Beside another activity, signal lost", { passed: 4, quirks: ["signalLost"] }],
      ["-passed", "Beside another activity, bus gone", { passed: 14 }],
    ].map(([suffix, label, scene]) => ({
      id: `commute.live-island-minimal${suffix}`,
      label,
      only: "ios",
      note: "Android has no minimal size.",
      run: beside(FIRST, { ...scene, island: "minimal" }),
    })),
  ];

  // iOS hides the tab bar during setup; Android's stays.
  const setupScreen = (view) => ({ ios: view, android: view, tabBar: (app) => app.android });
  const systemScreen = (view, options) => ({
    ios: view,
    android: view,
    tabBar: false,
    statusBar: "light",
    ...options,
  });

  feature("commute", {
    data: createData,
    screens: {
      commute: { ios: boardScreen, android: boardScreen },
      "commute.follow": { ios: followScreen, android: followScreen },
      "commute.setup.direction": setupScreen(directionScreen),
      "commute.setup.stop": setupScreen(stopScreen),
      "commute.setup.lines": setupScreen(linesScreen),
      "commute.live.lock": systemScreen(lockScreen),
      "commute.live.home": systemScreen(outsideScreen, { island }),
    },
    sheets: { "commute.how": { ios: howSheet, android: howSheet } },
    dialogs,
    actions,
    outcomes: [
      ["commute.load-error", "Meu trajeto: the buses do not load"],
      ["commute.location-error", "Meu trajeto: the location is not found"],
      ["commute.save-error", "Meu trajeto: saving fails"],
      ["commute.remove-error", "Meu trajeto: removing fails"],
    ],
    catalog: [
      {
        group: "Campus",
        id: "commute",
        title: "Meu trajeto",
        icon: "bus-front",
        states: [...BOARD_STATES, ...FOLLOW_STATES, ...HOME_STATES],
      },
      {
        group: "Campus",
        id: "commute-setup",
        title: "Configurar trajeto",
        icon: "route",
        states: SETUP_STATES,
      },
      {
        group: "Beyond the app",
        id: "commute-live",
        title: "Ônibus ao vivo",
        icon: "bell",
        states: LIVE_STATES,
      },
    ],
  });
})();
