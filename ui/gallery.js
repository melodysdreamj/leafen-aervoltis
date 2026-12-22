"use strict";
// Loads the pictures in ui/art/ for both renderers. Every picture is an Image
// element with crossOrigin set before src: that works inside Leafen, where
// scripts may not request files themselves. The one-file edition brings its
// pictures along in `embedded`. A page opened from disk may only draw pictures
// on a plain canvas, so WebGL stays off there and the 2D field takes over.
const gallery = (() => {
  const jobs = new Map(),
    strips = new Map(),
    waiting = new Set(),
    packed = typeof embedded === "object" ? embedded : null,
    disk = !packed && location.protocol === "file:";
  let hulls = null,
    icons = null;
  const source = (name) => (packed ? packed[name] : "art/" + name + ".webp");
  const tell = () => {
    for (const f of waiting) f();
  };

  function element(name, shared) {
    return new Promise((done, fail) => {
      const img = new Image();
      if (shared) img.crossOrigin = "anonymous";
      img.onload = () => done(img);
      img.onerror = () => fail(Error("picture " + name));
      img.src = source(name);
    });
  }
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  // One quiet second and third try, for a connection that hiccups.
  async function fetchPicture(name) {
    for (const wait of [600, 2500, 0])
      try {
        return await element(name, !disk);
      } catch (e) {
        if (!wait) throw e;
        await pause(wait);
      }
  }
  // The title picture comes first, everything else queues behind it.
  const first = new Promise((done) => {
    const sky = $("sky");
    if (packed) sky.src = packed.sky;
    if (sky.complete) return done();
    sky.addEventListener("load", done, { once: true });
    sky.addEventListener("error", done, { once: true });
    setTimeout(done, 4000);
  });
  function picture(name) {
    if (jobs.has(name)) return jobs.get(name);
    const job = first.then(() => fetchPicture(name));
    jobs.set(name, job);
    job.catch(() => jobs.delete(name));
    return job;
  }
  // The same picture for WebGL: decoded off the frame, straight alpha.
  function bitmap(name) {
    if (disk) return Promise.reject(Error("pictures from disk"));
    return picture(name).then((img) => {
      if (!window.createImageBitmap) return img;
      return createImageBitmap(img, {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      }).catch(() => img);
    });
  }
  const release = (name) => jobs.delete(name);
  const cut = (name) => Uint8Array.from(atob(artwork.seams[name]), (c) => c.charCodeAt(0));

  // Stands in for a stage picture that never arrived: dark water, still playable.
  function blank() {
    const sheet = document.createElement("canvas");
    sheet.width = 768;
    sheet.height = 1024;
    const c = sheet.getContext("2d");
    c.fillStyle = "#12395c";
    c.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? "#1a4a7033" : "#0b274466";
      const y = (i * 397) % 1024;
      c.fillRect((i * 211) % 768, y, 60 + ((i * 37) % 160), 3 + (i % 5));
    }
    return sheet;
  }

  // One loop of a stage on a plain canvas: panels joined along their cut lines.
  function join(target, img, name, wide, step) {
    const c = target.getContext("2d"),
      count = img.height / 1024,
      line = cut(name),
      k = wide / 768,
      over = 150 * k,
      tall = 1024 * k;
    // From the top: panel 1 (or 0 again) sits above panel 0.
    for (let i = count; i >= 0; i--) {
      const which = i % count,
        y = (count - 1 - i) * step;
      c.save();
      if (i < count) {
        // Hide the part of this panel that belongs to the one above it.
        const row = ((i + 1) % count) * 2 * 768;
        c.beginPath();
        c.moveTo(0, y + tall);
        for (let x = 0; x <= 768; x += 8)
          c.lineTo(x * k, y + (line[row + Math.min(767, x)] / 255) * over);
        c.lineTo(wide, y + tall);
        c.closePath();
        c.clip();
      }
      c.drawImage(img, 0, which * 1024, 768, 1024, 0, y, wide, tall + 0.5);
      c.restore();
    }
  }
  function build(i, wide) {
    const step = Math.round((874 * wide) / 768),
      parts = [picture("stage-" + i)];
    if (i > 7) parts.push(picture("near-" + i));
    return Promise.all(parts).then((list) => {
      const count = list[0].height / 1024,
        sheet = document.createElement("canvas");
      sheet.width = wide;
      sheet.height = step * count;
      list.forEach((img, j) => join(sheet, img, (j ? "near-" : "stage-") + i, wide, step));
      return sheet;
    });
  }
  // A joined stage for the plain canvas. Null while it loads.
  function strip(i, wide = 480) {
    const key = i + "/" + wide;
    if (strips.has(key)) return strips.get(key);
    strips.set(key, null);
    build(i, wide)
      .catch(() => blank())
      .then((sheet) => {
        strips.set(key, sheet);
        for (const n of ["stage-", "near-"]) release(n + i);
        tell();
      });
    return null;
  }
  // A small still of a stage for menus, from one shared sheet.
  let stills = null;
  function still(c, i, w, h) {
    if (!stills) {
      need("stills");
      return false;
    }
    const [tw, th] = artwork.stills,
      k = Math.max(w / tw, h / th),
      sw = w / k,
      sh = h / k;
    c.imageSmoothingQuality = "high";
    c.drawImage(stills, i * tw + (tw - sw) / 2, (th - sh) / 2, sw, sh, 0, 0, w, h);
    return true;
  }
  const asked = new Set();
  function need(name) {
    if (asked.has(name)) return;
    asked.add(name);
    picture(name).then(
      (img) => {
        if (name === "hulls") hulls = img;
        if (name === "icons") icons = img;
        if (name === "stills") stills = img;
        tell();
      },
      () => {},
    );
  }
  need("hulls");

  // Plain outlines, only seen when the machine sheet could not be loaded.
  const shapes = {
    ship: [0, -1, 0.3, 0.1, 1, 0.5, 0.3, 0.7, -0.3, 0.7, -1, 0.5, -0.3, 0.1],
    boss: [0, 0.8, 0.5, 0.3, 1, 0.2, 0.8, -0.5, -0.8, -0.5, -1, 0.2, -0.5, 0.3],
    other: [0, 0.9, 0.9, -0.2, 0.4, -0.8, -0.4, -0.8, -0.9, -0.2],
  };
  function outline(c, tag, x, y, w, a) {
    const own = tag.startsWith("ship"),
      p = own ? shapes.ship : /^(boss|mid)/.test(tag) ? shapes.boss : shapes.other;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(w / 2, w / 2);
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fillStyle = own ? "#e8f2ff" : "#c2495a";
    c.fill();
    c.lineWidth = 0.08;
    c.strokeStyle = "#0b1730";
    c.stroke();
    c.restore();
    return true;
  }
  return {
    disk,
    picture,
    bitmap,
    release,
    strip,
    still,
    blank,
    cut,
    need,
    source,
    ready: (f) => waiting.add(f),
    icons: () => icons,
    // Draws one machine centred on its hitbox.
    hull(c, tag, x, y, w, a = 0) {
      if (!hulls) return outline(c, tag, x, y, w, a);
      const [sx, sy, sw, sh, ox, oy, unit] = artwork.hulls[tag],
        k = w / unit;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.imageSmoothingQuality = "high";
      c.drawImage(hulls, sx, sy, sw, sh, (ox - sw / 2) * k, (oy - sh / 2) * k, sw * k, sh * k);
      c.restore();
      return true;
    },
  };
})();
