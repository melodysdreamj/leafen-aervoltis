// Flies the real rules with three kinds of pilots and counts who wins.
//   node tools/balance.cjs stages [flights] [first] [last] [difficulty] [kinds]
//   node tools/balance.cjs deaths <stage 1-10> <difficulty 0-3> <kind> [flights]
//   node tools/balance.cjs careers <kind> [careers] [hours] [seed]
//   node tools/balance.cjs endless <kind> [flights]
//   node tools/balance.cjs pairs <stage> <kind> [flights] [first pair] [last pair]
// Every flight has its own seed, so a run can be repeated exactly. A pilot
// brings what somebody at that point of the campaign would have.
const R = require("./rules.cjs");
const [, , mode = "stages", ...args] = process.argv;
const maker = (a) => () => {
  a = (a * 16807) % 2147483647;
  return a / 2147483647;
};
const any = (list, rnd) => list[Math.floor(rnd() * list.length)];
// Somebody who has just reached this stage: a win for each stage before, a few
// losses, the blueprints chosen by taste, the ranks that go with it.
function arrived(stage, rnd, more = 0) {
  let d = R.fresh();
  for (let i = 0; i < stage; i++) {
    d.w[i] |= 2;
    d.m[i] |= 1;
  }
  d.xp = Math.round(stage * 215 + more * 150);
  for (let i = 0; i < more; i++) d.w[i % 10] |= i % 2 ? 4 : 8;
  while (R.view(d).picks) d = R.takeBlueprint(d, ...any(R.blueprints(d), rnd));
  return d;
}
const crewOf = (d, kind, rnd, help = 0) => {
  const { own } = R.view(d),
    load = [any([...own.guns], rnd), any([...own.subs], rnd), any([...own.ults], rnd), 0, 0, any([...own.ships], rnd), 0];
  return { skill: kind, load, pool: [...own.modules], help, bonus: help ? 2 : 0 };
};
const minutes = (frames) => (frames / 3600).toFixed(1);
if (mode === "stages") {
  const [n = 20, first = 1, last = 10, difficulty = 1, kinds = "fresh,average,skilled"] = args;
  for (let m = first - 1; m < last; m++) {
    const row = [];
    for (const kind of kinds.split(",")) {
      let wins = 0,
        time = 0,
        drafts = 0;
      for (let s = 1; s <= n; s++) {
        const rnd = maker(s * 7919 + m * 31),
          d = arrived(difficulty > 1 ? 10 : m, rnd, difficulty > 1 ? 4 : 0),
          g = R.fly({ map: m, difficulty: +difficulty, seed: s, crew: [crewOf(d, kind, rnd)] });
        if (g.end > 0) {
          wins++;
          time += g.t;
          drafts += g.drafts;
        }
      }
      row.push(`${kind} ${String(Math.round((wins / n) * 100)).padStart(3)}%` + (wins ? ` (${minutes(time / wins)} min, ${(drafts / wins).toFixed(1)} choices)` : ""));
    }
    console.log(`stage ${String(m + 1).padStart(2)} | ${row.join(" | ")}`);
  }
}
// Every main weapon with every support weapon, 256 pairs, all with the same
// modules in the same order. No weapon should win far more often than the rest.
if (mode === "pairs") {
  const [stage = 8, kind = "average", n = 4, first = 0, last = 255] = args,
    kits = [
      [27, 9, 54, 0, 18, 36, 45],
      [1, 37, 55, 28, 10, 19, 46],
    ],
    wins = {},
    by = [Array(16).fill(0), Array(16).fill(0)],
    all = [Array(16).fill(0), Array(16).fill(0)];
  for (let i = +first; i <= +last; i++)
    for (let s = 1; s <= n; s++) {
      const g = R.fly({
        map: stage - 1,
        seed: s,
        crew: [{ skill: kind, load: [i >> 4, i & 15, 0, 0, 0, 0, 0] }],
        watch(g) {
          if (g.draft?.kind === "module") g.draft.offers[0] = g.draft.offers[0].map(() => kits[s % 2][(g.drafts - 1) % 7]);
        },
      });
      wins[i] = (wins[i] || 0) + (g.end > 0);
      [i >> 4, i & 15].forEach((k, j) => {
        all[j][k]++;
        by[j][k] += g.end > 0;
      });
    }
  const line = (list, j) => list.map((q, k) => all[j][k] && `${q[0]} ${Math.round((by[j][k] / all[j][k]) * 100)}%`).filter(Boolean).join(", ");
  console.log("main weapons: " + line(R.api.guns, 0) + "\nsupport weapons: " + line(R.api.subs, 1));
  const many = Array(+n + 1).fill(0);
  for (const i in wins) many[wins[i]]++;
  console.log("pairs with 0, 1, 2 … wins of " + n + ": " + many.join(" "));
}
if (mode === "deaths") {
  const [stage, difficulty, kind, n = 10] = args,
    why = {},
    where = {};
  let wins = 0;
  for (let s = 1; s <= n; s++) {
    const rnd = maker(s * 7919 + (stage - 1) * 31),
      d = arrived(difficulty > 1 ? 10 : stage - 1, rnd, difficulty > 1 ? 4 : 0);
    let hits = 0;
    const g = R.fly({
      map: stage - 1,
      difficulty: +difficulty,
      seed: s,
      crew: [crewOf(d, kind, rnd)],
      watch(g) {
        const p = g.players[0];
        if ((p.hits || 0) === hits) return;
        hits = p.hits;
        const leg = g.legs[Math.min(g.leg, g.legs.length - 1)],
          key = p.hurtBy || "?";
        why[key] = (why[key] || 0) + 1;
        const at = leg.k + (leg.tier ?? "");
        where[at] = (where[at] || 0) + 1;
      },
    });
    wins += g.end > 0;
  }
  console.log(`stage ${stage}, difficulty ${difficulty}, ${kind}: ${wins}/${n} won`);
  console.log("hit by", Object.fromEntries(Object.entries(why).sort((a, b) => b[1] - a[1])));
  console.log("hit during", where);
}
if (mode === "endless") {
  const [kind = "average", n = 10] = args,
    rounds = [];
  for (let s = 1; s <= n; s++) {
    const rnd = maker(s * 7919),
      d = arrived(10, rnd, 4),
      g = R.fly({ map: R.ENDLESS ?? 10, difficulty: 1, seed: s, crew: [crewOf(d, kind, rnd)], limit: 60 * 60 * 25 });
    rounds.push([g.round, +minutes(g.t)]);
  }
  rounds.sort((a, b) => a[0] - b[0]);
  console.log(`endless, ${kind}: rounds and minutes`, rounds.map((q) => q.join("/")).join("  "));
}
if (mode === "careers") {
  // A whole career, every flight flown for real. Asks: how long until the first
  // new thing, how many flights between new things, when is everything open?
  const [kind = "average", n = 1, hours = 12, seed = 1] = args;
  for (let c = 0; c < n; c++) {
    const rnd = maker((+seed + c) * 104729);
    let d = R.fresh(),
      time = 0,
      flights = 0,
      since = 0,
      firstNew = 0,
      finish = 0;
    const gaps = [],
      waits = [],
      firstTry = [],
      tries = Array(10).fill(0);
    let open = 0;
    while (time < hours * 60 && !open) {
      const v = R.view(d);
      let m = R.nextStage(d),
        level = 1;
      const next = m;
      // Now and then somebody goes back for a medal, an ace win or a remix.
      if (m === 10 || rnd() < 0.2 + (d.loss > 1 ? 0.15 : 0)) {
        m = Math.floor(rnd() * Math.min(10, v.stagesWon + 1));
        const levels = [1, 2, 3].filter((q) => R.levelOpen(d, m, q) && !((d.w[m] >> q) & 1));
        level = levels.length ? any(levels, rnd) : 1;
        if (d.w[9] && rnd() < 0.12) (m = 10), (level = 1);
      }
      // A newcomer who keeps losing takes the easier difficulty.
      if (kind === "fresh" && m < 10 && rnd() < 0.25 * Math.min(3, d.loss)) level = 0;
      const help = d.loss > 1 && rnd() < 0.5 ? 0.25 : 0,
        g = R.fly({ map: m, difficulty: level, seed: Math.floor(rnd() * 1e6), crew: [crewOf(d, kind, rnd, help)], limit: 60 * 60 * 25 }),
        q = R.settle(d, R.reportOf(g, 0));
      flights++;
      time += g.t / 3600 + 0.7;
      if (m === next && m < 10) {
        tries[m]++;
        if (g.end > 0) firstTry.push(tries[m]);
      }
      d = q.career;
      const opened = q.news.filter((x) => x[0] !== "paints");
      let news = opened.length;
      while (R.view(d).picks) {
        d = R.takeBlueprint(d, ...any(R.blueprints(d), rnd));
        news++;
      }
      since++;
      if (news) {
        gaps.push(since);
        if (since > 4) waits.push(`${since} for ${opened.map((x) => x.join(" ")).join(", ") || "a blueprint"} (flight ${flights})`);
        since = 0;
        firstNew ||= time;
      }
      if (!finish && d.w[9]) finish = time;
      const { own } = R.view(d);
      if (own.guns.size === 16 && own.subs.size === 16 && own.ults.size === 8 && own.ships.size === 4 && own.modules.size === 72) open = time;
    }
    const v = R.view(d),
      half = Math.ceil(gaps.length / 2),
      mean = (a) => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2);
    console.log(
      `${kind} career ${+seed + c}: first new thing ${firstNew.toFixed(1)} min | flights per new thing ${mean(gaps.slice(0, half))} early, ${mean(gaps.slice(half))} late, longest wait ${Math.max(...gaps, since)} | stage 10 won after ${finish ? (finish / 60).toFixed(1) + " h" : "-"} | everything open after ${open ? (open / 60).toFixed(1) + " h" : "more than " + hours + " h"} (${flights} flights) | tries per stage ${tries.join(" ")} | rank ${v.rank}, medals ${v.count.medals}, fusions ${v.count.fusions}, pairs ${v.count.pairs}, sets ${v.count.sets}` + (waits.length ? ` | waits over 4: ${waits.join("; ")}` : ""),
    );
  }
}