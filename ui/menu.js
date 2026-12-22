"use strict";
const paths = {
  trophy:
    "M7 3h10v6a5 5 0 0 1-10 0V3 M7 5H3v2q0 5 6 5 M17 5h4v2q0 5-6 5 M12 14v5 M8 21h8 M10 19h4",
  refresh: "M20 11a8 8 0 1 0-2 7 M20 4v7h-7",
  plane: "M12 2 14 5V9L22 15V17L14 14V19L17 21V22L12 21 7 22V21L10 19V14L2 17V15L10 9V5Z",
  team: "M15 21v-2a6 6 0 0 0-12 0v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a4 4 0 0 1 0 7 M18 14q4 1 4 7",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7Z",
  missile: "M7 12Q12 2 22 2Q22 12 12 17ZM8 11H4L2 15H9M13 16V21L9 22V16M5 18 2 21M15 8l1 1",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 2.8q-1 .2-1 2M12 17v.2",
  full: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  sound: "M3 9H7L12 4V20L7 15H3Z M16 8q4 4 0 8M19 5q7 7 0 14",
  mute: "M3 9H7L12 4V20L7 15H3Z M16 9l6 6M16 15l6-6",
  close: "M5 5l14 14M5 19 19 5",
  next: "M4 5l7 7-7 7M12 5l7 7-7 7",
  book: "M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4ZM20 4h-5a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5Z",
  lock: "M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
  link: "M9 15l6-6M6 12l-2 2a4 4 0 0 0 6 6l2-2M12 6l2-2a4 4 0 1 1 6 6l-2 2",
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}" stroke="currentColor" fill="${k === "plane" ? "currentColor" : "none"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const btn = (act, name, cls = "", dis = false) =>
  `<button class="btn ${cls}" data-a="${act}" ${dis ? "disabled" : ""}>${name}</button>`;
const square = (act, name, i) =>
  `<button class="square" title="${name}" aria-label="${name}" data-a="${act}">${icon(i)}</button>`;
// Pictures from the shared icon sheet: 72 modules, then medals and signs.
const signs = {
  win: 72,
  feat: 73,
  skill: 74,
  blueprint: 75,
  crate: 76,
  trophy: 77,
  family: 78,
  danger: 86,
  repair: 87,
  wings: 88,
  paint: 92,
  book: 93,
  endless: 94,
  remix: 95,
};
const pic = (n, cls = "") =>
  `<i class="pic ${cls}" style="--x:${n % 12};--y:${floor(n / 12)}" aria-hidden="true"></i>`;
const gear = (tab, i, cls = "") => `<canvas class="gear ${cls}" data-gear="${tab},${i}" width="120" height="74"></canvas>`;
const plane = (i, coat = 0) => `<canvas class="gear" data-ship="${i}" data-coat="${coat}" width="120" height="120"></canvas>`;
function dress(root) {
  root.querySelectorAll("canvas[data-gear]").forEach((v) => {
    const c = v.getContext("2d"),
      [tab, i] = v.dataset.gear.split(",").map(Number);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, v.width, v.height);
    ordnance.badge(c, tab, i);
  });
  root.querySelectorAll("canvas[data-ship]").forEach((v) => {
    const c = v.getContext("2d"),
      i = +v.dataset.ship,
      n = v.width / 120;
    c.setTransform(n, 0, 0, n, 0, 0);
    c.clearRect(0, 0, 120, 120);
    craft(c, i, 60, 60, 116);
    const coat = +v.dataset.coat;
    c.save();
    if (coat) {
      c.globalCompositeOperation = "source-atop";
      c.globalAlpha = 0.42;
      rect(c, 0, 0, 120, 120, paints[coat][1]);
      c.globalAlpha = 1;
    }
    c.globalCompositeOperation = "destination-over";
    glow(c, 60, 67, 65, paints[coat][1] || ships[i][2]);
    c.restore();
  });
}
const bar = (v, cls = "") => `<span class="bar ${cls}"><i style="width:${round(clamp(v, 0, 1) * 100)}%"></i></span>`;
const wingsOf = (rank) => signs.wings + Math.min(3, floor(rank / 12));

// What a thing is called, what it does and how it looks, whatever its kind.
function thing(kind, i) {
  if (kind === "ships") return { name: ships[i][0], text: ships[i][4], art: plane(i), tag: L("기체") };
  if (kind === "guns" || kind === "subs" || kind === "ults") {
    const tab = kinds.indexOf(kind);
    return { name: arsenal[tab][i][0], text: arsenal[tab][i][2], art: gear(tab, i), tag: labels[tab] };
  }
  if (kind === "modules")
    return { name: L(modules[i][0]), text: L(modules[i][1]), art: pic(i), tag: L(families[familyOf(i)][0]) };
  if (kind === "paints")
    return { name: L(paints[i][0]), text: L("기체 색을 바꿀 수 있습니다."), art: pic(signs.paint), tag: L("도색") };
  if (kind === "stage")
    return i === ENDLESS
      ? { name: L(stages[10][0]), text: L(stages[10][2]), art: pic(signs.endless), tag: L("새 임무") }
      : { name: stages[i][0], text: stages[i][2], art: `<canvas class="gear still" data-still="${i}" width="180" height="132"></canvas>`, tag: L("새 스테이지") };
  if (kind === "remix")
    return { name: L("변주"), text: L("모든 스테이지를 새로운 규칙으로 다시 날 수 있습니다."), art: pic(signs.remix), tag: L("새 난이도") };
  if (kind === "branchA" || kind === "branchB") {
    const tab = kind === "branchA" ? 0 : 1,
      w = arsenal[tab][i];
    return { name: w[0] + " · " + w[5], text: w[6], art: gear(tab, i), tag: L("새 특화") };
  }
  return { name: L("파일럿 등급 {n}", { n: i }), text: "", art: pic(wingsOf(i)), tag: "" };
}
// How a locked thing opens: a sentence and, where it can be counted, how far.
function lockOf(kind, i) {
  const d = logbook.career,
    v = view(d),
    s = specials.find((q) => q[0] === kind && q[1] === i);
  if (s) return { text: L(s[4], { n: s[3] }), have: Math.min(s[3], v.count[s[2]]), n: s[3] };
  if (kind === "modules") {
    const n = moduleOrder.indexOf(i) + 1;
    return { text: L("파일럿 등급 {n}", { n }), have: v.rank, n };
  }
  return { text: L("설계도로 엽니다. 설계도는 스테이지를 처음 이길 때마다, 그리고 등급이 3 오를 때마다 한 장 받습니다.") };
}
const lockLine = (q) => icon("lock") + `<span>${q.text}</span>` + (q.n ? `<b dir="ltr">${q.have} / ${q.n}</b>` : "");

const panel = $("panel");
let mode = "home",
  tab = 0,
  backTo = "home",
  rangeGame = null,
  rangeCtx,
  rangeLevel = 4,
  // What the panels beside the field show. Emptied to have them drawn again.
  hudKey = "",
  kitKey = "",
  toastId;
// Finds the highest place where the message covers no button, or where it
// covers least when the page is full of them. The way on and the way out count
// most.
function placeToast() {
  const box = $("toast");
  if (!box.textContent) return;
  const taken = [...document.querySelectorAll("button, input, select, .medals")]
    .filter((v) => !v.closest("[inert]"))
    .map((v) => [v.getBoundingClientRect(), v.matches(".square, .gold") ? 40 : 1])
    .filter(([r]) => r.width && r.height && r.bottom > 0 && r.top < innerHeight);
  const { left, right, height } = box.getBoundingClientRect();
  let best = 10,
    least = Infinity;
  for (let y = 10; y < innerHeight - height - 10 && least; y += 10) {
    let cost = 0;
    for (const [r, weight] of taken)
      cost +=
        weight *
        Math.max(0, Math.min(r.right, right + 4) - Math.max(r.left, left - 4)) *
        Math.max(0, Math.min(r.bottom, y + height + 4) - Math.max(r.top, y - 4));
    if (cost < least) {
      least = cost;
      best = y;
    }
  }
  box.style.top = best + "px";
}
function toast(s) {
  $("toast").textContent = s;
  requestAnimationFrame(placeToast);
  clearTimeout(toastId);
  toastId = setTimeout(() => ($("toast").textContent = ""), 3100);
}
function page(id, en, ko, content, small = false, close = "home") {
  rangeGame = null;
  // The same page drawn again does not move in again.
  const again = mode === id && !panel.hidden;
  mode = id;
  panel.hidden = false;
  $("home").inert = $("tools").inert = true;
  panel.innerHTML = `<div class="box page-${id} ${small ? "narrow" : ""} ${again ? "calm" : ""}"><div class="top"><div><em>${en}</em><h1>${ko}</h1></div>${close ? square(close, L("닫기"), "close") : ""}</div>${content}</div>`;
  dress(panel);
  drawStills(panel);
  placeToast();
}
function drawStills(root) {
  root.querySelectorAll("canvas[data-still]").forEach((v) => gallery.still(v.getContext("2d"), +v.dataset.still, v.width, v.height));
}
function home() {
  boards.close();
  disconnect();
  cockpit.clear();
  $("home").inert = $("tools").inert = false;
  mode = "home";
  panel.hidden = true;
  rangeGame = null;
  game = null;
  $("home").hidden = $("tools").hidden = false;
  $("field").hidden = true;
  renderTitle(guest);
}
function menuButton(a, title, i, end, cl = "") {
  return `<button data-a="${a}" class="${cl}">${icon(i)}<span>${title}</span><small>${end}</small>${icon("next")}</button>`;
}
function renderTitle(isGuest) {
  const d = logbook.career,
    v = view(d),
    next = nextStage(d);
  $("modes").innerHTML =
    (isGuest ? menuButton("rejoin", L("편대 다시 참가"), "team", "JOIN", "gold") : "") +
    menuButton("sortie", L("출격"), "plane", next === ENDLESS ? "∞" : pad(next + 1), isGuest ? "" : "gold") +
    (isGuest ? "" : menuButton("coop", L("협동 출격"), "team", "2–4P")) +
    menuButton("hangar", L("격납고"), "missile", v.picks ? "+" + v.picks : "") +
    menuButton("archive", L("수집함"), "book", v.count.pairs + v.count.fusions + v.count.sets + "");
  const near = goals(d, 1)[0];
  $("goal").innerHTML = !logbook.known && !logbook.trouble
    ? `<p class="fetching"><i></i>${L("기록을 불러오는 중")}</p>`
    : v.picks
    ? `<button class="ripe" data-a="blueprint">${pic(signs.blueprint)}<span><b>${L("설계도를 고르세요")}</b><small>${L("새 무장 셋 가운데 하나를 가질 수 있습니다.")}</small></span></button>`
    : `<button data-a="archive">${pic(wingsOf(v.rank))}<span><b>${L("파일럿 등급 {n}", { n: v.rank })}</b>${bar(v.have / v.need)}<small>${near ? goalLine(near) : ""}</small></span></button>`;
  renderTools();
}
// "Next: Atlas. Destroy 60 ground sites 42 / 60"
function goalLine(q) {
  const name = q.kind === "rank" ? L("새 모듈") : thing(q.kind, q.i).name;
  return `${L("다음 해금")} · <strong>${name}</strong> — ${q.kind === "rank" ? L("경험치") : L(q.text, { n: q.n })} <bdi class="count" dir="ltr">(${q.have} / ${q.n})</bdi>`;
}
function renderTools() {
  $("tools").innerHTML =
    picker() +
    square("ranking", L("순위표"), "trophy") +
    square("help", L("조작 방법"), "help") +
    square("audio", L("소리 켜기 / 끄기"), typeof sound === "undefined" || sound ? "sound" : "mute") +
    square("full", L("전체 화면"), "full");
}
for (let i = 0; i < 27; i++)
  $("dust").insertAdjacentHTML(
    "beforeend",
    '<i style="left:' +
      Math.random() * 120 +
      "%;top:" +
      Math.random() * 70 +
      "%;animation-delay:" +
      -Math.random() * 6 +
      's"></i>',
  );
function help() {
  page(
    "help",
    "FLIGHT MANUAL",
    L("비행 매뉴얼"),
    `
 <h2>${L("방향키 · WASD · 드래그")}</h2><p>${L("발사는 자동입니다. 화면을 누른 채 움직여도 조종할 수 있고, Shift를 누르면 천천히 움직입니다. 기체 한가운데 흰 점만 맞습니다.")}</p><hr>
 <h2>X · ${L("스페이스")} · ⚡</h2><p>${L("게이지가 가득 차면 궁극기를 쓸 수 있습니다. 화면의 적탄도 함께 사라집니다. Esc는 일시 정지입니다.")}</p><hr>
 <h2>${L("모듈과 융합")}</h2><p>${L("비행 중에 모듈을 하나씩 고릅니다. 같은 계열을 2·4·6개 모으면 묶음 효과가 붙고, 짝이 맞는 두 모듈은 융합됩니다. 키 1·2·3이나 터치로 고르세요.")}</p><hr>
 <h2>${L("공명")}</h2><p>${L("주무기와 보조무기가 모두 4레벨이 되면 둘이 공명합니다. 무기 짝마다 효과가 다르고, 모두 256가지입니다.")}</p><hr>
 ${items.map((k, i) => `<p><strong style="color:${inks[i]}">${k}　</strong>${[L("주무기 강화"), L("보조무기 강화"), L("궁극기 32% 충전"), L("내구도 한 칸 회복")][i]}</p>`).join("")}
 <hr><h2>${L("구조와 합동기")}</h2><p>${L("격추된 동료의 초록 원 안에서 1.5초간 버티면 동료가 부활합니다. 4초 안에 두 명 이상이 궁극기를 쓰면 연계 공격이 발생합니다. 네 명이 모두 연결하면 편대 전체가 부활하고 화력이 강화됩니다.")}</p>
 <div class="bottom">${btn("home", L("확인"), "gold")}</div>`,
    true,
  );
}
function equip(l = loadout) {
  return ships[l[5]][0] + "　/　" + arsenal.map((a, i) => a[l[i]][0]).join(" · ");
}
// Pictures decode in the background. Redraw whatever was waiting for them.
gallery.ready(() => {
  if (!panel.hidden) {
    dress(panel);
    drawStills(panel);
    if (mode === "maps") drawBoss();
  }
  if (!$("reveal").hidden) {
    dress($("reveal"));
    drawStills($("reveal"));
  }
  hudKey = "";
  if (mode === "lobby") {
    lastSeats = "";
    refreshLobby();
  }
});
function coop() {
  page(
    "coop",
    "SQUADRON　/　2–4P",
    L("협동 출격"),
    framed
      ? `
 <p>${L("방을 만들고 친구에게 초대 링크를 보내세요. 같은 리펜 서버의 멤버라면 방 코드로도 입장할 수 있습니다.")}</p><br>
 ${btn("create", icon("team") + L("방 만들기"), "gold")}<hr>
 <em>JOIN　/　${L("방 코드")}</em><div class="row"><input maxlength="12" id="code" dir="ltr" placeholder="${L("영문과 숫자 8자리")}" aria-label="${L("방 코드")}" autocomplete="off">${btn("join", L("참가"))}</div>`
      : `<p>${L("이 파일은 싱글 플레이용입니다. 리펜에서 에어볼티스를 설치하고 협동 출격을 선택하세요. 링크 초대는 서버 관리자가 앱의 게스트 참여를 허용하면 사용할 수 있습니다.")}</p><div class="bottom">` +
          btn("home", L("돌아가기"), "gold") +
          "</div>",
    true,
  );
}
function lobby() {
  boards.close();
  page(
    "lobby",
    "SQUADRON　/　" + room,
    L("편대 대기실"),
    `
 <div class="row"><h2 id="roomMap" class="push"></h2>${host ? btn("maps", L("임무 변경")) : ""}</div>
 <div class="pilots"></div><p>${L("모듈은 각자 고르고, 발견한 조합은 모두의 수집함에 남습니다.")}</p>
 ${
   host
     ? `<div class="row"><span class="mono">CODE　${room}</span>${btn("invite", icon("link") + (link ? L("링크 복사") : L("초대 링크 만들기")))}<input id="url" dir="ltr" readonly aria-label="${L("초대 링크")}" ${link ? "" : "hidden"}></div>
 <p id="note">${L("게스트 링크는 2시간 동안 유효하며 최대 3명에게 공유할 수 있습니다.")}</p>`
     : ""
 }
 <hr><p id="notice"></p><div class="bottom">${btn("exit", L("나가기"))}<p class="push">${equip()}</p>${btn("hangar", L("무장 변경"))}${btn(host ? "launch" : "ready", host ? L("편대 출격") : ready ? L("준비 취소") : L("준비 완료"), "gold")}</div>`,
    false,
    "exit",
  );
  if (link && $("url")) $("url").value = link;
  lastSeats = "";
  refreshLobby();
}
const missionName = () =>
  (stage === ENDLESS ? "∞　" + L(stages[10][0]) : pad(stage + 1) + "　" + stages[stage][0]) +
  (stage === ENDLESS ? "" : "　·　" + difficulties[level]);
function refreshLobby() {
  if (mode !== "lobby") return;
  let key = JSON.stringify(slots.map((p) => p && [p.id, p.load, p.ready, p.build])) + stage + "-" + level;
  if (lastSeats === key) return;
  lastSeats = key;
  $("roomMap").textContent = missionName();
  panel.querySelector(".pilots").innerHTML = slots
    .map(
      (p, i) =>
        `<div class="seat ${p ? "live" : ""}"><em style="color:${colors[i]}">${i + 1}P ${i === mine ? ` · ${L("나")}` : ""}</em>${p ? plane(p.load[5], p.load[6]) + guns[p.load[0]][0] + " / " + subs[p.load[1]][0] + "<br>" + (p.build !== BUILD ? "⚠ " + L("버전이 다름") : i === 0 ? L("편대장") : p.ready ? `✓ ${L("준비 완료")}` : L("준비 중")) : "<br>" + L("대기 중")}</div>`,
    )
    .join("");
  dress(panel);
  const odd = slots.some((p) => p && p.build !== BUILD),
    ok = !odd && slots[0] && slots.filter(Boolean).length > 1 && slots.every((p, i) => !p || !i || p.ready);
  if (host) panel.querySelector("[data-a=launch]").disabled = !ok;
  $("notice").textContent = odd
    ? L("게임 버전이 다른 사람이 있습니다. 앱을 닫았다가 다시 열어 주세요.")
    : host
      ? ok
        ? L("출격 준비가 끝났습니다.")
        : L("두 명 이상 모이고 모두 준비를 마치면 출격할 수 있습니다.")
      : !slots[0]
        ? L("편대장을 기다리는 중입니다.")
        : remotePlaying
          ? L("전투 중입니다. 다음 출격에 참가할 수 있습니다.")
          : L("무장을 선택하고 준비를 마치세요.");
}
function pauseMenu() {
  if (!game || game.end) return;
  resetInput();
  const p = game.players.find((q) => q.s === mine);
  page(
    "pause",
    conn ? "LIVE FLIGHT" : "PAUSED",
    conn ? L("비행 메뉴") : L("일시 정지"),
    `
 <h2>${missionName()}</h2><p>${equip()}</p>
 ${p?.mods.length ? `<div class="chips">${p.mods.map((id) => `<span title="${L(modules[id][1])}">${pic(id)}${L(modules[id][0])}</span>`).join("")}${p.fuse.map((i) => `<span class="hot">✦ ${fusionName(i)}</span>`).join("")}</div>` : ""}<hr>
 <p>${conn ? L("협동 전투는 계속 진행됩니다. 편대장이 떠나면 작전이 종료됩니다.") : L("이동은 방향키나 드래그, 정밀 이동은 Shift, 궁극기는 X 또는 스페이스입니다.")}</p>
 <div class="bottom">${btn("abandon", L("출격 종료"))}${btn("audio", sound ? L("음소거") : L("소리 켜기"))}${btn("resume", L("계속하기"), "gold")}</div>`,
    true,
    "resume",
  );
}
// Loadout and settings travel with the career.
function keep(soon = true) {
  const d = structuredClone(logbook.career);
  d.l = [...loadout];
  d.o = { ...d.o, stage, level };
  if (sound) delete d.o.mute;
  else d.o.mute = 1;
  logbook.put(d, soon);
}

async function action(a) {
  if (!a) return;
  initAudio();
  tone(640, 0.055, 0.025, "square");
  if (a === "ranking") return boards.open();
  if (a === "audio") {
    sound = !sound;
    keep();
    document.querySelector("[data-a=audio]").innerHTML = icon(sound ? "sound" : "mute");
    if (mode === "pause") pauseMenu();
    return;
  }
  if (a === "full") {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast(L("이 화면에서는 전체 화면을 사용할 수 없습니다."));
    }
    return;
  }
  if (a.startsWith("card")) return cockpit.press(+a.slice(4));
  if (a === "revealed") return revealNext();
  if (a === "skipall") return closeReveal();
  if (a.startsWith("try:")) {
    const [, kind, i] = a.split(":"),
      rest = waiting;
    closeReveal();
    tryOut(kind, +i);
    // What has not been shown yet comes after the test flight.
    waiting = rest;
    return;
  }
  if (a === "exit" || a === "home") return home();
  if (a === "abandon") return abandon();
  if (a === "help") return help();
  if (a.startsWith("look:")) return archiveLook(a.slice(5));
  if (["sortie", "hangar", "archive", "coop"].includes(a) && mode === "home") {
    await logbook.ready(6000);
    if (mode !== "home") return;
  }
  if (a === "archive" || a.startsWith("shelf")) return archive(a.startsWith("shelf") ? a.slice(5) : null);
  if (a === "sortie") {
    const d = logbook.career;
    stage = d.o.stage !== undefined && d.w[d.o.stage] === 0 ? d.o.stage : nextStage(d);
    if (!stageOpen(d, stage)) stage = nextStage(d);
    if (stage === ENDLESS || !levelOpen(d, stage, level)) level = 1;
    // The very first flight starts at once.
    return d.n || guest ? mapsMenu() : launch();
  }
  if (a === "maps") return mapsMenu();
  if (a === "coop") return coop();
  if (a === "create" || a === "rejoin" || a === "join") {
    let name =
      a === "create"
        ? uid().slice(0, 8).toUpperCase()
        : a === "rejoin"
          ? guestRoom
          : $("code").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(name)) return toast(L("방 코드 8자리를 입력하세요."));
    return connect(name, a === "create");
  }
  if (a === "invite") return invite();
  if (a === "ready") {
    ready = !ready;
    send();
    return lobby();
  }
  if (a === "lobby") return lobby();
  if (a === "regroup") {
    game = null;
    ready = false;
    $("field").hidden = true;
    send();
    return lobby();
  }
  if (a === "launch") return launch();
  if (a === "assisted") return launch(true);
  if (a === "resume") {
    mode = "play";
    panel.hidden = true;
    return;
  }
  if (a === "next") {
    stage = Math.min(9, stage + 1);
    if (!levelOpen(logbook.career, stage, level)) level = 1;
    return launch();
  }
  if (a === "blueprint") return blueprintPage();
  if (a.startsWith("take:")) {
    const [, kind, i] = a.split(":");
    return takePlan(kind, +i);
  }
  if (a === "hangar") {
    backTo = mode;
    ready = false;
    tab = 0;
    rangeMods = [];
    trial = [...loadout];
    return hangar();
  }
  if (a === "done") {
    keep();
    if (backTo === "maps") mapsMenu();
    else if (backTo === "lobby") lobby();
    else if (backTo === "blueprint") blueprintPage();
    else home();
    if (waiting.length) revealNext();
    return;
  }
  if (a.startsWith("diff")) {
    const n = +a.at(-1);
    if (!levelOpen(logbook.career, stage, n))
      return toast(n === 2 ? L("이 스테이지를 표준으로 이기면 열립니다.") : L("스테이지 10을 이기면 열립니다."));
    level = n;
    return mapsMenu();
  }
  if (a.startsWith("map")) {
    const n = +a.slice(3);
    if (!stageOpen(logbook.career, n)) return toast(L("앞 스테이지를 이기면 열립니다."));
    stage = n;
    if (!levelOpen(logbook.career, stage, level)) level = 1;
    return mapsMenu();
  }
  hangarAction(a);
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (b) action(b.dataset.a);
});
