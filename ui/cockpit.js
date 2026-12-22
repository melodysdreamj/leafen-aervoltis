"use strict";
// What lies over the field during a flight: the choice of modules, news of
// fusions and resonance, short hints, the way to the boss.
const cockpit = (() => {
  let shown = "",
    code = 0,
    lit = 0,
    news = [],
    until = 0,
    heardSay = new Set(),
    told = new Set(),
    tipUntil = 0,
    wayKey = "";
  const draftBox = $("draft"),
    sayBox = $("say"),
    tipBox = $("tip");
  function clear() {
    shown = "";
    code = 0;
    wayKey = "";
    news = [];
    until = tipUntil = 0;
    heardSay.clear();
    told.clear();
    draftBox.hidden = sayBox.hidden = tipBox.hidden = true;
    $("arena").classList.remove("frozen");
  }
  const partners = (id) => fusions.flatMap((q, i) => (q[0] === id ? [[i, q[1]]] : q[1] === id ? [[i, q[0]]] : []));
  // What a card would do with the modules already on board.
  function promise(p, id) {
    if (id >= 72) return "";
    const f = familyOf(id),
      n = p.mods.filter((q) => familyOf(q) === f).length + 1,
      out = [],
      d = logbook.career;
    if (n === 2 || n === 4 || n === 6)
      out.push(`<span class="hot">${pic(signs.family + f, "tiny")}${L("묶음 완성")} · ${L(setTexts[f][n / 2 - 1])}</span>`);
    else out.push(`<span>${pic(signs.family + f, "tiny")}${L(families[f][0])} ${n}/${n < 2 ? 2 : n < 4 ? 4 : 6}</span>`);
    const mine = partners(id),
      old = giveWay(p.mods);
    if (old >= 0) out.push(`<span class="swap">${pic(old, "tiny")}${L("{name} 대신", { name: L(modules[old][0]) })}</span>`);
    for (const [i, other] of mine)
      if (p.mods.includes(other))
        out.push(`<span class="hot">✦ ${hexHas(d.f, i) ? fusionName(i) + " · " + fusionText(i) : L("{name}과 융합", { name: L(modules[other][0]) })}</span>`);
    const open = mine.filter(([, other]) => !p.mods.includes(other) && (p.pool || starterModules).includes(other)).slice(0, 3);
    if (open.length) out.push(`<span class="soft">✦ ${open.map(([, other]) => pic(other, "tiny")).join("")}</span>`);
    return out.join("");
  }
  function cardOf(p, id, i, kind) {
    let art, name, text, tag, extra, cls;
    if (kind === "route") {
      const danger = id === 100;
      art = pic(danger ? signs.danger : signs.repair);
      name = danger ? L("위험한 항로") : L("안전한 항로");
      text = danger ? L("정예기가 섞인 거센 편대. 다음 선택에서 희귀 모듈이 반드시 나옵니다.") : L("적이 적습니다. 지금 내구도를 1 회복합니다.");
      tag = danger ? L("위험") : L("안전");
      extra = "";
      cls = danger ? "danger" : "safe";
    } else if (id >= 72) {
      art = pic(id === 76 ? signs.repair : signs.crate);
      name = L(tuning[id - 72][0]);
      text = L(tuning[id - 72][1]);
      tag = L("조정");
      extra = "";
      cls = "r0";
    } else {
      art = pic(id);
      name = L(modules[id][0]);
      text = L(modules[id][1]);
      tag = [L("일반"), L("고급"), L("희귀")][rarity(id)];
      extra = promise(p, id);
      cls = "r" + rarity(id);
    }
    return `<button class="card ${cls}" data-a="card${i}" style="--n:${i};--tag:${Math.max(30, tag.length * 7.4 + 4)};--ink:${id < 72 && kind !== "route" ? families[familyOf(id)][1] : "#8fdcff"}"><kbd>${i + 1}</kbd><em>${tag}</em>${art}<div><b>${name}</b><p>${text}</p><div class="hints">${extra}</div></div></button>`;
  }
  function draft(g, me) {
    const d = g.draft,
      p = g.players.find((q) => q.s === me);
    if (!d || !p) {
      if (shown) {
        shown = "";
        draftBox.hidden = true;
        $("arena").classList.remove("frozen");
      }
      return;
    }
    const cards = d.offers[me] || [],
      key = d.n + "/" + cards.join() + "/" + language;
    if (key !== shown) {
      const again = shown.startsWith(d.n + "/");
      shown = key;
      lit = -1;
      tipBox.hidden = sayBox.hidden = true;
      draftBox.className = (d.kind === "route" ? "route" : "") + (again ? " again" : "");
      draftBox.innerHTML = `<h2>${d.kind === "route" ? L("항로를 고르세요") : L("모듈을 고르세요")}</h2><div class="cards3">${cards.map((id, i) => cardOf(p, id, i, d.kind)).join("")}</div><div class="under"><span class="crewpicks"></span>${d.kind === "module" && p.reroll > 0 ? `<button class="btn" data-a="card3"><kbd>R</kbd>${L("다시 뽑기")} · ${p.reroll}</button>` : ""}</div>${d.limit ? `<span class="bar clock"><i></i></span>` : ""}`;
      draftBox.hidden = false;
      $("arena").classList.add("frozen");
      if (!again) chime(d.kind === "route" ? 1 : 0);
    }
    const done = d.done[me],
      mineNow = done !== undefined ? done : floor(code / 8) === d.n && code % 8 < 4 ? (code % 8) - 1 : -1;
    draftBox.querySelectorAll(".card").forEach((v, i) => {
      v.classList.toggle("picked", i === mineNow);
      v.classList.toggle("passed", mineNow >= 0 && i !== mineNow);
      v.classList.toggle("lit", i === lit);
    });
    if (d.limit) {
      draftBox.querySelector(".clock i").style.width = 100 - (100 * d.at) / d.limit + "%";
      const s = g.players.map((q) => `<b style="color:${colors[q.s]}">${q.s + 1}P ${d.done[q.s] !== undefined ? "✓" : "···"}</b>`).join(" "),
        node = draftBox.querySelector(".crewpicks");
      if (node.innerHTML !== s) node.innerHTML = s;
    }
  }
  function press(i) {
    const d = game?.draft;
    if (!d || mode !== "play" || d.done[mine] !== undefined) return;
    const p = game.players.find((q) => q.s === mine);
    if (i === 3 ? d.kind !== "module" || !(p?.reroll > 0) : i >= (d.offers[mine] || []).length) return;
    code = d.n * 8 + i + 1;
    tone(i === 3 ? 420 : 880, 0.09, 0.04, "triangle", i === 3 ? 640 : 1320);
    send();
  }
  // Keys while a choice is open. Answers true when the key was used.
  function key(e) {
    if (!game?.draft || mode !== "play") return false;
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2, KeyR: 3 }[e.code],
      size = game.draft.offers[mine]?.length || 0;
    if (n !== undefined) {
      if (!e.repeat) press(n);
      return true;
    }
    if (e.repeat) return true;
    if (e.code === "ArrowLeft" || e.code === "KeyA") lit = lit < 0 ? 0 : (lit + size - 1) % size;
    else if (e.code === "ArrowRight" || e.code === "KeyD") lit = (lit + 1) % size;
    else if ((e.code === "Enter" || e.code === "Space") && lit >= 0) press(lit);
    else return false;
    return true;
  }
  function announce(g, me, now) {
    for (const f of g.fx) {
      if (f.k !== "say" || heardSay.has(f.i)) continue;
      heardSay.add(f.i);
      if (f.y2 !== me) continue;
      const i = f.x2;
      if (i >= 256) news.push([`◈ ${L("공명")}`, pairName(i - 256)]);
      else if (i >= 100) news.push([L("묶음 완성"), setName(i - 100)]);
      else news.push([`✦ ${L("융합")}`, fusionName(i)]);
    }
    if (now > until && !g.draft) {
      const q = news.shift();
      if (q) {
        sayBox.innerHTML = `<em>${q[0]}</em> <b>${q[1]}</b>`;
        sayBox.hidden = true;
        void sayBox.offsetWidth;
        sayBox.hidden = false;
        until = now + (news.length ? 1300 : 2200);
        chime(2);
      } else if (!sayBox.hidden) sayBox.hidden = true;
    }
  }
  function tip(id, head, text, now, ms = 5200) {
    if (told.has(id)) return;
    told.add(id);
    tipBox.innerHTML = (head ? `<b>${head}</b> ` : "") + text;
    tipBox.hidden = false;
    tipUntil = now + ms;
  }
  function hints(g, p, now) {
    const d = logbook.career;
    if (g.tip !== undefined && g.t - g.tipAt < 60) tip("foe" + g.tip, L(newcomers[g.tip][0]), L(newcomers[g.tip][1]), now);
    if (d.n === 0 && !conn) {
      if (g.t > 80 && g.t < 300) tip("move", "", L("방향키나 드래그로 움직이세요. 발사는 자동입니다."), now, 6000);
      if (g.t > 480 && p.u >= 100) tip("ult", "", L("궁극기가 찼습니다. X 키나 번개 버튼을 누르세요."), now, 6000);
      if (g.t > 700 && g.leg === 2) tip("graze", "", L("적탄을 아슬아슬하게 스치면 궁극기가 더 빨리 찹니다."), now);
    }
    if (d.c[2] === 0 && !told.has("elite") && g.enemies.some((e) => e.elite && e.y > 40))
      tip("elite", L("정예기"), L("이름표가 특징을 알려 줍니다. 떨어뜨리면 반드시 보급이 나옵니다."), now);
    if (g.difficulty === 3 && !g.endless && g.t > 95 && g.t < 200) tip("remix", L(remixes[g.map][0]), L(remixes[g.map][1]), now);
    if (g.laws && g.t - g.lawAt < 90) tip("law" + g.law, `${L("새 규칙")} · ${L(remixes[g.law][0])}`, L(remixes[g.law][1]), now, 6500);
    if (!tipBox.hidden && now > tipUntil) tipBox.hidden = true;
  }
  function way(g) {
    const from = g.endless ? g.roundAt || 0 : 0,
      { all, part } = flown(g),
      at = floor(400 * part),
      key = at + "/" + all + "/" + (g.round || 0) + language;
    if (key === wayKey) return;
    wayKey = key;
    let n = 0;
    const marks = g.legs
      .slice(from)
      .filter(stretch)
      .map((l) => (l.k === "waves" ? (n++, "") : `<b class="${l.k}" style="left:${(100 * n++) / all}%"></b>`))
      .join("");
    $("way").innerHTML =
      `<i style="width:${at / 4}%"></i>${marks}` + (g.endless ? `<span>${L("{n}회차", { n: g.round || 1 })}</span>` : "");
  }
  return {
    clear,
    press,
    key,
    get code() {
      return code;
    },
    frame(g, p, me) {
      const now = performance.now();
      // The next map of the endless front loads during the round before it.
      if (g.endless && g.legs[g.leg]?.k !== "move") gallery.picture("stage-" + ((g.map + 1) % 10)).catch(() => {});
      draft(g, me);
      announce(g, me, now);
      hints(g, p, now);
      way(g);
    },
  };
})();
