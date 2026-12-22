"use strict";
// Weapons, ships and modules, with a range where everything can be tried,
// also what is still locked. `trial` is what flies on the range, `loadout`
// is what really takes off.
let trial = [0, 0, 0, 0, 0, 0, 0],
  rangeMods = [];
const slotOf = (tab) => (tab === 3 ? 5 : tab);
const kindOf = (tab) => (tab === 3 ? "ships" : kinds[tab]);
const pairName = (i) => (pairNames[language] ? pairNames[language][i] : guns[i >> 4][0] + " × " + subs[i & 15][0]);
// Only Korean and English have a name of their own for every fusion.
const fusionNamed = () => language === "ko" || language === "en";
const fusionName = (i) =>
  language === "ko" ? fusions[i][7] : language === "en" ? fusions[i][8] : L(modules[fusions[i][0]][0]) + " × " + L(modules[fusions[i][1]][0]);
const setName = (i) => L(families[floor(i / 3)][0]) + " " + [2, 4, 6][i % 3];
const fusionText = (i) => {
  const q = fusions[i];
  return L(fusionTriggers[q[2]], { n: q[3] }) + " — " + L(effectNames[q[4]]);
};
function pairText(i) {
  const gun = i >> 4,
    sub = i & 15,
    more = extraEffects[i];
  return [
    L("명중을 쌓으면") + " — " + L(effectNames[sub]) + ". " + L(traits[gun]) + ".",
    more ? L("이 짝만의 효과") + " — " + L(effectNames[more[0]]) : "",
    L(triggers[gun]) + ".",
  ].filter(Boolean);
}
function hangar() {
  const d = logbook.career,
    { own, rank } = view(d),
    air = tab === 3,
    lab = tab === 4,
    a = air ? ships : arsenal[tab] || [],
    k = trial[slotOf(tab)],
    w = a[k],
    pairId = pairOf(trial),
    seenPair = hexHas(d.p, pairId),
    h = ships[trial[5]],
    kind = kindOf(tab),
    shut = !lab && !own[kind].has(k);
  const box = mode === "hangar" ? panel.firstElementChild : null,
    scroll = box?.scrollTop || 0,
    inner = box?.querySelector(".modgrid")?.scrollTop || 0;
  page(
    "hangar",
    "HANGAR   /   " + h[1],
    L("격납고"),
    `
 <div class="layout">
 <div class="test"><canvas id="range" width="540" height="880"></canvas><div class="testbuttons">${[1, 4, 10].map((i) => btn("lv" + i, "Lv." + i, i === rangeLevel ? "sel" : "")).join("")}</div></div>
 <div class="workbench">
 <div class="tabs">${[0, 1, 2, 3, 4].map((i) => btn("tab" + i, i === 3 ? L("기체") : i === 4 ? L("모듈") : labels[i], tab === i ? "sel" : "")).join("")}</div>
 ${
   lab
     ? `<div class="modgrid">${modules.map((q, i) => `<button class="${rangeMods.includes(i) ? "sel" : ""} ${own.modules.has(i) ? "" : "shut"} r${rarity(i)}" data-a="mod${i}" title="${L(q[0])}" aria-label="${L(q[0])}" aria-pressed="${rangeMods.includes(i)}">${pic(i)}</button>`).join("")}</div>${moduleInfo(own, rank)}`
     : `<div class="grid ${air ? "hangars" : ""}">${a.map((v, i) => `<button class="tile ${k === i ? "sel" : ""} ${own[kind].has(i) ? "" : "shut"}" data-a="gun${i}" style="--ink:${air ? v[2] : v[1]}" aria-pressed="${k === i}">${air ? plane(i, trial[6]) : gear(tab, i)}${v[0]}${own[kind].has(i) ? "" : icon("lock")}</button>`).join("")}</div>
 <div class="info"><h2 style="color:${air ? w[2] : w[1]}">${w[0]} ${air ? " · " + w[3] : ""}</h2><p>${air ? w[4] : w[2]}</p></div>
 ${shut ? `<div class="locked">${lockLine(lockOf(kind, k))}</div>` : ""}
 ${air ? shipExtras(own, w) : tab === 2 ? `<p class="ulttip">${L("궁극기는 모두 화면의 적탄을 지웁니다. 4초 안에 동료와 이어 쓰면 합동기가 됩니다.")}</p>` : branches(d, w, k, shut)}
 ${tab < 2 ? `<div class="combo"><b>◈　${seenPair ? pairName(pairId) : L("아직 모르는 공명")}</b><span>${seenPair ? pairText(pairId)[0] : L("이 짝으로 출격해 두 무기를 4레벨까지 키우면 밝혀집니다.")}</span></div>` : ""}`
 }
 </div></div>
 <div class="bottom"><p class="push">${equip()}</p>${tab < 2 ? btn("preset", L("새로운 짝")) : ""}${btn("done", L("장착 완료"), "gold")}</div>`,
    false,
    "done",
  );
  panel.querySelector(".box").classList.add("lab");
  panel.querySelector(".box").scrollTop = scroll;
  if (panel.querySelector(".modgrid")) panel.querySelector(".modgrid").scrollTop = inner;
  startRange();
}
function branches(d, w, k, shut) {
  const n = (tab ? d.ks : d.kg)[k],
    open = n >= PRACTICE;
  return `<div class="branch">${[0, 1]
    .map((i) =>
      btn(
        "perk" + i,
        "<span>LV.4</span> " + (i && !open ? icon("lock") : "") + w[3 + i * 2] + "<small>" + (i && !open && !shut ? L("이 무기로 {n}번 출격하면 열립니다.", { n: PRACTICE }) + ` <bdi dir="ltr">${n} / ${PRACTICE}</bdi>` : w[4 + i * 2]) + "</small>",
        (trial[3 + tab] === i ? "sel " : "") + (i && !open ? "shut" : ""),
      ),
    )
    .join("")}</div>
 <p class="evo"><b>LV.10</b>　${tab ? auxEvo[k] : evolution[k].join(" · ")}</p>`;
}
function shipExtras(own, w) {
  return `<div class="row gauges">${[L("내구도"), L("기동력")].map((n, i) => `<div>${n}<meter min="0" max="8" value="${w[5 + i]}"></meter></div>`).join("")}</div>
 <em>${L("도색")}</em><div class="paints">${paints.map(([name, col], i) => `<button class="${trial[6] === i ? "sel" : ""} ${own.paints.has(i) ? "" : "shut"}" style="--ink:${col || "#e8eefc"}" data-a="paint${i}" title="${L(name)}" aria-label="${L(name)}">${own.paints.has(i) ? "" : icon("lock")}</button>`).join("")}</div>
 ${own.paints.has(trial[6]) ? "" : `<div class="locked">${lockLine(lockOf("paints", trial[6]))}</div>`}`;
}
function moduleInfo(own) {
  const i = rangeMods.at(-1);
  if (i === undefined) return `<p class="modinfo">${L("모듈을 눌러 시험해 보세요. 여섯 개까지 함께 켤 수 있습니다. 비행 중에는 열려 있는 모듈 가운데서 나옵니다.")}</p>`;
  const f = familyOf(i),
    made = fusions.flatMap((q, n) => (rangeMods.includes(q[0]) && rangeMods.includes(q[1]) ? [n] : []));
  return `<div class="modinfo"><h2 style="color:${families[f][1]}">${pic(signs.family + f, "tiny")}${L(modules[i][0])}</h2><p>${L(modules[i][1])}</p>
 ${own.modules.has(i) ? "" : `<div class="locked">${lockLine(lockOf("modules", i))}</div>`}
 ${made.map((n) => `<p class="made">✦ ${hexHas(logbook.career.f, n) ? fusionName(n) + " · " + fusionText(n) : L("무언가 융합됐습니다. 비행 중에 만들면 이름이 밝혀집니다.")}</p>`).join("")}</div>`;
}
function startRange() {
  rangeCtx = $("range").getContext("2d");
  rangeGame = world(0, true, 5);
  const p = pilot(0, trial);
  p.b = p.m = rangeLevel;
  p.mods = [...rangeMods];
  rangeGame.players = [p];
  refit(p);
}
function tryOut(kind, i) {
  backTo = mode === "blueprint" ? "blueprint" : "home";
  if (mode === "maps" || mode === "result") backTo = "maps";
  trial = [...loadout];
  rangeMods = [];
  rangeLevel = 4;
  if (kind === "modules") {
    tab = 4;
    rangeMods = [i];
    rangeLevel = 10;
  } else if (kind === "ships") {
    tab = 3;
    trial[5] = i;
  } else if (kind === "branchA" || kind === "branchB") {
    tab = kind === "branchA" ? 0 : 1;
    trial[tab] = i;
    trial[3 + tab] = 1;
  } else {
    tab = kinds.indexOf(kind);
    trial[tab] = i;
  }
  hangar();
}
function hangarAction(a) {
  const d = logbook.career,
    { own } = view(d),
    // What is open is taken along at once, what is locked only flies here.
    wear = () => {
      const want = [...trial],
        fit = fitLoadout(d, want);
      for (const i of [0, 1, 2, 5, 6]) if (fit[i] === want[i]) loadout[i] = want[i];
      for (const i of [0, 1]) if (loadout[i] === trial[i]) loadout[3 + i] = fit[3 + i];
      loadout = fitLoadout(d, loadout);
      keep();
    };
  if (a.startsWith("tab")) {
    tab = +a.at(-1);
    trial = [...loadout];
    if (tab === 4) rangeLevel = Math.max(rangeLevel, 4);
  }
  if (a.startsWith("gun")) {
    const s = slotOf(tab);
    trial[s] = +a.slice(3);
    if (tab < 2) trial[3 + tab] = loadout[tab] === trial[tab] ? loadout[3 + tab] : 0;
    wear();
  }
  if (a.startsWith("paint")) {
    trial[6] = +a.slice(5);
    wear();
  }
  if (a.startsWith("perk")) {
    trial[3 + tab] = +a.at(-1);
    wear();
  }
  if (a.startsWith("mod")) {
    const i = +a.slice(3);
    if (rangeMods.at(-1) === i) rangeMods.pop();
    else {
      rangeMods = rangeMods.filter((q) => q !== i);
      rangeMods.push(i);
      if (rangeMods.length > 6) rangeMods.shift();
    }
  }
  if (a.startsWith("lv")) rangeLevel = +a.slice(2);
  if (a === "preset") {
    // A pair that is open and still unknown, if there is one.
    const open = [];
    for (const g of own.guns) for (const s of own.subs) open.push(g * 16 + s);
    const fresh = open.filter((i) => !hexHas(d.p, i)),
      list = fresh.length ? fresh : open,
      i = list[floor(Math.random() * list.length)];
    trial[0] = i >> 4;
    trial[1] = i & 15;
    trial[3] = trial[4] = 0;
    wear();
  }
  hangar();
}
