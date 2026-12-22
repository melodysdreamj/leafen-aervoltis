"use strict";
// What the leader of a squadron sends about the flight, and how the others
// read it. Every value is checked before it reaches the game: a frame comes
// from another device. A new layout gets a new BUILD, and squadrons only fly
// with the same one.
const BUILD = 32;
const plain = [
  "map endless difficulty t score kills combo boss warning win end leg legAt round roundAt tier freeze grazes",
  "peak ground elites mids bosses tip tipAt danger chorus unison placing record drafts nextMap laws law lawAt",
]
  .join(" ")
  .split(" ");
const pilotFields = [
  "s x y hp max rescue m b u inv over fire sub frags slow guard rage reflect flash lance eclipse bank moving",
  "grazes hits bossHits burnt rings ults reroll res sounded mirror",
]
  .join(" ")
  .split(" ");
const pilotLists = { mods: 71, fuse: 59, made: 59, sets: 3 };
const enemyFields = "i x y k r hp max ice hit v phase wing module guard".split(" ");
// Only a few machines carry these, so they travel only when one is set.
const enemyExtras = "elite cloak barrier shell veil dash fuse aim cool burn hold mark".split(" ");
const legKinds = { waves: "w", draft: "d", route: "r", mid: "m", boss: "b", move: "v" };
const fxKinds = new Set("spark pop ring arc beam wreck pulse take say slash ghost".split(" "));
const tidy = (v) => (typeof v === "number" ? round(v * 100) / 100 : v === true ? 1 : v || 0);
const num = (v, lo = -1e9, hi = 1e9) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);
const whole = (v, hi) => floor(num(v, 0, hi));

// Quantize only flight visuals. The host retains full-precision collisions.
function encodeShots(list) {
  const a = new Uint8Array(list.length * 10),
    v = new DataView(a.buffer);
  for (let i = 0; i < list.length; i++) {
    let b = list[i],
      o = i * 10;
    v.setInt16(o, round(b.x));
    v.setInt16(o + 2, round(b.y));
    v.setInt8(o + 4, clamp(round(b.vx * 6), -127, 127));
    v.setInt8(o + 5, clamp(round(b.vy * 6), -127, 127));
    a[o + 6] = b.k;
    a[o + 7] = Math.min(255, b.r);
    a[o + 8] = Math.min(255, b.a);
    a[o + 9] = (b.o || 0) + (b.rocket ? 4 : 0) + 8 * (b.zone || 0);
  }
  let s = "";
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
}
function decodeShots(s, bad = false) {
  if (typeof s !== "string" || s.length > 60000) return [];
  const a = Uint8Array.from(atob(s), (x) => x.charCodeAt(0)),
    v = new DataView(a.buffer),
    res = [];
  for (let i = 0; i + 10 <= a.length; i += 10) {
    let z = a[i + 9];
    res.push({
      x: v.getInt16(i),
      y: v.getInt16(i + 2),
      vx: v.getInt8(i + 4) / 6,
      vy: v.getInt8(i + 5) / 6,
      k: Math.min(a[i + 6], 39),
      r: a[i + 7],
      a: a[i + 8],
      o: bad ? undefined : z % 4,
      rocket: z & 4,
      zone: z >> 3,
    });
  }
  return res;
}
function pack(g, most = 1740) {
  const d = g.draft;
  return {
    n: plain.map((k) => tidy(g[k])),
    feats: Object.fromEntries(Object.entries(g.feats).map(([k, v]) => [k, tidy(v)])),
    link: g.link.map((q) => q.t),
    legs: g.legs.map((l) => legKinds[l.k]).join(""),
    team: g.team,
    draft: d && [d.n, d.kind === "route" ? 1 : 0, d.at, d.limit, Object.entries(d.offers), Object.entries(d.done)],
    drops: g.drops.map((q) => [q.i, round(q.x), round(q.y), q.k]),
    lasers: g.lasers.map((z) => [round(z.x), round(z.y || 0), z.w === undefined ? null : tidy(z.w), z.a]),
    players: g.players.map((p) => [
      pilotFields.map((k) => tidy(p[k])),
      p.l,
      ...Object.keys(pilotLists).map((k) => p[k] || []),
    ]),
    fx: g.fx
      .slice(-60)
      .map((f) => [f.i, f.k, round(f.x), round(f.y), f.c, round(f.r), f.d, f.a, round(f.x2), round(f.y2)]),
    shots: encodeShots(g.shots.slice(-most)),
    bad: encodeShots(g.bad),
    enemies: g.enemies.map((e) => {
      const row = enemyFields.map((k) => (k === "hp" ? Math.ceil(e.hp) : k === "x" || k === "y" ? round(e[k]) : tidy(e[k])));
      if (enemyExtras.some((k) => e[k])) row.push(enemyExtras.map((k) => tidy(e[k])));
      return row;
    }),
  };
}
// Throws when a frame is not one. The caller keeps the last good picture then.
function unpack(q) {
  const list = (v, most) => {
      if (!Array.isArray(v)) throw Error("frame");
      return v.slice(0, most);
    },
    g = world(0);
  list(q.n, plain.length).forEach((v, i) => (g[plain[i]] = num(v)));
  g.map = whole(g.map, 9);
  g.nextMap = whole(g.nextMap, 9);
  g.difficulty = whole(g.difficulty, 3);
  g.tip = whole(g.tip, 9);
  g.law = whole(g.law, 9);
  g.laws = whole(g.laws, 1023);
  if (!g.tipAt) g.tipAt = -999;
  for (const k of ["score", "kills", "combo", "round", "grazes", "peak", "record", "placing"]) g[k] = floor(g[k]);
  for (const k of ["ground", "pods", "danger", "k11", "k14", "k16"]) g.feats[k] = num(q.feats?.[k]);
  g.link = list(q.link, 4).map((t) => ({ t: num(t) }));
  const kindsOf = Object.fromEntries(Object.entries(legKinds).map(([k, v]) => [v, k]));
  g.legs = String(q.legs)
    .slice(0, 4000)
    .split("")
    .map((c) => ({ k: kindsOf[c] || "waves" }));
  g.team = list(q.team, 4).map((s) => (typeof s === "string" ? s.slice(0, 16) : null));
  if (q.draft) {
    const [n, route, at, limit, offers, done] = list(q.draft, 6),
      seat = ([s, v]) => [whole(+s, 3), v];
    g.draft = {
      n: whole(n, 99999),
      kind: route ? "route" : "module",
      at: num(at),
      limit: num(limit),
      offers: Object.fromEntries(
        list(offers, 4)
          .map(seat)
          .map(([s, v]) => [s, list(v, 3).map((i) => (route ? 100 + whole(i - 100, 1) : whole(i, 76)))]),
      ),
      done: Object.fromEntries(list(done, 4).map(seat).map(([s, v]) => [s, whole(v, 2)])),
    };
  }
  g.drops = list(q.drops, 60).map(([i, x, y, k]) => ({ i: num(i), x: num(x), y: num(y), k: whole(k, 3) }));
  g.lasers = list(q.lasers, 60).map(([x, y, w, a]) => ({
    x: num(x),
    y: num(y),
    ...(w === null ? {} : { w: num(w) }),
    a: num(a),
  }));
  g.players = list(q.players, 4).map(([fields, load, ...lists]) => {
    const p = {};
    pilotFields.forEach((k, i) => (p[k] = num(fields?.[i])));
    p.s = whole(p.s, 3);
    p.hp = whole(p.hp, 20);
    p.max = Math.max(1, whole(p.max, 20));
    for (const k of ["m", "b"]) p[k] = Math.max(1, whole(p[k], 10));
    for (const k of ["frags", "reroll", "rings", "guard"]) p[k] = whole(p[k], 1e9);
    p.guard = Math.min(4, p.guard);
    p.l = [15, 15, 7, 1, 1, 3, 7].map((top, i) => whole(load?.[i], top));
    Object.keys(pilotLists).forEach((k, i) => (p[k] = list(lists[i], 80).map((v) => whole(v, pilotLists[k]))));
    p.has = new Set(p.mods);
    return p;
  });
  g.fx = list(q.fx, 60)
    .filter((f) => Array.isArray(f) && fxKinds.has(f[1]))
    .map(([i, k, x, y, c, r, d, a, x2, y2]) => ({
      i: num(i),
      k,
      x: num(x),
      y: num(y),
      c: typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : k === "take" ? whole(c, 3) : "#ffffff",
      r: k === "ghost" ? whole(r, 3) : num(r, 0, 900),
      d: num(d, 1, 999),
      a: num(a, 0, 999),
      x2: k === "say" ? whole(x2, 511) : num(x2),
      y2: num(y2),
    }))
    .filter((f) => f.k !== "say" || sayable(f.x2));
  g.shots = decodeShots(q.shots);
  g.bad = decodeShots(q.bad, true);
  g.enemies = list(q.enemies, 400).map((row) => {
    const e = {};
    enemyFields.forEach((k, i) => (e[k] = num(row[i])));
    e.k = whole(e.k, 19);
    if (Array.isArray(row[enemyFields.length])) enemyExtras.forEach((k, i) => (e[k] = num(row[enemyFields.length][i])));
    e.elite = whole(e.elite, eliteNames.length - 1);
    return e;
  });
  return g;
}
const sayable = (i) => i < fusions.length || (i >= 100 && i < 100 + families.length * 3) || i >= 256;
// The seats of a room as the server tells them.
function readSeat(p) {
  if (!p || typeof p !== "object" || typeof p.id !== "string") return null;
  return {
    id: p.id.slice(0, 16),
    load: [15, 15, 7, 1, 1, 3, 7].map((top, i) => whole(p.load?.[i], top)),
    pool: typeof p.pool === "string" && /^[0-9a-f]{0,18}$/.test(p.pool) ? p.pool : "",
    pick: whole(p.pick, 1 << 20),
    build: whole(p.build, 1 << 20),
    ready: !!p.ready,
    keys: whole(p.keys, 31),
    x: num(p.x, -1, 480),
    y: num(p.y, -1, 720),
    ult: whole(p.ult, 1e6),
  };
}
const poolText = (set) => [...set].reduce((s, i) => hexSet(s, i), "");
const readPool = (text) => {
  const list = modules.map((_, i) => i).filter((i) => hexHas(text, i));
  return list.length >= 9 ? list : starterModules;
};
