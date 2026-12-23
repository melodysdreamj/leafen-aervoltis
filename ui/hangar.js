"use strict";
// Weapons, ships and modules, with a range where everything can be tried.
let rangeMods = [];
const slotOf = (tab) => (tab === 3 ? 5 : tab);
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
    air = tab === 3,
    lab = tab === 4,
    a = air ? ships : arsenal[tab] || [],
    k = loadout[slotOf(tab)],
    w = a[k],
    pairId = pairOf(loadout),
    seenPair = hexHas(d.p, pairId),
    h = ships[loadout[5]];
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
     ? `<div class="modgrid">${modules.map((q, i) => `<button class="${rangeMods.includes(i) ? "sel" : ""} r${rarity(i)}" data-a="mod${i}" title="${L(q[0])}" aria-label="${L(q[0])}" aria-pressed="${rangeMods.includes(i)}">${pic(i)}</button>`).join("")}</div>${moduleInfo()}`
     : `<div class="grid ${air ? "hangars" : ""}">${a.map((v, i) => `<button class="tile ${k === i ? "sel" : ""}" data-a="gun${i}" style="--ink:${air ? v[2] : v[1]}" aria-pressed="${k === i}">${air ? plane(i, loadout[6]) : gear(tab, i)}${v[0]}</button>`).join("")}</div>
 <div class="info"><h2 style="color:${air ? w[2] : w[1]}">${w[0]} ${air ? " · " + w[3] : ""}</h2><p>${air ? w[4] : w[2]}</p></div>
 ${air ? shipExtras(w) : tab === 2 ? `<p class="ulttip">${L("궁극기는 모두 화면의 적탄을 지웁니다. 4초 안에 동료와 이어 쓰면 합동기가 됩니다.")}</p>` : branches(w, k)}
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
function branches(w, k) {
  return `<div class="branch">${[0, 1]
    .map((i) => btn("perk" + i, "<span>LV.4</span> " + w[3 + i * 2] + "<small>" + w[4 + i * 2] + "</small>", loadout[3 + tab] === i ? "sel" : ""))
    .join("")}</div>
 <p class="evo"><b>LV.10</b>　${tab ? auxEvo[k] : evolution[k].join(" · ")}</p>`;
}
function shipExtras(w) {
  return `<div class="row gauges">${[L("내구도"), L("기동력")].map((n, i) => `<div>${n}<meter min="0" max="8" value="${w[5 + i]}"></meter></div>`).join("")}</div>
 <em>${L("도색")}</em><div class="paints">${paints.map(([name, col], i) => `<button class="${loadout[6] === i ? "sel" : ""}" style="--ink:${col || "#e8eefc"}" data-a="paint${i}" title="${L(name)}" aria-label="${L(name)}" aria-pressed="${loadout[6] === i}"></button>`).join("")}</div>`;
}
function moduleInfo() {
  const i = rangeMods.at(-1);
  if (i === undefined) return `<p class="modinfo">${L("모듈을 눌러 시험해 보세요. 여섯 개까지 함께 켤 수 있습니다.")}</p>`;
  const f = familyOf(i),
    made = fusions.flatMap((q, n) => (rangeMods.includes(q[0]) && rangeMods.includes(q[1]) ? [n] : []));
  return `<div class="modinfo"><h2 style="color:${families[f][1]}">${pic(signs.family + f, "tiny")}${L(modules[i][0])}</h2><p>${L(modules[i][1])}</p>
 ${made.map((n) => `<p class="made">✦ ${hexHas(logbook.career.f, n) ? fusionName(n) + " · " + fusionText(n) : L("무언가 융합됐습니다. 비행 중에 만들면 이름이 밝혀집니다.")}</p>`).join("")}</div>`;
}
function startRange() {
  rangeCtx = $("range").getContext("2d");
  rangeGame = world(0, true, 5);
  const p = pilot(0, loadout);
  p.b = p.m = rangeLevel;
  p.mods = [...rangeMods];
  rangeGame.players = [p];
  refit(p);
}
function hangarAction(a) {
  // Whatever is picked is worn at once. A new weapon starts with its first perk.
  const wear = (slot, i) => {
    if (slot < 2 && loadout[slot] !== i) loadout[3 + slot] = 0;
    loadout[slot] = i;
    keep();
  };
  if (a.startsWith("tab")) {
    tab = +a.at(-1);
    if (tab === 4) rangeLevel = Math.max(rangeLevel, 4);
  }
  if (a.startsWith("gun")) wear(slotOf(tab), +a.slice(3));
  if (a.startsWith("paint")) wear(6, +a.slice(5));
  if (a.startsWith("perk")) wear(3 + tab, +a.at(-1));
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
    // A pair whose resonance is still unknown, if there is one.
    const all = Array.from({ length: guns.length * subs.length }, (_, i) => i),
      unknown = all.filter((i) => !hexHas(logbook.career.p, i)),
      list = unknown.length ? unknown : all,
      i = list[floor(Math.random() * list.length)];
    wear(0, i >> 4);
    wear(1, i & 15);
  }
  hangar();
}
