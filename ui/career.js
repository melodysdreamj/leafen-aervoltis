"use strict";
// The pilot's career: flights, wins, medals and what was discovered. It is a
// record and nothing more. Every fighter, weapon, module, paint, stage and
// difficulty is open from the first start, whatever stands in it.
const CAREER = 1;
// Stage medals: [what is counted, how much, text]. The first is about the
// stage, the second about skill.
const feats = [
  [["peak", 40, "연속 격추 {n}"], ["clean", 0, "보스에게 한 대도 맞지 않기"]],
  [["ground", 10, "지상 시설 {n}곳 파괴"], ["hits", 2, "{n}번까지만 맞고 이기기"]],
  [["k11", 12, "자폭기 {n}기 격추"], ["clean", 0, "보스에게 한 대도 맞지 않기"]],
  [["pods", 1, "보스 부포 둘을 먼저 파괴"], ["grazes", 60, "적탄 {n}번 스치기"]],
  [["burnt", 0, "광선에 한 번도 닿지 않기"], ["peak", 90, "연속 격추 {n}"]],
  [["k14", 12, "은신기 {n}기 격추"], ["clean", 0, "보스에게 한 대도 맞지 않기"]],
  [["danger", 1, "위험한 항로를 골라 이기기"], ["hits", 2, "{n}번까지만 맞고 이기기"]],
  [["k16", 10, "분열기 {n}기 격추"], ["grazes", 120, "적탄 {n}번 스치기"]],
  [["elites", 8, "정예기 {n}기 격추"], ["peak", 120, "연속 격추 {n}"]],
  [["fused", 3, "한 번의 출격에서 융합 {n}개 만들기"], ["hits", 1, "{n}번까지만 맞고 이기기"]],
];
const least = new Set(["clean", "hits", "burnt"]);
const paints = [
  ["기본 도색", ""],
  ["새벽", "#ff9ac2"],
  ["심해", "#4f8dff"],
  ["황금", "#ffd35a"],
  ["비취", "#4ff0b4"],
  ["진홍", "#ff4d5e"],
  ["보랏빛 밤", "#b57bff"],
  ["백금", "#f2f6ff"],
];

// -------------------------------------------------------------- bit strings
const HEX = "0123456789abcdef";
const hexHas = (s, i) => ((HEX.indexOf(s[i >> 2] || "0") >> (i & 3)) & 1) === 1;
function hexSet(s, i) {
  const a = s.padEnd((i >> 2) + 1, "0").split("");
  a[i >> 2] = HEX[HEX.indexOf(a[i >> 2]) | (1 << (i & 3))];
  return a.join("");
}
function hexOr(a, b) {
  let s = "";
  for (let i = 0; i < Math.max(a.length, b.length); i++) s += HEX[HEX.indexOf(a[i] || "0") | HEX.indexOf(b[i] || "0")];
  return s;
}
const bits = (n) => {
  let c = 0;
  for (; n; n &= n - 1) c++;
  return c;
};
const hexCount = (s) => [...s].reduce((n, c) => n + bits(HEX.indexOf(c)), 0);

// -------------------------------------------------------------- the document
const counters = ["kills", "ground", "elites", "mids", "bosses", "grazes", "rings", "ults"];
const fresh = () => ({
  v: CAREER,
  n: 0,
  k: 0,
  loss: 0,
  w: Array(10).fill(0),
  m: Array(10).fill(0),
  e: [0, 0],
  p: "",
  f: "",
  t: "",
  c: counters.map(() => 0),
  l: [0, 0, 0, 0, 0, 0, 0],
  o: {},
});
// Experience, blueprints and flights with each weapon counted while there were
// things to unlock. Nobody reads them any more. They stay in the document as
// they were, so that no old save loses anything.
const bygone = ["xp", "b", "kg", "ks"];
const counted = (v) => [v].flat().length <= 16 && [v].flat().every((n) => Number.isInteger(n) && n >= 0);
// Takes only what is well formed. Answers null when it is not a career at all.
function readCareer(raw) {
  if (!raw || typeof raw !== "object" || raw.v !== CAREER) return null;
  const d = fresh(),
    int = (v, max) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0),
    list = (v, like, max) => like.map((_, i) => int(Array.isArray(v) ? v[i] : 0, max)),
    hex = (v, digits, last) => {
      if (typeof v !== "string" || !/^[0-9a-f]*$/.test(v)) return "0".repeat(digits);
      const s = v.slice(0, digits).padEnd(digits, "0");
      return s.slice(0, -1) + HEX[HEX.indexOf(s.at(-1)) & last];
    };
  d.n = int(raw.n, 1e6);
  d.k = int(raw.k, 1e6);
  d.loss = int(raw.loss, 99);
  d.w = list(raw.w, d.w, 15);
  d.m = list(raw.m, d.m, 15);
  d.e = list(raw.e, d.e, 999999999);
  d.p = hex(raw.p, 64, 15);
  d.f = hex(raw.f, 15, 15);
  d.t = hex(raw.t, 6, 15);
  d.c = list(raw.c, d.c, 1e8);
  const top = [15, 15, 7, 1, 1, 3, 7];
  d.l = top.map((max, i) => int(Array.isArray(raw.l) ? raw.l[i] : 0, max));
  const o = raw.o && typeof raw.o === "object" ? raw.o : {};
  if (typeof o.lang === "string" && /^[A-Za-z-]{2,12}$/.test(o.lang)) d.o.lang = o.lang;
  if (o.mute === 1) d.o.mute = 1;
  if (o.help === 1) d.o.help = 1;
  if (Number.isInteger(o.stage) && o.stage >= 0 && o.stage <= 10) d.o.stage = o.stage;
  if (Number.isInteger(o.level) && o.level >= 0 && o.level <= 3) d.o.level = o.level;
  for (const k of bygone) if (counted(raw[k])) d[k] = raw[k];
  return d;
}
// Joins two careers that grew apart from the same base: mine from this device,
// theirs from the server. What both did since then is added up, what was won
// or discovered on either side stays. Choices such as the loadout, the
// language or the sound are mine where I changed them, and theirs elsewhere.
function joinCareers(base, mine, theirs) {
  const d = structuredClone(mine),
    sum = (a, b, c) => Math.max(b, c, c + Math.max(0, b - a));
  for (const k of ["n", "k"]) d[k] = sum(base[k], mine[k], theirs[k]);
  d.c = mine.c.map((v, i) => sum(base.c[i], v, theirs.c[i]));
  for (const k of ["w", "m"]) d[k] = mine[k].map((v, i) => v | theirs[k][i]);
  d.e = mine.e.map((v, i) => Math.max(v, theirs.e[i]));
  for (const k of ["p", "f", "t"]) d[k] = hexOr(mine[k], theirs[k]);
  if (mine.loss === base.loss) d.loss = theirs.loss;
  if (mine.l.join() === base.l.join()) d.l = theirs.l;
  for (const k of ["lang", "mute", "help", "stage", "level"])
    if (mine.o[k] === base.o[k]) {
      if (theirs.o[k] === undefined) delete d.o[k];
      else d.o[k] = theirs.o[k];
    }
  for (const k of bygone) if (theirs[k] !== undefined) d[k] = theirs[k];
  return readCareer(d);
}

// How much of the book is filled.
const countOf = (d) => ({
  pairs: hexCount(d.p),
  fusions: hexCount(d.f),
  sets: hexCount(d.t),
  medals: d.m.reduce((n, v) => n + bits(v & 7), 0),
});
// The first stage that was not won yet, and the endless front after the last.
const nextStage = (d) => {
  const i = d.w.findIndex((v) => !v);
  return i < 0 ? ENDLESS : i;
};
// What a new flight suggests: the mission flown last while it is not won yet.
const suggested = (d) => (d.w[d.o.stage] === 0 ? d.o.stage : nextStage(d));

// --------------------------------------------------------------- one flight
// What the flight says about one pilot, small enough to travel in a frame.
function reportOf(g, s) {
  const p = g.players.find((q) => q.s === s);
  if (!p) return null;
  return {
    map: g.endless ? ENDLESS : g.map,
    difficulty: g.difficulty,
    // The flight counts from the moment the boss falls.
    win: g.end > 0 || g.win > 0,
    time: g.t,
    way: g.endless ? g.leg / 6 : flown(g).part,
    round: g.round || 0,
    score: g.score,
    kills: g.kills,
    ground: g.ground,
    elites: g.elites,
    mids: g.mids || 0,
    bosses: g.bosses || 0,
    grazes: p.grazes || 0,
    peak: g.peak,
    rings: p.rings || 0,
    ults: p.ults || 0,
    hits: p.hits || 0,
    clean: p.bossHits || 0,
    burnt: p.burnt || 0,
    pods: g.feats.pods || 0,
    danger: g.feats.danger || 0,
    k11: g.feats.k11 || 0,
    k14: g.feats.k14 || 0,
    k16: g.feats.k16 || 0,
    fused: (p.made || []).length,
    // Discoveries are shared: whatever anyone in the squadron made counts.
    pairs: [...new Set(g.players.filter((q) => q.sounded).map((q) => pairOf(q.l)))],
    fusions: [...new Set(g.players.flatMap((q) => q.made || []))],
    sets: [...new Set(g.players.flatMap((q) => (q.sets || []).flatMap((v, f) => Array.from({ length: v }, (_, j) => f * 3 + j))))],
  };
}
function medalsOf(r) {
  if (!r.win || r.map === ENDLESS) return 0;
  let m = 1;
  feats[r.map].forEach(([what, n], i) => {
    if (least.has(what) ? r[what] <= n : r[what] >= n) m |= 2 << i;
  });
  return m;
}
// Adds a flight to a career. Answers the new career, whether the flight counts
// and which medals are new. Leaving at once is not a flight.
function settle(d, r) {
  const n = structuredClone(d);
  if (r.time < 60 * 12) return { career: n, counts: false, medals: 0 };
  n.n++;
  if (r.map !== ENDLESS) {
    if (r.win) {
      n.k++;
      n.loss = 0;
      n.w[r.map] |= 1 << r.difficulty;
      n.m[r.map] |= medalsOf(r);
    } else n.loss = Math.min(99, n.loss + 1);
  } else {
    n.e = [Math.max(n.e[0], r.round), Math.max(n.e[1], r.score)];
  }
  counters.forEach((k, i) => (n.c[i] += k === "kills" ? r.kills : r[k] || 0));
  for (const i of r.pairs) n.p = hexSet(n.p, i);
  for (const i of r.fusions) n.f = hexSet(n.f, i);
  for (const i of r.sets) n.t = hexSet(n.t, i);
  return { career: n, counts: true, medals: n.m[r.map] & ~(d.m[r.map] || 0) };
}
