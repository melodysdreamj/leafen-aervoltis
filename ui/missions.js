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
function bossEntry(g) {
  g.boss = true;
  g.warning = false;
  let root = enemy(g, 4, 240, -105);
  root.phase = 1;
  root.guard = 64;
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
  g.bad = [];
  g.lasers = [];
  fx(g, "ring", e.x, e.y, "#ffbd32", 195, 35);
  for (let j of [-1, 1]) {
    fx(g, "pop", e.x + j * 53, e.y, "#ff8833", 44, 24);
    let pod = g.enemies.find((q) => q.k === 9 && q.wing === j && q.hp > 0);
    if (pod) pod.module = 9 + ((pod.module - 8) % 3);
  }
  drop(g, e.x, e.y + 40);
}
const wavesByMap = [
  "0012031452",
  "3156427350",
  "4637125802",
  "5148653282",
  "6832753184",
  "7328913621",
  "5484823762",
  "6295329681",
  "7981235982",
  "9528691483",
];
function waves(g) {
  const t = g.t,
    m = g.map,
    period = 154 - m * 5,
    w = floor(t / period),
    u = t % period;
  if (t === 3940) g.warning = true;
  if (t === 4120) {
    bossEntry(g);
    return;
  }
  if (t >= 3870) return;
  if (t === 110 || t % 395 === 0) drop(g, 72 + ((t * 7) % 335), -12);
  // Each stage has a paced flight plan. Installations scroll with the terrain.
  if (t % 414 === 95) {
    let i = floor(t / 414),
      x = i % 2 ? 382 : 98;
    if (m === 6 || m === 0) x = 240;
    enemy(g, 5 + ((i + m) % 4), x, -41);
    if (i % 3 === 1 || m === 6) enemy(g, 8, x > 240 ? 86 : 391, -100);
  }
  if (u !== 4) return;
  const shape = +wavesByMap[m][w % 10],
    flip = w % 2 ? -1 : 1;
  if (shape === 9) {
    for (let i = 0; i < 4; i++) enemy(g, 1 + (i % 2), i % 2 ? 400 : 80, -24 - i * 44, 0, 9);
    return;
  }
  if (shape === 8) {
    enemy(g, 3, 240, -46, 0, 8);
    for (let i of [-1, 1]) enemy(g, 2, 240 + i * 127, -90, 0, 8);
    return;
  }
  if (shape === 7) {
    for (let i = 0; i < 6; i++) enemy(g, i % 2, 50 + i * 76, -25 - i * 15, 0, 7);
    return;
  }
  if (shape === 6) {
    for (let i = 0; i < 4; i++)
      enemy(g, 1, i % 2 ? 440 : 40, -20 - i * 36, i % 2 ? -1.85 : 1.85, 6);
    return;
  }
  let n = shape === 2 ? 3 : shape === 4 ? 2 : 5;
  for (let i = 0; i < n; i++) {
    let k =
      shape === 4
        ? 2
        : shape === 2
          ? 1
          : shape === 5 && i === 2
            ? 3
            : (i + w + m) % 6 === 0
              ? 1
              : 0;
    let x = 50 + (380 / (n - 1)) * i,
      y = -30 - Math.abs(i - (n - 1) / 2) * 34,
      v = 0;
    if (shape === 1 || shape === 3) {
      v = (shape === 1 ? 1.36 : -1.36) * flip;
      x = v > 0 ? 44 : 436;
      y = -30 - i * 62;
    }
    if (shape === 4) x = 125 + i * 230;
    enemy(g, k, x, y, v, shape);
  }
}
function hostile(g, e, a, s, k = 0, off = 0) {
  if (g.bad.length >= 236) return;
  s *= [0.73, 1, 1.19][g.difficulty];
  g.bad.push({
    i: ++g.id,
    x: e.x + off,
    y: e.y + 9,
    vx: sin(a) * s,
    vy: cos(a) * s,
    r: k === 1 ? 6 : 4,
    k,
    a: 0,
  });
}
function bossVolley(g, e, a) {
  const m = g.map,
    h = e.phase,
    q = (e.volley = (e.volley || 0) + 1);
  const fire = (angle, s, k = 0, x = 0) => hostile(g, e, angle, s + 0.058 * m, k, x);
  const fan = (n, dir, spread, v, k = 0, x = 0) => {
    for (let j = -n; j <= n; j++) fire(dir + j * spread, v, k, x);
  };
  const circle = (n, dir, v, k = 0) => {
    for (let j = 0; j < n; j++) fire(dir + (j * 2 * PI) / n, v, k);
  };
  e.cool = 54 - h * 7 - floor(m * 0.95);
  switch (m) {
    case 0:
      fan(3 + h, a, 0.18, 2.15 + h * 0.15);
      break;
    case 1:
      for (let j of [-1, 1]) fan(2, -j * 0.32 + sin(q) * 0.21, 0.14, 2.6, 0, j * 59);
      break;
    case 2:
      circle(12 + h * 2, q * 0.3, 2.4, q % 2);
      break;
    case 3:
      fan(4 + h, a, 0.21, 2.2, 2);
      break;
    case 4:
      circle(17, q * 0.47, 2.2, q % 2);
      break;
    case 5:
      for (let j of [-1, 1]) fan(2, j * (cos(q * 0.5) * 0.38 - 0.25), 0.12, 2.8, 1, j * 63);
      break;
    case 6:
      for (let j of [-1, 1]) fan(1, j * 0.07, 0.22, 3.5, 1, j * 71);
      if (q % 2 === 0) fan(3, a, 0.11, 2.4);
      break;
    case 7:
      for (let j = 0; j < 25; j++)
        fire((j * PI * 2) / 25 + q * 0.24, 2 + cos(j * PI * 0.4) * 0.75, j % 2);
      break;
    case 8:
      for (let j of [-1, 1]) fan(3, -j * 0.55, 0.1, 3, 0, j * 112);
      break;
    case 9:
      circle(17, q * 0.36, 2.2);
      if (q % 2) circle(12, -q * 0.37, 2.6, 2);
      else fan(2, a, 0.18, 3.6, 1);
      break;
  }
  if (h >= 2 && q % 3 === 0) fan(h - 1, a, 0.19, 3.3, 1);
  if (h === 3 && q % 3 === 1) circle(11, q * 0.23, 2);
  if ((m === 4 || m >= 8) && q % 6 === 3)
    for (let j of [-1, 0, 1]) g.lasers.push({ x: clamp(e.x + j * 144, 14, 466), a: 0 });
}
function foes(g) {
  const alive = g.players.filter((p) => p.hp > 0),
    root = g.enemies.find((e) => e.k === 4);
  for (let e of g.enemies) {
    if (e.hp <= 0) continue;
    let rate = (e.ice > 0 ? 0.55 : 1) * (g.freeze > 0 ? 0.25 : 1);
    e.a += rate;
    e.hit = Math.max(0, e.hit - 1);
    e.ice = Math.max(0, e.ice - 1);
    const m = g.map;
    if (e.k < 4) {
      e.y += ([2.4, 1.99, 1.25, 1.11][e.k] + m * 0.08) * rate;
      e.x = e.x0 + e.a * e.v + (e.w === 2 ? sin(e.a * 0.04) * 47 : sin(e.a * 0.033) * 18);
      if (e.w === 7) e.x = e.x0 + sin(e.a * 0.055) * 44;
      if (e.w === 9) e.x = e.x0 + (e.x0 > 240 ? -1 : 1) * (1 - cos(e.a * 0.027)) * 123;
    } else if (e.k === 4) {
      e.guard = Math.max(0, e.guard - 1);
      e.y = Math.min(143 + (e.phase === 3 ? 45 : 19) * sin(e.a * 0.021), e.y + 2.45 * rate);
      e.x = 240 + sin(e.a * (0.009 + e.phase * 0.003)) * ((m === 6 ? 40 : 79) + e.phase * 8);
    } else if (e.k === 9) {
      if (!root) {
        e.hp = 0;
        continue;
      }
      e.x = root.x + e.wing * (95 + 13 * sin(e.a * 0.031));
      e.y = root.y + 19 * cos(e.a * 0.027) + 12;
    } else {
      e.y += 1.74;
      if (e.k === 5) e.x = e.x0 + sin(e.a * 0.016) * 33;
      if (e.k === 7) continue;
    }
    if (e.y < 50 || !alive.length || e.y > 662 || e.guard > 0 || (e.cool -= rate) > 0) continue;
    let p = alive[(e.i + floor(e.a)) % alive.length],
      a = atan2(p.x - e.x, p.y - e.y);
    e.aim = a;
    if (e.k === 4) bossVolley(g, e, a);
    else {
      e.cool = 107 - m * 4;
      const fire = (angle, s, k = 0, x = 0) => hostile(g, e, angle, s + 0.078 * m, k, x);
      if (e.k === 0) fire(a, 2.35);
      if (e.k === 1) for (let j of [-1, 1]) fire(a + j * 0.095, 2.93);
      if (e.k === 2) for (let j = -2; j <= 2; j++) fire(a + j * 0.25, 2.2);
      if (e.k === 3 || e.k === 6)
        for (let j = 0; j < 10; j++) fire(a + (j * PI) / 5, 2, e.k === 6 ? 2 : 1);
      if (e.k === 5 || e.k === 8) for (let j = -1; j <= 1; j++) fire(a + j * 0.2, 2.33, 1);
      if (e.k === 9) {
        e.cool = 89 - root.phase * 10;
        if (e.module === 9) fire(a, 3.45, 1);
        if (e.module === 10) for (let j = -1; j <= 1; j++) fire(a + j * 0.22, 2.43);
        if (e.module === 11) for (let j = 0; j < 7; j++) fire(a + (j * PI * 2) / 7, 1.86, 2);
      }
    }
  }
  g.enemies = g.enemies.filter((e) => e.hp > 0 && e.y < 790 && e.x > -66 && e.x < 546);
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
  fx(g, "ring", p.x, p.y, ults[k][1], 740, 43);
  if (k === 0) for (let e of g.enemies) damage(g, e, 1050, p);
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
    for (let e of g.enemies) damage(g, e, g.unison === 4 ? 3600 : 580 * g.unison, p);
    if (g.unison === 4)
      for (let q of g.players) {
        revive(g, q);
        q.over = Math.max(q.over, 250);
      }
  }
}
function systems(g) {
  g.link = g.link.filter((q) => g.t - q.t < 240);
  if (g.chorus) g.chorus--;
  if (g.freeze) {
    g.freeze--;
    if (g.t % 30 === 0) for (let e of g.enemies) damage(g, e, 38, g.players[0]);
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
          bullet(g, q, b.x, b.y, 0, 10, 36, 2, { hom: 1 });
          fx(g, "spark", b.x, b.y, "#ffdd43", 19, 14);
        }
    }
    if (q.lance) {
      q.lance--;
      for (let b of g.bad) if (b.y < q.y && Math.abs(q.x - b.x) < 48) b.dead = true;
      if (g.t % 4 === 0)
        for (let e of g.enemies)
          if (e.y < q.y && Math.abs(e.x - q.x) < e.r + 48) damage(g, e, 63, q);
    }
    if (q.eclipse) {
      q.eclipse--;
      const center = { x: 240, y: 235 };
      for (let b of g.bad) if (near(b, center, 188)) b.dead = true;
      if (g.t % 8 === 0)
        for (let e of g.enemies) if (near(e, center, e.r + 201)) damage(g, e, 41, q);
    }
  }
  for (let s of g.salvos) {
    let p = g.players.find((q) => q.s === s.o) || g.players[0];
    if (--s.left % 20 === 0) {
      let e = target(g, p, true);
      if (!e) continue;
      fx(g, "pop", e.x, e.y, "#ff713a", 84, 27);
      fx(g, "ring", e.x, e.y, "#ffd759", 108, 24);
      for (let q of g.enemies) if (near(e, q, 108 + q.r)) damage(g, q, 158, p);
    }
  }
  g.salvos = g.salvos.filter((s) => s.left > 0);
}
