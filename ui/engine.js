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
    "#ff668c",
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
let loadout = [0, 0, 0, 0, 0, 0],
  stage = 0,
  level = 1;
const difficulties = ["입문", "표준", "에이스"];
function world(map, range = false) {
  return {
    map,
    range,
    difficulty: range ? 1 : level,
    link: [],
    salvos: [],
    ground: 0,
    grazes: 0,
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
    combo: 0,
    until: 0,
    boss: false,
    win: 0,
    end: 0,
  };
}
function pilot(s, l) {
  return {
    s,
    l: [...l],
    x: 240,
    y: 596,
    hp: ships[l[5]][5],
    max: ships[l[5]][5],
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
  };
}
function near(a, b, r) {
  return (
    Math.abs(a.x - b.x) < r &&
    Math.abs(a.y - b.y) < r &&
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r
  );
}
function fx(g, k, x, y, c, r = 20, d = 21, x2 = 0, y2 = 0) {
  g.fx.push({ i: ++g.id, k, x, y, c, r, d, a: 0, x2, y2 });
}
function enemy(g, k, x, y, v = 0, w = 0) {
  const scale = [0.78, 1, 1.21][g.difficulty] * (1 + 0.69 * Math.max(0, g.players.length - 1)),
    hp = round(
      (k === 4
        ? 5400 + g.map * 1020
        : [17, 32, 88, 145, 0, 280, 120, 90, 185, 675 + g.map * 140][k]) *
        (k >= 4 ? 1 : 1 + 0.087 * g.map) *
        scale,
    );
  const e = {
    i: ++g.id,
    k,
    x,
    y,
    x0: x,
    v,
    w,
    r: [15, 18, 26, 29, 69, 37, 26, 31, 26, 25][k],
    hp,
    max: hp,
    a: 0,
    cool: 32 + ((g.id * 17) % 42),
    hit: 0,
    ice: 0,
  };
  g.enemies.push(e);
  return e;
}
function target(g, b, strong = false, skip = 0, offset = 0) {
  let best = null,
    dist = 1e9;
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.y < 44 || e.i === skip) continue;
    let d = strong ? -e.hp : (e.x - b.x) ** 2 + (e.y - b.y) ** 2 + (e.y > b.y ? 48000 : 0);
    if (d < dist) {
      best = e;
      dist = d;
    }
  }
  if (offset && best) {
    let a = g.enemies.filter((e) => e.hp > 0 && e.y >= 44);
    return a[(a.indexOf(best) + offset) % a.length] || best;
  }
  return best;
}
function bullet(g, p, x, y, a, s, d, k, opt = {}) {
  let b = { i: ++g.id, o: p.s, x, y, vx: sin(a) * s, vy: -cos(a) * s, d, k, a: 0, r: 4, ...opt };
  g.shots.push(b);
  return b;
}
function shoot(g, p) {
  let [k, h, , ma, sa] = p.l,
    m = power(p),
    l = support(p),
    x = p.x,
    y = p.y - 23;
  const A = m >= 4 && !ma,
    B = m >= 4 && ma,
    C = l >= 4 && !sa,
    D = l >= 4 && sa,
    f = (a, s, d, o = {}, dx = 0) =>
      bullet(g, p, x + dx, y, a, s, d * (1 + 0.104 * (m - 1)), k, o);
  if (--p.fire <= 0) {
    p.fire = [8, 10, 15, 8, 10, 20, 3, 11, 5, 11, 15, 4, 20, 13, 12, 6][k];
    p.volley = (p.volley || 0) + 1;
    if (m === 10) evolved(g, p, f, k, p.volley);
    if (k >= 8) {
      g.direct = true;
      advanced(g, p, k, m, A, B, f, p.volley);
      g.direct = false;
    }
    if (p.over) p.fire = Math.ceil(p.fire / 2);
    if (k === 0) {
      let n = 1 + floor(m / 4) + Number(A);
      for (let i = -n; i <= n; i++) f(i * (B ? 0.052 : 0.105), 11, B ? 8 : 6.4);
    }
    if (k === 1) {
      let n = 1 + Number(m >= 3) + Number(A);
      for (let i = 0; i < n; i++) f(0, 16, 15, { pierce: 1, armor: B }, (i - (n - 1) / 2) * 13);
    }
    if (k === 2) {
      let n = 2 + floor(m / 4) + 2 * A;
      for (let i = 0; i < n; i++)
        f((i - (n - 1) / 2) * 0.29, 8, B ? 17 : 11, {
          hom: 1,
          strong: B,
          offset: A ? i : 0,
          rocket: 1,
        });
    }
    if (k === 3) {
      for (let j of [-1, 1])
        for (let i = 0; i < (A ? 2 : 1); i++)
          f(0, 10, (B ? 10 : 8) + m, { wave: j, phase: (i * PI) / 2, pierce: B }, j * 10);
    }
    if (k === 4) f(0, 13, (B ? 26 : 16) + m * 2, { chain: A ? 4 : 2, r: 8 });
    if (k === 5) f(0, 8, 34 + 4 * m, { rocket: 1, boom: A ? 150 : 75, burn: B, r: 9 });
    if (k === 6) {
      f(0, 19, (B ? 7 : 5) + 0.6 * m, { pierce: B, r: 6 });
      if (A) for (let i of [-1, 1]) f(i * 0.052, 19, 2.7, {}, i * 18);
    }
    if (k === 7) {
      for (let i of [-1, 0, 1]) f(i * 0.84, 12, 11 + m, { bounce: A ? 3 : 1, jump: B });
    }
  }
  if (--p.sub > 0) return;
  p.sub = round(
    [62, 79, 56, 93, 68, 235, 44, 106, 70, 57, 94, 43, 145, 74, 53, 88][h] *
      (1 - 0.038 * l) *
      (p.l[5] === 2 ? 0.75 : 1) *
      (p.over ? 0.5 : 1),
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
    if (h === 1) sub(j * 0.24, 7, 12, { split: C ? 11 : 5, blast: D });
    if (h === 3) sub(j * 0.48, 8, 14, { hom: 1, ice: C ? 240 : 120, boom: C ? 115 : 58 });
    if (h === 4) {
      let e = target(g, { x: dx, y: dy }, false, 0, j === 1 ? 1 : 0);
      if (e) {
        let a = atan2(e.x - dx, dy - e.y);
        sub(a, 14, 23, { execute: D, pierce: 1 });
        if (C) sub(a + 0.038, 14, 23, { pierce: 1 });
      }
    }
    if (h === 5 && j === 1)
      sub(0, 5, 3, { zone: 1, r: (C ? 64 : 40) + l * 2, absorb: D, life: 54 + l * 4 });
    if (h === 6)
      for (let a of [1.25, 1.94, ...(C ? [2.4, 2.85] : [])])
        sub(j * a, 9, 11, { hom: D ? 2 : 0 });
    if (h === 7 && (j < 0 || C)) sub(0, 8, 12, { trail: D ? 2 : 1, pierce: 1 });
  }
}
function satellites(g, p, fn) {
  if (p.l[1] !== 2) return;
  let l = support(p),
    n = 2 + (l === 10 ? 2 : 0) + (l >= 4 && !p.l[4] ? 2 : 0);
  for (let i = 0; i < n; i++) {
    let a = g.t * 0.067 + (i * PI * 2) / n;
    fn({ x: p.x + cos(a) * 49, y: p.y + sin(a) * 49, r: 9 + l });
  }
}
function damage(g, e, d, p) {
  if (e.hp <= 0 || e.y < 32 || e.guard > 0 || g.win) return;
  if (p.l[5] === 0 && (g.mainDamage || g.direct)) d *= 1.18;
  let link = power(p) >= 4 && support(p) >= 4 ? pair(p.l) : -1;
  if (link === 4 && e.k >= 2) d *= 1.3;
  if (link === 6 && e.ice) d *= 1.35;
  if (e.k === 4 && g.enemies.some((q) => q.k === 9 && q.hp > 0)) d *= 0.47;

  if (e.ice && g.players.some((a) => a.l[1] === 3 && a.b >= 4 && a.l[4])) d *= 1.4;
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
  g.combo = Math.min(99, g.combo + 1);
  g.until = g.t + 123;
  g.score += round(
    [0.8, 1, 1.6][g.difficulty] *
      [100, 170, 340, 510, 12000, 750, 410, 350, 510, 1500][e.k] *
      (1 + floor(g.combo / 10) * 0.25),
  );
  if (link === 1) clearBullets(g, e, 65);
  if (link === 9)
    for (let b of g.drops) {
      b.x += (p.x - b.x) * 0.38;
      b.y += (p.y - b.y) * 0.38;
    }
  if (link === 13) charge(p, 2);
  g.peak = Math.max(g.peak, g.combo);
  if (e.k >= 5 && e.k <= 8) {
    g.ground++;
    fx(g, "wreck", e.x, e.y, "#ff8b26", e.r, 155);
    if (e.k === 7) {
      fx(g, "ring", e.x, e.y, "#ffb850", 148, 28);
      for (let q of g.enemies) if (q !== e && near(e, q, 148)) damage(g, q, 145, p);
    }
    if (e.k === 6) clearBullets(g, e, 250);
  }
  if (e.k === 9) {
    clearBullets(g, e, 155);
    drop(g, e.x, e.y);
    return;
  }
  if (e.k === 4) {
    for (let q of g.enemies) if (q.k === 9) q.hp = 0;
    g.finale = [e.x, e.y];
    g.win = g.t + 150;
    g.bad = [];
    g.lasers = [];
    return;
  }
  if (g.kills % 4 === 1 || e.k === 3) drop(g, e.x, e.y);
}
function drop(g, x, y) {
  let index = g.supply || 0;
  g.supply = index + 1;
  let k = [0, 1, 0, 1, 2, 0, 1, 3, 0, 1, 2, 0, 1, 3][index % 14];
  g.drops.push({ x, y, k, i: ++g.id });
}
function blast(g, b, p) {
  if (b.boom) {
    fx(g, "ring", b.x, b.y, b.ice ? "#82d4ff" : arsenal[+(b.k >= 16)][b.k % 16][1], b.boom, 15);
    for (let e of g.enemies)
      if (near(b, e, b.boom + e.r)) {
        if (b.ice) e.ice = b.ice;
        damage(g, e, b.d * 0.48, p);
      }
  }
  if (b.burn || b.trail)
    bullet(g, p, b.x, b.y, 0, 0, b.burn ? 5 : 2, b.k, {
      zone: 2,
      r: b.trail === 2 ? 47 : 31,
      life: b.trail === 2 ? 68 : 42,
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
        },
      );
}
function stepShots(g) {
  for (let b of g.shots) {
    const p = g.players.find((p) => p.s === b.o);
    if (!p) {
      b.dead = 1;
      continue;
    }
    b.a++;
    if (b.back && b.a === 32) {
      b.vy *= -1;
      b.vx *= -1;
      b.hits = [];
    }
    if (b.hom && (b.hom === 1 || b.a > 11)) {
      let e = target(g, b, b.strong, 0, b.offset);
      if (e) {
        let a = atan2(b.vx, -b.vy),
          diff = atan2(e.x - b.x, b.y - e.y) - a;
        a += clamp(atan2(sin(diff), cos(diff)), -0.21, 0.21);
        b.vx = 9 * sin(a);
        b.vy = -9 * cos(a);
      }
    }
    if (b.wave) b.vx = b.wave * 5.5 * cos(b.a * 0.155 + b.phase);
    if (b.zone === 1 && b.a === 31) b.vy = 0;
    b.x += b.vx;
    b.y += b.vy;
    if (b.bounce && (b.x < 0 || b.x > 480)) {
      b.vx *= -1;
      b.d *= b.bounce;
    }
    if (b.trail && b.a % 8 === 0) blast(g, { ...b, boom: 0 }, p);
    if (b.split && b.a >= (b.delay || 25)) {
      blast(g, b, p);
      b.dead = 1;
      continue;
    }
    if (b.zone === 1)
      for (let a of g.bad)
        if (!a.dead && near(a, b, b.r)) {
          a.dead = 1;
          if (b.absorb) p.u = Math.min(100, p.u + 3);
        }
    if (!b.zone || b.a % 6 === 0)
      for (let e of g.enemies) {
        if (e.y < 32 || e.hp <= 0 || !near(b, e, e.r + b.r) || b.hits?.includes(e.i)) continue;
        if (b.ice) e.ice = b.ice;
        if (!b.zone) {
          fusion(g, p, e);
          if (e.hp > 0 && g.fx.length < 38 && b.i % 3 === 0)
            fx(g, "spark", b.x, b.y, arsenal[+(b.k >= 16)][b.k % 16][1], b.rocket ? 23 : 14, 7);
        }
        g.mainDamage = b.k < 16;
        damage(
          g,
          e,
          b.d * (b.armor && e.k >= 2 ? 1.75 : 1) * (b.execute && e.hp <= e.max * 0.5 ? 2.5 : 1),
          p,
        );
        g.mainDamage = false;
        if (b.zone) continue;
        if (b.chain) {
          let k = 0;
          for (let o of g.enemies)
            if (o !== e && o.hp > 0 && near(o, e, b.chain * 72) && k++ < b.chain) {
              fx(g, "arc", e.x, e.y, "#d5caff", 1, 10, o.x, o.y);
              damage(g, o, b.d * 0.7, p);
            }
        }
        if (b.jump) {
          let o = target(g, e, false, e.i);
          if (o) {
            fx(g, "arc", e.x, e.y, "#ff6288", 1, 9, o.x, o.y);
            damage(g, o, b.d, p);
          }
        }
        if (b.pierce) {
          if (b.boom) blast(g, b, p);
          (b.hits ??= []).push(e.i);
          continue;
        }
        blast(g, b, p);
        b.dead = 1;
        break;
      }
  }
  g.shots = g.shots.filter(
    (b) => !b.dead && b.a < (b.life || 126) && b.y > -35 && b.y < 770 && b.x > -38 && b.x < 518,
  );
}

function step(g, controls) {
  if (g.end) return;
  g.t++;
  if (g.combo && g.t > g.until) g.combo = 0;
  if (g.win && g.t >= g.win) {
    g.end = 1;
    return;
  }
  systems(g);
  if (!g.win) waves(g);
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
    p.slow = !!(k & 16);
    let cruise = ships[p.l[5]][6];
    let speed = Math.min(1, (p.slow ? 2.2 : cruise) / (hypot(dx, dy) || 1));
    if (c.x < 0 || c.x == null) speed = (p.slow ? 2.2 : cruise) / Math.max(1, hypot(dx, dy));
    p.x = clamp(p.x + dx * speed, 21, 459);
    p.y = clamp(p.y + dy * speed, 54, 684);
    p.bank = clamp(dx * speed * 0.03, -0.16, 0.16);
    p.inv = Math.max(0, p.inv - 1);
    p.over = Math.max(0, p.over - 1);
    p.u = Math.min(100, p.u + (g.difficulty === 0 ? 0.081 : 0.054));
    if (p.flash) p.flash--;
    if (c.ult !== undefined && c.ult !== p.ult) {
      p.ult = c.ult;
      ultimate(g, p);
    }
    if (!g.win) shoot(g, p);
  }
  if (!g.win) foes(g);
  stepShots(g);
  for (let a of g.bad) {
    a.a++;
    let v = g.freeze > 0 ? 0.25 : a.k === 2 ? (a.a < 54 ? 1 : a.a < 95 ? 0 : 1.6) : 1;
    a.x += a.vx * v;
    a.y += a.vy * v;
  }
  for (let z of g.lasers || []) z.a++;
  g.lasers = (g.lasers || []).filter((z) => z.a < 86);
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
        for (let e of g.enemies) if (near(e, b, e.r + b.r)) damage(g, e, 6 + p.b * 2, p);
    });
    for (let a of g.bad)
      if (!a.dead && !a.grazed && !p.inv && near(a, p, 23) && !near(a, p, 11)) {
        a.grazed = 1;
        charge(p, p.l[5] === 1 ? 3 : 1.5);
        g.grazes++;
        g.score += 40;
        fx(g, "spark", a.x, a.y, "#72e4ff", 11, 10);
      }
    if (
      !p.inv &&
      !p.over &&
      !g.win &&
      (g.bad.some((b) => !b.dead && near(b, p, b.r + 5)) ||
        g.enemies.some((e) => e.hp > 0 && (e.k < 5 || e.k === 9) && near(e, p, e.r * 0.8 + 4)) ||
        g.lasers.some((z) => z.a > 55 && Math.abs(z.x - p.x) < 15))
    ) {
      p.hp--;
      p.rescue = 0;
      p.inv = [145, 108, 80][g.difficulty];
      g.combo = 0;
      fx(g, "pop", p.x, p.y, "#ff6345", 35);
      for (let b of g.bad) if (near(p, b, 80)) b.dead = true;
    }
  }
  if (!g.win && !g.players.some((p) => p.hp)) g.end = -1;
  g.bad = g.bad.filter((a) => !a.dead && a.y < 750 && a.y > -50 && a.x > -20 && a.x < 500);
  for (let d of g.drops) {
    d.y += 1.85;
    d.x += sin((g.t + d.i) * 0.056) * 0.62;
    let q = g.players
      .filter((p) => p.hp > 0)
      .sort((a, b) => hypot(a.x - d.x, a.y - d.y) - hypot(b.x - d.x, b.y - d.y))[0];
    if (!q) continue;
    if (near(q, d, q.l[5] === 3 ? 156 : 93)) {
      d.x += (q.x - d.x) * 0.11;
      d.y += (q.y - d.y) * 0.11;
    }
    if (near(q, d, 27)) {
      for (let p of g.players) {
        if (d.k === 0) p.m = Math.min(p.m + 1, 10);
        if (d.k === 1) p.b = Math.min(p.b + 1, 10);
        if (d.k === 2) p.u = Math.min(100, p.u + 32);
        if (d.k === 3 && p.hp) p.hp = Math.min(p.max, p.hp + 1);
      }
      fx(g, "take", d.x, d.y, d.k, 1, 46, d.k === 0 ? q.m : d.k === 1 ? q.b : 0);
      g.score += 250;
      d.y = 900;
    }
  }
  g.drops = g.drops.filter((d) => d.y < 750);
  g.fx = g.fx.filter((f) => ++f.a < f.d);
}
