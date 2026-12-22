"use strict";
// Keeps the career. A Leafen member's lives on the server, the one-file
// edition and a plain browser keep it on the device, and a guest has it for
// this visit. Whatever goes wrong, the flight goes on: nothing here throws,
// and nothing is written before the saved career was read once.
// One question to the server at a time: a second one at once would wake a
// second worker, which takes seconds, while the first is ready again at once.
const askServer = (() => {
  let last = Promise.resolve(),
    at = 0;
  const ask = (name, input) => {
    const work = last.then(() => leaf.run(name, input)),
      enough = new Promise((done) => setTimeout(done, 12000));
    last = Promise.race([work, enough]).catch(() => {});
    at = performance.now();
    return work;
  };
  ask.quiet = () => performance.now() - at;
  return ask;
})();
const logbook = (() => {
  const KEY = "aervoltis.career.v1";
  let career = fresh(),
    base = fresh(),
    where = "visit",
    rev = 0,
    sent = null,
    tried = [],
    known = false,
    spoiled = false,
    dirty = false,
    busy = false,
    timer = 0,
    trouble = false;
  let arrived;
  const opened = new Promise((done) => (arrived = done));
  const heard = [];
  const tell = (why) => heard.forEach((fn) => fn(why));
  const parse = (text) => {
    try {
      return readCareer(JSON.parse(text));
    } catch {
      return null;
    }
  };
  const within = (work, ms) => {
    let id;
    return Promise.race([
      work,
      new Promise((_, no) => (id = setTimeout(() => no(Error("Timeout")), ms))),
    ]).finally(() => clearTimeout(id));
  };
  // Takes over what the shelf holds and joins it with what happened here.
  function adopt(text) {
    let theirs = text ? parse(text) : fresh();
    if (!theirs) {
      // Unreadable. Start anew; the old text is put aside, never deleted.
      spoiled = true;
      theirs = fresh();
    }
    // Our own write whose answer got lost is not news.
    career = text && (text === sent || tried.includes(text)) ? career : joinCareers(base, career, theirs);
    base = theirs;
    career.l = fitLoadout(career, career.l);
  }
  const shelf = {
    async read() {
      if (where === "server") {
        const q = await within(askServer("careerread"), 14000);
        if (!q || typeof q.doc !== "string" || !Number.isInteger(q.rev)) throw Error("No career");
        rev = q.rev;
        return q.doc;
      }
      return localStorage.getItem(KEY) || "";
    },
    async write(text) {
      if (where === "server") {
        const q = await within(askServer("careersave", { rev, doc: text, spoiled }), 14000);
        if (!q || !Number.isInteger(q.rev)) throw Error("No answer");
        rev = q.rev;
        return q.kept ? null : q.doc || "";
      }
      // Another tab may have flown in the meantime.
      const now = localStorage.getItem(KEY) || "";
      if (now && now !== sent && !spoiled) return now;
      if (spoiled) localStorage.setItem(KEY + ".spoiled", now);
      localStorage.setItem(KEY, text);
      return null;
    },
  };
  async function open() {
    if (framed) {
      const c = await leaf.context;
      where = c.guest ? "visit" : "server";
    } else
      try {
        localStorage.getItem(KEY);
        where = "device";
      } catch {
        where = "visit";
      }
    if (where === "visit") known = true;
    else await learn();
    arrived();
    tell("open");
  }
  async function learn() {
    try {
      const text = await shelf.read();
      const first = !known;
      adopt(text);
      sent = text;
      known = true;
      trouble = false;
      if (first && dirty) flush();
      return true;
    } catch {
      trouble = true;
      clearTimeout(timer);
      timer = setTimeout(async () => (await learn()) && tell("open"), 15000);
      return false;
    }
  }
  async function flush() {
    clearTimeout(timer);
    if (where === "visit" || busy || !dirty) return;
    if (!known) return void learn();
    busy = true;
    try {
      for (let i = 0; i < 4 && dirty; i++) {
        dirty = false;
        const text = JSON.stringify(career),
          mine = structuredClone(career);
        tried = [...tried.slice(-7), text];
        const other = await shelf.write(text);
        if (other === null) {
          tried = [];
          sent = text;
          base = mine;
          spoiled = false;
          trouble = false;
        } else {
          dirty = true;
          adopt(other);
          if (where === "device") sent = other;
          tell("joined");
        }
      }
    } catch {
      dirty = true;
      trouble = true;
      timer = setTimeout(flush, 12000);
    }
    busy = false;
    if (dirty && !trouble) timer = setTimeout(flush, 400);
    tell("kept");
  }
  return {
    open,
    get career() {
      return career;
    },
    get where() {
      return where;
    },
    get known() {
      return known;
    },
    get trouble() {
      return trouble;
    },
    // Something earned is still on its way to the shelf.
    get pending() {
      return where !== "visit" && (dirty || busy);
    },
    // Resolves once the career is there. A server that just started may need a
    // few seconds for its first answer; nobody waits longer than that.
    ready: (ms) => (known || trouble ? Promise.resolve() : Promise.race([opened, new Promise((done) => setTimeout(done, ms))])),
    on: (fn) => heard.push(fn),
    // soon: small things such as the loadout can wait a moment.
    put(next, soon = false) {
      career = next;
      dirty = true;
      clearTimeout(timer);
      if (soon) timer = setTimeout(flush, 900);
      else flush();
    },
    flush,
    // Wakes the server up before something important has to be written.
    rouse() {
      if (where !== "server" || !known) return;
      if (dirty) flush();
      else if (askServer.quiet() > 30000) askServer("careerread").catch(() => {});
    },
  };
})();
