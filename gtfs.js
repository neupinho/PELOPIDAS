// Read only the required parts of the local ZIP. No uploaded content goes to a routing server.
const Feed = (() => {
  let active = {},
    loaded = '';
  async function archive(file) {
    const b = await file.arrayBuffer(),
      v = new DataView(b),
      u16 = (i) => v.getUint16(i, true),
      u32 = (i) => v.getUint32(i, true),
      decode = new TextDecoder();
    let i = b.byteLength - 22;
    while (i >= Math.max(0, b.byteLength - 65557) && u32(i) !== 0x06054b50) i--;
    if (i < 0 || u32(i) !== 0x06054b50) throw Error('ZIP inválido');
    let n = u16(i + 10),
      pos = u32(i + 16),
      list = new Map();
    for (let j = 0; j < n; j++) {
      if (u32(pos) !== 0x02014b50) throw Error('Índice do ZIP inválido');
      const name = decode
        .decode(new Uint8Array(b, pos + 46, u16(pos + 28)))
        .split('/')
        .at(-1)
        .toLowerCase();
      list.set(name, {
        method: u16(pos + 10),
        off: u32(pos + 42),
        size: u32(pos + 20),
        raw: u32(pos + 24),
      });
      pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
    }
    return async (name) => {
      const e = list.get(name + '.txt');
      if (!e) return '';
      if (e.raw > 220000000) throw Error('Tabela grande demais para este navegador');
      const start = e.off + 30 + u16(e.off + 26) + u16(e.off + 28),
        bytes = new Uint8Array(b, start, e.size);
      if (!e.method) return decode.decode(bytes);
      if (e.method !== 8 || typeof DecompressionStream === 'undefined')
        throw Error('Abra em uma versão recente do Chrome ou Edge');
      let stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(stream).text();
    };
  }
  function csv(s, visit) {
    if (!s) return;
    let fields = [],
      word = '',
      quoted = false,
      head;
    for (let i = 0; i <= s.length; i++) {
      let c = s[i] || '\n';
      if (c === '"') {
        if (quoted && s[i + 1] === '"') {
          word += '"';
          i++;
        } else quoted = !quoted;
      } else if (!quoted && (c === ',' || c === '\n' || c === '\r')) {
        fields.push(word.trim());
        word = '';
        if (c !== ',') {
          if (fields.length > 1) {
            if (!head) head = Object.fromEntries(fields.map((k, j) => [k, j]));
            else visit(fields, head);
          }
          fields = [];
        }
      } else word += c;
    }
  }
  const date = (s) =>
    /^\d{8}$/.test(s) ? s.slice(6) + '/' + s.slice(4, 6) + '/' + s.slice(0, 4) : 'sem data';
  async function parse(file, progress) {
    const get = await archive(file);
    let version = '',
      publisher = '',
      from = '',
      until = '',
      calStart = '',
      calEnd = '';
    csv(await get('feed_info'), (r, h) => {
      version = r[h.feed_version] || '';
      publisher = r[h.feed_publisher_name] || '';
      from = r[h.feed_start_date] || '';
      until = r[h.feed_end_date] || '';
    });
    function span(d) {
      if (/^\d{8}$/.test(d)) {
        if (d > calEnd) calEnd = d;
        if (!calStart || d < calStart) calStart = d;
      }
    }
    csv(await get('calendar'), (r, h) => {
      span(r[h.start_date]);
      span(r[h.end_date]);
    });
    csv(await get('calendar_dates'), (r, h) => {
      if (r[h.exception_type] === '1') span(r[h.date]);
    });
    const start = from || calStart,
      end = until || calEnd,
      today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Recife' })
        .format(new Date())
        .replaceAll('-', '');
    const situation =
      end && end < today
        ? 'Período encerrado'
        : start && start > today
          ? 'Vigência futura'
          : start && end
            ? 'Dentro do período informado'
            : 'Vigência não identificada';
    const title = [
      publisher,
      version ? 'Versão ' + version : 'Versão não informada',
      situation + ' · ' + date(start) + ' a ' + date(end),
    ]
      .filter(Boolean)
      .join(' · ');
    progress(title + ' · Verificando linhas…');
    let codes = new Map(),
      refs = new Map(),
      points = new Map(),
      result = {};
    csv(await get('routes'), (r, h) => {
      let k = (r[h.route_short_name] || r[h.route_id] || '').match(/^0*(1\d{3})(?!\d)/)?.[1];
      if (k && lines[k]) codes.set(r[h.route_id], k);
    });
    csv(await get('trips'), (r, h) => {
      let id = codes.get(r[h.route_id]),
        shape = r[h.shape_id];
      if (!id || !shape) return;
      if (!refs.has(id)) refs.set(id, new Set());
      refs.get(id).add(shape);
      points.set(shape, []);
    });
    if (refs.size) {
      progress(title + ' · Lendo traçados…');
      csv(await get('shapes'), (r, h) => {
        let p = points.get(r[h.shape_id]);
        if (!p) return;
        let a = +r[h.shape_pt_lat],
          b = +r[h.shape_pt_lon];
        if (a < -7.65 && a > -8.25 && b < -34.7 && b > -35.2)
          p.push([a, b, +r[h.shape_pt_sequence]]);
      });
      for (let [key, p] of points)
        points.set(
          key,
          p.sort((a, b) => a[2] - b[2]).map(([a, b]) => [a, b]),
        );
      for (let [id, l] of Object.entries(lines)) {
        let best = Infinity;
        for (let k of refs.get(id.slice(0, 4)) || []) {
          let path = points.get(k);
          if (path.length < 5) continue;
          let score = 0,
            idx = 0,
            first = -1,
            miss = 0;
          for (let pt of l.old) {
            let n = idx,
              d = Infinity;
            for (let t = idx; t < path.length; t++) {
              let diff = (pt[0] - path[t][0]) ** 2 + (pt[1] - path[t][1]) ** 2;
              if (diff < d) {
                d = diff;
                n = t;
              }
            }
            if (d > 0.003 ** 2) {
              miss++;
              score += 0.005;
              continue;
            }
            idx = n;
            if (first < 0) first = n;
            score += Math.sqrt(d);
          }
          if (first < 0 || idx <= first + 3 || miss > l.old.length * 0.18 || score >= best)
            continue;
          let dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
          if (dist(path[first], l.old[0]) > 0.004 || dist(path[idx], l.old.at(-1)) > 0.004)
            continue;
          let portion = path.slice(first, idx + 1);
          if (portion.some((p, i) => i && dist(p, portion[i - 1]) > 0.016)) continue;
          if (
            id.startsWith('1906') &&
            portion.some((p) => dist(p, [-7.96648, -34.89135]) < 0.003) !== (id === '1906M')
          )
            continue;
          best = score;
          result[id] = portion;
        }
      }
    }
    let count = new Set(Object.keys(result).map((k) => k.slice(0, 4))).size,
      matches = new Set(codes.values()).size;
    return {
      result,
      title:
        title +
        ' · ' +
        matches +
        '/23 linhas no cadastro. ' +
        count +
        ' com traçado compatível. A validade do calendário não garante que seja a versão mais recente.',
    };
  }
  function init() {
    $('feedFile').onchange = async (e) => {
      let f = e.target.files[0];
      if (!f) return;
      let msg = (s) => ($('feedInfo').textContent = s);
      try {
        msg('Abrindo arquivo no dispositivo…');
        e.target.disabled = true;
        let out = await parse(f, msg);
        active = out.result;
        loaded = out.title;
        msg(loaded);
        $('resetFeed').hidden = false;
        Roads.update();
        MapView.fit();
      } catch {
        msg(
          'Não foi possível ler o GTFS. Selecione o ZIP original em um Chrome ou Edge atualizado. ' +
            loaded,
        );
      } finally {
        e.target.value = '';
        e.target.disabled = false;
      }
    };
    $('resetFeed').onclick = () => {
      active = {};
      loaded = '';
      $('feedInfo').textContent = 'Arquivo removido. Os dados iniciais voltaram ao mapa.';
      $('resetFeed').hidden = true;
      Roads.update();
      MapView.fit();
    };
  }
  return { init, shape: (p) => (p === selectedLine.old ? active[selectedLine.id] : null), parse };
})();
