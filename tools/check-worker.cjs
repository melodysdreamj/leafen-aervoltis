// Proves that the worker opens exactly what the game opens: thousands of random
// careers, read by ui/career.js and by worker/hangar.go.
// node tools/check-worker.cjs <path to go>
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
const { api } = require("./rules.cjs");
const pick = (n) => Math.floor(Math.random() * n),
  hex = (n, full) => Array.from({ length: n }, () => "0123456789abcdef"[Math.random() < full ? pick(16) : 0]).join("");
const cases = [];
for (let i = 0; i < 6000; i++) {
  const full = Math.random(),
    won = pick(11),
    d = api.readCareer({
      ...api.fresh(),
      xp: pick(2) ? pick(3000) : pick(30000),
      w: Array.from({ length: 10 }, (_, j) => (j < won || pick(12) === 0 ? pick(16) : 0)),
      m: Array.from({ length: 10 }, (_, j) => (j < won ? pick(8) : 0)),
      b: [pick(65536), pick(65536), pick(256)].map((v) => (Math.random() < full ? v : v & pick(65536) & pick(65536))),
      kg: Array.from({ length: 16 }, () => pick(6)),
      ks: Array.from({ length: 16 }, () => pick(6)),
      p: hex(64, full * 0.6),
      f: hex(15, full),
      t: hex(6, full),
      c: [4000, 100, 60, 25, 20, 1500, 500, 300].map((n) => pick(Math.ceil(n * full) + 1)),
    }),
    { own } = api.view(d),
    want = [16, 16, 8, 2, 2, 4, 8].map(pick);
  cases.push({ doc: JSON.stringify(d), want, may: api.fitLoadout(d, want), open: ["guns", "subs", "ults", "ships", "paints"].map((k) => [...own[k]].reduce((n, j) => n | (1 << j), 0)) });
}
cases.push({ doc: "", want: [6, 5, 4, 1, 1, 2, 3], may: [0, 0, 0, 0, 0, 0, 0], open: [7, 7, 1, 1, 1] });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aervoltis-")),
  file = path.join(dir, "cases.json");
fs.writeFileSync(file, JSON.stringify(cases));
const run = spawnSync(process.argv[2] || "go", ["test", "-count=1", "-v", "."], {
  cwd: path.join(__dirname, "..", "worker"),
  env: { ...process.env, AERVOLTIS_CASES: file },
  encoding: "utf8",
});
fs.rmSync(dir, { recursive: true });
console.log((run.stdout || "") + (run.stderr || "") + (run.error || ""));
process.exit(run.status ?? 1);
