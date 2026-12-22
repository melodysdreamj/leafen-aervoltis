const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hullNames = ["ship", "boss", "module", "site"];
function craft(c, i, x, y, w, a = 0) {
  const group = i < 4 ? 0 : i < 9 ? 1 : i < 12 ? 2 : 3;
  gallery.hull(c, hullNames[group] + (i - [0, -1, 9, 12][group]), x, y, w, a);
}
function glow(c, x, y, r, col) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, col + "cd");
  grad.addColorStop(0.35, col + "66");
  grad.addColorStop(1, col + "00");
  rect(c, x - r, y - r, 2 * r, 2 * r, grad);
}
function line(c, x, y, tx, ty, col, w) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(tx, ty);
  c.stroke();
}
function effects(c, f, t) {
  const { x, y, r } = f,
    a = f.a / f.d;
  if (f.k !== "wreck" && f.k !== "take") return ordnance.collision(c, f, t);
  c.save();
  c.globalAlpha = clamp(1 - a, 0, 1);
  if (f.k === "take") {
    let label = [L("주무기"), L("보조무기"), L("궁극기 +32%"), L("내구도 +1")][f.c];
    if (f.c < 2)
      label +=
        f.x2 === 10 ? ` ${L("최종 진화")}` : f.x2 === 4 ? ` ${L("특화 개방")}` : " Lv." + f.x2;
    txt(c, label, clamp(x, 70, 406), y - a * 62, 16, inks[f.c], "center");
  } else if (f.k === "wreck") {
    let py = y + f.a * 1.74;
    dot(c, x, py, r, "#111423cc");
    for (let i = 0; i < 9; i++) {
      let q = i * 2.4;
      rect(c, x + cos(q) * r * 0.71, py + sin(q) * r * 0.7, 8, 8, "#31252a");
    }
    glow(c, x, py, 32, "#ff7428");
    for (let j = 0; j < 6; j++)
      dot(c, x + sin(t * 0.04 + j) * 8, py - ((t + j * 9) % 55), 7 + j, "#1417299d");
  }
  c.restore();
}
function paintEnemy(c, g, e) {
  if (e.hp <= 0) return;
  const t = g.t,
    boss = e.k === 4,
    part = e.k === 9,
    ground = e.k >= 5 && e.k <= 8,
    x = e.x,
    y = e.y;
  let w = boss ? 198 : e.r * (part ? 2.72 : ground ? 2.33 : 2.9);
  let art = () => {
    if (ground || part) craft(c, part ? e.module : 12 + [0, 1, 2, 3][e.k - 5], x, y, w);
    else if (e.k >= 10) gallery.hull(c, e.k === 10 ? "mid" + g.map : "wing" + (e.k === 19 ? 5 : e.k - 11), x, y, w);
    else sprite(c, boss ? 8 + g.map : 4 + e.k, x, y, w, e.v * -0.1);
  };
  if (boss) {
    for (let j of [-1, 1]) {
      let pod = g.enemies.find((q) => q.k === 9 && q.wing === j && q.hp > 0);
      if (pod) {
        line(c, x, y, pod.x, pod.y, "#121228", 23);
        line(c, x, y, pod.x, pod.y, "#8189a3", 12);
        line(c, x, y, pod.x, pod.y, "#ffbb44", 3);
      } else {
        glow(c, x + j * 70, y, 23, "#ff6722");
        for (let r = 1; r < 6; r++)
          dot(c, x + j * (71 + sin(t * 0.1) * r), y - r * 7, 6, "#22223899");
      }
    }
  }
  c.globalAlpha = boss ? 1 : 1 - 0.88 * (e.cloak || 0);
  dot(c, x + 6, y + 12, e.r, "#01061c66");
  if (e.elite) dot(c, x, y, e.r * 1.5 + 2 * sin(t * 0.1), eliteInks[e.elite], 2.6);
  if (e.barrier > 0 || e.veil) dot(c, x, y, e.r * 1.35, "#6aa5ffcc", 2.4);
  if (e.k === 18) dot(c, x, y, 175, "#3cffd018");
  if (e.k === 11 && e.dash && e.fuse < 38)
    line(c, x, y, x + sin(e.aim) * 420, y + cos(e.aim) * 420, "#ff3c3c88", 3);
  if (e.burn > 0) glow(c, x, y, e.r * 1.3, "#ff7a28");
  if (e.ice) dot(c, x, y, e.r * 1.1, "#8aefff99", 3);
  art();
  if (e.hit > 2) {
    c.globalCompositeOperation = "lighter";
    c.globalAlpha *= 0.56;
    art();
    c.globalCompositeOperation = "source-over";
  }
  c.globalAlpha = 1;
  if (boss) {
    if (e.guard || g.enemies.some((q) => q.k === 9 && q.hp > 0)) {
      dot(c, x, y, 79, "#6cadee25");
      dot(c, x, y, 79, "#8ae6ff99", 1.6);
    }
    let col = ["", "#ff412f", "#ffac34", "#ed65ff"][e.phase];
    glow(c, x, y, 30 + 7 * sin(t * 0.19), col);
    dot(c, x, y, 11, col);
    dot(c, x, y, 6, "#fff8e4");
  } else if (e.k > 1 && !(e.cloak > 0.4)) {
    const b = part ? 26 : 20;
    rect(c, x - b - 1, y - w * 0.45 - 1, b * 2 + 2, 6, "#02112c");
    rect(c, x - b, y - w * 0.45, (b * 2 * e.hp) / e.max, 4, part ? "#fb5097" : "#ff9d3b");
  }
  if (ground || part) {
    dot(c, x + w * 0.31, y - w * 0.33, 3, t % 36 < 15 ? "#ff5857" : "#ffcd74");
  }
}
function pilotArt(c, g, p, me, range) {
  let t = g.t,
    x = p.x,
    y = p.y,
    col = colors[p.s];
  if (!p.hp) {
    dot(c, x, y, 38, "#062034bc");
    dot(c, x, y, 35, "#69efae", 1);
    c.strokeStyle = "#7cffad";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y, 33, -PI / 2, (PI * 2 * p.rescue) / 90 - PI / 2);
    c.stroke();
    txt(c, `+ ${L("구조")}`, x, y + 5, 15, "#b2ffcc", "center");
    return;
  }
  if (p.l[6]) glow(c, x, y + 4, 40, paints[p.l[6]][1]);
  if (p.reflect) dot(c, x, y, 62, "#ffdf58", 3);
  if (p.eclipse) ordnance.eclipse(c, t);
  if (p.lance) ordnance.lance(c, x, y, t);
  if ((p.inv || p.over) && !range) {
    dot(c, x, y, 33, p.over ? "#63fff931" : "#83cdff21");
    dot(c, x, y, 32 + 2 * sin(t * 0.18), "#dcfaffaa", 2);
  }
  if (p.inv % 10 > 6 && !range) c.globalAlpha = 0.58;
  if (p.s !== me) c.globalAlpha = 0.73;
  for (let j of [-1, 1]) {
    ordnance.engine(c, x + j * 8, y + 16, t, p.over ? "#ffd23c" : "#39deff");
    if (p.l[1] !== 2) ordnance.pod(c, p, j);

    if (t % 9 < 6 && p.l[0] === 0)
      rect(c, x + j * (18 + (t % 9) * 2), y + 6 + (t % 9) ** 2 * 0.6, 2, 5, "#ffdf59");
  }
  ordnance.muzzle(c, p, t);
  craft(c, p.l[5], x, y, 61, p.bank || 0);
  c.globalAlpha = 1;
  satellites(g, p, (b) => ordnance.drone(c, b.x, b.y, b.r, t));
  for (let i = 0; i < (p.guard || 0); i++) dot(c, x, y, 38 + i * 8, "#6aa5ffd0", 2.4);
  if (p.has?.size)
    escorts(g, p, (q) => {
      if (q.sun) {
        glow(c, q.x, q.y, 26, "#ff9a3c");
        dot(c, q.x, q.y, 9, "#fff0b0");
      } else craft(c, 0, q.x, q.y, 24);
    });
  if (!range) {
    dot(c, x, y, 5, "#02122d");
    dot(c, x, y, 3.5, "white");
    if (p.slow) dot(c, x, y, 8, "#a6ffff", 1);
    if (g.players.length > 1 || t < 135)
      txt(
        c,
        p.s === me ? "▼ " + L("나") : p.s + 1 + "P",
        x,
        y - 39,
        12,
        p.s === me ? "#fff" : col,
        "center",
      );
  }
}
const canvas = $("game"),
  ctx = canvas.getContext("2d");
function sprite(c, i, x, y, w, bank = 0) {
  if (i >= 13) craft(c, i - 9, x, y, w, bank);
  else gallery.hull(c, i < 8 ? "foe" + (i - 4) : "boss" + (i - 8), x, y, w, bank);
}
function mapTile(c, i, t, w = 480, h = 720) {
  const sheet = gallery.strip(i, w < 480 ? 480 : 768);
  if (sheet) {
    const H = round((sheet.height * w) / sheet.width);
    for (let y = (floor(t * 1.74) % H) - H; y < h; y += H) c.drawImage(sheet, 0, y, w, H + 1);
    return;
  }
  rect(c, 0, 0, w, h, "#0d2b46");
}
function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function dot(c, x, y, r, color, stroke = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, PI * 2);
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = color;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function txt(c, s, x, y, n = 14, color = "white", align = "left") {
  c.font = "900 " + n + 'px "Malgun Gothic", Arial, sans-serif';
  c.textAlign = align;
  c.strokeStyle = "#03122b";
  c.lineWidth = 3;
  const limit =
    align === "center"
      ? x === 0
        ? 398
        : Math.max(80, Math.min(x, 480 - x) * 2 - 8)
      : x === 335
        ? 80
        : x === 13
          ? 155
          : 430;
  c.strokeText(s, x, y, limit);
  c.fillStyle = color;
  c.fillText(s, x, y, limit);
}
const items = ["P", "S", "X", "+"],
  inks = ["#ff7835", "#4ebdff", "#ffce29", "#50ee98"];
function drawWorld(c, g, me, range = false) {
  let t = g.t;

  for (let f of g.fx) if (f.k === "wreck") effects(c, f, t);
  for (let e of g.enemies) paintEnemy(c, g, e);
  ordnance.volley(c, g, me);
  for (let f of g.fx) if (f.k !== "wreck" && f.k !== "take") effects(c, f, t);
  if (g.freeze) rect(c, 0, 0, 480, 720, "#64dcff1b");
  for (let p of g.players) if (p.s !== me) pilotArt(c, g, p, me, range);
  for (let p of g.players) if (p.s === me) pilotArt(c, g, p, me, range);
  if (g.chorus) {
    let col = g.unison === 4 ? "#ffdc50" : "#85ffff";
    for (let p of g.players)
      if (p.hp) {
        line(c, p.x, p.y - 16, 240, 142, col + "50", 18);
        line(c, p.x, p.y - 16, 240, 142, "#fffc", 3);
      }
    glow(c, 240, 142, 119, col);
  }
  for (const d of g.drops) ordnance.pickup(c, d, t, inks[d.k], items[d.k]);
  for (let f of g.fx) if (f.k === "take") effects(c, f, t);
  for (const b of g.bad) ordnance.hazard(c, b);
  for (const z of g.lasers || []) ordnance.laser(c, z, t);
}
// Plain canvas version of the field, used without WebGL2 or after a lost context.
function paintClassic(c, g, me) {
  c.setTransform(2, 0, 0, 2, 0, 0);
  rect(c, 0, 0, 480, 720, "#041731");
  c.save();
  let shake = reduceMotion
    ? 0
    : Math.min(
        5,
        g.fx.reduce(
          (n, f) =>
            n + ((f.k === "pop" || f.r > 620) && f.a < 10 ? f.r * 0.038 * (1 - f.a * 0.1) : 0),
          0,
        ),
      );
  c.translate(shake * sin(g.t * 2), shake * cos(g.t * 1.7));
  mapTile(c, g.map, g.t);
  for (let i = 0; i < 44; i++) {
    let x = (i * 337 + sin(g.t * 0.019 + i) * 9 + 480) % 480,
      y = (i * 413 + g.t * (2 + (i % 4))) % 720;
    if (g.map === 7) line(c, x, y, x + 3, y + 3, "#ffbadebf", 2.5);
    else if (g.map === 6) line(c, x, y, x - 4, y + 20, "#c8fcff7d", 1);
    else rect(c, x, y, 1.5, (i % 4) + 2, g.map === 4 ? "#ff9933" : "#fff7");
  }
  rect(c, 0, 0, 480, 720, g.map >= 5 ? "#03133183" : "#03133374");
  drawWorld(c, g, me);
  c.restore();
}
// Lettering and gauges that belong to actors. They stay sharp on the HUD canvas.
function callouts(c, g, me, range = false) {
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.k === 4 || e.cloak > 0.4) continue;
    if (e.mark > 0) reticle(c, e);
    if (e.elite && !range) txt(c, L(eliteNames[e.elite]), e.x, e.y - e.r * 1.4 - 9, 11, eliteInks[e.elite], "center");
    if ((e.k < 2 && !e.elite) || e.k === 11 || e.k === 19 || e.k === 10) continue;
    const part = e.k === 9,
      w = e.r * (part ? 2.72 : e.k >= 5 ? 2.33 : 2.9),
      b = part ? 26 : 20,
      y = e.y - w * 0.45 - 2;
    rect(c, e.x - b - 1, y - 1, b * 2 + 2, 5, "#020a1bd9");
    rect(c, e.x - b, y, b * 2 * clamp(e.hp / e.max, 0, 1), 3, part ? "#ff5a9d" : "#ffab45");
    rect(c, e.x - b, y, b * 2 * clamp(e.hp / e.max, 0, 1), 1, "#ffffff8c");
  }
  for (const f of g.fx) if (f.k === "take") effects(c, f, g.t);
  for (const z of g.lasers || [])
    if (z.a >= 0 && z.a <= 55 && z.w === undefined && !(z.y > 0)) {
      const s = 1 + 0.12 * sin(z.a * 0.5);
      c.save();
      c.translate(z.x, 494);
      c.scale(s, s);
      plate(c, [0, -17, 15, 10, -15, 10], "#ff2a48", "#2a0511");
      txt(c, "!", 0, 7, 19, "#fff", "center");
      c.restore();
    }
  if (range) return;
  for (const p of g.players) {
    if (!p.hp) txt(c, `+ ${L("구조")}`, p.x, p.y + 5, 15, "#b2ffcc", "center");
    else if (g.players.length > 1 || g.t < 135)
      txt(
        c,
        p.s === me ? "▼ " + L("나") : p.s + 1 + "P",
        p.x,
        p.y - 39,
        12,
        p.s === me ? "#fff" : colors[p.s],
        "center",
      );
  }
}
// The corners of a lock on a marked machine.
function reticle(c, e) {
  const r = e.r * 1.25 + 5;
  c.strokeStyle = "#ff4a3c";
  c.lineWidth = 2;
  c.beginPath();
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      c.moveTo(e.x + i * r, e.y + j * (r - 8));
      c.lineTo(e.x + i * r, e.y + j * r);
      c.lineTo(e.x + i * (r - 8), e.y + j * r);
    }
  c.stroke();
}
function plate(c, pts, fill, edge) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = 4;
  c.strokeStyle = edge;
  c.stroke();
  c.fillStyle = fill;
  c.fill();
}
// A bar with slanted ends.
function slant(c, x, y, w, h, fill, k = 5) {
  if (w <= 0) return;
  c.beginPath();
  c.moveTo(x + k, y);
  c.lineTo(x + w + k, y);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
const bossGauge = { i: 0, shown: 1, wait: 0 };
function flightDeck(c, g, p) {
  // Kept short and light: new arrivals must be visible under it.
  let sh = c.createLinearGradient(0, 0, 0, 56);
  sh.addColorStop(0, "#010a1cc4");
  sh.addColorStop(0.5, "#010a1c70");
  sh.addColorStop(1, "#010a1c00");
  rect(c, 0, 0, 480, 56, sh);
  txt(c, pad(g.map + 1) + "   " + stages[g.map][0], 13, 24, 15, "#c8f6ff");
  txt(c, g.score.toString().padStart(8, "0"), 240, 26, 22, "#fff", "center");
  if (g.combo > 1) txt(c, g.combo + " HIT", 419, 25, 15, "#ffda45", "right");
  let boss = g.enemies.find((e) => (e.k === 4 || e.k === 10) && e.hp > 0);
  if (boss) {
    const v = boss.hp / boss.max;
    if (bossGauge.i !== boss.i) Object.assign(bossGauge, { i: boss.i, shown: 1 });
    bossGauge.shown = Math.max(v, bossGauge.shown - Math.max(0.0012, (bossGauge.shown - v) * 0.05));
    slant(c, 11, 38, 452, 11, "#02081ad9");
    slant(c, 14, 40, 444, 7, "#35102b", 3);
    slant(c, 14, 40, 444 * bossGauge.shown, 7, "#ffe9c4", 3);
    const heat = c.createLinearGradient(14, 0, 458, 0);
    heat.addColorStop(0, "#ff2f6b");
    heat.addColorStop(0.55, "#ff5136");
    heat.addColorStop(1, "#ffb03b");
    slant(c, 14, 40, 444 * v, 7, heat, 3);
    slant(c, 15, 40, 444 * v - 1, 2, "#ffffff70", 1);
    if (boss.k === 4) for (let j of [0.33, 0.67]) rect(c, 15 + 444 * j, 38, 2.5, 11, "#050b1f");
    txt(
      c,
      boss.k === 10 ? L("중간 보스") : stages[g.map][1] + "   /   " + L("단계") + " " + boss.phase,
      240,
      65,
      14,
      "#fff",
      "center",
    );
  }
  rect(c, 0, 690, 480, 30, "#020b1fe6");
  const rim = c.createLinearGradient(0, 0, 480, 0);
  rim.addColorStop(0, "#5fd8ff");
  rim.addColorStop(0.45, "#5fd8ff30");
  rim.addColorStop(1, "#ffce2360");
  rect(c, 0, 690, 480, 1, rim);
  const cell = 97 / p.max,
    low = p.hp === 1 && g.t % 40 < 20;
  for (let i = 0; i < p.max; i++) {
    const on = i < p.hp;
    slant(c, 9 + i * cell, 700, cell - 2.4, 11, on ? (low ? "#fff" : "#ff5a4e") : "#26334f", 3);
    if (on) slant(c, 10 + i * cell, 700, cell - 3.4, 4, "#ffffff66", 1);
  }
  txt(c, "P " + p.m + "    S " + p.b, 119, 711, 14, "#87eaff");
  slant(c, 207, 700, 119, 11, "#26334f", 4);
  const ripe = p.u >= 100,
    gold = c.createLinearGradient(207, 0, 326, 0);
  gold.addColorStop(0, "#ff9d1c");
  gold.addColorStop(1, "#ffe45c");
  slant(c, 207, 700, p.u * 1.19, 11, gold, 4);
  slant(c, 208, 700, p.u * 1.19 - 1, 4, "#ffffff73", 1);
  if (ripe && !reduceMotion) {
    const x = (g.t * 2.4) % 170;
    c.save();
    c.beginPath();
    c.rect(209, 700, 119, 11);
    c.clip();
    slant(c, 180 + x, 700, 13, 11, "#ffffffb0", 6);
    c.restore();
  }
  for (let i = 1; i < 4; i++) rect(c, 209 + i * 29.75, 700, 1, 11, "#04102a80");
  txt(c, ripe ? L("출격 준비") : floor(p.u) + "%", 335, 712, 14, "#ffdb31");
  if (g.chorus) {
    let col = g.unison === 4 ? "#ffe055" : "#75ffef";
    c.save();
    c.translate(240, 272);
    c.transform(1, 0, -0.19, 1, 0, 0);
    const plate = c.createLinearGradient(-210, 0, 210, 0);
    plate.addColorStop(0, "#04142d00");
    plate.addColorStop(0.2, "#04142dde");
    plate.addColorStop(0.8, "#04142dde");
    plate.addColorStop(1, "#04142d00");
    rect(c, -210, -25, 420, 48, plate);
    rect(c, -172, -25, 344, 2, col);
    rect(c, -172, 22, 344, 2, col);
    for (let i of [-1, 1])
      for (let j = 0; j < 3; j++) rect(c, i * (142 + j * 10) - 3, -16, 6, 30, col);
    txt(
      c,
      g.unison === 4 ? "AERVOLTIS" : L("연계 폭발") + "  ×" + g.unison,
      0,
      8,
      27,
      col,
      "center",
    );
    c.restore();
  }
  if (g.link.length && g.players.length > 1 && !g.chorus)
    txt(
      c,
      `${L("합동기 연결")}  ` + ((240 - (g.t - g.link[0].t)) / 60).toFixed(1) + L("초"),
      240,
      668,
      16,
      "#90fffb",
      "center",
    );
  if (p.flash && !g.chorus) txt(c, ults[p.l[2]][0], 240, 540, 20, ults[p.l[2]][1], "center");
  if (!p.hp)
    txt(
      c,
      L("구조 대기 · 동료가 기체 근처에 머무르면 부활합니다"),
      240,
      111,
      15,
      "#abffdc",
      "center",
    );
  if (g.warning || (g.win && g.win - g.t < 95) || g.t < 90) {
    let top = g.win
      ? L("작전 성공")
      : !p.hp
        ? L("관전")
        : g.warning
          ? "⚠ " + L("경고")
          : L("전장") + "  " + pad(g.map + 1);
    // The plate opens like a shutter, a hazard band runs along a warning.
    const age = g.win ? 95 - (g.win - g.t) : g.warning ? g.legAt || 20 : g.t,
      open = reduceMotion ? 1 : clamp(age / 11, 0, 1),
      h = 50 * open,
      tint = g.warning ? "#ff4a44" : "#5fd8ff",
      plate = c.createLinearGradient(0, 0, 480, 0);
    plate.addColorStop(0, "#030d22d9");
    plate.addColorStop(0.5, g.warning ? "#26071af0" : "#06193af0");
    plate.addColorStop(1, "#030d22d9");
    rect(c, 0, 337 - h, 480, h * 2, plate);
    c.save();
    c.beginPath();
    c.rect(0, 337 - h, 480, 5);
    c.rect(0, 332 + h, 480, 5);
    c.clip();
    if (g.warning)
      for (let x = -30 + ((g.t * 0.8) % 24); x < 510; x += 24) {
        slant(c, x, 337 - h, 12, 5, tint, 6);
        slant(c, x, 332 + h, 12, 5, tint, 6);
      }
    else {
      rect(c, 0, 337 - h, 480, 1.5, tint);
      rect(c, 0, 335.5 + h, 480, 1.5, tint);
    }
    c.restore();
    if (open === 1) {
      txt(c, top, 240, 333, 31, g.warning ? "#ff735d" : "#ffdc38", "center");
      txt(
        c,
        g.win ? L("작전 성공") : !p.hp ? L("편대원 관전 중") : stages[g.map][g.warning ? 1 : 0],
        240,
        365,
        18,
        "white",
        "center",
      );
    }
  }
}
function paint(g, me) {
  const c = ctx,
    p = g.players.find((p) => p.s === me) || g.players[0];
  if (!p) return;
  const rich = stagecraft.frame(g, me),
    w = rich
      ? clamp(round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 3)), 480, 1440)
      : 960;
  if (canvas.width !== w) {
    canvas.width = w;
    canvas.height = w * 1.5;
  }
  if (rich) {
    c.setTransform(w / 480, 0, 0, w / 480, 0, 0);
    c.clearRect(0, 0, 480, 720);
    callouts(c, g, me);
  } else paintClassic(c, g, me);
  ambience(g);
  flightDeck(c, g, p);
}
function preview(c, g) {
  let p = g.players[0];
  g.t++;
  p.x = 135 + sin(g.t * 0.024) * 29;
  p.y = 375;
  if (g.t % 39 === 1) {
    let e = enemy(g, 2, 51 + ((g.t * 7) % 171), 29);
    e.hp = e.max = 430;
  }
  for (let e of g.enemies) {
    e.y += 1.55;
    e.hit--;
  }
  if (g.t % 280 === 64 && (tab === 2 || tab === 4)) {
    p.u = 100;
    ultimate(g, p);
  }
  systems(g);
  if (p.over) p.over--;
  shoot(g, p);
  modTick(g, p);
  stepShots(g);
  g.enemies = g.enemies.filter((e) => e.y < 321 && e.hp > 0);
  g.fx = g.fx.filter((f) => ++f.a < f.d);
  const rich = stagecraft.range(c, g);
  c.setTransform(2, 0, 0, 2, 0, 0);
  if (rich) callouts(c, g, 0, true);
  else {
    rect(c, 0, 0, 270, 440, "#021129");
    for (let i = 0; i < 16; i++) {
      rect(c, 0, i * 32 + (g.t % 32), 270, 1, "#17315b");
      rect(c, i * 32, 0, 1, 440, "#17315b");
    }
    drawWorld(c, g, 0, true);
  }
  txt(c, L("테스트 비행") + "    /    LV. " + p.m, 14, 24, 13, "#86dcff");
}
