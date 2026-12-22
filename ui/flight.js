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
// The room on the server beats steadily and now and then starts over. Then it
// is silent for some seconds and has forgotten everyone: the flight waits,
// every screen names the seat it had, and it goes on.
let born = 0,
  resting = false,
  gatherUntil = 0,
  back = [],
  seated = false,
  beaten = false,
  held = false,
  waited = false,
  holdFrom = 0,
  sentKey = "";
// The leader stops soon, so that nobody misses a part of the flight and no
// screen jumps. A busy server may be late by a second: the message only comes
// when it lasts longer.
const SILENT = 300,
  LASTS = 1000;
const framed = parent !== window,
  uid = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join(""),
  id = uid();
function control() {
  return {
    keys,
    x: drag ? round(drag.x) : -1,
    y: drag ? round(drag.y) : -1,
    ult,
    pick: cockpit.code,
  };
}
const aloft = () => !!game && !game.end;
// Whether the flight of a squadron stands still right now.
function onHold(now) {
  if (!conn || !aloft()) return false;
  if (resting || now - lastMsg > SILENT) return true;
  return host ? now < gatherUntil && game.players.some((p) => !back[p.s]) : held;
}
// Outside a flight the room may start over too: in the lobby, on the map.
const roomQuiet = (now) => !!conn && born > 0 && !aloft() && (resting || now - lastMsg > 1.5 * LASTS);
function resetInput() {
  keys = 0;
  drag = null;
}
function skill() {
  if (mode !== "play" || game.draft) return;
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
  if (!$("reveal").hidden) {
    if (["Escape", "Enter", "Space"].includes(e.code) && !e.repeat) {
      e.preventDefault();
      if (e.code === "Escape") closeReveal();
      else revealNext();
    }
    return;
  }
  if (e.code === "Escape" && !e.repeat) {
    if (mode === "play") pauseMenu();
    else panel.querySelector(".square")?.click();
    return;
  }
  if (mode !== "play") return;
  if (cockpit.key(e)) return e.preventDefault();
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
  if (mode === "play" && !conn && !game?.end) pauseMenu();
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
// Reads the seed of a flight from the device, so no two are alike.
const newSeed = () => crypto.getRandomValues(new Int32Array(1))[0];
let entered = 0,
  roused = false;
// Only what is open takes off, whatever a screen left behind.
const flightLoad = () => fitLoadout(logbook.career, loadout);
function launch(aid = false) {
  if (
    conn &&
    (!host ||
      !slots[0] ||
      slots.filter(Boolean).length < 2 ||
      slots.some((p, i) => p && (p.build !== BUILD || (i && !p.ready))))
  )
    return;
  if (!mayFly(logbook.career, stage, level)) return mapsMenu();
  const { own } = view(logbook.career);
  loadout = flightLoad();
  helped = aid && !conn;
  game = world(stage, false, newSeed());
  mine = 0;
  runID = uid();
  game.team = [];
  const people = conn ? slots : [{ load: loadout, id, ult, pool: poolText(own.modules) }];
  let pos = 0;
  people.forEach((s, i) => {
    if (!s) return;
    let p = pilot(i, s.load);
    p.pool = readPool(s.pool);
    p.bonus = (level === 0 && stage !== ENDLESS ? 2 : 0) + (helped ? 3 : 0);
    if (helped) {
      p.help = 0.25;
      p.guard = 1;
    }
    refit(p);
    p.hp = p.max;
    p.x = (480 * ++pos) / (people.filter(Boolean).length + 1);
    p.ult = s.ult;
    game.players.push(p);
    game.team[i] = s.id;
  });
  if (!conn) keep();
  enter();
  send();
}
function enter() {
  boards.close();
  closeReveal();
  resetInput();
  cockpit.clear();
  theme = -1;
  heard.clear();
  mode = "play";
  rangeGame = null;
  $("tools").hidden = $("home").hidden = panel.hidden = true;
  $("field").hidden = false;
  document.activeElement?.blur();
  hudKey = kitKey = "";
  roused = false;
  entered = lastFrame = performance.now();
}
// Solo flights wait for the pictures of their stage, but never for long.
function holding(now) {
  const wait = game && !conn && game.t < 2 && now - entered < 9000 && !stagecraft.ready(game.map);
  $("loading").hidden = !wait;
  return wait;
}
// The modules on board, as a strip beside the field or below it on phones.
function kit(p) {
  const key = p.mods.join() + "/" + language;
  if (key === kitKey) return;
  const news = kitKey && key !== kitKey;
  kitKey = key;
  const sets = p.sets.flatMap((v, f) => (v ? [`<span class="hot">${pic(signs.family + f, "tiny")}${v * 2}</span>`] : []));
  const strip = p.mods
    .map((i, n) => `<span class="slot ${news && n === p.mods.length - 1 ? "new" : ""}" title="${L(modules[i][0])}">${pic(i)}</span>`)
    .join("");
  const fused = p.fuse
      .map((i) => `<b title="${fusionName(i)}">✦ ${fusionNamed() ? fusionName(i) : pic(fusions[i][0], "tiny") + pic(fusions[i][1], "tiny")}</b>`)
      .join("");
  document.querySelectorAll(".kit").forEach((v) => (v.innerHTML = `<div class="strip">${strip}</div><div class="sets">${sets.join("")}</div><div class="fused">${fused}</div>`));
}
function hud(g, p) {
  if (!p) return;
  kit(p);
  document.querySelectorAll(".echo i").forEach((v) => (v.style.width = clamp(p.res, 0, 100) + "%"));
  let key = [p.u >= 100, p.hp, p.m, p.b, !!p.over, p.sounded, ...g.players.map((q) => q.hp)].join();
  if (key === hudKey) return;
  hudKey = key;
  kitKey = "";
  $("skill").innerHTML = icon("bolt");
  $("skill").classList.toggle("hot", p.u >= 100);
  $("skill").setAttribute("aria-label", L("궁극기"));
  const pairId = pairOf(p.l),
    known = p.sounded || hexHas(logbook.career.p, pairId),
    active = power(p) >= 4 && support(p) >= 4,
    kitBox = `<div class="kit"></div>`;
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
  $("roster").innerHTML =
    kitBox +
    (g.players.length > 1
      ? g.players
          .map(
            (q) =>
              `<div style="color:${colors[q.s]}">${q.s + 1}P　${q.hp ? "♥ " + q.hp : L("구조 대기")}</div>`,
          )
          .join("")
      : "");
  $("sidebar").innerHTML =
    `<em>MISSION　${g.endless ? "∞" : pad(g.map + 1)}　/　${calls[g.map]}</em><h2>${g.endless ? L(stages[10][0]) : stages[g.map][0]}</h2>` +
    arsenal
      .map((a, i) => {
        let lv = i ? support(p) : power(p),
          w = a[p.l[i]];
        return (
          `<div class="stat">${gear(i, p.l[i])}<div><em>` +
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
    `<div class="pass ${active ? "on" : ""}"><b>◈ ${known ? pairName(pairId) : L("공명")}</b>${active ? `<span class="echo"><i></i></span>` : `<p>${L("주·보조무기 모두 Lv.4에 개방")}</p>`}</div>` +
    `<em>${L("모듈")}</em>` +
    kitBox;
  $("team").innerHTML =
    "<em>SQUADRON　/　" +
    g.players.length +
    "P</em>" +
    g.players
      .map(
        (q) =>
          `<div class="stat">${plane(q.l[5], q.l[6])}<div><h2 style="color:${colors[q.s]}">` +
          (q.s + 1) +
          "P　" +
          ships[q.l[5]][0] +
          (q.s === mine ? ` · ${L("나")}` : "") +
          "</h2><p>" +
          (q.hp ? "◆ ".repeat(q.hp) : L("구조 대기")) +
          "</p></div></div>",
      )
      .join("") +
    (g.endless
      ? ""
      : `<hr><em>${L("메달")}</em><ul class="tasks small">${feats[g.map].map((f, j) => `<li>${pic(signs.feat + j)}${featText(f)}</li>`).join("")}</ul>`) +
    `<hr><p>${L("이동　방향키 / WASD")}<br>${L("정밀 이동　Shift")}<br>${L("메뉴　Esc")}</p>` +
    (g.players.length > 1
      ? `<hr><p>${L("구조　동료 곁에 1.5초 머물기")}<br>${L("합동기　4초 내 궁극기 연결")}</p>`
      : "");
  dress($("sidebar"));
  dress($("team"));
  kit(p);
}
let ownPool = ["", ""];
function send() {
  if (!conn) return;
  // The pool only changes when something opened.
  if (ownPool[0] !== logbook.career) ownPool = [logbook.career, poolText(view(logbook.career).own.modules)];
  const now = performance.now(),
    c = control();
  sentKey = Object.values(c).join();
  let msg = { id, host, ready, load: flightLoad(), pool: ownPool[1], build: BUILD, seat: host ? 1 : seated ? mine + 1 : 0, ...c };
  if (host) {
    msg.phase = !aloft() ? 0 : game.draft ? 2 : 1;
    const hold = msg.phase && onHold(now) ? 1 : 0,
      full = (most) => {
      msg.frame = JSON.stringify({ build: BUILD, stage, level, runID, hold, g: game && pack(game, most) });
      return JSON.stringify(msg);
    };
    let text = full(1740);
    // The room takes 50,000 characters. Give up the oldest shots first.
    for (const most of [900, 400, 120]) if (text.length > 48500) text = full(most);
    conn.send(text);
  } else conn.send(JSON.stringify(msg));
  lastNet = now;
  beaten = false;
}
// When a screen speaks: in a flight right after the room did, so that every
// beat finds exactly one new picture. Pressed keys go out sooner.
function speak(now) {
  if (!conn) return;
  const quiet = now - lastNet;
  if (now - lastMsg > 3 * SILENT || resting) return void (quiet > 500 && send());
  if (!aloft()) return void (quiet > 450 && send());
  if (host) return void ((beaten || quiet > 75) && send());
  const changed = Object.values(control()).join() !== sentKey;
  if ((changed && (beaten || quiet > 45)) || quiet > 200) send();
}
function receive(str) {
  let data;
  try {
    data = JSON.parse(str);
  } catch {
    return;
  }
  if (!Array.isArray(data?.slots)) return;
  lastMsg = performance.now();
  const run = whole(data.born, 1e15);
  if (run !== born) {
    if (born) gatherUntil = lastMsg + 4000;
    born = run;
  }
  resting = data.rest === true;
  beaten = true;
  const before = slots;
  slots = Array.from({ length: 4 }, (_, i) => readSeat(data.slots[i]));
  back = slots.map((q) => !!q);
  if (lastMsg < gatherUntil) slots = slots.map((q, i) => q || before[i]);
  let slot = slots.findIndex((q) => q?.id === id);
  if (slot < 0) return;
  mine = slot;
  seated = true;
  if (mode === "connecting") lobby();
  if (!host && data.frame) {
    let f, next;
    try {
      f = JSON.parse(data.frame);
      if (f.build === BUILD && f.g) next = unpack(f.g);
    } catch {
      return;
    }
    // Another version: the lobby says so, and nothing of the frame is used.
    if (f.build !== BUILD) return refreshLobby();
    stage = whole(f.stage, ENDLESS);
    level = whole(f.level, 3);
    remotePlaying = !!next;
    held = !!f.hold;
    if (next && next.team[mine] === id && next.players.length) {
      let start = runID !== f.runID || !game;
      runID = String(f.runID).slice(0, 16);
      if (!start) ordnance.reconnect(game, next);
      game = next;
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
  mine = born = gatherUntil = 0;
  remotePlaying = seated = resting = held = waited = false;
  $("hold").hidden = true;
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
// The career arrives a moment after the title. Until then a fresh one flies.
logbook.on((why) => {
  if (why === "kept") return keeping();
  const d = logbook.career;
  if (why === "open") {
    loadout = [...d.l];
    level = d.o.level ?? 1;
    if (d.o.mute) sound = false;
    if (d.o.lang && !manualLanguage) {
      manualLanguage = true;
      selectLanguage(d.o.lang).then(refreshScreen);
    }
  }
  refreshScreen();
});
function refreshScreen() {
  if (mode === "home") renderTitle(guest);
  else if (mode === "archive") archive();
  else if (mode === "maps") mapsMenu();
}
// Called by the language picker.
function rememberLanguage(code) {
  const d = structuredClone(logbook.career);
  d.o.lang = code;
  logbook.put(d, true);
}
gallery.need("icons");
document.documentElement.style.setProperty("--icons", `url("${gallery.source("icons")}")`);
renderTitle(false);
if (framed)
  leaf.context.then((c) => {
    if (!manualLanguage && mode === "home") selectLanguage(c.language || "en").then(refreshScreen);
    if (c.guest) {
      guest = true;
      guestRoom = c.room;
      home();
      connect(c.room, false).then(() => conn && toast(L("게스트의 기록은 이번 방문 동안만 남습니다.")));
    }
  });
logbook.open();
addEventListener("pagehide", () => {
  logbook.flush();
  disconnect();
});
setInterval(() => {
  if (!conn) return;
  let now = performance.now();
  if (now - lastMsg > 26000 || (now - joinedAt > 25000 && mode === "connecting")) {
    home();
    toast(L("방 연결 시간이 초과됐습니다."));
    return;
  }
  // The picture loop speaks. This is for a window nobody looks at.
  if (now - drawnAt > 60) speak(now);
}, 16);
let prev = 0,
  acc = 0,
  drawnAt = 0;
function frame(now) {
  let dt = Math.min(100, now - prev);
  prev = drawnAt = now;
  acc += dt;
  const hold = onHold(now),
    wait = holding(now) || (hold && host);
  if (!hold) holdFrom = now;
  const lasting = hold ? resting || now - holdFrom > LASTS : roomQuiet(now);
  if (lasting !== waited && (lasting || !hold)) {
    waited = lasting;
    $("hold").hidden = !lasting;
    $("hold").innerHTML = `<i></i>${L("잠깐만요. 곧 이어서 날아갑니다.")}`;
    // Nobody is hit in the moment it goes on.
    if (!lasting && host && aloft()) for (const p of game.players) p.inv = Math.max(p.inv, 90);
  }
  // Over the fight, or over the page that covers it.
  const over = aloft() ? $("arena") : document.body;
  if (waited && $("hold").parentNode !== over) over.insertBefore($("hold"), aloft() ? $("draft") : $("toast"));
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (rangeGame) preview(rangeCtx, rangeGame);
    if (game && !wait && (mode === "play" || (mode === "pause" && conn)) && !game.end) {
      if (host || !conn) {
        let controls = slots.slice();
        controls[0] = control();
        if (conn)
          game.players = game.players.filter(
            (p) => p.s === 0 || slots[p.s]?.id === game.team[p.s],
          );
        step(game, controls);
      } else if (now - lastFrame < 130 && !game.draft && !hold) {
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
  speak(now);
  if (game && (mode === "play" || mode === "pause")) {
    let p = game.players.find((p) => p.s === mine);
    paint(game, mine);
    hud(game, p);
    if (p) cockpit.frame(game, p, mine);
    if (mode === "play" || conn) soundtrack(game, p);
    if (game.boss && !roused) {
      // The server may have gone to sleep during the flight.
      roused = true;
      logbook.rouse();
    }
    if (game.win && settled !== runID) closeFlight();
    if (game.end) {
      cadence(game.end > 0 || game.endless);
      if (host) send();
      cockpit.clear();
      results();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
