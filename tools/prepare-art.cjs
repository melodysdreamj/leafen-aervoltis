// Prepares the pictures in ui/art/. Needs sharp (not shipped).
//   node tools/prepare-art.cjs hulls [4 sheets]                old machine sheets, with repaints
//   node tools/prepare-art.cjs stage stage-3 a.png@L b.png@R   stacked terrain panels
//   node tools/prepare-art.cjs layer near-8 b.png@R            panels with green removed
//   node tools/prepare-art.cjs machines base.webp foes.png mids.png
//   node tools/prepare-art.cjs icons a.png b.png ...           sheets of 6 x N pictures on green
//   node tools/prepare-art.cjs stills                          small stage pictures for the menus
//   node tools/prepare-art.cjs sky title.png
// @L and @R take one half of a picture that holds two panels.
// Tables (positions, cut lines) go to art/*.json; tools/pack-art.cjs turns them
// into ui/artwork.js.
const fs = require("node:fs"),
  path = require("node:path");
let sharp;
try {
  sharp = require("sharp");
} catch {
  sharp = require(path.join(path.dirname(process.execPath), "node_modules", "sharp"));
}
const root = path.resolve(__dirname, "..");
const tables = path.join(root, "art"),
  out = path.join(root, "ui", "art");
fs.mkdirSync(out, { recursive: true });
const pixels = async (file) => {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, W: info.width, H: info.height };
};

// Every hull is one connected shape once the faint halo around it is ignored.
// Order follows sprite() and craft() in paint.js. The rectangle is the original
// cut-out, whose centre is the centre of the hitbox.
const hulls = [];
{
  const jets = (i, tag) => {
    const row = i >> 2;
    hulls.push({
      tag,
      sheet: "jets.png",
      r: [[4, 366, 726, 1087][i % 4], [6, 356, 647][row], 355, [326, 282, 412][row]],
    });
  };
  const armada = (i, tag) => {
    const row = i >> 2,
      col = i % 4;
    let sx = [0, 319, 627, 940][col],
      sy = [0, 288, 591, 924][row],
      h = [280, 294, 327, 315][row];
    if (i === 5) h = 332;
    if (i === 6) sx = 627;
    if (i === 7) sy = 293;
    if (i === 8) sy = 586;
    if (i === 13) sy = 920;
    hulls.push({ tag, sheet: "armada.png", r: [sx, sy, 310, h] });
  };
  for (let i = 0; i < 4; i++) armada(i, "ship" + i);
  for (let i = 0; i < 4; i++) jets(4 + i, "foe" + i);
  for (let i = 0; i < 4; i++) jets(8 + i, "boss" + i);
  jets(8, "boss4");
  hulls.at(-1).recolour = true;
  for (let i = 0; i < 5; i++) armada(4 + i, "boss" + (5 + i));
  for (let i = 0; i < 3; i++) armada(9 + i, "module" + i);
  for (let i = 0; i < 4; i++) armada(12 + i, "site" + i);
}

// The CSS filter "hue-rotate(127deg) saturate(2)" that turned the first boss
// into the volcano boss, applied once here.
function volcanic(px) {
  const a = (127 * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  const hue = [
    [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928],
    [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283],
    [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072],
  ];
  const sat = [
    [0.213 + 1.574, 0.715 - 1.43, 0.072 - 0.144],
    [0.213 - 0.426, 0.715 + 0.57, 0.072 - 0.144],
    [0.213 - 0.426, 0.715 - 1.43, 0.072 + 1.856],
  ];
  const mul = (m, v) => m.map((r) => Math.max(0, Math.min(255, r[0] * v[0] + r[1] * v[1] + r[2] * v[2])));
  for (let i = 0; i < px.length; i += 4) {
    const v = mul(sat, mul(hue, [px[i], px[i + 1], px[i + 2]]));
    px[i] = v[0];
    px[i + 1] = v[1];
    px[i + 2] = v[2];
  }
}

// Order of the machines on the repainted sheets, row by row.
const plan = [
  [
    ["ship0", "ship1", "ship2", "ship3"],
    ["foe0", "foe1", "foe2", "foe3"],
  ],
  [
    ["site0", "site1", "site2", "site3"],
    ["module0", "module1", "module2"],
  ],
  [
    ["boss1", "boss2", "boss5"],
    ["boss6", "boss7"],
  ],
  [
    ["boss0", "boss3"],
    ["boss8", "boss9"],
  ],
];
// Swaps in repainted machines. Every new picture is laid over the old one where
// the two outlines overlap best, so centre and drawn size stay what they were.
async function repaint(files) {
  for (let s = 0; s < plan.length; s++) {
    const { data, W, H } = await pixels(files[s]),
      label = new Int32Array(W * H),
      shapes = [],
      wide = Math.max(...plan[s].map((r) => r.length));
    for (let p = 0; p < W * H; p++) {
      if (label[p] || data[p * 4 + 3] < 110) continue;
      const id = shapes.length + 1,
        todo = [p],
        q = { id, n: 0, x: 0, y: 0 };
      label[p] = id;
      while (todo.length) {
        const c = todo.pop(),
          x = c % W,
          y = (c / W) | 0;
        q.n++;
        q.x += x;
        q.y += y;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const u = x + i,
              v = y + j;
            if (u < 0 || v < 0 || u >= W || v >= H) continue;
            const n = v * W + u;
            if (!label[n] && data[n * 4 + 3] >= 110) {
              label[n] = id;
              todo.push(n);
            }
          }
      }
      shapes.push(q);
    }
    const cells = plan[s].flatMap((row, j) =>
      row.map((tag, i) => ({
        tag,
        x: ((wide === 3 && row.length === 2 ? 1 : 0) * 0.5 + i + 0.5) / (wide === 3 ? 3 : row.length),
        y: (j + 0.5) / 2,
        own: new Set(),
      })),
    );
    for (const q of shapes) {
      if (q.n < 60) continue;
      const u = q.x / q.n / W,
        v = q.y / q.n / H;
      cells.sort((a, b) => Math.hypot(a.x - u, a.y - v) - Math.hypot(b.x - u, b.y - v))[0].own.add(q.id);
    }
    for (const cell of cells) {
      // Keep the soft edge around the real shapes and drop stray haze.
      const near = (x, y) => {
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) {
            const u = x + i,
              v = y + j;
            if (u >= 0 && v >= 0 && u < W && v < H && cell.own.has(label[v * W + u])) return true;
          }
        return false;
      };
      let x0 = W,
        y0 = H,
        x1 = 0,
        y1 = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (cell.own.has(label[y * W + x])) {
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
      x0 = Math.max(0, x0 - 2);
      y0 = Math.max(0, y0 - 2);
      const bw = Math.min(W, x1 + 3) - x0,
        bh = Math.min(H, y1 + 3) - y0,
        px = Buffer.alloc(bw * bh * 4);
      for (let y = 0; y < bh; y++)
        for (let x = 0; x < bw; x++) {
          const q = ((y + y0) * W + x + x0) * 4;
          if (data[q + 3] > 8 && near(x + x0, y + y0)) data.copy(px, (y * bw + x) * 4, q, q + 4);
        }
      for (const h of hulls)
        if (h.tag === cell.tag || (cell.tag === "boss0" && h.recolour)) {
          const m = register(h, px, bw, bh);
          console.log(h.tag, "scale", m.f.toFixed(3), "shift", (m.x - h.ox).toFixed(1), (m.y - h.oy).toFixed(1), "overlap", m.score.toFixed(3));
          Object.assign(h, { px: Buffer.from(px), bw, bh, ox: m.x * m.f, oy: m.y * m.f, unit: h.unit * m.f });
        }
    }
  }
}
function register(h, px, bw, bh) {
  const old = (u, v) => {
    const x = Math.round(u - h.ox + h.bw / 2),
      y = Math.round(v - h.oy + h.bh / 2);
    return x >= 0 && y >= 0 && x < h.bw && y < h.bh && h.px[(y * h.bw + x) * 4 + 3] >= 128;
  };
  const score = (m) => {
    let both = 0,
      any = 0;
    for (let v = -230; v <= 230; v += 2)
      for (let u = -230; u <= 230; u += 2) {
        const x = Math.round((u - m.x) * m.f + bw / 2),
          y = Math.round((v - m.y) * m.f + bh / 2),
          a = old(u, v),
          b = x >= 0 && y >= 0 && x < bw && y < bh && px[(y * bw + x) * 4 + 3] >= 128;
        if (a && b) both++;
        if (a || b) any++;
      }
    return both / any;
  };
  let best = { f: Math.sqrt((bw * bh) / (h.bw * h.bh)), x: h.ox, y: h.oy };
  best.score = score(best);
  for (let step = 4; step > 0.2; step /= 2)
    for (let moved = true; moved; ) {
      moved = false;
      for (const [f, x, y] of [
        [step * 0.004, 0, 0],
        [-step * 0.004, 0, 0],
        [0, step, 0],
        [0, -step, 0],
        [0, 0, step],
        [0, 0, -step],
      ]) {
        const m = { f: best.f * (1 + f), x: best.x + x, y: best.y + y };
        m.score = score(m);
        if (m.score > best.score + 1e-5) {
          best = m;
          moved = true;
        }
      }
    }
  return best;
}

async function packHulls(files) {
  const sheets = {};
  for (const h of hulls) {
    const s = (sheets[h.sheet] ??= await pixels(path.join(root, "art", "source", h.sheet)));
    const { data, W, H } = s;
    s.label ??= new Int32Array(W * H);
    s.shapes ??= (() => {
      const list = [];
      for (let p = 0; p < W * H; p++) {
        if (s.label[p] || data[p * 4 + 3] < 128) continue;
        const id = list.length + 1,
          todo = [p],
          b = { id, n: 0, x0: W, y0: H, x1: 0, y1: 0 };
        s.label[p] = id;
        while (todo.length) {
          const q = todo.pop(),
            x = q % W,
            y = (q / W) | 0;
          b.n++;
          b.x0 = Math.min(b.x0, x);
          b.x1 = Math.max(b.x1, x);
          b.y0 = Math.min(b.y0, y);
          b.y1 = Math.max(b.y1, y);
          for (const [i, j] of [
            [x + 1, y],
            [x - 1, y],
            [x, y + 1],
            [x, y - 1],
          ])
            if (i >= 0 && j >= 0 && i < W && j < H) {
              const t = j * W + i;
              if (!s.label[t] && data[t * 4 + 3] >= 128) {
                s.label[t] = id;
                todo.push(t);
              }
            }
        }
        list.push(b);
      }
      return list.filter((b) => b.n > 9000);
    })();
    const [x, y, w, hh] = h.r,
      cx = x + w / 2,
      cy = y + hh / 2;
    const d = (b) => Math.hypot((b.x0 + b.x1) / 2 - cx, (b.y0 + b.y1) / 2 - cy);
    const b = s.shapes.slice().sort((a, c) => d(a) - d(c))[0];
    // One pixel of margin, then a soft edge from the 3x3 coverage of the mask.
    const bw = b.x1 - b.x0 + 3,
      bh = b.y1 - b.y0 + 3,
      px = Buffer.alloc(bw * bh * 4);
    const on = (i, j) => i >= 0 && j >= 0 && i < W && j < H && s.label[j * W + i] === b.id;
    for (let j = 0; j < bh; j++)
      for (let i = 0; i < bw; i++) {
        const sx = b.x0 - 1 + i,
          sy = b.y0 - 1 + j,
          o = (j * bw + i) * 4;
        let n = 0,
          r = 0,
          g = 0,
          bl = 0;
        for (let v = -1; v <= 1; v++)
          for (let u = -1; u <= 1; u++)
            if (on(sx + u, sy + v)) {
              const q = ((sy + v) * W + sx + u) * 4;
              n++;
              r += data[q];
              g += data[q + 1];
              bl += data[q + 2];
            }
        if (!n) continue;
        const self = on(sx, sy),
          q = (sy * W + sx) * 4;
        px[o] = self ? data[q] : r / n;
        px[o + 1] = self ? data[q + 1] : g / n;
        px[o + 2] = self ? data[q + 2] : bl / n;
        px[o + 3] = Math.min(255, (self ? 100 : 0) + (n * 175) / 9);
      }
    Object.assign(h, { px, bw, bh, ox: b.x0 - 1 + bw / 2 - cx, oy: b.y0 - 1 + bh / 2 - cy, unit: w });
  }
  if (files.length) await repaint(files);
  for (const h of hulls) if (h.recolour) volcanic(h.px);
  // Shelf packing with wide gutters, so blurred lookups never meet a neighbour.
  const pad = files.length ? 32 : 20,
    SW = 2048;
  let x = pad,
    y = pad,
    row = 0;
  for (const h of hulls.slice().sort((a, b) => b.bh - a.bh)) {
    if (x + h.bw + pad > SW) {
      x = pad;
      y += row + pad;
      row = 0;
    }
    h.x = x;
    h.y = y;
    x += h.bw + pad;
    row = Math.max(row, h.bh);
  }
  const SH = Math.ceil((y + row + pad) / 64) * 64;
  await sharp({ create: { width: SW, height: SH, channels: 4, background: "#0000" } })
    .composite(
      hulls.map((h) => ({
        input: h.px,
        raw: { width: h.bw, height: h.bh, channels: 4 },
        left: h.x,
        top: h.y,
      })),
    )
    .webp({ quality: 82, alphaQuality: 90, smartSubsample: true, effort: 6 })
    .toFile(path.join(out, "hulls.webp"));
  const table = {};
  for (const h of hulls)
    table[h.tag] = [h.x, h.y, h.bw, h.bh, +h.ox.toFixed(1), +h.oy.toFixed(1), +h.unit.toFixed(1)];
  fs.writeFileSync(
    path.join(tables, "hulls.json"),
    JSON.stringify({ size: [SW, SH], hulls: table }, null, 1).replace(/\[[^\[\]]+\]/g, (s) =>
      s.replace(/\s+/g, " "),
    ) + "\n",
  );
  console.log("hulls", SW, SH, fs.statSync(path.join(out, "hulls.webp")).size);
}

// Joins two overlapping pictures along the path where they differ least.
function seam(top, bottom, w, n) {
  const cost = new Float32Array(w * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      let d = 0;
      for (let k = 0; k < 3; k++) d += (top[i + k] - bottom[i + k]) ** 2;
      const mid = Math.abs(y / (n - 1) - 0.5) * 2;
      cost[y * w + x] = Math.sqrt(d) + 4 + 900 * Math.max(0, mid - 0.86) ** 2;
    }
  const sum = cost.slice(),
    from = new Int16Array(w * n);
  for (let x = 1; x < w; x++)
    for (let y = 0; y < n; y++) {
      let best = Infinity,
        b = y;
      for (let j = Math.max(0, y - 2); j <= Math.min(n - 1, y + 2); j++) {
        const v = sum[j * w + x - 1] + Math.abs(j - y) * 2;
        if (v < best) {
          best = v;
          b = j;
        }
      }
      sum[y * w + x] += best;
      from[y * w + x] = b;
    }
  const line = new Int16Array(w);
  let y = 0;
  for (let j = 1; j < n; j++) if (sum[j * w + w - 1] < sum[y * w + w - 1]) y = j;
  for (let x = w - 1; x >= 0; x--) {
    line[x] = y;
    y = from[y * w + x];
  }
  return line;
}

// Removes the flat green behind a cut-out layer, including its spill.
function key(px) {
  const a = Buffer.alloc((px.length / 3) * 4);
  for (let i = 0, o = 0; i < px.length; i += 3, o += 4) {
    let [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    const m = Math.max(r, b),
      spill = Math.max(0, g - m);
    const cover = 1 - Math.min(1, Math.max(0, (spill - 12) / 150));
    g = Math.min(g, m);
    const lift = Math.max(cover, 0.25);
    a[o] = Math.min(255, r / lift);
    a[o + 1] = Math.min(255, g / lift);
    a[o + 2] = Math.min(255, b / lift);
    a[o + 3] = 255 * cover;
  }
  return a;
}

// A panel is 768x1024 and stands for 480x640 field units. Panels keep their full
// height. The renderer overlaps them by 150 rows and follows one of the stored
// cut lines, so any panel can follow any other, mirrored or not.
const W = 768,
  H = 1024,
  N = 150;
async function panels(name, files, keyed) {
  const list = [];
  for (const f of files) {
    const [file, side] = f.split("@");
    const m = await sharp(file).metadata(),
      half = m.width >> 1,
      trim = 7;
    const box = side
      ? { left: side === "L" ? 0 : half + trim, top: 0, width: half - trim, height: m.height }
      : { left: 0, top: 0, width: m.width, height: m.height };
    const px = await sharp(file)
      .extract(box)
      .resize({ width: W, height: H, fit: "cover", kernel: "lanczos3" })
      .removeAlpha()
      .raw()
      .toBuffer();
    list.push(px);
  }
  // Row order in the seam table: panel above * 2 + 1 when the lower one is mirrored.
  const lines = [];
  for (let a = 0; a < list.length; a++)
    for (const mirrored of [false, true]) {
      const b = list[(a + 1) % list.length],
        head = Buffer.from(b.subarray(0, N * W * 3));
      if (mirrored)
        for (let y = 0; y < N; y++)
          for (let x = 0; x < W; x++)
            for (let k = 0; k < 3; k++) head[(y * W + x) * 3 + k] = b[(y * W + W - 1 - x) * 3 + k];
      const line = seam(list[a].subarray((H - N) * W * 3), head, W, N);
      lines.push(Buffer.from(Uint8Array.from(line, (v) => Math.round((v / N) * 255))));
    }
  let px = Buffer.concat(list);
  if (keyed) px = key(px);
  const file = path.join(out, name + ".webp");
  await sharp(px, { raw: { width: W, height: H * list.length, channels: keyed ? 4 : 3 } })
    .webp({ quality: 80, alphaQuality: 90, smartSubsample: true, effort: 6 })
    .toFile(file);
  const table = path.join(tables, "seams.json");
  const all = fs.existsSync(table) ? JSON.parse(fs.readFileSync(table, "utf8")) : {};
  all[name] = Buffer.concat(lines).toString("base64");
  const sorted = Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(table, JSON.stringify(sorted, null, 1) + "\n");
  console.log(name, list.length + " panels", fs.statSync(file).size);
}

// Cuts a sheet of machines or icons painted on flat green into single pictures.
// Painted grids are never exact, so connected shapes decide what belongs together.
async function cells(file, cols, rows) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
    W = info.width,
    H = info.height,
    px = key(data),
    label = new Int32Array(W * H),
    list = Array.from({ length: cols * rows }, (_, i) => ({
      x: (((i % cols) + 0.5) * W) / cols,
      y: ((Math.floor(i / cols) + 0.5) * H) / rows,
      own: new Set(),
      box: [W, H, 0, 0],
    })),
    todo = new Int32Array(W * H);
  let id = 0;
  for (let p = 0; p < W * H; p++) {
    if (label[p] || px[p * 4 + 3] < 60) continue;
    id++;
    let n = 0,
      end = 1,
      sx = 0,
      sy = 0;
    const box = [W, H, 0, 0];
    todo[0] = p;
    label[p] = id;
    while (n < end) {
      const c = todo[n++],
        x = c % W,
        y = (c / W) | 0;
      sx += x;
      sy += y;
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const u = x + i,
            v = y + j,
            q = v * W + u;
          if (u >= 0 && v >= 0 && u < W && v < H && !label[q] && px[q * 4 + 3] >= 60) {
            label[q] = id;
            todo[end++] = q;
          }
        }
    }
    if (n < 12) continue;
    const near = list.reduce((a, b) => (Math.hypot(a.x - sx / n, a.y - sy / n) < Math.hypot(b.x - sx / n, b.y - sy / n) ? a : b));
    near.own.add(id);
    for (const k of [0, 1]) near.box[k] = Math.min(near.box[k], box[k]);
    for (const k of [2, 3]) near.box[k] = Math.max(near.box[k], box[k]);
  }
  return list.map(({ own, box }) => {
    const left = Math.max(0, box[0] - 2),
      top = Math.max(0, box[1] - 2),
      w = Math.min(W, box[2] + 3) - left,
      h = Math.min(H, box[3] + 3) - top,
      cut = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = (y + top) * W + x + left;
        // Faint edge pixels have no label of their own.
        if (own.has(label[q]) || !label[q]) px.copy(cut, (y * w + x) * 4, q * 4, q * 4 + 4);
      }
    return { w, h, image: () => sharp(cut, { raw: { width: w, height: h, channels: 4 } }) };
  });
}
// Turns the pink of one machine into another hue; gold and steel stay.
function rehue(px, from, to, hue, sat, light) {
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255,
      g = px[i + 1] / 255,
      b = px[i + 2] / 255,
      hi = Math.max(r, g, b),
      lo = Math.min(r, g, b),
      d = hi - lo;
    if (d < 0.04) continue;
    let h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    if (h < from || h > to) continue;
    // Fades in at both ends of the range, so there is no hard border.
    const ease = Math.min(1, Math.min(h - from, to - h) / 14),
      l = ((hi + lo) / 2) * (1 + (light - 1) * ease),
      s = Math.min(1, (d / (1 - Math.abs(hi + lo - 1) || 1)) * (1 + (sat - 1) * ease)),
      turn = ((hue - h + 540) % 360) - 180,
      n = (h + turn * ease + (h - (from + to) / 2) * 0.35 * ease + 360) % 360,
      c = (1 - Math.abs(2 * l - 1)) * s,
      x = c * (1 - Math.abs(((n / 60) % 2) - 1)),
      q = l - c / 2,
      v = [
        [c, x, 0],
        [x, c, 0],
        [0, c, x],
        [0, x, c],
        [x, 0, c],
        [c, 0, x],
      ][Math.floor(n / 60) % 6];
    for (let k = 0; k < 3; k++) px[i + k] = Math.max(0, Math.min(255, (v[k] + q) * 255));
  }
}

// Adds the newer machines below the older ones, which keep their places.
async function machines(base, foes, mids) {
  const file = path.join(tables, "hulls.json"),
    table = JSON.parse(fs.readFileSync(file, "utf8")),
    old = Object.fromEntries(Object.entries(table.hulls).filter(([k]) => /^(ship|foe[0-3]|boss|module|site)/.test(k))),
    SW = 2048,
    pad = 24,
    parts = [];
  let y = 3008;
  // The blossom stage is pink, so its pink boss wears midnight blue instead.
  const [bx, by, bw, bh] = old.boss7;
  const boss = await sharp(base).extract({ left: bx - 4, top: by - 4, width: bw + 8, height: bh + 8 }).ensureAlpha().raw().toBuffer();
  rehue(boss, 268, 356, 205, 1.05, 0.86);
  const shelf = async (list, tags, side) => {
    let x = pad,
      row = 0;
    for (const [i, cell] of list.entries()) {
      // Stage 8 again: its splitters turn orange and its hive ship teal.
      const hue = { wing5: 22, mid7: 172 }[tags + i];
      const k = side / Math.max(cell.w, cell.h),
        w = Math.round(cell.w * k),
        h = Math.round(cell.h * k);
      if (x + w + pad > SW) {
        x = pad;
        y += row + pad;
        row = 0;
      }
      const px = await cell.image().resize(w, h, { kernel: "lanczos3" }).ensureAlpha().raw().toBuffer();
      if (hue) rehue(px, 285, 352, hue, 1.05, hue < 90 ? 1.25 : 0.95);
      parts.push({ input: px, raw: { width: w, height: h, channels: 4 }, left: x, top: y });
      old[tags + i] = [x, y, w, h, 0, 0, +(Math.max(w, h) * 1.27).toFixed(1)];
      x += w + pad;
      row = Math.max(row, h);
    }
    y += row + pad;
  };
  await shelf(await cells(foes, 4, 2), "wing", 222);
  await shelf(await cells(mids, 5, 2), "mid", 360);
  const SH = Math.ceil(y / 64) * 64;
  await sharp({ create: { width: SW, height: SH, channels: 4, background: "#0000" } })
    .composite([
      { input: await sharp(base).png().toBuffer(), left: 0, top: 0 },
      { input: { create: { width: bw + 8, height: bh + 8, channels: 4, background: "#fff" } }, left: bx - 4, top: by - 4, blend: "dest-out" },
      { input: boss, raw: { width: bw + 8, height: bh + 8, channels: 4 }, left: bx - 4, top: by - 4 },
      ...parts,
    ])
    .webp({ quality: 82, alphaQuality: 90, smartSubsample: true, effort: 6 })
    .toFile(path.join(out, "hulls.webp"));
  fs.writeFileSync(
    file,
    JSON.stringify({ size: [SW, SH], hulls: old }, null, 1).replace(/\[[^\[\]]+\]/g, (s) => s.replace(/\s+/g, " ")) + "\n",
  );
  console.log("hulls", SW, SH, fs.statSync(path.join(out, "hulls.webp")).size);
}

// All cards, medals and badges on one sheet, 12 in a row.
async function icons(files) {
  const S = 144,
    parts = [];
  for (const f of files) {
    const [file, rows] = f.split("*");
    for (const cell of await cells(file, 6, +rows || 3)) {
      const k = (S - 12) / Math.max(cell.w, cell.h),
        w = Math.round(cell.w * k),
        h = Math.round(cell.h * k),
        i = parts.length;
      parts.push({
        input: await cell.image().resize(w, h, { kernel: "lanczos3" }).png().toBuffer(),
        left: (i % 12) * S + ((S - w) >> 1),
        top: Math.floor(i / 12) * S + ((S - h) >> 1),
      });
    }
  }
  const height = Math.ceil(parts.length / 12) * S;
  await sharp({ create: { width: 12 * S, height, channels: 4, background: "#0000" } })
    .composite(parts)
    .webp({ quality: 84, alphaQuality: 90, smartSubsample: true, effort: 6 })
    .toFile(path.join(out, "icons.webp"));
  console.log("icons", parts.length, fs.statSync(path.join(out, "icons.webp")).size);
}

async function stills() {
  const w = 300,
    h = 220,
    parts = [];
  for (let i = 0; i < 10; i++) {
    const crop = { left: 0, top: 230, width: 768, height: 563 };
    let input = await sharp(path.join(out, "stage-" + i + ".webp")).extract(crop).png().toBuffer();
    if (i > 7)
      input = await sharp(input)
        .composite([{ input: await sharp(path.join(out, "near-" + i + ".webp")).extract(crop).png().toBuffer() }])
        .png()
        .toBuffer();
    parts.push({ input: await sharp(input).resize(w, h, { fit: "cover" }).png().toBuffer(), left: i * w, top: 0 });
  }
  await sharp({ create: { width: w * 10, height: h, channels: 3, background: "#000" } })
    .composite(parts)
    .webp({ quality: 78, smartSubsample: true, effort: 6 })
    .toFile(path.join(out, "stills.webp"));
  console.log("stills", fs.statSync(path.join(out, "stills.webp")).size);
}
async function sky(file) {
  await sharp(file).webp({ quality: 84, smartSubsample: true, effort: 6 }).toFile(path.join(out, "sky.webp"));
  console.log("sky", fs.statSync(path.join(out, "sky.webp")).size);
}

(async () => {
  const [mode, name, ...files] = process.argv.slice(2);
  if (mode === "hulls") await packHulls(process.argv.slice(3));
  else if (mode === "stage" || mode === "layer") await panels(name, files, mode === "layer");
  else if (mode === "machines") await machines(name, ...files);
  else if (mode === "icons") await icons([name, ...files]);
  else if (mode === "stills") await stills();
  else if (mode === "sky") await sky(name);
  else console.log("hulls | stage | layer | machines | icons | stills | sky: see the top of this file");
})();