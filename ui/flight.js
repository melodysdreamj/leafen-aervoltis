"use strict";
let keys = 0,
  drag = null,
  ult = 0,
  game = null,
  heard = new Set(),
  mine = 0,
  runID = "",
  lastSeats = "",
  remotePlaying = false;
let guest = false,
  guestRoom = "",
  host = false,
  room = "",
  link = "",
  conn = null,
  epoch = 0,
  ready = false,
  slots = Array(4).fill(null),
  lastNet = 0,
  lastFrame = 0,
  lastMsg = 0,
  joinedAt = 0;
const framed = parent !== window,
  uid = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join(""),
  id = uid();
function control() {
  return { keys, x: drag ? round(drag.x) : -1, y: drag ? round(drag.y) : -1, ult };
}
function resetInput() {
  keys = 0;
  drag = null;
}
function skill() {
  if (mode !== "play") return;
  let p = game.players.find((p) => p.s === mine);
  if (!p?.hp) return;
  if (p.u < 100) {
    toast(`${L("궁극기 충전 중 ·")} ` + floor(p.u) + "%");
    return;
  }
  ult++;
  send();
}
$("skill").onpointerdown = (e) => {
  e.preventDefault();
  skill();
};
$("pause").onclick = pauseMenu;
const keymap = {
  KeyA: 1,
  KeyD: 2,
  KeyW: 4,
  KeyS: 8,
  ArrowLeft: 1,
  ArrowRight: 2,
  ArrowUp: 4,
  ArrowDown: 8,
  ShiftLeft: 16,
  ShiftRight: 16,
};
addEventListener("keydown", (e) => {
  if (e.code === "Escape" && !e.repeat) {
    if (mode === "play") pauseMenu();
    else panel.querySelector(".square")?.click();
    return;
  }
  if (mode !== "play") return;
  if (keymap[e.code]) {
    e.preventDefault();
    keys |= keymap[e.code];
  }
  if (e.code === "Space" || e.code === "KeyX") {
    e.preventDefault();
    if (!e.repeat) skill();
  }
});
addEventListener("keyup", (e) => (keys &= ~(keymap[e.code] || 0)));
addEventListener("blur", () => {
  resetInput();
  if (mode === "play" && !conn) pauseMenu();
});
const surface = $("field");
surface.onpointerdown = (e) => {
  if (e.target.closest("button")) return;
  let p = game?.players.find((p) => p.s === mine);
  if (!p) return;
  surface.setPointerCapture(e.pointerId);
  drag = { x: p.x, y: p.y, px: e.clientX, py: e.clientY, id: e.pointerId };
};
surface.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  let a = (480 / canvas.clientWidth) * 1.25;
  drag.x = clamp(drag.x + (e.clientX - drag.px) * a, 20, 460);
  drag.y = clamp(drag.y + (e.clientY - drag.py) * a, 54, 684);
  drag.px = e.clientX;
  drag.py = e.clientY;
};
surface.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
function launch() {
  if (
    conn &&
    (!host ||
      !slots[0] ||
      slots.filter(Boolean).length < 2 ||
      slots.some((p, i) => p && i && !p.ready))
  )
    return;
  game = world(stage);
  mine = 0;
  runID = uid();
  game.team = [];
  const people = conn ? slots : [{ load: loadout, id, ult }];
  let pos = 0;
  people.forEach((s, i) => {
    if (!s) return;
    let p = pilot(i, s.load);
    if (level === 0) {
      p.hp += 2;
      p.max += 2;
    }
    p.x = (480 * ++pos) / (people.filter(Boolean).length + 1);
    p.ult = s.ult;
    game.players.push(p);
    game.team[i] = s.id;
  });
  enter();
  send();
}
function enter() {
  boards.close();
  resetInput();
  theme = -1;
  heard.clear();
  mode = "play";
  rangeGame = null;
  $("tools").hidden = $("home").hidden = panel.hidden = true;
  $("field").hidden = false;
  document.activeElement?.blur();
  hudKey = "";
  lastFrame = performance.now();
}
let hudKey = "";
function hud(g, p) {
  if (!p) return;
  let key = [p.u >= 100, p.hp, p.m, p.b, !!p.over, ...g.players.map((q) => q.hp)].join();
  if (key === hudKey) return;
  hudKey = key;
  $("skill").innerHTML = icon("bolt");
  $("skill").classList.toggle("hot", p.u >= 100);
  $("skill").setAttribute("aria-label", L("궁극기"));
  const combo = links[pair(p.l)],
    active = power(p) >= 4 && support(p) >= 4;
  $("compact").innerHTML =
    "<b>" +
    ships[p.l[5]][0] +
    "　/　" +
    guns[p.l[0]][0] +
    " · " +
    subs[p.l[1]][0] +
    "</b><span>" +
    ults[p.l[2]][0] +
    "　" +
    (p.u >= 100 ? L("준비 완료") : L("충전 중")) +
    "</span>";
  $("roster").innerHTML = g.players
    .map(
      (q) =>
        '<div style="color:' +
        colors[q.s] +
        '">' +
        (q.s + 1) +
        "P　" +
        (q.hp ? "♥ " + q.hp : L("구조 대기")) +
        "</div>",
    )
    .join("");
  $("sidebar").innerHTML =
    "<em>MISSION　" +
    pad(g.map + 1) +
    "　/　" +
    calls[g.map] +
    "</em><h2>" +
    stages[g.map][0] +
    "</h2><p>" +
    stages[g.map][2] +
    "</p><hr>" +
    arsenal
      .map((a, i) => {
        let lv = i ? support(p) : power(p),
          w = a[p.l[i]];
        return (
          '<div class="stat"><canvas width="100" height="86"></canvas><div><em>' +
          labels[i] +
          (i === 2 ? "" : "　LV. " + lv) +
          '</em><h2 style="color:' +
          w[1] +
          '">' +
          w[0] +
          "</h2><p>" +
          (i === 2
            ? `X · ${L("스페이스")}`
            : lv === 10
              ? i
                ? auxEvo[p.l[1]]
                : evolution[p.l[0]][0]
              : w[3 + p.l[i + 3] * 2] + (lv >= 4 ? ` ${L("활성화")}` : " · Lv.4")) +
          "</p></div></div>"
        );
      })
      .join("") +
    '<br><div class="pass"><b>✦ ' +
    combo[0] +
    "</b><p>" +
    (active ? combo[1] : L("주·보조무기 모두 Lv.4에 개방")) +
    "</p></div>";
  $("sidebar")
    .querySelectorAll("canvas")
    .forEach((v, i) => {
      let c = v.getContext("2d");
      c.translate(50, 44);
      c.scale(2, 2);
      glow(c, 0, 0, 21, arsenal[i][p.l[i]][1]);
      if (i === 2) {
        dot(c, 0, 0, 16, ults[p.l[2]][1], 2);
        for (let j = 0; j < 6; j++) {
          c.rotate(PI / 3);
          streak(c, 0, -15, 3, 18, ults[p.l[2]][1]);
        }
      } else
        for (let j of [-1, 0, 1])
          drawShot(c, {
            k: p.l[i] + 16 * i,
            x: j * 11,
            y: -5 + 5 * Math.abs(j),
            vx: j * 0.34,
            vy: -1,
            a: 1,
            rocket: i,
          });
    });
  $("team").innerHTML =
    "<em>SQUADRON　/　" +
    g.players.length +
    "P</em><br><br>" +
    g.players
      .map(
        (q) =>
          '<div class="stat"><canvas width="100" height="100"></canvas><div><h2 style="color:' +
          colors[q.s] +
          '">' +
          (q.s + 1) +
          "P　" +
          ships[q.l[5]][0] +
          (q.s === mine ? ` · ${L("나")}` : "") +
          "</h2><p>" +
          (q.hp ? "◆ ".repeat(q.hp) : L("구조 대기")) +
          "</p></div></div>",
      )
      .join("") +
    `<hr><p>${L("이동　방향키 / WASD")}<br>${L("정밀 이동　Shift")}<br>${L("메뉴　Esc")}</p><hr><p>` +
    (g.players.length > 1
      ? `${L("구조　동료 곁에 1.5초 머물기")}<br>${L("합동기　4초 내 궁극기 연결")}`
      : `${L("주무기 P　보조무기 S")}<br>${L("궁극기 X　내구도 +")}`) +
    "</p>";
  $("team")
    .querySelectorAll("canvas")
    .forEach((v, i) => craft(v.getContext("2d"), g.players[i].l[5], 50, 50, 98));
}
// Quantize only flight visuals. The host retains full-precision collisions.
function encodeShots(list) {
  const a = new Uint8Array(list.length * 10),
    v = new DataView(a.buffer);
  for (let i = 0; i < list.length; i++) {
    let b = list[i],
      o = i * 10;
    v.setInt16(o, round(b.x));
    v.setInt16(o + 2, round(b.y));
    v.setInt8(o + 4, round(b.vx * 6));
    v.setInt8(o + 5, round(b.vy * 6));
    a[o + 6] = b.k;
    a[o + 7] = b.r;
    a[o + 8] = b.a;
    a[o + 9] = (b.o || 0) + (b.rocket ? 4 : 0) + 8 * (b.zone || 0);
  }
  return btoa(String.fromCharCode(...a));
}
function decodeShots(s, bad = false) {
  const a = Uint8Array.from(atob(s), (x) => x.charCodeAt(0)),
    v = new DataView(a.buffer),
    res = [];
  for (let i = 0; i < a.length; i += 10) {
    let z = a[i + 9];
    res.push({
      x: v.getInt16(i),
      y: v.getInt16(i + 2),
      vx: v.getInt8(i + 4) / 6,
      vy: v.getInt8(i + 5) / 6,
      k: a[i + 6],
      r: a[i + 7],
      a: a[i + 8],
      o: bad ? undefined : z % 4,
      rocket: z & 4,
      zone: z >> 3,
    });
  }
  return res;
}
function pack(g) {
  const { shots, bad, enemies, fx, ...rest } = g;
  const rows = fx
    .slice(-60)
    .map((f) => [
      f.i,
      f.k,
      round(f.x),
      round(f.y),
      f.c,
      round(f.r),
      f.d,
      f.a,
      round(f.x2),
      round(f.y2),
    ]);
  return {
    ...rest,
    fx: rows,
    shots: encodeShots(shots.slice(-1740)),
    bad: encodeShots(bad),
    enemies: enemies.map((e) => [
      e.i,
      round(e.x),
      round(e.y),
      e.k,
      e.r,
      Math.ceil(e.hp),
      e.max,
      e.ice,
      e.hit,
      e.v,
      e.phase,
      e.wing,
      e.module,
      e.guard,
    ]),
  };
}
function unpack(g) {
  g.shots = decodeShots(g.shots);
  g.bad = decodeShots(g.bad, true);
  g.fx = g.fx.map(([i, k, x, y, c, r, d, a, x2, y2]) => ({ i, k, x, y, c, r, d, a, x2, y2 }));
  g.enemies = g.enemies.map(
    ([i, x, y, k, r, hp, max, ice, hit, v, phase, wing, module, guard]) => ({
      i,
      x,
      y,
      k,
      r,
      hp,
      max,
      ice,
      hit,
      v,
      phase,
      wing,
      module,
      guard,
    }),
  );
  return g;
}
function send() {
  if (!conn) return;
  let msg = { id, host, ready, load: loadout, ...control() };
  if (host) msg.frame = JSON.stringify({ stage, level, runID, g: game && pack(game) });
  conn.send(JSON.stringify(msg));
  lastNet = performance.now();
}
function receive(str) {
  let data;
  try {
    data = JSON.parse(str);
  } catch {
    return;
  }
  if (!data?.slots) return;
  lastMsg = performance.now();
  slots = data.slots;
  let slot = slots.findIndex((q) => q?.id === id);
  if (slot < 0) return;
  mine = slot;
  if (mode === "connecting") lobby();
  if (!host && data.frame) {
    let f = JSON.parse(data.frame);
    stage = f.stage;
    level = f.level;
    remotePlaying = !!f.g;
    if (f.g && f.g.team[mine] === id) {
      let start = runID !== f.runID || !game;
      runID = f.runID;
      game = unpack(f.g);
      if (start) enter();
      else if (game.end) boards.summary(game);
      lastFrame = performance.now();
    } else if (game) {
      game = null;
      ready = false;
      $("field").hidden = true;
      lobby();
      send();
    }
  }
  if (!host && !slots[0] && game) {
    home();
    toast(L("편대장이 방을 나갔습니다."));
    return;
  }
  refreshLobby();
}
function disconnect() {
  epoch++;
  if (conn) {
    conn.send(JSON.stringify({ id, bye: true }));
    conn.close();
  }
  conn = null;
  host = false;
  link = "";
  ready = false;
  slots = Array(4).fill(null);
  mine = 0;
  remotePlaying = false;
  resetInput();
}
async function connect(name, leader) {
  disconnect();
  room = name;
  host = leader;
  let e = epoch;
  page(
    "connecting",
    "SQUADRON",
    L("편대 연결 중"),
    `<p>${L("리펜 서버에서 좌석을 확인하고 있습니다.")}</p>`,
    true,
  );
  try {
    const socket = await leaf.joinRoom(room);
    if (e !== epoch) {
      socket.close();
      return;
    }
    conn = socket;
    lastMsg = joinedAt = performance.now();
    socket.onMessage((s) => {
      if (e === epoch) receive(s);
    });
    socket.onClose(() => {
      if (e === epoch) {
        home();
        toast(L("방 연결이 종료됐습니다. 다시 참가하세요."));
      }
    });
    send();
  } catch (err) {
    if (e === epoch) {
      home();
      toast(
        err.code === "room_full"
          ? L("모든 좌석이 찼습니다.")
          : L("방에 입장하지 못했습니다. 초대 링크와 서버 연결을 확인하세요."),
      );
    }
  }
}
async function invite() {
  let e = epoch;
  try {
    if (!link) {
      let r = await leaf.guestLink(room, 120);
      if (e !== epoch) return;
      link = r.url;
      lobby();
    }
    try {
      await navigator.clipboard.writeText(link);
      toast(L("초대 링크를 복사했습니다."));
    } catch {
      $("url")?.select();
      toast(L("선택한 링크를 복사해서 보내세요."));
    }
  } catch {
    if ($("note"))
      $("note").textContent = L(
        "서버 관리에서 에어볼티스의 게스트 초대를 허용하세요. 멤버는 위 방 코드로 참가할 수 있습니다.",
      );
  }
}
renderTitle(false);
if (framed)
  leaf.context.then((c) => {
    if (!manualLanguage && mode === "home") {
      selectLanguage(c.language || "en");
      renderTitle(false);
    }
    if (c.guest) {
      guest = true;
      guestRoom = c.room;
      home();
      connect(c.room, false);
    }
  });
addEventListener("pagehide", disconnect);
setInterval(() => {
  if (!conn) return;
  let now = performance.now();
  if (now - lastMsg > 14500 || (now - joinedAt > 8500 && mode === "connecting")) {
    home();
    toast(L("방 연결 시간이 초과됐습니다."));
    return;
  }
  if (now - lastNet > (game && !game.end ? (host ? 61 : 48) : 450)) send();
}, 16);
let prev = 0,
  acc = 0;
function frame(now) {
  let dt = Math.min(100, now - prev);
  prev = now;
  acc += dt;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (rangeGame) preview(rangeCtx, rangeGame);
    if (game && (mode === "play" || (mode === "pause" && conn)) && !game.end) {
      if (host || !conn) {
        let controls = slots.slice();
        controls[0] = control();
        if (conn)
          game.players = game.players.filter(
            (p) => p.s === 0 || slots[p.s]?.id === game.team[p.s],
          );
        step(game, controls);
      } else if (now - lastFrame < 70) {
        for (let b of [...game.shots, ...game.bad]) {
          if (b.k === 2 && b.a >= 54 && b.a < 95 && b.o == null) continue;
          b.x += b.vx;
          b.y += b.vy;
        }
        for (let f of game.fx) f.a = Math.min(f.d, f.a + 1);
        if (game.freeze > 0)
          for (let b of game.bad) {
            b.x -= b.vx * 0.75;
            b.y -= b.vy * 0.75;
          }
      }
    }
  }
  if (game && (mode === "play" || mode === "pause")) {
    let p = game.players.find((p) => p.s === mine);
    paint(game, mine);
    hud(game, p);
    if (mode === "play" || conn) soundtrack(game, p);
    if (game.end) {
      cadence(game.end > 0);
      if (host) send();
      results();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
