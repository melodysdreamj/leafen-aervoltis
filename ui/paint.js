const frontier = $("frontier"),
  fleet = $("armada");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
function craft(c, i, x, y, w, a = 0) {
  if (!fleet.naturalWidth) return;
  const row = floor(i / 4),
    col = i % 4,
    sw = fleet.naturalWidth / 1254,
    sh = fleet.naturalHeight / 1254;
  let sx = [0, 319, 627, 940][col],
    sy = [0, 288, 591, 924][row],
    h = [280, 294, 327, 315][row];
  if (i === 5) h = 332;
  if (i === 6) sx = 627;
  if (i === 7) sy = 293;
  if (i === 8) sy = 586;
  if (i === 13) sy = 920;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.drawImage(
    fleet,
    sx * sw,
    sy * sh,
    310 * sw,
    h * sh,
    -w / 2,
    (-w * h) / 620,
    w,
    (w * h) / 310,
  );
  c.restore();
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
  dot(c, x + 6, y + 12, e.r, "#01061c66");
  if (e.ice) dot(c, x, y, e.r * 1.1, "#8aefff99", 3);
  art();
  if (e.hit > 2) {
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 0.56;
    art();
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  if (boss) {
    if (e.guard || g.enemies.some((q) => q.k === 9 && q.hp > 0)) {
      dot(c, x, y, 79, "#6cadee25");
      dot(c, x, y, 79, "#8ae6ff99", 1.6);
    }
    let col = ["", "#ff412f", "#ffac34", "#ed65ff"][e.phase];
    glow(c, x, y, 30 + 7 * sin(t * 0.19), col);
    dot(c, x, y, 11, col);
    dot(c, x, y, 6, "#fff8e4");
  } else if (e.k > 1) {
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
  ctx = canvas.getContext("2d"),
  maps = $("maps"),
  jets = $("jets");
function sprite(c, i, x, y, w, bank = 0) {
  if (i >= 13) return craft(c, i - 9, x, y, w, bank);
  if (!jets.naturalWidth) return;
  let row = floor(i / 4),
    sx = [4, 366, 726, 1087][i % 4],
    sy = [6, 356, 647][row],
    sw = 355,
    sh = [326, 282, 412][row];
  c.save();
  c.translate(x, y);
  c.rotate(bank);
  if (i === 12) {
    c.filter = "hue-rotate(127deg) saturate(2)";
    sy = 647;
    sx = 4;
    sh = 412;
  }
  c.drawImage(jets, sx, sy, sw, sh, -w / 2, (-w * sh) / sw / 2, w, (w * sh) / sw);
  c.restore();
}
function mapTile(c, i, t, w = 480, h = 720) {
  const terrain = i >= 5 ? frontier : maps;
  i %= 5;
  if (!terrain.naturalWidth) return;
  const sx = [1, 309, 616, 925, 1231][i],
    H = round((1024 * w) / 302),
    dy = floor(t * 1.74) % H;
  c.save();
  c.imageSmoothingEnabled = false;
  for (let y = dy - H, j = floor((t * 1.74) / H); y < h; y += H, j++) {
    c.save();
    c.translate(0, y);
    if (j % 2) {
      c.translate(0, H);
      c.scale(1, -1);
    }
    c.drawImage(terrain, sx, 0, 302, 1024, 0, 0, w, H + 1);
    c.restore();
  }
  c.restore();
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
function paint(g, me) {
  const c = ctx,
    p = g.players.find((p) => p.s === me) || g.players[0];
  if (!p) return;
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
  let sh = c.createLinearGradient(0, 0, 0, 73);
  sh.addColorStop(0, "#00122efc");
  sh.addColorStop(1, "#00122e00");
  rect(c, 0, 0, 480, 74, sh);
  txt(c, pad(g.map + 1) + "   " + stages[g.map][0], 13, 24, 15, "#c8f6ff");
  txt(c, g.score.toString().padStart(8, "0"), 240, 26, 22, "#fff", "center");
  if (g.combo > 1) txt(c, g.combo + " HIT", 419, 25, 15, "#ffda45", "right");
  let boss = g.enemies.find((e) => e.k === 4 && e.hp > 0);
  if (boss) {
    rect(c, 15, 40, 450, 7, "#280e30");
    rect(c, 15, 40, (450 * boss.hp) / boss.max, 7, "#ff4242");
    for (let j of [1, 2]) rect(c, 15 + j * 150, 40, 3, 7, "#151523");
    txt(
      c,
      stages[g.map][1] + "   /   " + L("단계") + " " + boss.phase,
      240,
      65,
      14,
      "#fff",
      "center",
    );
  }
  rect(c, 0, 692, 480, 28, "#04132def");
  for (let i = 0; i < p.max; i++)
    rect(c, 10 + i * (97 / p.max), 701, 97 / p.max - 2, 10, i < p.hp ? "#ff6759" : "#49546b");
  txt(c, "P " + p.m + "    S " + p.b, 119, 711, 14, "#87eaff");
  rect(c, 209, 702, 117, 8, "#445375");
  rect(c, 209, 702, p.u * 1.17, 8, "#ffce23");
  txt(c, p.u >= 100 ? L("출격 준비") : floor(p.u) + "%", 335, 712, 14, "#ffdb31");
  if (g.chorus) {
    let col = g.unison === 4 ? "#ffe055" : "#75ffef";
    c.save();
    c.translate(240, 272);
    c.transform(1, 0, -0.19, 1, 0, 0);
    rect(c, -172, -25, 344, 48, "#04142ddc");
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
    rect(c, 0, 288, 480, 99, "#06132dc9");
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
  if (g.t % 280 === 64 && tab === 2) {
    p.u = 100;
    ultimate(g, p);
  }
  systems(g);
  if (p.over) p.over--;
  shoot(g, p);
  stepShots(g);
  g.enemies = g.enemies.filter((e) => e.y < 321 && e.hp > 0);
  g.fx = g.fx.filter((f) => ++f.a < f.d);
  c.setTransform(2, 0, 0, 2, 0, 0);
  rect(c, 0, 0, 270, 440, "#021129");
  for (let i = 0; i < 16; i++) {
    rect(c, 0, i * 32 + (g.t % 32), 270, 1, "#17315b");
    rect(c, i * 32, 0, 1, 440, "#17315b");
  }
  drawWorld(c, g, 0, true);
  txt(c, L("테스트 비행") + "    /    LV. " + p.m, 14, 24, 13, "#86dcff");
}
