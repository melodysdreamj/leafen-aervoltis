// Proves that the worker lets every fighter, weapon and paint of the game fly
// and nothing that does not exist: the lists and thousands of loadouts, read by
// ui/career.js and by worker/loadout.go.
// node tools/check-worker.cjs <path to go>
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
const { api } = require("./rules.cjs");
const pick = (n) => Math.floor(Math.random() * n);
// Weapons have two perks each to choose from.
const last = [api.guns, api.subs, api.ults, [0, 1], [0, 1], api.ships, api.paints].map((list) => list.length - 1);
const cases = Array.from({ length: 6000 }, (_, i) => {
  const want = last.map((m) => (i % 2 ? pick(m + 1) : pick(m + 9) - 4));
  return { want, may: api.readCareer({ ...api.fresh(), l: want }).l };
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aervoltis-")),
  file = path.join(dir, "cases.json");
fs.writeFileSync(file, JSON.stringify({ last, cases }));
const run = spawnSync(process.argv[2] || "go", ["test", "-count=1", "-v", "."], {
  cwd: path.join(__dirname, "..", "worker"),
  env: { ...process.env, AERVOLTIS_CASES: file },
  encoding: "utf8",
});
fs.rmSync(dir, { recursive: true });
console.log((run.stdout || "") + (run.stderr || "") + (run.error || ""));
process.exit(run.status ?? 1);
