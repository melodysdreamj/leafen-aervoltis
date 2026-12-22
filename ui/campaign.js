"use strict";
// The map of the front, what a flight brought home, blueprints and reveals.
// The machine each stage brings in, for its card and the first meeting.
const newcomers = [
  ["첫 비행", "적을 떨어뜨리고, 보급을 모으고, 모듈을 고르세요."],
  ["지상 포대", "땅 위의 포대가 쏩니다. 연료고를 터뜨리면 둘레까지 휩쓸립니다."],
  ["자폭기", "붉은 선으로 겨눈 다음 곧장 뛰어듭니다. 선에서 벗어나세요."],
  ["빙결기", "쏜 탄이 허공에 멈췄다가 다시 날아옵니다."],
  ["광선함", "붉은 선이 보이면 1초 뒤 그 자리에 광선이 떨어집니다."],
  ["은신기", "쏘기 직전에만 모습을 드러냅니다. 그때 맞히세요."],
  ["방패함", "둘레의 적을 지켜 줍니다. 먼저 떨어뜨리세요."],
  ["분열기", "터지면 작은 기체 셋으로 갈라집니다."],
  ["저격기", "가는 선이 나를 겨누면 곧 광선이 옵니다. 옆으로 비키세요."],
  ["중력 기뢰", "가까이 가면 끌려갑니다. 터뜨리면 둘레의 적탄도 사라집니다."],
];
const levelTexts = ["적탄이 느리고 내구도가 2 높습니다.", "기본 규칙입니다.", "적이 빠르고 단단합니다. 점수 160%.", ""];
let helped = false;
const featText = (q) => L(q[2], { n: q[1] });
function medalRow(i) {
  const m = logbook.career.m[i];
  return `<span class="medals">${[signs.win, signs.feat, signs.skill].map((n, j) => pic(n, m & (1 << j) ? "" : "off")).join("")}</span>`;
}
function mapsMenu() {
  const d = logbook.career;
  if (!stageOpen(d, stage)) stage = nextStage(d);
  const endless = stage === ENDLESS,
    m = stages[stage],
    won = !endless && d.w[stage] > 0,
    has = endless ? 0 : d.m[stage];
  page(
    "maps",
    "CAMPAIGN",
    conn ? L("편대 임무 선택") : L("전선 지도"),
    `
 <div class="cards">${stages
   .slice(0, 10)
   .map(([n], i) => {
     const open = stageOpen(d, i);
     return `<button data-a="map${i}" class="map ${stage === i ? "sel" : ""} ${open ? "" : "shut"} ${open && !d.w[i] ? "front" : ""}"><canvas data-still="${i}" width="300" height="220"></canvas><span><b>${pad(i + 1)}</b>${open ? `<strong>${n}</strong>${medalRow(i)}` : `<strong>${icon("lock")}</strong>`}</span>${d.w[i] & 8 ? pic(signs.remix, "corner") : ""}</button>`;
   })
   .join("")}
 <button data-a="map10" class="map wide ${endless ? "sel" : ""} ${stageOpen(d, ENDLESS) ? "" : "shut"}"><span>${pic(stageOpen(d, ENDLESS) ? signs.endless : signs.crate)}<strong>${L(stages[10][0])}</strong><small>${stageOpen(d, ENDLESS) ? (d.e[0] ? L("최고 기록 {n}회차", { n: d.e[0] }) : L("아직 기록이 없습니다")) : L("스테이지 10을 이기면 열립니다.")}</small></span></button></div>
 <div class="details">${endless ? `<div class="bigpic">${pic(signs.endless)}</div>` : `<canvas id="boss" width="168" height="180"></canvas>`}
 <div class="brief"><h2>${L(m[0])}</h2>${
   endless
     ? `<p>${L(m[2])}</p>`
     : `<p><b class="newfoe">${L(newcomers[stage][0])}</b> ${L(newcomers[stage][1])}</p>
 <ul class="tasks"><li class="${has & 1 ? "got" : ""}">${pic(signs.win)}${L("보스 {name} 격파", { name: m[1] })}</li>${feats[stage].map((q, j) => `<li class="${has & (2 << j) ? "got" : ""}">${pic(signs.feat + j)}${featText(q)}</li>`).join("")}</ul>`
 }</div>
 <div class="difficulty">${
   endless
     ? `<small>${L("세 회차마다 보스가 나옵니다. 순위표가 따로 있습니다.")}</small>`
     : `<div>${difficulties.map((s, i) => btn("diff" + i, (levelOpen(d, stage, i) ? "" : icon("lock")) + s + (d.w[stage] & (1 << i) ? " ✓" : ""), i === level ? "sel" : levelOpen(d, stage, i) ? "" : "shut")).join("")}</div><small>${level === 3 ? `<b>${L(remixes[stage][0])}</b> · ${L(remixes[stage][1])}` : L(levelTexts[level])}${won ? "" : `<br>${pic(signs.blueprint, "tiny")}${L("처음 이기면 설계도 한 장")}`}</small>`
 }</div></div>
 <div class="bottom"><div class="push"><em>LOADOUT</em><p>${equip()}</p></div>${btn("hangar", icon("missile") + L("무장 변경"))}${btn(conn ? "lobby" : "launch", conn ? L("작전 확정") : `${L("출격 시작")} ` + icon("next"), "gold")}</div>`,
    false,
    conn ? "lobby" : "home",
  );
  drawBoss();
  stagecraft.prepare(endless ? 0 : stage);
}
function drawBoss() {
  const v = $("boss");
  if (!v) return;
  const c = v.getContext("2d");
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 84, 90);
  sprite(c, 8 + stage, 42, 45, 76);
}

// ---------------------------------------------------------------- after a flight
let settled = "",
  lastGain = null;
function closeFlight() {
  if (settled === runID) return lastGain;
  settled = runID;
  const before = logbook.career,
    r = reportOf(game, mine);
  if (!r) return (lastGain = null);
  const q = settle(before, r);
  lastGain = { ...q, report: r, from: view(before), to: view(q.career), before };
  if (q.xp) logbook.put(q.career);
  return lastGain;
}
function abandon() {
  // Whoever leaves still keeps what the flight was worth so far.
  if (game && !conn && !game.end) {
    game.end = -1;
    return;
  }
  home();
}
function results() {
  const win = game.end > 0,
    endless = game.endless,
    q = closeFlight(),
    r = q?.report,
    d = logbook.career,
    v = view(d),
    fresh3 = q ? q.medals : 0,
    lost = !win && !endless,
    offer = lost && !conn && d.loss >= 2 && !helped;
  // Whoever shot something down has come some way, and nobody lost at 100 %.
  const way = r ? clamp(round(r.way * 100), game.kills ? 1 : 0, 99) : 0;
  const newPairs = q ? r.pairs.filter((i) => !hexHas(q.before.p, i)) : [],
    newFusions = q ? r.fusions.filter((i) => !hexHas(q.before.f, i)) : [],
    finds = [
      ...newPairs.map((i) => `<li>${gear(0, i >> 4)}${gear(1, i & 15)}<div><b>◈ ${pairName(i)}</b><small>${pairText(i)[0]}</small></div></li>`),
      ...newFusions.map((i) => `<li>${pic(fusions[i][0])}${pic(fusions[i][1])}<div><b>✦ ${fusionName(i)}</b><small>${fusionText(i)}</small></div></li>`),
    ],
    found = [
      ...newFusions.slice(Math.max(0, 3 - newPairs.length)).map((i) => `<span class="hot">✦ ${fusionName(i)}</span>`),
      ...(q ? r.sets.filter((i) => !hexHas(q.before.t, i)).map((i) => `<span>${pic(signs.family + floor(i / 3))}${setName(i)}</span>`) : []),
    ];
  const near = goals(d, 2).filter((g) => g.kind !== "rank" || v.picks === 0);
  page(
    "result",
    win ? "MISSION COMPLETE" : endless ? "LAST STAND" : "MISSION FAILED",
    win ? L("작전 성공") : endless ? L("{n}회차까지 버텼습니다", { n: game.round || 1 }) : L("작전 실패"),
    `
 <div class="tally"><h2>${missionName()}</h2><strong class="score" dir="ltr">${game.score.toLocaleString()}</strong></div>
 ${
   win
     ? `<ul class="tasks big"><li class="${"got" + (fresh3 & 1 ? " new" : "")}">${pic(signs.win)}${L("승리")}</li>${feats[r.map].map((f, j) => `<li class="${medalsOf(r) & (2 << j) ? "got" : ""} ${fresh3 & (2 << j) ? "new" : ""}">${pic(signs.feat + j)}${featText(f)}</li>`).join("")}</ul>`
     : lost
       ? `<p class="lostline">${bar(way / 100, "way")}<span>${L("보스까지 {n}%를 날았습니다.", { n: way })}</span></p>`
       : ""
 }
 ${
   q?.xp
     ? `<div class="gain">${pic(wingsOf(v.rank))}<div><b>${L("파일럿 등급 {n}", { n: v.rank })}${q.to.rank > q.from.rank ? ` <i class="up">▲</i>` : ""}</b>${bar(v.have / v.need, "grow")}<small>${L("경험치")} +${q.to.xp - q.from.xp}</small></div></div>`
     : ""
 }
 ${finds.length + found.length ? `<div class="found"><em>${L("새로 발견")}</em><ul class="finds">${finds.slice(0, 3).join("")}</ul><div class="chips">${found.join("")}</div></div>` : ""}
 ${near.length ? `<p class="goals">${near.map(goalLine).join("<br>")}</p>` : ""}
 <p class="numbers">${L("격파")} ${game.kills} · ${L("최대 연속")} ${game.peak} · ${L("스침")} ${game.grazes} · ${L("피격")} ${r ? r.hits : 0}</p>
 ${game.players.length > 1 ? game.players.map((p) => '<p style="color:' + colors[p.s] + '">' + (p.s + 1) + "P　" + p.frags + `${L("대 격추")}　` + guns[p.l[0]][0] + " Lv." + p.m + " / " + subs[p.l[1]][0] + " Lv." + p.b + "</p>").join("") : ""}
 ${guest && conn ? '<p id="finishRank" aria-live="polite"></p>' : `<button class="rankLink" data-a="ranking">${icon("trophy")}${L("순위표")}<span id="finishRank" aria-live="polite"></span></button>`}
 <p id="keeping" role="status"></p>
 ${offer ? `<div class="aid">${pic(signs.repair)}<p>${L("지원을 받을까요? 내구도 +3, 피해 +25%로 다시 날고, 이기면 똑같이 다음이 열립니다.")}</p>${btn("assisted", L("지원 받고 재도전"))}</div>` : ""}
 <div class="bottom">${btn("exit", L("타이틀"))}${
   conn
     ? host
       ? btn("regroup", L("대기실로"), "gold")
       : `<p>${L("편대장이 대기실로 돌아올 때까지 기다려 주세요.")}</p>`
     : (win ? btn("launch", L("다시 날기")) : btn("maps", L("임무 선택"))) +
       (v.picks
         ? btn("blueprint", L("설계도 고르기"), "gold")
         : win && stage < 9
           ? btn("next", L("다음 스테이지"), "gold")
           : win
             ? btn("maps", L("임무 선택"), "gold")
             : btn(helped ? "assisted" : "launch", L("재도전"), "gold"))
 }</div>`,
    true,
    "",
  );
  boards.summary(game);
  boards.finish(game, runID);
  keeping();
  if (q?.news.length) setTimeout(() => mode === "result" && reveal(q.news), reduceMotion ? 0 : 650);
}

// Says when what was earned has not reached the server yet.
function keeping() {
  const node = $("keeping");
  if (!node) return;
  node.textContent = logbook.where === "visit" ? "" : logbook.trouble ? keptText() : logbook.pending ? L("저장하는 중입니다. 잠시만 창을 닫지 마세요.") : "";
}

// ------------------------------------------------------------------ blueprints
function blueprintPage() {
  const d = logbook.career,
    cards = view(d).picks ? blueprints(d) : [];
  if (!cards.length) return conn ? lobby() : mapsMenu();
  page(
    "blueprint",
    "BLUEPRINT　×" + view(d).picks,
    L("설계도를 고르세요"),
    `<div class="plans">${cards
      .map(([kind, i]) => {
        const t = thing(kind, i);
        return `<div class="plan">${t.art}<em>${t.tag}</em><h2>${t.name}</h2><p>${t.text}</p><div class="row">${btn(`try:${kind}:${i}`, L("시험 비행"))}${btn(`take:${kind}:${i}`, L("고르기"), "gold")}</div></div>`;
      })
      .join("")}</div><p>${L("고르지 않은 설계도도 나중에 다시 나옵니다.")}</p>`,
    false,
    conn ? "lobby" : "home",
  );
}
function takePlan(kind, i) {
  const before = logbook.career,
    next = takeBlueprint(before, kind, i);
  if (next === before) return blueprintPage();
  loadout[kinds.indexOf(kind)] = i;
  loadout = fitLoadout(next, loadout);
  next.l = [...loadout];
  logbook.put(next);
  const t = thing(kind, i);
  toast(L("{name} 장착 완료", { name: t.name }));
  if (view(next).picks) return blueprintPage();
  if (conn) return lobby();
  stage = nextStage(next);
  if (!levelOpen(next, stage, level)) level = 1;
  mapsMenu();
}

// --------------------------------------------------------------------- reveals
// One new thing at a time, large, each with a moment of its own. At most three:
// the prize first, the next stage last. Small things are named under the last.
let waiting = [],
  minor = [];
function reveal(news) {
  const of = (...kind) => news.filter((q) => kind.includes(q[0])),
    prizes = [...of("ships"), ...of("guns", "subs", "ults"), ...of("remix"), ...of("branchA", "branchB")],
    ways = of("stage"),
    mods = of("modules").sort((a, b) => rarity(b[1]) - rarity(a[1])),
    big = prizes.slice(0, 3 - Math.min(1, ways.length));
  if (big.length < 2 && mods.length) big.push(mods.shift());
  waiting = [...big, ...ways.slice(-1)];
  if (!waiting.length) waiting = of("paints").slice(0, 1);
  minor = news.filter((q) => !waiting.includes(q));
  revealNext();
}
function revealNext() {
  if (!waiting.length) return closeReveal();
  const [kind, i] = waiting.shift(),
    t = thing(kind, i),
    last = !waiting.length,
    test = !["stage", "remix", "paints"].includes(kind) && !conn;
  $("reveal").innerHTML = `<div class="prize"><em>${t.tag}</em><div class="shine">${t.art}</div><h1>${t.name}</h1><p>${t.text}</p>
 ${last && minor.length ? `<div class="chips"><em>${L("함께 열린 것")}</em>${minor.slice(0, 5).map(([k, n]) => `<span>${k === "modules" ? pic(n) : k === "paints" ? pic(signs.paint) : ""}${thing(k, n).name}</span>`).join("")}${minor.length > 5 ? `<span dir="ltr">+${minor.length - 5}</span>` : ""}</div>` : ""}
 <div class="row">${last ? "" : btn("skipall", L("건너뛰기"))}${test ? btn(`try:${kind}:${i}`, L("시험 비행")) : ""}${btn("revealed", last ? L("확인") : L("다음"), "gold")}</div></div>`;
  $("reveal").hidden = false;
  dress($("reveal"));
  drawStills($("reveal"));
  chime();
}
function closeReveal() {
  waiting = [];
  $("reveal").hidden = true;
  $("reveal").innerHTML = "";
}
