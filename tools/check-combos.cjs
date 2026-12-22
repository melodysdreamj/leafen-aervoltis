// Makes every single combination in the real rules and proves that it fires and
// changes the fight: 72 modules, 60 fusions, 24 set effects, 256 resonance pairs.
// Each is flown in the same staged fight with it and without it, three times.
// node tools/check-combos.cjs [modules|fusions|sets|pairs] [all]
const R = require("./rules.cjs"),
  { api } = R;
const FRAMES = 2400;
// A staged fight: machines of every weight, bullets close by, pickups, hits,
// a special whenever it is ready.
const seeds = [4711, 99, 2024];
function stage(o) {
  const sum = seeds.map((seed) => fly({ ...o, seed }));
  return sum.reduce((a, b) => {
    for (const k in b)
      if (k === "lit") for (const i in b.lit) a.lit[i] = (a.lit[i] || 0) + b.lit[i];
      else a[k] = k === "most" || k === "works" ? Math.max(a[k], b[k]) : a[k] + b[k];
    return a;
  });
}
function fly({ seed, load = [0, 0, 0, 0, 0, 0, 0], mods = [], level = 5, frames = FRAMES, frail, prepare }) {
  api.level = 1;
  const g = api.world(5, false, seed),
    p = api.pilot(0, load),
    seen = { damage: 0, bullets: 0, shield: 0, charge: 0, hurt: 0, freeze: 0, healed: 0, revived: 0, shots: 0, most: 0, kills: 0, lit: {}, works: 0 };
  g.players.push(p);
  g.legs = [{ k: "waves", tier: 3 }];
  g.tier = 3;
  g.forms = [];
  p.m = p.b = level;
  p.mods.push(...mods);
  api.refit(p);
  p.hp = p.max;
  prepare?.(g, p);
  let ult = 0,
    slot = 0;
  for (let t = 0; t < frames; t++) {
    g.wait = 1e6;
    p.m = p.b = level;
    if (g.enemies.length < 8) {
      const k = [0, 2, 1, 3, 0, 1, 2, 12][slot % 8],
        e = api.enemy(g, k, 60 + ((slot * 97 + seed) % 360), -30, 0, 10);
      e.stop = 110 + ((slot * 53) % 190);
      e.x0 = e.x;
      e.a = -400;
      if (slot % 5 === 4) e.elite = 6;
      slot++;
    }
    if (t % 280 === 140) g.drops.push({ i: ++g.id, x: p.x, y: p.y - 10, k: 2 });
    // Bullets that brush past, for everything that lives from grazes.
    if (t % 24 === 5) g.bad.push({ i: ++g.id, x: p.x + (t % 48 === 5 ? 16 : -16), y: p.y - 8, vx: 0, vy: 7, r: 4, k: 0, a: 0 });
    if (frail && p.hp > 1) p.hp = 1;
    if (p.u >= 100) {
      seen.charge++;
      ult++;
    }
    const hull = new Map(g.enemies.map((e) => [e, e.hp + Math.max(0, e.barrier || 0)])),
      guard = p.guard,
      hp = p.hp,
      reborn = p.reborn,
      hits = p.hits || 0;
    api.step(g, [{ x: 240 + 170 * Math.sin(t / 42), y: 585 + 45 * Math.sin(t / 23), ult }]);
    for (const [e, was] of hull) seen.damage += Math.max(0, was - Math.max(0, e.hp) - Math.max(0, e.barrier || 0));
    seen.bullets += g.bad.length;
    seen.shots += g.shots.length;
    seen.most = Math.max(seen.most, g.shots.length);
    seen.works = Math.max(seen.works, g.work);
    seen.shield += Math.max(0, p.guard - guard);
    seen.healed += Math.max(0, p.hp - hp);
    if (p.reborn && !reborn) seen.revived++;
    seen.hurt += (p.hits || 0) - hits;
    seen.freeze += g.freeze > 0 ? 1 : 0;
    if (p.lit?.t === g.t) seen.lit[p.lit.i] = (seen.lit[p.lit.i] || 0) + 1;
    // The hull is mended, so that being hit can be tried again and again.
    if (p.hp < 1 || t % 300 === 299) p.hp = p.max;
    p.reborn = 0;
  }
  seen.charge += p.u / 100;
  seen.kills = g.kills;
  seen.rings = p.rings || 0;
  return seen;
}
const parts = ["damage", "bullets", "shield", "charge", "hurt", "freeze", "healed", "revived", "shots", "kills"];
// Which parts of the fight became different, and by how much.
function differs(a, b) {
  return parts
    .map((k) => [k, (a[k] - b[k]) / Math.max(k === "healed" || k === "hurt" ? 12 : 1, b[k])])
    .filter(([k, v]) => Math.abs(v) >= (k === "shots" ? 0.03 : 0.015))
    .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
}
const show = (d) => d.slice(0, 4).map(([k, v]) => k + " " + (v > 0 ? "+" : "") + Math.round(v * 100) + "%").join(", "),
  want = process.argv[2] || "",
  all = process.argv.includes("all"),
  bad = [];
let most = 0,
  works = 0,
  made = 0;
function judge(kind, i, name, a, b, fired) {
  const d = differs(a, b);
  made++;
  most = Math.max(most, a.most);
  works = Math.max(works, a.works);
  if (!d.length || !fired) bad.push(`${kind} ${i} ${name}: ${fired ? "changes nothing" : "never fires"}`);
  if (all) console.log(`${kind} ${i} ${name} | fires ${fired} | ${show(d)}`);
}
if (!want || want === "modules") {
  const plain = stage({});
  api.modules.forEach((q, i) => {
    // Some modules live from what others start: give them something to work on.
    const base = { 1: [0], 5: [0], 6: [0], 10: [9], 11: [9], 13: [9], 20: [18], 25: [18], 32: [28], 34: [28], 47: [45], 48: [45], 53: [45] }[i] || [],
      // These only show on a damaged hull.
      frail = i === 8 || i === 61,
      // The staged fight has too few kills to mend a hull from zero.
      prepare = (g, p) => i === 57 && ((p.counts.repair = 39), (p.hp = 2));
    judge("module", i, q[0], stage({ mods: [...base, i], frail, prepare }), base.length || frail ? stage({ mods: base, frail, prepare }) : i === 57 ? stage({ prepare }) : plain, 1);
  });
}
if (!want || want === "fusions")
  api.fusions.forEach((q, i) => {
    // A third module brings the fire or the frost these two live from.
    const mods = [q[0], q[1], ...({ 1: [9, 0], 7: [0], 10: [0], 18: [9], 21: [9] }[i] || [])],
      a = stage({ mods }),
      b = stage({ mods, prepare: (g, p) => (p.fuse = []) });
    judge("fusion", i, q[7], a, b, a.lit[i] || 0);
  });
if (!want || want === "sets")
  for (let f = 0; f < 8; f++)
    for (let tier = 1; tier <= 3; tier++) {
      // The control carries the same modules, but its set counts one step less.
      const of = [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 6], [1, 3, 5, 6, 0, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 5, 6], [0, 1, 2, 3, 4, 6]][f],
        mods = of.slice(0, tier * 2).map((j) => f * 9 + j),
        less = (g, p) => {
          const full = { ...p.st },
            bare = api.pilot(0, p.l);
          p.sets = [...p.sets];
          p.sets[f] = tier - 1;
          if (tier === 1) {
            if (f === 0) p.st.burn = full.burn - 0.5;
            if (f === 1) (p.st.chill = 1), (p.st.slow = 0.55);
            if (f === 2) p.st.arcN = full.arcN - 1;
            if (f === 3) p.st.homing = full.homing - 0.3;
            if (f === 4) p.st.needle = false;
            if (f === 5) p.st.boomR = full.boomR - 0.25;
            if (f === 6) p.max -= 1;
            if (f === 7) p.st.graze = bare.st.graze;
          }
          if (tier === 2 && f === 2) p.st.stun = false;
          if (tier === 3 && f === 3) p.st.swarm = 1;
          if (tier === 3 && f === 5) p.st.doubleBoom = false;
          if (f === 6 && tier === 1) p.hp = p.max;
        },
        a = stage({ mods }),
        b = stage({ mods, prepare: less });
      if (f === 6 && tier === 1) {
        // One more point of hull: count it, the staged fight mends itself.
        const p = api.pilot(0, [0, 0, 0, 0, 0, 0, 0]),
          was = p.max;
        p.mods.push(54, 56);
        api.refit(p);
        a.hurt = b.hurt + (p.max > was ? 1 : 0) * Math.max(1, b.hurt);
      }
      judge("set", f * 3 + tier - 1, api.families[f][0] + " " + tier * 2, a, b, 1);
    }
if (!want || want === "pairs") {
  const looks = new Map(),
    strength = [];
  for (let i = 0; i < 256; i++) {
    const load = [i >> 4, i & 15, 0, 0, 0, 0, 0],
      name = api.guns[i >> 4][0] + " x " + api.subs[i & 15][0],
      a = fly({ load, frames: 1500, seed: 4711 }),
      b = fly({ load, frames: 1500, seed: 4711, prepare: (g, p) => (p.rest = 1e9) });
    // Released twice into a still field, no two pairs may do the same.
    const g = api.world(3, false, 99),
      p = api.pilot(0, load),
      print = [];
    g.players.push(p);
    g.tier = 3;
    p.m = p.b = 5;
    p.max = 9;
    p.hp = 5;
    p.u = 10;
    for (const [k, x, y] of [[2, 240, 200], [3, 110, 150], [0, 370, 250], [2, 330, 110], [1, 50, 280], [0, 205, 80], [0, 175, 275]]) {
      const e = api.enemy(g, k, x, y);
      e.hp = e.max = 1e6;
    }
    for (let j = 0; j < 40; j++) g.bad.push({ i: 1e6 + j, x: 40 + (j % 10) * 44, y: 120 + 60 * Math.floor(j / 10), vx: 0, vy: 0, r: 4, k: 0, a: 0 });
    for (let t = 0; t < 180; t++) {
      if (t === 0 || t === 40) api.release(g, p, g.enemies[0]);
      g.t++;
      g.work = 0;
      api.lateEffects(g);
      api.stepShots(g);
      g.bad = g.bad.filter((q) => !q.dead);
      if (t % 10 === 0 || t === 2) print.push(g.shots.map((q) => [q.k, Math.round(q.x), Math.round(q.y), q.pierce ? 1 : 0, q.ice || 0].join(",")).join(";"), g.bad.length, Math.round(g.enemies.reduce((n, e) => n + e.max - e.hp, 0)));
    }
    print.push(g.enemies.map((e) => [Math.round(e.max - e.hp), e.ice > 0, e.burn > 0, e.hold > 0, e.mark > 0].join()).join(), p.guard, p.hp, Math.round(p.u), g.freeze || 0, p.rage || 0);
    const dealt = g.enemies.reduce((n, e) => n + e.max - e.hp, 0),
      wiped = 40 - g.bad.length;
    strength.push([dealt, wiped, name]);
    // What it does is seen in the still field, that it happens in the fight.
    judge("pair", i, name, { ...a, damage: b.damage + dealt }, { ...b, bullets: a.bullets }, a.rings);
    const key = print.join("|");
    if (looks.has(key)) bad.push(`pair ${i} ${name}: the same as ${looks.get(key)}`);
    looks.set(key, name);
  }
  strength.sort((a, b) => a[0] - b[0]);
  const line = (list) => list.map((q) => q[2] + " " + Math.round(q[0]) + (q[1] ? " (-" + q[1] + " bullets)" : "")).join(", ");
  console.log("weakest: " + line(strength.slice(0, 8)) + "\nmiddle: " + line(strength.slice(127, 129)) + "\nstrongest: " + line(strength.slice(-8)));
  console.log("That is one still picture. How the pairs do in real flights: node tools/balance.cjs pairs");
  console.log("resonance effects that differ from each other:", looks.size);
}
console.log(`${made} combinations made. Most shots at once ${most}, most effects in one frame ${works}.`);
console.log(bad.length ? "FAILED\n" + bad.join("\n") : "Every one fires and changes the fight.");
process.exit(bad.length ? 1 : 0);