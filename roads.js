// Coordinates in the application are [latitude,longitude]. OSRM returns [longitude,latitude].
const Roads = (() => {
  const cache = new Map(),
    pending = new Map(),
    bad = new Set(),
    source = [
      'https://router.project-osrm.org/route/v1/driving/',
      'https://routing.openstreetmap.de/routed-car/route/v1/driving/',
    ];
  let active = true,
    epoch = 0,
    queue = Promise.resolve(),
    next = 0,
    server = 0,
    scheduled;
  const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111200, (a[1] - b[1]) * 110150);
  const length = (arr) => arr.slice(1).reduce((t, p, i) => t + metres(arr[i], p), 0);
  const clean = (arr) => arr.filter((p, i) => !i || metres(p, arr[i - 1]) > 4);
  const key = (arr) =>
    'pelopidas-road-v3:' +
    clean(arr)
      .map(([y, x]) => x.toFixed(6) + ',' + y.toFixed(6))
      .join(';');
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  function checked(j, pts) {
    const legs = j.routes?.[0]?.legs;
    if (j.code !== 'Ok' || !Array.isArray(legs) || legs.length !== pts.length - 1)
      throw Error('Sem trajeto');
    const paths = [],
      gaps = [];
    let distance = 0;
    for (let i = 0; i < legs.length; i++) {
      const a = pts[i],
        b = pts[i + 1],
        direct = metres(a, b),
        leg = legs[i];
      let coords = (leg.steps || [])
        .flatMap((step) => step.geometry?.coordinates || [])
        .map(([x, y]) => [y, x]);
      if (
        !coords.every(
          ([y, x]) =>
            Number.isFinite(x) &&
            Number.isFinite(y) &&
            y > -8.2 &&
            y < -7.7 &&
            x > -35.1 &&
            x < -34.7,
        )
      )
        throw Error('Coordenada inválida');
      let actual = length(coords);
      const loop = leg.steps.some(
        (s) => s.maneuver?.exit >= 4 && s.maneuver?.type?.includes('rotary'),
      );
      if (
        (loop && actual > direct * 1.65) ||
        coords.length < 2 ||
        actual < 1 ||
        actual > direct * 1.85 + 210 ||
        metres(coords[0], a) > 100 ||
        metres(coords.at(-1), b) > 100
      ) {
        let from = paths.at(-1) || a,
          to = coords.at(-1);
        if (!to || metres(to, b) > 100) to = b;
        gaps.push([from, to]);
        coords = [from, to];
      }
      distance += length(coords);
      for (let p of coords) if (!paths.length || metres(paths.at(-1), p) > 0.6) paths.push(p);
    }
    if (gaps.length > legs.length * 0.6 || distance > length(pts) * 1.8 || paths.length < 2)
      throw Error('Desvio excessivo');
    return { paths, gaps, distance, time: Date.now() };
  }
  function read(path) {
    const shape =
      path === selectedLine.old
        ? Feed.shape(path) || GT[selectedLine.id]
        : Alignment.sim[selectedLine.id];
    if (shape && active)
      return { paths: shape, gaps: [], distance: length(shape), gtfs: path === selectedLine.old };
    let k = key(path);
    if (cache.has(k)) return cache.get(k);
    try {
      let c = JSON.parse(localStorage.getItem(k));
      if (
        c &&
        Date.now() - c.time < 604800000 &&
        Array.isArray(c.paths) &&
        c.paths.length > 1 &&
        c.paths.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) &&
        Array.isArray(c.gaps) &&
        Number.isFinite(c.distance)
      ) {
        cache.set(k, c);
        return c;
      }
    } catch {}
  }
  async function request(path, g) {
    let k = key(path);
    if (read(path) || bad.has(k)) return;
    if (pending.has(k)) {
      await pending.get(k);
      if (g !== epoch || active || read(path) || bad.has(k)) return;
      pending.delete(k);
    }
    const task = queue.then(async () => {
      await sleep(Math.max(0, next - Date.now()));
      if (g !== epoch || active) return;
      let ctrl = new AbortController(),
        timer = setTimeout(() => ctrl.abort(), 11000);
      next = Date.now() + 1250;
      try {
        const url =
          source[server] +
          k.split(':')[1] +
          '?steps=true&geometries=geojson&overview=false&continue_straight=false&generate_hints=false';
        const res = await fetch(url, { signal: ctrl.signal, credentials: 'omit' });
        if (!res.ok) {
          if (res.status === 429) next = Date.now() + 30000;
          throw Error('Serviço indisponível');
        }
        const result = checked(await res.json(), clean(path));
        cache.set(k, result);
        try {
          localStorage.setItem(k, JSON.stringify(result));
        } catch {}
      } catch {
        bad.add(k);
      } finally {
        clearTimeout(timer);
        pending.delete(k);
      }
    });
    pending.set(k, task);
    queue = task.catch(() => {});
    await task;
    if (pending.get(k) === task) pending.delete(k);
  }
  function geometry(path) {
    return read(path)?.paths || path;
  }
  const visible = () => [
    ...(mapMode !== 1 ? [selectedLine.old] : []),
    ...(mapMode !== 0 ? [selectedLine.path] : []),
  ];
  const km = (m) =>
    (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) +
    ' km';
  function status() {
    let layers = visible(),
      state = layers.map((p) => read(p)),
      miss = layers.filter((p) => bad.has(key(p)) && !read(p)).length,
      ready = state.filter(Boolean).length;
    let msg = miss
      ? ready
        ? 'Ajuste parcial · há trechos aproximados'
        : 'Sem resposta · traçado aproximado'
      : ready < layers.length
        ? 'Ajustando às ruas…'
        : state.some((v) => v.gaps.length)
          ? 'Ajuste parcial · pontilhado em laranja'
          : 'Ruas estimadas pelo OSRM';
    if (!active) msg = 'OSRM · ' + msg;
    if (active)
      msg =
        mapMode === 0
          ? 'Traçado GTFS'
          : mapMode === 1
            ? 'Desvio proposto sobre a rede GTFS'
            : 'GTFS + desvio proposto';
    $('roadState').textContent = msg;
    $('roadState').classList.toggle('warn', !!miss || !active || state.some((v) => v?.gaps.length));
    $('retry').hidden = active || !miss;
    $('roads').setAttribute('aria-pressed', String(active));
    $('roads').textContent = active ? 'Comparar com OSRM' : 'Voltar ao GTFS';
    let values = [selectedLine.old, selectedLine.path].map((p, i) => {
      let result = read(p);
      return (
        '<div><small>' +
        (i ? 'Simulado' : result?.gtfs ? 'Atual · GTFS' : 'Atual') +
        '</small><strong>' +
        (result && !result.gaps.length ? km(result.distance) : '—') +
        '</strong></div>'
      );
    });
    $('distances').innerHTML = values.join('');
    $('distanceHint').textContent = state.every((v) => v && !v.gaps.length)
      ? 'Distâncias em um sentido. Desvio estimado. O OSRM usa vias de carro e pode divergir da rota de ônibus.'
      : 'Distância disponível apenas para traçados completos. O pontilhado laranja indica trechos sem ajuste viário.';
  }
  function update() {
    clearTimeout(scheduled);
    let g = ++epoch;
    status();
    if (active) return;
    scheduled = setTimeout(async () => {
      for (const path of visible()) {
        if (g !== epoch) return;
        if (!read(path) && !bad.has(key(path))) await request(path, g);
        if (g !== epoch) return;
        status();
        MapView.draw();
      }
    }, 350);
  }
  function init() {
    $('roads').onclick = () => {
      active = !active;
      bad.clear();
      update();
      MapView.fit();
    };
    $('retry').onclick = () => {
      server = 1 - server;
      bad.clear();
      update();
    };
  }
  function gaps(p) {
    return read(p)?.gaps || [];
  }
  return { init, geometry, update, gaps };
})();
