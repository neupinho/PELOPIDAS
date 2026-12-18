// Preserve the GTFS geometry along common segments. Only the links across corridors are hypothetical.
const Alignment = (() => {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function idx(path, ref) {
    let j = 0;
    for (let i = 1; i < path.length; i++) if (d(path[i], ref) < d(path[j], ref)) j = i;
    return j;
  }
  function join(a, b, ref) {
    let x = idx(a, ref),
      y = idx(b, ref);
    return [...a.slice(0, x + 1), ...b.slice(y)];
  }
  function bypass(a) {
    let start = a.findIndex((p) => d(p, ext) < 0.00145),
      end = a.findLastIndex((p) => d(p, ext) < 0.00145);
    if (start < 1 || end >= a.length - 1) return a;
    return a.slice(0, start).concat(
      a[start - 1][0] < a[end + 1][0]
        ? [
            [-7.9479, -34.8775],
            [-7.9456, -34.8775],
          ]
        : [
            [-7.9456, -34.8775],
            [-7.9479, -34.8775],
          ],
      a.slice(end + 1),
    );
  }
  const sim = {};
  for (let [k, l] of Object.entries(lines)) {
    let a = GT[k],
      id = parseInt(k),
      p;
    if (id === 1906 || id === 1952)
      p = join(GT.rdBack, id === 1952 ? GT[1906] : a, [-7.94975, -34.8782]);
    else if ([1076, 1909, 1977].includes(id)) p = bypass(join(GT[1062], a, [-7.952, -34.8769]));
    else if ([1931, 1932, 1943, 1945].includes(id))
      p = bypass(join(GT[1933], a, [-7.94445, -34.8774]));
    else if ([1922, 1944, 1953, 1955, 1958].includes(id))
      p = join(GT[1933], a, [-7.9496, -34.87725]);
    else if (id === 1934) p = join(GT[1948].slice(0, 80), a.slice(176), [-7.933, -34.8895]);
    else if (id === 1935) p = join(GT[1948].slice(0, 115), a, [-7.937, -34.8988]);
    else if (id === 1941) p = join(GT[1948].slice(0, 64), a, [-7.9232, -34.8922]);
    else if (id === 1948) p = [...a.slice(0, idx(a, [-7.9443, -34.8787]) + 1), ext];
    else p = bypass(a);
    sim[k] = p;
  }
  return { sim };
})();
