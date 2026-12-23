"use strict";
// The platform and standalone builds share the same message IDs. The game
// simulation always uses numeric equipment IDs, independent of language.
const nativeNames = {
  en: "English",
  ko: "한국어",
  ja: "日本語",
  "zh-Hans": "简体中文",
  "zh-Hant": "繁體中文",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  "pt-BR": "Português (Brasil)",
  "pt-PT": "Português (Portugal)",
  it: "Italiano",
  nl: "Nederlands",
  sv: "Svenska",
  da: "Dansk",
  nb: "Norsk bokmål",
  fi: "Suomi",
  pl: "Polski",
  cs: "Čeština",
  sk: "Slovenčina",
  hu: "Magyar",
  ro: "Română",
  el: "Ελληνικά",
  hr: "Hrvatski",
  sr: "Српски",
  sl: "Slovenščina",
  bg: "Български",
  uk: "Українська",
  ru: "Русский",
  ar: "العربية",
  he: "עברית",
  fa: "فارسی",
  ur: "اردو",
  hi: "हिन्दी",
  bn: "বাংলা",
  ta: "தமிழ்",
  te: "తెలుగు",
  mr: "मराठी",
  gu: "ગુજરાતી",
  kn: "ಕನ್ನಡ",
  pa: "ਪੰਜਾਬੀ",
  ml: "മലയാളം",
  ne: "नेपाली",
  si: "සිංහල",
  vi: "Tiếng Việt",
  th: "ไทย",
  id: "Bahasa Indonesia",
  ms: "Bahasa Melayu",
  fil: "Filipino",
  my: "မြန်မာ",
  km: "ខ្មែរ",
  tr: "Türkçe",
  az: "Azərbaycanca",
  kk: "Қазақша",
  uz: "O‘zbekcha",
  sw: "Kiswahili",
  am: "አማርኛ",
  af: "Afrikaans",
  ha: "Hausa",
};
// Every text in the code is written in Korean. words/ko.js maps message IDs to
// those texts, the other files in words/ carry the same IDs in their language
// and are only requested when somebody picks that language.
const rtlLanguages = new Set(["ar", "he", "fa", "ur"]);
const dictionaries = {},
  messageIds = {};
function words(code, table) {
  // Between Arabic or Hebrew words "+30%" would be shown as "30+%".
  if (rtlLanguages.has(code))
    for (const id in table) table[id] = table[id].replace(/[+−-]\d[\d.,]*%?|\d[\d.,]*%/g, "\u2066$&\u2069");
  dictionaries[code] = table;
  if (code !== "ko") return;
  for (const id of Object.keys(table)) messageIds[table[id]] ??= id;
  collectCells();
  applyLanguage("ko");
}
const wordJobs = new Map();
function loadWords(code) {
  if (dictionaries[code]) return Promise.resolve();
  if (wordJobs.has(code)) return wordJobs.get(code);
  const job = new Promise((done, fail) => {
    const script = document.createElement("script"),
      own = document.getElementById("words-" + code);
    // The one-file edition carries its dictionaries as sleeping script tags.
    if (own) {
      script.textContent = own.textContent;
      document.head.append(script);
      return dictionaries[code] ? done() : fail(Error("words " + code));
    }
    script.onload = () => (dictionaries[code] ? done() : fail(Error("words " + code)));
    script.onerror = () => {
      script.remove();
      fail(Error("words " + code));
    };
    script.src = "words/" + code + ".js";
    document.head.append(script);
  });
  wordJobs.set(code, job);
  job.catch(() => wordJobs.delete(code));
  return job;
}
const displayNames = new Intl.DisplayNames(["en"], { type: "language" });
const localeList = Object.keys(nativeNames);
const languageCode = (requested) => {
  const tag = String(requested || "en")
    .replaceAll("_", "-")
    .toLowerCase();
  const exact = localeList.find((c) => c.toLowerCase() === tag);
  if (exact) return exact;
  const base = tag.split("-")[0];
  if (base === "zh") return /(?:hant|hk|tw|mo)(?:-|$)/.test(tag) ? "zh-Hant" : "zh-Hans";
  if (base === "pt") return /^pt-(pt|ao|mz|cv|gw|st|tl)(-|$)/.test(tag) ? "pt-PT" : "pt-BR";
  const aliases = { no: "nb", iw: "he", in: "id", tl: "fil", cmn: "zh-Hans" };
  return Object.hasOwn(nativeNames, base) ? base : aliases[base] || "en";
};
let language = "ko",
  manualLanguage = false;
// L("최고 기록 {n}회차", { n: 3 }): looks the Korean text up and fills the gaps.
function L(key, values) {
  const text = dictionaries[language]?.[messageIds[key]] ?? key;
  return values ? text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) : text;
}
// The rule tables hold Korean names. Their cells are swapped with the language.
const textCells = [];
function collectCells() {
  for (const row of [
    ...ships,
    ...guns,
    ...subs,
    ...ults,
    ...stages,
    ...evolution,
    labels,
    difficulties,
    auxEvo,
  ])
    row.forEach((item, i) => {
      if (typeof item === "string" && Object.hasOwn(messageIds, item)) textCells.push([row, i, item]);
    });
}
let wanted = "ko";
// Switches as soon as the dictionary is there. The last choice wins.
function selectLanguage(code) {
  wanted = languageCode(code);
  if (dictionaries[wanted]) return Promise.resolve(applyLanguage(wanted));
  const asked = wanted;
  return loadWords(asked).then(
    () => {
      if (asked === wanted) applyLanguage(asked);
    },
    () => {
      if (asked === wanted) wanted = language;
    },
  );
}
function applyLanguage(code) {
  language = code;
  document.documentElement.lang = language;
  document.documentElement.dir = rtlLanguages.has(language) ? "rtl" : "ltr";
  for (const [row, index, key] of textCells) row[index] = L(key);
  const subtitles = {
    ko: "에어볼티스",
    ja: "エアヴォルティス",
    "zh-Hans": "艾尔伏蒂斯",
    "zh-Hant": "艾爾伏蒂斯",
  };
  const subtitle = subtitles[language] || "ARCADE   /   1–4P";
  document.querySelector(".kr").textContent = subtitle;
  document.title = subtitles[language] ? "AERVOLTIS · " + subtitle : "AERVOLTIS";
  $("pause").setAttribute("aria-label", L("일시 정지"));
  $("skill").setAttribute("aria-label", L("궁극기"));
}
function picker() {
  return (
    '<button type="button" id="language" aria-haspopup="dialog" aria-label="' +
    L("언어") +
    " · " +
    nativeNames[language] +
    '">' +
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12H21"/></svg>' +
    '<b dir="auto">' +
    nativeNames[language] +
    '</b><span aria-hidden="true">⌄</span></button>'
  );
}
const localeDialog = document.createElement("dialog");
localeDialog.id = "localeDialog";
localeDialog.setAttribute("aria-labelledby", "localeTitle");
document.body.append(localeDialog);
function searchKey(s) {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/gu, "")
    .replace(/[-_]/gu, " ");
}
function openLanguages() {
  if (localeDialog.open) return;
  localeDialog.innerHTML =
    '<div class="top"><div><em>AERVOLTIS　/　58</em><h1 id="localeTitle"></h1></div><button class="square" id="localeClose">×</button></div>' +
    '<div class="localeFilter"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" autocomplete="off" spellcheck="false" id="localeFilter" dir="auto"><output id="localeCount"></output></div>' +
    '<div id="localeList"></div>';
  $("localeTitle").textContent = L("언어");
  $("localeClose").ariaLabel = L("닫기");
  $("localeClose").onclick = () => localeDialog.close();
  const field = $("localeFilter"),
    list = $("localeList");
  field.placeholder = L("언어") + " / English";
  field.ariaLabel = L("언어");
  const translatedNames = new Intl.DisplayNames([language], { type: "language" });
  const options = localeList.map((code) => {
    const option = document.createElement("button");
    const english = displayNames.of(code);
    const caption = translatedNames.of(code);
    option.type = "button";
    option.dataset.locale = code;
    option.setAttribute("aria-pressed", String(code === language));
    const name = document.createElement("b"),
      label = document.createElement("small");
    name.lang = code;
    name.dir = "auto";
    name.textContent = nativeNames[code];
    label.dir = "auto";
    label.textContent = caption !== nativeNames[code] ? caption : english;
    option.append(name, label);
    option.onclick = () => {
      manualLanguage = true;
      localeDialog.close();
      rememberLanguage(code);
      selectLanguage(code).then(() => {
        renderTitle(guest);
        $("language")?.focus({ preventScroll: true });
      });
    };
    list.append(option);
    return { option, query: searchKey([name.textContent, english, caption, code].join(" ")) };
  });
  field.oninput = () => {
    const q = searchKey(field.value.trim());
    let n = 0;
    for (const entry of options) {
      entry.option.hidden = !entry.query.includes(q);
      if (!entry.option.hidden) n++;
    }
    $("localeCount").textContent = n + " / " + options.length;
    list.scrollTop = 0;
  };
  field.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      list.querySelector("button:not([hidden])")?.click();
    }
  };
  field.oninput();
  localeDialog.showModal();
  if (matchMedia("(pointer:fine)").matches) field.focus();
  list.querySelector('[aria-pressed="true"]').scrollIntoView({ block: "nearest" });
}
document.addEventListener("click", (event) => {
  if (event.target.closest("#language")) openLanguages();
});
localeDialog.addEventListener("keydown", (e) => e.stopPropagation());
localeDialog.addEventListener("click", (e) => {
  if (e.target === localeDialog) {
    const r = localeDialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      localeDialog.close();
  }
});
