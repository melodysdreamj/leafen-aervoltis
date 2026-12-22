"use strict";
// Everything discovered so far. What is still missing shows as a silhouette
// with a hint how to get there.
let shelfTab = "pairs",
  shelfLook = -1;
const setText = (i) => L(setTexts[floor(i / 3)][i % 3]);
function archive(tab) {
  if (tab) {
    shelfTab = tab;
    shelfLook = -1;
  }
  const d = logbook.career,
    v = view(d),
    all = { pairs: 256, fusions: 60, sets: 24, modules: 72, medals: 30 },
    have = { pairs: v.count.pairs, fusions: v.count.fusions, sets: v.count.sets, modules: v.own.modules.size, medals: v.count.medals },
    names = { pairs: L("공명"), fusions: L("융합"), sets: L("묶음"), modules: L("모듈"), medals: L("메달") };
  const next = milestones[shelfTab]?.find((n) => n > have[shelfTab]);
  const old = mode === "archive" ? panel.querySelector(".shelf")?.scrollTop || 0 : 0;
  page(
    "archive",
    "ARCHIVE",
    L("수집함"),
    `
 <div class="gain">${pic(wingsOf(v.rank))}<div><b>${L("파일럿 등급 {n}", { n: v.rank })}</b>${bar(v.have / v.need)}<small>${goals(d, 2).map(goalLine).join("<br>")}</small></div>${v.picks ? btn("blueprint", pic(signs.blueprint, "tiny") + L("설계도 고르기"), "gold") : ""}</div>
 <div class="tabs">${Object.keys(names)
   .map((k) => btn("shelf" + k, names[k] + ` <small dir="ltr">${have[k]}/${all[k]}</small>`, k === shelfTab ? "sel" : ""))
   .join("")}</div>
 <div class="shelf is-${shelfTab}">${shelves[shelfTab](d, v)}</div>
 <div class="look">${lookText(d, v) || (next ? `<p>${L("{n}가지를 찾으면 경험치 {x}을 받습니다.", { n: next, x: milestoneXP })}</p>` : `<p>${L("칸을 누르면 자세히 볼 수 있습니다.")}</p>`)}</div>
 <div class="bottom"><p class="push" id="whereKept">${keptText()}</p>${btn("home", L("확인"), "gold")}</div>`,
  );
  panel.querySelector(".shelf").scrollTop = old;
}
const keptText = () =>
  logbook.where === "visit"
    ? L("이 기록은 이번 방문 동안만 남습니다.")
    : logbook.trouble
      ? L("지금은 저장하지 못했습니다. 연결되면 자동으로 저장합니다.")
      : "";
const shelves = {
  pairs(d) {
    let s = `<div class="matrix"><span></span>${subs.map((q, i) => `<span title="${q[0]}">${gear(1, i)}</span>`).join("")}`;
    for (let g = 0; g < 16; g++) {
      s += `<span title="${guns[g][0]}">${gear(0, g)}</span>`;
      for (let k = 0; k < 16; k++) {
        const i = g * 16 + k,
          on = hexHas(d.p, i);
        s += `<button data-a="look:${i}" class="${on ? "on" : ""} ${i === shelfLook ? "sel" : ""}" style="--a:${guns[g][1]};--b:${subs[k][1]}" aria-label="${guns[g][0]} · ${subs[k][0]}"></button>`;
      }
    }
    return s + "</div>";
  },
  fusions: (d) =>
    fusions
      .map((q, i) => {
        const on = hexHas(d.f, i);
        return `<button data-a="look:${i}" class="mix ${on ? "on" : ""} ${i === shelfLook ? "sel" : ""}">${pic(q[0], on ? "" : "dark")}${pic(q[1], on ? "" : "dark")}<b>${on ? (fusionNamed() ? fusionName(i) : "✦") : "?"}</b></button>`;
      })
      .join(""),
  sets: (d) =>
    families
      .map(
        (f, n) =>
          `<div class="setrow">${pic(signs.family + n)}<b style="color:${f[1]}">${L(f[0])}</b><ul>${[0, 1, 2].map((j) => `<li class="${hexHas(d.t, n * 3 + j) ? "on" : ""}"><b>${2 + j * 2}</b> ${L(setTexts[n][j])}</li>`).join("")}</ul></div>`,
      )
      .join(""),
  modules: (d, v) =>
    modules
      .map((q, i) => `<button data-a="look:${i}" class="r${rarity(i)} ${v.own.modules.has(i) ? "on" : ""} ${i === shelfLook ? "sel" : ""}" aria-label="${L(q[0])}">${pic(i, v.own.modules.has(i) ? "" : "dark")}</button>`)
      .join(""),
  medals: (d) =>
    stages
      .slice(0, 10)
      .map(
        (q, i) =>
          `<div class="setrow"><b>${pad(i + 1)} ${stageOpen(d, i) ? q[0] : "?"}</b><ul>${["", ...feats[i]].map((f, j) => `<li class="${d.m[i] & (1 << j) ? "on" : ""}">${pic(signs.win + j, d.m[i] & (1 << j) ? "" : "off")}${j ? featText(f) : L("승리")}</li>`).join("")}</ul></div>`,
      )
      .join(""),
};
function lookText(d, v) {
  const i = shelfLook;
  if (i < 0) return "";
  if (shelfTab === "pairs") {
    const gun = i >> 4,
      sub = i & 15,
      on = hexHas(d.p, i),
      line = `${guns[gun][0]} · ${subs[sub][0]}`;
    if (on) return `<h2>◈ ${pairName(i)}</h2><em>${line}</em>${pairText(i).map((s) => `<p>${s}</p>`).join("")}`;
    const missing = [!v.own.guns.has(gun) && ["guns", gun], !v.own.subs.has(sub) && ["subs", sub]].filter(Boolean);
    return `<h2>${line}</h2><p>${missing.length ? missing.map((q) => thing(...q).name + " — " + lockOf(...q).text).join("<br>") : L("두 무기를 모두 가졌습니다. 이 짝으로 출격해 4레벨까지 키우면 밝혀집니다.")}</p>`;
  }
  if (shelfTab === "fusions") {
    const q = fusions[i];
    if (hexHas(d.f, i)) return `<h2>✦ ${fusionName(i)}</h2><em>${L(modules[q[0]][0])} · ${L(modules[q[1]][0])}</em><p>${fusionText(i)}</p>`;
    // The first half is given away once it is open, the second stays a family.
    const [a, b] = v.own.modules.has(q[0]) ? q : [q[1], q[0]];
    return `<h2>?</h2><p>${v.own.modules.has(a) ? L("{a}에 {b} 계열 모듈 하나를 더하면 만들어집니다.", { a: L(modules[a][0]), b: L(families[familyOf(b)][0]) }) : L("{a} 계열과 {b} 계열이 만나면 만들어집니다.", { a: L(families[familyOf(a)][0]), b: L(families[familyOf(b)][0]) })}</p>`;
  }
  if (shelfTab === "modules") {
    const f = familyOf(i);
    return `<h2 style="color:${families[f][1]}">${L(modules[i][0])}</h2><p>${L(modules[i][1])}</p>${v.own.modules.has(i) ? "" : `<div class="locked">${lockLine(lockOf("modules", i))}</div>`}`;
  }
  return "";
}
function archiveLook(i) {
  shelfLook = shelfLook === +i ? -1 : +i;
  archive();
}
