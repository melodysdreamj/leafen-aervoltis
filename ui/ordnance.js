"use strict";
// All drawing state belongs to the renderer. The simulation, hitboxes and
// network packets are independent of the number of particles on screen.
const ordnance = (() => {
  const tau = 2 * PI;
  const atlas = new Map();
  const ink = "#040e25";
  const paper = "#f7ffff";
  const color = (k) => tintOf(k);
  const alpha = (hex, n) =>
    hex.slice(0, 7) +
    round(255 * clamp(n, 0, 1))
      .toString(16)
      .padStart(2, "0");
  const tint = (hex, f) =>
    "#" +
    [1, 3, 5]
      .map((i) => {
        const b = parseInt(hex.slice(i, i + 2), 16);
        return round(f > 0 ? b + (255 - b) * f : b * (1 + f))
          .toString(16)
          .padStart(2, "0");
      })
      .join("");
  function stamp(key, rx, ry, render, density = 3) {
    if (atlas.has(key)) return atlas.get(key);
    const sheet = document.createElement("canvas");
    sheet.width = rx * 2 * density;
    sheet.height = ry * 2 * density;
    const brush = sheet.getContext("2d");
    brush.setTransform(density, 0, 0, density, rx * density, ry * density);
    brush.lineJoin = "round";
    brush.lineCap = "round";
    render(brush);
    const image = { sheet, rx, ry };
    atlas.set(key, image);
    return image;
  }
  function put(c, img, x = 0, y = 0, w = 1, h = w) {
    const a = img.rx * w,
      b = img.ry * h;
    c.drawImage(img.sheet, x - a, y - b, 2 * a, 2 * b);
  }
  function stops(g, colors) {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function ramp(c, x1, y1, x2, y2, ...colors) {
    return stops(c.createLinearGradient(x1, y1, x2, y2), colors);
  }
  function halo(c, x, y, r, col, aspect = 1, strength = 1) {
    const sprite = stamp(
      "glow" + col,
      24,
      24,
      (s) => {
        const g = stops(s.createRadialGradient(0, 0, 0, 0, 0, 24), [
          col + "fa",
          col + "99",
          col + "45",
          col + "12",
          col + "00",
        ]);
        rect(s, -24, -24, 48, 48, g);
      },
      1,
    );
    const prev = c.globalAlpha;
    c.globalAlpha = prev * strength;
    put(c, sprite, x, y, r / 24, (aspect * r) / 24);
    c.globalAlpha = prev;
  }
  function face(c, points, fill, edge, w = 1) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    if (edge) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke();
    }
    c.fillStyle = fill;
    c.fill();
  }
  function mirror(c, fn) {
    c.save();
    fn();
    c.scale(-1, 1);
    fn();
    c.restore();
  }
  function flare(c, x, y, r, col, h = 0.6) {
    halo(c, x, y, r, col, h, 0.74);
    face(
      c,
      [
        x - r,
        y,
        x - r * 0.14,
        y - 0.95,
        x,
        y - r * h,
        x + r * 0.14,
        y - 0.95,
        x + r,
        y,
        x + r * 0.14,
        y + 0.95,
        x,
        y + r * h,
        x - r * 0.14,
        y + 0.95,
      ],
      alpha(col, 0.88),
    );
    face(c, [x - r * 0.71, y, x, y - 1.25, x + r * 0.71, y, x, y + 1.25], paper);
    dot(c, x, y, 1.65, paper);
  }
  function arc(c, r, a, b, col, width) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, r, a, b);
    c.stroke();
  }
  // Nose, body diameter, sweep, fin span, plume, engine count and rear armour.
  const airframes = {
    2: [13, 3.15, 4, 7.8, "#7dff37", 1, "#296346"],
    5: [19, 5.8, 0, 10.5, "#ff6e17", 2, "#ae3427"],
    10: [14, 3.6, -2, 8.7, "#57ddff", 1, "#315ba8"],
    16: [14, 3.3, 1, 7.6, "#ff9c19", 1, "#d87a0d"],
    17: [15, 4.8, 4, 8.9, "#ff4820", 2, "#c53828"],
    19: [15, 3.4, -3, 8.5, "#58caff", 1, "#365bc4"],
    20: [17, 2.9, 3, 6.7, "#d171ff", 1, "#7122af"],
    22: [13, 3.3, 6, 8.8, "#00fca6", 1, "#108f93"],
    23: [15, 4.1, 2, 8.6, "#ff441c", 2, "#b52438"],
    24: [15, 3.5, -2, 8.4, "#9058ff", 1, "#5435a0"],
    25: [15, 3.9, 6, 9.8, "#ff6825", 1, "#923426"],
    26: [18, 5.2, 2, 9.7, "#ff8730", 2, "#b85b25"],
    27: [15, 2.65, -1, 6.6, "#09ebd4", 1, "#1182a3"],
    29: [16, 4, 4, 10, "#ff3923", 2, "#ba3245"],
    31: [11, 3, 0, 6.8, "#ed56ff", 1, "#a53187"],
    // Missiles from modules.
    36: [12, 3.1, 2, 7.4, "#ff9c3a", 1, "#a34d1a"],
  };
  // External hardware is visible both in the rack and on the flying round.
  function hardware(c, k, h, w, col) {
    if (k === 17 || k === 26) {
      // Racked bomblets on Valkyrie, hardened penetrator on Hammer.
      mirror(c, () => {
        if (k === 17) {
          const x = w + 1;
          face(
            c,
            [x, -11, x - 1.9, -6, x - 2, 6, x + 1.9, 6, x + 1.9, -6],
            ramp(c, x - 2, 0, x + 2, 0, "#642335", paper, "#fe4a29"),
            ink,
            1.3,
          );
          face(c, [x, -11, x - 1.9, -6, x + 1.9, -6], "#ff4826");
          rect(c, x - 1.75, -4, 3.5, 2, ink);
          rect(c, x - 1.8, 2, 3.6, 2, ink);
        } else {
          face(
            c,
            [0, -h + 1, w + 1, -h * 0.66, w + 1, -2, 0, -5],
            ramp(c, 0, 0, w, 0, paper, "#9faed3", "#3a4463"),
            ink,
            1.7,
          );
          for (let j = 0; j < 3; j++) line(c, 1, -9 + j * 2, w, -7 + j * 2, ink, 0.86);
          line(c, 0, -h, w, -h * 0.61, col, 1.7);
        }
      });
    } else if (k === 19 || k === 10 || k === 27) {
      mirror(c, () => {
        const span = k === 27 ? 8 : 10,
          dy = k === 10 ? 6 : k === 19 ? -5 : 1;
        face(c, [w * 0.65, 3, span, dy - 4, w + 2, dy + 5, w * 0.76, 7], col, ink, 1.4);
        face(c, [w * 0.65, 3, span, dy - 4, w + 1, dy + 1], paper);
        if (k === 19) face(c, [1, -4, w + 2, -11, w + 1, -3, 2, 0], col, ink, 1);
      });
      if (k === 10) line(c, 0, -h + 1, 0, 4, "#d2fdff", 1.4);
    } else if (k === 20 || k === 25) {
      mirror(c, () => {
        if (k === 20) {
          face(c, [0, -19, 7, -1, 0.8, -6], col, ink, 1.2);
          face(c, [0, -19, 3, -6, 0, -4], paper);
        } else {
          face(c, [3, -6, 9, -9, 7, 1, 5, 6], col, ink, 1.45);
          line(c, 9, -9, 7, 1, paper, 1.2);
        }
      });
    } else if (k === 29 || k === 23) {
      mirror(c, () => {
        face(
          c,
          [1, -7, 6, -1, 12, 9, 7, 6, 9, 11, 3, 6],
          k === 29 ? "#f22e48" : "#fa7c0d",
          ink,
          1.55,
        );
        face(c, [1, -7, 6, -1, 12, 9, 5, 2], "#ffd07a");
      });
      dot(c, 0, -2, 2.5, ink);
      dot(c, 0, -2, 1.55, "#ffca5b");
    } else if (k === 24 || k === 31) {
      mirror(c, () => {
        for (let j of [0, 1]) {
          const y = j * 6;
          face(c, [2, y - 3, 8, y - 8, 5, y - 1, 2, y + 1], col, ink, 1.25);
          line(c, 2, y - 3, 8, y - 8, paper, 0.9);
          if (k === 24) {
            dot(c, 8, y - 8, 1.82, col);
            dot(c, 8, y - 8, 1, paper);
          }
        }
      });
    } else if (k === 5) {
      rect(c, -3.5, -5, 7, 5, ink);
      for (let j of [-1, 0, 1]) line(c, j * 1.86 - 1, -4, j * 1.86 + 0.3, -1, "#ffce3b", 1);
    }
  }
  function podImage(k) {
    const col = color(k);
    return stamp("pod" + k, 13, 18, (s) => {
      face(
        s,
        [0, -11, -4, -5, -5, 0, -8, 6, -4, 5, -3, 8, 3, 8, 4, 5, 8, 6, 5, 0, 4, -5],
        ramp(s, -7, 0, 7, 0, ink, "#6886b4", paper, "#647295", ink),
        ink,
        1.6,
      );
      face(s, [0, -9, -3, 1, 0, 6, 3, 1], col, ink, 1.5);
      line(s, 0, -5, 0, 0, paper, 1.3);
      for (let j of [-1, 1]) line(s, j * 4, 1, j * 6, 5, col, 1.3);
      halo(s, 0, 8, 6, col);
      rect(s, -2, 7, 4, 1.6, paper);
    });
  }
  function pod(c, p, side) {
    const k = p.l[1] + 16,
      col = color(k),
      img = podImage(k);
    const x = p.x + side * 29,
      y = p.y + 5;
    put(c, img, x, y, 0.88);
    if (support(p) === 10) {
      line(c, x - 2, y + 8, x, y + 14, col, 1.25);
      line(c, x + 2, y + 8, x, y + 14, col, 1.25);
    }
    if (p.sub === 1 && !reduceMotion) flare(c, x, y - 10, 11, col, 1);
  }
  function supplyImage(k) {
    const col = inks[k];
    return stamp("supply" + k, 29, 29, (s) => {
      halo(s, 0, 0, 29, col);
      face(
        s,
        [0, -18, 14, -10, 14, 10, 0, 18, -14, 10, -14, -10],
        ramp(s, -12, -8, 11, 11, paper, col, tint(col, -0.32), col, paper),
        ink,
        3,
      );
      face(
        s,
        [0, -14.7, 11.7, -8.1, 11.7, 8.1, 0, 14.7, -11.7, 8.1, -11.7, -8.1],
        ramp(s, 0, -14, 0, 14, tint(col, -0.48), "#091a35", ink),
      );
      for (const sign of [-1, 1]) rect(s, sign * 13.4 - 1, -2, 2, 4, paper);
      txt(s, items[k], 0, 6, 17, tint(col, 0.4), "center");
    });
  }
  function pickup(c, d, t, col) {
    put(c, supplyImage(d.k), d.x, d.y);
    if (!reduceMotion) {
      c.save();
      c.translate(d.x, d.y);
      c.rotate(t * 0.054);
      for (let j = 0; j < 2; j++) {
        arc(c, 19, 0, 0.81, col + "cd", 1.35);
        dot(c, 19, 0, 1.07, paper);
        c.rotate(PI);
      }
      c.restore();
    }
  }
  function missile(c, k) {
    const [h, w, sweep, span, hot, jets, shade] = airframes[k],
      col = color(k);
    const base = h * 0.66;
    const steel = ramp(
      c,
      -w,
      0,
      w,
      0,
      "#233153",
      "#a7dfff",
      paper,
      "#b8cbe4",
      "#546991",
      "#132543",
    );
    const enamel = ramp(c, -w, 0, w, 0, shade, col, tint(col, 0.8), col, tint(col, -0.6));
    // Wing surfaces, recessed panels and two-stage motor housings.
    mirror(c, () => {
      face(
        c,
        [
          w * 0.58,
          -h * 0.44,
          span,
          base + sweep - 5,
          span + 0.25,
          base + sweep,
          w * 0.55,
          base - 1,
        ],
        ink,
        ink,
        1.7,
      );
      face(
        c,
        [w * 0.68, -h * 0.35, span, base + sweep - 5, span, base + sweep, w * 0.8, base - 1],
        shade,
      );
      face(c, [w * 0.7, -h * 0.35, span, base + sweep - 5, w, base - 2], col);
      line(c, w * 0.8, -h * 0.36, span, base + sweep - 5, paper, 0.83);
      line(c, span, base + sweep - 4.4, span, base + sweep - 1, col, 1.12);
      if (jets === 2) {
        const dx = w * 0.85;
        face(
          c,
          [dx - 2, base, dx - 1.35, -h * 0.32, dx, -h * 0.47, dx + 1.6, -h * 0.19, dx + 2, base],
          steel,
          ink,
          1.3,
        );
        rect(c, dx - 1.8, base - 3, 3.6, 2, shade);
        rect(c, dx - 1.5, base - 0.3, 3, 1.6, paper);
      } else if (k === 2 || k === 19 || k === 24 || k === 25 || k === 29) {
        face(c, [w * 0.5, -h * 0.66, span * 0.77, -h * 0.1, w * 0.6, -h * 0.23], col, ink, 1.1);
        line(c, w * 0.6, -h * 0.61, span * 0.75, -h * 0.1, paper, 0.67);
      }
    });
    face(
      c,
      [
        0,
        -h,
        -w,
        -h * 0.37,
        -w,
        base - 3,
        -w * 0.67,
        base,
        w * 0.67,
        base,
        w,
        base - 3,
        w,
        -h * 0.37,
      ],
      steel,
      ink,
      2,
    );
    face(c, [0, -h, -w, -h * 0.38, 0, -h * 0.3, w, -h * 0.38], enamel);
    line(c, 0, -h, -w * 0.6, -h * 0.6, paper, 0.85);
    rect(c, -w, -h * 0.35, w * 2, 1.6, ink);
    rect(c, -w * 0.72, -h * 0.34, w * 0.92, 0.8, col);
    rect(c, -w, 1, w * 2, 2.4, enamel);
    rect(c, -w, 3.6, w * 2, 0.9, ink);
    face(c, [-1.35, base, -0.65, base - 6, 0, base - 7, 1.4, base], shade, ink, 0.6);
    line(c, -0.76, base - 0.75, 0, base - 6, col, 0.82);
    if (jets === 1) {
      rect(c, -w * 0.76, base - 1, 1.52 * w, 2.9, ink);
      rect(c, -w * 0.64, base + 0.8, w * 1.28, 1.4, paper);
    }
    hardware(c, k, h, w, col);
    halo(c, 0, -h * 0.61, w * 2.8, col, 0.84, 0.63);
    dot(c, -w * 0.22, -h * 0.61, 1, paper);
  }
  function exhaust(c, col) {
    const flame = ramp(c, 0, 0, 0, 32, paper, col, col + "8a", col + "00");
    halo(c, 0, 5, 9, col, 1.8);
    face(c, [-3.4, 0, -4, 7, -1.7, 17, 0, 34, 2.6, 12, 3.3, 7, 3.4, 0], flame);
    face(
      c,
      [-2.2, 0, -1.4, 9, 0, 18, 1.6, 9, 2.2, 0],
      ramp(c, 0, 0, 0, 19, paper, "#ffffda", col + "37"),
    );
    for (let j = 0; j < 3; j++) {
      const y = 5 + j * 6;
      face(c, [0, y - 2.7, 1.2, y, 0, y + 3, -1.2, y], "#ffffffb8");
    }
    line(c, -2.4, 2, 2.4, 2, paper, 1.5);
  }
  function rotor(c, col) {
    halo(c, 0, 0, 23, col);
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      face(
        c,
        [2, -5, 9, -13, 16, -9, 8, -9, 7, 0],
        ramp(c, 3, -8, 13, -3, paper, col, "#087391"),
        ink,
        1.5,
      );
      line(c, 9, -13, 16, -9, paper, 1.3);
      arc(c, 17, -1.2, -0.34, col, 1.5);
    }
    dot(c, 0, 0, 7, ink);
    dot(c, 0, 0, 5, col, 1.3);
    dot(c, 0, 0, 3, paper);
  }
  function crystal(c, col, wide) {
    const w = wide ? 9 : 4.7,
      h = wide ? 13 : 8;
    halo(c, 0, 1, w * 2.2, col, 1.3);
    face(c, [0, -h, -w, 0, 0, h, w, 0], tint(col, -0.5), ink, 1.8);
    face(c, [0, -h, -w, 0, 0, h, 0, 0], col);
    face(c, [0, -h, w, 0, 0, -2], tint(col, 0.6));
    face(c, [-w, 0, 0, -2, w, 0, 0, h * 0.48], tint(col, -0.15));
    line(c, 0, -h, -w, 0, paper, 1.25);
    line(c, 0, -h, 0, -2, paper, 1.1);
    flare(c, -w * 0.4, -h * 0.48, w, col, 0.6);
  }
  function projectile(c, k) {
    const col = color(k);
    if (airframes[k]) return missile(c, k);
    if (k === 9) return rotor(c, col);
    if (k === 32 || k === 38) {
      // Splinters and small pellets.
      halo(c, 0, 0, 9, col, 1.5, 0.8);
      face(c, [0, -9, -3.4, 0, 0, 11, 3.4, 0], ramp(c, 0, -9, 0, 11, paper, col, col + "20"), ink, 1);
      face(c, [0, -8, -1.4, -1, 0, 4, 1.4, -1], paper);
      return;
    }
    if (k === 33) {
      // Wind blade.
      halo(c, 0, 0, 17, col, 1, 0.7);
      for (const s of [1, -1]) {
        c.save();
        c.scale(s, s);
        c.beginPath();
        c.arc(0, 0, 14, -2.6, 0.2);
        c.arc(3, 3, 11.5, -0.1, -2.7, true);
        c.closePath();
        c.fillStyle = ramp(c, -14, -14, 14, 0, paper, col, col + "50");
        c.fill();
        c.restore();
      }
      dot(c, 0, 0, 2.6, paper);
      return;
    }
    if (k === 7 || k === 13) return crystal(c, col, k === 13);
    if (k === 11 || k === 12) {
      const r = k === 11 ? 8 : 13;
      const tail = k === 11 ? "#ff4820" : "#ff9c2a";
      halo(c, 0, 0, 2.25 * r, tail, 1.1);
      for (let j = 0; j < 6; j++) {
        const x = sin(j * 2.3) * r;
        face(
          c,
          [
            x,
            -1,
            x * 0.45,
            r * 0.54,
            cos(j * 3.25) * r * 0.9,
            r * (1.4 + j * 0.46),
            x * 0.72,
            r * 0.56,
          ],
          ramp(c, 0, 0, 0, r * 4, "#ffe993", tail, tail + "00"),
        );
      }
      const ball = stops(c.createRadialGradient(-r * 0.12, -r * 0.25, 0, 0, 0, r), [
        paper,
        "#fff6a9",
        "#ffbb36",
        "#ff5417",
        tail + "22",
      ]);
      dot(c, 0, 0, r, ball);
      arc(c, r * 0.93, -2.92, -0.2, "#fff4c3", 1.4);
      if (k === 12)
        for (let j of [-1, 1]) {
          arc(c, r * 1.12, j * 1.6 - 0.8, j * 1.6 + 0.65, col, 1.6);
          arc(c, r * 1.32, j * 1.6 - 0.3, j * 1.6 + 0.75, "#fffecd", 0.9);
        }
    } else if (k === 4) {
      halo(c, 0, 0, 20, "#6753ff", 1.3);
      for (let j = 0; j < 3; j++) {
        c.rotate(tau / 3);
        face(c, [-8, 4, -12, -2, -6, -8, -8, -2, -5, 3], paper, col, 1);
      }
      dot(c, 0, 0, 6, col);
      dot(c, 0, 0, 4, paper);
      flare(c, 0, 0, 13, "#b6edff");
    } else {
      const rail = k === 1 || k === 6 || k === 35,
        w = rail ? 4 : k === 15 ? 4.5 : 5.2,
        len = rail ? 59 : 30,
        nose = rail ? 14 : 8;
      halo(c, 0, 2, w * 2.65, col, 1.9, 0.87);
      face(
        c,
        [0, -nose, -w, -1, -w * 0.7, 9, 0, len, w * 0.7, 9, w, -1],
        ramp(c, 0, -nose, 0, len, tint(col, 0.55), col, col + "b0", col + "00"),
      );
      face(
        c,
        [0, -nose + 0.8, -w * 0.56, -1, 0, len * 0.72, w * 0.56, -1],
        ramp(c, 0, -6, 0, len * 0.72, paper, "#fffffe", col + "22"),
      );
      if (rail) {
        mirror(c, () => {
          line(c, 5, -4, 5, 41, ramp(c, 0, -4, 0, 41, col, paper, col + "00"), 1.15);
          if (k === 1) face(c, [4, 1, 7, 7, 6, 17, 5, 7], col);
        });
        flare(c, 0, -3, k === 1 ? 12 : 8, col, 0.35);
      } else if (k === 15 || k === 3) {
        arc(c, 7, -PI, 0.22, col, 1.75);
        arc(c, 7, -2.8, -0.96, paper, 1.3);
        if (k === 15) face(c, [-8, -1, 0, -4, 8, -1, 0, 0], paper);
      } else {
        line(c, -3.8, -3, 0, -8, "#ffe3a5", 1.5);
        line(c, 0, -8, 3.8, -3, "#ffe3a5", 1.5);
      }
    }
  }
  const tracks = new WeakMap();
  const traced = (b) =>
    !b.zone && (b.rocket || b.k === 3 || b.k === 7 || b.k === 9 || b.k === 12 || b.k === 15);
  // Guest snapshots replace bullets. Transfer only the visual history of a
  // nearby shot from the same volley. No new IDs or samples go over the wire.
  function reconnect(prev, next) {
    const dt = next.t - prev.t;
    if (dt <= 0 || dt > 9) return;
    const group = (b, t) => ((t - b.a) * 64 + b.k) * 4 + b.o;
    const groups = new Map();
    for (const b of prev.shots) {
      if (!tracks.has(b)) continue;
      const id = group(b, prev.t);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(b);
    }
    for (const b of next.shots) {
      if (!traced(b)) continue;
      const candidates = groups.get(group(b, next.t));
      if (!candidates) continue;
      let best = -1,
        score = (dt * 14 + 6) ** 2;
      for (let i = 0; i < candidates.length; i++) {
        const a = candidates[i];
        const d =
          (b.x - a.x) ** 2 + (b.y - a.y) ** 2 + 3 * ((b.vx - a.vx) ** 2 + (b.vy - a.vy) ** 2);
        if (d < score) {
          score = d;
          best = i;
        }
      }
      if (best >= 0) tracks.set(b, tracks.get(candidates.splice(best, 1)[0]));
    }
  }
  // Extends the history of a shot by its current position, newest first.
  function track(b) {
    let points = tracks.get(b);
    if (!points) {
      points = [];
      tracks.set(b, points);
    }
    const head = points[0];
    if (!head || (head.x - b.x) ** 2 + (head.y - b.y) ** 2 > 2.25) {
      points.unshift({ x: b.x, y: b.y });
      const count = reduceMotion ? 5 : b.rocket ? 14 : b.k === 9 ? 6 : 9;
      if (points.length > count) points.length = count;
    }
    return points;
  }
  function ribbon(c, b) {
    const points = track(b);
    if (points.length < 3) return;
    const col = color(b.k),
      len = points.length,
      w = b.rocket ? 3.1 : b.k === 9 ? 4.1 : 2.4;
    const start = points[0],
      end = points[len - 1];
    // A tapered strip stays attached even during a tight turn.
    for (let i = 1; i < len; i++) {
      const p = points[i],
        q = points[i - 1],
        dx = p.x - q.x,
        dy = p.y - q.y;
      const k = ((1 - i / len) * w) / (hypot(dx, dy) || 1);
      p.nx = -dy * k;
      p.ny = dx * k;
    }
    c.beginPath();
    c.moveTo(start.x, start.y);
    for (let i = 1; i < len; i++) {
      const p = points[i];
      c.lineTo(p.x + p.nx, p.y + p.ny);
    }
    for (let i = len - 1; i > 0; i--) {
      const p = points[i];
      c.lineTo(p.x - p.nx, p.y - p.ny);
    }
    c.closePath();
    c.fillStyle = ramp(c, start.x, start.y, end.x, end.y, col + "ab", col + "85", col + "05");
    c.fill();
    c.strokeStyle = ramp(c, start.x, start.y, end.x, end.y, paper, col + "db", col + "28");
    c.lineWidth = 1.23;
    c.beginPath();
    c.moveTo(start.x, start.y);
    for (let i = 1; i < len; i++) c.lineTo(points[i].x, points[i].y);
    c.stroke();
    if (b.rocket && len > 8) {
      const p = points[6],
        q = points[Math.min(9, len - 1)];
      line(c, p.x + p.nx * 2, p.y + p.ny * 2, q.x + q.nx * 3, q.y + q.ny * 3, col + "af", 0.78);
    }
  }
  function field(c, k, r, t, burn = false) {
    const col = color(k);
    if (burn) {
      halo(c, 0, 0, r, col, 1, 0.58);
      for (let i = 0; i < 6; i++) {
        let u = ((t + i * 7) % 28) / 28,
          x = r * sin(i * 7.9) * 0.72,
          y = r * (0.56 - u);
        halo(c, x, y, 5 + 8 * sin(u * PI), col, 1.5, 0.55);
        line(c, x, y, x + 1.5, y - 4, alpha(paper, 1 - u), 1.25);
      }
      return;
    }
    c.save();
    c.rotate(t * 0.023);
    const core = k === 21 || k === 37;
    halo(c, 0, 0, r * 1.2, col, 1, 0.67);
    dot(c, 0, 0, r * 0.97, col + "22");
    for (let j = 0; j < 3; j++) {
      c.rotate(tau / 3);
      arc(c, r * 0.95, 0, 1.82, col, 1.45);
      arc(c, r * 0.83, 0.16, 1.35, "#f6ffffa0", 0.85);
      flare(c, r * 0.95, 0, r * 0.13, col);
      c.strokeStyle = col + "a2";
      c.lineWidth = r * 0.06;
      c.beginPath();
      c.moveTo(r * 0.98, 0);
      c.bezierCurveTo(r * 0.8, -r * 0.89, -r * 0.5, -r * 0.53, 0, 0);
      c.stroke();
    }
    if (core) {
      dot(c, 0, 0, r * 0.43, "#06091f");
      dot(c, 0, 0, r * 0.45, "#f9dbff", 1.6);
      c.scale(1, 0.28);
      arc(c, r * 0.69, 0, PI, paper, 2.4);
    } else {
      c.rotate(-t * 0.07);
      for (let j = 0; j < 6; j++) {
        c.rotate(tau / 6);
        face(c, [-2, -5, 0, -r * 0.69, 2, -5], col + "dc");
      }
      dot(c, 0, 0, 4, paper);
    }
    c.restore();
  }
  // The small wing drone of the module of that name.
  const wingmanImage = () =>
    stamp("wingman", 16, 16, (s) => {
      halo(s, 0, 0, 14, "#ff9d4a", 1, 0.5);
      face(
        s,
        [0, -11, 3, -2, 12, 5, 3, 5, 2, 9, -2, 9, -3, 5, -12, 5, -3, -2],
        ramp(s, 0, -11, 0, 9, paper, "#ffd0a0", "#c8602a"),
        ink,
        1.4,
      );
      dot(s, 0, -2, 1.8, "#39deff");
    });
  const droneImage = () => stamp("drone", 20, 20, (s) => drone(s, 0, 0, 13, 0));
  function drone(c, x, y, r, t) {
    c.save();
    c.translate(x, y);
    c.rotate(t * 0.067);
    halo(c, 0, 0, r * 1.5, "#27dfff");
    dot(c, 0, 0, r, "#4acaff28");
    dot(c, 0, 0, r, "#86fdffb1", 1.25);
    for (let j = 0; j < 3; j++) {
      c.rotate(tau / 3);
      face(c, [-6, -5, 0, -10, 6, -5, 2, -4, 0, -6, -2, -4], paper, "#184f83", 1.3);
    }
    dot(c, 0, 0, 4, ink);
    dot(c, 0, 0, 2.8, "#6bfffa");
    dot(c, 0, 0, 1.45, paper);
    c.restore();
  }
  function shotImage(k) {
    const frame = airframes[k],
      tall = k === 1 || k === 6 || k === 11 || k === 12 || k === 35;
    return stamp("shot" + k, frame ? 16 : 24, tall ? 61 : k === 9 ? 24 : 34, (s) =>
      projectile(s, k),
    );
  }
  function shot(c, b, t, evo = false) {
    const k = b.k;
    c.save();
    c.translate(b.x, b.y);
    if (b.zone) {
      field(c, k, b.r, t, b.zone === 2);
      c.restore();
      return;
    }
    c.rotate(atan2(b.vx, -b.vy));
    const frame = airframes[k];
    if (k === 9 || k === 33) c.rotate(t * 0.31);
    const size =
      k === 9
        ? (b.r || 16) / 17
        : k === 12 && b.r < 10
          ? 0.51
          : k === 1 && b.r > 5
            ? 1.35
            : k === 5 && b.r < 7
              ? 0.76
              : 1;
    c.scale(size, size);
    if (frame) {
      const [h, w, , , hot, jets] = frame;
      const motor = stamp("exhaust" + hot, 10, 36, (s) => exhaust(s, hot), 2);
      const thrust = 0.77 + 0.12 * sin(t * 2.7 + b.x * 0.1);
      if (jets === 1) put(c, motor, 0, h * 0.66 + 1, w / 3.7, thrust);
      else
        for (let j of [-1, 1])
          put(c, motor, j * w * 0.85, h * 0.66 + 0.2, 0.66, thrust + 0.1 * j);
      if (evo) {
        const col = color(k);
        for (let j of [-1, 1]) line(c, j * w * 1.35, 5, j * w * 1.67, 19, col + "ce", 1);
        flare(c, 0, h * 0.66 + 1, 8, col, 0.32);
      }
    } else if (evo && k < 8) {
      halo(c, 0, -2, 10, color(k), 1.75, 0.33);
      for (let j of [-1, 1]) line(c, j * 4, 0, j * 7, 11, color(k) + "bf", 0.84);
    }
    put(c, shotImage(k));
    c.restore();
  }
  function volley(c, g, me) {
    const tier = [];
    for (const p of g.players) tier[p.s] = [power(p) === 10, support(p) === 10];
    for (const b of g.shots) {
      const own = b.o === me;
      if (!traced(b) || (!own && g.shots.length > 105)) continue;
      c.globalAlpha = own ? 0.92 : 0.22;
      ribbon(c, b);
    }
    for (const own of [false, true])
      for (const b of g.shots) {
        if ((b.o === me) !== own) continue;
        c.globalAlpha = own ? 0.9 : 0.34;
        shot(c, b, b.a, own && tier[b.o]?.[+(b.k >= 16)]);
      }
    c.globalAlpha = 1;
  }
  // Friendly rounds use pointed heads. Threats always keep a dark ring
  // and a white-hot circular core over the other light layers.
  function hazard(c, b) {
    const col = "#ff1fa2",
      r = b.r;
    const img = stamp(
      "hazard" + b.k,
      15,
      15,
      (s) => {
        halo(s, 0, 0, r + 8, col);
        dot(s, 0, 0, r + 4.5, "#10001a");
        dot(s, 0, 0, r + 3, "#ffeefa");
        dot(s, 0, 0, r + 1.98, col);
        dot(s, 0, 0, r + 0.52, b.k === 2 ? "#1c95de" : b.k === 1 ? "#ffc62d" : "#ff80cc");
        dot(s, 0, 0, r * 0.8, b.k === 2 ? "#cbfcff" : "#fff4b2");
        dot(s, -0.55, -0.82, r * 0.56, paper);
        arc(s, r + 1.02, 3.48, 4.95, "#ffffffcf", 1.06);
      },
      2,
    );
    line(c, b.x - b.vx * 2.35, b.y - b.vy * 2.35, b.x, b.y, col + "85", r * 0.84);
    put(c, img, b.x, b.y);
  }
  function laser(c, z, t) {
    const x = z.x;
    if (z.a < 0) return;
    if (z.w !== undefined || z.y > 0) {
      const y = z.y || 0,
        tx = x + sin(z.w || 0) * 900,
        ty = y + cos(z.w || 0) * 900;
      if (z.a <= 55) {
        line(c, x, y, tx, ty, "#ff3454aa", 2.4);
        line(c, x, y, tx, ty, paper, 0.8);
      } else {
        line(c, x, y, tx, ty, "#ff1546aa", 30);
        line(c, x, y, tx, ty, "#ff9d81", 18);
        line(c, x, y, tx, ty, paper, 7);
      }
      return;
    }
    if (z.a <= 55) {
      c.save();
      c.lineDashOffset = -t * 1.5;
      c.setLineDash([9, 7]);
      for (const j of [-16, 16]) line(c, x + j, 0, x + j, 720, "#ff785dcd", 1.3);
      c.restore();
      line(c, x, 0, x, 720, "#ff3454cc", 3);
      line(c, x, 0, x, 720, paper, 1);
      txt(c, "!", x, 500, 22, "#ff3939", "center");
    } else {
      const g = ramp(
        c,
        x - 23,
        0,
        x + 23,
        0,
        "#ff123400",
        "#ff1546db",
        "#ff9d81",
        paper,
        "#ff9d81",
        "#ff1546db",
        "#ff123400",
      );
      rect(c, x - 23, 0, 46, 720, g);
      rect(c, x - 4, 0, 8, 720, paper);
      for (let i of [-1, 1]) line(c, x + 16 * i, 0, x + 16 * i, 720, "#f73d5c", 1.65);
    }
  }
  function discharge(c, f, t) {
    const { x, y, x2, y2 } = f,
      dx = x2 - x,
      dy = y2 - y,
      d = hypot(dx, dy);
    if (d < 1) return;
    const col = f.c,
      beam = f.k === "beam",
      u = f.a / f.d;
    const phase = reduceMotion ? 0 : t * 0.22 + f.i;
    const sway = sin(phase) * Math.min(53, d * 0.14);
    c.save();
    c.translate(x, y);
    c.rotate(atan2(dy, dx));
    c.lineCap = "round";
    c.lineJoin = "round";
    c.globalAlpha *= 0.97 - 0.45 * u;
    const path = new Path2D();
    path.moveTo(0, 0);
    if (beam) path.bezierCurveTo(d * 0.33, sway, d * 0.76, -sway, d, 0);
    else {
      const count = Math.max(5, Math.min(28, round(d / 14)));
      const clock = reduceMotion ? 0 : floor(t / 3);
      for (let j = 1; j < count; j++) {
        let v = j / count;
        const off = (sin(68.93 * j + f.i + clock) * 8 + cos(j * 3.61) * 5) * sin(PI * v);
        path.lineTo(d * v, off);
        if (j % 5 === 1) {
          const sign = off >= 0 ? 1 : -1;
          path.lineTo(d * v + 6, off + sign * 9);
          path.lineTo(d * v + 18, off + sign * 13);
          path.moveTo(d * v, off);
        }
      }
      path.lineTo(d, 0);
    }
    for (const [width, shade] of [
      [beam ? 16 : 11, col + "25"],
      [beam ? 8 : 5, col + "78"],
      [beam ? 4.5 : 3, col],
      [beam ? 1.9 : 1.3, paper],
    ]) {
      c.strokeStyle = shade;
      c.lineWidth = width;
      c.stroke(path);
    }
    if (beam) {
      for (const sign of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, 0);
        const ripple = sin(phase * 1.4) * 12 * sign;
        c.bezierCurveTo(d * 0.33, sway + ripple, d * 0.76, -sway + ripple, d, 0);
        c.lineWidth = 0.95;
        c.strokeStyle = col + "e8";
        c.stroke();
      }
    }
    c.restore();
    flare(c, x2, y2, beam ? 19 : 12, col, 0.71);
  }
  function collision(c, f, t) {
    const { x, y, r } = f,
      u = clamp(f.a / f.d, 0, 1),
      v = Math.sqrt(u),
      heat = 1 - u;
    const col = f.c === "#fff" ? "#fff9df" : f.c;
    c.save();
    c.globalAlpha *= heat;
    if (f.k === "say") return c.restore();
    if (f.k === "ghost") {
      c.globalAlpha *= 0.4;
      craft(c, r, x, y, 58, (f.x2 || 0) / 100);
      return c.restore();
    }
    if (f.k === "slash") {
      line(c, x * 2 - f.x2, y * 2 - f.y2, f.x2, f.y2, col, 9 * heat);
      line(c, x * 2 - f.x2, y * 2 - f.y2, f.x2, f.y2, paper, 3 * heat);
      return c.restore();
    }
    if (f.k === "beam" || f.k === "arc") {
      discharge(c, f, t);
      c.restore();
      return;
    }
    const big = f.k === "pop",
      wave = f.k === "pulse" || f.k === "ring";
    if (wave) {
      const size = r * u;
      if (size > 0.5) {
        const width = Math.min(10, r * 0.12);
        dot(c, x, y, size, col + "19");
        dot(c, x, y, size, col + "87", width);
        dot(c, x, y, size + 1.4, paper, 1.22);
        c.save();
        c.translate(x, y);
        for (let j = 0; j < 8; j++) {
          c.rotate(PI * 0.25);
          arc(c, size * 0.87, 0, 0.17 + 0.39 * heat, col + "c4", 1.5);
        }
        c.restore();
      }
      if (r >= 28 && u < 0.65) flare(c, x, y, Math.min(68, r * 0.82) * heat, col, 0.43);
      c.restore();
      return;
    }
    const ember = stamp(
      "ember",
      27,
      27,
      (s) => {
        const fog = stops(s.createRadialGradient(0, 0, 0, 0, 0, 26), [
          "#fffde5",
          "#ffec92",
          "#ff9825",
          "#ff450da8",
          "#dd1f0600",
        ]);
        rect(s, -27, -27, 54, 54, fog);
      },
      2,
    );
    if (big) {
      const smoke = stamp(
        "ash",
        27,
        27,
        (s) => {
          const fog = stops(s.createRadialGradient(-3, 0, 0, 0, 0, 26), [
            "#321e33f8",
            "#34233bd9",
            "#1c193593",
            "#17233a00",
          ]);
          rect(s, -27, -27, 54, 54, fog);
        },
        2,
      );
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4 + f.i;
        put(
          c,
          smoke,
          x + r * cos(a) * v * 0.68,
          y + r * sin(a) * v * 0.69 - u * 15,
          (r * (0.32 + u * 0.33)) / 26,
        );
      }
      halo(c, x, y, r * 1.85, "#ff631c", 0.88, 0.8);
      dot(c, x, y, r * (0.18 + v * 1.1), "#ffb446a6", Math.max(1, 3 * heat));
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4 + f.i,
          dist = r * v * (0.68 + 0.21 * sin(j * 55));
        const s = (r * (0.26 + 0.26 * heat + 0.11 * sin(a))) / 26;
        put(
          c,
          ember,
          x + cos(a) * dist,
          y + sin(a) * dist - 5 * u,
          s,
          s * (1 + 0.28 * sin(a * 3)),
        );
      }
      put(c, ember, x, y, (r * 0.87 * heat) / 26);
    }
    if (!reduceMotion || u > 0.22)
      flare(c, x, y, r * (big ? 1.79 : 1.12) * heat, big ? "#ffcd4c" : col, big ? 0.37 : 0.78);
    for (let j = 0; j < (big ? 16 : 5); j++) {
      const a = f.i * 2.13 + j * 2.39;
      const dist = r * (0.13 + v) * (big ? 1.5 : 1.1) * (1 + 0.35 * sin(j * 43.4));
      const dx = cos(a) * dist,
        dy = sin(a) * dist;
      const px = x + dx,
        py = y + dy + u * u * (big ? 27 : 6);
      const w = big ? 1.35 : 0.8;
      face(
        c,
        [
          px,
          py,
          px - dx * 0.18 + sin(a) * w,
          py - dy * 0.18 - cos(a) * w,
          px - dx * 0.52,
          py - dy * 0.52,
          px - dx * 0.18 - sin(a) * w,
          py - dy * 0.18 + cos(a) * w,
        ],
        j % 3 === 1 ? col : "#fff6b0",
      );
      if (big && j % 4 === 0) {
        line(c, px, py, px + sin(a + u * 8) * 4, py - 3, ink, 3.1);
        dot(c, px, py, 1.25, "#ffba4a");
      }
    }
    c.restore();
  }
  function engine(c, x, y, t, col) {
    const plume = stamp("jet" + col, 14, 34, (s) => exhaust(s, col), 2);
    put(c, plume, x, y, 1.15, 0.86 + (reduceMotion ? 0 : sin(t * 1.33) * 0.12));
    flare(c, x, y + 1, 7, col, 0.69);
  }
  function muzzle(c, p, t) {
    if (!p.fire || p.fire > 2 || reduceMotion) return;
    const col = color(p.l[0]);
    c.save();
    c.globalAlpha *= 0.7;
    for (let j of [-1, 1]) flare(c, p.x + 10 * j, p.y - 18, 9 + 3 * sin(t), col, 1.28);
    c.restore();
  }
  function lance(c, x, y, t) {
    const col = "#54e6ff";
    rect(
      c,
      x - 54,
      0,
      108,
      y,
      ramp(
        c,
        x - 54,
        0,
        x + 54,
        0,
        col + "00",
        "#057bff9c",
        col + "d8",
        paper,
        col + "d8",
        "#057bff9c",
        col + "00",
      ),
    );
    rect(c, x - 7, 0, 14, y, paper);
    for (let j of [-1, 1]) {
      line(c, x + j * 43, 0, x + j * 43, y, col, 1.5);
      for (let i = 0; i < 8; i++) {
        const py = y - ((t * 14 + i * 109) % 800);
        if (py > 0) line(c, x + j * 26, py, x + j * 26, py - 59, "#e4ffffad", 1.9);
      }
    }
    flare(c, x, y - 32, 68, col, 0.58);
  }
  function eclipse(c, t) {
    c.save();
    c.translate(240, 235);
    halo(c, 0, 0, 186, "#973dff");
    c.rotate(-0.38);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.scale(1, 0.31 + i * 0.112);
      for (let j = 0; j < 4; j++) {
        let a = t * (0.049 + i * 0.013) + (j * PI) / 2;
        arc(c, 95 + i * 39, a, a + 1.46, i === 1 ? "#efcaffaa" : "#b165ffb8", i === 1 ? 4 : 2);
      }
      c.restore();
    }
    dot(c, 0, 0, 47, "#090724");
    dot(c, 0, 0, 48, "#fbc3ff", 2);
    c.scale(1, 0.23);
    arc(c, 117, 0, PI, "#ba56ffbb", 18);
    arc(c, 117, 0, PI, paper, 5);
    c.restore();
  }
  function badge(c, tab, i) {
    const col = arsenal[tab][i][1],
      k = tab * 16 + i;
    c.save();
    c.translate(c.canvas.width / 2, c.canvas.height / 2);
    c.scale(c.canvas.width / 120, c.canvas.height / 74);
    halo(c, 0, 0, 51, col, 0.68, 0.41);
    if (tab === 2) {
      c.save();
      c.rotate(PI / 4);
      for (let j = 0; j < 4; j++) {
        arc(c, 31, 0.1, 1.29, col, 2);
        c.rotate(PI / 2);
      }
      c.restore();
      if (i === 7) {
        c.save();
        c.scale(0.25, 0.25);
        c.translate(-240, -235);
        eclipse(c, 17);
        c.restore();
      } else if (i === 0) {
        flare(c, 0, 0, 41, col, 0.69);
        dot(c, 0, 0, 14, col, 3);
        dot(c, 0, 0, 7, paper);
      } else if (i === 4) {
        for (let j = 0; j < 6; j++) {
          c.rotate(PI / 3);
          line(c, 0, -4, 0, -24, paper, 2.8);
          for (const s of [-1, 1]) line(c, 0, -11, s * 6, -18, col, 2.5);
        }
      } else if (i === 2 || i === 6) {
        for (let j of [-1, 1]) {
          c.save();
          c.scale(j, 1);
          for (let a = 0; a < 3; a++)
            face(
              c,
              [2, 5 + a * 5, 34 - a * 5, -20 + a * 10, 20 - a * 4, 4 + a * 6],
              a === 0 ? paper : col,
              col,
              1.6,
            );
          c.restore();
        }
        face(c, [0, -14, -5, 0, 0, 23, 5, 0], paper, col, 2);
      } else if (i === 5) {
        c.rotate(0.48);
        for (let j of [-1, 0, 1]) {
          put(
            c,
            stamp("comet", 27, 27, (s) => halo(s, 0, 0, 26, col)),
            j * 16,
            6 - j * 6,
            0.52,
          );
          line(c, j * 16, 5 - j * 6, j * 16, -16 - j * 6, col, 4);
        }
      } else if (i === 1) {
        for (let j = 0; j < 3; j++)
          face(
            c,
            [-16, 2 + j * 11, 0, -15 + j * 11, 16, 2 + j * 11, 0, -5 + j * 11],
            j === 0 ? paper : col,
            col,
            1,
          );
      } else {
        c.rotate(0.55);
        crystal(c, col, true);
        flare(c, 0, -14, 18, col);
        line(c, 0, -31, 0, 30, paper, 3);
      }
    } else if (k === 18) drone(c, 0, 0, 27, 0);
    else if (k === 21 || k === 28) field(c, k, 32, 22);
    else if (k === 8 || k === 14 || k === 30) {
      for (const s of k === 14 ? [0] : [-1, 1])
        discharge(
          c,
          {
            x: -36,
            y: 24 + s * 5,
            x2: 33,
            y2: -22 + s * 7,
            i: 2 + s,
            c: col,
            k: k === 14 ? "arc" : "beam",
            a: 0,
            d: 1,
          },
          0,
        );
    } else {
      const many = [0, 2, 3, 7, 10, 11, 15, 17, 22, 25, 31].includes(k);
      const w = k === 9 ? 1.68 : many ? 1.38 : 1.71;
      c.rotate(0.54);
      for (const j of many ? [-1, 1, 0] : [0]) {
        c.save();
        c.translate(j * 21, Math.abs(j) * 8);
        const s = j ? w * 0.79 : w;
        c.scale(s, s);
        if (k === 1 || k === 6) c.scale(1.4, 0.66);
        shot(
          c,
          {
            k,
            x: 0,
            y: k === 9 ? 0 : -4,
            vx: j * 0.13,
            vy: -1,
            r: k === 9 ? 17 : k === 5 ? 9 : k === 12 ? 13 : 4,
          },
          5,
        );
        c.restore();
      }
    }
    c.restore();
  }
  return {
    pod,
    pickup,
    volley,
    collision,
    engine,
    muzzle,
    lance,
    eclipse,
    drone,
    hazard,
    laser,
    reconnect,
    badge,
    // Shared with the WebGL renderer in stagecraft.js.
    traced,
    track,
    airframe: (k) => airframes[k],
    image: shotImage,
    podImage,
    droneImage,
    wingmanImage,
    supplyImage,
  };
})();
