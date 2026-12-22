"use strict";
// Resonance: every main weapon and support weapon pair, 256 in all. The main
// weapon decides when it happens (how fast the gauge fills) and how it bends
// the effect, the support weapon decides what happens. Some pairs add a
// second effect of their own.
const triggers = [
  "가까이서 맞힐수록 빨리 찬다",
  "한 번에 여러 적을 꿰뚫을수록 빨리 찬다",
  "표적을 바꿔 가며 맞힐수록 빨리 찬다",
  "좌우 탄이 함께 맞을수록 빨리 찬다",
  "번개가 많이 튈수록 빨리 찬다",
  "폭발에 많은 적이 휘말릴수록 빨리 찬다",
  "한 적을 계속 비출수록 빨리 찬다",
  "벽에 튕긴 탄이 맞으면 빨리 찬다",
  "한 표적에 오래 붙을수록 빨리 찬다",
  "칼날이 여러 적을 지날수록 빨리 찬다",
  "느려진 적을 맞히면 빨리 찬다",
  "불길이 닿는 동안 찬다",
  "큰 적을 직격하면 빨리 찬다",
  "파편이 많이 맞을수록 빨리 찬다",
  "번개가 멀리 이어질수록 빨리 찬다",
  "화면 옆쪽의 적을 맞히면 빨리 찬다",
];
const traits = [
  "탄 수나 위력이 절반 더 는다",
  "위아래로 늘어선 적도 함께 꿰뚫는다",
  "추적 미사일 두 발이 뒤따른다",
  "잠시 뒤 한 번 더 일어난다",
  "번개가 두 갈래로 튄다",
  "맞은 자리에 큰 폭발이 더해진다",
  "기체에서 관통 광선이 함께 나간다",
  "다른 적에게 튕겨 절반 세기로 또 터진다",
  "같은 적에게 이어질수록 세진다",
  "회전 칼날이 따라붙는다",
  "맞은 적이 느려지고 잠깐 멈춘다",
  "그 자리에 불씨가 남는다",
  "위력이 세고 맞은 적에게 표식이 남는다",
  "파편 다섯 조각이 튄다",
  "벼락이 함께 떨어진다",
  "양옆에서 탄이 더해진다",
];
// Points per direct hit out of 100.
const fills = [2.7, 4.6, 4.3, 4.4, 9.2, 15, 2.6, 5.6, 5.8, 6, 8.6, 2.5, 25, 3.5, 11.5, 4.2];
// Weighs the effects against each other, measured in real flights: fifteen
// homing shots land far more of their power than three missiles.
const weights = [1.15, 1, 0.9, 0.95, 1.04, 0.92, 0.72, 1, 1, 1.2, 1.1, 1.05, 0.9, 1.15, 1.05, 0.55];
const extraEffects = {
  7: [10, 0],
  13: [13, 0],
  5: [7, 0],
  20: [17, 0],
  29: [17, 0],
  32: [0, 3],
  41: [4, 0],
  50: [19, 0],
  60: [20, 5],
  67: [16, 4],
  74: [24, 4],
  79: [16, 4],
  95: [24, 5],
  85: [10, 0],
  98: [2, 0],
  110: [14, 0],
  116: [4, 0],
  133: [20, 5],
  159: [18, 1],
  146: [22, 45],
  163: [22, 45],
  172: [3, 0],
  190: [7, 0],
  179: [7, 0],
  202: [24, 4],
  209: [1, 10],
  222: [14, 0],
  226: [20, 5],
  228: [16, 4],
  245: [23, 90],
  248: [4, 0],
};
const pairOf = (l) => l[0] * 16 + l[1];
// Counts one direct hit of the main weapon.
function struck(g, p, e, b) {
  modHit(g, p, e, b);
  const k = p.l[0];
  if (b !== p && (b.k >= 16 || b.k === undefined)) return;
  let n = 1;
  if (k === 0) n = near(p, e, 210) ? 1.7 : 0.8;
  else if (k === 1) n = b.hits?.length ? 2.4 : 1;
  else if (k === 2) n = p.lastHit === e.i ? 0.9 : 1.6;
  else if (k === 3) n = p.lastSide && b.wave && p.lastSide !== b.wave ? 1.5 : 0.8;
  else if (k === 5) for (const q of g.enemies) n += q !== e && near(q, e, 90) ? 0.5 : 0;
  else if (k === 6 || k === 8) {
    p.stare = p.lastHit === e.i ? Math.min(40, (p.stare || 0) + 1) : 0;
    n = 0.7 + p.stare * 0.03;
  } else if (k === 7) n = b.turned ? 2.6 : 1;
  else if (k === 9) n = 1 + (b.hits?.length || 0) * 0.6;
  else if (k === 10) n = e.ice > 0 ? 1.7 : 1;
  else if (k === 12) n = armoured(e) ? 1.5 : 1;
  else if (k === 15) n = Math.abs(e.x - 240) > 110 ? 1.8 : 1;
  p.lastHit = e.i;
  if (b.wave) p.lastSide = b.wave;
  resonate(g, p, e, fills[k] * n);
}
function resonate(g, p, e, n) {
  if (power(p) < 4 || support(p) < 4 || p.st.solo || p.rest > g.t) return;
  p.res += n;
  if (p.res < 100) return;
  p.res = 0;
  p.rest = g.t + 30;
  release(g, p, e);
}
function release(g, p, e) {
  const [gun, sub] = p.l,
    o = {},
    x = e.x,
    y = e.y;
  let w = 13 * (power(p) + support(p)) * weights[sub];
  p.echoes = p.lastEcho === e.i ? Math.min(5, (p.echoes || 0) + 1) : 0;
  p.lastEcho = e.i;
  if (gun === 0) {
    o.n = { 0: 5, 1: 14, 6: 9, 8: 3, 9: 1, 14: 2, 15: 7 }[sub];
    if (!o.n) w *= 1.5;
  }
  if (gun === 1) o.pierce = 1;
  if (gun === 8) w *= 1 + 0.14 * p.echoes;
  if (gun === 10) o.ice = 110;
  if (gun === 12) {
    w *= 1.4;
    e.mark = Math.max(e.mark, 200);
  }
  if (!p.sounded) {
    p.sounded = 1;
    g.fx.push({ i: ++g.id, k: "say", x: p.x, y: p.y - 44, c: "#ffe27a", r: 0, d: 110, a: 0, x2: 256 + pairOf(p.l), y2: p.s });
  }
  p.rings = (p.rings || 0) + 1;
  fx(g, "ring", x, y, guns[gun][1], 34, 12);
  cast(g, p, sub, x, y, w, o);
  if (gun === 1) {
    fx(g, "beam", x, 700, "#aeefff", 5, 12, x, -10);
    for (const q of g.enemies) if (q !== e && q.hp > 0 && Math.abs(q.x - x) < q.r + 16) damage(g, q, w * 0.5, p);
    damage(g, e, w * 0.2, p);
  }
  if (gun === 5) boom(g, p, x, y, 92, w * 0.34, { heavy: 1 });
  if (gun === 2) missiles(g, p, 2, w * 0.22);
  if (gun === 3) g.late.push({ at: g.t + 24, s: p.s, kind: sub, x, y, w: w * 0.5, o });
  if (gun === 4) arcs(g, p, e, 2, w * 0.36);
  if (gun === 6) cast(g, p, 17, x, y, w * 0.45);
  if (gun === 7) {
    const q = target(g, e, false, e.i);
    if (q) {
      fx(g, "arc", x, y, "#7df0c8", 2, 14, q.x, q.y);
      damage(g, q, w * 0.16, p);
      cast(g, p, sub, q.x, q.y, w * 0.45, o);
    }
  }
  if (gun === 9) cast(g, p, 18, x, y, w * 0.45);
  if (gun === 10) for (const q of g.enemies) if (near(q, e, 96)) {
      chill(g, p, q, 110);
      hold(q, 36);
    }
  if (gun === 11) cast(g, p, 7, x, y, w * 0.34, { big: 0.75 });
  if (gun === 13) cast(g, p, 1, x, y, w * 0.5, { n: 5 });
  if (gun === 14) bolt(g, p, target(g, p, true), w * 0.42);
  if (gun === 15) cast(g, p, 6, x, y, w * 0.4, { n: 2 });
  const more = extraEffects[pairOf(p.l)];
  if (more) cast(g, p, more[0], x, y, w * 0.55, { n: more[1] });
}
