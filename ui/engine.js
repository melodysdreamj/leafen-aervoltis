"use strict";
const $ = (s) => document.getElementById(s),
  clamp = (v, a, b) => Math.max(a, Math.min(v, b)),
  { sin, cos, PI, hypot, round, floor, atan2 } = Math;
const colors = ["#ff6553", "#49cbff", "#52ffad", "#ffd840"];
const stages = [
  ["청람 군도", "블루 만타", "편대 사이로 파고들어 부채꼴 탄막을 피하세요."],
  ["적철 협곡", "아이언 클로", "협곡 양옆에서 날아오는 교차 사격에 주의하세요."],
  ["네온 시티", "팬텀 노바", "회전 탄막의 빈틈을 따라 천천히 움직이세요."],
  ["백야 해협", "프로스트 아크", "빙결탄이 멈췄다가 다시 가속합니다."],
  ["화산 요새", "헬리오스", "붉은 조준선이 켜지면 광선 사정권을 벗어나세요."],
];
const guns = [
  [
    "플레어",
    "#ff783e",
    "부채꼴로 퍼지는 속사탄. 근접하면 여러 발이 동시에 명중합니다.",
    "광각 산탄",
    "좌우에 탄환을 한 발씩 추가",
    "집속 포화",
    "폭을 절반으로 좁히고 위력 +25%",
  ],
  [
    "랜서",
    "#42daff",
    "초고속 레일 캐논. 일렬로 선 적을 관통합니다.",
    "쌍열 가속기",
    "평행 관통탄 한 줄 추가",
    "장갑 분쇄",
    "중형기와 보스에 피해 +75%",
  ],
  [
    "스팅어",
    "#b6ff58",
    "가까운 적을 향해 꺾이는 추적 로켓을 연사합니다.",
    "군집 사냥",
    "여러 적에게 2발 추가 분배",
    "참수 작전",
    "체력이 가장 높은 적에 위력 +55%",
  ],
  [
    "헤일로",
    "#f49bff",
    "크게 휘어지며 교차하는 플라스마 쌍탄입니다.",
    "이중 나선",
    "추가 나선 한 쌍 발사",
    "위상 전이",
    "모든 적을 관통하고 위력 +20%",
  ],
  [
    "썬더볼트",
    "#9b9bff",
    "전격탄이 주변 적에게 연쇄 피해를 줍니다.",
    "연쇄 방전",
    "연쇄 범위와 대상 수 2배",
    "고전압",
    "직접 타격 피해 +65%",
  ],
  [
    "메테오",
    "#ffbb42",
    "느리지만 폭발 반경이 큰 중형 로켓입니다.",
    "충격파",
    "폭발 반경 2배",
    "소이 탄두",
    "폭발 지점에 화염 지대 생성",
  ],
  [
    "레이저",
    "#41fff0",
    "좁은 궤도의 고밀도 에너지 빔을 끊임없이 쏩니다.",
    "삼각 편대",
    "양옆에 보조 광선 추가",
    "융해 코어",
    "적을 꿰뚫고 위력 +40%",
  ],
  [
    "리코셰",
    "#7df0c8",
    "화면 가장자리에서 튕기는 고속 펄스탄입니다.",
    "반사 증폭",
    "반사 뒤 피해 3배",
    "핀볼",
    "적에게 맞으면 다른 적에게 한 번 도약",
  ],
];
const subs = [
  [
    "와스프",
    "#ffda47",
    "양쪽 포드가 유도 미사일을 발사합니다.",
    "벌떼",
    "발사마다 2발 추가",
    "사냥꾼",
    "가장 강한 적을 추적하고 위력 +60%",
  ],
  [
    "발키리",
    "#ff8a58",
    "중거리에서 여러 파편으로 분열하는 집속탄입니다.",
    "산개",
    "파편 6발 추가",
    "점착 폭탄",
    "각 파편에 범위 피해 부여",
  ],
  [
    "가디언",
    "#58eaff",
    "기체 주위를 공전하며 적탄을 막는 방어 위성입니다.",
    "궤도 확장",
    "위성 2개 추가",
    "역습",
    "방어 시 반격 유도탄 발사",
  ],
  [
    "폴라리스",
    "#88b8ff",
    "냉각 유도탄으로 적의 움직임과 공격을 늦춥니다.",
    "혹한",
    "폭발 범위와 둔화 지속 시간 2배",
    "파쇄",
    "둔화된 적에게 모든 피해 +40%",
  ],
  [
    "아비터",
    "#f099ff",
    "비행 방향에 관계없이 적을 조준하는 저격 포드입니다.",
    "더블 탭",
    "저격탄 한 발 추가",
    "사형 선고",
    "체력이 절반 이하인 적에 피해 2.5배",
  ],
  [
    "블랙홀",
    "#b883ff",
    "기체 앞에 중력장을 만들어 적탄을 지웁니다.",
    "사건의 지평",
    "흡수 반경 +60%",
    "에너지 변환",
    "흡수한 적탄으로 궁극기 충전",
  ],
  [
    "사이드와인더",
    "#63ffad",
    "좌우 후방에서 접근하는 적을 막는 측면 사격입니다.",
    "후방 경계",
    "뒤쪽으로 4발 추가",
    "부메랑",
    "측면탄이 전방으로 꺾여 추적",
  ],
  [
    "인페르노",
    "#ff6758",
    "직진하는 탄두가 경로에 화염 지대를 남깁니다.",
    "융단 폭격",
    "평행 폭격 한 줄 추가",
    "플라스마",
    "화염 지속 시간과 반경 증가",
  ],
];
const ults = [
  ["솔라 버스트", "#ffb92d", "전장의 적탄을 소거하고 모든 적에게 큰 피해를 줍니다."],
  ["오버드라이브", "#37edff", "6초간 무적이 되며 모든 무기를 최고 레벨과 2배 연사로 가동합니다."],
  ["피닉스", "#6dffab", "아군 전체의 내구도를 2 회복합니다. 격추된 동료도 다시 출격합니다."],
];
const arsenal = [guns, subs, ults],
  labels = ["주무기", "보조무기", "궁극기"];
// Main weapon, support weapon, ultimate, two specialisations, fighter, paint.
let loadout = [0, 0, 0, 0, 0, 0, 0],
  stage = 0,
  level = 1;
const difficulties = ["입문", "표준", "에이스", "변주"];
const ENDLESS = 10;

// Everything random in a flight comes from its own seed, so a flight can be
// replayed and tested.
function roll(g) {
  let a = (g.seed = (g.seed + 0x6d2b79f5) | 0);
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
const pickOne = (g, list) => list[floor(roll(g) * list.length)];

function world(map, range = false, seed = 1) {
  return {
    map: map % 10,
    endless: map === ENDLESS,
    range,
    seed: seed | 0,
    difficulty: range ? 1 : level,
    link: [],
    salvos: [],
    late: [],
    ground: 0,
    grazes: 0,
    elites: 0,
    peak: 0,
    t: 0,
    id: 0,
    score: 0,
    kills: 0,
    players: [],
    enemies: [],
    shots: [],
    bad: [],
    drops: [],
    fx: [],
    lasers: [],
    combo: 0,
    until: 0,
    boss: false,
    win: 0,
    end: 0,
    // Flight plan, see missions.js.
    leg: 0,
    legs: [],
    tier: 0,
    draft: null,
    drafts: 0,
    danger: 0,
    feats: {},
  };
}
function pilot(s, l) {
  const ship = ships[l[5]],
    hull = ship[5];
  const p = {
    s,
    l: [...l],
    x: 240,
    y: 596,
    hp: hull,
    max: hull,
    rescue: 0,
    m: 1,
    b: 1,
    u: 55,
    inv: 115,
    over: 0,
    fire: 0,
    sub: 0,
    frags: 0,
    ult: 0,
    slow: false,
    pick: 0,
    guard: 0,
    res: 0,
    rest: 0,
    // Modules carried, tuning cards, and what follows from them.
    mods: [],
    tune: [0, 0, 0, 0],
    fuse: [],
    clocks: {},
    counts: {},
    hurt: 0,
    rage: 0,
    dance: 0,
    pool: null,
    reroll: 1,
  };
  refit(p);
  return p;
}
function near(a, b, r) {
  return (
    Math.abs(a.x - b.x) < r &&
    Math.abs(a.y - b.y) < r &&
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r
  );
}
function fx(g, k, x, y, c, r = 20, d = 21, x2 = 0, y2 = 0) {
  if (g.fx.length < 90 || k === "take" || k === "say" || r > 620) g.fx.push({ i: ++g.id, k, x, y, c, r, d, a: 0, x2, y2 });
}
// 0-3 fighters, 4 boss, 5-8 ground sites, 9 boss pod, 10 mid-boss, 11 suicide
// drone, 12 frost, 13 beam, 14 stealth, 15 shield carrier, 16 splitter,
// 17 sniper, 18 gravity mine, 19 splitter pod.
const bodies = {
  hp: [17, 32, 88, 145, 0, 230, 120, 90, 185, 620, 0, 24, 74, 96, 58, 150, 96, 66, 130, 20],
  r: [15, 18, 26, 29, 69, 37, 26, 31, 26, 25, 48, 15, 21, 25, 22, 28, 27, 19, 27, 11],
  score: [100, 170, 340, 510, 12000, 750, 410, 350, 510, 1500, 4000, 180, 300, 420, 330, 560, 380, 360, 480, 90],
};
const flying = (e) => e.k < 5 || e.k >= 9,
  armoured = (e) => e.k >= 2 && e.k !== 11 && e.k !== 19 && e.k !== 14;
function enemy(g, k, x, y, v = 0, w = 0) {
  const crew = 1 + 0.62 * Math.max(0, g.players.length - 1),
    scale = [0.78, 1, 1.24, 1.42][g.difficulty] * crew,
    // Weapons grow during a flight, and so do the machines that come later.
    late = g.tier || 0,
    tier = 1 + 0.4 * late + (g.endless ? 0.06 + 0.002 * late : 0.18) * late * late;
  let hp;
  if (k === 4) hp = bossHull(g) * scale;
  else if (k === 10) hp = midHull(g) * scale;
  else hp = bodies.hp[k] * (1.12 + 0.13 * g.map) * tier * scale;
  hp = Math.max(1, round(hp));
  const e = {
    i: ++g.id,
    k,
    x,
    y,
    x0: x,
    v,
    w,
    r: bodies.r[k],
    hp,
    max: hp,
    a: 0,
    cool: 32 + ((g.id * 17) % 42),
    hit: 0,
    ice: 0,
    burn: 0,
    hold: 0,
    elite: 0,
  };
  g.enemies.push(e);
  return e;
}
const hidden = (e) => e.cloak > 0.5;
function target(g, b, strong = false, skip = 0, offset = 0) {
  let best = null,
    dist = 1e9;
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.y < 44 || e.i === skip || hidden(e)) continue;
    let d = strong ? -e.hp : (e.x - b.x) ** 2 + (e.y - b.y) ** 2 + (e.y > b.y ? 48000 : 0);
    if (d < dist) {
      best = e;
      dist = d;
    }
  }
  if (offset && best) {
    let a = g.enemies.filter((e) => e.hp > 0 && e.y >= 44 && !hidden(e));
    return a[(a.indexOf(best) + offset) % a.length] || best;
  }
  return best;
}
// Shots born from an effect carry gen and never start another effect.
function bullet(g, p, x, y, a, s, d, k, opt = {}) {
  let b = { i: ++g.id, o: p.s, x, y, vx: sin(a) * s, vy: -cos(a) * s, d, k, a: 0, r: 4, ...opt };
  if (g.shots.length < (b.gen ? 210 : 300)) g.shots.push(b);
  return b;
}
function shoot(g, p) {
  let [k, h, , ma, sa] = p.l,
    m = power(p),
    l = support(p),
    st = p.st,
    x = p.x,
    y = p.y - 23;
  const A = m >= 4 && !ma,
    B = m >= 4 && ma,
    C = l >= 4 && !sa,
    D = l >= 4 && sa,
    f = (a, s, d, o = {}, dx = 0) => {
      const b = bullet(g, p, x + dx, y, a, s, d * (1 + 0.104 * (m - 1)), k, o);
      if (st.guided && !b.hom && !b.wave && !b.back) b.lean = st.guided;
      if (st.ghost && !b.pierce && !b.split) b.pass = 1;
      if (st.needle && !b.pierce && !b.split && (p.needle = (p.needle || 0) + 1) % 4 === 0) b.pass = (b.pass || 0) + 1;
      return b;
    };
  if (--p.fire <= 0) {
    const pace = st.rate * (p.haste > 0 ? 1.3 : 1);
    p.fire = [8, 10, 15, 8, 10, 20, 3, 11, 5, 11, 15, 4, 20, 13, 12, 6][k];
    // Fractions are carried over, so even +5 % is felt on fast weapons.
    p.fire = p.fire / pace + (p.left || 0);
    p.left = p.fire - floor(p.fire);
    p.fire = Math.max(2, floor(p.fire));
    p.volley = (p.volley || 0) + 1;
    if (m === 10) evolved(g, p, f, k, p.volley);
    if (k >= 8) advanced(g, p, k, m, A, B, f, p.volley);
    if (p.over) p.fire = Math.ceil(p.fire / 2);
    if (st.twin && p.volley % 4 === 0) p.fire = Math.min(p.fire, 2);
    if (k === 0) {
      let n = 1 + floor(m / 4) + Number(A);
      for (let i = -n; i <= n; i++) f(i * (B ? 0.052 : 0.105), 11, B ? 8 : 6.4);
    }
    if (k === 1) {
      let n = 1 + Number(m >= 3) + Number(A);
      for (let i = 0; i < n; i++) f(0, 16, 16.5, { pierce: 1, armor: B }, (i - (n - 1) / 2) * 13);
    }
    if (k === 2) {
      let n = 2 + floor(m / 4) + 2 * A;
      for (let i = 0; i < n; i++)
        f((i - (n - 1) / 2) * 0.29, 8, B ? 18 : 11.8, {
          hom: 1,
          strong: B,
          offset: A ? i : 0,
          rocket: 1,
        });
    }
    if (k === 3) {
      for (let j of [-1, 1])
        for (let i = 0; i < (A ? 2 : 1); i++)
          f(0, 10, (B ? 14 : 12.5) + m * 1.4, { wave: j, phase: (i * PI) / 2, pierce: B }, j * 10);
    }
    if (k === 4) f(0, 13, (B ? 28 : 18) + m * 2.2, { chain: A ? 4 : 2, r: 8 });
    if (k === 5) f(0, 8, 42 + 4.8 * m, { rocket: 1, boom: A ? 150 : 75, burn: B, r: 9 });
    if (k === 6) {
      f(0, 19, (B ? 8 : 6) + 0.7 * m, { pierce: B, r: 6 });
      if (A) for (let i of [-1, 1]) f(i * 0.052, 19, 2.7, {}, i * 18);
    }
    if (k === 7) {
      for (let i of [-1, 0, 1]) f(i * 0.84, 12, 10 + m * 0.9, { bounce: A ? 3 : 1, jump: B });
    }
  }
  if (st.solo || --p.sub > 0) return;
  p.sub = round(
    ([62, 79, 56, 93, 68, 235, 44, 106, 70, 57, 94, 43, 145, 74, 53, 88][h] *
      (1 - 0.038 * l) *
      (p.l[5] === 2 ? 0.75 : 1) *
      (p.over ? 0.5 : 1)) /
      st.subRate,
  );
  for (let j of [-1, 1]) {
    let dx = x + j * 27,
      dy = y + 22,
      sub = (a, s, d, o = {}) =>
        bullet(g, p, dx, dy, a, s, d * (1 + 0.17 * l), h + 16, {
          rocket: 1,
          ...o,
          ...(l === 10
            ? [
                { boom: 47 },
                { guide: 1 },
                {},
                { burn: 1 },
                { chain: 2 },
                { life: 188 },
                { pierce: true },
                { boom: 53 },
              ][h]
            : {}),
        });
    if (h >= 8) extras(g, p, h, l, C, D, sub, j, dx, dy);
    if (h === 0) {
      sub(j * 0.68, 7, D ? 24 : 15, { hom: 1, strong: D });
      if (C) sub(j * 1.13, 6, 15, { hom: 1, offset: 1 });
    }
    if (h === 1) sub(j * 0.24, 7, 12.5, { split: C ? 11 : 5, blast: D });
    if (h === 3) sub(j * 0.48, 8, 12, { hom: 1, ice: C ? 200 : 100, boom: C ? 115 : 58 });
    if (h === 4) {
      let e = target(g, { x: dx, y: dy }, false, 0, j === 1 ? 1 : 0);
      if (e) {
        let a = atan2(e.x - dx, dy - e.y);
        sub(a, 14, 23, { execute: D, pierce: 1 });
        if (C) sub(a + 0.038, 14, 23, { pierce: 1 });
      }
    }
    if (h === 5 && j === 1)
      sub(0, 5, 3, { zone: 1, r: (C ? 58 : 36) + l * 1.8, absorb: D, life: 54 + l * 4 });
    if (h === 6)
      for (let a of [1.25, 1.94, ...(C ? [2.4, 2.85] : [])])
        sub(j * a, 9, 19, D ? { hom: 2 } : { lean: 0.07 });
    if (h === 7 && (j < 0 || C)) sub(0, 8, 17, { trail: D ? 2 : 1, pierce: 1 });
  }
}
function satellites(g, p, fn) {
  if (p.l[1] !== 2 || p.st?.solo) return;
  let l = support(p),
    n = 2 + (l === 10 ? 2 : 0) + (l >= 4 && !p.l[4] ? 2 : 0);
  for (let i = 0; i < n; i++) {
    let a = g.t * 0.067 + (i * PI * 2) / n;
    fn({ x: p.x + cos(a) * 49, y: p.y + sin(a) * 49, r: 7 + l * 0.8 });
  }
}
// Sources of damage: 0 main weapon, 1 support weapon, 2 effect, 3 ultimate.
function damage(g, e, d, p, src = 2) {
  if (e.hp <= 0 || e.y < 32 || e.guard > 0 || g.win) return;
  d *= dealt(g, p, e, src);
  if (e.k === 4 && g.enemies.some((q) => q.k === 9 && q.hp > 0)) d *= 0.47;
  if (e.veil) d *= 0.35;
  if (e.elite === 2) d *= 0.62;
  if (e.barrier > 0) {
    // An elite's shield has to be shot away first.
    e.barrier -= d;
    e.hit = 4;
    if (e.barrier <= 0) fx(g, "ring", e.x, e.y, "#7fd0ff", e.r * 2.4, 16);
    return;
  }
  // Large machines take only so much per second. Strong builds still win much
  // faster, but every phase gets its scene.
  if (e.soak !== undefined) {
    const room = Math.min(d, Math.max(0, e.soak));
    e.soak = Math.max(0, e.soak - d);
    d = room + (d - room) * 0.22;
  }
  e.hp -= d;
  e.hit = 4;
  if (e.k === 4 && e.phase < 3 && e.hp <= e.max * (e.phase === 1 ? 0.67 : 0.33)) {
    nextPhase(g, e);
    return;
  }
  if (e.hp > 0 && d >= 12 && g.t % 3 === 0 && g.fx.length < 36)
    fx(g, "spark", e.x, e.y + e.r * 0.5, "#fff1b7", 16, 8);
  if (e.hp > 0) return;
  fx(g, "pop", e.x, e.y, "#ff8c23", e.r * 1.65, 25);
  if (g.range) return;
  p.frags++;
  g.kills++;
  g.combo = Math.min(199, g.combo + 1);
  g.until = g.t + 150;
  g.score += round(
    [0.8, 1, 1.6, 2][g.difficulty] *
      bodies.score[e.k] *
      (e.elite ? 3 : 1) *
      (1 + Math.min(12, floor(g.combo / 10)) * 0.25),
  );
  g.peak = Math.max(g.peak, g.combo);
  downed(g, e, p, src);
  modKill(g, p, e, src);
}
const supplies = [0, 1, 2, 0, 1, 0, 1, 3, 0, 1, 2, 0, 1, 0, 1];
function drop(g, x, y, k = -1) {
  if (k < 0) {
    k = supplies[(g.supply = (g.supply || 0) + 1) % supplies.length];
    // Weapon levels keep pace with the flight: the tenth comes near the boss.
    const way = g.endless ? Math.min(1, g.leg / 15) : g.leg / Math.max(1, g.legs.length - 1),
      have = Math.max(...g.players.map((p) => p.m + p.b)),
      lead = have - (3 + 17 * way);
    if (k < 2 && (have >= 20 || lead > 0.5)) {
      if (g.supply % 2) return;
      k = 2;
    } else if (lead < -2.5) k = +(Math.min(...g.players.map((p) => p.m)) > Math.min(...g.players.map((p) => p.b)));
    if (k < 2 && g.players.every((p) => (k ? p.b : p.m) >= 10)) k = 1 - k;
  }
  g.drops.push({ x: clamp(x, 24, 456), y, k, i: ++g.id });
}
function blast(g, b, p) {
  if (b.boom) boom(g, p, b.x, b.y, b.boom, b.d * 0.48, { ice: b.ice, color: tintOf(b.k), src: b.gen ? 2 : +(b.k >= 16) });
  if (b.burn || b.trail)
    bullet(g, p, b.x, b.y, 0, 0, b.burn ? 5 : 2, b.k, {
      zone: 2,
      r: b.trail === 2 ? 47 : 31,
      life: b.trail === 2 ? 68 : 42,
      gen: 1,
    });
  if (b.split)
    for (let i = 0; i < b.split; i++)
      bullet(
        g,
        p,
        b.x,
        b.y,
        (i - (b.split - 1) / 2) * (b.k === 13 ? 0.085 : 0.21),
        9,
        b.d * 0.64,
        b.k,
        {
          boom: b.blast ? 39 : 0,
          hom: b.guide ? 1 : 0,
          pierce: b.shard === 1,
          bounce: b.shard === 2 ? 1 : 0,
          gen: b.gen || 0,
          bit: 1,
        },
      );
}
const tintOf = (k) => (k < 32 ? arsenal[+(k >= 16)][k % 16][1] : extraInk[k - 32]);
const extraInk = ["#9fe8ff", "#7dffe1", "#ff8a3c", "#ffe9b0", "#ffb35c", "#b9d4ff", "#ff9d5c", "#ff6a35"];
function stepShots(g) {
  for (let b of g.shots) {
    const p = g.players.find((p) => p.s === b.o);
    if (!p) {
      b.dead = 1;
      continue;
    }
    b.a++;
    if (b.wait > 0) {
      b.wait--;
      b.a--;
      continue;
    }
    if (b.fuse) {
      if (b.a >= b.fuse) {
        b.dead = 1;
        boom(g, p, b.x, b.y, b.boom, b.d, { ice: b.ice, burn: b.burn, heavy: 1 });
      }
      continue;
    }
    if (b.back && b.a === 32) {
      b.vy *= -1;
      b.vx *= -1;
      b.hits = [];
    }
    if ((b.hom && (b.hom === 1 || b.a > 11)) || b.lean) {
      let e = target(g, b, b.strong, b.skip || 0, b.offset);
      if (e) {
        let a = atan2(b.vx, -b.vy),
          diff = atan2(e.x - b.x, b.y - e.y) - a,
          s = b.hom ? 9 : hypot(b.vx, b.vy),
          turn = b.hom ? 0.21 : b.lean;
        diff = atan2(sin(diff), cos(diff));
        // Leaning shots only follow what is still ahead of them.
        if (b.hom || Math.abs(diff) < 1) {
          a += clamp(diff, -turn, turn);
          b.vx = s * sin(a);
          b.vy = -s * cos(a);
        }
      }
    }
    if (b.wave) b.vx = b.wave * 5.5 * cos(b.a * 0.155 + b.phase);
    if (b.zone === 1 && !b.roam && b.a === 31) b.vy = 0;
    b.x += b.vx;
    b.y += b.vy;
    if (b.bounce && (b.x < 0 || b.x > 480)) {
      b.vx *= -1;
      b.d *= b.bounce;
      b.turned = 1;
    }
    if (b.trail && b.a % 8 === 0) blast(g, { ...b, boom: 0 }, p);
    if (b.split && b.a >= (b.delay || 25)) {
      blast(g, b, p);
      b.dead = 1;
      continue;
    }
    if (b.zone === 1 || b.zone === 3)
      for (let a of g.bad)
        if (!a.dead && near(a, b, b.r)) {
          a.dead = 1;
          if (b.absorb) charge(p, 3);
        }
    // A small black hole drags light machines towards its centre.
    if (b.zone === 3)
      for (let e of g.enemies)
        if (e.hp > 0 && flying(e) && e.k !== 4 && e.k !== 9 && e.k !== 10 && near(e, b, b.r * 1.7)) {
          e.x += (b.x - e.x) * 0.035;
          e.x0 += (b.x - e.x) * 0.035;
          e.y += (b.y - e.y) * 0.03;
        }
    if (!b.zone || b.a % 6 === 0)
      for (let e of g.enemies) {
        if (e.y < 32 || e.hp <= 0 || !near(b, e, e.r + b.r) || b.hits?.includes(e.i)) continue;
        if (b.ice) chill(g, p, e, b.ice);
        const src = b.gen ? 2 : +(b.k >= 16);
        if (!b.zone && !b.gen) {
          struck(g, p, e, b);
          if (e.hp > 0 && g.fx.length < 38 && b.i % 3 === 0)
            fx(g, "spark", b.x, b.y, tintOf(b.k), b.rocket ? 23 : 14, 7);
        }
        if ((b.zone === 2 && b.k !== 21) || b.kindle) kindle(g, p, e, b.kindle ? 120 : 40);
        damage(
          g,
          e,
          b.d *
            (b.armor && armoured(e) ? 1.75 : 1) *
            (b.execute && e.hp <= e.max * 0.5 ? 2.5 : 1) *
            (b.hom ? p.st.homing : 1),
          p,
          src,
        );
        if (b.zone) continue;
        if (b.chain) arcs(g, p, e, b.chain, b.d * 0.7, src, b.chain * 72);
        if (b.jump) {
          let o = target(g, e, false, e.i);
          if (o) {
            fx(g, "arc", e.x, e.y, "#7df0c8", 1, 9, o.x, o.y);
            damage(g, o, b.d, p, src);
          }
        }
        if (b.spawn && p.st.queen && roll(g) < 0.25) missiles(g, p, 1, b.d, { x: b.x, y: b.y });
        if (b.pierce || b.pass > 0) {
          if (b.boom) blast(g, b, p);
          if (!b.pierce) b.pass--;
          (b.hits ??= []).push(e.i);
          continue;
        }
        blast(g, b, p);
        if (b.hom && p.st.again && !b.skip && target(g, b, false, e.i)) {
          // Turns round and hunts the next one, once.
          b.skip = e.i;
          b.hits = [e.i];
          b.offset = 0;
          b.d *= 0.7;
          b.a = Math.min(b.a, 40);
          break;
        }
        b.dead = 1;
        break;
      }
  }
  g.shots = g.shots.filter((b) => {
    if (b.dead) return false;
    if (b.a >= (b.life || 126)) return false;
    return b.y > -35 && b.y < 770 && b.x > -38 && b.x < 518;
  });
}

// Bullets, lasers and collisions cost one hull point, unless something helps.
function wound(g, p) {
  if (p.inv || p.over || g.win) return;
  if (g.slip) return;
  if (p.st.slip && !(p.clocks.slip > g.t)) {
    // Time slip: the hit never lands and the world holds its breath.
    p.clocks.slip = g.t + 720;
    g.freeze = Math.max(g.freeze || 0, 100);
    p.inv = 80;
    fx(g, "pulse", p.x, p.y, "#c9a7ff", 120, 40);
    return;
  }
  if (p.guard > 0) {
    p.guard--;
    p.inv = 70;
    fx(g, "ring", p.x, p.y, "#7fc4ff", 62, 18);
    clearBullets(g, p, 74, false);
    modHurt(g, p, true);
    return;
  }
  p.hp--;
  p.rescue = 0;
  p.inv = round([145, 112, 88, 88][g.difficulty] * p.st.mercy);
  p.dance = 0;
  g.hits = (g.hits || 0) + 1;
  p.hits = (p.hits || 0) + 1;
  if (g.boss) p.bossHits = (p.bossHits || 0) + 1;
  g.combo = floor(g.combo / 2);
  fx(g, "pop", p.x, p.y, "#ff6345", 35);
  for (let b of g.bad) if (near(p, b, 80)) b.dead = true;
  if (p.hp <= 0 && p.st.phoenix && !p.reborn) {
    p.reborn = 1;
    p.hp = 2;
    p.inv = 200;
    g.bad = [];
    fx(g, "pulse", p.x, p.y, "#ff8a3c", 150, 44);
    boom(g, p, p.x, p.y, 230, 160, { burn: 1, heavy: 1 });
  }
  modHurt(g, p, false);
}

function step(g, controls) {
  if (g.end) return;
  if (g.draft) {
    stepDraft(g, controls);
    return;
  }
  g.t++;
  g.work = 0;
  if (g.combo && g.t > g.until) g.combo = 0;
  if (g.win && g.t >= g.win) {
    g.end = 1;
    return;
  }
  systems(g);
  if (!g.win) flightPlan(g);
  if (g.draft) return;
  for (let p of g.players) {
    let c = controls[p.s] || {},
      k = c.keys || 0;
    if (p.hp <= 0) continue;
    let dx = !!(k & 2) - !!(k & 1),
      dy = !!(k & 8) - !!(k & 4);
    if (c.x >= 0) {
      dx = c.x - p.x;
      dy = c.y - p.y;
    }
    // On the ice remix the ship keeps sliding.
    if (ruled(g, 3)) {
      const n = Math.min(1, ships[p.l[5]][6] / (hypot(dx, dy) || 1));
      p.slide = [(p.slide?.[0] || 0) * 0.93 + dx * n * 0.07, (p.slide?.[1] || 0) * 0.93 + dy * n * 0.07];
      dx = p.slide[0] * 1.08;
      dy = p.slide[1] * 1.08;
      if (hypot(dx, dy) < 0.05) dx = dy = 0;
    }
    p.slow = !!(k & 16);
    let cruise = ships[p.l[5]][6] * p.st.speed;
    let speed = Math.min(1, (p.slow ? 2.2 : cruise) / (hypot(dx, dy) || 1));
    if (ruled(g, 3)) speed = 1;
    else if (c.x < 0 || c.x == null) speed = (p.slow ? 2.2 : cruise) / Math.max(1, hypot(dx, dy));
    p.x = clamp(p.x + dx * speed + (p.pull?.[0] || 0), 21, 459);
    p.y = clamp(p.y + dy * speed + (p.pull?.[1] || 0), 54, 684);
    p.moving = Math.abs(dx * speed) + Math.abs(dy * speed) > 1;
    p.bank = clamp(dx * speed * 0.03, -0.16, 0.16);
    p.inv = Math.max(0, p.inv - 1);
    p.over = Math.max(0, p.over - 1);
    charge(p, g.difficulty === 0 ? 0.062 : 0.042);
    if (p.flash) p.flash--;
    if (c.ult !== undefined && c.ult !== p.ult) {
      p.ult = c.ult;
      ultimate(g, p);
    }
    if (!g.win) {
      shoot(g, p);
      modTick(g, p);
    }
  }
  if (!g.win) foes(g);
  stepShots(g);
  const chilly = g.players.filter((p) => p.hp > 0 && p.st.frostAir);
  for (let a of g.bad) {
    a.a++;
    let v = g.freeze > 0 ? 0.25 : a.k === 2 ? (a.a < 54 ? 1 : a.a < 95 ? 0 : 1.6) : 1;
    for (const p of chilly) if (near(a, p, 105)) v *= 0.5;
    if (a.slow > 0) {
      a.slow--;
      v *= 0.45;
    }
    a.x += a.vx * v;
    a.y += a.vy * v;
  }
  for (let z of g.lasers) z.a++;
  g.lasers = g.lasers.filter((z) => z.a < 86);
  for (let p of g.players) {
    if (!p.hp) continue;
    satellites(g, p, (b) => {
      for (let a of g.bad)
        if (!a.dead && near(a, b, b.r + a.r)) {
          a.dead = true;
          fx(g, "ring", b.x, b.y, "#59eeff", 17, 8);
          if (p.b >= 4 && p.l[4]) bullet(g, p, b.x, b.y, 0, 9, 22, 18, { hom: 1 });
        }
      if (g.t % 8 === 0)
        for (let e of g.enemies)
          if (near(e, b, e.r + b.r)) {
            struck(g, p, e, b);
            damage(g, e, 6 + p.b * 2, p, 1);
          }
    });
    const reach = 23 * p.st.graze;
    for (let a of g.bad)
      if (!a.dead && !a.grazed && !p.inv && near(a, p, reach) && !near(a, p, 11)) {
        a.grazed = 1;
        charge(p, p.l[5] === 1 ? 2.4 : 1.2);
        g.grazes++;
        p.grazes = (p.grazes || 0) + 1;
        g.score += 40;
        fx(g, "spark", a.x, a.y, "#72e4ff", 11, 10);
        modGraze(g, p, a);
      }
    if (
      !p.inv &&
      !p.over &&
      !g.win &&
      (g.bad.some((b) => !b.dead && near(b, p, b.r + 5)) ||
        g.enemies.some((e) => e.hp > 0 && flying(e) && !hidden(e) && near(e, p, e.r * 0.8 + 4)) ||
        g.lasers.some((z) => z.a > 55 && laserHits(z, p)))
    ) {
      // What it was, for the balance tools.
      const beam = g.lasers.some((z) => z.a > 55 && laserHits(z, p)),
        shot = g.bad.find((b) => !b.dead && near(b, p, b.r + 5));
      p.hurtBy = beam ? "beam" : shot ? "shot of " + shot.of : "crash with " + g.enemies.find((e) => e.hp > 0 && flying(e) && !hidden(e) && near(e, p, e.r * 0.8 + 4))?.k;
      if (beam) p.burnt = 1;
      wound(g, p);
    }
  }
  if (!g.win && !g.players.some((p) => p.hp > 0)) g.end = -1;
  g.bad = g.bad.filter((a) => !a.dead && a.y < 750 && a.y > -50 && a.x > -20 && a.x < 500);
  for (let d of g.drops) {
    d.y += 1.6;
    d.x += sin((g.t + d.i) * 0.056) * 0.62;
    let q = g.players
      .filter((p) => p.hp > 0)
      .sort((a, b) => hypot(a.x - d.x, a.y - d.y) - hypot(b.x - d.x, b.y - d.y))[0];
    if (!q) continue;
    if (near(q, d, 93 * q.st.magnet)) {
      d.x += (q.x - d.x) * 0.11;
      d.y += (q.y - d.y) * 0.11;
    }
    if (near(q, d, 27)) {
      for (let p of g.players) {
        if (d.k === 0) p.m = Math.min(p.m + 1, 10);
        if (d.k === 1) p.b = Math.min(p.b + 1, 10);
        if (d.k === 2) charge(p, 26);
        if (d.k === 3 && p.hp > 0) p.hp = Math.min(p.max, p.hp + 1);
      }
      g.taken = (g.taken || 0) + 1;
      fx(g, "take", d.x, d.y, d.k, 1, 46, d.k === 0 ? q.m : d.k === 1 ? q.b : 0);
      g.score += 250;
      d.y = 900;
      modPickup(g, q);
    }
  }
  g.drops = g.drops.filter((d) => d.y < 750);
  g.fx = g.fx.filter((f) => ++f.a < f.d);
}
// A laser is a full column, or a slanted line with a start and a direction.
function laserHits(z, p) {
  if (z.w === undefined) return Math.abs(z.x - p.x) < 15 && p.y > (z.y || 0);
  const dx = p.x - z.x,
    dy = p.y - z.y,
    along = dx * sin(z.w) + dy * cos(z.w);
  return along > 0 && Math.abs(dx * cos(z.w) - dy * sin(z.w)) < 13;
}
