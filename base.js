const Base = (() => {
  let cartoBasemapsKey = '';
  const towns = [
    ['IGARASSU', -7.832, -34.915],
    ['ABREU E LIMA', -7.911, -34.907],
    ['PAULISTA', -7.935, -34.873],
    ['OLINDA', -8.004, -34.851],
    ['RECIFE', -8.056, -34.89],
    ['Jardim Paulista', -7.95, -34.903],
    ['Mirueira', -7.965, -34.891],
    ['Paratibe', -7.936, -34.9],
    ['Janga', -7.944, -34.833],
    ['Pau Amarelo', -7.9, -34.83],
    ['Maria Farinha', -7.85, -34.839],
    ['Rio Doce', -7.963, -34.844],
    ['Maranguape II', -7.926, -34.849],
    ['Maranguape I', -7.948, -34.861],
    ['Arthur Lundgren', -7.929, -34.893],
    ['Macaxeira', -8.006, -34.937],
    ['Cruz de Rebouças', -7.871, -34.91],
    ['Casa Amarela', -8.026, -34.919],
    ['Derby', -8.058, -34.899],
    ['Santo Amaro', -8.048, -34.88],
    ['Bultrins', -7.997, -34.856],
    ['Ouro Preto', -7.988, -34.864],
    ['Bairro Novo', -7.997, -34.836],
    ['Casa Caiada', -7.981, -34.836],
    ['Tabajara', -7.968, -34.876],
    ['Guabiraba', -7.984, -34.937],
    ['Jaguarana', -7.93, -34.865],
    ['Nobre', -7.94, -34.871],
    ['PE-15', -7.9634, -34.8686],
    ['BR-101', -7.977, -34.926],
    ['PE-22', -7.919, -34.852],
    ['BR-101', -7.892, -34.903],
    ['Estrada do Frio', -7.948, -34.8857],
  ];
  const anchors = [
    ['TI Pelópidas', 1906, 0],
    ['TI Abreu e Lima', 1062, 0],
    ['TI Rio Doce', 1952, -1],
    ['TI PE-15', 1933, 0],
    ['TI Macaxeira', 1906, -1],
    ['TI Joana Bezerra', 1909, -1],
    ['TI Igarassu', 1946, 0],
  ];
  let ready = false,
    layer = 'auto',
    generation = 0;
  function init() {
    const e = $('baseLayer');
    const online = ['http:', 'https:'].includes(location.protocol);
    const cartoOption = e.querySelector('[value="auto"]');
    cartoOption.hidden = cartoOption.disabled = true;
    // Arquivos locais não enviam o Referer exigido pelo OpenStreetMap.
    e.querySelector('[value="osm"]').disabled = !online;
    e.value = online ? 'osm' : 'local';
    layer = e.value;
    e.onchange = () => {
      layer = e.value;
      generation++;
      $('tiles').innerHTML = '';
      MapView.draw();
    };
    if (location.protocol === 'file:') {
      const config = document.createElement('script');
      config.onload = () => {
        cartoBasemapsKey = window.cartoBasemapsKey?.trim() || '';
        if (!cartoBasemapsKey) return;
        cartoOption.hidden = cartoOption.disabled = false;
        e.value = 'auto';
        e.onchange();
      };
      config.src = 'config.local.js';
      document.head.append(config);
    }
  }
  function paint(s, left, top, w, h, z) {
    const map = $('fallback'),
      u = 2 ** 23,
      origin = MapView.project([-7.95, -34.88]),
      xy = (p) => {
        let [x, y] = MapView.project(p);
        return [(x - origin[0]) * u, (y - origin[1]) * u];
      };
    if (!ready) {
      const coords = (p) =>
        xy(p)
          .map((n) => n.toFixed(2))
          .join(' ');
      const roads = GT.network.map((path) => 'M' + path.map(coords).join('L')).join('');
      const points = GT.stops.map((p) => 'M' + coords(p) + 'h.01').join('');
      map.innerHTML =
        '<defs><path id="streets" d="' +
        roads +
        '"/></defs><g fill="none" stroke-linejoin="round" stroke-linecap="round"><use href="#streets" stroke="#c2cfd0" stroke-width="6"/><use href="#streets" stroke="#fff" stroke-width="4"/><path d="' +
        points +
        '" stroke="#82979e" stroke-width="2.3" id="stopDots"/></g>';
      ready = true;
    }
    let ratio = u / s;
    map.setAttribute(
      'viewBox',
      [left * ratio - origin[0] * u, top * ratio - origin[1] * u, w * ratio, h * ratio].join(' '),
    );
    $('stopDots').style.display = z >= 13 ? '' : 'none';
    const labels = [],
      taken = [];
    for (let [i, [word, lat, lon]] of towns.entries()) {
      if ((i >= 5 && z < 11.8) || (i >= 13 && z < 12.45)) continue;
      let [x, y] = MapView.project([lat, lon]);
      x = x * s - left;
      y = y * s - top;
      if (
        x < 15 ||
        y < 20 ||
        x > w - 15 ||
        y > h - 15 ||
        taken.some((t) => Math.abs(t[0] - x) < 106 && Math.abs(t[1] - y) < 26)
      )
        continue;
      taken.push([x, y]);
      labels.push(
        '<span class="' +
          (i < 5 ? 'city' : 'place') +
          '" style="left:' +
          x +
          'px;top:' +
          y +
          'px">' +
          word +
          '</span>',
      );
    }
    for (let [name, id, index] of anchors) {
      let [x, y] = MapView.project(GT[id].at(index));
      x = x * s - left;
      y = y * s - top;
      if (x < 0 || y < 0 || x > w || y > h) continue;
      labels.push('<span class="hub" style="left:' + x + 'px;top:' + y + 'px">T</span>');
    }
    $('localLabels').innerHTML = labels.join('');
    $('localBase').style.visibility = 'visible';
    if (layer === 'local') $('layerStatus').textContent = 'Rede GTFS local';
    return layer !== 'local';
  }
  async function tiles(level, i, j, img) {
    const gen = generation;
    const tile = `${level}/${i}/${j}.png`;
    const carto = `https://basemaps.cartocdn.com/rastertiles/voyager/${tile}?key=${encodeURIComponent(cartoBasemapsKey)}`;
    let objectUrl;
    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (gen === generation && img.isConnected) {
        img.dataset.ok = '1';
        refresh();
      }
    };
    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (gen !== generation || !img.isConnected) return;
      img.hidden = true;
      img.dataset.ok = '0';
      refresh();
    };
    if (layer === 'osm') {
      try {
        // Um erro HTTP pode conter uma imagem válida com o aviso de bloqueio.
        const response = await fetch(`https://tile.openstreetmap.org/${tile}`);
        if (gen !== generation || !img.isConnected) return;
        if (response.status === 403 || response.status === 429) {
          const selector = $('baseLayer');
          selector.value = 'local';
          selector.onchange();
          return;
        }
        if (response.ok) {
          const blob = await response.blob();
          if (gen !== generation || !img.isConnected) return;
          objectUrl = URL.createObjectURL(blob);
          img.src = objectUrl;
          return;
        }
      } catch {
        // A rede GTFS já está desenhada sob as imagens de ruas.
      }
      if (gen === generation && img.isConnected) img.onerror();
      return;
    }
    if (cartoBasemapsKey && gen === generation && img.isConnected) img.src = carto;
  }
  function refresh() {
    if (layer === 'local') return;
    let all = [...$('tiles').children],
      n = all.filter((img) => img.dataset.ok === '1').length;
    $('layerStatus').textContent =
      n === 0 ? 'Rede GTFS integrada' : n === all.length ? 'Mapa de ruas' : 'Ruas + rede GTFS';
  }
  return { paint, tiles, refresh, init };
})();
