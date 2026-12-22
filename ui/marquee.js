"use strict";
// Light and air over the title picture: burning engines, cloud streaming past the
// jet, glints on the sea. The layer only adds light (CSS blend mode "screen") and
// never reads the picture, so it also runs from file://. Without WebGL2 the
// picture simply stands still.
(() => {
  const canvas = $("glare"),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
    coarse = matchMedia("(pointer: coarse)").matches,
    // Outline of the jet in the picture's own 1672 x 941 pixels.
    jet = [
      681, 835, 745, 700, 830, 560, 905, 440, 882, 440, 885, 348, 940, 318, 885, 300, 830, 225, 715, 148, 728, 130,
      790, 130, 1040, 215, 1025, 165, 1050, 155, 1160, 172, 1177, 105, 1215, 93, 1220, 190, 1270, 178, 1335, 205,
      1340, 245, 1385, 225, 1410, 205, 1480, 215, 1505, 190, 1620, 20, 1668, 5, 1600, 245, 1672, 250, 1672, 515,
      1450, 520, 1340, 545, 1360, 600, 1290, 645, 1245, 640, 1250, 590, 1225, 570, 1100, 640, 930, 725, 760, 800,
    ];
  const vertex = `#version 300 es
out vec2 p;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);p=c*vec2(1672.,941.);gl_Position=vec4(c.x*2.-1.,1.-c.y*2.,0.,1.);}`;
  const fragment = `#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform float t;uniform sampler2D mask;
float hash(vec2 v){v=fract(v*vec2(.1031,.1137));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x*7.13);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float cloud(vec2 v){return noise(v)*.5+noise(v*2.03+7.1)*.27+noise(v*4.1+3.7)*.15+noise(v*8.3+1.9)*.08;}
const vec2 air=vec2(.7507,-.6606),side=vec2(.6606,.7507);
vec3 burn(vec2 at,float len,float wide,float seed){
  vec2 q=p-at;float y=dot(q,air)/len,x=dot(q,side)/wide;if(y<-.05||y>1.||abs(x)>3.)return vec3(0.);
  float n=noise(vec2(x*1.3+seed,y*4.-t*11.))-.5,w=mix(1.,.3,y)*(1.+n*.7),fade=smoothstep(-.03,.05,y);
  float body=exp(-x*x/(w*w*.5))*pow(1.-y,1.5)*fade,core=exp(-x*x/(w*w*.09))*pow(1.-y,2.6)*fade;
  float rings=pow(.5+.5*cos(y*34.-.4),5.)*core*smoothstep(.65,.1,y);
  return vec3(.08,.46,1.)*body*1.05+vec3(.62,.93,1.)*(core*.8+rings*.75);}
void main(){
  float ship=texture(mask,p/vec2(1672.,941.)).r,open=1.-ship,a=dot(p,air),b=dot(p,side),flick=.88+.12*sin(t*31.)*sin(t*17.3);
  vec3 c=(burn(vec2(1338.,212.),350.,37.,1.)+burn(vec2(1480.,208.),270.,31.,5.)*.9)*open*flick;
  c+=burn(vec2(1316.,48.),64.,7.,9.)*.8+burn(vec2(1356.,82.),60.,7.,13.)*.8;
  vec2 h=(p-vec2(1452.,140.))/vec2(330.,250.);
  c+=vec3(.08,.4,1.)*exp(-dot(h,h)*2.2)*.42*flick+vec3(.3,.75,1.)*exp(-dot(h,h)*9.)*ship*.35*flick;
  // Cloud rushing past, first behind the jet, then a few thin veils in front.
  float room=smoothstep(380.,900.,p.x),low=smoothstep(60.,620.,p.y);
  float far=smoothstep(.5,.82,cloud(vec2(a*.0026-t*.34,b*.0074)));
  float near=smoothstep(.58,.9,cloud(vec2(a*.0014-t*.62+40.,b*.0042+t*.02)));
  c+=vec3(.62,.8,1.)*far*open*(.12+.26*low)*room+vec3(.75,.88,1.)*near*.3*mix(.35,1.,room);
  // Thin streaks of speed.
  float lane=floor(b/7.),k=hash(vec2(lane,3.)),run=fract(a*.00065-t*(.55+.6*k)+k*9.);
  c+=vec3(.7,.9,1.)*step(.8,k)*smoothstep(0.,.012,run)*smoothstep(.13,.012,run)*exp(-pow((fract(b/7.)-.5)*4.,2.))*open*.42*mix(.25,1.,room);
  // Sunlight sweeping over the hull and glittering on the water.
  float sweep=(a-(fract(t/7.5)*2600.-1000.))/70.;
  c+=vec3(1.,.96,.86)*exp(-sweep*sweep)*ship*.24;
  vec2 s=(p-vec2(1062.,806.))/vec2(170.,62.),cell=floor(p/6.);float g=hash(cell);
  c+=vec3(1.,.97,.85)*step(.5,g)*pow(max(0.,sin(t*(1.5+3.*g)+g*60.)),14.)*exp(-dot(s,s)*1.6)*smoothstep(.5,.1,length(fract(p/6.)-.5))*open*1.3;
  o=vec4(c+(hash(p+fract(t))-.5)/255.,1.);
}`;
  let gl, at;
  function build() {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return false;
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn("Title light off:", gl.getProgramInfoLog(program));
      return false;
    }
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    at = gl.getUniformLocation(program, "t");
    const shape = document.createElement("canvas");
    shape.width = 418;
    shape.height = 235;
    const c = shape.getContext("2d");
    c.fillRect(0, 0, 418, 235);
    c.scale(0.25, 0.25);
    c.fillStyle = "#fff";
    c.beginPath();
    for (let i = 0; i < jet.length; i += 2) c.lineTo(jet[i], jet[i + 1]);
    c.fill();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shape);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return true;
  }
  let scale = coarse ? 0.45 : 0.62,
    last = 0,
    late = 0;
  function size() {
    canvas.width = Math.round(1672 * scale);
    canvas.height = Math.round(941 * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function draw(now) {
    gl.uniform1f(at, (now / 1000) % 3600);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function frame(now) {
    // Panels blur this picture and the field covers it, so it rests behind them.
    if (mode === "home" && !gl.isContextLost()) {
      const d = now - last;
      if (d > 12) {
        if (last && d < 500) late = Math.max(0, late + (d > 25 ? 1 : -0.4));
        last = now;
        draw(now);
        if (late > 40) {
          late = 0;
          scale *= 0.7;
          if (scale < 0.2) return;
          size();
          draw(now);
        }
      }
    } else last = 0;
    requestAnimationFrame(frame);
  }
  canvas.addEventListener("webglcontextlost", () => (canvas.hidden = true));
  try {
    if (!build()) return canvas.remove();
    size();
    draw(3000);
    if (!calm) requestAnimationFrame(frame);
  } catch (e) {
    console.warn("Title light off:", e.message);
    canvas.remove();
  }
})();
