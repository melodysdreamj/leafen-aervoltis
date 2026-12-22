"use strict";
// The pilot's career. Only facts are stored: flights, wins, medals, what was
// discovered and which blueprints were chosen. Everything that is open follows
// from those facts, so two devices can always be joined without losing any.
const CAREER = 1;
const REMIX = 3;
const starters = { guns: [0, 1, 2], subs: [0, 1, 2], ults: [0], ships: [0] };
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
// Special things and the feat that opens each: [kind, index, count, how many, text]
const specials = [
  ["ships", 1, "stages", 2, "스테이지 {n}까지 이기기"],
  ["ships", 3, "rank", 12, "파일럿 등급 {n}"],
  ["ships", 2, "medals", 9, "메달 {n}개"],
  ["guns", 12, "ground", 60, "지상 시설 {n}곳 파괴"],
  ["guns", 14, "fusions", 12, "융합 {n}가지 발견"],
  ["subs", 10, "mids", 15, "중간 보스 {n}기 격파"],
  ["subs", 5, "grazes", 900, "적탄 {n}번 스치기"],
  ["ults", 6, "bosses", 25, "보스 {n}기 격파"],
  ["ults", 7, "stages", 10, "스테이지 {n}까지 이기기"],
  ["modules", 71, "grazes", 400, "적탄 {n}번 스치기"],
  ["modules", 62, "medals", 6, "메달 {n}개"],
  ["modules", 34, "elites", 40, "정예기 {n}기 격추"],
  ["modules", 52, "kills", 2500, "적 {n}기 격추"],
  ["modules", 44, "bosses", 12, "보스 {n}기 격파"],
  ["modules", 17, "sets", 8, "묶음 효과 {n}가지 발견"],
  ["paints", 1, "medals", 3, "메달 {n}개"],
  ["paints", 2, "pairs", 10, "공명 {n}가지 발견"],
  ["paints", 3, "skill", 5, "실력 메달 {n}개"],
  ["paints", 4, "fusions", 30, "융합 {n}가지 발견"],
  ["paints", 5, "aces", 5, "에이스로 스테이지 {n}개 이기기"],
  ["paints", 6, "remixes", 5, "변주 {n}개 이기기"],
  ["paints", 7, "medals", 30, "메달 {n}개"],
];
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
// Simple modules first. One joins the pool with every rank.
const moduleOrder = [
  64, 12, 1, 27, 47, 38, 21, 48, 11, 57, 32, 49, 4, 13, 67, 24, 40, 56, 14, 29, 2, 41, 58, 51, 19, 5, 20, 23, 6, 15, 50, 31,
  42, 59, 68, 33, 60, 69, 7, 16, 25, 35, 43, 61, 53, 70, 26, 8,
];
const rankCost = (n) => (n === 0 ? 60 : Math.min(700, 120 + 14 * n));
const milestones = {
  pairs: [5, 10, 20, 35, 50, 75, 100, 150, 200, 256],
  fusions: [5, 10, 20, 30, 45, 60],
  sets: [3, 8, 16, 24],
};
const milestoneXP = 150,
  medalXP = 45;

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
  xp: 0,
  n: 0,
  k: 0,
  loss: 0,
  w: Array(10).fill(0),
  m: Array(10).fill(0),
  e: [0, 0],
  b: [0, 0, 0],
  kg: Array(16).fill(0),
  ks: Array(16).fill(0),
  p: "",
  f: "",
  t: "",
  c: counters.map(() => 0),
  l: [0, 0, 0, 0, 0, 0, 0],
  o: {},
});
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
  d.xp = int(raw.xp, 1e7);
  d.n = int(raw.n, 1e6);
  d.k = int(raw.k, 1e6);
  d.loss = int(raw.loss, 99);
  d.w = list(raw.w, d.w, 15);
  d.m = list(raw.m, d.m, 15);
  d.e = list(raw.e, d.e, 999999999);
  d.b = list(raw.b, d.b, 65535);
  d.kg = list(raw.kg, d.kg, 9999);
  d.ks = list(raw.ks, d.ks, 9999);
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
  return d;
}
// Joins two careers that grew apart from the same base: mine from this device,
// theirs from the server. What both earned since then is added up, what was
// opened or discovered on either side stays. Choices such as the loadout, the
// language or the sound are mine where I changed them, and theirs elsewhere.
function joinCareers(base, mine, theirs) {
  const d = structuredClone(mine),
    sum = (a, b, c) => Math.max(b, c, c + Math.max(0, b - a));
  for (const k of ["xp", "n", "k"]) d[k] = sum(base[k], mine[k], theirs[k]);
  for (const k of ["kg", "ks", "c"]) d[k] = mine[k].map((v, i) => sum(base[k][i], v, theirs[k][i]));
  for (const k of ["w", "m", "b"]) d[k] = mine[k].map((v, i) => v | theirs[k][i]);
  d.e = mine.e.map((v, i) => Math.max(v, theirs.e[i]));
  for (const k of ["p", "f", "t"]) d[k] = hexOr(mine[k], theirs[k]);
  if (mine.loss === base.loss) d.loss = theirs.loss;
  if (mine.l.join() === base.l.join()) d.l = theirs.l;
  for (const k of ["lang", "mute", "help", "stage", "level"])
    if (mine.o[k] === base.o[k]) {
      if (theirs.o[k] === undefined) delete d.o[k];
      else d.o[k] = theirs.o[k];
    }
  return readCareer(d);
}

// --------------------------------------------------------- what follows from it
function rankOf(xp) {
  let n = 0;
  while (n < 60 && xp >= rankCost(n)) xp -= rankCost(n++);
  return { rank: n, have: xp, need: rankCost(n) };
}
const blueprintPool = (() => {
  const taken = (kind) => new Set([...starters[kind], ...specials.filter((q) => q[0] === kind).map((q) => q[1])]);
  // Plain weapons come before the ones that need some practice.
  const order = {
    guns: [6, 5, 4, 7, 3, 11, 9, 13, 8, 15, 10],
    subs: [9, 3, 7, 13, 6, 4, 14, 15, 12, 8, 11],
    ults: [2, 4, 1, 5, 3],
  };
  for (const kind in order) order[kind] = order[kind].filter((i) => !taken(kind).has(i));
  return order;
})();
const kinds = ["guns", "subs", "ults"];
function view(d) {
  const stagesWon = d.w.filter(Boolean).length,
    medals = d.m.reduce((n, v) => n + bits(v & 7), 0),
    count = {
      pairs: hexCount(d.p),
      fusions: hexCount(d.f),
      sets: hexCount(d.t),
      medals,
      skill: d.m.filter((v) => v & 4).length,
      aces: d.w.filter((v) => v & 4).length,
      remixes: d.w.filter((v) => v & 8).length,
    };
  // Stages are counted in order: how far the front has moved.
  count.stages = d.w.findIndex((v) => !v);
  if (count.stages < 0) count.stages = 10;
  counters.forEach((k, i) => (count[k] = d.c[i]));
  let xp = d.xp + medals * medalXP;
  for (const k in milestones) xp += milestones[k].filter((n) => count[k] >= n).length * milestoneXP;
  const rank = rankOf(xp);
  count.rank = rank.rank;
  const own = {
    guns: new Set(starters.guns),
    subs: new Set(starters.subs),
    ults: new Set(starters.ults),
    ships: new Set(starters.ships),
    paints: new Set([0]),
    modules: new Set([...starterModules, ...moduleOrder.slice(0, rank.rank)]),
  };
  kinds.forEach((kind, i) => {
    for (const j of blueprintPool[kind]) if ((d.b[i] >> j) & 1) own[kind].add(j);
  });
  for (const [kind, i, what, n] of specials) if (count[what] >= n) own[kind].add(i);
  // One blueprint for each first win of a stage, one for its ace win, one for
  // its remix, and one with every third rank. The ten stages and the ranks
  // together bring them all, without an ace win or a remix.
  const earned =
      stagesWon + count.aces + count.remixes + floor(rank.rank / 3),
    chosen = kinds.reduce((n, kind, i) => n + blueprintPool[kind].filter((j) => (d.b[i] >> j) & 1).length, 0),
    whole = kinds.reduce((n, kind) => n + blueprintPool[kind].length, 0);
  return {
    ...rank,
    xp,
    count,
    own,
    stagesWon,
    picks: Math.max(0, Math.min(earned, whole) - chosen),
    chosen,
    wide: own.guns.size + own.subs.size + own.ults.size + own.ships.size,
  };
}
const stageOpen = (d, i) => (i === ENDLESS ? d.w[9] > 0 : i === 0 || d.w[i - 1] > 0 || d.w[i] > 0),
  levelOpen = (d, i, n) => (i === ENDLESS ? n === 1 : n < 2 || (n === 2 ? (d.w[i] & 6) > 0 : d.w[9] > 0));
// The second specialisation of a weapon opens after a few flights with it.
const PRACTICE = 3,
  branchOpen = (d, tab, k) => (tab ? d.ks : d.kg)[k] >= PRACTICE;
// Three blueprints to choose from: always the same three until one is taken.
function blueprints(d) {
  const left = kinds.map((kind, i) => blueprintPool[kind].filter((j) => !((d.b[i] >> j) & 1)).map((j) => [kind, j])),
    turn = view(d).chosen,
    cards = [];
  // One main weapon, one support weapon, and in turn an ultimate or another.
  const plan = turn % 2 ? [2, 0, 1] : [0, 1, turn % 4 ? 1 : 0];
  for (const i of plan) if (left[i].length) cards.push(left[i].splice(cards.length && i !== plan[0] && left[i].length > 2 ? turn % 2 : 0, 1)[0]);
  for (const rest of left) while (cards.length < 3 && rest.length) cards.push(rest.shift());
  return cards;
}
function takeBlueprint(d, kind, j) {
  if (!view(d).picks || !blueprints(d).some((q) => q[0] === kind && q[1] === j)) return d;
  const n = structuredClone(d);
  n.b[kinds.indexOf(kind)] |= 1 << j;
  return n;
}
// A loadout only holds what is open. Anything else falls back to a starter.
function fitLoadout(d, l) {
  const { own } = view(d),
    q = [...l];
  while (q.length < 7) q.push(0);
  if (!own.guns.has(q[0])) q[0] = 0;
  if (!own.subs.has(q[1])) q[1] = 0;
  if (!own.ults.has(q[2])) q[2] = 0;
  if (!own.ships.has(q[5])) q[5] = 0;
  if (!own.paints.has(q[6])) q[6] = 0;
  if (q[3] && !branchOpen(d, 0, q[0])) q[3] = 0;
  if (q[4] && !branchOpen(d, 1, q[1])) q[4] = 0;
  return q;
}

// What may take off: an open stage at an open difficulty.
const mayFly = (d, i, n) => stageOpen(d, i) && levelOpen(d, i, n);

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
    pairs: g.players.filter((q) => q.sounded).map((q) => pairOf(q.l)),
    fusions: [...new Set(g.players.flatMap((q) => q.made || []))],
    sets: [...new Set(g.players.flatMap((q) => (q.sets || []).flatMap((v, f) => Array.from({ length: v }, (_, j) => f * 3 + j))))],
    gun: p.l[0],
    sub: p.l[1],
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
function earnings(r) {
  // Leaving at once is not a flight.
  if (r.time < 60 * 12) return 0;
  const scale = [0.85, 1, 1.3, 1.45][r.difficulty];
  const base = (r.map === ENDLESS ? 85 : 95) * r.way + 12 * r.mids + 20 * r.bosses + (r.win ? 40 + 3 * r.map : 0);
  return Math.max(20, round(base * scale));
}
// Adds a flight to a career. Answers the new career and what was gained.
function settle(d, r) {
  const n = structuredClone(d),
    xp = earnings(r);
  if (!xp) return { career: n, xp: 0, medals: 0, news: [] };
  n.xp += xp;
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
  n.kg[r.gun]++;
  n.ks[r.sub]++;
  for (const i of r.pairs) n.p = hexSet(n.p, i);
  for (const i of r.fusions) n.f = hexSet(n.f, i);
  for (const i of r.sets) n.t = hexSet(n.t, i);
  return { career: n, xp, medals: n.m[r.map] & ~(d.m[r.map] || 0), news: newsOf(d, n) };
}
// Everything that opened between two careers, in the order it is shown.
function newsOf(a, b) {
  const x = view(a),
    y = view(b),
    news = [];
  for (let i = 1; i < 10; i++) if (!stageOpen(a, i) && stageOpen(b, i)) news.push(["stage", i]);
  if (!stageOpen(a, ENDLESS) && stageOpen(b, ENDLESS)) news.push(["stage", ENDLESS], ["remix", 0]);
  for (const kind of ["ships", "guns", "subs", "ults", "paints", "modules"])
    for (const i of y.own[kind]) if (!x.own[kind].has(i)) news.push([kind, i]);
  a.kg.forEach((n, i) => n < PRACTICE && b.kg[i] >= PRACTICE && news.push(["branchA", i]));
  a.ks.forEach((n, i) => n < PRACTICE && b.ks[i] >= PRACTICE && news.push(["branchB", i]));
  return news;
}
// The nearest things to look forward to, closest first.
function goals(d, amount = 3) {
  const v = view(d),
    list = specials
      .filter(([kind, i]) => !v.own[kind].has(i))
      .map(([kind, i, what, n, text]) => ({ kind, i, what, n, text, have: v.count[what], at: v.count[what] / n }));
  if (v.rank < 60)
    list.push({ kind: "rank", i: v.rank + 1, what: "xp", n: v.need, have: v.have, text: "파일럿 등급 {n}", at: v.have / v.need + 0.01 });
  return list.sort((a, b) => b.at - a.at).slice(0, amount);
}
const nextStage = (d) => {
  const i = d.w.findIndex((v) => !v);
  return i < 0 ? ENDLESS : i;
};
