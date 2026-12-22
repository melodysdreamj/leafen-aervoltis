// Builds dist/Aervoltis.html: the whole game in one file that runs from disk with
// full graphics. Pictures travel as data addresses, because pages opened from
// disk may not hand picture files to WebGL.
//   node tools/standalone.cjs [folder to write to]
const fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  ui = path.join(root, "ui"),
  out = path.resolve(process.argv[2] || path.join(root, "dist"));
const read = (file) => fs.readFileSync(path.join(ui, file), "utf8");
const inline = (text) => "<script>\n" + text.replace(/<\/(script)/gi, "<\\/$1") + "</script>";
const pictures = fs
  .readdirSync(path.join(ui, "art"))
  .filter((f) => f.endsWith(".webp"))
  .map((f) => {
    const data = fs.readFileSync(path.join(ui, "art", f)).toString("base64");
    return JSON.stringify(f.slice(0, -5)) + ': "data:image/webp;base64,' + data + '",';
  });
const languages = fs
  .readdirSync(path.join(ui, "words"))
  .filter((f) => f.endsWith(".js") && f !== "ko.js")
  .map((f) => '<script type="text/plain" id="words-' + f.slice(0, -3) + '">\n' + read("words/" + f) + "</script>");
let first = true;
const html = read("index.html")
  .replace(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g, (_, file) => "<style>\n" + read(file) + "</style>")
  .replace(/href="icon\.svg"/, () => 'href="data:image/svg+xml,' + encodeURIComponent(read("icon.svg")) + '"')
  .replace(/src="art\/sky\.webp"/, "")
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => {
    const before = first ? inline("const embedded = {\n" + pictures.join("\n") + "\n};\n") + languages.join("\n") : "";
    first = false;
    return before + inline(read(file));
  });
if (/<script src=|href="style/.test(html)) throw Error("Something is still a separate file");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(
  path.join(out, "Aervoltis.html"),
  html + "\n<!--\n" + ["license", "notice", "sdk-license"].map((x) => read(x + ".txt")).join("\n") + "\n-->\n",
);
console.log((fs.statSync(path.join(out, "Aervoltis.html")).size / 1048576).toFixed(1) + " MB");
