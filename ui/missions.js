"use strict";
stages.push(
  ["비취 밀림", "맨티스", "양팔의 탄막이 닫히기 전에 중앙으로 이동하세요."],
  ["폭풍 함대", "드레드노트", "전함의 양옆 함포를 먼저 파괴하세요."],
  ["낙화 고성", "나비 여왕", "꽃잎 사이로 이동하며 날개가 펼쳐지는 순간을 노리세요."],
  ["황혼 전선", "솔라리스", "양쪽에서 수렴하는 탄막과 예고 광선을 피하세요."],
  ["궤도 조선소", "네메시스", "부포를 먼저 파괴하고 회전하는 탄막의 틈을 찾으세요."],
);
const pad = (n) => String(n).padStart(2, "0");
const calls = [
  "AZURE",
  "RUST",
  "PULSE",
  "RIME",
  "CINDER",
  "JADE",
  "TYPHOON",
  "BLOOM",
  "SUNSET",
  "ORBIT",
];
stages.push(["끝없는 전선", "", "전선은 끝없이 이어지고 갈수록 거세집니다."]);
// The machine every stage brings in. Stage 1 has none, stage 2 its ground guns.
const themes = [0, 5, 11, 12, 13, 14, 15, 16, 17, 18];
const eliteNames = ["", "질주", "철갑", "폭발성", "재생", "보호막", "격노"],
  eliteInks = ["", "#5df0ff", "#ffc14d", "#ff5a3c", "#6dff9a", "#6aa5ff", "#ff4fae"];
const bossHull = (g) => (g.range ? 9000 : (24000 + g.map * 5200) * (g.endless ? 1 + 0.16 * g.tier : 1)),
  midHull = (g) => (6000 + g.map * 1500) * (g.endless ? 1 + 0.16 * g.tier : 1);
function bossEntry(g) {
  g.boss = true;
  let root = enemy(g, 4, 240, -105);
  root.phase = 1;
  root.guard = 64;
  root.soak = 0;
  for (let j of [-1, 1]) {
    let part = enemy(g, 9, 240 + j * 102, -115);
    part.wing = j;
    part.module = 9 + ((g.map + (j + 1) / 2) % 3);
  }
}
function nextPhase(g, e) {
  e.hp = e.max * (e.phase === 1 ? 0.67 : 0.33);
  e.phase++;
  e.guard = 45;
  e.cool = 52;
  e.volley = 0;
  e.stream = null;
  g.bad = [];
  g.lasers = [];
  if (e.phase === 2 && !g.enemies.some((q) => q.k === 9 && q.hp > 0)) g.feats.pods = 1;
  fx(g, "ring", e.x, e.y, "#ffbd32", 195, 35);
  for (let j of [-1, 1]) {
    fx(g, "pop", e.x + j * 53, e.y, "#ff8833", 44, 24);
    let pod = g.enemies.find((q) => q.k === 9 && q.wing === j && q.hp > 0);
    if (pod) pod.module = 9 + ((pod.module - 8) % 3);
  }
  drop(g, e.x, e.y + 40, e.phase === 2 ? 2 : 3);
}

// After the tenth stage every stage can be flown again under a rule of its own.
const remixes = [
  ["제트 기류", "적이 훨씬 빠르게 난다"],
  ["대공 요새", "지상 포대가 쉬지 않고 이어진다"],
  ["자폭 명령", "자폭기가 끝없이 뛰어든다"],
  ["빙판", "기체가 얼음 위처럼 미끄러진다"],
  ["광선 비", "4초마다 하늘에서 광선이 떨어진다"],
  ["칠흑", "모든 적기가 모습을 감춘다"],
  ["철벽", "적 절반이 보호막을 두른다"],
  ["분열 증식", "적이 터지면 작은 기체로 갈라진다"],
  ["조준경", "저격선이 끊임없이 따라온다"],
  ["중력 폭풍", "중력 기뢰가 계속 떠내려온다"],
];
// A remix has the rule of its stage. The endless front collects them: laws is
// one bit for each rule that has joined.
const ruled = (g, k) => (g.endless ? ((g.laws || 0) >> k) & 1 : g.difficulty === 3 && g.map === k);
function newLaw(g) {
  const open = remixes.map((_, i) => i).filter((i) => !ruled(g, i));
  if (!open.length) return;
  const k = open[floor(roll(g) * open.length)];
  g.laws = (g.laws || 0) | (1 << k);
  g.law = k;
  g.lawAt = g.t;
}
function remixTick(g) {
  if (g.t < 200 || g.win) return;
  const p = g.players.filter((q) => q.hp > 0)[floor(g.t / 60) % Math.max(1, g.players.filter((q) => q.hp > 0).length)];
  if (!p) return;
  if (ruled(g, 2) && g.t % 400 === 0)
    for (const j of [-1, 1]) if (g.enemies.length < 24) enemy(g, 11, clamp(p.x + j * 110, 30, 450), -30, 0, 15);
  if (ruled(g, 4) && g.t % 240 === 0 && g.lasers.length < 6) for (const j of [-1, 0, 1]) g.lasers.push({ x: clamp(p.x + j * 130 + 30, 14, 466), a: 0 });
  if (ruled(g, 8) && g.t % 250 === 0 && g.lasers.length < 6) {
    const x = p.x > 240 ? 40 : 440;
    g.lasers.push({ x, y: 10, w: atan2(p.x - x, p.y - 10), a: 0 });
  }
  if (ruled(g, 9) && g.t % 620 === 0 && g.enemies.filter((e) => e.k === 18).length < 2) enemy(g, 18, 90 + roll(g) * 300, -40, 0, 0);
}

// ------------------------------------------------------------- flight plan
// A flight is a list of legs: waves, a choice of module, a fork in the route,
// a mid-boss, the boss. The next wave comes early when the sky is empty.
function planFlight(g) {
  const waves = (tier, o = {}) => ({ k: "waves", tier, ...o }),
    draft = (lucky = 0) => ({ k: "draft", lucky }),
    first = g.map === 0 && g.difficulty < 2;
  if (g.endless) return [];
  if (first)
    return [
      waves(0, { easy: 1 }),
      draft(),
      waves(1),
      draft(),
      waves(2),
      { k: "mid" },
      draft(1),
      waves(3),
      draft(),
      waves(4, { short: 1 }),
      { k: "boss" },
    ];
  return [
    waves(0),
    draft(),
    waves(1, { theme: 1 }),
    draft(),
    waves(2),
    { k: "route" },
    waves(3, { fork: 1 }),
    { k: "draft", fork: 1, lucky: 0 },
    { k: "mid" },
    draft(1),
    waves(4),
    draft(),
    waves(5),
    draft(g.difficulty > 1 ? 1 : 0),
    { k: "boss" },
  ];
}
// The endless front adds one round after another, each on the next map.
function planRound(g) {
  const n = (g.round = (g.round || 0) + 1),
    t = (n - 1) * 3,
    legs = [];
  if (n > 1) legs.push({ k: "move" });
  // Every second round another rule joins and stays.
  if (n > 2 && n % 2) newLaw(g);
  legs.push({ k: "waves", tier: t }, { k: "draft", lucky: 0 }, { k: "waves", tier: t + 1, theme: 1 });
  if (n % 2) legs.push({ k: "route" }, { k: "waves", tier: t + 1, fork: 1 }, { k: "draft", fork: 1, lucky: 0 });
  else legs.push({ k: "draft", lucky: 0 }, { k: "waves", tier: t + 2 });
  legs.push({ k: n % 3 ? "mid" : "boss" }, { k: "draft", lucky: n % 3 ? 1 : 2 });
  return legs;
}
function takeRoute(g, danger) {
  g.danger = danger ? 1 : 0;
  g.fork = danger ? 1 : 2;
  if (danger) g.feats.danger = 1;
  if (danger) return;
  for (const p of g.players)
    if (p.hp > 0) {
      p.hp = Math.min(p.max, p.hp + 1);
      fx(g, "take", p.x, p.y - 20, 3, 1, 46);
    }
}
// How far a flight has come, the part of the current leg included: the line
// above the fight and the page after a defeat show the same.
const stretch = (l) => l.k === "waves" || l.k === "mid" || l.k === "boss";
function legPart(g) {
  const l = g.legs[g.leg],
    t = g.legAt || 0;
  if (!l || !stretch(l)) return 0;
  // Most waves take about fifteen seconds. Whoever is slower still gets on.
  if (l.k === "waves") return t < 900 ? (t / 900) * 0.85 : 0.97 - 0.12 * Math.exp((900 - t) / 500);
  const e = g.enemies.find((e) => e.k === (l.k === "boss" ? 4 : 10));
  return e ? 0.97 * (1 - Math.max(0, e.hp) / e.max) : 0;
}
function flown(g) {
  const from = g.endless ? g.roundAt || 0 : 0;
  let all = 0,
    done = legPart(g);
  g.legs.forEach((l, i) => {
    if (i < from || !stretch(l)) return;
    all++;
    if (i < g.leg) done++;
  });
  return { all, done, part: g.win > 0 && !g.endless ? 1 : done / Math.max(1, all) };
}
function flightPlan(g) {
  if (g.leg >= g.legs.length) {
    if (g.endless) {
      g.roundAt = g.legs.length;
      g.legs.push(...planRound(g));
    }
    else if (!g.legs.length) g.legs = planFlight(g);
    else return;
  }
  const leg = g.legs[g.leg];
  g.legAt = (g.legAt || 0) + 1;
  const next = () => {
      g.leg++;
      g.legAt = 0;
      g.forms = null;
    },
    awake = g.enemies.filter((e) => e.hp > 0 && flying(e) && e.y < 700).length;
  if (leg.k === "move") {
    if (g.legAt === 1) g.nextMap = (g.map + 1) % 10;
    if (g.legAt > 50) {
      g.map = g.nextMap;
      next();
    }
    return;
  }
  if (leg.k === "waves") {
    g.tier = leg.tier;
    if (!g.forms) {
      g.forms = waveList(g, leg);
      g.wait = g.leg ? 34 : 70;
      drop(g, 90 + roll(g) * 300, -12);
    }
    g.wait--;
    if (g.forms.length) {
      if (g.wait <= 0 || (awake <= 1 && g.wait < 64 && g.legAt > 40)) {
        g.forms.shift()(g);
        g.wait = 178 - g.map * 4 - Math.min(40, g.tier * 4) + (leg.easy ? 26 : 0);
      }
      return;
    }
    // A pause only comes once the sky is clear, or after a few seconds.
    if ((awake === 0 && g.wait < 130) || g.wait < -300) {
      if (leg.fork) g.fork = 0;
      if (g.legs[g.leg + 1]?.k !== "draft" && g.legs[g.leg + 1]?.k !== "route") g.danger = 0;
      next();
    }
    return;
  }
  if (leg.k === "draft") {
    if (g.legAt < 26) return;
    const lucky = leg.fork && g.danger ? 2 : leg.lucky;
    g.danger = 0;
    openDraft(g, "module", lucky);
    next();
    return;
  }
  if (leg.k === "route") {
    if (g.legAt < 26) return;
    openDraft(g, "route");
    next();
    return;
  }
  if (leg.k === "mid") {
    if (g.legAt === 40) {
      const e = enemy(g, 10, 240, -80);
      e.soak = 0;
      e.a = 0;
      e.guard = 30;
      g.mid = e.i;
    }
    if (g.legAt > 60 && !g.enemies.some((e) => e.k === 10 && e.hp > 0)) next();
    return;
  }
  if (leg.k === "boss") {
    if (g.legAt === 1) {
      g.warning = true;
      drop(g, 160, -12, 0);
      drop(g, 320, -12, 1);
    }
    if (g.legAt === 170) {
      g.warning = false;
      bossEntry(g);
    }
    if (g.legAt > 200 && g.endless && !g.enemies.some((e) => e.k === 4)) {
      g.boss = false;
      next();
    }
  }
}

// Formations. Each adds a handful of machines above the top edge.
const shapes = {
  wedge(g) {
    for (let i = 0; i < 5; i++) enemy(g, i === 2 && g.tier > 1 ? 1 : 0, 50 + 95 * i, -30 - (2 - Math.abs(i - 2)) * -34, 0, 0);
  },
  stream(g) {
    const s = roll(g) < 0.5 ? 1 : -1;
    for (let i = 0; i < 5; i++) enemy(g, (i + g.map) % 6 === 0 ? 1 : 0, s > 0 ? 44 : 436, -30 - i * 60, 1.36 * s, 1);
  },
  sway(g) {
    for (let i = 0; i < 3; i++) enemy(g, 1, 110 + i * 130, -30 - (i % 2) * 40, 0, 2);
  },
  pair(g) {
    for (let i = 0; i < 2; i++) enemy(g, 2, 140 + i * 200, -40, 0, 4);
  },
  convoy(g) {
    enemy(g, 3, 240, -60, 0, 0);
    for (const i of [-1, 1]) {
      enemy(g, 0, 240 + i * 80, -30, 0, 0);
      enemy(g, 0, 240 + i * 150, -70, 0, 0);
    }
  },
  crossing(g) {
    for (let i = 0; i < 4; i++) enemy(g, 1, i % 2 ? 440 : 40, -20 - i * 36, i % 2 ? -1.85 : 1.85, 6);
  },
  weave(g) {
    for (let i = 0; i < 6; i++) enemy(g, i % 2, 50 + i * 76, -25 - i * 15, 0, 7);
  },
  anvil(g) {
    enemy(g, 3, 240, -46, 0, 8);
    for (let i of [-1, 1]) enemy(g, 2, 240 + i * 127, -90, 0, 8);
  },
  pincer(g) {
    for (let i = 0; i < 4; i++) enemy(g, 1 + (i % 2), i % 2 ? 400 : 80, -24 - i * 44, 0, 9);
  },
  snake(g) {
    const s = roll(g) < 0.5 ? 1 : -1;
    for (let i = 0; i < 7; i++) enemy(g, 0, 240, -20 - i * 34, s, 12);
  },
  wall(g) {
    const gap = floor(roll(g) * 6);
    for (let i = 0; i < 8; i++) if (i !== gap && i !== gap + 1) enemy(g, 0, 40 + i * 57, -30, 0, 0);
    enemy(g, 1, 40 + (gap + 0.5) * 57, -120, 0, 2);
  },
  stairs(g) {
    const s = roll(g) < 0.5 ? 1 : -1;
    for (let i = 0; i < 6; i++) enemy(g, i === 5 ? 1 : 0, 240 + s * (i * 72 - 180), -24 - i * 38, 0, 7);
  },
  lanes(g) {
    for (let i = 0; i < 6; i++) {
      const s = i < 3 ? 1 : -1;
      enemy(g, i % 3 === 1 ? 1 : 0, s > 0 ? -20 - (i % 3) * 52 : 500 + (i % 3) * 52, i < 3 ? 96 : 176, 1.9 * s, 11);
    }
  },
  dive(g) {
    for (let i = 0; i < 4; i++) enemy(g, 1, 150 + i * 60, -20 - i * 30, 0, 13);
  },
  ring(g) {
    enemy(g, 2, 240, -110, 0, 0);
    for (let i = 0; i < 6; i++) {
      const e = enemy(g, 0, 240, -110, 0, 14);
      e.arc = (i * PI) / 3;
    }
  },
  // Ground sites scroll with the terrain.
  site(g) {
    const i = (g.sites = (g.sites || 0) + 1),
      x = g.map === 6 || g.map === 0 ? 240 : i % 2 ? 382 : 98;
    enemy(g, 5 + ((i + g.map) % 4), x, -41);
    if (g.map > 0) enemy(g, 8, x > 240 ? 86 : 391, -100);
    if (g.map === 1 || g.difficulty === 3) enemy(g, i % 2 ? 5 : 7, 240 + (i % 2 ? -60 : 60), -170);
    for (const j of [-1, 1]) enemy(g, 0, 240 + j * 110, -60, 0, 2);
  },
  5(g) {
    shapes.site(g);
  },
  11(g, few) {
    const n = few ? 3 : 4 + Math.min(4, floor(g.tier / 2) + 1);
    for (let i = 0; i < n; i++) enemy(g, 11, 50 + ((i * 163) % 380), -24 - i * 40, 0, 15);
  },
  12(g, few) {
    for (const x of few ? [240] : g.tier > 3 ? [100, 240, 380] : [140, 340]) enemy(g, 12, x, -40, 0, 10).stop = 90 + (x % 60);
    if (!few) shapes.wedge(g);
  },
  13(g, few) {
    for (const x of few ? [240] : g.tier > 3 ? [90, 240, 390] : [130, 350]) enemy(g, 13, x, -40, 0, 10).stop = 96;
    if (!few) for (const j of [-1, 1]) enemy(g, 0, 240 + j * 60, -90, 0, 2);
  },
  14(g, few) {
    const n = few ? 2 : 4;
    for (let i = 0; i < n; i++) enemy(g, 14, n === 2 ? 150 + i * 180 : 75 + i * 110, -30 - (i % 2) * 60, 0, 7);
  },
  15(g, few) {
    enemy(g, 15, 240, -70, 0, 10).stop = 110;
    for (let i = 0; i < (few ? 2 : 5); i++) enemy(g, i % 2 ? 1 : 0, few ? 170 + i * 140 : 80 + i * 80, -30 - (i % 2) * 34, 0, 10).stop = 150 + (i % 2) * 34;
  },
  16(g, few) {
    for (const x of few ? [240] : g.tier > 3 ? [110, 240, 370] : [150, 330]) enemy(g, 16, x, -40 - (x % 50), 0, 2);
  },
  17(g, few) {
    for (const x of few ? [240] : [70, 410]) enemy(g, 17, x, -40, 0, 10).stop = 70;
    if (!few) shapes.sway(g);
  },
  18(g, few) {
    enemy(g, 18, few || g.tier < 4 ? 240 : 130, -50, 0, 0);
    if (!few && g.tier >= 4) enemy(g, 18, 350, -130, 0, 0);
    if (!few) shapes.stream(g);
  },
};
const basics = ["wedge", "stream", "sway", "stairs", "snake", "crossing", "weave", "lanes", "dive", "pair", "pincer", "wall", "convoy", "ring", "anvil"];
function waveList(g, leg) {
  const m = g.map,
    theme = themes[m],
    // Heavier formations join stage by stage and wave by wave.
    open = Math.min(basics.length, 5 + m + leg.tier),
    n = (leg.short ? 5 : leg.easy ? 6 : 8) + (g.difficulty === 3 ? 1 : 0),
    list = [],
    used = [];
  if (leg.theme && theme) list.push((g) => {
    g.tip = m;
    g.tipAt = g.t;
    shapes[theme](g, true);
  });
  while (list.length < n) {
    const x = roll(g),
      late = leg.tier > 1 || g.endless;
    let name;
    // Earlier inventions come back, the stage's own most of all.
    if (theme && (leg.theme || late) && x < (g.difficulty === 3 ? 0.6 : 0.34)) name = theme;
    else if (m > 2 && late && x < 0.55) name = themes[1 + floor(roll(g) * (m - 1))] || "sway";
    else if ((x > 0.86 && !leg.easy) || (ruled(g, 1) && list.length % 2)) name = "site";
    else name = basics[floor(roll(g) * open)];
    // No formation twice in a row, and no invention more than twice a leg.
    if (used.at(-1) === name || (typeof name === "number" && used.filter((q) => q === name).length > 1))
      name = basics[(basics.indexOf(name) + 1 + list.length) % open];
    used.push(name);
    list.push((g) => {
      const from = g.enemies.length;
      shapes[name](g);
      makeElites(g, g.enemies.slice(from));
    });
  }
  // The dangerous road brings one heavy formation more, the safe one drops one.
  if (leg.fork && g.fork === 1)
    list.push((g) => {
      const from = g.enemies.length;
      shapes.anvil(g);
      makeElites(g, g.enemies.slice(from), 3);
    });
  if (leg.fork && g.fork === 2) list.length = 6;
  return list;
}
function makeElites(g, list, sure = 0) {
  const hard = g.difficulty === 3 ? 0.42 : g.endless ? Math.min(0.5, 0.1 + 0.025 * g.tier) : 0.12 + 0.02 * g.map + (g.difficulty > 1 ? 0.08 : 0);
  let n = sure || (g.map >= 4 || g.difficulty === 3 || g.endless || g.danger ? (roll(g) < hard + 0.22 * g.danger ? 1 : 0) : 0);
  const open = list.filter((e) => e.k < 4 || (e.k >= 12 && e.k <= 17)).sort((a, b) => b.max - a.max);
  for (const e of open) {
    if (n-- <= 0) break;
    e.elite = 1 + floor(roll(g) * 6);
    e.max = e.hp = round(e.hp * (e.elite === 2 ? 2.4 : 2));
    e.r = round(e.r * 1.12);
    if (e.elite === 5) e.barrier = e.shell = round(e.max * 0.6);
    if (e.elite === 1) e.v *= 1.4;
  }
  if (ruled(g, 6))
    for (const e of open) if (!e.elite && roll(g) < 0.5) e.barrier = e.shell = round(e.max * 0.55);
}

// ------------------------------------------------------------- enemy fire
function hostile(g, e, a, s, k = 0, off = 0, y = 9) {
  if (g.bad.length >= 236) return;
  s *= [0.73, 1, 1.19, 1.12][g.difficulty] * (g.endless ? Math.min(2, 1 + g.tier * 0.02) : 0.97 + g.tier * 0.02);
  g.bad.push({
    i: ++g.id,
    x: e.x + off,
    y: e.y + y,
    vx: sin(a) * s,
    vy: cos(a) * s,
    r: k === 1 ? 6 : 4,
    k,
    a: 0,
    of: e.k ?? 4,
  });
}
// Boss moves. Every phase strings a few of them together, so each phase looks
// and feels different. A move returns the frames until the next one.
const moves = {
  fan({ fan, a, h }) {
    fan(3 + h, a, 0.18, 2.15 + h * 0.15);
    return 52;
  },
  burst(q) {
    q.e.stream = { left: 4, every: 7, go: (e, i) => q.fire(q.aim(), 3.4 + i * 0.12, 1) };
    return 62;
  },
  ring({ circle, q, h }) {
    circle(12 + h * 2, q * 0.3, 2.4, q % 2);
    return 46;
  },
  twin({ circle, q }) {
    circle(15, q * 0.36, 2.2);
    circle(10, -q * 0.37, 2.7, 2);
    return 62;
  },
  spiral(q) {
    const s = q.q % 2 ? 1 : -1;
    q.e.stream = { left: 26, every: 3, go: (e, i) => [0, PI].forEach((o) => q.fire(o + i * 0.27 * s, 2.3)) };
    return 108;
  },
  bloom(q) {
    q.e.stream = { left: 14, every: 6, go: (e, i) => [0, 2.094, 4.189].forEach((o) => q.fire(o - i * 0.19, 2.1, 1)) };
    return 112;
  },
  gate({ fire, e, g }) {
    // A curtain with one opening, wide enough to fly through at ease.
    const gap = floor(roll(g) * 9) - 4;
    for (let i = -8; i <= 8; i++) if (Math.abs(i - gap) > 1) fire(i * 0.135, 2.5, 0);
    return 58;
  },
  cross({ fan, q }) {
    for (let j of [-1, 1]) fan(2, -j * 0.32 + sin(q) * 0.21, 0.14, 2.6, 0, j * 59);
    return 48;
  },
  converge({ fan }) {
    for (let j of [-1, 1]) fan(3, -j * 0.55, 0.1, 3, 0, j * 112);
    return 50;
  },
  arms({ fan, q }) {
    for (let j of [-1, 1]) fan(2, j * (cos(q * 0.5) * 0.38 - 0.25), 0.12, 2.8, 1, j * 63);
    return 44;
  },
  broadside({ fan, a, q }) {
    for (let j of [-1, 1]) fan(1, j * 0.07, 0.22, 3.4, 1, j * 71);
    if (q % 2 === 0) fan(3, a, 0.11, 2.4);
    return 46;
  },
  petals({ fire, q }) {
    for (let j = 0; j < 25; j++) fire((j * PI * 2) / 25 + q * 0.24, 2 + cos(j * PI * 0.4) * 0.75, j % 2);
    return 56;
  },
  icefan({ fan, a, h }) {
    fan(4 + h, a, 0.21, 2.2, 2);
    return 52;
  },
  icering({ circle, q }) {
    circle(18, q * 0.41, 2.3, 2);
    return 66;
  },
  rain(q) {
    // Falls in columns that leave every third lane open.
    const free = floor(roll(q.g) * 3);
    q.e.stream = {
      left: 6,
      every: 8,
      go: (e, i) => {
        for (let c = 0; c < 9; c++)
          if ((c + free) % 3 !== 0 && (c + i) % 2) hostile(q.g, { x: 30 + c * 52.5, y: 24 }, 0, 2.7, 0);
      },
    };
    return 96;
  },
  columns({ g, e }) {
    for (let j of [-1, 0, 1]) g.lasers.push({ x: clamp(e.x + j * 144, 14, 466), a: 0 });
    return 70;
  },
  sweep({ g, q }) {
    const s = q % 2 ? 1 : -1;
    for (let i = 0; i < 5; i++) g.lasers.push({ x: s > 0 ? 50 + i * 84 : 430 - i * 84, a: -i * 11 });
    return 128;
  },
  slant({ g, e, a }) {
    for (let j of [-0.5, 0, 0.5]) g.lasers.push({ x: e.x, y: e.y + 20, w: a + j, a: 0 });
    return 84;
  },
  summon({ g, e }) {
    const k = themes[g.map] > 8 ? themes[g.map] : 11;
    if (g.enemies.filter((q) => q.k === k).length > 2) return 20;
    for (let j of [-1, 1]) {
      const q = enemy(g, k === 18 && j > 0 ? 11 : k, clamp(e.x + j * 120, 50, 430), 40, 0, k === 11 || k === 18 ? 15 : 7);
      q.y = 44;
      if (k === 15 || k === 13 || k === 17) q.w = 10;
      q.stop = 150;
      if (k === 18) q.w = k === 18 && j > 0 ? 15 : 0;
    }
    return 90;
  },
};
const scripts = [
  [["fan", "fan", "burst"], ["fan", "gate", "burst"], ["spiral", "fan", "gate"]],
  [["cross", "burst"], ["cross", "gate", "cross", "rain"], ["cross", "spiral", "burst"]],
  [["ring", "ring", "burst"], ["ring", "summon", "gate"], ["spiral", "ring", "summon", "bloom"]],
  [["icefan", "burst"], ["icefan", "gate", "icering"], ["bloom", "icefan", "icering"]],
  [["ring", "columns", "burst"], ["columns", "fan", "ring"], ["sweep", "spiral", "columns", "ring"]],
  [["arms", "arms", "burst"], ["arms", "summon", "ring"], ["arms", "bloom", "arms", "spiral"]],
  [["broadside", "broadside", "fan"], ["broadside", "rain", "summon"], ["broadside", "gate", "spiral", "rain"]],
  [["petals", "burst"], ["petals", "summon", "gate"], ["petals", "bloom", "petals", "spiral"]],
  [["converge", "slant"], ["converge", "columns", "burst", "summon"], ["slant", "converge", "spiral", "gate"]],
  [["twin", "burst"], ["twin", "columns", "summon"], ["bloom", "twin", "slant", "spiral"]],
];
// Mid-bosses borrow two moves each, at a gentler pace.
const midScripts = [
  ["fan", "burst"],
  ["cross", "burst"],
  ["ring", "summon"],
  ["icefan", "burst"],
  ["columns", "fan"],
  ["arms", "burst"],
  ["broadside", "ring"],
  ["petals", "burst"],
  ["slant", "fan"],
  ["ring", "gate"],
];
function volley(g, e, a, list, h) {
  const m = g.map,
    q = (e.volley = (e.volley || 0) + 1),
    light = (g.difficulty === 0 ? 0.75 : 1) * (1 + 0.035 * m),
    fire = (angle, s, k = 0, x = 0) => hostile(g, e, angle, s + 0.05 * m, k, x),
    fan = (n, dir, spread, v, k = 0, x = 0) => {
      n = Math.max(1, round(n * light));
      for (let j = -n; j <= n; j++) fire(dir + j * spread, v, k, x);
    },
    circle = (n, dir, v, k = 0) => {
      n = round(n * light);
      for (let j = 0; j < n; j++) fire(dir + (j * 2 * PI) / n, v, k);
    },
    aim = () => {
      const p = g.players.filter((p) => p.hp > 0)[0];
      return p ? atan2(p.x - e.x, p.y - e.y) : 0;
    };
  const rest = moves[list[(q - 1) % list.length]]({ g, e, a, q, h, fire, fan, circle, aim });
  e.cool = rest * (1.12 - h * 0.05 - m * 0.03) * (g.endless ? temper(g) + 0.2 : (1 + calm[g.map]) / 2) * [1.35, 1, 0.9, 0.94][g.difficulty];
}
function foes(g) {
  const alive = g.players.filter((p) => p.hp > 0),
    root = g.enemies.find((e) => e.k === 4),
    veils = g.enemies.filter((e) => e.k === 15 && e.hp > 0 && e.y > 20);
  for (const p of g.players) p.pull = null;
  for (let e of g.enemies) {
    if (e.hp <= 0) continue;
    // Burning.
    if (e.burn > 0) {
      e.burn--;
      if (e.burn % 12 === 0) {
        const p = g.players.find((p) => p.s === e.fire) || g.players[0];
        damage(g, e, e.heat * p.st.burn, p);
        if (e.hp <= 0) continue;
      }
    }
    if (e.mark > 0) e.mark--;
    if (e.firm > 0) e.firm--;
    const slow = e.ice > 0 ? (g.players[0]?.st.slow ?? 0.55) : 1,
      big = e.k === 4 || e.k === 10 || e.k === 9;
    let rate = (e.hold > 0 ? 0 : big ? Math.max(slow, 0.75) : slow) * (g.freeze > 0 ? 0.25 : 1);
    if (g.blizzard > 0) rate *= 0.6;
    if (e.elite === 1) rate *= 1.35;
    if (!big && ruled(g, 0)) rate *= 1.28;
    e.a += rate;
    e.hit = Math.max(0, e.hit - 1);
    e.ice = Math.max(0, e.ice - 1);
    e.hold = Math.max(0, e.hold - 1);
    if (e.soak !== undefined) {
      const flow = e.max / (60 * (e.k === 4 ? 36 : 14));
      e.soak = Math.min(flow * 50, e.soak + flow);
    }
    if (e.elite === 4 && g.t % 30 === 0 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * 0.025);
    e.veil = e.k !== 15 && e.k < 20 && !big && veils.some((v) => near(v, e, 128)) ? 1 : 0;
    const m = g.map;
    move(g, e, rate, root, alive);
    if (e.hp <= 0) continue;
    if (e.stream && !(e.guard > 0)) {
      const s = e.stream;
      s.at = (s.at || 0) + rate;
      while (s.left > 0 && s.at >= s.every) {
        s.at -= s.every;
        s.go(e, s.n || 0);
        s.n = (s.n || 0) + 1;
        s.left--;
      }
      if (s.left <= 0) e.stream = null;
    }
    if (e.k === 7 || e.k === 11 || e.k === 18) continue;
    // Later bosses add aimed shots of their own under the pattern.
    if (e.k === 4 && m > 2 && e.phase > 1 && !(e.guard > 0) && alive.length && (e.side = (e.side ?? 90) - rate) <= 0) {
      const q = alive[floor(e.a) % alive.length],
        b = atan2(q.x - e.x, q.y - e.y);
      for (const j of m > 6 ? [-1, 0, 1] : [-0.5, 0.5]) hostile(g, e, b + j * 0.13, 2.9 + 0.06 * m, 1);
      e.side = (112 - m * 5) * [1.4, 1, 0.85, 0.85][g.difficulty];
    }
    if (e.y < 50 || !alive.length || e.y > 640 || e.guard > 0 || (e.cool -= rate * (e.elite === 6 ? 1.8 : 1)) > 0) continue;
    let p = alive[(e.i + floor(e.a)) % alive.length],
      a = atan2(p.x - e.x, p.y - e.y);
    e.aim = a;
    if (e.k === 4) volley(g, e, a, scripts[m][e.phase - 1], e.phase);
    else if (e.k === 10) {
      volley(g, e, a, midScripts[m], e.hp < e.max * 0.5 ? 2 : 1);
      e.cool *= 1.25;
    } else shootBack(g, e, a, root);
  }
  g.enemies = g.enemies.filter((e) => e.hp > 0 && e.y < 790 && e.x > -190 && e.x < 670);
}
function move(g, e, rate, root, alive) {
  const m = g.map;
  if (e.k === 4) {
    e.guard = Math.max(0, e.guard - 1);
    e.y = Math.min(143 + (e.phase === 3 ? 45 : 19) * sin(e.a * 0.021), e.y + 2.45 * rate);
    e.x = 240 + sin(e.a * (0.009 + e.phase * 0.003)) * ((m === 6 ? 40 : 79) + e.phase * 8);
    return;
  }
  if (e.k === 9) {
    if (!root) {
      e.hp = 0;
      return;
    }
    e.x = root.x + e.wing * (95 + 13 * sin(e.a * 0.031));
    e.y = root.y + 19 * cos(e.a * 0.027) + 12;
    return;
  }
  if (e.k === 10) {
    e.guard = Math.max(0, (e.guard || 0) - 1);
    // Leaves after a while, so nobody is stuck with a weak build.
    if (e.a > 2700) e.y += 3;
    else e.y = Math.min(128 + 16 * sin(e.a * 0.03), e.y + 2.6 * rate);
    e.x = 240 + sin(e.a * 0.012) * 118;
    return;
  }
  if (e.k >= 5 && e.k <= 8) {
    e.y += 1.74;
    if (e.k === 5) e.x = e.x0 + sin(e.a * 0.016) * 33;
    return;
  }
  const pace = { 0: 2.4, 1: 1.99, 2: 1.25, 3: 1.11, 11: 1.5, 12: 1.6, 13: 1.7, 14: 1.7, 15: 1.4, 16: 1.35, 17: 1.8, 18: 1.05, 19: 2.3 }[e.k] + m * 0.06;
  if (e.k === 11) {
    // Drifts in, blinks, locks on, then throws itself along that line.
    if (!e.dash) {
      e.y += pace * rate;
      e.x = e.x0 + sin(e.a * 0.05) * 26;
      if (e.y > 90 && e.a > 46 && alive.length) {
        const p = alive[e.i % alive.length];
        e.dash = 1;
        e.fuse = 0;
        e.aim = atan2(p.x - e.x, p.y - e.y);
      }
    } else {
      e.fuse += rate;
      if (e.fuse < 38) {
        const p = alive[e.i % (alive.length || 1)];
        if (p && e.fuse < 26) e.aim = atan2(p.x - e.x, p.y - e.y);
        e.y -= 0.35 * rate;
      } else {
        const s = Math.min(7.4, 2 + (e.fuse - 38) * 0.35) * [0.8, 1, 1.12, 1.1][g.difficulty] * rate;
        e.x += sin(e.aim) * s;
        e.y += cos(e.aim) * s;
      }
    }
    return;
  }
  if (e.w === 10) {
    // Takes a post, holds it, then moves on.
    if (e.y < e.stop) e.y += pace * 1.5 * rate;
    else if (e.a > 520) e.y += pace * 1.5 * rate;
    else e.x = clamp(e.x0 + sin(e.a * 0.018) * 34, 24, 456);
    return;
  }
  if (e.w === 11) {
    e.x += e.v * rate;
    e.y += sin(e.a * 0.06) * 0.5;
    if ((e.v > 0 && e.x > 505) || (e.v < 0 && e.x < -25)) e.hp = -1;
    return;
  }
  e.y += pace * rate;
  if (e.w === 13) e.y += Math.min(2.6, e.a * 0.02) * rate;
  if (e.w === 12) e.x = 240 + sin(e.a * 0.032 * e.v) * 178;
  else if (e.w === 14) {
    e.arc += 0.035 * rate;
    e.x = 240 + cos(e.arc) * 82;
    e.y += sin(e.arc) * 2.4 * rate;
  } else if (e.w === 7) e.x = e.x0 + sin(e.a * 0.055) * 44;
  else if (e.w === 9) e.x = e.x0 + (e.x0 > 240 ? -1 : 1) * (1 - cos(e.a * 0.027)) * 123;
  else e.x = e.x0 + e.a * e.v + (e.w === 2 ? sin(e.a * 0.04) * 47 : sin(e.a * 0.033) * 18);
  if (e.k === 14 || (ruled(g, 5) && e.k < 4)) {
    // Shows itself shortly before it fires.
    const open = e.cool < 34 || e.y > 470 || e.hit > 0;
    e.cloak = clamp((e.cloak ?? 1) + (open ? -0.06 : 0.03), 0, 1);
  }
  if (e.k === 18)
    for (const p of alive)
      if (near(p, e, 175)) {
        const d = Math.max(20, hypot(p.x - e.x, p.y - e.y));
        p.pull = [((e.x - p.x) / d) * 1.35, ((e.y - p.y) / d) * 1.35];
      }
}
// Weapons start small and grow with every pick, so the enemy starts calm and
// grows too: the way to the boss climbs instead of getting easier.
// Below one a stage fires more often. Set with tools/balance.cjs, so that the
// ten stages rise without a cliff.
const calm = [0.88, 1.24, 0.8, 1.17, 0.62, 0.97, 0.79, 0.86, 0.79, 0.34];
const temper = (g) => (g.endless ? Math.max(0.2, 1.2 - 0.055 * g.tier) : Math.max(g.map > 7 ? 0.3 : 0.42, (1.42 - 0.17 * g.tier) * calm[g.map]));
function shootBack(g, e, a, root) {
  const m = g.map,
    fire = (angle, s, k = 0, x = 0) => hostile(g, e, angle, s + 0.07 * m, k, x);
  const pace = [1.3, 1, 0.9, 0.92][g.difficulty] * temper(g);
  e.cool = (107 - m * 4) * pace;
  // The first waves of a flight fire narrow, so there is room to look around.
  const wide = g.tier > 1 || g.difficulty > 1 ? 1 : 0;
  switch (e.k) {
    case 0:
      fire(a, 2.35);
      break;
    case 1:
      for (let j of [-1, 1]) fire(a + j * 0.095, 2.93);
      break;
    case 2:
      for (let j = -1 - wide; j <= 1 + wide; j++) fire(a + j * 0.25, 2.2);
      break;
    case 3:
    case 6:
      for (let j = 0; j < 10; j++) fire(a + (j * PI) / 5, 2, e.k === 6 ? 2 : 1);
      break;
    case 5:
    case 8:
      for (let j = -wide; j <= wide; j++) fire(a + j * 0.2, 2.33, 1);
      break;
    case 9:
      e.cool = 95 - root.phase * 10;
      if (e.module === 9) fire(a, 3.45, 1);
      if (e.module === 10) for (let j = -1; j <= 1; j++) fire(a + j * 0.22, 2.43);
      if (e.module === 11) for (let j = 0; j < 7; j++) fire(a + (j * PI * 2) / 7, 1.86, 2);
      break;
    case 12:
      for (let j = -1 - wide; j <= 1 + wide; j++) fire(a + j * 0.2, 2.4, 2);
      e.cool = 125 * Math.max(0.8, pace);
      break;
    case 13:
      // The beam falls straight down from where the ship hangs.
      if (g.lasers.length < 8) g.lasers.push({ x: e.x, y: e.y + 22, a: 0 });
      e.cool = 170 * pace;
      break;
    case 14:
      e.stream = { left: 3, every: 7, go: (q, i) => fire(a + (i - 1) * 0.13, 3) };
      e.cool = 130 * pace;
      break;
    case 15:
      e.cool = 150;
      for (let j = 0; j < 8; j++) fire(a + (j * PI) / 4, 1.7);
      break;
    case 16:
      for (let j of [-1, 0, 1]) fire(a + j * 0.4, 2.1, 1);
      break;
    case 17:
      // A thin line shows the shot 0.9 seconds ahead.
      if (g.lasers.length < 8) g.lasers.push({ x: e.x, y: e.y + 18, w: a, a: 0 });
      e.cool = 190 * pace;
      break;
    case 19:
      fire(a, 2.2);
      e.cool = 140;
      break;
  }
}
// What a destroyed machine leaves behind.
function downed(g, e, p, src) {
  if (e.elite) {
    g.elites++;
    drop(g, e.x, e.y);
    if (e.elite === 3) {
      // Blows up in a slow, wide ring.
      for (let j = 0; j < 10; j++) hostile(g, e, (j * PI) / 5 + 0.2, 1.5, 1, 0, 0);
      fx(g, "ring", e.x, e.y, "#ff5a3c", 74, 20);
    }
  }
  g.feats["k" + e.k] = (g.feats["k" + e.k] || 0) + 1;
  if (e.k >= 5 && e.k <= 8) {
    g.ground++;
    fx(g, "wreck", e.x, e.y, "#ff8b26", e.r, 155);
    if (e.k === 7) {
      fx(g, "ring", e.x, e.y, "#ffb850", 148, 28);
      for (let q of g.enemies) if (q !== e && near(e, q, 148)) damage(g, q, 145 + 30 * g.tier, p);
    }
    if (e.k === 6) clearBullets(g, e, 250);
  }
  if (e.k === 16 || (ruled(g, 7) && e.k > 0 && e.k < 4 && g.enemies.length < 30))
    for (let j of e.k === 16 ? [-1, 0, 1] : [-1, 1]) {
      const q = enemy(g, 19, e.x + j * 20, e.y - 6, j * 1.1, 1);
      q.y = e.y;
      q.cool = 60;
    }
  if (e.k === 18) clearBullets(g, e, 190);
  if (e.k === 9) {
    clearBullets(g, e, 155);
    drop(g, e.x, e.y);
    if (g.enemies.every((q) => q.k !== 9 || q.hp <= 0) && g.enemies.some((q) => q.k === 4 && q.phase === 1)) g.feats.pods = 1;
    return;
  }
  if (e.k === 10) {
    g.mids = (g.mids || 0) + 1;
    g.bad = [];
    g.lasers = [];
    for (let i = 0; i < 4; i++) fx(g, "pop", e.x + sin(i * 2) * 40, e.y + cos(i * 2) * 30, "#ff9c35", 50 + i * 8, 24 + i * 5);
    for (const [i, k] of [0, 1, 3].entries()) drop(g, e.x + (i - 1) * 44, e.y, k);
    return;
  }
  if (e.k === 4) {
    for (let q of g.enemies) if (q !== e) q.hp = 0;
    g.finale = [e.x, e.y];
    g.bad = [];
    g.lasers = [];
    g.bosses = (g.bosses || 0) + 1;
    if (!g.endless) g.win = g.t + 150;
    else for (const k of [0, 1, 2, 3]) drop(g, e.x + (k - 1.5) * 40, e.y, k);
    return;
  }
  if (g.kills % 16 === 1) drop(g, e.x, e.y);
}
function revive(g, q) {
  q.hp = Math.max(2, q.hp);
  q.inv = 170;
  q.rescue = 0;
  clearBullets(g, q, 128);
  fx(g, "pulse", q.x, q.y, "#64ffb1", 80, 36);
}
function ultimate(g, p) {
  if (p.u < 100 || p.hp <= 0 || g.win) return;
  let k = p.l[2];
  p.u = 0;
  p.inv = 105;
  p.flash = 58;
  g.bad = [];
  g.lasers = [];
  g.ults = (g.ults || 0) + 1;
  p.ults = (p.ults || 0) + 1;
  fx(g, "ring", p.x, p.y, ults[k][1], 740, 43);
  modUlt(g, p);
  if (k === 0) for (let e of g.enemies) damage(g, e, 900 + 110 * g.tier, p, 3);
  if (k === 1) p.over = 360;
  if (k === 2)
    for (let q of g.players) {
      q.hp = Math.min(q.max, q.hp + 2);
      revive(g, q);
    }
  if (k === 3) p.lance = 180;
  if (k === 4) g.freeze = 360;
  if (k === 5) g.salvos.push({ o: p.s, left: 240 });
  if (k === 6) for (let q of g.players) q.reflect = 480;
  if (k === 7) p.eclipse = 300;
  g.link = g.link.filter((q) => q.s !== p.s);
  g.link.push({ s: p.s, t: g.t });
  if (g.link.length >= 2) {
    g.unison = g.link.length;
    g.chorus = 104;
    for (let q of g.players) if (q.hp) q.inv = 165;
    for (let e of g.enemies) damage(g, e, g.unison === 4 ? 3600 : 580 * g.unison, p, 3);
    if (g.unison === 4)
      for (let q of g.players) {
        revive(g, q);
        q.over = Math.max(q.over, 250);
      }
  }
}
function systems(g) {
  lateEffects(g);
  remixTick(g);
  if (g.blizzard > 0) {
    g.blizzard--;
    for (const e of g.enemies) e.ice = Math.max(e.ice, 2);
  }
  g.link = g.link.filter((q) => g.t - q.t < 240);
  if (g.chorus) g.chorus--;
  if (g.freeze) {
    g.freeze--;
    if (g.t % 30 === 0) for (let e of g.enemies) damage(g, e, 24 + 6 * g.tier, g.players[0], 3);
  }
  if (g.win && g.t % 8 === 1 && g.win - g.t > 64)
    fx(g, "pop", g.finale[0] + sin(g.t) * 84, g.finale[1] + cos(g.t * 2) * 61, "#ff9c35", 69, 33);
  for (let q of g.players) {
    if (!q.hp) {
      let pilot = g.players.find((p) => p.hp > 0 && near(p, q, 65));
      if (pilot) q.rescue += pilot.l[5] === 3 ? 2 : 1;
      else q.rescue = Math.max(0, q.rescue - 0.25);
      if (q.rescue >= 90) revive(g, q);
      continue;
    }
    if (q.reflect) {
      q.reflect--;
      for (let b of g.bad)
        if (!b.dead && near(q, b, 62)) {
          b.dead = true;
          bullet(g, q, b.x, b.y, 0, 10, 36, 2, { hom: 1, gen: 1 });
          fx(g, "spark", b.x, b.y, "#ffdd43", 19, 14);
        }
    }
    if (q.lance) {
      q.lance--;
      for (let b of g.bad) if (b.y < q.y && Math.abs(q.x - b.x) < 48) b.dead = true;
      if (g.t % 4 === 0)
        for (let e of g.enemies)
          if (e.y < q.y && Math.abs(e.x - q.x) < e.r + 48) damage(g, e, 50 + 7 * g.tier, q, 3);
    }
    if (q.eclipse) {
      q.eclipse--;
      const center = { x: 240, y: 235 };
      for (let b of g.bad) if (near(b, center, 188)) b.dead = true;
      if (g.t % 8 === 0)
        for (let e of g.enemies) if (near(e, center, e.r + 201)) damage(g, e, 36 + 6 * g.tier, q, 3);
    }
  }
  for (let s of g.salvos) {
    let p = g.players.find((q) => q.s === s.o) || g.players[0];
    if (--s.left % 20 === 0) {
      let e = target(g, p, true);
      if (!e) continue;
      fx(g, "pop", e.x, e.y, "#ff713a", 84, 27);
      fx(g, "ring", e.x, e.y, "#ffd759", 108, 24);
      for (let q of g.enemies) if (near(e, q, 108 + q.r)) damage(g, q, 140 + 22 * g.tier, p, 3);
    }
  }
  g.salvos = g.salvos.filter((s) => s.left > 0);
}
