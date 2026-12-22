"use strict";
// The space around the playfield: the stage carries on past its edges, out of
// focus and in the dark, and picks up light from blasts. It never reads pixels
// back from the field, so it costs next to nothing.
const ambience = (() => {
  const canvas = $("ambient"),
    c = canvas.getContext("2d", { alpha: false }),
    rims = [
      "#74ccff",
      "#ff9d5c",
      "#d873ff",
      "#93e6ff",
      "#ff6f3e",
      "#a0ff9d",
      "#8ab8ff",
      "#ffa3e2",
      "#ffa26e",
      "#93bbff",
    ];
  let soft = null,
    map = -1,
    skip = 0,
    glare = 0,
    tone = "#ff9a40";
  return (g) => {
    // The playfield can fill the whole window, as on most phones.
    const arena = $("arena"),
      W = innerWidth,
      H = innerHeight,
      aw = arena.clientWidth,
      ah = arena.clientHeight;
    if (W - aw < 12 && H - ah < 12) return;
    if (map !== g.map) {
      map = g.map;
      skip = 0;
      soft = null;
      $("field").style.setProperty("--rim", rims[map]);
    }
    if (!reduceMotion)
      for (const f of g.fx)
        if (f.a < 3 && (f.k === "pop" || f.r > 620)) {
          const v = f.r > 620 ? 1 : Math.min(0.6, f.r * 0.006);
          if (v > glare) {
            glare = v;
            tone = f.r > 620 && f.c[0] === "#" ? f.c : "#ff9a40";
          }
        }
    glare *= 0.94;
    if (skip-- > 0) return;
    skip = 1;
    const k = 300 / Math.max(W, H),
      w = Math.max(2, round(W * k)),
      h = Math.max(2, round(H * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const source = !soft && gallery.strip(map);
    if (source) {
      // One small, smooth copy per stage is all the blur this needs.
      soft = document.createElement("canvas");
      soft.width = 96;
      soft.height = round((source.height * 96) / source.width);
      const s = soft.getContext("2d");
      s.imageSmoothingQuality = "high";
      s.drawImage(source, 0, 0, soft.width, soft.height);
      for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        s.globalAlpha = 0.3;
        s.drawImage(soft, x, y);
      }
    }
    const sheet = soft;
    c.imageSmoothingQuality = "high";
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = "#030b1c";
    c.fillRect(0, 0, w, h);
    if (sheet) {
      const tw = aw * k,
        th = (sheet.height * tw) / sheet.width,
        left = (w - tw) / 2,
        top = ((g.t * 1.74 * tw) / 480) % th;
      c.globalAlpha = 0.5;
      for (let i = -Math.ceil(left / tw); i <= Math.ceil(left / tw); i++) {
        c.save();
        c.translate(left + i * tw + (i & 1 ? tw : 0), 0);
        if (i & 1) c.scale(-1, 1);
        for (let y = top - th; y < h; y += th) c.drawImage(sheet, 0, y, tw + 0.5, th + 0.5);
        c.restore();
      }
      c.globalAlpha = 1;
    }
    const wide = W - aw >= H - ah,
      veil = wide ? c.createLinearGradient(0, 0, w, 0) : c.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, "#020817f2");
    veil.addColorStop(0.3, "#03102a8c");
    veil.addColorStop(0.5, "#03102a59");
    veil.addColorStop(0.7, "#03102a8c");
    veil.addColorStop(1, "#020817f2");
    c.fillStyle = veil;
    c.fillRect(0, 0, w, h);
    if (glare > 0.03) {
      const light = c.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.6);
      light.addColorStop(0, tone);
      light.addColorStop(1, "#0000");
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = glare * 0.4;
      c.fillStyle = light;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
    }
  };
})();
