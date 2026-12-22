"use strict";
// One library of effects feeds resonance, modules and fusions. Each effect does
// roughly w points of damage to a single target. Nothing in here can start
// another effect, except where a rare module says so.
function chill(g, p, e, frames) {
  if (e.k === 4) frames *= 0.6;
  e.ice = Math.max(e.ice, round(frames * p.st.chill));
}
function kindle(g, p, e, frames = 120) {
  e.burn = Math.max(e.burn, frames);
  e.heat = Math.max(e.heat || 0, 2.6 + (p.m + p.b) * 0.42 + (g.tier || 0) * 0.5);
  e.fire = p.s;
}
function hold(e, frames) {
  // Whoever just stood still shakes the next attempts off for a while.
  if (e.firm > 0) return;
  e.firm = 150 + frames;
  // Bosses only stagger for a moment.
  e.hold = Math.max(e.hold, e.k === 4 || e.k === 10 || e.k === 9 ? round(frames * 0.3) : frames);
}
// An explosion. Its kills may explode again when the rare module is on board.
function boom(g, p, x, y, r, d, o = {}) {
  const st = p.st,
    at = { x, y },
    R = r * st.boomR;
  if (++g.work > 40) return;
  fx(g, "ring", x, y, o.ice ? "#82d4ff" : o.color || "#ffb14a", R, 15);
  if (o.heavy) fx(g, "pop", x, y, o.ice ? "#7fd2ff" : "#ff8c33", R * 0.7, 22);
  for (const e of g.enemies)
    if (e.hp > 0 && near(at, e, R + e.r)) {
      if (o.ice) chill(g, p, e, o.ice);
      if (o.burn) kindle(g, p, e);
      const was = e.hp;
      damage(g, e, d * st.boomD, p, o.src ?? 2);
      if (st.chainBoom && was > 0 && e.hp <= 0 && (o.deep || 0) < 3 && g.late.length < 24)
        g.late.push({ at: g.t + 7, s: p.s, kind: 10, x: e.x, y: e.y, w: d * 0.8, o: { deep: (o.deep || 0) + 1, r: 70 } });
    }
  if (st.cluster && !o.bit && g.shots.length < 170)
    for (let i = 0; i < 4; i++)
      bullet(g, p, x, y, i * 1.571 + g.t * 0.3, 8, d * 0.22, 32, { gen: 1, life: 26, r: 5 });
  if (st.doubleBoom && !o.second && g.late.length < 24)
    g.late.push({ at: g.t + 13, s: p.s, kind: -1, x, y, w: d * 0.7, o: { ...o, second: 1, r } });
}
// Lightning from one machine to its neighbours.
function arcs(g, p, from, n, d, src = 2, reach = 210) {
  const st = p.st;
  let left = n + st.arcN,
    hit = 0;
  if (++g.work > 60) return 0;
  const power = d * st.arcD * (1 + (p.storm || 0) * 0.04);
  for (const q of g.enemies)
    if (q !== from && q.hp > 0 && !hidden(q) && near(q, from, reach) && left-- > 0) {
      fx(g, "arc", from.x, from.y, "#d5caff", 1, 10, q.x, q.y);
      if (st.stun) hold(q, 12);
      damage(g, q, power, p, src);
      hit++;
    }
  if (hit && st.storm) p.storm = Math.min(25, (p.storm || 0) + 1);
  if (hit && src === 0 && p.l[0] === 4) resonate(g, p, from, hit * 3);
  return hit;
}
function bolt(g, p, e, d) {
  if (!e) return;
  const st = p.st;
  fx(g, "arc", e.x + 18, -10, "#e8e2ff", 5, 12, e.x, e.y);
  fx(g, "spark", e.x, e.y, "#f4efff", 34, 12);
  if (st.stun) hold(e, 12);
  damage(g, e, d * st.arcD * (1 + (p.storm || 0) * 0.04), p);
  if (st.storm) p.storm = Math.min(25, (p.storm || 0) + 1);
}
function missiles(g, p, n, d, from = null) {
  n = round(n * p.st.swarm);
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    bullet(g, p, (from?.x ?? p.x) + (from ? 0 : side * 20), from?.y ?? p.y, side * (0.5 + (i >> 1) * 0.3), 7, d, 36, {
      hom: 1,
      gen: 1,
      offset: i,
      life: 160 * p.st.fuel,
      spawn: from ? 0 : 1,
    });
  }
}
// kind is the number of the effect, see effectNames. More options change shape
// and strength: n extra pieces, big radius, pierce, ice, burn, hom.
function cast(g, p, kind, x, y, w, o = {}) {
  if (g.work > 60 || g.win) return;
  g.work++;
  const big = o.big || 1,
    n = o.n || 0,
    at = { x, y },
    extra = { gen: 1, pierce: o.pierce ? 1 : 0, ice: o.ice || 0 };
  switch (kind) {
    case 0:
      missiles(g, p, n || 3, w / 2.6);
      break;
    case 1: {
      const m = n || 9;
      for (let i = 0; i < m; i++)
        bullet(g, p, x, y, (i * 2 * PI) / m + g.t, 9, w / 4, 32, { ...extra, life: 46, r: 6 });
      break;
    }
    case 2:
      clearBullets(g, at, 105 * big);
      for (const e of g.enemies) if (near(at, e, 105 * big + e.r)) damage(g, e, w * 0.75, p);
      break;
    case 3:
      fx(g, "ring", x, y, "#8fe4ff", 104 * big, 20);
      for (const e of g.enemies)
        if (e.hp > 0 && near(at, e, 104 * big + e.r)) {
          chill(g, p, e, 150);
          damage(g, e, w * 0.75, p);
        }
      break;
    case 4: {
      const e = target(g, p, true);
      zap(g, p, e, w * 1.3 * (e && e.hp < e.max / 2 ? 1.5 : 1), "#f3a6ff", p.x, p.y - 18, true);
      break;
    }
    case 5:
      bullet(g, p, x, clamp(y, 60, 620), 0, 0, w / 13, 37, { gen: 1, zone: 3, r: 62 * big, life: 84 });
      break;
    case 6:
      for (let i = 0; i < (n || 6); i++) {
        const side = i % 2 ? 1 : -1,
          sx = side < 0 ? 4 : 476,
          sy = clamp(y + ((i >> 1) - 1) * 26, 40, 640);
        bullet(g, p, sx, sy, atan2(x - sx, sy - y), 12, w / 3.4, 33, { ...extra, pierce: 1, r: 7, life: 60 });
      }
      break;
    case 7:
      bullet(g, p, x, y, 0, 0, w / 11, 23, { gen: 1, zone: 2, r: 54 * big, life: 100 });
      break;
    case 8: {
      let last = at,
        left = 5 + n;
      const seen = new Set();
      while (left-- > 0) {
        let best = null,
          far = 240 * 240;
        for (const e of g.enemies) {
          const d = (e.x - last.x) ** 2 + (e.y - last.y) ** 2;
          if (e.hp > 0 && !seen.has(e.i) && !hidden(e) && d < far) {
            best = e;
            far = d;
          }
        }
        if (!best) break;
        seen.add(best.i);
        fx(g, "arc", last.x, last.y, "#c490ff", 2, 14, best.x, best.y);
        chill(g, p, best, 70);
        damage(g, best, w * (seen.size === 1 ? 0.9 : 0.5), p);
        last = best;
      }
      break;
    }
    case 9:
      for (let i = 0; i < 2 + n; i++)
        bullet(g, p, 80 + ((i * 320 + g.t * 3) % 320), 735, 0, 9, w * 0.62, 25, {
          ...extra,
          hom: 1,
          strong: i % 2 === 0,
          offset: i,
          life: 170,
          r: 7,
        });
      break;
    case 10:
      if (o.deep) boom(g, p, x, y, o.r || 80, w, { deep: o.deep, heavy: 1 });
      else bullet(g, p, x, y, 0, 0, w, 26, { gen: 1, fuse: 24, boom: 84 * big, ice: o.ice, burn: o.burn });
      break;
    case 11:
      for (const a of [-0.785, 0.785]) {
        fx(g, "slash", x, y, "#8bfff0", 5, 14, x + sin(a) * 150 * big, y - cos(a) * 150 * big);
        for (const list of [g.bad, g.enemies])
          for (const e of list) {
            const dx = e.x - x,
              dy = e.y - y,
              along = dx * sin(a) - dy * cos(a),
              off = Math.abs(dx * cos(a) + dy * sin(a));
            if (Math.abs(along) > 150 * big || off > 14 + (list === g.bad ? 0 : e.r)) continue;
            if (list === g.bad) e.dead = 1;
            else damage(g, e, w * 0.62, p);
          }
      }
      break;
    case 12:
      for (const j of [-1, 0, 1])
        bullet(g, p, p.x + j * 46, p.y - 24, 0, 5, w / 7, 28, { gen: 1, zone: 1, roam: 1, r: 30 * big, life: 130 });
      break;
    case 13:
      bullet(g, p, p.x, p.y - 26, 0, 7.5, w * 0.95, 39, { gen: 1, pierce: 1, r: 34 * big, life: 110, kindle: 1 });
      break;
    case 14: {
      const list = g.enemies.filter((e) => e.hp > 0 && e.y >= 44 && !hidden(e)).sort((a, b) => b.hp - a.hp),
        m = Math.min(4 + n, Math.max(2, list.length));
      for (let i = 0; i < m && list.length; i++) zap(g, p, list[i % list.length], w * 0.45, "#84ffb6", p.x, p.y - 12, true);
      break;
    }
    case 15:
      for (let i = 0; i < 14 + n; i++)
        bullet(g, p, p.x, p.y, (i * 2 * PI) / (14 + n), 8, w / 4.2, 38, { ...extra, hom: 2, life: 90 });
      break;
    case 16: {
      const e = target(g, at);
      if (e) {
        zap(g, p, e, w * 0.6 * p.st.arcD, "#d5caff", x, y);
        arcs(g, p, e, n || 3, w * 0.42);
      }
      break;
    }
    case 17:
      bullet(g, p, p.x, p.y - 24, 0, 18, w * 0.95, 35, { ...extra, pierce: 1, r: 9, armor: 1 });
      break;
    case 18:
      for (let i = 0; i < 1 + n; i++)
        bullet(g, p, p.x, p.y - 20, (i - n / 2) * 0.35, 6.5, w * 0.8, 33, { ...extra, spin: 1, pierce: 1, r: 19 * big, back: 1 });
      break;
    case 19:
      p.guard = Math.min(3, p.guard + 1);
      fx(g, "ring", p.x, p.y, "#7fc4ff", 48, 20);
      break;
    case 20:
      charge(p, n || 6);
      break;
    case 21:
      if (p.hp > 0 && p.hp < p.max) {
        p.hp++;
        fx(g, "take", p.x, p.y - 20, 3, 1, 46);
      }
      break;
    case 22:
      g.freeze = Math.max(g.freeze || 0, n || 70);
      fx(g, "ring", x, y, "#c9b2ff", 260, 26);
      break;
    case 23:
      p.rage = Math.max(p.rage, n || 180);
      fx(g, "ring", p.x, p.y, "#ff7a5c", 44, 18);
      break;
    case 24:
      for (let i = 0; i < (n || 5); i++) {
        const e = g.enemies.length ? g.enemies[floor(roll(g) * g.enemies.length)] : null;
        g.late.push({
          at: g.t + 5 + i * 6,
          s: p.s,
          kind: 10,
          x: e && e.y > 30 ? e.x : 60 + roll(g) * 360,
          y: e && e.y > 30 ? e.y : 80 + roll(g) * 260,
          w: w * 0.45,
          o: { deep: 9, r: 62 },
        });
      }
      break;
  }
}
// Effects that were started earlier and land now.
function lateEffects(g) {
  if (!g.late.length) return;
  const now = g.late.filter((q) => q.at <= g.t);
  g.late = g.late.filter((q) => q.at > g.t);
  for (const q of now) {
    const p = g.players.find((p) => p.s === q.s);
    if (!p) continue;
    if (q.kind < 0) boom(g, p, q.x, q.y, q.o.r, q.w, q.o);
    else cast(g, p, q.kind, q.x, q.y, q.w, q.o);
  }
}
// Short words for every effect, used on cards and in the collection.
const effectNames = [
  "추적 미사일",
  "사방으로 파편",
  "적탄을 지우는 고리",
  "냉기 폭발",
  "가장 강한 적 저격",
  "작은 블랙홀",
  "양옆에서 협공",
  "불바다",
  "적들을 잇는 전기 그물",
  "뒤에서 솟는 사냥탄",
  "시한 폭발",
  "십자 베기",
  "나아가는 방벽",
  "앞으로 번지는 불길",
  "여러 적에게 광선",
  "기체에서 탄환 고리",
  "연쇄 번개",
  "관통 레일",
  "회전 칼날",
  "보호막 한 겹",
  "궁극기 충전",
  "내구도 1 회복",
  "시간이 느려진다",
  "잠깐 피해 +40%",
  "운석 낙하",
];
