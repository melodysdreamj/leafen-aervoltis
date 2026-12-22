// Checks what must hold whatever a pilot does: careers, saving, the database
// and the frames of a squadron. Needs nothing but Node 24.
//   node tools/check-rules.cjs
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  { DatabaseSync } = require("node:sqlite");
const R = require("./rules.cjs");
const root = path.join(__dirname, ".."),
  read = (f) => fs.readFileSync(path.join(root, f), "utf8");
let a = 20260731;
const rnd = () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  },
  pick = (n) => Math.floor(rnd() * n);
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

// A flight that could have happened, without flying it.
function report(d, luck) {
  const open = Array.from({ length: 11 }, (_, i) => i).filter((i) => R.stageOpen(d, i)),
    map = open[pick(open.length)],
    levels = [0, 1, 2, 3].filter((n) => R.levelOpen(d, map, n)),
    win = map < 10 && rnd() < luck,
    own = R.view(d).own,
    any = (set) => [...set][pick(set.size)];
  return {
    map, win, difficulty: levels[pick(levels.length)], time: 60 * (60 + pick(200)), way: win ? 1 : rnd(), round: pick(9), score: pick(1e6),
    kills: 30 + pick(120), ground: pick(16), elites: pick(12), mids: pick(3), bosses: win ? 1 : 0, grazes: pick(150), peak: pick(150),
    rings: pick(9), ults: pick(6), hits: pick(6), clean: pick(3), burnt: pick(2), pods: pick(2), danger: pick(2), k11: pick(20), k14: pick(20),
    k16: pick(16), fused: pick(5), pairs: rnd() < 0.7 ? [pick(256)] : [], fusions: Array.from({ length: pick(4) }, () => pick(60)),
    sets: Array.from({ length: pick(5) }, () => pick(24)), gun: any(own.guns), sub: any(own.subs),
  };
}
const shut = (d) => {
  const { own } = R.view(d);
  return (16 - own.guns.size) + (16 - own.subs.size) + (8 - own.ults.size) + (4 - own.ships.size) + (8 - own.paints.size) + (72 - own.modules.size);
};

test("everything can be opened, in whatever order", () => {
  let most = 0;
  for (let c = 0; c < 250; c++) {
    let d = R.fresh(),
      n = 0;
    const luck = 0.25 + rnd() * 0.7;
    while (shut(d) && n++ < 3000) {
      const before = R.view(d).own;
      d = R.settle(d, report(d, luck)).career;
      // Blueprints may also be left lying for a while.
      while (R.view(d).picks && rnd() < 0.8) {
        const cards = R.blueprints(d);
        assert(cards.length > 0 && cards.length <= 3);
        const [kind, i] = cards[pick(cards.length)];
        assert(!R.view(d).own[kind].has(i), "a card is new");
        d = R.takeBlueprint(d, kind, i);
        assert(R.view(d).own[kind].has(i), "a chosen card opens");
      }
      const after = R.view(d).own;
      for (const k in before) for (const i of before[k]) assert(after[k].has(i), "nothing closes again");
    }
    assert.equal(shut(d), 0, "career " + c + " still misses something after " + n + " flights");
    most = Math.max(most, n);
  }
  return "250 careers, the longest " + most + " flights";
});

test("a loadout never holds what is shut", () => {
  for (let c = 0; c < 3000; c++) {
    let d = R.fresh();
    for (let i = pick(12); i > 0; i--) d = R.settle(d, report(d, 0.7)).career;
    const l = R.fitLoadout(d, [16, 16, 8, 2, 2, 4, 8].map(pick)),
      { own } = R.view(d);
    assert(own.guns.has(l[0]) && own.subs.has(l[1]) && own.ults.has(l[2]) && own.ships.has(l[5]) && own.paints.has(l[6]));
    assert(!l[3] || d.kg[l[0]] >= 3);
    assert(!l[4] || d.ks[l[1]] >= 3);
  }
});

test("two devices join without losing anything", () => {
  for (let c = 0; c < 1500; c++) {
    let base = R.fresh();
    for (let i = pick(8); i > 0; i--) base = R.settle(base, report(base, 0.7)).career;
    let mine = structuredClone(base),
      theirs = structuredClone(base),
      xp = 0;
    for (let i = pick(5); i > 0; i--) {
      const q = R.settle(mine, report(mine, 0.7));
      mine = q.career;
      xp += q.xp;
    }
    for (let i = pick(5); i > 0; i--) {
      const q = R.settle(theirs, report(theirs, 0.7));
      theirs = q.career;
      xp += q.xp;
    }
    const d = R.joinCareers(base, mine, theirs);
    assert.equal(d.xp, base.xp + xp, "experience of both");
    assert.equal(d.n, mine.n + theirs.n - base.n, "flights of both");
    for (const side of [mine, theirs]) {
      side.w.forEach((v, i) => assert.equal(d.w[i] & v, v));
      side.m.forEach((v, i) => assert.equal(d.m[i] & v, v));
      for (let i = 0; i < 256; i++) assert(!R.hexHas(side.p, i) || R.hexHas(d.p, i));
      const x = R.view(side).own,
        y = R.view(d).own;
      for (const k in x) for (const i of x[k]) assert(y[k].has(i), "still open after joining");
    }
    assert.deepEqual(R.joinCareers(theirs, theirs, theirs), R.readCareer(theirs), "joining with itself changes nothing");
  }
});

const junk = [null, undefined, NaN, Infinity, -1, 1e99, "", "x", "ffff", [], {}, true, [[]], { length: 9 }, "\u0000", 3.7];
const spoil = (v, depth = 0) => {
  if (rnd() < 0.06) return junk[pick(junk.length)];
  if (Array.isArray(v)) return depth > 5 ? v : v.map((q) => spoil(q, depth + 1)).slice(0, rnd() < 0.05 ? pick(v.length + 1) : undefined);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, spoil(q, depth + 1)]));
  return v;
};
test("a damaged career is read or refused, never half read", () => {
  let good = 0;
  for (let c = 0; c < 6000; c++) {
    let d = R.fresh();
    for (let i = pick(6); i > 0; i--) d = R.settle(d, report(d, 0.8)).career;
    const q = R.readCareer(spoil(d));
    if (!q) continue;
    good++;
    assert.deepEqual(Object.keys(q), Object.keys(R.fresh()));
    assert.deepEqual(R.readCareer(JSON.parse(JSON.stringify(q))), q, "reads its own words");
    R.view(q);
    R.goals(q);
    R.blueprints(q);
  }
  assert(good > 1000);
  for (const v of junk) assert.equal(R.readCareer(v), null);
});

test("old scores survive the new table", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(read("data/1.sql"));
  db.exec("INSERT INTO pilots(account) VALUES('one'),('two')");
  const callsigns = db.prepare("SELECT callsign FROM pilots ORDER BY account").all().map((q) => q.callsign);
  for (let board = 0; board < 120; board++)
    callsigns.forEach((c, i) => db.prepare("INSERT INTO records VALUES(?,?,?,?,?,?,?)").run(board, c, 1000 + board * 7 + i, i, i, 3, 5));
  const before = JSON.stringify([db.prepare("SELECT * FROM records ORDER BY board,callsign").all(), db.prepare("SELECT * FROM pilots ORDER BY account").all()]);
  db.exec(read("data/2.sql"));
  const after = JSON.stringify([db.prepare("SELECT * FROM records ORDER BY board,callsign").all(), db.prepare("SELECT * FROM pilots ORDER BY account").all()]);
  assert.equal(after, before);
  assert.equal(db.prepare("SELECT count(*) n FROM careers").get().n, 0);
  return "240 old scores and 2 pilots unchanged";
});

// The career on the server, with the very statements of worker/career.go.
function server() {
  const db = new DatabaseSync(":memory:"),
    go = read("worker/career.go");
  db.exec(read("data/1.sql"));
  db.exec(read("data/2.sql"));
  const look = db.prepare(go.match(/"(SELECT rev,doc[^"]+)"/)[1]),
    add = db.prepare(go.match(/"(INSERT INTO careers[^"]+)"/)[1]),
    write = db.prepare(go.match(/`(UPDATE careers[^`]+)`/)[1]);
  const at = (who) => ({ rev: 0, doc: "", ...look.get(who) });
  return {
    db,
    at,
    run(who, name, q) {
      if (name === "careerread") return { kept: true, ...at(who) };
      add.run(who);
      if (write.run(q.spoiled ? 1 : 0, q.doc, who, q.rev).changes === 1) return { kept: true, rev: q.rev + 1, doc: "" };
      return { kept: false, ...at(who) };
    },
  };
}
// One screen with ui/logbook.js on it.
function device({ guest = false, framed = true, shelf = new Map(), run = () => ({}) }) {
  const box = {
    framed, structuredClone, performance, setTimeout, clearTimeout, console, Error, Promise,
    localStorage: { getItem: (k) => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, String(v)) },
    leaf: { context: Promise.resolve({ guest }), run: async (name, input) => run(name, input) },
    ...Object.fromEntries(["fresh", "readCareer", "joinCareers", "fitLoadout"].map((k) => [k, R[k]])),
  };
  const text = read("ui/logbook.js");
  vm.runInNewContext(text + "\nthis.logbook = logbook;", box);
  return box.logbook;
}
const settled = async (book) => {
  for (let i = 0; i < 400 && book.pending; i++) await new Promise((done) => setTimeout(done, 5));
};
test("progress survives a new visit, two devices and lost answers", async () => {
  const s = server();
  const mine = device({ run: (n, q) => s.run("one", n, q) }),
    other = device({ run: (n, q) => s.run("one", n, q) });
  await mine.open();
  await other.open();
  let total = 0;
  const fly = (book) => {
    const q = R.settle(book.career, report(book.career, 1));
    total += q.xp;
    book.put(q.career);
  };
  for (let i = 0; i < 12; i++) {
    fly(i % 3 ? mine : other);
    if (i % 2) await settled(mine);
    await settled(other);
  }
  await settled(mine);
  await settled(other);
  const again = device({ run: (n, q) => s.run("one", n, q) });
  await again.open();
  assert.equal(again.career.xp, total);
  assert.equal(again.career.n, 12);
  // Loadout, language and sound are still there on the next visit.
  const chosen = structuredClone(again.career);
  chosen.l = [1, 2, 0, 0, 0, 0, 0];
  chosen.o = { lang: "de", mute: 1, stage: 1, level: 0 };
  again.put(chosen);
  await settled(again);
  const later = device({ run: (n, q) => s.run("one", n, q) });
  await later.open();
  assert.deepEqual(later.career, again.career);
  await mine.open();
  mine.put(R.settle(mine.career, report(mine.career, 1)).career);
  await settled(mine);
  assert.deepEqual(mine.career.l, chosen.l, "a device that changed no loadout keeps the newer one");
  assert.equal(mine.career.o.lang, "de");
  assert.equal(s.at("two").doc, "", "another member has a career of their own");
  // The write arrived, but its answer did not.
  let deaf = true;
  const shaky = device({
    run(n, q) {
      const v = s.run("three", n, q);
      if (n === "careersave" && deaf) {
        deaf = false;
        throw Error("gone");
      }
      return v;
    },
  });
  await shaky.open();
  fly(shaky);
  const want = shaky.career.xp;
  await new Promise((done) => setTimeout(done, 60));
  assert(shaky.trouble);
  shaky.flush();
  await settled(shaky);
  assert.equal(JSON.parse(s.at("three").doc).xp, want, "counted once");
});

test("a career nobody can read is put aside", async () => {
  const s = server();
  s.db.prepare("INSERT INTO careers(account,rev,doc) VALUES('one',4,'{broken')").run();
  const book = device({ run: (n, q) => s.run("one", n, q) });
  await book.open();
  book.put(R.settle(book.career, report(book.career, 1)).career);
  await settled(book);
  const row = s.db.prepare("SELECT * FROM careers").get();
  assert.equal(row.spoiled, "{broken");
  assert.equal(JSON.parse(row.doc).n, 1);
  const shelf = new Map([["aervoltis.career.v1", "{broken"]]),
    local = device({ framed: false, shelf });
  await local.open();
  local.put(R.settle(local.career, report(local.career, 1)).career);
  await settled(local);
  assert.equal(shelf.get("aervoltis.career.v1.spoiled"), "{broken");
  assert.equal(JSON.parse(shelf.get("aervoltis.career.v1")).n, 1);
});

test("a guest leaves nothing behind", async () => {
  const calls = [],
    shelf = new Map(),
    book = device({ guest: true, shelf, run: (n) => calls.push(n) });
  await book.open();
  book.put(R.settle(book.career, report(book.career, 1)).career);
  await settled(book);
  assert.equal(book.where, "visit");
  assert.equal(book.career.n, 1);
  assert.equal(calls.length + shelf.size, 0);
});

// A full squadron in the thick of it.
const frames = [];
const crowd = (map, difficulty, seed, seconds) =>
  R.fly({
    map, difficulty, seed, limit: 60 * seconds,
    crew: Array.from({ length: 4 }, () => ({ skill: "average", load: [16, 16, 8, 2, 2, 4, 8].map(pick), pool: Array.from({ length: 72 }, (_, i) => i), bonus: 9 })),
    watch(g, t) {
      g.team = ["Falcon", "Mirage", "Bison", "Oriole"];
      if (t % 47 === 0) frames.push(JSON.stringify(R.pack(g)));
    },
  });
test("a frame says the same on the other side, and fits", () => {
  for (let m = 0; m < 10; m++) crowd(m, m % 2 ? 3 : 2, 5 + m, 150);
  crowd(10, 1, 3, 400);
  let most = 0;
  for (const text of frames) {
    most = Math.max(most, text.length);
    const q = JSON.parse(text),
      g = R.unpack(q),
      again = JSON.parse(JSON.stringify(R.pack({ ...g, link: g.link })));
    assert.equal(g.players.length, 4);
    assert.equal(g.enemies.length, q.enemies.length);
    assert.equal(g.bad.length, R.decodeShots(q.bad, true).length);
    again.n = again.n.map((v) => (v === -999 ? 0 : v));
    q.n = q.n.map((v) => (v === -999 ? 0 : v));
    for (const k of ["n", "legs", "team", "draft", "drops", "players"]) assert.deepEqual(again[k], q[k], k);
    assert.deepEqual(again.enemies.map((e) => e.slice(0, 5)), q.enemies.map((e) => e.slice(0, 5)));
  }
  // The room takes messages up to 64 KB.
  assert(most < 60000, "the largest frame has " + most + " bytes");
  return frames.length + " frames, the largest " + (most / 1024).toFixed(1) + " KB";
});
test("a broken frame is refused or harmless", () => {
  let taken = 0;
  for (let c = 0; c < 4000; c++) {
    let g;
    try {
      g = R.unpack(spoil(JSON.parse(frames[pick(frames.length)])));
    } catch {
      continue;
    }
    taken++;
    for (const v of ["map", "difficulty", "score", "t"]) assert(Number.isFinite(g[v]), v);
    for (const p of g.players) assert(R.guns[p.l[0]] && R.subs[p.l[1]] && R.ults[p.l[2]] && R.ships[p.l[5]] && p.mods.every((i) => R.modules[i]) && Number.isFinite(p.x + p.y));
    for (const e of g.enemies) assert(e.k >= 0 && e.k <= 19 && Number.isFinite(e.x + e.y + e.hp));
    if (g.draft) for (const s in g.draft.offers) for (const i of g.draft.offers[s]) assert(Number.isInteger(i));
  }
  return taken + " of 4000 were still readable";
});

(async () => {
  let bad = 0;
  for (const [name, fn] of tests) {
    const from = Date.now();
    try {
      const said = await fn();
      console.log(`ok    ${name}${said ? ": " + said : ""} (${((Date.now() - from) / 1000).toFixed(1)} s)`);
    } catch (e) {
      bad++;
      console.log(`FAIL  ${name}\n${e.stack}`);
    }
  }
  console.log(bad ? bad + " failed" : "all fine");
  process.exit(bad ? 1 : 0);
})();