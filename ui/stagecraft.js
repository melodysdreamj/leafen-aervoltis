"use strict";
// WebGL2 renderer for the flight field and the firing range. It only reads the
// game state. Everything it remembers is keyed by the ids the simulation hands
// out, because guests receive a new state object with every snapshot.
const stagecraft = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    coarse = matchMedia("(pointer: coarse)").matches;
  const TAU = PI * 2,
    rnd = Math.random,
    span = (a, b) => a + (b - a) * rnd(),
    ease = (x) => x * x * (3 - 2 * x),
    unit = (x) => clamp(x, 0, 1);
  const inks = new Map();
  // Linear light from a CSS hex colour.
  function ink(hex) {
    let v = inks.get(hex);
    if (!v) {
      const s = hex.length < 7 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
      v = [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);
      inks.set(hex, v);
    }
    return v;
  }

  // ---------------------------------------------------------------- stages
  // sun: direction to the light. liquid: kind, wave size, sheen, swell.
  // mask: how relief() finds the liquid. glow: emission, threshold, flicker, dimming.
  // cloud: cover, opacity, size, pace. grade: saturation, contrast, vignette.
  const scenes = [
    {
      sun: [-0.45, -0.6, 0.66],
      key: [1.02, 0.95, 0.82],
      amb: [0.2, 0.29, 0.42],
      liquid: [1, 150, 1.25, 1.1],
      deep: [0, 0.13, 0.27],
      mask: [1, 0.38, 0.62, 0.8],
      glow: [0, 1, 0, 0.4],
      cloud: [0.5, 0.52, 430, 1.42],
      lit: [0.328, 0.361, 0.399],
      dark: [0.16, 0.27, 0.46],
      haze: [0.048, 0.12, 0.2, 0.07],
      rim: [0.5, 0.75, 1],
      sky: { kind: 0, n: 34, wind: [0.4, 9, 0, 0.1], grain: [0.45, 14, 0, 0.6], ink: [1, 1, 1] },
      grade: [1.1, 0.22, 0.5, 0],
      lift: [0, 0.008, 0.02],
      gain: [0.84, 1.06, 1.04],
      exposure: 1.02,
    },
    {
      sun: [-0.55, -0.5, 0.62],
      key: [1.12, 0.8, 0.55],
      amb: [0.2, 0.17, 0.26],
      liquid: [0, 100, 0, 0],
      mask: [0, 0, 0, 0],
      glow: [1.6, 0.62, 0.3, 0.23],
      cloud: [0.42, 0.2, 380, 1.5],
      lit: [0.405, 0.234, 0.117],
      dark: [0.3, 0.14, 0.09],
      haze: [0.168, 0.08, 0.04, 0.08],
      rim: [1, 0.66, 0.4],
      sky: {
        kind: 0,
        n: 130,
        wind: [2.8, 7, 0, 0.2],
        grain: [0.5, 11, 0, 0.7],
        ink: [1, 0.68, 0.36],
      },
      grade: [0.86, 0.26, 0.52, 0],
      lift: [0.012, 0.002, 0.02],
      gain: [0.98, 0.97, 1],
      exposure: 0.9,
      lean: 0.05,
    },
    {
      sun: [-0.4, -0.45, 0.8],
      key: [0.3, 0.34, 0.6],
      amb: [0.24, 0.22, 0.42],
      liquid: [1, 120, 0.7, 0.8],
      deep: [0.004, 0.012, 0.05],
      mask: [1, 0.4, 0.62, 0.85],
      lane: [0.33, 0.69],
      cut: 0.2,
      glow: [2.6, 0.3, 0.5, 0.42],
      cloud: [0.46, 0.26, 360, 1.5],
      lit: [0.288, 0.176, 0.496],
      dark: [0.05, 0.05, 0.16],
      haze: [0.036, 0.016, 0.08, 0.1],
      rim: [0.9, 0.4, 1],
      sky: {
        kind: 0,
        n: 260,
        wind: [-1, 17, 0, 0.17],
        grain: [0.42, 13, 0, 0.75],
        ink: [0.55, 0.8, 1],
      },
      grade: [1.16, 0.2, 0.46, 0],
      lift: [0.008, 0, 0.026],
      gain: [1, 0.98, 1.05],
      exposure: 1.05,
      lean: 0.07,
    },
    {
      sun: [-0.5, -0.5, 0.7],
      key: [0.72, 0.84, 1],
      amb: [0.2, 0.29, 0.4],
      liquid: [1, 135, 0.9, 0.7],
      deep: [0.002, 0.03, 0.05],
      mask: [1, 0.55, 0.78, 0.5],
      cut: 0.26,
      glow: [1.4, 0.55, 0.2, 0.2],
      cloud: [0.52, 0.34, 400, 1.5],
      lit: [0.264, 0.328, 0.38],
      dark: [0.16, 0.3, 0.42],
      haze: [0.08, 0.152, 0.2, 0.09],
      rim: [0.6, 0.9, 1],
      sky: {
        kind: 1,
        n: 240,
        wind: [-0.8, 2.9, 13, 0.5],
        grain: [1.7, 0, 0, 0.7],
        ink: [0.85, 0.95, 1],
      },
      grade: [1.02, 0.24, 0.5, 0],
      lift: [0, 0.008, 0.02],
      gain: [0.97, 1, 1.05],
      exposure: 0.94,
      lean: 0.045,
    },
    {
      sun: [-0.35, -0.55, 0.76],
      key: [0.52, 0.42, 0.42],
      amb: [0.21, 0.16, 0.22],
      liquid: [2, 150, 0, 0],
      mask: [2, 0.3, 0.62, 0],
      glow: [2.4, 0.5, 0.3, 0.42],
      cloud: [0.5, 0.42, 380, 1.55],
      lit: [0.24, 0.096, 0.056],
      dark: [0.03, 0.022, 0.03],
      haze: [0.088, 0.02, 0.008, 0.1],
      rim: [1, 0.45, 0.2],
      sky: {
        kind: 3,
        n: 190,
        wind: [0.7, 0.8, 22, 1.5],
        grain: [2.1, 0, 0, 0.75],
        ink: [1, 0.36, 0.07],
      },
      grade: [1.08, 0.26, 0.52, 0],
      lift: [0.014, 0, 0.012],
      gain: [1.04, 0.98, 0.95],
      exposure: 1.02,
      lean: 0.04,
    },
    {
      sun: [-0.5, -0.55, 0.67],
      key: [0.98, 0.98, 0.72],
      amb: [0.13, 0.22, 0.24],
      liquid: [1, 105, 1.1, 0.9],
      deep: [0, 0.035, 0.045],
      mask: [1, 0.5, 0.75, 0.55],
      glow: [0, 1, 0, 0.27],
      cloud: [0.47, 0.3, 390, 1.5],
      lit: [0.264, 0.34, 0.28],
      dark: [0.1, 0.23, 0.2],
      haze: [0.04, 0.104, 0.08, 0.08],
      rim: [0.7, 1, 0.7],
      sky: {
        kind: 3,
        n: 70,
        wind: [0.6, 1.9, 24, 0.55],
        grain: [1.7, 0, 0, 0.7],
        ink: [0.8, 1, 0.35],
      },
      grade: [1.03, 0.26, 0.54, 0],
      lift: [0, 0.008, 0.014],
      gain: [1.01, 1, 0.95],
      exposure: 0.98,
      lean: 0.045,
    },
    {
      sun: [-0.4, -0.5, 0.77],
      key: [0.56, 0.66, 0.84],
      amb: [0.22, 0.28, 0.4],
      liquid: [1, 170, 0.8, 2.6],
      deep: [0.003, 0.02, 0.06],
      mask: [1, 0.45, 0.7, 0.85],
      cut: 0.4,
      glow: [0, 1, 0, 0.36],
      cloud: [0.55, 0.34, 460, 1.6],
      lit: [0.168, 0.202, 0.252],
      dark: [0.05, 0.08, 0.14],
      haze: [0.04, 0.068, 0.108, 0.12],
      rim: [0.6, 0.8, 1],
      storm: true,
      sky: {
        kind: 0,
        n: 380,
        wind: [-4.4, 20, 0, 0.24],
        grain: [0.5, 19, 0, 0.75],
        ink: [0.7, 0.85, 1],
      },
      grade: [0.98, 0.24, 0.56, 0],
      lift: [0, 0.006, 0.018],
      gain: [0.97, 1, 1.05],
      exposure: 1.04,
    },
    {
      sun: [-0.55, -0.5, 0.66],
      key: [0.74, 0.6, 0.72],
      amb: [0.21, 0.2, 0.36],
      liquid: [1, 100, 1, 0.6],
      deep: [0.004, 0.022, 0.07],
      mask: [1, 0.42, 0.66, 0.8],
      lane: [0.39, 0.56],
      cut: 0.4,
      glow: [2.1, 0.5, 0.35, 0.21],
      cloud: [0.44, 0.24, 380, 1.5],
      lit: [0.357, 0.252, 0.328],
      dark: [0.18, 0.13, 0.3],
      haze: [0.12, 0.064, 0.136, 0.09],
      rim: [1, 0.65, 0.9],
      sky: {
        kind: 2,
        n: 120,
        wind: [-1.7, 3.1, 16, 0.6],
        grain: [3, 0, 1, 0.6],
        ink: [0.75, 0.62, 0.72],
      },
      grade: [1, 0.24, 0.52, 0],
      lift: [0.008, 0.002, 0.022],
      gain: [1, 0.97, 1.03],
      exposure: 0.94,
      lean: 0.05,
    },
    {
      sun: [-0.6, -0.45, 0.62],
      key: [1.05, 0.72, 0.5],
      amb: [0.28, 0.2, 0.34],
      liquid: [0, 100, 0, 0],
      mask: [0, 0, 0, 0],
      glow: [1.7, 0.34, 0.45, 0.23],
      cloud: [0, 0, 400, 1.4],
      lit: [1, 0.62, 0.42],
      dark: [0.2, 0.1, 0.24],
      haze: [0.168, 0.064, 0.096, 0.12],
      rim: [1, 0.6, 0.45],
      pace: [0.42, 1],
      cast: [0, 0.8],
      sky: {
        kind: 3,
        n: 60,
        wind: [0.4, 5, 10, 0.4],
        grain: [1.3, 0, 0, 0.7],
        ink: [1, 0.7, 0.35],
      },
      grade: [1.08, 0.24, 0.52, 0],
      lift: [0.016, 0, 0.024],
      gain: [1.05, 0.97, 0.98],
      exposure: 0.98,
      lean: 0.05,
    },
    {
      sun: [-0.55, -0.5, 0.66],
      key: [1.05, 1, 0.92],
      amb: [0.13, 0.17, 0.3],
      liquid: [0, 100, 0, 0],
      mask: [0, 0, 0, 0],
      glow: [1.5, 0.5, 0.35, 0.26],
      cloud: [0, 0, 400, 1.4],
      lit: [0.7, 0.8, 1],
      dark: [0.02, 0.03, 0.08],
      haze: [0.008, 0.02, 0.064, 0.1],
      rim: [0.55, 0.75, 1],
      pace: [0.24, 1],
      cast: [0, 0.6],
      farDim: 0.62,
      sky: {
        kind: 1,
        n: 110,
        wind: [0, 3.4, 0, 0.5],
        grain: [0.75, 0, 0, 0.8],
        ink: [0.8, 0.9, 1],
      },
      grade: [1.02, 0.28, 0.58, 0],
      lift: [0, 0.002, 0.02],
      gain: [1, 0.99, 1.02],
      exposure: 1,
      lean: 0.06,
    },
  ];
  const bay = {
    sun: [-0.4, -0.5, 0.77],
    key: [0.9, 0.95, 1.05],
    amb: [0.3, 0.36, 0.5],
    rim: [0.5, 0.8, 1],
    grade: [1.08, 0.24, 0.42, 0],
    lift: [0, 0.004, 0.016],
    gain: [1, 1, 1.02],
    exposure: 1.05,
  };

  // Exhaust openings, in widths of the hull from its centre: x, y, size.
  const jetsOf = {
    ship0: [0.118, 0.37, 0.115],
    ship1: [0.112, 0.4, 0.085],
    ship2: [0.226, 0.35, 0.1],
    ship3: [0.242, 0.35, 0.085],
    foe0: [0.1, -0.31, 0.09],
    foe1: [0.175, -0.33, 0.08],
    foe2: [0.14, -0.31, 0.08],
    foe3: [0.09, -0.27, 0.07],
  };
  // Fighters are small and fast: each gets its own lift in value and a line of light.
  const lifts = [1.5, 1.45, 1.35, 1.35],
    edges = [
      [0.8, 0.95, 1.1],
      [0.95, 0.62, 1],
      [1, 0.9, 0.45],
      [1, 0.62, 0.42],
    ],
    siteEdge = [1, 0.74, 0.42];
  const foeFlame = ["#ff8a2c", "#c86bff", "#ffc04a", "#ff5a3c"];
  // Light behind the newer machines, so each kind reads at a glance.
  const kin = {
    10: "#ffb04a",
    11: "#ff4a3c",
    12: "#6fe0ff",
    13: "#ff4fd0",
    14: "#8e7bff",
    15: "#4fa8ff",
    16: "#ffa23c",
    17: "#ff3c6a",
    18: "#3cffd0",
    19: "#ffa23c",
  };

  // ---------------------------------------------------------------- GL plumbing
  let gl = null,
    canvas = null,
    lost = false,
    broken = false,
    programs = {},
    textures = {},
    targets = null,
    batches = null,
    empty = null;
  const units = {
    uNoise: 0,
    uLight: 1,
    uShade: 2,
    uArt: 3,
    uRelief: 4,
    uNear: 5,
    uNearRelief: 6,
    uSeam: 7,
    uHull: 8,
    uHullRelief: 9,
    uStamp: 10,
    uScene: 11,
    uBloom: 12,
    uBend: 13,
    uSrc: 14,
  };
  function link() {
    programs = {};
    const parts = new Map();
    const compile = (type, text) => {
      const key = type + text;
      if (!parts.has(key)) {
        const s = gl.createShader(type);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        parts.set(key, s);
      }
      return parts.get(key);
    };
    for (const [name, [v, f]] of Object.entries(shaders)) {
      const id = gl.createProgram(),
        a = compile(gl.VERTEX_SHADER, v),
        b = compile(gl.FRAGMENT_SHADER, f);
      gl.attachShader(id, a);
      gl.attachShader(id, b);
      gl.linkProgram(id);
      programs[name] = { id, a, b, at: null };
    }
  }
  // Touches every program once while the title is up, one at a time and only
  // when the driver has finished with it, so nothing compiles in mid-flight.
  function warm() {
    const own = gl,
      ext = gl.getExtension("KHR_parallel_shader_compile"),
      names = Object.keys(programs);
    let tries = 0;
    const next = () => {
      if (gl !== own || lost || broken || !names.length) return;
      const id = programs[names[0]].id;
      if (!ext || gl.getProgramParameter(id, ext.COMPLETION_STATUS_KHR) || ++tries > 200)
        try {
          use(names.shift());
        } catch (e) {
          return fault(e);
        }
      setTimeout(next, 40);
    };
    setTimeout(next, 500);
  }
  // Status is read on first use only, so drivers can compile in parallel.
  function use(name) {
    const p = programs[name];
    if (!p.at) {
      if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) {
        const log =
          gl.getShaderInfoLog(p.a) || gl.getShaderInfoLog(p.b) || gl.getProgramInfoLog(p.id);
        if (!gl.isContextLost()) {
          broken = true;
          throw Error("shader " + name + ": " + log);
        }
        throw Error("context lost");
      }
      gl.useProgram(p.id);
      p.at = {};
      const n = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const u = gl.getActiveUniform(p.id, i);
        const at = gl.getUniformLocation(p.id, u.name);
        p.at[u.name] = at;
        if (u.name in units) gl.uniform1i(at, units[u.name]);
      }
    } else gl.useProgram(p.id);
    return p.at;
  }
  function give(at, values) {
    for (const k in values) {
      const u = at[k];
      if (!u) continue;
      const v = values[k];
      if (typeof v === "number") gl.uniform1f(u, v);
      else if (v.length === 2) gl.uniform2f(u, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(u, v[0], v[1], v[2]);
      else gl.uniform4f(u, v[0], v[1], v[2], v[3]);
    }
  }
  function bind(slot, tex) {
    gl.activeTexture(gl.TEXTURE0 + units[slot]);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  }
  function texture(w, h, inner, opts = {}) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, t);
    const wrap = opts.wrap || gl.CLAMP_TO_EDGE,
      mag = opts.nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      opts.mips ? gl.LINEAR_MIPMAP_LINEAR : mag,
    );
    gl.texStorage2D(
      gl.TEXTURE_2D,
      opts.mips ? 1 + floor(Math.log2(Math.max(w, h))) : 1,
      inner,
      w,
      h,
    );
    return t;
  }
  function target(w, h, inner, opts) {
    const tex = texture(w, h, inner, opts),
      fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  function draw(t) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
  }
  function fill() {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function add() {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // A growing list of instances (or strip vertices) with its own buffer.
  function batch(sizes, strip = false) {
    const stride = sizes.reduce((a, b) => a + b),
      vao = gl.createVertexArray(),
      vbo = gl.createBuffer();
    let data = new Float32Array(stride * 256),
      room = 0;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    let off = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off);
      if (!strip) gl.vertexAttribDivisor(i, 1);
      off += n * 4;
    });
    const b = {
      n: 0,
      push(...v) {
        const o = b.n * stride;
        if (o + stride > data.length) {
          const more = new Float32Array(data.length * 2);
          more.set(data);
          data = more;
        }
        for (let i = 0; i < stride; i++) data[o + i] = v[i];
        b.n++;
      },
      flush() {
        if (!b.n) return;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        if (room < data.length) {
          room = data.length;
          gl.bufferData(gl.ARRAY_BUFFER, room * 4, gl.DYNAMIC_DRAW);
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, b.n * stride);
        if (strip) gl.drawArrays(gl.TRIANGLE_STRIP, 0, b.n);
        else gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n);
      },
    };
    return b;
  }

  // ---------------------------------------------------------------- pictures
  function noiseTexture() {
    const S = 256,
      px = new Uint8Array(S * S * 4),
      field = (seed, oct, base) => {
        const out = new Float32Array(S * S);
        let amp = 1,
          total = 0;
        for (let o = 0, f = base; o < oct; o++, f *= 2, amp *= 0.52) {
          const g = new Float32Array(f * f * 2);
          for (let i = 0; i < f * f; i++) {
            const a = ((Math.sin(i * 12.9898 + seed * 78.233 + o * 37.7) * 43758.5453) % 1) * TAU;
            g[i * 2] = cos(a);
            g[i * 2 + 1] = sin(a);
          }
          total += amp;
          const k = f / S;
          for (let y = 0; y < S; y++)
            for (let x = 0; x < S; x++) {
              const u = x * k,
                v = y * k,
                i = floor(u),
                j = floor(v),
                s = u - i,
                t = v - j,
                a = s * s * s * (s * (s * 6 - 15) + 10),
                b = t * t * t * (t * (t * 6 - 15) + 10);
              const d = (m, n) => {
                const q = ((j + n) % f) * f + ((i + m) % f);
                return g[q * 2] * (s - m) + g[q * 2 + 1] * (t - n);
              };
              const p = d(0, 0) * (1 - a) + d(1, 0) * a,
                q = d(0, 1) * (1 - a) + d(1, 1) * a;
              out[y * S + x] += (p * (1 - b) + q * b) * amp;
            }
        }
        let lo = 1e9,
          hi = -1e9;
        for (const v of out) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
        for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
        return out;
      };
    const a = field(1, 5, 4),
      b = field(2, 5, 4),
      pts = Array.from({ length: 70 }, (_, i) => [
        ((Math.sin(i * 91.7) * 9301.7) % 1) * S,
        ((Math.sin(i * 47.3 + 5) * 7919.3) % 1) * S,
      ]).map(([x, y]) => [(x + S) % S, (y + S) % S]);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        let d = 1e9;
        for (const [u, v] of pts) {
          const dx = Math.min(Math.abs(x - u), S - Math.abs(x - u)),
            dy = Math.min(Math.abs(y - v), S - Math.abs(y - v)),
            q = dx * dx + dy * dy;
          if (q < d) d = q;
        }
        px[i * 4] = a[i] * 255;
        px[i * 4 + 1] = b[i] * 255;
        px[i * 4 + 2] = 255 * Math.min(1, Math.sqrt(d) / 34);
        px[i * 4 + 3] = rnd() * 256;
      }
    const t = texture(S, S, gl.RGBA8, { wrap: gl.REPEAT });
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return t;
  }
  // Uploads a picture, multiplies in linear light and derives its relief.
  function adopt(img, alpha, mode, scene = {}) {
    const w = img.width,
      h = img.height;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const raw = texture(w, h, gl.SRGB8_ALPHA8, { mips: !alpha, nearest: alpha });
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
    let tex = raw;
    if (alpha) {
      const t = target(w, h, gl.SRGB8_ALPHA8, { mips: true });
      bind("uSrc", raw);
      draw(t);
      gl.disable(gl.BLEND);
      give(use("soak"), { uFlip: 1 });
      fill();
      gl.deleteFramebuffer(t.fbo);
      gl.deleteTexture(raw);
      tex = t.tex;
      gl.activeTexture(gl.TEXTURE15);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    }
    gl.generateMipmap(gl.TEXTURE_2D);
    const r = target(w, h, gl.RGBA8, { mips: true });
    bind("uSrc", tex);
    draw(r);
    gl.disable(gl.BLEND);
    give(use("relief"), {
      uFlip: 1,
      uTexel: [1 / w, 1 / h],
      uMode: mode,
      uKind: scene.mask || [0, 0, 0, 0],
      uLane: scene.lane || [-1, 2],
      uCut: scene.cut || 9,
      uReach: mode ? 1 : 1.45,
    });
    fill();
    gl.deleteFramebuffer(r.fbo);
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, r.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    return { tex, relief: r.tex, w, h };
  }
  let place = { map: -1, asked: -1, since: 0 };
  function dropPlace() {
    for (const k of ["art", "near"])
      if (place[k]) {
        gl.deleteTexture(place[k].tex);
        gl.deleteTexture(place[k].relief);
      }
    if (place.seam) gl.deleteTexture(place.seam);
  }
  function prepare(map) {
    if (!gl || lost || broken || place.asked === map) return;
    place.asked = map;
    const two = map > 7,
      own = gl;
    // A stage picture that never arrives is replaced by plain water.
    Promise.all([
      gallery.bitmap("stage-" + map).catch(() => gallery.blank()),
      two ? gallery.bitmap("near-" + map).catch(() => null) : null,
    ]).then(
      ([a, b]) => {
        if (place.asked !== map || lost || gl !== own) return;
        try {
          const next = { map, asked: map, since: -1 };
          next.art = adopt(a, false, 1, scenes[map]);
          if (b) next.near = adopt(b, true, 2);
          const rows = new Uint8Array(768 * 8);
          rows.set(gallery.cut("stage-" + map), 0);
          if (b) rows.set(gallery.cut("near-" + map), 768 * 4);
          next.seam = texture(768, 8, gl.R8, { nearest: true });
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 768, 8, gl.RED, gl.UNSIGNED_BYTE, rows);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
          dropPlace();
          place = next;
          for (const n of ["stage-", "near-"]) gallery.release(n + map);
        } catch (e) {
          fault(e);
        }
      },
      fault,
    );
  }
  // Stamps are drawn once by ordnance.js and packed on shelves here.
  const SHEET = 2048;
  let stamps = new Map(),
    shelf = { x: 6, y: 6, h: 0 },
    dirty = false;
  function stamp(key, make) {
    let s = stamps.get(key);
    if (s) return s;
    const { sheet, rx, ry } = make(),
      w = sheet.width,
      h = sheet.height;
    if (shelf.x + w + 6 > SHEET) {
      shelf.x = 6;
      shelf.y += shelf.h + 6;
      shelf.h = 0;
    }
    if (shelf.y + h + 6 > SHEET) {
      stamps.clear();
      shelf = { x: 6, y: 6, h: 0 };
    }
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_2D, textures.stamps);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, shelf.x, shelf.y, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    s = [shelf.x / SHEET, shelf.y / SHEET, w / SHEET, h / SHEET, rx, ry];
    shelf.x += w + 6;
    shelf.h = Math.max(shelf.h, h);
    stamps.set(key, s);
    dirty = true;
    return s;
  }

  // ---------------------------------------------------------------- set-up
  let half = 0;
  function build() {
    if (!gl.getExtension("EXT_color_buffer_float")) {
      if (!gl.getExtension("EXT_color_buffer_half_float")) throw Error("no float targets");
    }
    gl.getExtension("OES_texture_float_linear");
    gl.getExtension("OES_texture_half_float_linear");
    half = gl.RGBA16F;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    link();
    empty = gl.createVertexArray();
    textures = { noise: noiseTexture() };
    textures.stamps = texture(SHEET, SHEET, gl.RGBA8, { mips: true });
    stamps = new Map();
    shelf = { x: 6, y: 6, h: 0 };
    targets = null;
    place = { map: -1, asked: -1, since: 0 };
    const quad = [4, 4, 4, 4, 4],
      glow = [4, 4, 4, 4];
    batches = {
      shade: batch(quad),
      ground: batch(quad),
      siteAura: batch(quad),
      aura: batch(quad),
      air: batch(quad),
      cap: batch(quad),
      crew: batch(quad),
      shots: batch(quad),
      kit: batch(quad),
      supply: batch(quad),
      under: batch(glow),
      core: batch(glow),
      flames: batch(glow),
      jets: batch(glow),
      over: batch(glow),
      nova: batch(glow),
      eyes: batch(glow),
      lamps: batch(glow),
      bends: batch(glow),
      threats: batch(glow),
      beacons: batch(glow),
      sky: batch([4, 4, 2], true),
      arms: batch([4, 4, 2], true),
      trails: batch([4, 4, 2], true),
      bolts: batch([4, 4, 2], true),
    };
    sparks.build();
    warm();
    const own = gl;
    gallery.bitmap("hulls").then(
      (img) => {
        if (gl !== own || lost) return;
        try {
          textures.hulls = adopt(img, true, 0);
        } catch (e) {
          fault(e);
        }
      },
      () => (broken = true),
    );
  }
  function fault(e) {
    if (gl?.isContextLost()) return;
    broken = true;
    console.warn("Field renderer off:", e.message);
  }
  function boot() {
    canvas = document.createElement("canvas");
    canvas.id = "stagegl";
    canvas.width = 960;
    canvas.height = 1440;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      broken = false;
      try {
        build();
        reset();
      } catch (e) {
        fault(e);
      }
    });
    try {
      gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      });
      if (!gl) return;
      build();
      $("arena").prepend(canvas);
    } catch (e) {
      fault(e);
      if (!broken) gl = null;
    }
  }
  function resize(w, h) {
    if (targets && targets.w === w && targets.h === h) return;
    if (targets)
      for (const t of targets.all) {
        gl.deleteFramebuffer(t.fbo);
        gl.deleteTexture(t.tex);
      }
    canvas.width = w;
    canvas.height = h;
    const all = [],
      make = (a, b, f) => {
        const t = target(Math.max(1, a), Math.max(1, b), f);
        all.push(t);
        return t;
      };
    const thin = gl.getExtension("EXT_color_buffer_float") ? gl.R11F_G11F_B10F : gl.RGBA16F;
    targets = { w, h, all, bloom: [] };
    targets.scene = make(w, h, half);
    targets.light = make(192, 288, half);
    targets.shade = make(240, 360, gl.RGBA8);
    targets.bend = make(240, 360, half);
    for (let i = 0, a = w >> 1, b = h >> 1; i < 6 && Math.min(a, b) > 4; i++, a >>= 1, b >>= 1)
      targets.bloom.push(make(a, b, thin));
  }

  // ---------------------------------------------------------------- particles
  const sparks = (() => {
    const MAX = 14000,
      F = 16,
      data = new Float32Array(MAX * F);
    let vao, vbo, head, low, high, wrapped, used;
    return {
      build() {
        vao = gl.createVertexArray();
        vbo = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        for (let i = 0; i < 4; i++) {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16);
          gl.vertexAttribDivisor(i, 1);
        }
        this.clear();
      },
      clear() {
        data.fill(0);
        for (let i = 0; i < MAX; i++) data[i * F + 5] = 1;
        for (let i = 0; i < MAX; i++) data[i * F + 4] = -1e6;
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        head = 0;
        used = 0;
        low = MAX;
        high = 0;
        wrapped = false;
      },
      add(kind, x, y, vx, vy, life, s0, s1, col, power, drag = 0, gravity = 0, delay = 0) {
        const o = head * F;
        data[o] = x;
        data[o + 1] = y;
        data[o + 2] = vx;
        data[o + 3] = vy;
        data[o + 4] = clock + delay;
        data[o + 5] = life;
        data[o + 6] = s0;
        data[o + 7] = s1;
        data[o + 8] = col[0];
        data[o + 9] = col[1];
        data[o + 10] = col[2];
        data[o + 11] = power;
        data[o + 12] = kind;
        data[o + 13] = rnd();
        data[o + 14] = drag;
        data[o + 15] = gravity;
        if (head < low) low = head;
        if (head >= high) high = head + 1;
        if (++head > used) used = head;
        if (head === MAX) {
          head = 0;
          wrapped = true;
        }
      },
      upload() {
        if (high <= low) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        const a = wrapped ? 0 : low,
          b = wrapped ? MAX : high;
        gl.bufferSubData(gl.ARRAY_BUFFER, a * F * 4, data, a * F, (b - a) * F);
        low = MAX;
        high = 0;
        wrapped = false;
      },
      paint(pass, common) {
        if (!used) return;
        give(use("spark"), { ...common, uPass: pass });
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, used);
      },
      count: () => used,
    };
  })();
  const SPARK = 0,
    EMBER = 1,
    SMOKE = 2,
    FIRE = 3,
    PUFF = 4,
    CHUNK = 5,
    GLINT = 6;

  // ---------------------------------------------------------------- memory
  let clock = 0,
    lastT = -1,
    lastMap = -1,
    lastRange = false,
    lastReal = 0,
    dt = 0,
    view = [480, 720],
    shake = [0, 0],
    jolt = 0,
    white = 0,
    hurt = 0,
    frost = 0,
    alarm = 0,
    thunder = 0,
    crowd = 0,
    bossSeen = null,
    finale = null,
    lastHp = -1;
  const seen = new Map(),
    foesSeen = new Map(),
    crew = new Map(),
    ghosts = [],
    shards = [],
    wrecks = new Map();
  function reset() {
    seen.clear();
    foesSeen.clear();
    crew.clear();
    wrecks.clear();
    ghosts.length = shards.length = 0;
    jolt = white = hurt = frost = alarm = thunder = 0;
    bossSeen = finale = null;
    lastHp = -1;
    last = "";
    if (gl && !lost) sparks.clear();
  }

  // ---------------------------------------------------------------- emitters
  const glow = (list, kind, x, y, hw, hh, col, power, u = 0, seed = 0, a = 0, m0 = 0, m1 = 0) =>
    list.push(x, y, a, kind, hw, hh, u, seed, col[0], col[1], col[2], power, m0, m1, 0, 0);
  const lamp = (x, y, r, col, power) =>
    batches.lamps.push(x, y, 0, 0, r, r, 0, 0, col[0], col[1], col[2], power, 0, 0, 0, 0);
  const bend = (kind, x, y, r, power, u = 0, seed = 0) => {
    if (!calm)
      batches.bends.push(x, y, 0, kind, r, r, u, seed, 0, 0, 0, power, 0, 0, 0, 0);
  };
  function hull(list, tag, x, y, w, a = 0, roll = 0, o = {}) {
    const [sx, sy, sw, sh, ox, oy, base] = artwork.hulls[tag],
      k = w / base,
      [W, H] = artwork.size;
    const c = cos(a),
      s = sin(a),
      dx = ox * k * cos(roll),
      dy = oy * k,
      t = o.tint || [1, 1, 1];
    list.push(
      x + dx * c - dy * s,
      y + dx * s + dy * c,
      a,
      roll,
      (sw * k) / 2,
      (sh * k) / 2,
      // Mip level: shadows ask for a blur, hulls use it for their lit contour.
      (o.blur || 2.6) + Math.log2(base / 330),
      o.seed || 0,
      sx / W,
      sy / H,
      sw / W,
      sh / H,
      t[0],
      t[1],
      t[2],
      o.alpha ?? 1,
      o.flash || 0,
      o.heat || 0,
      o.ice || 0,
      o.melt || 0,
    );
  }
  function decal(list, s, x, y, k, a, col, alpha, body, core, clear = 0) {
    list.push(
      x,
      y,
      a,
      0,
      s[4] * k,
      s[5] * k,
      0,
      0,
      s[0],
      s[1],
      s[2],
      s[3],
      col[0],
      col[1],
      col[2],
      alpha,
      body,
      core,
      clear,
      0,
    );
  }
  function ribbon(list, pts, width, kind, col, power, seed = 0, from = 0, scale = 0) {
    const n = pts.length;
    if (n < 2) return;
    let run = from;
    for (let i = 0; i < n; i++) {
      const p = pts[i],
        a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)];
      const dx = b.x - a.x,
        dy = b.y - a.y,
        d = hypot(dx, dy) || 1;
      if (i) run += scale ? hypot(p.x - a.x, p.y - a.y) * scale : 1 / (n - 1);
      const w = typeof width === "function" ? width(i / (n - 1)) : width,
        nx = (-dy / d) * w,
        ny = (dx / d) * w;
      const L = [p.x + nx, p.y + ny, run, 1, col[0], col[1], col[2], power, kind, seed],
        R = [p.x - nx, p.y - ny, run, -1, col[0], col[1], col[2], power, kind, seed];
      if (!i && list.n) {
        list.push(...list.last);
        list.push(...L);
      }
      list.push(...L);
      list.push(...R);
      list.last = R;
    }
  }
  const WARM = [1, 0.42, 0.1],
    PALE = [1, 0.9, 0.72],
    SOOT = [0.05, 0.045, 0.055],
    ICE = [0.4, 0.8, 1];
  function burst(x, y, r, col = WARM, tinted = false, share = 1) {
    // Fewer sparks per blast once many go off together, and fewer still in one place.
    const thin = clamp(1.25 - crowd * 0.09, 0.35, 1) * (calm ? 0.6 : 1) * share,
      k = Math.sqrt(r / 30);
    crowd++;
    for (let i = 0, n = round((5 + r * 0.2) * thin); i < n; i++) {
      const a = rnd() * TAU,
        v = span(0.2, 1) * r * 0.075;
      sparks.add(
        FIRE,
        x + cos(a) * r * 0.16,
        y + sin(a) * r * 0.16,
        cos(a) * v,
        sin(a) * v - 0.1,
        span(20, 38) * k,
        r * span(0.2, 0.34),
        r * span(0.55, 0.85),
        col,
        tinted ? 1.95 : 0.95,
        0.09,
        0.004,
        rnd() * 3,
      );
    }
    for (let i = 0, n = round((10 + r * 0.55) * thin); i < n; i++) {
      const a = rnd() * TAU,
        v = span(0.35, 1.15) ** 2 * (4.2 + r * 0.085);
      sparks.add(
        SPARK,
        x,
        y,
        cos(a) * v,
        sin(a) * v,
        span(14, 34) * k,
        span(0.7, 1.35),
        0.3,
        rnd() < 0.3 ? PALE : col,
        span(1, 2.4),
        0.075,
        0.035,
      );
    }
    for (let i = 0, n = round((3 + r * 0.14) * thin); i < n; i++) {
      const a = rnd() * TAU,
        v = span(0.3, 2.4);
      sparks.add(
        EMBER,
        x + cos(a) * r * 0.4,
        y + sin(a) * r * 0.4,
        cos(a) * v,
        sin(a) * v,
        span(34, 74),
        span(1.1, 2.1),
        0.4,
        col,
        span(0.8, 1.8),
        0.03,
        0.012,
      );
    }
    for (let i = 0, n = round((2 + r * 0.09) * thin); i < n; i++) {
      const a = rnd() * TAU,
        v = span(0.5, 1) * r * 0.05;
      sparks.add(
        SMOKE,
        x + cos(a) * r * 0.3,
        y + sin(a) * r * 0.3,
        cos(a) * v,
        sin(a) * v + 0.5,
        span(46, 88) * k,
        r * 0.3,
        r * span(0.75, 1.1),
        SOOT,
        0.5,
        0.07,
        0.004,
        span(5, 14),
      );
    }
    if (!tinted && r > 20)
      for (let i = 0, n = round((2 + r * 0.1) * thin); i < n; i++) {
        const a = rnd() * TAU,
          v = span(1.4, 4.6) * k;
        sparks.add(
          CHUNK,
          x,
          y,
          cos(a) * v,
          sin(a) * v,
          span(34, 66),
          span(1.4, 3.4),
          0.8,
          WARM,
          1.6,
          0.03,
          0.05,
        );
      }
  }
  // Pieces of the real hull, cut from its own picture.
  function shatter(tag, x, y, w, n, force = 1) {
    if (shards.length > 90) return;
    const [sx, sy, sw, sh, , , base] = artwork.hulls[tag],
      k = w / base,
      [W, H] = artwork.size;
    for (let i = 0; i < n; i++) {
      const pw = sw * span(0.16, 0.34),
        ph = sh * span(0.16, 0.34),
        px = rnd() * (sw - pw),
        py = rnd() * (sh - ph),
        dx = (px + pw / 2 - sw / 2) * k,
        dy = (py + ph / 2 - sh / 2) * k,
        d = hypot(dx, dy) || 1,
        v = span(0.7, 2.5) * force;
      shards.push({
        uv: [(sx + px) / W, (sy + py) / H, pw / W, ph / H],
        x: x + dx,
        y: y + dy,
        vx: (dx / d) * v + span(-0.6, 0.6),
        vy: (dy / d) * v + span(-0.6, 0.6),
        hw: (pw * k) / 2,
        hh: (ph * k) / 2,
        spin: span(-0.13, 0.13),
        born: clock,
        life: span(34, 78),
        seed: rnd() * 60,
      });
    }
  }

  // ---------------------------------------------------------------- events
  const tagOf = (g, e) =>
    e.k === 4
      ? "boss" + g.map
      : e.k === 9
        ? "module" + (e.module - 9)
        : e.k === 10
          ? "mid" + g.map
          : e.k >= 11
            ? "wing" + (e.k === 19 ? 5 : e.k - 11)
            : e.k >= 5
              ? "site" + (e.k - 5)
              : "foe" + e.k;
  const widthOf = (e) =>
    e.k === 4 ? 198 : e.r * (e.k === 9 ? 2.72 : e.k >= 5 && e.k <= 8 ? 2.33 : 2.9);
  function fallen(x, y, reach) {
    let best = null,
      d = reach;
    for (const e of foesSeen.values()) {
      if (!e.gone) continue;
      const q = hypot(e.x - x, e.y - y);
      if (q < d) {
        d = q;
        best = e;
      }
    }
    return best;
  }
  function born(g, f) {
    const { x, y, r } = f,
      col = typeof f.c === "string" ? ink(f.c) : null;
    if (f.k === "pop") {
      const e = fallen(x, y, 14),
        strike = f.c === "#ff713a";
      const dim = Math.max(0.2, dimAt(x, y, r));
      burst(x, y, r * (0.6 + 0.4 * dim), WARM, false, dim);
      if (e && !e.shown) {
        e.shown = true;
        if (!e.boss) {
          ghosts.push({ tag: e.tag, x, y, w: e.w, a: e.a, born: clock, seed: e.seed });
          shatter(e.tag, x, y, e.w, e.w > 60 ? 9 : 5);
        }
      }
      if (strike)
        for (let i = 0; i < 26; i++)
          sparks.add(
            SPARK,
            x + span(-9, 9),
            y - rnd() * 300,
            span(-0.5, 0.5),
            span(6, 15),
            span(10, 24),
            1.2,
            0.3,
            ink("#ff9a55"),
            2,
            0.04,
          );
      jolt = Math.max(jolt, Math.min(5, r * 0.045));
    } else if (f.k === "ring" || f.k === "pulse") {
      if (r > 620) {
        const k = ults.findIndex((u) => u[1] === f.c);
        flourish(g, k, x, y, col);
      } else if (f.k === "pulse" || r === 128) heal(x, y, col, 60);
      else if (r >= 28) {
        const hot = col[0] > col[2] * 1.5,
          n = Math.min(34, round(r * 0.22)) * clamp(1.2 - crowd * 0.06, 0.4, 1) * Math.max(0.2, dimAt(x, y, r));
        crowd += 0.5;
        for (let i = 0; i < n; i++) {
          const a = rnd() * TAU,
            v = (r / f.d) * span(0.7, 1.5);
          sparks.add(SPARK, x, y, cos(a) * v, sin(a) * v, span(12, 24), 1, 0.3, col, 1.5, 0.09);
        }
        for (let i = 0; i < n * 0.3; i++) {
          const a = rnd() * TAU,
            v = (r / f.d) * span(0.1, 0.55);
          sparks.add(
            FIRE,
            x,
            y,
            cos(a) * v,
            sin(a) * v,
            span(14, 26),
            r * 0.12,
            r * span(0.24, 0.42),
            col,
            hot ? 0.75 : 1.7,
            0.08,
          );
        }
      }
    } else if (f.k === "spark") {
      const n = f.c === "#72e4ff" ? 7 : r > 20 ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU,
          v = span(1, 4.4);
        sparks.add(
          SPARK,
          x + span(-3, 3),
          y + span(-3, 3),
          cos(a) * v,
          sin(a) * v + 0.6,
          span(8, 18),
          span(0.6, 1.1),
          0.25,
          i % 3 ? col : PALE,
          span(1, 2),
          0.09,
          0.03,
        );
      }
    } else if (f.k === "take") {
      const c = ink(items2[f.c] || "#ffffff");
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU,
          v = span(1.6, 3.2);
        sparks.add(EMBER, x, y, cos(a) * v, sin(a) * v, span(18, 40), 1.9, 0.4, c, 1.7, 0.08);
      }
      sparks.add(GLINT, x, y, 0, 0, 20, 10, 46, c, 2);
    } else if (f.k === "wreck") {
      const e = fallen(x, y, 30);
      wrecks.set(f.i, { tag: e?.tag, w: e?.w || r * 2.33, seed: rnd() * 50, y0: y });
      burst(x, y, r * 1.5);
      jolt = Math.max(jolt, 2.5);
    } else if (f.k === "arc" || f.k === "beam") {
      const c = ink(f.c),
        a = atan2(f.y - f.y2, f.x - f.x2);
      for (let i = 0; i < (f.k === "arc" ? 5 : 3); i++) {
        const b = a + span(-1.1, 1.1),
          v = span(1.5, 5);
        sparks.add(
          SPARK,
          f.x2,
          f.y2,
          cos(b) * v,
          sin(b) * v,
          span(8, 18),
          0.9,
          0.3,
          c,
          1.8,
          0.09,
          0.04,
        );
      }
    }
  }
  const items2 = ["#ff7835", "#4ebdff", "#ffce29", "#50ee98"];
  function heal(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU,
        d = span(6, 58);
      sparks.add(
        EMBER,
        x + cos(a) * d,
        y + sin(a) * d * 0.7 + 20,
        0,
        span(-2.6, -0.8),
        span(26, 60),
        span(1.2, 2.4),
        0.4,
        col,
        1.7,
        0.02,
      );
    }
  }
  function flourish(g, k, x, y, col) {
    if (!calm) white = Math.max(white, k === 0 ? 0.3 : 0.12);
    jolt = Math.max(jolt, 5);
    const n = calm ? 60 : 190;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU,
        v = span(4, 19);
      sparks.add(
        SPARK,
        x,
        y,
        cos(a) * v,
        sin(a) * v,
        span(22, 52),
        span(0.9, 1.9),
        0.3,
        rnd() < 0.25 ? PALE : col,
        span(1.2, 2.6),
        0.045,
      );
    }
    if (k === 0)
      for (let i = 0; i < 46; i++) {
        const a = rnd() * TAU,
          v = span(5, 13);
        sparks.add(FIRE, x, y, cos(a) * v, sin(a) * v, span(26, 50), 16, span(46, 88), WARM, 0.85, 0.05);
      }
    if (k === 4)
      for (let i = 0; i < 150; i++)
        sparks.add(
          EMBER,
          rnd() * 480,
          rnd() * 720,
          span(-0.4, 0.4),
          span(-0.5, 0.5),
          span(60, 200),
          span(1, 2.3),
          0.6,
          ICE,
          1.1,
          0.01,
        );
    if (k === 2) for (const p of g.players) heal(p.x, p.y, col, 80);
  }

  // ---------------------------------------------------------------- one frame
  function advance(g, live) {
    const now = performance.now();
    if (
      g.t < lastT ||
      g.map !== lastMap ||
      !!g.range !== lastRange ||
      (g.t > lastT + 400 && lastT >= 0)
    ) {
      reset();
      lastT = g.t - 1;
      lastMap = g.map;
      lastRange = !!g.range;
    }
    // Guests see g.t jump with each snapshot, so their clock runs on real time.
    dt = live ? clamp((now - lastReal) * 0.06, 0, 4) : clamp(g.t - lastT, 0, 8);
    if (live) clock += dt;
    else clock += g.t - lastT > 0 ? g.t - lastT : 0;
    lastT = g.t;
    lastReal = now;
    crowd = Math.max(0, crowd - dt * 0.35);
    jolt = Math.max(0, jolt - dt * 0.22);
    white = Math.max(0, white - dt * 0.035);
    hurt = Math.max(0, hurt - dt * 0.022);
    thunder = Math.max(0, thunder - dt * 0.07);
    const f = g.freeze ? 1 : 0;
    frost += (f - frost) * Math.min(1, dt * 0.09);
    alarm += ((g.warning ? 0.55 + 0.45 * sin(clock * 0.13) : 0) - alarm) * Math.min(1, dt * 0.12);
  }
  function chance(rate) {
    return rnd() < rate * dt;
  }
  function flame(list, x, y, len, wide, a, col, power, seed) {
    // The quad starts at the nozzle and runs away from it.
    glow(list, 3, x - sin(a) * len, y + cos(a) * len, wide, len, col, power, 0, seed, a);
  }

  function drawFoes(g) {
    const b = batches;
    for (const v of foesSeen.values()) v.live = false;
    const boss = g.enemies.find((e) => e.k === 4 && e.hp > 0);
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      const tag = tagOf(g, e),
        w = widthOf(e),
        ground = e.k >= 5 && e.k <= 8,
        main = e.k === 4;
      let v = foesSeen.get(e.i);
      if (!v) {
        v = { x: e.x, y: e.y, vx: 0, flash: 0, hp: e.hp, seed: rnd() * 60, phase: e.phase };
        foesSeen.set(e.i, v);
      }
      if (dt) v.vx += ((e.x - v.x) / Math.max(1, dt) - v.vx) * 0.25;
      v.x = e.x;
      v.y = e.y;
      v.live = true;
      v.tag = tag;
      v.w = w;
      v.boss = main;
      v.flash = Math.max(e.hit > 2 ? 1 : 0, v.flash - dt * 0.3);
      const hurtBy = 1 - e.hp / e.max,
        heat = hurtBy * (main ? 0.52 : 0.78);
      const a = ground || main || e.k === 9 ? 0 : (e.v || 0) * -0.1,
        roll = ground ? 0 : clamp(v.vx * (main ? 0.12 : 0.24), -0.5, 0.5);
      v.a = a;
      const veil = e.cloak > 0 && !main ? 1 - 0.88 * e.cloak : 1;
      const list = ground ? b.ground : b.air,
        rise = ground ? 6 : main ? 74 : e.k === 9 ? 68 : 48;
      hull(b.shade, tag, e.x + rise * 0.56, e.y + rise * 0.78, w * (ground ? 1.03 : 0.95), a, roll, {
        blur: ground ? 1.5 : main ? 4.4 : 3.4,
        alpha: (ground ? 0.9 : 0.8) * veil,
      });
      // A tight, soft patch right under the hull lifts it off a busy backdrop.
      if (!ground)
        hull(b.shade, tag, e.x + 4, e.y + 7, w * (e.k < 4 ? 1.3 : 1.12), a, roll, {
          blur: 5,
          alpha: (e.k < 4 ? 0.6 : 0.38) * veil,
        });
      if (e.k < 4 || kin[e.k]) {
        const back = ink(e.elite ? eliteInks[e.elite] : foeFlame[e.k] || kin[e.k]);
        glow(b.under, 0, e.x, e.y, w * 0.95, w * 0.95, back, (e.elite ? 0.8 : 0.34) * veil);
      }
      dressFoe(g, e, w, veil);
      const paint = {
        tint: e.k < 4 ? Array(3).fill(lifts[e.k]) : undefined,
        flash: v.flash * (main ? 0.1 : 0.7),
        heat,
        ice: e.ice > 0 || e.hold > 0 ? (main ? 0.35 : 1) : 0,
        seed: v.seed,
        alpha: veil,
      };
      hull(ground ? b.siteAura : b.aura, tag, e.x, e.y, w, a, roll, {
        tint: e.elite
          ? tone(eliteInks[e.elite])
          : e.k < 4
            ? edges[e.k]
            : ground
              ? siteEdge
              : scenes[g.map].rim,
        alpha: (e.elite ? 1 : e.k < 4 ? 0.8 : ground ? 0.42 : e.k > 10 ? 0.5 : 0.2) * veil,
      });
      hull(list, tag, e.x, e.y, w, a, roll, paint);
      if (main || e.k === 9) hull(b.cap, tag, e.x, e.y, w, a, roll, paint);
      const jet = jetsOf[tag];
      if (jet) {
        const col = ink(foeFlame[e.k]),
          c = cos(a),
          s = sin(a);
        for (const j of [-1, 1]) {
          const dx = j * jet[0] * w * cos(roll),
            dy = jet[1] * w;
          flame(
            b.under,
            e.x + dx * c - dy * s,
            e.y + dx * s + dy * c,
            w * 0.2,
            jet[2] * w * 0.9,
            PI + a,
            col,
            0.8,
            v.seed + j,
          );
        }
        lamp(e.x, e.y - w * 0.4, w * 1.1, col, 0.35);
      }
      // Smoke from a wounded hull, then fire.
      if (dt && hurtBy > 0.42 && w > 48) {
        if (chance(main ? 0.5 : 0.16 * hurtBy)) {
          const px = e.x + span(-0.32, 0.32) * w,
            py = e.y + span(-0.3, 0.2) * w;
          sparks.add(
            SMOKE,
            px,
            py,
            span(-0.3, 0.3),
            span(-1.4, -0.5),
            span(36, 70),
            w * 0.05,
            w * span(0.14, 0.24),
            SOOT,
            0.55,
            0.02,
          );
          if (hurtBy > 0.62)
            sparks.add(FIRE, px, py, span(-0.2, 0.2), -0.7, span(14, 26), w * 0.03, w * 0.1, WARM, 0.9);
        }
        if (hurtBy > 0.6 && chance(0.1))
          for (let i = 0; i < 5; i++)
            sparks.add(
              SPARK,
              e.x + span(-0.3, 0.3) * w,
              e.y + span(-0.3, 0.3) * w,
              span(-2, 2),
              span(-1, 3),
              span(12, 26),
              0.8,
              0.2,
              PALE,
              1.6,
              0.05,
              0.07,
            );
      }
      if (main) drawBoss(g, e, v);
    }
    for (const [id, v] of foesSeen)
      if (!v.live) {
        if (!v.gone) {
          v.gone = clock;
          if (v.boss && g.win) finale = { v, at: clock, x: v.x, y: v.y, tag: v.tag, w: v.w };
          if (v.tag?.startsWith("module") && !v.shown && boss) v.lost = true;
        } else if (clock - v.gone > 30) foesSeen.delete(id);
      }
    if (!boss) bossSeen = null;
  }
  // Everything a machine carries besides its hull: elite ring, shields, fire,
  // the aiming line of a drone about to dive, the pull of a gravity mine.
  function dressFoe(g, e, w, veil) {
    const b = batches,
      { x, y } = e;
    if (e.elite) {
      const col = ink(eliteInks[e.elite]);
      glow(b.over, 2, x, y, w * 0.74, w * 0.74, col, 0.5 * veil, 0.62 + 0.1 * sin(clock * 0.1 + e.i), e.i % 7, 0, 0.05);
      lamp(x, y, w * 1.6, col, 0.6 * veil);
      if (e.elite === 6 && chance(0.4))
        sparks.add(EMBER, x + span(-0.4, 0.4) * w, y, span(-0.6, 0.6), -1.4, 24, 1.4, 0.3, col, 1.5);
      if (e.elite === 4 && chance(0.25))
        sparks.add(EMBER, x + span(-0.4, 0.4) * w, y + 6, 0, -1, 30, 1.6, 0.4, col, 1.4);
    }
    if (e.barrier > 0)
      glow(b.over, 4, x, y, w * 0.68, w * 0.68, [0.25, 0.55, 1], 0.5 + (0.5 * e.barrier) / (e.shell || 1), 0, e.i % 9, 0, 4.4, 0);
    else if (e.veil) glow(b.over, 4, x, y, w * 0.6, w * 0.6, [0.2, 0.5, 0.95], 0.55, 0, e.i % 9, 0, 3.2, 0);
    if (e.k === 15) glow(b.under, 6, x, y, 128, 128, [0.2, 0.5, 1], 0.3, 0, 0, 0, 1, 0);
    if (e.burn > 0 && chance(0.55))
      sparks.add(
        FIRE,
        x + span(-0.3, 0.3) * w,
        y + span(-0.2, 0.3) * w,
        span(-0.2, 0.2),
        -0.9,
        span(14, 24),
        w * 0.05,
        w * 0.13,
        WARM,
        0.8,
      );
    if (e.k === 11 && e.dash) {
      const lock = Math.min(1, (e.fuse || 0) / 38),
        beat = lock < 1 ? 0.5 + 0.5 * sin(clock * (0.3 + lock * 0.5)) : 1;
      glow(b.over, 0, x, y, 26, 26, [1, 0.08, 0.05], 0.7 + beat);
      if (lock < 1) {
        const L = 230;
        b.threats.push(x + sin(e.aim) * L, y + cos(e.aim) * L, -e.aim, 1, 20, L, 0, 0, 1, 0.25, 0.2, 0.8, lock, 0, 0, 0);
      }
    }
    if (e.k === 17 && e.cool < 40) glow(b.over, 0, x, y + w * 0.4, 16, 16, [1, 0.1, 0.3], 1.1 * (1 - e.cool / 40));
    if (e.k === 18) {
      glow(b.under, 6, x, y, 175, 175, [0.1, 0.9, 0.75], 0.42, 0, 0, 0, 2.6, 0);
      bend(1, x, y, 175, 9);
      if (chance(0.8)) {
        const a = rnd() * TAU,
          d = span(120, 172);
        sparks.add(
          SPARK,
          x + cos(a) * d,
          y + sin(a) * d,
          -cos(a) * d * 0.05,
          -sin(a) * d * 0.05,
          18,
          0.9,
          0.3,
          [0.2, 1, 0.8],
          1.2,
        );
      }
    }
  }
  const phaseInk = ["", "#ff412f", "#ffac34", "#ed65ff"];
  function drawBoss(g, e, v) {
    const b = batches,
      { x, y } = e,
      col = ink(phaseInk[e.phase] || "#ff412f");
    if (!bossSeen) bossSeen = { i: e.i, wings: {} };
    if (v.phase !== e.phase) {
      v.phase = e.phase;
      if (!calm) white = Math.max(white, 0.25);
      jolt = 5;
      shatter(v.tag, x, y, v.w, 12, 1.5);
      for (let i = 0; i < 90; i++) {
        const a = rnd() * TAU,
          s = span(3, 12);
        sparks.add(SPARK, x, y, cos(a) * s, sin(a) * s, span(24, 50), 1.5, 0.3, rnd() < 0.4 ? PALE : col, 2.2, 0.05);
      }
    }
    for (const j of [-1, 1]) {
      const pod = g.enemies.find((q) => q.k === 9 && q.wing === j && q.hp > 0);
      if (pod) {
        bossSeen.wings[j] = true;
        ribbon(b.arms, [{ x: x + j * 30, y }, { x: pod.x - j * 12, y: pod.y }], 9, 3, WARM, 1, 0, 0, 1);
      } else if (bossSeen.wings[j]) {
        const px = x + j * 66,
          py = y + 4;
        glow(b.core, 7, px, py, 20, 24, WARM, 0.9, 0, j * 3.7 + 5, 0, 0);
        lamp(px, py, 90, WARM, 1.1);
        if (chance(0.4))
          sparks.add(SMOKE, px, py, span(-0.4, 0.4), span(-1.8, -0.8), span(40, 70), 6, 24, SOOT, 0.7, 0.01);
        if (chance(0.25))
          sparks.add(SPARK, px, py, span(-2, 2), span(-3, 1), span(14, 30), 0.9, 0.2, WARM, 2, 0.04, 0.09);
      }
    }
    const beat = 0.5 + 0.5 * sin(clock * 0.19),
      flash = e.cool != null && e.cool < 12 ? 1 - e.cool / 12 : 0;
    glow(b.core, 0, x, y, 30 + 6 * beat + flash * 16, 30 + 6 * beat + flash * 16, col, 0.6 + flash * 0.9);
    glow(b.core, 1, x, y, 46 + 14 * beat + flash * 30, 24, col, 0.4 + flash * 0.8, 0, 0, 0, 34, 0.35);
    lamp(x, y, 230, col, 0.55 + 0.35 * beat + flash);
    if (e.guard || g.enemies.some((q) => q.k === 9 && q.hp > 0))
      glow(
        b.over,
        4,
        x,
        y,
        92,
        92,
        [0.2, 0.62, 0.95],
        e.guard ? 0.85 : 0.36,
        0,
        v.seed,
        0,
        6.5,
        v.flash * 0.3 + (e.guard > 40 ? 0.4 : 0),
      );
    if (y < 130 && e.guard) {
      // Entrance: the hull pushes a bow wave through the air.
      bend(2, x, y + 60, 190, 9, 0, v.seed);
      for (const j of [-1, 1])
        if (chance(0.8))
          sparks.add(
            SMOKE,
            x + j * span(50, 120),
            y - 20,
            j * span(0.4, 1.6),
            span(-1.8, -0.4),
            span(40, 90),
            14,
            58,
            [0.22, 0.24, 0.3],
            0.4,
            0.02,
          );
      for (let i = 0; i < 2; i++)
        if (chance(0.9))
          sparks.add(SPARK, x + span(-90, 90), y - 40, span(-0.5, 0.5), span(-6, -2), span(16, 34), 1, 0.3, col, 1.6, 0.03);
    }
  }
  function drawFinale(g) {
    if (!finale) return;
    const t = clock - finale.at,
      { x, y, tag, w } = finale,
      end = 88;
    if (t < end) {
      // The dead hull shakes, burns from inside and lists to one side.
      const k = t / end,
        tremble = calm ? 0 : 1.5 + k * 3;
      const px = x + sin(t * 1.9) * tremble,
        py = y + k * k * 34 + cos(t * 2.3) * tremble;
      hull(batches.shade, tag, px + 40 - 26 * k, py + 56 - 36 * k, w * 0.95, k * 0.16, 0, {
        blur: 4,
        alpha: 0.8,
      });
      hull(batches.air, tag, px, py, w, k * 0.16, 0, {
        heat: 0.75 + 0.5 * k,
        flash: k > 0.86 ? (k - 0.86) * 5 : 0,
        seed: 7,
        melt: k > 0.7 ? (k - 0.7) * 1.1 : 0,
      });
      glow(batches.over, 0, px, py, 50 + 80 * k * k, 50 + 80 * k * k, WARM, 0.5 + 1.3 * k * k);
      lamp(px, py, 260 + 160 * k, WARM, 1.2 + 2 * k * k);
      if (chance(0.5 + k))
        for (let i = 0; i < 6; i++) {
          const a = rnd() * TAU,
            v = span(2, 8);
          sparks.add(SPARK, px + span(-60, 60), py + span(-50, 50), cos(a) * v, sin(a) * v, span(14, 30), 1.2, 0.3, PALE, 2, 0.05);
        }
      // Light leaks through the cracks in rays.
      for (let i = 0; i < 5; i++)
        if (k > 0.25 + i * 0.11)
          glow(batches.over, 1, px, py, 90 + 190 * k, 60, [1, 0.75, 0.4], 0.5 * k, 0, 0, i * 1.31 + t * 0.006, 46, 0);
    } else if (!finale.done) {
      finale.done = true;
      if (!calm) white = 0.42;
      jolt = 7;
      finale.boom = clock;
      for (let i = 0; i < 7; i++) burst(x + span(-70, 70), y + 30 + span(-50, 50), span(50, 95));
      shatter(tag, x, y + 30, w, 30, 2.3);
      for (let i = 0; i < 320; i++) {
        const a = rnd() * TAU,
          v = span(3, 22);
        sparks.add(SPARK, x, y + 30, cos(a) * v, sin(a) * v, span(30, 74), span(1, 2.3), 0.3, rnd() < 0.35 ? PALE : WARM, 2.4, 0.045, 0.03);
      }
    }
    if (finale.boom) {
      const u = (clock - finale.boom) / 58;
      if (u < 1) {
        glow(batches.over, 2, x, y + 30, 430, 430, [1, 0.55, 0.2], 1.3, ease(u), 3, 0, 0.13);
        glow(batches.over, 8, x, y + 30, 210, 210, WARM, 1, u, 9, 0, 0);
        glow(batches.over, 8, x + 60, y + 6, 120, 120, WARM, 1, Math.min(1, u * 1.2), 4, 0, 0);
        glow(batches.over, 8, x - 66, y + 52, 130, 130, WARM, 1, Math.min(1, u * 1.1), 15, 0, 0);
        glow(batches.over, 1, x, y + 30, 380 * (1 - u), 90, [1, 0.6, 0.28], 0.8 * (1 - u), 0, 0, 0, 34, 0.4);
        bend(0, x, y + 30, 440, 46, ease(u));
        lamp(x, y + 30, 640, WARM, 5 * (1 - u) ** 2);
      }
    }
  }

  function drawRemains(g) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const q = ghosts[i],
        u = (clock - q.born) / 13;
      if (u >= 1 || u < 0) {
        ghosts.splice(i, 1);
        continue;
      }
      hull(batches.air, q.tag, q.x, q.y, q.w * (1 + u * 0.05), q.a, 0, {
        flash: 0.9 * (1 - u),
        heat: 1,
        melt: 0.06 + u,
        seed: q.seed,
      });
    }
    for (let i = shards.length - 1; i >= 0; i--) {
      const q = shards[i],
        t = clock - q.born,
        u = t / q.life;
      if (u >= 1 || u < 0) {
        shards.splice(i, 1);
        continue;
      }
      const e = (1 - Math.exp(-0.035 * t)) / 0.035,
        x = q.x + q.vx * e,
        y = q.y + q.vy * e + 0.022 * t * t,
        k = 1 - u * 0.4;
      batches.air.push(
        x, y, q.spin * t + q.seed, sin(t * 0.09 + q.seed) * 1.1,
        q.hw * k, q.hh * k, 0, q.seed,
        ...q.uv, 1, 1, 1, 1,
        0.4 * Math.max(0, 1 - u * 4), 1, 0, 0.18 + 0.82 * unit(u * 1.5 - 0.5),
      );
      if (q.hw > 9 && chance(0.35))
        sparks.add(SMOKE, x, y, span(-0.2, 0.2), 0, span(18, 34), q.hw * 0.4, q.hw * 1.1, SOOT, 0.4);
      if (chance(0.12)) sparks.add(EMBER, x, y, 0, 0, 26, 1.4, 0.3, WARM, 1.4);
    }
  }

  let host = null,
    press = 1,
    eye = 0,
    chord = 1;
  // r: a wide blast beside the boss covers it too.
  const onBoss = (x, y, r = 0) => !!host && hypot(x - host.x, y - host.y) < 132 + r * 0.5,
    // Elsewhere three blasts in one place share their light as well, so that
    // a build of nothing but explosions leaves the machines in sight.
    hot = [],
    shared = (x, y) => {
      let n = 0;
      for (const f of hot) if (Math.abs(f.x - x) < 110 && Math.abs(f.y - y) < 110) n++;
      return 1 / Math.max(1, n / 3);
    },
    dimAt = (x, y, r) => (onBoss(x, y, r) ? press : shared(x, y));
  function drawFx(g) {
    const b = batches,
      now = new Set();
    let blasts = 0;
    hot.length = 0;
    for (const f of g.fx) {
      if (f.k === "pop") blasts++;
      if ((f.k === "pop" || f.k === "ring") && f.r >= 40 && f.r <= 620) hot.push(f);
    }
    const share = 1 / Math.sqrt(Math.max(1, blasts / 2));
    // All hits on one boss share the light of three, or it would vanish in white.
    host = g.enemies.find((e) => e.k === 4 && e.hp > 0);
    eye = 0;
    // So do ultimates fired together.
    chord = 1 / Math.max(1, g.fx.filter((f) => f.r > 620 && f.a < f.d * 0.8).length) ** 0.8;
    const burstOn = g.fx.some((f) => f.r > 620);
    let load = 0;
    for (const f of g.fx) if (f.k !== "take" && f.k !== "say" && !(f.r > 620) && onBoss(f.x2 ?? f.x, f.y2 ?? f.y, f.k === "pop" || f.k === "ring" ? f.r : 0)) load += f.r > 110 ? 2 : 1;
    press = 1 / Math.max(1, load / 3);
    for (const f of g.fx) {
      now.add(f.i);
      if (!seen.has(f.i)) {
        seen.set(f.i, 1);
        if (f.a < f.d * 0.6 || f.k === "wreck") born(g, f);
      }
      const u = unit(f.a / f.d),
        { x, y, r } = f;
      if (f.k === "take" || f.k === "say") continue;
      const col = ink(f.c === "#fff" ? "#fff9df" : f.c);
      if (f.k === "wreck") {
        const w = wrecks.get(f.i) || { w: r * 2.3, seed: f.i % 40 },
          py = y + f.a * 1.74,
          age = f.a;
        glow(b.under, 15, x, py, r * 1.9, r * 1.9, WARM, 0.95, 0, w.seed, 0, 1.4 * (1 - u));
        if (w.tag)
          hull(b.ground, w.tag, x, py, w.w, 0.06, 0, {
            tint: [0.32, 0.29, 0.3],
            heat: 0.98 - u * 0.25,
            seed: w.seed,
            melt: 0.2 + 0.16 * u,
          });
        glow(b.core, 7, x + 4, py - 6, r * 0.85, r * 1.05, WARM, 0.95 * (1 - u * 0.7), 0, w.seed);
        lamp(x, py, r * 4.5, WARM, 1.6 * (1 - u * 0.6));
        if (chance(0.45))
          sparks.add(
            SMOKE,
            x + span(-r, r) * 0.4,
            py - 8,
            span(0.1, 0.8),
            span(-0.5, 0.4),
            span(60, 110),
            r * 0.25,
            r * span(0.8, 1.3),
            SOOT,
            0.62 * (1 - age / f.d),
            0.004,
          );
      } else if (f.k === "pop") {
        // On a boss under heavy fire each blast is smaller and dimmer: the
        // machine and what it is about to do must stay in sight.
        const dim = dimAt(x, y, r),
          near = onBoss(x, y, r) ? 0.5 * Math.max(0.2, press) : Math.max(0.24, dim),
          wide = 0.6 + 0.4 * dim;
        glow(b.over, 8, x, y, r * 1.35 * wide, r * 1.35 * wide, WARM, (0.5 + 0.5 * share) * near, u, f.i % 37, 0, 0);
        const early = Math.max(0, 1 - f.a / 7);
        if (early) {
          glow(b.over, 0, x, y, r * 2.2, r * 2.2, [1, 0.42, 0.12], 0.8 * early * share * near);
          glow(b.over, 1, x, y, r * 2.6, r * 1.2, [1, 0.6, 0.26], 0.7 * early * share * near, 0, 0, 0, 38, 0.5);
        }
        glow(b.over, 2, x, y, r * 1.9, r * 1.9, [1, 0.5, 0.18], 0.4 * share * near, Math.sqrt(u), f.i % 11, 0, 0.1);
        if (r > 28) bend(0, x, y, r * 2.4, r * 0.13, Math.sqrt(u));
        lamp(x, y, r * 6.5, WARM, 4.2 * share * near * (1 - u) ** 1.6);
      } else if (f.k === "ring" || f.k === "pulse") {
        if (r > 620) drawUltimate(f, u, col);
        else {
          const near = Math.max(0.1, dimAt(x, y, r)),
            list = burstOn || g.players.some((p) => p.hp && hypot(p.x - x, p.y - y) < 34) ? b.nova : b.over;
          glow(list, 2, x, y, r * 1.12, r * 1.12, col, (r < 30 ? 1.25 : 0.72) * near, Math.sqrt(u), f.i % 13, 0, r < 30 ? 0.24 : 0.13);
          if (r >= 40) {
            glow(list, 0, x, y, r * 0.95, r * 0.95, col, 0.75 * near * (1 - u) ** 2);
            glow(list, 1, x, y, r * 0.9 * (1 - u), r * 0.5, col, 0.6 * near * (1 - u), 0, 0, 0, 34, 0.4);
          }
          if (r >= 70) bend(0, x, y, r * 1.3, Math.min(22, r * 0.1), Math.sqrt(u));
          lamp(x, y, r * 2.6, col, 1.7 * near * (1 - u));
          if (f.k === "pulse") glow(list, 12, x, y, 120, 90, col, 1.2 * (1 - u), 0, 0, 0, 1);
        }
      } else if (f.k === "spark") {
        const near = dimAt(x, y);
        glow(b.over, 1, x, y, r * 1.15 * (1 - u), r * (1 - u), col, 0.75 * near * (1 - u), 0, 0, (f.i % 7) * 0.45, 26, 0.7);
        lamp(x, y, r * 3.4, col, 0.7 * near * (1 - u));
      } else if (f.k === "arc") lightning(f, col, u);
      else if (f.k === "beam") plasma(f, col, u);
      else if (f.k === "slash") {
        // One quick cut through the point, thick in the middle.
        const k = Math.min(1, u * 2.4),
          p = 1.3 * (1 - u) ** 1.3;
        ribbon(
          b.bolts,
          [
            { x: x * 2 - f.x2, y: y * 2 - f.y2 },
            { x, y },
            { x: x + (f.x2 - x) * k, y: y + (f.y2 - y) * k },
          ],
          10,
          1,
          col,
          p * dimAt(x, y),
          f.i % 7,
          0,
          1,
        );
        lamp(x, y, 170, col, 1.2 * p);
      } else if (f.k === "ghost")
        hull(b.air, "ship" + f.r, x, y, 58, (f.x2 || 0) / 100, 0, { tint: [0.4, 0.9, 1], alpha: 0.42 * (1 - u) });
    }
    for (const id of seen.keys())
      if (!now.has(id)) {
        seen.delete(id);
        wrecks.delete(id);
      }
  }
  function drawUltimate(f, u, col) {
    const b = batches,
      { x, y } = f,
      k = ults.findIndex((q) => q[1] === f.c),
      e = 1 - (1 - u) ** 2,
      soft = (calm ? 0.4 : 1) * chord;
    // Pilots keep a calm spot around them, however bright the rest gets.
    eye = Math.max(eye, Math.min(1, (1 - u) * 5));
    bend(0, x, y, 760, 40, e);
    lamp(x, y, 900, col, 2.6 * soft * (1 - u) ** 1.5);
    glow(b.nova, 1, x, y, 460 * (1 - u), 200 * (1 - u), col, 1.4 * soft * (1 - u), 0, 0, 0, 34, 0.7);
    if (k === 0) glow(b.nova, 10, x, y, 780, 780, col, 1.15 * soft, e, 1);
    else if (k === 2) {
      glow(b.nova, 12, x, y - 20, 330, 250, col, 1.7 * chord * sin(PI * Math.min(1, u * 1.15)), 0, 0, 0, 1);
      glow(b.nova, 2, x, y, 760, 760, col, 0.8 * chord, e, 2, 0, 0.05);
    } else if (k === 4) glow(b.nova, 11, x, y, 640, 640, col, 1.1 * chord, e, 1);
    else glow(b.nova, 2, x, y, 780, 780, col, chord, e, 3, 0, 0.06);
  }
  // Weather bolts run far below the fight and must never look like an attack.
  function lightning(f, col, u, far = false) {
    const dx = f.x2 - f.x,
      dy = f.y2 - f.y,
      d = hypot(dx, dy);
    if (d < 2) return;
    const nx = -dy / d,
      ny = dx / d,
      beat = calm ? f.i : f.i * 7.3 + floor(clock / 2),
      hash = (n) => {
        const v = Math.sin(n * 127.1 + beat * 311.7) * 43758.5453;
        return (v - floor(v)) * 2 - 1;
      };
    const power = (1.15 - 0.7 * u) * (far ? 0.2 : calm ? 0.8 : 0.85 + 0.35 * hash(99)),
      list = far ? batches.sky : batches.bolts;
    const bolt = (x, y, tx, ty, w, amp, seed, p) => {
      const l = hypot(tx - x, ty - y),
        n = clamp(round(l / 11), 3, 34),
        pts = [];
      for (let i = 0; i <= n; i++) {
        const v = i / n,
          env = sin(PI * v) ** 0.6,
          off = (hash(seed + i) * 0.55 + hash(seed + (i >> 2) + 50) * 0.8) * amp * env;
        pts.push({ x: x + (tx - x) * v + nx * off, y: y + (ty - y) * v + ny * off });
      }
      ribbon(list, pts, far ? w * 0.6 : w, 2, col, p, seed);
      return pts;
    };
    const main = bolt(f.x, f.y, f.x2, f.y2, 9, Math.min(26, 6 + d * 0.07), 1, power);
    for (let i = 0; i < Math.min(4, d / 55); i++) {
      const p = main[floor(((i + 0.6) / 4.6) * main.length)],
        s = hash(i + 200) > 0 ? 1 : -1,
        l = 16 + 26 * Math.abs(hash(i + 300));
      bolt(p.x, p.y, p.x + (dx / d) * l + nx * l * s, p.y + (dy / d) * l + ny * l * s, 4.5, 9, 400 + i * 40, power * 0.6);
    }
    if (far) return;
    for (let i = 0; i <= 3; i++) {
      const p = main[floor((i / 3) * (main.length - 1))];
      lamp(p.x, p.y, 120, col, 1.5 * power * dimAt(p.x, p.y));
    }
    glow(batches.over, 1, f.x2, f.y2, 24, 20, col, power * 1.1 * dimAt(f.x2, f.y2), 0, 0, hash(7), 24, 0.9);
  }
  function plasma(f, col, u) {
    const dx = f.x2 - f.x,
      dy = f.y2 - f.y,
      d = hypot(dx, dy);
    if (d < 2) return;
    const phase = calm ? 0 : clock * 0.22 + (f.i % 9),
      sway = sin(phase) * Math.min(46, d * 0.12),
      ang = atan2(dy, dx),
      c = cos(ang),
      s = sin(ang),
      pts = [],
      p1 = [d * 0.33, sway],
      p2 = [d * 0.76, -sway];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        q = 1 - t,
        x = 3 * q * q * t * p1[0] + 3 * q * t * t * p2[0] + t * t * t * d,
        y = 3 * q * q * t * p1[1] + 3 * q * t * t * p2[1];
      pts.push({ x: f.x + x * c - y * s, y: f.y + x * s + y * c });
    }
    const p = 1.05 - 0.55 * u;
    ribbon(batches.bolts, pts, (t) => 11 * (0.55 + 0.45 * sin(PI * unit(t * 1.1 + 0.05))), 1, col, p, f.i % 7, 0, 1);
    for (const i of [2, 8, 15, 22]) lamp(pts[i].x, pts[i].y, 110, col, 0.8 * p * dimAt(pts[i].x, pts[i].y));
    glow(batches.over, 1, f.x2, f.y2, 30, 24, col, p * dimAt(f.x2, f.y2), 0, 0, clock * 0.02, 26, 0.8);
  }

  const energy = [1, 1.25, 0, 1.1, 1.3, 0, 1.25, 1, 0, 0.9, 0, 0.7, 0.85, 1, 1, 1.05];
  function drawShots(g, me) {
    const b = batches,
      tier = [];
    for (const p of g.players) tier[p.s] = [power(p) === 10, support(p) === 10];
    const many = g.shots.length,
      every = Math.max(1, Math.ceil(many / 170)),
      ours = g.shots.reduce((n, s) => n + (s.o === me), 0),
      // A storm of own shots grows calmer, those of others stay in the back.
      quiet = clamp(1.12 - ours / 260, 0.58, 1);
    let n = 0;
    for (const s of g.shots) {
      const own = s.o === me,
        k = s.k,
        dim = own ? quiet : 0.36,
        small = own ? 1 : 0.74,
        col = ink(tintOf(k));
      n++;
      if (s.zone) {
        if (s.zone === 2) {
          const cold = k === 19;
          glow(b.under, 7, s.x, s.y, s.r * 1.1, s.r * 1.2, col, 0.62 * dim, 0, n * 1.37, 0, cold ? 1 : 0);
          lamp(s.x, s.y, s.r * 2.6, cold ? col : WARM, 0.3 * dim);
          if (!cold && chance(0.12))
            sparks.add(EMBER, s.x + span(-s.r, s.r) * 0.6, s.y, span(-0.3, 0.3), span(-1.6, -0.5), 30, 1.3, 0.3, WARM, 1.2);
        } else {
          const well = k === 21 || k === 37;
          glow(b.over, 6, s.x, s.y, s.r * 1.1, s.r * 1.1, col, dim * (well ? 1 : 0.8), 0, 0, 0, well ? 5 : 1.5, well ? 1 : 0);
          if (well) bend(1, s.x, s.y, s.r * 1.7, 17 * dim);
          lamp(s.x, s.y, s.r * 2.4, col, 0.8 * dim);
        }
        continue;
      }
      if (ordnance.traced(s) && (own || many <= 70)) {
        const pts = ordnance.track(s);
        if (pts.length > 2)
          ribbon(b.trails, pts, (t) => (1 - t * 0.75) * (s.rocket ? 3.4 : 3), 0, col, (own ? 0.8 : 0.24) * (s.rocket ? 0.75 : 1), k);
      }
      const a = atan2(s.vx, -s.vy),
        frame = ordnance.airframe(k),
        size = small *
          (k === 9
            ? (s.r || 16) / 17
            : k === 12 && s.r < 10
              ? 0.51
              : k === 1 && s.r > 5
                ? 1.35
                : k === 5 && s.r < 7
                  ? 0.76
                  : 1);
      const img = stamp("shot" + k, () => ordnance.image(k)),
        evo = tier[s.o]?.[+(k >= 16)];
      if (frame) {
        const [h, w, , , hot, jets] = frame,
          fire = ink(hot),
          c = cos(a),
          q = sin(a);
        for (const j of jets === 2 ? [-1, 1] : [0]) {
          const dx = j * w * 0.85 * size,
            dy = h * 0.66 * size;
          flame(b.flames, s.x + dx * c - dy * q, s.y + dx * q + dy * c, (evo ? 17 : 13) * size, (jets === 2 ? 4 : 5.4) * size, a, fire, 1.1 * dim, (n % 13) * 0.7);
        }
        if (dt && own && s.rocket && many < 130 && chance(0.2))
          sparks.add(SMOKE, s.x - sin(a) * h, s.y + cos(a) * h, span(-0.2, 0.2), 0.6, span(16, 30), 1.6, 6.5, [0.3, 0.32, 0.36], 0.3);
        decal(b.shots, img, s.x, s.y, size, a, col, dim, 0.15, 0.5);
      } else {
        const p = energy[k] || 1;
        if (k === 9) glow(b.flames, 6, s.x, s.y, 25 * size, 25 * size, col, 0.6 * dim, 0, 0, 0, 7, 0);
        if (k === 39) {
          // The flame wave is as wide as its hit box.
          for (let i = -3; i <= 3; i++)
            glow(b.over, 7, s.x + (i / 3) * s.r, s.y + Math.abs(i) * 5, s.r * 0.36, 24, WARM, 0.85 * dim, 0, i * 3.1 + 2, 0, 0);
          lamp(s.x, s.y, s.r * 4, WARM, 1.1 * dim);
          continue;
        }
        decal(
          b.shots,
          img,
          s.x,
          s.y,
          size * (evo && k < 8 ? 1.08 : 1) * (k === 33 ? Math.max(0.7, s.r / 15) : 1),
          k === 9 || k === 33 ? a + clock * 0.31 : a,
          col,
          dim,
          0.2 * p * dim, 0.95 * p * dim, 0.6);
      }
      if (own && n % every === 0) lamp(s.x, s.y, frame ? 58 : 66, col, (frame ? 0.34 : 0.42) * dim * Math.min(2.2, every));
    }
  }

  // The paint of a ship: its pale panels take the colour.
  const coat = (i) => (i ? ink(paints[i][1]).map((v) => 1.12 * (0.3 + 0.7 * v)) : null);
  function drawCrew(g, me, range) {
    const b = batches,
      order = [...g.players].sort((p, q) => (p.s === me) - (q.s === me));
    for (const p of order) {
      const mineIs = p.s === me,
        { x, y } = p;
      let v = crew.get(p.s);
      if (!v) crew.set(p.s, (v = { x, y, roll: 0, tips: [[], []] }));
      if (!p.hp) {
        glow(b.over, 13, x, y, 42, 42, ink("#69efae"), 1.1, 0, 0, 0, unit(p.rescue / 90));
        lamp(x, y, 90, ink("#69efae"), 0.7);
        if (chance(0.3)) sparks.add(SMOKE, x, y, span(-0.3, 0.3), -0.8, 50, 5, 22, SOOT, 0.55);
        v.x = x;
        v.y = y;
        continue;
      }
      const roll = clamp((p.bank || 0) * 4.6, -0.75, 0.75);
      v.roll += (roll - v.roll) * Math.min(1, 0.22 * dt || 0);
      const alpha = (p.inv % 10 > 6 && !range && !p.over ? 0.6 : 1) * (mineIs ? 1 : 0.8),
        tag = "ship" + p.l[5],
        a = (p.bank || 0) * 0.8,
        jet = jetsOf[tag],
        col = p.over ? ink("#ffd23c") : [0.06, 0.55, 1.05],
        c = cos(a),
        s = sin(a);
      hull(b.shade, tag, x + 25, y + 35, 58, a, v.roll, { blur: 3.4, alpha: 0.75 });
      hull(b.shade, tag, x + 3, y + 5, 70, a, v.roll, { blur: 4.6, alpha: 0.4 });
      const lift = clamp((v.y - y) * 0.6, -1, 2.2);
      for (const j of [-1, 1]) {
        const dx = j * jet[0] * 61 * cos(v.roll),
          dy = jet[1] * 61;
        flame(b.jets, x + dx * c - dy * s, y + dx * s + dy * c - 1.5, 14 + lift * 4 + (p.over ? 7 : 0), jet[2] * 61, a, col, 1.35 * alpha, j + p.s * 3);
      }
      glow(b.jets, 0, x, y + jet[1] * 61 + 4, 24, 17, col, 0.5 * alpha);
      lamp(x, y + 34, 120, col, p.over ? 1.7 : 0.95);
      if (eye > 0) glow(b.eyes, 16, x, y + 6, 74, 74, col, eye);
      if (p.over) {
        glow(b.jets, 14, x, y + 74, 40, 100, ink("#37edff"), 0.55, 0.45, p.s);
        glow(b.over, 4, x, y, 40, 40, ink("#37edff"), 0.6, 0, p.s, 0, 4, 0.1);
        if (chance(0.7)) sparks.add(EMBER, x + span(-20, 20), y + 14, span(-0.3, 0.3), span(2, 5), 26, 1.5, 0.3, ink("#6ff6ff"), 1.5);
      }
      // Vapour from the wing tips in a hard turn.
      for (const j of [0, 1]) {
        const tip = v.tips[j],
          tx = x + (j ? 1 : -1) * 27 * cos(v.roll) * c,
          ty = y + 15;
        if (dt) {
          for (const q of tip) q.y += 2.4 * dt;
          tip.unshift({ x: tx, y: ty, k: Math.abs(v.roll) });
          if (tip.length > 15) tip.length = 15;
        }
        const hard = Math.abs(v.roll) - 0.24;
        if (hard > 0 && tip.length > 3 && !range)
          ribbon(b.trails, tip, (t) => 1.1 + t * 2, 4, [0.6, 0.75, 0.9], Math.min(0.55, hard * 1.6), j);
      }
      v.x = x;
      v.y = y;
      if (p.l[1] !== 2)
        for (const j of [-1, 1]) {
          const k = p.l[1] + 16,
            kc = ink(subs[p.l[1]][1]);
          decal(b.kit, stamp("pod" + k, () => ordnance.podImage(k)), x + j * 29, y + 5, 0.88, 0, kc, alpha, 0.1, 0.8);
          glow(b.jets, 0, x + j * 29, y + 13, 7, 9, kc, 0.8 * alpha);
          if (p.sub <= 3 && p.sub >= 1 && !calm) glow(b.over, 1, x + j * 29, y - 6, 17, 14, kc, 0.8 * alpha, 0, 0, 0, 24, 0.8);
        }
      if (p.fire && p.fire <= 2 && !calm) {
        const gc = ink(guns[p.l[0]][1]);
        for (const j of [-1, 1]) glow(b.over, 1, x + 9 * j, y - 19, 11, 16, gc, 0.7 * alpha, 0, 0, 0, 20, 1.3);
        lamp(x, y - 24, 90, gc, 0.9);
      }
      if (p.l[0] === 0 && dt && chance(0.32))
        for (const j of [-1, 1])
          sparks.add(EMBER, x + j * 16, y + 4, j * span(1.2, 2.6), span(-1, 0.4), 26, 1, 0.6, ink("#ffdf59"), 0.8, 0.02, 0.12);
      hull(b.crew, tag, x, y, 61, a, v.roll, { alpha, seed: p.s, tint: coat(p.l[6]) });
      satellites(g, p, (q) => {
        decal(b.kit, stamp("drone", ordnance.droneImage), q.x, q.y, q.r / 13, clock * 0.067, ICE, mineIs ? 1 : 0.7, 0.2, 1.2);
        lamp(q.x, q.y, 46, ICE, 0.5);
      });
      if (p.inv && !range && !p.over) {
        const k = Math.min(1, p.inv / 26);
        glow(b.over, 4, x, y, 37, 37, [0.24, 0.62, 1], 0.75 * k * (mineIs ? 1 : 0.6), 0, p.s, 0, 3.4, 0);
      }
      for (let i = 0; i < (p.guard || 0); i++) {
        glow(b.over, 4, x, y, 40 + i * 9, 40 + i * 9, ink("#6aa5ff"), 0.8 * (mineIs ? 1 : 0.6), 0, p.s + i * 3, 0, 4.2, 0.02);
        lamp(x, y, 100, ink("#6aa5ff"), 0.4);
      }
      if (p.mirror) glow(b.over, 4, x, y - 4, 33, 33, ink("#bff0ff"), 0.6, 0, p.s + 5, 0, 2.6, 0.05);
      if (p.rage > 0) glow(b.jets, 0, x, y, 46, 46, ink("#ff5a3c"), 0.5);
      if (p.has?.size)
        escorts(g, p, (q) => {
          if (q.sun) {
            glow(b.over, 8, q.x, q.y, 24, 24, WARM, 0.85 * alpha, 0.24 + 0.05 * sin(clock * 0.13), 3, 0, 0);
            glow(b.over, 0, q.x, q.y, 30, 30, WARM, 0.7 * alpha);
            lamp(q.x, q.y, 130, WARM, 1);
          } else {
            decal(b.kit, stamp("wingman", ordnance.wingmanImage), q.x, q.y, 1, 0, ICE, alpha, 0.1, 0.8);
            glow(b.jets, 0, q.x, q.y + 11, 5, 9, ink("#ff9d4a"), 0.9 * alpha);
          }
        });
      if (p.reflect) {
        const k = Math.min(1, p.reflect / 40);
        glow(b.over, 4, x, y, 66, 66, ink("#ffd34b"), 0.95 * k, 0, p.s * 0.3, 0, 5.2, 0.05);
        lamp(x, y, 150, ink("#ffd34b"), 0.7 * k);
      }
      if (p.lance) {
        const k = Math.min(1, p.lance / 14, (181 - p.lance) / 8),
          top = y - 20;
        glow(b.over, 9, x, top / 2 - 10, 120, top / 2 + 14, ink("#54c8ff"), 0.95 * (mineIs ? 1 : 0.6), 0, 0, 0, 48 * k);
        glow(b.over, 1, x, y - 28, 105 * k, 60 * k, ink("#8ff0ff"), 1.4, 0, 0, 0, 18, 0.8);
        for (let i = 0; i < 9; i++) lamp(x, y - 30 - i * 74, 210, ink("#54c8ff"), 1.25 * k);
        if (!calm) for (let i = 0; i < 4; i++) bend(2, x, 90 + i * 150, 130, 7 * k, 0, i);
        for (let i = 0; i < 2; i++)
          if (chance(0.9)) sparks.add(SPARK, x + span(-44, 44), y - span(30, 200), span(-1.4, 1.4), span(-22, -12), span(14, 26), 1.2, 0.3, ink("#a7f2ff"), 1.8, 0.01);
        for (const e of g.enemies)
          if (e.hp > 0 && e.y < y && Math.abs(e.x - x) < e.r + 48 && chance(0.5))
            for (let i = 0; i < 4; i++)
              sparks.add(SPARK, clamp(e.x, x - 40, x + 40), e.y + e.r * 0.6, span(-7, 7), span(0, 7), span(12, 28), 1.2, 0.3, PALE, 2, 0.06);
      }
      if (p.eclipse) {
        const k = Math.min(1, p.eclipse / 24, (301 - p.eclipse) / 26),
          r = 205 * (0.4 + 0.6 * k);
        glow(b.over, 5, 240, 235, r, r, ink("#a24bff"), 1.05 * k);
        bend(1, 240, 235, 250, 30 * k);
        lamp(240, 235, 420, ink("#b06bff"), 1.7 * k);
        for (let i = 0; i < 3; i++)
          if (chance(0.95)) {
            const an = rnd() * TAU,
              d = span(130, 205);
            sparks.add(SPARK, 240 + cos(an) * d, 235 + sin(an) * d * 0.8, -cos(an) * d * 0.052 - sin(an) * 3.4, -sin(an) * d * 0.045 + cos(an) * 2.8, span(16, 26), 1, 0.3, ink("#e2a8ff"), 1.5);
          }
      }
    }
    if (g.chorus) {
      const col = ink(g.unison === 4 ? "#ffdc50" : "#85ffff"),
        k = Math.min(1, g.chorus / 16);
      for (const p of g.players)
        if (p.hp) {
          ribbon(b.bolts, [{ x: p.x, y: p.y - 16 }, { x: (p.x + 240) / 2, y: (p.y + 126) / 2 }, { x: 240, y: 142 }], 17, 1, col, 1.1 * k, p.s, 0, 1);
          for (let i = 1; i < 5; i++) lamp(p.x + ((240 - p.x) * i) / 5, p.y + ((142 - p.y) * i) / 5, 130, col, 0.9 * k);
        }
      glow(b.over, 0, 240, 142, 170, 170, col, 1.9 * k);
      glow(b.over, 1, 240, 142, 320 * k, 130, col, 1.6 * k, 0, 0, clock * 0.01, 26, 0.7);
      glow(b.over, 1, 240, 142, 230 * k, 90, col, 1.1 * k, 0, 0, 0.8 - clock * 0.013, 26, 0.7);
      glow(b.over, 2, 240, 142, 240, 240, col, 0.9 * k, (clock * 0.03) % 1, 1, 0, 0.09);
      bend(0, 240, 142, 280, 15 * k, (clock * 0.03) % 1);
      lamp(240, 142, 520, col, 2.6 * k);
    }
    const p = g.players.find((q) => q.s === me);
    if (p && !range) {
      if (lastHp > p.hp && p.hp >= 0) {
        hurt = 1;
        jolt = Math.max(jolt, 5);
      }
      lastHp = p.hp;
    }
  }

  // One colour for everything that hurts, and nothing else wears it. The core
  // tells the kinds apart: white, yellow for heavy, ice blue for stop-and-go.
  const badInk = ["#ff1fa2", "#ff1fa2", "#ff1fa2"];
  function drawThreats(g, me, range) {
    const b = batches,
      t = b.threats;
    for (const d of g.drops) {
      const col = ink(items2[d.k]);
      const srgb = tone(items2[d.k]);
      b.beacons.push(d.x, d.y, 0, 4, 34, 34, 0, 0, srgb[0], srgb[1], srgb[2], 1, 21, (d.i % 7) / 7, 0, 0);
      decal(b.supply, stamp("supply" + d.k, () => ordnance.supplyImage(d.k)), d.x, d.y, 1 + (calm ? 0 : 0.035 * sin(clock * 0.12 + d.i)), 0, [1, 1, 1], 1, 0, 0);
      lamp(d.x, d.y, 80, col, 0.8);
      glow(b.under, 0, d.x, d.y, 38, 38, col, 0.42);
    }
    const lasers = g.lasers || [];
    for (const z of lasers) {
      if (z.a < 0) continue;
      if (z.w !== undefined || z.y > 0) {
        // A beam that starts at a machine: straight down or along its aim.
        const w = z.w || 0,
          L = z.w === undefined ? (724 - z.y) / 2 : 430,
          mx = z.x + sin(w) * L,
          my = (z.y || 0) + cos(w) * L;
        if (z.a <= 55) {
          t.push(mx, my, -w, 1, 28, L + 6, 0, 0, 1, 0.2, 0.3, 1, z.a / 55, 0, 0, 0);
          lamp(z.x, z.y || 0, 70, [1, 0.05, 0.08], 0.4 + (0.7 * z.a) / 55);
        } else {
          const u = (z.a - 55) / 31;
          t.push(mx, my, -w, 2, 38, L + 6, 0, 0, 1, 0.2, 0.3, 1, u, 0, 0, 0);
          for (let i = 0; i < 8; i++)
            lamp(z.x + sin(w) * L * i * 0.25, (z.y || 0) + cos(w) * L * i * 0.25, 150, [1, 0.12, 0.16], 1.7 * (1 - u * u));
        }
        continue;
      }
      if (z.a <= 55) {
        t.push(z.x, 360, 0, 1, 34, 372, 0, 0, 1, 0.2, 0.3, 1, z.a / 55, 0, 0, 0);
        for (let i = 0; i < 5; i++) lamp(z.x, 70 + i * 150, 90, [1, 0.05, 0.08], 0.35 + (0.5 * z.a) / 55);
      } else {
        const u = (z.a - 55) / 31;
        t.push(z.x, 360, 0, 2, 44, 372, 0, 0, 1, 0.2, 0.3, 1, u, 0, 0, 0);
        glow(b.over, 0, z.x, 360, 74, 760, [1, 0.06, 0.12], 0.5 * (1 - u));
        for (let i = 0; i < 10; i++) lamp(z.x, 36 + i * 72, 170, [1, 0.12, 0.16], 1.9 * (1 - u * u));
        if (!calm) for (let i = 0; i < 5; i++) bend(2, z.x, 72 + i * 144, 90, 5, 0, i * 0.3);
        if (chance(0.9))
          for (let i = 0; i < 3; i++)
            sparks.add(SPARK, z.x + span(-18, 18), rnd() * 720, span(-4, 4), span(2, 9), span(10, 22), 1, 0.3, [1, 0.3, 0.2], 1.4, 0.05);
      }
    }
    // Bullets leaving one muzzle overlap: only the first one gets a dark collar.
    const taken = new Set();
    for (const q of g.bad) {
      const spot = (q.x >> 3) * 4096 + (q.y >> 3),
        again = taken.has(spot) ? 1 : 0;
      taken.add(spot);
      const c = tone(badInk[q.k]),
        col = ink(badInk[q.k]),
        R = q.r;
      t.push(q.x, q.y, atan2(q.vx, -q.vy), 0, R * 4.2 + 2, R * 4.2 + 2, 0, 0, c[0], c[1], c[2], 1, R, q.x * 0.05, q.k, again);
      lamp(q.x, q.y, 44, col, 0.6);
      glow(b.under, 0, q.x, q.y, R * 5.2, R * 5.2, col, 0.4);
    }
    if (!range)
      for (const p of [...g.players].sort((a, c) => (a.s === me) - (c.s === me)))
        if (p.hp) t.push(p.x, p.y, 0, 3, 14, 14, 0, 0, 1, 1, 1, p.s === me ? 1 : 0.7, 3.5, p.slow ? 1 : 0, 0, 0);
  }
  const tones = new Map();
  function tone(hex) {
    let v = tones.get(hex);
    if (!v) tones.set(hex, (v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)));
    return v;
  }

  // ---------------------------------------------------------------- passes
  let debug = 0;
  function render(g, me, range, scene) {
    const b = batches,
      T = targets,
      scroll = g.t * 1.74,
      live = range || place.map === g.map,
      common = {
        uView: view,
        uClock: clock % 100000,
        uFlip: 1,
        uShake: shake,
        uSun: scene.sun,
        uKey: scene.key,
        uAmb: scene.amb,
        uRim: scene.rim,
        uScroll: scroll,
        uCap: 0,
      };
    if (dirty) {
      gl.activeTexture(gl.TEXTURE15);
      gl.bindTexture(gl.TEXTURE_2D, textures.stamps);
      gl.generateMipmap(gl.TEXTURE_2D);
      dirty = false;
    }
    sparks.upload();
    bind("uNoise", textures.noise);
    bind("uHull", textures.hulls.tex);
    bind("uHullRelief", textures.hulls.relief);
    bind("uStamp", textures.stamps);
    const pass = (list, name, extra) => {
      if (!list.n) return;
      give(use(name), extra ? { ...common, ...extra } : common);
      list.flush();
    };
    const wipe = (t, a = 0) => {
      draw(t);
      gl.clearColor(0, 0, 0, a);
      gl.clear(gl.COLOR_BUFFER_BIT);
    };
    // Light, shadow and bending maps.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    wipe(T.light);
    pass(b.lamps, "lamp");
    wipe(T.bend);
    pass(b.bends, "bend");
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    wipe(T.shade);
    pass(b.shade, "shade");
    bind("uLight", T.light.tex);
    bind("uShade", T.shade.tex);

    // Terrain.
    draw(T.scene);
    gl.disable(gl.BLEND);
    if (range) {
      give(use("deck"), common);
      fill();
    } else if (live) {
      if (place.since < 0) place.since = performance.now();
      bind("uArt", place.art.tex);
      bind("uRelief", place.art.relief);
      bind("uNear", place.near ? place.near.tex : place.art.tex);
      bind("uNearRelief", place.near ? place.near.relief : place.art.relief);
      bind("uSeam", place.seam);
      const two = !!place.near,
        lod = Math.log2(768 / T.w);
      give(use("terrain"), {
        ...common,
        uLod: Math.max(0, lod),
        uFar: [two ? 1 : 2, 1, 0, 120],
        uFore: [1, 1, 4, 60],
        uPace: [scene.pace?.[0] ?? 1, scene.pace?.[1] ?? 1, two ? 1 : 0, calm ? 0 : (scene.lean ?? 0.035)],
        uLiquid: scene.liquid,
        uDeep: scene.deep || [0, 0, 0],
        uGlow: scene.glow,
        uCloud: scene.cloud,
        uCloudLit: scene.lit,
        uCloudDark: scene.dark,
        uHaze: scene.haze,
        uCast: scene.cast || [0.74, 0.5],
        uFarDim: scene.farDim ?? 1,
        uKnee: scene.knee ?? 1.6,
        uFlash: thunder,
        uFrost: frost,
        uAlarm: alarm,
      });
      fill();
    } else {
      gl.clearColor(0.01, 0.02, 0.05, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    add();
    if (!range && live) {
      const s = scene.sky;
      give(use("sky"), {
        ...common,
        uWind: s.wind,
        uGrain: s.grain,
        uKindW: s.kind,
        uTintW: s.ink,
      });
      gl.bindVertexArray(empty);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, round(s.n * (calm ? 0.4 : level4())));
    }
    // World, back to front.
    pass(b.sky, "strip");
    pass(b.siteAura, "aura");
    pass(b.ground, "hull");
    pass(b.under, "glow");
    pass(b.arms, "strip");
    pass(b.aura, "aura");
    pass(b.air, "hull");
    pass(b.trails, "strip");
    pass(b.flames, "glow");
    pass(b.shots, "stamp", { uPlain: 0 });
    pass(b.bolts, "strip");
    if (b.cap.n) {
      gl.blendEquation(gl.MIN);
      pass(b.cap, "hull", { uCap: 1 });
      gl.blendEquation(gl.FUNC_ADD);
    }
    pass(b.core, "glow");
    sparks.paint(0, common);
    sparks.paint(1, common);
    pass(b.nova, "glow");
    if (b.eyes.n) {
      gl.blendEquation(gl.MIN);
      pass(b.eyes, "glow");
      gl.blendEquation(gl.FUNC_ADD);
    }
    pass(b.jets, "glow");
    pass(b.kit, "stamp", { uPlain: 0 });
    pass(b.crew, "hull");
    pass(b.over, "glow");

    // Bloom pyramid.
    gl.disable(gl.BLEND);
    let src = T.scene;
    const down = use("down");
    T.bloom.forEach((t, i) => {
      bind("uSrc", src.tex);
      draw(t);
      give(down, { uFlip: 1, uTexel: [1 / src.w, 1 / src.h], uFirst: i ? 0 : 1 });
      fill();
      src = t;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const up = use("up");
    for (let i = T.bloom.length - 1; i > 0; i--) {
      const s = T.bloom[i];
      bind("uSrc", s.tex);
      draw(T.bloom[i - 1]);
      give(up, { uFlip: 1, uTexel: [1 / s.w, 1 / s.h], uGain: 0.82 });
      fill();
    }
    gl.disable(gl.BLEND);

    // Finished picture, then the threats on top of it.
    bind("uScene", T.scene.tex);
    bind("uBloom", T.bloom[0].tex);
    bind("uBend", T.bend.tex);
    draw(null);
    const calmAt = (i) => {
      const p = g.players[i];
      return eye > 0 && p?.hp ? [p.x, p.y, eye, 0] : [0, 0, 0, 0];
    };
    give(use("composite"), {
      ...common,
      uEyeA: calmAt(0),
      uEyeB: calmAt(1),
      uEyeC: calmAt(2),
      uEyeD: calmAt(3),
      uFlip: -1,
      uExposure: scene.exposure * (range || !live ? 1 : 0.15 + 0.85 * unit((performance.now() - place.since) / 400)),
      uBloomGain: 0.3,
      uGrade: scene.grade,
      uLift: scene.lift,
      uGain: scene.gain,
      uHurt: range ? 0 : unit(hurt * 0.5 + (lastHp === 1 ? 0.2 + 0.1 * sin(clock * 0.12) : 0)),
      uFrost: frost,
      uGrain: calm ? 0 : 0.035,
      uWhite: white,
      uDebug: debug,
    });
    fill();
    add();
    pass(b.beacons, "threat", { uFlip: -1, uPixel: (view[0] / T.w) * 0.6 });
    pass(b.supply, "stamp", { uFlip: -1, uPlain: 1 });
    pass(b.threats, "threat", { uFlip: -1, uPixel: (view[0] / T.w) * 0.6 });
    gl.bindVertexArray(null);
  }

  // ---------------------------------------------------------------- pacing
  const steps = [1, 0.86, 0.74, 0.62, 0.52];
  let step = 0,
    slow = 0,
    fast = 0,
    patience = 420,
    lastFrameAt = 0,
    last = "",
    average = 16.7;
  const level4 = () => [1, 1, 0.8, 0.6, 0.5][step];
  function pace() {
    const now = performance.now(),
      d = now - lastFrameAt;
    lastFrameAt = now;
    if (d > 700 || d < 2) return;
    average += (Math.min(d, 200) - average) * 0.05;
    // Very late frames count for more, so weak devices settle within seconds.
    if (d > 19.5) slow += d > 70 ? 5 : d > 34 ? 2 : 1;
    else slow = Math.max(0, slow - 0.6);
    fast = d < 18 ? fast + 1 : 0;
    if (slow > 26 && step < steps.length - 1) {
      step++;
      slow = fast = 0;
      patience = Math.min(7200, patience * 2);
    } else if (slow > 100 && average > 45) {
      // Not even the smallest picture keeps up, typically without a real GPU.
      broken = true;
      canvas.remove();
    } else if (fast > patience && step > 0) {
      step--;
      fast = slow = 0;
    }
  }

  function frame(g, me, range = false) {
    if (!gl || lost || broken) return false;
    if (!range && place.asked !== g.map) prepare(g.map);
    // Pictures decode within a moment. The field stays dark until then.
    if (!textures.hulls) return !range;
    try {
      let w, h;
      if (range) {
        view = [270, 440];
        w = 540;
        h = 880;
      } else {
        view = [480, 720];
        pace();
        const box = $("arena"),
          px = box.clientWidth * Math.min(devicePixelRatio || 1, 3) || 960,
          // Small desktop windows are drawn larger and scaled down for clean edges.
          k = (coarse ? Math.min(px, 900) : clamp(px * 1.5, Math.min(px, 1240), Math.max(960, Math.min(px, 1240)))) * steps[step];
        w = Math.max(320, round(k / 4) * 4);
        h = w * 1.5;
      }
      const live = !range && typeof conn !== "undefined" && !!conn && !host && mode === "play",
        stamp = [g.t, g.map, me, w, h, range, !!textures.hulls, place.map].join();
      // Fast displays ask for more frames than the simulation has steps.
      if (!live && stamp === last && performance.now() - place.since > 500) return true;
      last = stamp;
      resize(w, h);
      advance(g, live);
      const s = range || calm ? 0 : Math.min(6, jolt);
      shake = [s * sin(clock * 2), s * cos(clock * 1.7)];
      for (const k in batches) {
        batches[k].n = 0;
        batches[k].last = null;
      }
      const scene = range ? bay : scenes[g.map];
      if (scene.storm && !calm && !g.freeze) storm();
      drawFx(g);
      drawFoes(g);
      drawFinale(g);
      drawRemains(g);
      drawShots(g, me);
      drawCrew(g, me, range);
      drawThreats(g, me, range);
      render(g, me, range, scene);
      return true;
    } catch (e) {
      fault(e);
      return false;
    }
  }
  let nextBolt = 200,
    strike = null;
  function storm() {
    if (clock > nextBolt) {
      nextBolt = clock + span(300, 800);
      thunder = 0.24;
      strike = { x: rnd() * 480, i: floor(rnd() * 900), at: clock };
    }
    if (strike && clock - strike.at < 13) {
      const u = (clock - strike.at) / 13;
      lightning({ x: strike.x, y: -20, x2: strike.x + sin(strike.i) * 130, y2: 330, i: strike.i }, [0.35, 0.5, 0.9], u * 0.9, true);
      lamp(strike.x, 160, 520, [0.6, 0.75, 1], 0.8 * (1 - u));
    } else if (clock < nextBolt - 1000) nextBolt = clock + 200;
  }
  boot();
  return {
    prepare,
    frame,
    // Renders the firing range and copies it onto the hangar's own canvas.
    range(c, g) {
      if (!frame(g, 0, true)) return false;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(canvas, 0, 0, c.canvas.width, c.canvas.height);
      return true;
    },
    canvas: () => canvas,
    on: () => !!gl && !lost && !broken && !!textures.hulls,
    // Nothing left to wait for on this map, also when the plain field draws it.
    ready: (map) => {
      if (!gl || lost || broken) return !!gallery.strip(map);
      prepare(map);
      return !!textures.hulls && place.map === map;
    },
    context: () => gl,
    set debug(v) {
      debug = v;
    },
    info: () => ({ w: targets?.w, h: targets?.h, step, average: +average.toFixed(2), sparks: sparks.count(), lost, broken }),
  };
})();
