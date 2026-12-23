// Flies the real rules with three kinds of pilots and counts who wins.
//   node tools/balance.cjs stages [flights] [first] [last] [difficulty] [kinds] [any|start]
//   node tools/balance.cjs deaths <stage 1-10> <difficulty 0-3> <kind> [flights]
//   node tools/balance.cjs endless <kind> [flights]
//   node tools/balance.cjs pairs <stage> <kind> [flights] [first pair] [last pair]
// Every flight has its own seed, so a run can be repeated exactly. Everything is
// open from the first flight, so a pilot brings any fighter and any weapons, or
// with "start" the equipment that is chosen before anybody touches the hangar.
const R = require("./rules.cjs");
const [, , mode = "stages", ...args] = process.argv;
const maker = (a) => () => {
  a = (a * 16807) % 2147483647;
  return a / 2147483647;
};
const any = (list, rnd) => Math.floor(rnd() * list.length);
const crewOf = (kind, rnd, equipment = "any") => ({
  skill: kind,
  load: equipment === "start" ? R.fresh().l : [any(R.guns, rnd), any(R.subs, rnd), any(R.ults, rnd), 0, 0, any(R.ships, rnd), 0],
});
const minutes = (frames) => (frames / 3600).toFixed(1);
if (mode === "stages") {
  const [n = 20, first = 1, last = 10, difficulty = 1, kinds = "fresh,average,skilled", equipment = "any"] = args;
  for (let m = first - 1; m < last; m++) {
    const row = [];
    for (const kind of kinds.split(",")) {
      let wins = 0,
        time = 0,
        drafts = 0;
      for (let s = 1; s <= n; s++) {
        const rnd = maker(s * 7919 + m * 31),
          g = R.fly({ map: m, difficulty: +difficulty, seed: s, crew: [crewOf(kind, rnd, equipment)] });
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
    const rnd = maker(s * 7919 + (stage - 1) * 31);
    let hits = 0;
    const g = R.fly({
      map: stage - 1,
      difficulty: +difficulty,
      seed: s,
      crew: [crewOf(kind, rnd)],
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
      g = R.fly({ map: R.ENDLESS ?? 10, difficulty: 1, seed: s, crew: [crewOf(kind, rnd)], limit: 60 * 60 * 25 });
    rounds.push([g.round, +minutes(g.t)]);
  }
  rounds.sort((a, b) => a[0] - b[0]);
  console.log(`endless, ${kind}: rounds and minutes`, rounds.map((q) => q.join("/")).join("  "));
}
