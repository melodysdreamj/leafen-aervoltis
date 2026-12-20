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
  link: "M9 15l6-6M6 12l-2 2a4 4 0 0 0 6 6l2-2M12 6l2-2a4 4 0 1 1 6 6l-2 2",
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}" stroke="currentColor" fill="${k === "plane" ? "currentColor" : "none"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const btn = (act, name, cls = "", dis = false) =>
  `<button class="btn ${cls}" data-a="${act}" ${dis ? "disabled" : ""}>${name}</button>`;
const square = (act, name, i) =>
  `<button class="square" title="${name}" aria-label="${name}" data-a="${act}">${icon(i)}</button>`;
const panel = $("panel");
let mode = "home",
  tab = 0,
  backTo = "home",
  rangeGame = null,
  rangeCtx,
  rangeLevel = 4,
  toastId,
  localBest = 0;
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(toastId);
  toastId = setTimeout(() => ($("toast").textContent = ""), 3100);
}
function page(id, en, ko, content, small = false, close = "home") {
  rangeGame = null;
  mode = id;
  panel.hidden = false;
  $("home").inert = $("tools").inert = true;
  panel.innerHTML = `<div class="box ${small ? "narrow" : ""}"><div class="top"><div><em>${en}</em><h1>${ko}</h1></div>${close ? square(close, L("닫기"), "close") : ""}</div>${content}</div>`;
}
function home() {
  boards.close();
  disconnect();
  $("home").inert = $("tools").inert = false;
  mode = "home";
  panel.hidden = true;
  rangeGame = null;
  game = null;
  $("home").hidden = $("tools").hidden = false;
  $("field").hidden = true;
  renderTitle(guest);
}
function renderTitle(isGuest) {
  if (isGuest)
    $("modes").innerHTML =
      menuButton("rejoin", L("편대 다시 참가"), "team", "JOIN", "gold") +
      menuButton("hangar", L("무기 격납고"), "missile", "") +
      menuButton("solo", L("혼자 출격"), "plane", "1P");
  else renderSoloTitle();
  renderTools();
}
function menuButton(a, title, i, end, cl = "") {
  return `<button data-a="${a}" class="${cl}">${icon(i)}<span>${title}</span><small>${end}</small>${icon("next")}</button>`;
}
function renderSoloTitle() {
  $("modes").innerHTML =
    menuButton("solo", L("혼자 출격"), "plane", "1P", "gold") +
    menuButton("coop", L("협동 출격"), "team", "2–4P") +
    menuButton("hangar", L("무기 격납고"), "missile", "");
}
function renderTools() {
  $("tools").innerHTML =
    picker() +
    square("ranking", L("순위표"), "trophy") +
    square("help", L("조작 방법"), "help") +
    square(
      "audio",
      L("소리 켜기 / 끄기"),
      typeof sound === "undefined" || sound ? "sound" : "mute",
    ) +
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
 <h2>${L("방향키 · WASD · 드래그")}</h2><p>${L("기체는 자동으로 발사합니다. 화면을 누른 채 움직여도 조종할 수 있습니다. Shift를 누르면 정밀 이동합니다. 기체 중심의 흰 점만 피격됩니다.")}</p><hr>
 <h2>X · ${L("스페이스 ·")} ⚡ ${L("버튼")}</h2><p>${L("게이지가 가득 차면 궁극기를 사용하세요. Esc로 혼자 할 때는 일시 정지, 협동 중에는 메뉴를 엽니다.")}</p><hr>
 ${items.map((k, i) => `<p><strong style="color:${inks[i]}">${k}　</strong>${[L("주무기 강화"), L("보조무기 강화"), L("궁극기 32% 충전"), L("내구도 한 칸 회복")][i]}</p>`).join("")}
 <p>${L("아이템은 편대 전체에 적용됩니다. 4레벨부터 격납고에서 고른 특화가 켜지며 두 무기가 모두 4레벨이면 조합 효과도 발동합니다. 10레벨에서 최종 진화합니다. 스테이지마다 1레벨로 시작합니다.")}</p>
 <hr><h2>${L("구조와 합동기")}</h2><p>${L("격추된 동료의 초록 원 안에서 1.5초간 버티면 동료가 부활합니다. 4초 안에 두 명 이상이 궁극기를 쓰면 연계 공격이 발생합니다. 네 명이 모두 연결하면 편대 전체가 부활하고 화력이 강화됩니다.")}</p>
 <div class="bottom">${btn("home", L("확인"), "gold")}</div>`,
    true,
  );
}
function equip() {
  return ships[loadout[5]][0] + "　/　" + arsenal.map((a, i) => a[loadout[i]][0]).join(" · ");
}
function mapsMenu() {
  let m = stages[stage];
  page(
    "maps",
    "MISSION SELECT",
    conn ? L("편대 작전 선택") : L("출격 지역 선택"),
    `
 <div class="cards">${stages.map(([n], i) => `<button data-a="map${i}" class="map ${stage === i ? "sel" : ""}"><canvas width="180" height="350"></canvas><span><b>${pad(i + 1)}</b><strong>${n}</strong><small>${calls[i]}</small></span></button>`).join("")}</div>
 <div class="details"><canvas id="boss" width="84" height="90"></canvas><div><em>BOSS　/　${m[1]}</em><h2>${m[0]}</h2><p>${m[2]}</p></div><div class="difficulty"><div>${difficulties.map((s, i) => btn("diff" + i, s, i === level ? "sel" : "")).join("")}</div><small>${[L("적탄 속도 73% · 내구도 +2"), L("기본 속도 · 격파 점수 100%"), L("적탄 속도 119% · 격파 점수 160%")][level]}</small></div></div>
 <div class="bottom"><div class="push"><em>LOADOUT</em><p>${equip()}</p></div>${btn("hangar", icon("missile") + L("무장 변경"))}${btn(conn ? "lobby" : "launch", conn ? L("작전 확정") : `${L("출격 시작")} ` + icon("next"), "gold")}</div>`,
    false,
    conn ? "lobby" : "home",
  );
  document
    .querySelectorAll(".map canvas")
    .forEach((v, i) =>
      mapTile(v.getContext("2d"), i, [180, 260, 50, 80, 180, 233, 145, 50, 22, 240][i], 180, 350),
    );
  sprite($("boss").getContext("2d"), 8 + stage, 42, 45, 76);
}
function hangar() {
  const air = tab === 3,
    a = air ? ships : arsenal[tab],
    k = loadout[air ? 5 : tab],
    w = a[k],
    synergy = links[pair(loadout)],
    h = ships[loadout[5]];
  const scroll = mode === "hangar" ? panel.firstElementChild.scrollTop : 0;
  page(
    "hangar",
    "HANGAR   /   " + h[1],
    L("무기 격납고"),
    `
 <div class="layout">
 <div class="test"><canvas id="range" width="540" height="880"></canvas><div class="testbuttons">${[1, 4, 10].map((i) => btn("lv" + i, "Lv." + i, i === rangeLevel ? "sel" : "")).join("")}</div></div>
 <div class="workbench">
 <div class="tabs">${[3, 0, 1, 2].map((i) => btn("tab" + i, i === 3 ? L("기체") : labels[i], tab === i ? "sel" : "")).join("")}</div>
 <div class="grid ${air ? "hangars" : ""}">${a.map((v, i) => `<button class="tile ${k === i ? "sel" : ""}" data-a="gun${i}" style="--ink:${air ? v[2] : v[1]}" aria-pressed="${k === i}"><canvas width="120" height="${air ? 120 : 74}"></canvas>${v[0]}</button>`).join("")}</div>
 <div class="info"><h2 style="color:${air ? w[2] : w[1]}">${w[0]} ${air ? " · " + w[3] : ""}</h2><p>${air ? w[4] : w[2]}</p></div>
 ${
   air
     ? `<div class="row gauges">${[L("내구도"), L("기동력")].map((n, i) => `<div>${n}<meter min="0" max="8" value="${w[5 + i]}"></meter></div>`).join("")}</div>`
     : tab === 2
       ? `<p class="ulttip">${L("모든 궁극기는 적탄을 소거합니다. 4초 안에 동료와 연속 사용하면 합동기가 발동합니다.")}</p>`
       : `
 <div class="branch">${[0, 1].map((i) => btn("perk" + i, "<span>LV.4</span> " + w[3 + i * 2] + "<small>" + w[4 + i * 2] + "</small>", loadout[3 + tab] === i ? "sel" : "")).join("")}</div>
 <p class="evo"><b>LV.10</b>　${tab ? auxEvo[k] : evolution[k].join(" · ")}</p>`
 }
 <div class="combo"><b>✦　${synergy[0]}</b><span>${synergy[1]}</span><small>P + S　Lv.4</small></div>
 </div></div>
 <div class="bottom"><p class="push">${equip()}</p>${btn("preset", L("추천 조합 ↻"))}${btn("done", L("장착 완료"), "gold")}</div>`,
    false,
    "done",
  );
  panel.querySelector(".box").classList.add("lab");
  panel.querySelector(".box").scrollTop = scroll;
  document.querySelectorAll(".tile canvas").forEach((v, i) => {
    let c = v.getContext("2d"),
      col = a[i][1];
    if (air) {
      glow(c, 60, 67, 65, ships[i][2]);
      craft(c, i, 60, 60, 116);
      return;
    }
    c.translate(60, 41);
    if (tab === 2) {
      dot(c, 0, -5, 28, col, 3);
      glow(c, 0, -5, 36, col);
      for (let j = 0; j < 4 + i; j++) {
        c.rotate((2 * PI) / (4 + i));
        streak(c, 0, -28, 5, 21, col);
      }
      return;
    }
    if (!tab && (i === 8 || i === 14)) {
      effects(
        c,
        { x: -36, y: 27, x2: 35, y2: -32, i: 1, a: 0, d: 1, c: col, k: i === 8 ? "beam" : "arc" },
        2,
      );
      return;
    }
    if (tab && [2, 5, 12].includes(i)) {
      dot(c, 0, -4, 24, col + "44");
      dot(c, 0, -4, 23, col, 3);
      for (let j = 0; j < 3; j++) {
        c.rotate((2 * PI) / 3);
        dot(c, 0, -23, 6, col);
      }
      return;
    }
    let n = (i === 5 || i === 9 || i === 12) && !tab ? 0 : 1;
    for (let j = -n; j <= n; j++) {
      c.save();
      c.rotate(j * (0.13 + i * 0.036));
      c.translate(j * (12 + i * 0.3), Math.abs(j) * 6);
      c.scale(n ? 1.5 : 2.2, n ? 1.5 : 2.2);
      drawShot(c, {
        k: tab * 16 + i,
        x: 0,
        y: -7,
        vx: 0,
        vy: -1,
        a: 1,
        r: i === 9 ? 13 : 5,
        rocket: tab === 1 || i === 2 || i === 5 || i === 10,
      });
      c.restore();
    }
  });
  rangeCtx = $("range").getContext("2d");
  rangeGame = world(0, true);
  let p = pilot(0, loadout);
  p.b = p.m = rangeLevel;
  rangeGame.players = [p];
}
let preset = 0;
const builds = [
  [4, 3, 4, 0, 0, 1],
  [8, 14, 3, 0, 0, 0],
  [10, 2, 2, 1, 1, 3],
  [5, 7, 5, 1, 0, 2],
  [9, 12, 6, 1, 1, 1],
  [13, 15, 7, 0, 1, 2],
];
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
      : `<p>${L("이 파일은 싱글 플레이용입니다. 리펜에서 aervoltis-2.1.0.zip을 설치하고 협동 출격을 선택하세요. 링크 초대는 서버 관리자가 앱의 게스트 참여를 허용하면 사용할 수 있습니다.")}</p><div class="bottom">` +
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
 <div class="row"><h2 id="roomMap" class="push"></h2>${host ? btn("solo", L("지역 변경")) : ""}</div>
 <div class="pilots"></div><p>${L("동료 가까이에서 구조 · 4초 내 궁극기 연속 사용으로 합동 공격")}</p>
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
function refreshLobby() {
  if (mode !== "lobby") return;
  let key = JSON.stringify(slots.map((p) => p && [p.id, p.load, p.ready])) + stage + "-" + level;
  if (lastSeats === key) return;
  lastSeats = key;
  $("roomMap").textContent =
    pad(stage + 1) + "　" + stages[stage][0] + "　·　" + difficulties[level];
  panel.querySelector(".pilots").innerHTML = slots
    .map(
      (p, i) =>
        `<div class="seat ${p ? "live" : ""}"><em style="color:${colors[i]}">${i + 1}P ${i === mine ? ` · ${L("나")}` : ""}</em><canvas width="100" height="85"></canvas>${p ? guns[p.load[0]][0] + " / " + subs[p.load[1]][0] + "<br>" + (i === 0 ? L("편대장") : p.ready ? `✓ ${L("준비 완료")}` : L("준비 중")) : L("대기 중")}</div>`,
    )
    .join("");
  panel.querySelectorAll(".seat canvas").forEach((v, i) => {
    if (slots[i]) craft(v.getContext("2d"), slots[i].load[5], 50, 42, 87);
  });
  let ok =
    slots[0] && slots.filter(Boolean).length > 1 && slots.every((p, i) => !p || !i || p.ready);
  if (host) panel.querySelector("[data-a=launch]").disabled = !ok;
  $("notice").textContent = host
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
  page(
    "pause",
    conn ? "LIVE FLIGHT" : "PAUSED",
    conn ? L("비행 메뉴") : L("일시 정지"),
    `
 <h2>${stages[stage][0]}</h2><p>${equip()}</p><hr>
 <p>${conn ? L("협동 전투는 계속 진행됩니다. 편대장이 떠나면 작전이 종료됩니다.") : L("이동은 방향키나 드래그, 정밀 이동은 Shift, 궁극기는 X 또는 스페이스입니다.")}</p>
 <div class="bottom">${btn("exit", L("출격 종료"))}${btn("audio", sound ? L("음소거") : L("소리 켜기"))}${btn("resume", L("계속하기"), "gold")}</div>`,
    true,
    "resume",
  );
}
function results() {
  let win = game.end > 0;
  localBest = Math.max(localBest, game.score);
  page(
    "result",
    win ? "MISSION COMPLETE" : "MISSION FAILED",
    win ? L("작전 성공") : L("작전 실패"),
    `
 <h2>${pad(stage + 1)}　${stages[stage][0]} · ${difficulties[game.difficulty]}</h2><hr><em>SCORE</em><h1 style="color:var(--gold)">${game.score.toLocaleString()}</h1>
 <p>${L("격파")} ${game.kills} · ${L("시설")} ${game.ground} · ${L("최대 연속")} ${game.peak} · ${L("스침")} ${game.grazes}<br>${L("이번 실행 최고 점수")} ${localBest.toLocaleString()}</p><br>
 ${game.players.map((p) => '<p style="color:' + colors[p.s] + '">' + (p.s + 1) + "P　" + p.frags + `${L("대 격추")}　` + guns[p.l[0]][0] + " Lv." + p.m + " / " + subs[p.l[1]][0] + " Lv." + p.b + "</p>").join("")}
 ${guest && conn ? '<p id="finishRank" aria-live="polite"></p>' : `<button class="rankLink" data-a="ranking">${icon("trophy")}${L("순위표")}<span id="finishRank" aria-live="polite"></span></button>`}
 <div class="bottom">${btn("exit", L("타이틀"))}${conn ? (host ? btn("regroup", L("대기실로"), "gold") : `<p>${L("편대장이 대기실로 돌아올 때까지 기다려 주세요.")}</p>`) : btn("launch", L("재도전")) + (win && stage < 9 ? btn("next", L("다음 지역"), "gold") : btn("solo", L("지역 선택"), "gold"))}</div>`,
    true,
    "",
  );
  boards.summary(game);
  boards.finish(game, runID);
}

async function action(a) {
  if (!a) return;
  initAudio();
  tone(640, 0.055, 0.025, "square");
  if (a === "ranking") return boards.open();
  if (a === "audio") {
    sound = !sound;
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
  if (a === "exit" || a === "home") return home();
  if (a === "help") return help();
  if (a === "solo") return mapsMenu();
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
  if (a === "resume") {
    mode = "play";
    panel.hidden = true;
    return;
  }
  if (a === "next") {
    stage = (stage + 1) % 10;
    return launch();
  }
  if (a === "hangar") {
    backTo = mode;
    ready = false;
    tab = 3;
    return hangar();
  }
  if (a === "done") return backTo === "maps" ? mapsMenu() : backTo === "lobby" ? lobby() : home();
  if (a.startsWith("diff")) {
    level = +a.at(-1);
    return mapsMenu();
  }
  if (a.startsWith("map")) {
    stage = +a.at(-1);
    return mapsMenu();
  }
  if (a.startsWith("tab")) tab = +a.at(-1);
  if (a.startsWith("gun")) loadout[tab === 3 ? 5 : tab] = +a.slice(3);
  if (a.startsWith("perk")) loadout[3 + tab] = +a.at(-1);
  if (a.startsWith("lv")) rangeLevel = +a.slice(2);
  if (a === "preset") {
    loadout = builds[preset++ % builds.length].slice();
    tab = 0;
    rangeLevel = 10;
  }
  hangar();
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (b) action(b.dataset.a);
});
