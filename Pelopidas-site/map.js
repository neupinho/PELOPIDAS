const MapView = (() => {
  const canvas = document.getElementById('canvas');
  const currentColor = '#174dcf';
  const proposedColor = '#007958';
  let focused = false;
  let zoomLevel = 13;
  let centerX;
  let centerY;

  function project([latitude, longitude]) {
    return [
      (longitude + 180) / 360,
      (1 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / Math.PI) / 2,
    ];
  }

  const scale = () => 256 * 2 ** zoomLevel;

  function fit(focusOnChange = false) {
    focused = focusOnChange;
    $('change').hidden = mapMode !== 2;
    $('change').textContent = focused ? 'Ver linha inteira' : 'Ampliar mudança';
    const current = Roads.geometry(selectedLine.old);
    const proposed = Roads.geometry(selectedLine.path);
    const displayed = mapMode === 0 ? current : mapMode === 1 ? proposed : current.concat(proposed);
    let points = displayed.map(project);
    if (focused) {
      let changed = proposed.filter(
        ([lat, lon]) => !current.some(([y, x]) => Math.hypot(lat - y, lon - x) < 0.0012),
      );
      if (selectedLine.kind === 'Passagem externa' || selectedLine.id === 1948 || !changed.length) {
        changed = [ext];
      }
      const padding = 0.004;
      points = [...changed, ext].flatMap(([lat, lon]) => [
        project([lat + padding, lon + padding]),
        project([lat - padding, lon - padding]),
      ]);
    }
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of points) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    const dx = maxX - minX;
    const dy = maxY - minY;
    const availableWidth = Math.max(130, canvas.clientWidth - 185);
    const availableHeight = Math.max(105, canvas.clientHeight - 245);
    zoomLevel = Math.max(
      8,
      Math.min(16, Math.log2(Math.min(availableWidth / dx, availableHeight / dy) / 256)),
    );
    centerX = minX + dx / 2;
    centerY = minY + dy / 2 - 32 / scale();
    draw();
  }
  function renderTiles(s, left, top, w, h) {
    const level = Math.round(zoomLevel);
    const tile = s / 2 ** level;
    const online = Base.paint(s, left, top, w, h, zoomLevel);
    let keep = new Set();
    if (online)
      for (let i = Math.floor(left / tile); i <= (left + w) / tile; i++)
        for (let j = Math.floor(top / tile); j <= (top + h) / tile; j++) {
          let key = 't' + level + '_' + i + '_' + j;
          keep.add(key);
          let img = $(key);
          if (!img) {
            img = new Image();
            img.id = key;
            img.alt = '';
            img.draggable = false;
            $('tiles').append(img);
            Base.tiles(level, i, j, img);
          }
          img.style.cssText =
            'left:' +
            Math.round(i * tile - left) +
            'px;top:' +
            Math.round(j * tile - top) +
            'px;width:' +
            Math.ceil(tile + 1) +
            'px;height:' +
            Math.ceil(tile + 1) +
            'px';
        }
    for (let img of [...$('tiles').children]) if (!keep.has(img.id)) img.remove();
    Base.refresh();
  }

  function renderScale(s) {
    const mpp = 39690000 / s;
    const ruler =
      [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].filter((v) => v / mpp <= 99).at(-1) ||
      10;
    $('ruler').style.width = ruler / mpp + 'px';
    $('ruler').textContent = ruler >= 1000 ? ruler / 1000 + ' km' : ruler + ' m';
  }

  function draw() {
    let w = canvas.clientWidth,
      h = canvas.clientHeight,
      s = scale(),
      left = centerX * s - w / 2,
      top = centerY * s - h / 2;
    renderTiles(s, left, top, w, h);
    let xy = (p) => {
        let [x, y] = project(p);
        return [x * s - left, y * s - top];
      },
      svg = '',
      labels = [],
      taken = [];
    function line(path, color, width, dash = '') {
      svg +=
        '<polyline points="' +
        path.map((p) => xy(p).join(',')).join(' ') +
        '" fill="none" stroke="' +
        color +
        '" stroke-width="' +
        width +
        '" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="' +
        dash +
        '"/>';
    }

    let base = Roads.geometry(selectedLine.old),
      proposal = Roads.geometry(selectedLine.path);
    if (mapMode !== 1) {
      line(base, 'white', 10);
      line(base, currentColor, 6);
    }
    if (mapMode !== 0) {
      let d = mapMode === 2 ? '11 12' : '14 7';
      line(proposal, 'white', 8, d);
      line(proposal, proposedColor, 5, d);
    }
    const visiblePaths = [
      ...(mapMode !== 1 ? [selectedLine.old] : []),
      ...(mapMode !== 0 ? [selectedLine.path] : []),
    ];
    for (const path of visiblePaths) {
      for (let g of Roads.gaps(path)) {
        line(g, 'white', 7);
        line(g, '#ba5300', 4, '1 7');
      }
      if (zoomLevel > 14.5 && Roads.geometry(path) === path)
        for (let p of path.slice(1, -1)) {
          let [x, y] = xy(p);
          svg +=
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="3" fill="white" stroke="#354e65" stroke-width="1.8"/>';
        }
    }
    renderScale(s);
    function pin(p, name, type, color) {
      let [x, y] = xy(p);
      if (x < 0 || x > w || y < 0 || y > h) return;
      let size = Math.min(w - 12, name.length * (w < 600 ? 6.5 : 7.5) + 20),
        xx = Math.min(w - size / 2 - 7, Math.max(size / 2 + 7, x));
      let yy = [y - 13, y + 43, y - 49, y + 78, y - 80].find(
        (t) =>
          t > (w < 650 ? 118 : 143) &&
          t < h - 65 &&
          !taken.some(([u, v, r]) => Math.abs(v - t) < 33 && Math.abs(u - xx) < r + size / 2),
      );
      if (!yy && type === '') return;
      svg +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        (type ? 7 : 5) +
        '" stroke="white" stroke-width="3" fill="' +
        color +
        '"/>';
      if (yy) {
        taken.push([xx, yy, size / 2]);
        labels.push(
          '<span class="tag ' +
            type +
            '" style="top:' +
            yy +
            'px;left:' +
            xx +
            'px">' +
            name +
            '</span>',
        );
      }
    }
    let ends = new Set();
    for (let [path, names, color] of [
      ...(mapMode !== 0 ? [[proposal, selectedLine.next, proposedColor]] : []),
      ...(mapMode !== 1 ? [[base, selectedLine.now, currentColor]] : []),
    ]) {
      for (let i of [0, 1]) {
        let n = names[i];
        if (ends.has(n)) continue;
        ends.add(n);
        pin(
          i ? path.at(-1) : path[0],
          n,
          n === P || n === X ? 'closed' : 'end',
          n === P || n === X ? '#b06806' : color,
        );
      }
    }
    if (!ends.has(P) && !ends.has(X) && mapMode !== 0) {
      pin(ext, 'TI Pelópidas · obra simulada', 'closed', '#b06806');
    }
    for (let [name, p] of [
      [B, [-7.94946, -34.89584]],
      ['Praça D', [-7.96648, -34.89135]],
      [D, [-7.9449, -34.865]],
      [E, pe[0]],
      [C, [-7.93884, -34.88097]],
      [N, ab[2]],
      [F, [-7.94843, -34.88569]],
      [V, [-7.9498, -34.8774]],
      [Z, [-7.834, -34.906]],
    ]) {
      if (
        !ends.has(name) &&
        selectedLine.names.includes(name) &&
        visiblePaths.some((path) =>
          path.some(([a, b]) => Math.hypot(a - p[0], b - p[1]) < 0.002),
        )
      )
        pin(p, name, '', '#253f5b');
    }
    $('routes').innerHTML = svg;
    $('tags').innerHTML = labels.join('');
  }
  function zoom(d, x = 0, y = 0, shiftX = 0, shiftY = 0) {
    let old = scale();
    zoomLevel = Math.min(17, Math.max(8, zoomLevel + d));
    centerX += x / old - (x + shiftX) / scale();
    centerY += y / old - (y + shiftY) / scale();
    draw();
  }
  function renderLegend(code) {
    document.querySelectorAll('[data-mode]').forEach((button) => {
      button.setAttribute('aria-pressed', Number(button.dataset.mode) === mapMode);
    });
    const current = mapMode === 1 ? '' : '<span><i class="sw"></i>Atual</span>';
    const proposed = mapMode === 0 ? '' : '<span class="new"><i class="sw"></i>Simulado</span>';
    $('legend').innerHTML = `<b>${code}</b>${current}${proposed}`;
  }

  function init(goToLine) {
    document.querySelectorAll('[data-mode]').forEach((button) => {
      button.onclick = () => goToLine(selectedLine.id, Number(button.dataset.mode));
    });
    $('plus').onclick = () => zoom(1);
    $('minus').onclick = () => zoom(-1);
    $('fit').onclick = () => fit();
    canvas.onwheel = (e) => {
      e.preventDefault();
      let r = canvas.getBoundingClientRect();
      zoom(
        -Math.sign(e.deltaY) * 0.5,
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
      );
    };
    const fingers = new Map();
    canvas.onpointerdown = (e) => {
      if (fingers.size >= 2) return;
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, e);
    };
    canvas.onpointermove = (e) => {
      let a = fingers.get(e.pointerId);
      if (!a) return;
      fingers.set(e.pointerId, e);
      if (fingers.size === 2) {
        const [first, second] = fingers.values();
        const anchor = first === e ? second : first;
        const distance = (p) => Math.max(1, Math.hypot(p.x - anchor.x, p.y - anchor.y));
        const rect = canvas.getBoundingClientRect();
        zoom(
          Math.log2(distance(e) / distance(a)),
          (a.x + anchor.x) / 2 - rect.left - rect.width / 2,
          (a.y + anchor.y) / 2 - rect.top - rect.height / 2,
          (e.x - a.x) / 2,
          (e.y - a.y) / 2,
        );
        return;
      }
      centerX -= (e.x - a.x) / scale();
      centerY -= (e.y - a.y) / scale();
      draw();
    };
    canvas.onpointerup =
      canvas.onlostpointercapture =
      canvas.onpointercancel =
        (e) => fingers.delete(e.pointerId);
    canvas.onkeydown = (e) => {
      if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1 : -1);
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      centerX += (((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')) * 65) / scale();
      centerY += (((e.key === 'ArrowDown') - (e.key === 'ArrowUp')) * 65) / scale();
      draw();
    };
    $('change').onclick = () => fit(!focused);
    window.onresize = () => fit(focused);
  }

  return { init, draw, fit, project, renderLegend };
})();
