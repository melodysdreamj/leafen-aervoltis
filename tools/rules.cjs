// Loads the rules of the game without a screen, for tests and balance runs.
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const files = ["engine", "arsenal", "effects", "resonance", "names", "modules", "missions", "career", "wire"];
const root = path.resolve(__dirname, "..");
const text = files
  .map((f) => path.join(root, "ui", f + ".js"))
  .filter((f) => fs.existsSync(f))
  .map((f) => fs.readFileSync(f, "utf8").replace(/^"use strict";/m, ""))
  .join("\n");
const names = [
  ...new Set([...text.matchAll(/^(?:const|let|function)\s+(\w+)/gm)].map((m) => m[1])),
  // The second name of a shared declaration.
  ...["levelOpen", "branchOpen", "flying", "armoured", "midHull"].filter((n) => new RegExp("^  " + n + " =", "m").test(text)),
];
const api = vm.runInThisContext(
  "(() => {\n" + text + "\nreturn { " + names.join(", ") +
    ", set level(v) { level = v; }, set stage(v) { stage = v; } };\n})()",
  { filename: "rules.js" },
);

// A pilot made of a few honest habits: it sees the field a little late, looks a
// short way ahead, and is not always sure where things are.
const skills = {
  // delay: frames until something new is seen. ahead: frames looked forward.
  // error: pixels a shot is misjudged by, the same for its whole life.
  // sees: shots watched at once. turn: frames between decisions. hand: pixels
  // the hand misses its goal by. lapse: moments of inattention per second.
  fresh: { delay: 24, ahead: 22, error: 26, sees: 4, turn: 16, hand: 15, care: 0.7, greed: 1.0, ult: 0.012, pick: 0.2, lapse: 0.2 },
  average: { delay: 17, ahead: 30, error: 15, sees: 7, turn: 10, hand: 8, care: 0.95, greed: 0.8, ult: 0.03, pick: 0.6, lapse: 0.09 },
  skilled: { delay: 12, ahead: 42, error: 7, sees: 13, turn: 6, hand: 4, care: 1.1, greed: 0.65, ult: 0.08, pick: 0.95, lapse: 0.03 },
};
function makeBot(kind, seed = 7) {
  const k = skills[kind];
  let a = seed * 7919;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const memory = [];
  let goal = { x: 240, y: 600 },
    asleep = 0,
    ult = 0,
    said = 0;
  const spots = [];
  for (let i = 0; i < 24; i++) spots.push([Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]);
  return function control(g, p) {
    if (g.draft) {
      const d = g.draft;
      if (d.done[p.s] !== undefined || d.at < 12) return { x: goal.x, y: goal.y, ult, pick: p.pick };
      if (said !== d.n) {
        said = d.n;
        const cards = d.offers[p.s];
        let best = Math.floor(rnd() * cards.length);
        if (d.kind === "route") best = p.hp >= p.max * 0.6 && kind !== "fresh" ? 0 : 1;
        else if (rnd() < k.pick) {
          const value = (id) => {
            if (id >= 72) return 0.6;
            const f = api.familyOf(id),
              own = p.mods.filter((q) => api.familyOf(q) === f).length;
            return (
              1 +
              api.rarity(id) * 0.35 +
              own * 0.3 +
              (api.fusions.some((q) => (q[0] === id && p.has.has(q[1])) || (q[1] === id && p.has.has(q[0]))) ? 0.9 : 0) -
              ([42, 68, 70].includes(id) ? 0.4 : 0)
            );
          };
          best = cards.map((id, i) => [value(id), i]).sort((x, y) => y[0] - x[0])[0][1];
        }
        p.wish = d.n * 8 + best + 1;
      }
      return { x: goal.x, y: goal.y, ult, pick: p.wish };
    }
    // What the pilot believes: an old picture, moved forward in the head.
    memory.push(g.bad.map((b) => [b.x, b.y, b.vx, b.vy, b.r, b.i]));
    if (memory.length > k.delay) memory.shift();
    if (asleep > 0) asleep--;
    else if (rnd() < k.lapse / 60) asleep = 20 + Math.floor(rnd() * 40);
    if (g.t % k.turn === 0 && !asleep) {
      const old = memory[0],
        late = memory.length,
        speed = api.ships[p.l[5]][6] * p.st.speed;
      const threats = old
        .map(([x, y, vx, vy, r, i]) => [
          x + vx * late + (((i * 37) % 21) / 10 - 1) * k.error,
          y + vy * late + (((i * 53) % 21) / 10 - 1) * k.error,
          vx,
          vy,
          r,
        ])
        .filter((b) => Math.abs(b[0] - p.x) < 190 && b[1] < p.y + 80 && b[1] > p.y - 260)
        .sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))
        .slice(0, k.sees);
      const foe = g.enemies.filter((e) => e.hp > 0 && e.y > 10 && api.flying(e) && !api.hidden(e));
      let aim = null,
        far = 1e9;
      for (const e of foe) {
        const d = Math.abs(e.x - p.x) + (e.y > p.y - 40 ? 900 : 0) - (e.k === 4 || e.k === 10 ? 60 : 0) + (480 - e.y) * 0.1;
        if (d < far) {
          far = d;
          aim = e;
        }
      }
      const item = g.drops
        .filter((d) => d.y > 160)
        .sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0];
      let best = 1e9;
      const pull = p.pull || [0, 0];
      for (const reach of [0, 26, 70, 130])
        for (const [cx, cy] of reach ? spots : [[0, 0]]) {
          const x = Math.max(24, Math.min(456, p.x + cx * reach)),
            y = Math.max(330, Math.min(670, p.y + cy * reach)),
            need = Math.hypot(x - p.x, y - p.y) / speed;
          let cost = Math.abs(y - 575) * 0.012 * k.greed;
          if (aim) cost += Math.min(160, Math.abs(aim.x - x)) * 0.02 * k.greed;
          if (item) cost += Math.min(300, Math.hypot(item.x - x, item.y - y)) * 0.016 * k.greed;
          for (const b of threats)
            for (const t of [4, 9, 15, 22, 30, 40]) {
              if (t > k.ahead) break;
              const u = Math.min(1, t / Math.max(1, need)),
                px = p.x + (x - p.x) * u + pull[0] * t * 0.4,
                py = p.y + (y - p.y) * u + pull[1] * t * 0.4,
                d = Math.hypot(b[0] + b[2] * t - px, b[1] + b[3] * t - py);
              if (d < 13 + b[4]) cost += (90 * k.care) / (1 + t * 0.06);
              else if (d < 30) cost += (30 - d) * 0.22 * k.care;
            }
          for (const e of foe) {
            const d = Math.hypot(e.x - x, e.y + 12 - y);
            if (d < e.r + 46) cost += (e.r + 46 - d) * 0.9;
            if (e.k === 11 && e.dash) {
              const s = Math.sin(e.aim),
                c = Math.cos(e.aim),
                along = (x - e.x) * s + (y - e.y) * c;
              if (along > 0 && Math.abs((x - e.x) * c - (y - e.y) * s) < 34) cost += 26 * k.care;
            }
          }
          for (const z of g.lasers)
            if (z.a > k.delay * 0.7) {
              const side = (px, py) => (z.w === undefined ? px - z.x : (px - z.x) * Math.cos(z.w) - (py - z.y) * Math.sin(z.w)),
                there = side(x, y);
              if (Math.abs(there) < 28) cost += 70 * k.care;
              // Nobody flies through a beam that burns on arrival.
              if (there * side(p.x, p.y) < 0 && z.a + need > 48) cost += 60 * k.care;
            }
          if (cost < best) {
            best = cost;
            goal = { x, y };
          }
        }
      goal.x += (rnd() - 0.5) * 2 * k.hand;
      goal.y += (rnd() - 0.5) * 2 * k.hand;
      if (p.u >= 100 && foe.length) {
        const near = threats.filter((b) => Math.hypot(b[0] - p.x, b[1] - p.y) < 95).length;
        const chance = k.ult * (1 + near) * (foe.some((e) => e.k === 4 || e.k === 10) ? 2.5 : 1) * (p.hp <= 2 ? 3 : 1);
        if (rnd() < chance * k.turn) ult++;
      }
    }
    return { x: goal.x, y: goal.y, ult, pick: p.pick };
  };
}

// One flight from start to end. Answers what happened.
function fly({ map = 0, difficulty = 1, seed = 1, crew = [], limit = 60 * 60 * 12, watch }) {
  api.level = difficulty;
  const g = api.world(map, false, seed * 7907 + map * 31 + difficulty);
  g.difficulty = difficulty;
  const bots = [];
  crew.forEach((c, s) => {
    const p = api.pilot(s, c.load || [0, 0, 0, 0, 0, 0, 0]);
    p.pool = c.pool || null;
    p.bonus = (difficulty === 0 ? 2 : 0) + (c.bonus || 0);
    p.help = c.help || 0;
    p.reroll = c.reroll ?? 1;
    p.x = 240 + (s - (crew.length - 1) / 2) * 70;
    api.refit(p);
    p.hp = p.max;
    g.players.push(p);
    bots.push(makeBot(c.skill || "average", seed * 13 + s + 1));
  });
  let frames = 0;
  while (!g.end && frames++ < limit) {
    api.step(g, g.players.map((p, i) => bots[i](g, p)));
    watch?.(g, frames);
  }
  return g;
}
module.exports = { ...api, api, fly, makeBot, skills };
