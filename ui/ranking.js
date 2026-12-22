"use strict";
// Server boards hold one best per leader. Offline boards keep the ten
// highest flights on the device so a solo player can compare loadouts.
// Scores of the first rules cannot be compared with those of today: they stay
// as they are, as the previous season, and nothing is added to them.
const SEASON = 2;
const boards = (() => {
  const modal = document.createElement("dialog");
  modal.id = "ranking";
  modal.setAttribute("aria-labelledby", "rankTitle");
  document.body.append(modal);
  let queryId = 0;
  let volatile = false;
  const fallback = new Map();
  const online = () => framed && !guest;
  const source = () => (online() ? "Leafen" : volatile ? L("이번 세션만") : L("이 기기"));
  const category = (g) => ({
    season: SEASON,
    stage: g.endless ? ENDLESS : g.map,
    difficulty: g.difficulty,
    size: g.team.filter(Boolean).length,
  });
  const hasGear = (ship, gun, aux) =>
    [ship, gun, aux].every(Number.isInteger) && ships[ship] && guns[gun] && subs[aux];
  const valid = (r) =>
    Array.isArray(r) &&
    Number.isSafeInteger(r[0]) &&
    r[0] > 0 &&
    /^[0-9A-F]{8}$/.test(r[1]) &&
    Number.isSafeInteger(r[2]) &&
    r[2] > 0 &&
    r[2] <= 999999999 &&
    [0, 1].includes(r[3]) &&
    hasGear(r[4], r[5], r[6]) &&
    [0, 1].includes(r[7]);
  const score = (n) => n.toLocaleString(language);
  const pending = new Map();
  function offline(q, flight) {
    const key = "aervoltis.scores.v" + q.season + "." + [q.stage, q.difficulty, q.size].join(".");
    let list = fallback.get(key) || [];
    if (!volatile) {
      let saved;
      try {
        saved = localStorage.getItem(key);
      } catch {
        volatile = true;
      }
      if (saved) {
        try {
          const rows = JSON.parse(saved);
          if (Array.isArray(rows)) list = rows.filter(valid).slice(0, 10);
        } catch {
          /* Ignore broken cache entries. */
        }
      }
    }
    const f = q.result;
    if (f && !list.some((row) => row[1] === flight)) {
      const row = [1, flight, f.score, Number(f.cleared), f.ship, f.gun, f.aux, 0];
      if (!valid(row)) throw Error("Invalid score");
      list = [...list, row].sort((a, b) => b[2] - a[2] || b[3] - a[3]).slice(0, 10);
      list.forEach((r, i) => {
        r[0] = i && list[i - 1][2] === r[2] ? list[i - 1][0] : i + 1;
        r[7] = Number(i === 0);
      });
      fallback.set(key, list);
      if (!volatile)
        try {
          localStorage.setItem(key, JSON.stringify(list));
        } catch {
          volatile = true;
        }
    }
    return list;
  }
  async function query(q, flight) {
    if (!online()) return offline(q, flight);
    let timer;
    try {
      const result = await Promise.race([
        askServer("ranking", q),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(Error("Timeout")), 16000);
        }),
      ]);
      if (!Array.isArray(result) || !result.every(valid)) throw Error("Invalid scoreboard");
      return result;
    } finally {
      clearTimeout(timer);
    }
  }
  function summary(g) {
    const node = $("finishRank");
    if (!node || !g?.end || mode !== "result") return;
    const place = g.placing;
    if (place === -1) {
      node.textContent = L("기록을 저장하지 못했습니다");
      return;
    }
    if (!Number.isSafeInteger(place) || !Number.isSafeInteger(g.record) || place <= 0) return;
    if (!conn && !online()) {
      const rank = g.flightRank > 10 ? "10+" : "#" + g.flightRank;
      node.textContent = rank + "  /  " + L("내 최고 기록") + "  ·  " + score(g.record);
      return;
    }
    node.textContent =
      (g.team.filter(Boolean).length > 1 ? L("편대장") : L("내 최고 기록")) +
      "  ·  #" +
      place +
      "  ·  " +
      score(g.record);
  }
  async function finish(g, flight) {
    if (!g.end || g.score <= 0 || (conn && !host)) return;
    const gear = g.players.find((p) => p.s === 0)?.l;
    if (!gear) return;
    const q = category(g);
    q.result = { score: g.score, cleared: g.end > 0, ship: gear[5], gun: gear[0], aux: gear[1] };
    const task = query(q, flight.slice(0, 8).toUpperCase());
    pending.set(flight, task);
    try {
      const rows = await task;
      if (!online()) g.flightRank = 1 + rows.filter((r) => r[2] > g.score).length;
      const best = rows.find((r) => r[7]);
      if (!best) throw Error("No personal result");
      g.placing = best[0];
      g.record = best[2];
    } catch {
      g.placing = -1;
    } finally {
      pending.delete(flight);
    }
    if (game === g) {
      summary(g);
      if (conn && host) send();
    }
  }
  const make = (tag, txt, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt != null) el.textContent = txt;
    return el;
  };
  function render(list, rows, current) {
    list.replaceChildren();
    if (!rows.length) {
      list.append(make("p", L("아직 기록이 없습니다"), "rankEmpty"));
      return;
    }
    for (const [place, call, points, clear, ship, gun, aux, mine] of rows) {
      const item = make("li", null, "rankRow" + (mine ? " rankMe" : ""));
      const pos = make("strong", "#" + place);
      if (place <= 3) item.dataset.medal = place;
      if (call === current) {
        item.classList.add("rankCurrent");
        item.setAttribute("aria-current", "true");
      }
      pos.dir = "ltr";
      const pilot = make("div");
      const label = online() ? "AV-" + call : ships[ship][0];
      const name = make("b", label);
      name.dir = "auto";
      pilot.append(name);
      if (mine) pilot.append(make("small", online() ? L("나") : L("내 최고 기록")));
      const gear = [guns[gun][0], subs[aux][0]];
      if (online()) gear.unshift(ships[ship][0]);
      pilot.append(make("span", gear.join(" · ")));
      const value = make("div");
      value.append(make("b", score(points)));
      value.append(
        make(
          "span",
          (clear ? "✓ " : "") + L(clear ? "작전 성공" : "작전 실패"),
          clear ? "rankClear" : "",
        ),
      );
      item.append(pos, pilot, value);
      list.append(item);
    }
  }
  function open() {
    const result = mode === "result" ? game : null;
    if (guest && conn) return;
    const q = result
      ? category(result)
      : { season: SEASON, stage, difficulty: stage === ENDLESS ? 1 : level, size: 1 };
    modal.innerHTML = `
      <div class="rankHeader">
        ${icon("trophy")}
        <div><em id="rankScope"></em><h1 id="rankTitle"></h1></div>
        <button type="button" class="square" id="rankReload">${icon("refresh")}</button>
        <button type="button" class="square" id="rankClose">${icon("close")}</button>
      </div>
      <div id="rankSeason"></div>
      <div id="rankSize"></div>
      <div id="rankFilters"></div>
      <ol id="rankList" aria-live="polite"></ol>`;
    $("rankTitle").textContent = L("순위표");
    $("rankClose").ariaLabel = $("rankClose").title = L("닫기");
    $("rankReload").ariaLabel = $("rankReload").title = L("새로고침");
    $("rankClose").onclick = () => modal.close();
    const list = $("rankList");
    async function refresh() {
      const current = ++queryId;
      $("rankScope").textContent = source() + "   /   TOP 10";
      $("rankReload").disabled = true;
      list.setAttribute("aria-busy", "true");
      list.replaceChildren(make("p", "···", "rankEmpty"));
      try {
        await pending.get(runID)?.catch(() => {});
        if (current !== queryId) return;
        const rows = await query({ ...q });
        if (current !== queryId) return;
        $("rankScope").textContent = source() + "   /   TOP 10";
        render(list, rows, result && !online() ? runID.slice(0, 8).toUpperCase() : null);
        list.scrollTop = 0;
      } catch {
        if (current === queryId)
          list.replaceChildren(make("p", L("순위표를 불러오지 못했습니다"), "rankEmpty"));
      } finally {
        if (current === queryId) {
          list.removeAttribute("aria-busy");
          $("rankReload").disabled = false;
        }
      }
    }
    $("rankReload").onclick = refresh;
    const sizes = $("rankSize");
    for (let i = 1; i <= (online() ? 4 : 1); i++) {
      const b = make("button", i === 1 ? L("혼자 출격") : i + "P");
      b.setAttribute("aria-pressed", String(i === q.size));
      b.onclick = () => {
        q.size = i;
        for (const s of sizes.children) s.setAttribute("aria-pressed", String(s === b));
        refresh();
      };
      sizes.append(b);
    }
    function select(field, values, label) {
      const node = make("select");
      node.id = "rank-" + field;
      node.ariaLabel = label;
      values.forEach((s, i) => node.add(new Option(s, i, false, i === q[field])));
      node.onchange = () => {
        q[field] = Number(node.value);
        filters();
        refresh();
      };
      $("rankFilters").append(node);
    }
    // The previous season knew neither remixes nor the endless front.
    function filters() {
      const old = q.season < SEASON;
      if (old && q.stage === ENDLESS) q.stage = 0;
      if (old && q.difficulty > 2) q.difficulty = 1;
      if (q.stage === ENDLESS) q.difficulty = 1;
      $("rankFilters").replaceChildren();
      select(
        "stage",
        stages.slice(0, old ? 10 : 11).map((s, i) => (i === ENDLESS ? "∞" : pad(i + 1)) + " · " + L(s[0])),
        L("지역 선택"),
      );
      if (q.stage !== ENDLESS) select("difficulty", old ? difficulties.slice(0, 3) : difficulties, difficulties.join(" / "));
      for (const s of $("rankSeason").children) s.setAttribute("aria-pressed", String(+s.value === q.season));
    }
    for (const [n, name] of [
      [SEASON, L("이번 시즌")],
      [SEASON - 1, L("이전 시즌")],
    ]) {
      const s = make("button", name);
      s.value = n;
      s.onclick = () => {
        q.season = n;
        filters();
        refresh();
      };
      $("rankSeason").append(s);
    }
    filters();
    modal.showModal();
    $("rankClose").focus({ preventScroll: true });
    refresh();
  }
  modal.addEventListener("keydown", (e) => e.stopPropagation());
  modal.addEventListener("close", () => {
    queryId++;
  });
  modal.addEventListener("click", (e) => {
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close();
  });
  return { open, finish, summary, close: () => modal.close() };
})();
