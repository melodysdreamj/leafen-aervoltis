"use strict";
// GLSL for the WebGL2 field renderer in stagecraft.js. Positions are field
// units (480x720, y down). Every colour is linear light until composite().
const shaders = (() => {
  const head = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
#define PI 3.14159265
#define TAU 6.2831853
float sat(float x){return clamp(x,0.,1.);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
  const noise = `
uniform sampler2D uNoise;
vec4 noise(vec2 p){return textureLod(uNoise,p,0.);}
float fbm(vec2 p){return noise(p).r*.62+noise(p*2.7+.31).g*.27+noise(p*6.1+.67).r*.11;}
vec3 fire(float t){t=clamp(t,0.,1.25);return vec3(1.45,.27,.03)*t+vec3(1.,.72,.14)*t*t*t+vec3(.12,.3,.4)*pow(t,6.);}
`;
  // Light arrives as one small additive buffer. Its slope gives a direction.
  const lamps = `
uniform sampler2D uLight;
vec3 lampDir(vec2 uv,out vec3 tint){
  const vec2 e=vec2(1.6/192.,1.6/288.);
  tint=textureLod(uLight,uv,0.).rgb;float full=lum(tint);
  float a=lum(textureLod(uLight,uv+vec2(e.x,0.),0.).rgb),b=lum(textureLod(uLight,uv-vec2(e.x,0.),0.).rgb);
  float c=lum(textureLod(uLight,uv+vec2(0.,e.y),0.).rgb),d=lum(textureLod(uLight,uv-vec2(0.,e.y),0.).rgb);
  tint/=1.+full*.95;return normalize(vec3(vec2(a-b,c-d)*4.2/(full+.02),.75));
}
`;
  const full = `#version 300 es
out vec2 vUV;uniform float uFlip;
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUV=p*vec2(.5,.5*uFlip)+.5;gl_Position=vec4(p,0.,1.);}`;
  // Offscreen targets keep field row 0 at texture v=0, the screen flips once.
  const place = `
uniform vec2 uView;uniform vec2 uShake;uniform float uFlip;
vec4 clip(vec2 p){p+=uShake;return vec4(p.x/uView.x*2.-1.,(p.y/uView.y*2.-1.)*uFlip,0.,1.);}
`;

  // Panels are stacked with an overlap, the cut follows a stored line.
  const locate = `
uniform sampler2D uSeam;
const float PANEL=640.,OVER=93.75,STEP=546.25;
struct Spot{vec2 uv;float flip;};
float turned(float n,float allow){return allow*step(.5,hash(n*.731+allow*3.7));}
Spot locate(vec2 p,float scroll,vec4 set){
  float d=scroll-p.y+set.w+720.,n=floor(d/STEP),e=d-n*STEP;
  float x=clamp(p.x/480.,0.,1.),f=turned(n,set.y),which=set.x>1.5?mod(n,2.):0.,y=PANEL-e;
  if(e<OVER){
    float g=turned(n-1.,set.y),row=which*2.+abs(f-g);
    float cut=textureLod(uSeam,vec2(f>.5?1.-x:x,(row+set.z+.5)/8.),0.).r*OVER;
    if(OVER-e>=cut){y=OVER-e;f=g;which=set.x>1.5?1.-which:0.;}
  }
  Spot s;s.flip=1.-2.*f;
  s.uv=vec2(f>.5?1.-x:x,(which+clamp(y/PANEL,.001,.999))/set.x);
  return s;
}
`;

  const terrain = `${head}${noise}${lamps}${locate}
in vec2 vUV;out vec4 o;
uniform sampler2D uArt,uRelief,uNear,uNearRelief,uShade;
uniform vec2 uView,uShake,uCast;uniform float uClock,uScroll,uLod,uFlash,uFrost,uAlarm,uFarDim,uKnee;
uniform vec4 uFar,uFore;           // panels, may flip, seam row, offset
uniform vec4 uPace;                // far speed, near speed, near present, lean
uniform vec3 uSun,uKey,uAmb;uniform vec4 uHaze;
uniform vec4 uLiquid;              // kind, wave scale, sheen, swell
uniform vec3 uDeep;uniform vec4 uGlow; // emission strength, threshold, flicker, dimming
uniform vec4 uCloud;uniform vec3 uCloudLit,uCloudDark; // cover, opacity, scale, pace
float cover(vec2 p){
  vec2 q=(p-vec2(0.,uScroll*uCloud.w))/uCloud.z;
  float a=noise(q*.23+vec2(uClock*.00006,0.)).r,b=noise(q*.71+vec2(-uClock*.0001,.4)).g,c=noise(q*2.3+.7).r;
  return smoothstep(1.-uCloud.x,1.-uCloud.x+.34,a*.62+b*.29+c*.13);
}
vec3 surface(vec3 alb,vec3 n,vec3 ldir,vec3 ltint,float shadow){
  float key=max(0.,dot(n,uSun))/uSun.z;
  float d=max(0.,dot(n,ldir))*1.25;
  return alb*(uAmb+uKey*mix(1.,key,.85)*shadow+ltint*(d+.16));
}
void main(){
  vec2 p=vUV*uView-uShake;
  vec3 ltint,ldir=lampDir(vUV,ltint);
  float ground=textureLod(uShade,vUV,0.).r;
  float shadow=1.-ground*uCast.x;
  if(uCloud.y>0.)shadow*=1.-.5*cover(p+vec2(34.,52.))*min(1.,uCloud.y*1.6);
  float farScroll=uScroll*uPace.x;
  Spot s=locate(p,farScroll,uFar);
  vec4 rel=textureLod(uRelief,s.uv,max(0.,uLod));
  float wet=rel.a;
  // Tall ground leans away from the middle of the view as it scrolls past.
  // Only broad shapes may lean: sharp height steps would tear the picture.
  vec4 mass=textureLod(uRelief,s.uv,5.);
  vec2 q=p-(p-vec2(240.,330.))*(mass.b-.35)*uPace.w*(1.-mass.a);
  vec3 n=vec3(0.,0.,1.),wave=vec3(0.);float foam=0.;
  float wy=p.y-farScroll;
  if(uLiquid.x>.5&&wet>.02){
    vec2 w=vec2(p.x,wy)/uLiquid.y;
    vec4 a=noise(w*.9+vec2(uClock*.0007,uClock*.0011)),b=noise(w*1.9+vec2(-uClock*.0013,uClock*.0006)+.37);
    vec2 slope=vec2(a.r-a.g,b.r-b.g)+.6*vec2(b.g-a.r,a.g-b.r);
    wave=vec3(slope,a.b);
    q+=slope*wet*(uLiquid.x>1.5?3.4:4.6);
    if(uLiquid.w>0.)q+=vec2(sin(wy*.05+uClock*.021),cos(p.x*.041+uClock*.017))*uLiquid.w*wet;
  }
  s=locate(q,farScroll,uFar);
  vec3 alb=textureLod(uArt,s.uv,max(0.,uLod)).rgb;
  vec4 r2=textureLod(uRelief,s.uv,max(0.,uLod));
  n=vec3((r2.xy*2.-1.)*vec2(s.flip,1.)*1.5,1.);
  n=normalize(mix(n,vec3(wave.xy*2.1,1.),wet*step(.5,uLiquid.x)*step(uLiquid.x,1.5)));
  float top=max(alb.r,max(alb.g,alb.b)),chroma=top-min(alb.r,min(alb.g,alb.b));
  vec3 c;
  if(uLiquid.x>1.5){
    // Lava: a crust drifting over bright melt, lighting the rock around it.
    float crust=noise(vec2(q.x,q.y-farScroll-uClock*.12)/150.).r*.6+wave.z*.4;
    float pulse=.8+.35*sin(uClock*.03+crust*9.);
    c=surface(alb*(1.-wet*.8),n,ldir,ltint,shadow);
    c+=alb*alb*wet*uGlow.x*(.35+1.5*smoothstep(.72,.3,crust))*pulse;
    c+=vec3(1.,.24,.04)*alb*textureLod(uRelief,s.uv,5.).a*1.6*pulse;
  }else{
    float lamp=smoothstep(uGlow.y,uGlow.y+.35,top)*smoothstep(.08,.4,chroma);
    float cell=hash2(floor(s.uv*vec2(96.,128.)));
    float beat=1.-uGlow.z*step(.82,cell)*(.5+.5*sin(uClock*(.05+cell*.2)+cell*40.));
    vec3 body=mix(alb,uDeep*(.35+top*1.5)+alb*.55,wet*.55*step(.5,uLiquid.x));
    c=surface(body,n,ldir,ltint,shadow);
    c+=alb*lamp*uGlow.x*beat;
    if(wet>.02&&uLiquid.x>.5){
      // Sun glitter, sky colour on the slopes and lamps mirrored in the water.
      vec3 h=normalize(uSun+vec3(0.,.22,1.));
      float g=pow(max(0.,dot(normalize(vec3(wave.xy*3.4,1.)),h)),70.);
      float glint=g*smoothstep(.35,.8,wave.z+.2);
      c+=uKey*glint*uLiquid.z*wet*shadow;
      c+=uCloudLit*wet*.045*smoothstep(-.1,.5,wave.x+wave.y)*uLiquid.z;
      vec3 far=textureLod(uLight,vUV+wave.xy*vec2(.05,.09)+vec2(0.,-.012),0.).rgb;
      c+=far/(1.+lum(far)*.6)*wet*(.09+.42*pow(sat(1.-abs(wave.x-wave.y)*3.2),6.));
      float shoal=smoothstep(.12,.5,alb.g)*wet;
      c+=vec3(.25,.9,.85)*shoal*pow(sat(1.-abs(wave.x-wave.y)*4.5),6.)*.22*shadow;
    }
  }
  c*=uGlow.w*uFarDim;c/=1.+lum(c)*uKnee;
  if(uPace.z>.5){
    // A nearer sheet: sunset clouds or the shipyard, with its own shadow.
    float ns=uScroll*uPace.y;
    Spot t=locate(p,ns,uFore);
    vec4 nr=textureLod(uNearRelief,t.uv,5.5);
    vec2 np=p-(p-vec2(240.,330.))*(nr.b-.4)*uPace.w;
    t=locate(np,ns,uFore);
    vec4 near=textureLod(uNear,t.uv,max(0.,uLod));
    nr=textureLod(uNearRelief,t.uv,max(0.,uLod));
    Spot u=locate(p+vec2(-16.,-22.),ns,uFore);
    c*=1.-.62*textureLod(uNear,u.uv,2.5).a;
    vec3 nalb=near.rgb/max(near.a,.02);
    vec3 nn=normalize(vec3((nr.xy*2.-1.)*vec2(t.flip,1.)*1.3,1.));
    vec3 nc=surface(nalb,nn,ldir,ltint,1.-ground*uCast.y);
    float nt=max(nalb.r,max(nalb.g,nalb.b)),nm=nt-min(nalb.r,min(nalb.g,nalb.b));
    nc+=nalb*smoothstep(uGlow.y,uGlow.y+.4,nt)*smoothstep(.15,.5,nm)*uGlow.x*.35;
    nc*=uGlow.w;nc/=1.+lum(nc)*uKnee;c=mix(c,nc,near.a);
  }
  if(uCloud.y>0.){
    float a=cover(p);
    if(a>.003){
      float b=cover(p-vec2(9.,13.));
      vec3 col=mix(uCloudDark,uCloudLit,sat(.45+(a-b)*1.7+(1.-a)*.2))+ltint*.35;
      c=mix(c,col,a*uCloud.y);
    }
  }
  c=mix(c,uHaze.rgb,uHaze.a*(.55+.45*noise(vec2(p.x,p.y-uScroll*1.2)/520.).r));
  c+=uCloudLit*uFlash*(.35+.65*cover(p*1.3));
  if(uFrost>0.){
    vec2 w=vec2(p.x,p.y-uScroll);float ice=noise(w/210.+noise(w/90.).rg*.12).r,vein=smoothstep(.035,0.,abs(ice-.5))+smoothstep(.02,0.,abs(noise(w/120.).g-.5));
    c=mix(c,vec3(.10,.30,.52)*(lum(c)*2.4+.10)+vec3(.35,.7,1.)*vein*.16,uFrost*.72);
  }
  c=mix(c,vec3(lum(c))*vec3(1.35,.24,.16),uAlarm*.42);
  o=vec4(max(c,0.),1.);
}`;

  // Firing range: a wet hangar deck that shows off every light source.
  const deck = `${head}${noise}${lamps}
in vec2 vUV;out vec4 o;uniform vec2 uView;uniform float uClock,uScroll;uniform sampler2D uShade;
void main(){
  vec2 p=vUV*uView,w=vec2(p.x-uView.x*.5,p.y-uScroll);
  vec3 tint,dir=lampDir(vUV,tint);
  vec2 cell=abs(fract(w/45.)-.5)*45.;float seam=smoothstep(1.4,.2,22.5-max(cell.x,cell.y));
  float id=hash2(floor(w/45.)),grain=noise(w/90.).r,scuff=noise(w/31.+.4).g;
  float rivet=smoothstep(1.5,.8,length(cell-18.5));
  vec3 n=normalize(vec3((noise(w/60.).rg-noise(w/60.+.02).rg)*1.6+sign(fract(w/45.)-.5)*seam*.5,1.));
  vec3 alb=mix(vec3(.018,.028,.05),vec3(.036,.052,.085),id*.6+grain*.4)*(1.-seam*.65)+rivet*.02;
  float wet=smoothstep(.46,.68,scuff+grain*.35);
  float strip=smoothstep(1.1,.3,abs(abs(w.x)-103.))*(.6+.4*step(.35,fract(w.y/26.)));
  float lane=smoothstep(.9,.2,abs(w.x))*step(.5,fract(w.y/60.));
  float sh=1.-textureLod(uShade,vUV,0.).r*.75;
  float beam=exp(-pow(abs(p.x-uView.x*.5)/95.,2.));
  vec3 c=alb*(vec3(.5,.62,.85)+vec3(.9,1.1,1.4)*beam)*sh+alb*tint*(max(0.,dot(n,dir))*1.5+.3);
  c+=textureLod(uLight,vUV+n.xy*.06,0.).rgb*(.012+.05*wet);
  c+=vec3(.05,.42,.8)*strip*.55+vec3(.9,.55,.12)*lane*.05;
  o=vec4(c,1.);
}`;

  // One pass that turns painted colour into a slope map and a liquid mask.
  const relief = `${head}
in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uTexel;uniform float uMode,uCut,uReach;uniform vec4 uKind;uniform vec2 uLane;
float wet(vec3 c){
  float m=max(c.r,max(c.g,c.b))+.004;
  if(uKind.x<.5)return 0.;
  if(uKind.x<1.5)return smoothstep(uCut*1.35,uCut,m)*smoothstep(uKind.y,uKind.z,(c.b*uKind.w+c.g*(1.-uKind.w)-c.r)/m)*smoothstep(-.02,.1,(c.b-c.g*.42)/m);
  return smoothstep(uKind.y,uKind.z,c.r)*smoothstep(.45,.8,(c.r-c.b)/m);
}
float height(vec2 uv){
  vec4 t=textureLod(uSrc,uv,1.);
  if(uMode<.5)return t.a*(.55+.45*sqrt(lum(t.rgb/max(t.a,.05))));
  if(uMode>1.5)return t.a*(.35+.65*sqrt(lum(t.rgb/max(t.a,.05))));
  return (1.-wet(t.rgb))*(.42+.58*sqrt(lum(t.rgb)));
}
void main(){
  vec2 g=vec2(0.),side=vec2(0.);float mid=0.;
  for(int i=0;i<16;i++){
    float a=(float(i)+.5)*TAU/16.;vec2 d=vec2(cos(a),sin(a));
    float r0=height(vUV+d*uTexel*2.2*uReach),r1=height(vUV+d*uTexel*6.*uReach),r2=height(vUV+d*uTexel*15.*uReach);
    g+=d*(r0*1.15+r1*.8+r2*(uMode<.5?1.05:.7));mid+=r1+r2;
  }
  g/=8.;mid/=32.;
  vec4 c=textureLod(uSrc,vUV,0.);
  vec3 n=normalize(vec3(-g*(uMode<.5?1.5:1.25),1.));
  float w=0.;
  if(uMode>.5&&uMode<1.5){for(int j=0;j<9;j++){vec2 k=vec2(float(j%3)-1.,float(j/3)-1.);w+=wet(textureLod(uSrc,vUV+k*uTexel*2.,1.).rgb);}w*=smoothstep(uLane.x-.02,uLane.x+.02,vUV.x)*smoothstep(uLane.y+.02,uLane.y-.02,vUV.x)/9.;}
  o=vec4(n.xy*.5+.5,mid,uMode<.5?c.a:w);
}`;

  // Straight to premultiplied colour, before any filtering happens.
  const soak = `${head}
in vec2 vUV;out vec4 o;uniform sampler2D uSrc;
void main(){vec4 c=texelFetch(uSrc,ivec2(gl_FragCoord.xy),0);o=vec4(c.rgb*c.a,c.a);}`;

  const hullV = `${head}${place}
layout(location=0) in vec4 aPos;   // x, y, rotation, roll
layout(location=1) in vec4 aSize;  // half width, half height, blur level, seed
layout(location=2) in vec4 aUV;    // atlas rectangle
layout(location=3) in vec4 aTint;
layout(location=4) in vec4 aState; // flash, heat, ice, dissolve
out vec2 vTex;out vec2 vField;out vec2 vLocal;out vec4 vTint;out vec4 vState;out vec4 vTurn;out float vSeed;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);
  vLocal=c*2.-1.;
  vec2 q=vLocal*aSize.xy;q.x*=cos(aPos.w);q=rot(aPos.z)*q;
  vTex=aUV.xy+c*aUV.zw;vField=(aPos.xy+q)/uView;
  vTint=aTint;vState=aState;vTurn=vec4(cos(aPos.z),sin(aPos.z),sin(aPos.w),aSize.z);vSeed=aSize.w;
  gl_Position=clip(aPos.xy+q);
}`;
  const hullF = `${head}${noise}${lamps}
in vec2 vTex;in vec2 vField;in vec2 vLocal;in vec4 vTint;in vec4 vState;in vec4 vTurn;in float vSeed;out vec4 o;
uniform sampler2D uHull,uHullRelief;uniform vec3 uSun,uKey,uAmb,uRim;uniform float uClock,uCap;
void main(){
  vec4 t=texture(uHull,vTex,-.35);
  if(t.a<.004)discard;
  vec3 alb=t.rgb/t.a;vec4 rel=texture(uHullRelief,vTex,-.5);
  float tone=lum(alb);alb=max(mix(vec3(tone),alb,1.16),0.)*mix(.62,1.1,smoothstep(.0,.26,tone));
  vec2 s=rel.xy*2.-1.;s=vec2(vTurn.x*s.x-vTurn.y*s.y,vTurn.y*s.x+vTurn.x*s.y);
  vec3 n=normalize(vec3(s*1.55+vec2(vTurn.z*.9,0.),1.));
  vec3 tint,dir=lampDir(vField,tint);
  float key=max(0.,dot(n,uSun)),metal=smoothstep(.12,.55,lum(alb));
  vec3 h=normalize(uSun+vec3(0.,0.,1.));
  float spec=pow(max(0.,dot(n,h)),26.)*metal;
  float edge=pow(1.-n.z,1.6);
  // Hulls share one level of light on every stage and only borrow its hue.
  vec3 sky=uAmb/(lum(uAmb)+.01)*.17,sun=mix(vec3(1.),uKey/(lum(uKey)+.01),.55)*.62;
  vec3 c=alb*(sky+sun*key)+sun*spec*.3;
  c+=(alb*.9+.03)*tint*(pow(max(0.,dot(n,dir)),1.4)*1.25+.08);
  c+=(uRim*.6+alb*.8)*edge*.2*max(0.,.55-n.y*.8);
  // A lit contour keeps dark hulls readable over dark ground.
  float skin=smoothstep(.96,.45,textureLod(uHull,vTex,vTurn.w).a);
  c+=(mix(uRim,vec3(1.),.35)*.5+alb*.8)*skin*(.03+.2*sat(.3-s.y*.6-s.x*.35))*vTint.a;
  // Painted lamps, cores and canopies carry their own light.
  float top=max(alb.r,max(alb.g,alb.b)),chroma=top-min(alb.r,min(alb.g,alb.b));
  float hot=smoothstep(.42,.86,alb.r)*smoothstep(.36,.75,chroma)*step(alb.b,.42)*smoothstep(.75,.1,alb.g);
  float glass=smoothstep(.45,.8,alb.b)*smoothstep(.3,.6,alb.b-alb.r)*smoothstep(.35,.7,alb.g);
  float green=smoothstep(.35,.8,alb.g)*smoothstep(.3,.65,alb.g-alb.r);
  c+=alb*(hot*1.1*(.8+.25*sin(uClock*.11+vSeed))+glass*.85+green*.4);
  // Damage: soot first, then heat creeping along the panel lines.
  float crack=noise(vTex*7.+vSeed*.13).r*.65+noise(vTex*19.+vSeed).g*.35;
  float burn=vState.y;
  c*=1.-.62*smoothstep(1.-burn*.75,1.3-burn*.6,crack);
  float vein=smoothstep(.11,0.,abs(crack-.52))*smoothstep(.3,.95,burn)+smoothstep(.74-burn*.2,.92,crack)*smoothstep(.45,1.,burn)*.7;
  c+=fire(vein*(.65+.3*sin(uClock*.16+crack*17.)))*.9;
  c=mix(c,vec3(.34,.72,1.05)*(lum(c)*1.7+.16)+spec*.9,vState.z*.6);
  c+=(alb*1.5+vec3(.5,.42,.3)*(edge*1.4+.12))*vState.x;
  float a=t.a;
  if(vState.w>0.){
    float d=noise(vTex*11.+vSeed*.21).r*.7+noise(vTex*31.).g*.3,k=vState.w*1.15-.06;
    a*=smoothstep(k-.02,k+.03,d);
    c+=fire(1.3*smoothstep(k+.2,k,d));
  }
  c*=vTint.rgb;a*=vTint.a;
  // The ceiling for everything that shines on a big hull: a brightly lit copy of
  // itself. Blended with MIN, so its painting survives any amount of gunfire.
  if(uCap>.5){o=vec4(c*1.25+alb*.3+.03+tint*(.03+alb*.25)+30.*smoothstep(.95,.25,t.a),1.);return;}
  o=vec4(c*a,a);
}`;
  // A thin line of light around a hull, a little larger than the hull itself.
  const auraV = `${head}${place}
layout(location=0) in vec4 aPos;layout(location=1) in vec4 aSize;layout(location=2) in vec4 aUV;layout(location=3) in vec4 aTint;layout(location=4) in vec4 aState;
out vec2 vTex;out vec4 vTint;flat out vec2 vStep;flat out vec4 vRect;
void main(){vRect=vec4(aUV.xy,aUV.xy+aUV.zw);
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,grow=(aSize.xy+3.5)/aSize.xy,q=c*(aSize.xy+3.5);
  q.x*=cos(aPos.w);q=rot(aPos.z)*q;vTex=aUV.xy+aUV.zw*(c*grow*.5+.5);vStep=aUV.zw/(aSize.xy*2.);vTint=aTint;gl_Position=clip(aPos.xy+q);
}`;
  const auraF = `${head}
in vec2 vTex;in vec4 vTint;flat in vec2 vStep;flat in vec4 vRect;out vec4 o;uniform sampler2D uHull;
// Samples outside the own rectangle would show a neighbour on the sheet.
float cover(vec2 p,float l){vec2 k=step(vRect.xy,p)*step(p,vRect.zw);return textureLod(uHull,p,l).a*k.x*k.y;}
void main(){
  float line=0.,soft=0.;
  for(int i=0;i<12;i++){float a=float(i)*TAU/12.;vec2 d=vec2(cos(a),sin(a))*vStep;
    line=max(line,cover(vTex+d*1.05,1.));soft+=cover(vTex+d*2.4,2.2);}
  float k=smoothstep(.35,.75,line);
  o=vec4(vTint.rgb*(k+soft/12.*.35),k*.8)*vTint.a;
}`;
  const shadeF = `${head}
in vec2 vTex;in vec2 vField;in vec2 vLocal;in vec4 vTint;in vec4 vState;in vec4 vTurn;in float vSeed;out vec4 o;uniform sampler2D uHull;
void main(){float a=0.;vec2 e=vec2(1.,1.2)/220.;for(int i=0;i<4;i++)a+=textureLod(uHull,vTex+vec2(i&1,i>>1)*e-e*.5,vTurn.w).a;
o=vec4(a*.25*vTint.a);}`;

  // Vector art from ordnance.js, lifted into light where it is nearly white.
  const stampV = `${head}${place}
layout(location=0) in vec4 aPos;layout(location=1) in vec4 aSize;layout(location=2) in vec4 aUV;layout(location=3) in vec4 aTint;layout(location=4) in vec4 aState;
out vec2 vTex;out vec4 vTint;out vec4 vState;out vec2 vLocal;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vLocal=c*2.-1.;vec2 q=rot(aPos.z)*(vLocal*aSize.xy);
vTex=aUV.xy+c*aUV.zw;vTint=aTint;vState=aState;gl_Position=clip(aPos.xy+q);}`;
  const stampF = `${head}
in vec2 vTex;in vec4 vTint;in vec4 vState;in vec2 vLocal;out vec4 o;uniform sampler2D uStamp;uniform float uPlain;
void main(){
  vec4 t=texture(uStamp,vTex,-.4);if(t.a<.004)discard;
  vec3 c=t.rgb/t.a;
  if(uPlain>.5){o=vec4(c,1.)*t.a*vTint.a;return;}
  c*=c*(.45+.55*max(c.r,max(c.g,c.b)));
  float white=smoothstep(.45,.95,min(c.r,min(c.g,c.b)));
  c=c*(1.+vState.x)+mix(vec3(1.),vTint.rgb*2.2,.6)*white*vState.y;
  o=vec4(c*t.a,t.a*mix(1.,smoothstep(.02,.7,t.a),vState.z))*vTint.a;
}`;

  // One quad, many kinds of light.
  const glowV = `${head}${place}
layout(location=0) in vec4 aPos;   // x, y, rotation, kind
layout(location=1) in vec4 aSize;  // half width, half height, progress, seed
layout(location=2) in vec4 aTint;  // linear colour, opacity
layout(location=3) in vec4 aMore;
out vec2 vP;out vec4 vTint;out vec4 vMore;out vec4 vBox;flat out int vKind;out vec2 vField;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=c;vKind=int(aPos.w+.5);vTint=aTint;vMore=aMore;vBox=aSize;
vec2 f=aPos.xy+rot(aPos.z)*(c*aSize.xy);vField=f/uView;gl_Position=clip(f);}`;
  const glowF = `${head}${noise}
in vec2 vP;in vec4 vTint;in vec4 vMore;in vec4 vBox;flat in int vKind;in vec2 vField;out vec4 o;uniform float uClock;uniform vec2 uView;
float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.866)),p.x);}
vec4 hexes(vec2 p){vec2 s=vec2(1.,1.732);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);
return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw+.5);}
void main(){
  vec2 p=vP;float r=length(p),u=vBox.z,seed=vBox.w,a=atan(p.y,p.x);vec3 col=vTint.rgb;float k=vTint.a;vec3 c=vec3(0.);float cov=0.;
  if(vKind==0){ // soft light
    float f=max(0.,1.-r);c=col*(f*f*f*.75+pow(f,9.)*1.5);
  }else if(vKind==1){ // lens flare
    float f=max(0.,1.-r),h=exp(-abs(p.y)*vMore.x)*pow(max(0.,1.-abs(p.x)),2.),v=exp(-abs(p.x)*vMore.x)*pow(max(0.,1.-abs(p.y)),2.)*vMore.y;
    c=col*(h+v)*.9+vec3(1.)*(h*h+v*v)*.9+col*pow(f,6.)*1.6;
  }else if(vKind==2){ // blast ring
    float n=noise(vec2(a*.4774648,seed*.37)+u*.21).r-.5,R=.93*u+n*.05*(1.-u),w=vMore.x*(.35+u);
    float d=r-R,edge=exp(-d*d/(w*w*.12))*.9,skirt=exp(-max(0.,-d)/(w*2.4))*step(d,0.)*(.3+.7*noise(vec2(a*.95493,u*.5+seed)).g);
    float fine=smoothstep(.012,0.,abs(d+w*.45))*.7;
    c=(col*(edge*1.6+skirt*.6)+vec3(1.)*(pow(edge,4.)*.9+fine*.35))*(1.-u)*(1.2-u*.4);
  }else if(vKind==3){ // engine flame, runs along +y
    float y=(p.y+1.)*.5,n=noise(vec2(p.x*.16+seed,y*.55-uClock*.045)).r-.5,m=noise(vec2(p.x*.31+seed,y*1.1-uClock*.083)).g-.5;
    float w=mix(.62,.05,pow(y,.7))*(1.+n*.7*y),x=abs(p.x+m*.4*y),body=smoothstep(w,w*.15,x)*smoothstep(1.,.35,y+n*.35);
    float core=smoothstep(w*.55,0.,x)*smoothstep(.62,.05,y),dia=pow(sat(cos(y*46.-.6)*.5+.5),5.)*core*smoothstep(.55,.12,y);
    c=col*body*2.1*smoothstep(0.,.05,y)+mix(col,vec3(1.),.7)*(core*2.6+dia*2.4);
  }else if(vKind==4){ // energy shield
    float f=smoothstep(1.,.985,r);float z=sqrt(max(0.,1.-r*r));vec2 s=p/(.55+z*.75);
    vec4 h=hexes(s*vMore.x+vec2(0.,uClock*.004));float line=smoothstep(.055,.0,.5-hex(h.xy));
    float twinkle=.35+.65*pow(noise(h.zw*.071+uClock*.0016).r,2.);
    float rim=pow(1.-z,3.2),sweep=pow(sat(1.-abs(fract(uClock*.008+seed)-(p.y*.5+.5))*7.),2.);
    c=col*f*(rim*1.5+line*(.18+.7*rim+sweep*.8)*twinkle+.008)+vec3(1.)*f*pow(rim,3.)*.6;
    c+=col*f*vMore.y*(line*.9+rim*.8+.04);
  }else if(vKind==5){ // singularity
    vec2 q=rot(-.38)*p;float R=.235,rr=r+(noise(vec2(a*.318,uClock*.0021)).r-.5)*.02;
    vec2 d=vec2(q.x,q.y*3.5);float dr=length(d),da=atan(d.y,d.x);
    float swirl=noise(vec2(da*.31831+uClock*.0052/(dr+.12),dr*.85-uClock*.0012)).r*.65+noise(vec2(da*.63662+uClock*.012/(dr+.12),dr*1.9)).g*.45;
    float disc=smoothstep(.31,.42,dr)*smoothstep(1.02,.45,dr)*pow(swirl+.22,2.4);
    float dop=1.+.65*sin(da+1.2),front=step(0.,q.y);
    float halo=exp(-abs(rr-R*1.12)*46.)*1.8+exp(-max(0.,rr-R)*7.5)*.42;
    float arcs=pow(sat(noise(vec2(a*.4774648+uClock*.002,r*1.6-uClock*.004)).g-.32),2.)*smoothstep(1.,.35,r)*2.2;
    vec3 hot=mix(col,vec3(1.,.82,.96),sat(disc*.9));
    float hole=smoothstep(R*1.03,R*.95,rr);
    c=(col*halo+vec3(1.)*exp(-abs(rr-R*1.05)*120.)*1.6+col*arcs)*(1.-hole)+hot*disc*dop*3.4*max(front,1.-hole);
    cov=max(hole,smoothstep(1.,.2,r)*.42);
  }else if(vKind==6){ // field bubble: gravity well or ward
    float f=smoothstep(1.,.96,r);float tw=a+uClock*.02+r*vMore.x;
    float arms=pow(sat(noise(vec2(tw*.4774648,r*.5-uClock*.0025)).r*1.35-.28),2.);
    float rim=exp(-pow((r-.9)*13.,2.)),tick=smoothstep(.7,1.,cos(a*9.+uClock*.03));
    c=col*f*(arms*1.5*smoothstep(0.,.5,r)+rim*(1.05+tick*1.4)+.05)+vec3(1.)*rim*tick*.6;
    float hole=vMore.y*smoothstep(.36,.3,r);c*=1.-hole;c+=col*vMore.y*exp(-abs(r-.38)*30.)*2.;cov=hole*.95+f*.12;
  }else if(vKind==7){ // burning ground
    float n=noise(vec2(p.x*.33+seed,p.y*.33+uClock*.012)).r*.62+noise(vec2(p.x*.83-seed,p.y*.83+uClock*.026)).g*.4;
    float m=sat(1.05-r*r*.95+(n-.55)*1.7)*smoothstep(1.,.62,r);
    float t=m*m*.74;c=mix(fire(t),col*t*2.4+vec3(1.)*pow(t,4.)*1.2,vMore.x);cov=m*.35;
  }else if(vKind==8){ // fireball core
    float t=u,n=noise(p*.36+seed-vec2(0.,uClock*.003)).r*.6+noise(p*.95+seed*1.7+t*.3).g*.4;
    float R=.42+.5*sqrt(t),d=R-r+(n-.5)*(.55+t*.5),m=smoothstep(0.,.35,d);
    float heat=m*(1.02*pow(1.-t,1.25)+.1)*(.5+n*.8)*smoothstep(-.1,.5,d+.25*(1.-t));
    c=mix(fire(heat),col*heat*2.6+vec3(1.4)*pow(heat,3.),vMore.x);cov=m*(1.-t)*.85;
  }else if(vKind==9){ // vertical lance, runs along y
    float y=p.y*vBox.y,x=p.x*vBox.x,n=noise(vec2(x*.0071+.2,(y+uClock*17.)*.0021)).r-.5,m=noise(vec2(x*.021,(y+uClock*29.)*.0047)).g-.5;
    float w=vMore.x*(1.+n*.35),ax=abs(x+n*9.);
    float core=smoothstep(w*.34,w*.16,ax),body=exp(-pow(ax/(w*.62),2.)),skin=exp(-pow((ax-w*.9)/(3.+m*3.),2.));
    float rush=smoothstep(.12,.42,m)*exp(-pow(ax/(w*1.15),2.));
    float mouth=smoothstep(-1.,-.96,-p.y);
    c=(vec3(1.,1.,1.)*core*3.2+col*body*2.3+col*skin*1.25+mix(col,vec3(1.),.6)*rush*2.2)*(.92+.08*sin(uClock*1.3))*mouth;cov=core*.6;
  }else if(vKind==10){ // solar wave
    float n=noise(vec2(a*.6366,r*1.3-u*2.1)).r,f=noise(vec2(a*1.5915,r*3.1-u*4.)).g,R=u*1.05;
    float front=smoothstep(R,R-.05,r)*smoothstep(R-.5,R-.01,r),tongue=sat(n*1.25+f*.55-.62);
    c=fire(front*(.18+tongue*1.35))*(1.-u*u)*.8+vec3(1.,.8,.45)*exp(-pow((r-R+.02+n*.02)*34.,2.))*(1.-u)*1.1;
    c+=col*exp(-r*9.)*(1.-u)*1.4;cov=front*tongue*.4*(1.-u);
  }else if(vKind==11){ // frost bloom
    float s=0.;for(int i=0;i<3;i++){float b=a+float(i)*TAU/6.;vec2 q=vec2(cos(b),sin(b))*r;float stem=smoothstep(.014,.0,abs(q.y));
      float br=smoothstep(.013,0.,abs(abs(q.y)-fract(abs(q.x)*7.)*.09))*step(abs(q.y),.1);s=max(s,(stem+br*.8)*smoothstep(u,u-.16,abs(q.x)));}
    c=mix(col,vec3(1.),.45)*s*2.4*(1.-u*u)+col*exp(-pow((r-u)*9.,2.))*(1.-u)*1.8;
  }else if(vKind==12){ // wings of light, mirrored
    vec2 q=vec2(abs(p.x),p.y);float s=0.;
    for(int i=0;i<7;i++){float f=float(i)/6.;float an=mix(-1.15,.55,f)+.14*sin(uClock*.05+f*2.);vec2 d=vec2(cos(an),sin(an)),z=q-vec2(.03,.05*f);
      float l=dot(z,d),w=dot(z,vec2(-d.y,d.x)),len=mix(.98,.42,f)*vMore.x;float blade=smoothstep(.052*(1.-l/len*.6),.0,abs(w+l*l*.12))*smoothstep(0.,.1,l)*smoothstep(len,len*.55,l);s+=blade*(1.-f*.35);}
    float flow=.6+.7*noise(vec2(q.x*.5-uClock*.012,q.y*.6)).r;
    c=col*s*flow*1.9+vec3(1.)*pow(sat(s*.62),3.)*1.6+col*exp(-r*6.)*1.4;
  }else if(vKind==13){ // charge ring for rescue
    float ring=exp(-pow((r-.86)*26.,2.)),turn=step(fract(a/TAU+.25),vMore.x);
    c=col*(ring*(.22+turn*2.2)+smoothstep(1.,.98,r)*.05+exp(-pow((r-fract(uClock*.012))*12.,2.))*.35);
    cov=smoothstep(.92,.86,r)*.35;
  }else if(vKind==14){ // hyperspace streaks for overdrive and bombardment
    float x=p.x,y=(p.y+1.)*.5;float w=exp(-pow(x*(3.+9.*(1.-u)),2.)),n=noise(vec2(x*.35+seed,y*.7-uClock*.05)).r;
    c=(col*w*(1.+n*1.6)+vec3(1.)*exp(-pow(x*(9.+20.*u),2.))*3.)*(1.-u)*smoothstep(0.,.08,y);cov=0.;
  }else if(vKind==15){ // scorch
    float n=noise(p*.4+seed).r;float m=smoothstep(1.,.35,r+(n-.5)*.9);cov=m*.82;c=fire(smoothstep(.55,.95,noise(p*.7+seed*2.).g)*m*vMore.x)*.9;
  }else if(vKind==16){ // the calm eye of an ultimate, a ceiling blended with MIN
    o=vec4((col*.2+.035)*exp(r*r*6.+(1.-k)*5.),1.);return;
  }
  float e=smoothstep(1.,.9,max(abs(p.x),abs(p.y)));
  o=vec4(c*k*(vKind==9?1.:e),cov*k*(vKind==9?1.:e));
}`;

  const bendF = `${head}${noise}
in vec2 vP;in vec4 vTint;in vec4 vMore;in vec4 vBox;flat in int vKind;in vec2 vField;out vec4 o;uniform float uClock;
void main(){
  float r=length(vP);vec2 d=vP/max(r,.001);float u=vBox.z;vec2 w=vec2(0.);
  if(vKind==0){float x=(r-u*.95)/(.1+.12*u);w=d*exp(-x*x)*(1.-u)*vTint.a;}
  else if(vKind==1){w=-d*vTint.a*smoothstep(1.,.3,r)*r*r*.34/(r*r*r+.012);}
  else{vec4 n=noise(vP*.22+vec2(vBox.w,-uClock*.02));w=(n.rg-.5)*vTint.a*smoothstep(1.,.2,r);}
  o=vec4(w,0.,1.);
}`;
  const lampF = `${head}
in vec2 vP;in vec4 vTint;in vec4 vMore;in vec4 vBox;flat in int vKind;in vec2 vField;out vec4 o;
void main(){float r=min(1.,length(vP)),f=1.-r*r;o=vec4(vTint.rgb*f*f*vTint.a/(1.+r*r*5.),0.);}`;

  const stripV = `${head}${place}
layout(location=0) in vec4 aPos;layout(location=1) in vec4 aTint;layout(location=2) in vec2 aKind;
out vec2 vP;out vec4 vTint;out vec2 vKind;
void main(){vP=aPos.zw;vTint=aTint;vKind=aKind;gl_Position=clip(aPos.xy);}`;
  const stripF = `${head}${noise}
in vec2 vP;in vec4 vTint;in vec2 vKind;out vec4 o;uniform float uClock;
void main(){
  float v=abs(vP.y),u=vP.x;vec3 col=vTint.rgb,c;float a=0.;int k=int(vKind.x+.5);
  if(k==0){ // trail: u runs from the head to the tail
    float n=noise(vec2(u*.9-uClock*.02,vP.y*.2+vKind.y)).r;
    float t=1.-u;c=col*pow(max(0.,1.-v),1.6)*t*(.75+.7*n)+mix(col,vec3(1.),.65)*exp(-v*v*26.)*t*t*1.5;
  }else if(k==1){ // plasma beam, u in field units
    float n=noise(vec2(u*.0052-uClock*.031,vP.y*.21+vKind.y)).r-.5,m=noise(vec2(u*.013-uClock*.055,vP.y*.5+vKind.y)).g-.5;
    float x=abs(vP.y+n*.34);
    c=col*exp(-x*x*5.5)*1.35+col*smoothstep(.06,0.,abs(x-.42-m*.4))*1.5+vec3(1.)*exp(-x*x*95.)*2.6+mix(col,vec3(1.),.5)*smoothstep(.16,.42,m)*exp(-x*x*12.)*2.;
  }else if(k==2){ // electric arc
    c=col*exp(-v*v*7.)*.95+col*exp(-v*v*42.)*2.2+vec3(1.)*exp(-v*v*240.)*4.;
  }else if(k==3){ // armoured strut
    float seg=abs(fract(u/13.)-.5)*2.,s=sqrt(max(0.,1.-vP.y*vP.y));vec3 m=mix(vec3(.05,.06,.09),vec3(.33,.37,.46),s*sat(.6-vP.y*.5));
    m*=.55+.45*smoothstep(.12,.2,seg);m+=vec3(1.4,.62,.1)*smoothstep(.2,.12,v)*(.6+.6*step(.5,fract(u/26.-uClock*.03)));
    c=m;a=smoothstep(1.,.92,v);c*=a;
  }else if(k==4){ // vapour
    float n=noise(vec2(u*1.4+vKind.y,vP.y*.3)).r;c=col*(1.-v*v)*(1.-u)*(.3+n);a=0.;
  }else{ // aiming line
    c=col*(exp(-v*v*30.)*1.4+exp(-v*v*5.)*.3);
  }
  o=vec4(c*vTint.a,a*vTint.a);
}`;

  // Every particle is a closed formula of its birth record.
  const sparkV = `${head}${place}
layout(location=0) in vec4 aFrom;  // x, y, vx, vy
layout(location=1) in vec4 aTime;  // birth, life, size at birth, size at death
layout(location=2) in vec4 aTint;  // colour, strength
layout(location=3) in vec4 aType;  // kind, seed, drag, gravity
uniform float uClock,uPass;uniform sampler2D uLight;
out vec2 vP;out vec4 vTint;out float vU;flat out int vKind;out float vSeed;out vec3 vLamp;
void main(){
  float t=uClock-aTime.x,u=t/aTime.y;int k=int(aType.x+.5);vKind=k;vU=u;vSeed=aType.y;vP=vec2(0.);vTint=vec4(0.);vLamp=vec3(0.);
  bool solid=k==2||k==3||k==5;
  if(u<0.||u>=1.||(solid?uPass>.5:uPass<.5)){gl_Position=vec4(2.,2.,0.,1.);return;}
  float g=aType.z,e=exp(-g*t);
  vec2 pos=aFrom.xy+aFrom.zw*(g>.0001?(1.-e)/g:t);pos.y+=.5*aType.w*t*t;
  vec2 vel=aFrom.zw*e+vec2(0.,aType.w*t);
  if(k==1)pos+=vec2(sin(t*.07+aType.y*9.),cos(t*.053+aType.y*17.))*t*.16;
  float size=mix(aTime.z,aTime.w,k==2||k==3?sqrt(u):u);
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=c;vec2 q;
  if(k==0){float sp=length(vel);vec2 d=sp>.001?vel/sp:vec2(0.,1.);float len=size*1.3+min(sp*2.6,34.)*(1.-u*.4);q=d*c.y*len+vec2(-d.y,d.x)*c.x*size;}
  else{float a=aType.y*TAU+t*(aType.y-.5)*(k==5?.42:.04);q=rot(a)*c*size;}
  vTint=aTint;
  if(k==2||k==3)vLamp=textureLod(uLight,pos/uView,0.).rgb;
  gl_Position=clip(pos+q);
}`;
  const sparkF = `${head}${noise}
in vec2 vP;in vec4 vTint;in float vU;flat in int vKind;in float vSeed;in vec3 vLamp;out vec4 o;uniform vec3 uAmb;
void main(){
  float r=length(vP),u=vU;vec3 col=vTint.rgb;vec3 c=vec3(0.);float a=0.;
  if(vKind==0){
    float w=exp(-vP.x*vP.x*5.),l=smoothstep(-1.,.75,vP.y)*smoothstep(1.,.8,vP.y),h=(1.-u);
    c=(col*w*1.5+vec3(1.,.9,.75)*exp(-vP.x*vP.x*26.)*h*1.6)*l*h*vTint.a;
  }else if(vKind==1){
    float f=max(0.,1.-r);c=(col*f*f*1.6+vec3(1.)*pow(f,7.)*2.)*(1.-u)*vTint.a*(.65+.35*sin(vSeed*90.+u*37.));
  }else if(vKind==2){
    float n=noise(vP*.19+vSeed).r*.6+noise(vP*.52+vSeed*3.+u*.12).g*.4;
    float m=smoothstep(.05+u*.62,.55+u*.5,(1.-r)*.72+n*.62);a=m*vTint.a*pow(1.-u,1.1);
    float lit=.55+.45*sat(-vP.y*.7-vP.x*.4+n);c=(col*(uAmb+.35)*lit+vLamp*.30*(col+.12))*a;
  }else if(vKind==3){
    float n=noise(vP*.2+vSeed).r*.6+noise(vP*.6+vSeed*5.-u*.2).g*.42,m=smoothstep(.02,.4,(1.-r)*(1.15-u*.35)+(n-.62)*(.8+u*.9));
    float heat=m*pow(1.-u,1.6)*(.5+n*.85)*1.35;vec3 smoke=(vec3(.045,.04,.05)*(uAmb*1.6+.5)+vLamp*.10);
    a=m*vTint.a*smoothstep(1.,.45,u);heat*=.74;c=(mix(fire(heat),col*heat*2.3+vec3(1.1)*pow(heat,3.),step(.5,vTint.a-1.))+smoke*smoothstep(.15,.6,u))*min(a,1.);a=min(a,1.)*.92;
  }else if(vKind==4){
    float f=max(0.,1.-r);c=col*pow(f,2.2)*vTint.a*sin(u*PI);
  }else if(vKind==5){
    vec2 q=vP;float an=atan(q.y,q.x),edge=.62+.3*noise(vec2(an*.31831,vSeed)).r;float m=smoothstep(edge,edge-.09,r);
    float glow=smoothstep(edge-.4,edge,r)*(1.-u);a=m*smoothstep(1.,.85,u);c=(vec3(.05,.052,.065)*(1.-q.y*.6)+col*glow*vTint.a*(1.-u))*a;
  }else{ // ring glint
    float d=exp(-pow((r-.75)*12.,2.));c=col*d*(1.-u)*vTint.a;
  }
  o=vec4(c,a);
}`;

  // Weather has no state at all: hashed positions wrapped around the view.
  const skyV = `${head}${place}
uniform float uClock,uScroll,uKindW;uniform vec4 uWind;uniform vec4 uGrain; // size, length, spin, depth
out vec2 vP;out float vA;out float vSeed;out float vDepth;
void main(){
  float i=float(gl_InstanceID),a=hash(i+1.),b=hash(i*1.7+7.),d=hash(i*2.3+3.),z=mix(1.-uGrain.w,1.,d*d);
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=c;vSeed=a;vDepth=z;
  vec2 v=uWind.xy*z;vec2 pos=vec2(a*(uView.x+80.),b*(uView.y+80.))+v*uClock+vec2(sin(uClock*.018*(1.+a)+b*30.),0.)*uWind.z*z;
  pos=mod(pos,uView+80.)-40.;
  float s=uGrain.x*z*(.7+.6*b);vec2 dir=normalize(uWind.xy+vec2(.0001,0.));vec2 q;
  if(uGrain.z>0.){float t=uClock*(.03+.05*a)*uGrain.z+b*20.;q=rot(t)*(c*vec2(s,s*(.35+.6*abs(sin(t*1.7+a*9.)))));}
  else q=dir*c.y*(s+uGrain.y*z)+vec2(-dir.y,dir.x)*c.x*s;
  vA=uWind.w*(.35+.65*z);gl_Position=clip(pos+q);
}`;
  const skyF = `${head}
in vec2 vP;in float vA;in float vSeed;in float vDepth;out vec4 o;uniform vec3 uTintW;uniform float uKindW,uClock;
void main(){
  float r=length(vP);
  if(uKindW<.5){float f=exp(-vP.x*vP.x*6.)*smoothstep(1.,.2,abs(vP.y));o=vec4(uTintW*f*vA,0.);}
  else if(uKindW<1.5){float f=smoothstep(1.,.1,r);o=vec4(uTintW*f*vA,f*vA*.35);}
  else if(uKindW<2.5){ // petal
    vec2 q=vP;float w=.62*sqrt(max(0.,1.-q.y*q.y))*(1.-.35*q.y)-.22*smoothstep(.75,1.,q.y)*step(abs(q.x),.22);
    float m=smoothstep(w,w-.14,abs(q.x))*step(abs(q.y),.98);vec3 c=mix(vec3(1.,.36,.62),vec3(1.,.82,.9),sat(q.y*.5+.5+vSeed*.3));o=vec4(c*uTintW*m*vA,m*vA);}
  else{float f=max(0.,1.-r);o=vec4(uTintW*(f*f*.8+pow(f,8.)*2.)*vA*(.5+.5*sin(uClock*.09+vSeed*60.)),0.);}
}`;

  const downF = `${head}
in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uTexel;uniform float uFirst;
vec3 s(float x,float y){return textureLod(uSrc,vUV+vec2(x,y)*uTexel,0.).rgb;}
vec3 knee(vec3 c){float m=max(c.r,max(c.g,c.b));return c/(1.+m*.06)*smoothstep(.55,1.5,m);}
void main(){
  vec3 a=s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.),b=s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.),c=s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.);
  vec3 r=a*.03125+b*.0625+c*.125+s(0.,0.)*.125;o=vec4(uFirst>.5?knee(r):r,1.);
}`;
  const upF = `${head}
in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uTexel;uniform float uGain;
vec3 s(float x,float y){return textureLod(uSrc,vUV+vec2(x,y)*uTexel,0.).rgb;}
void main(){vec3 c=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.);o=vec4(c/16.*uGain,1.);}`;

  const composite = `${head}
in vec2 vUV;out vec4 o;uniform sampler2D uScene,uBloom,uBend,uNoise;uniform vec2 uView;
uniform float uClock,uExposure,uBloomGain,uHurt,uFrost,uGrain,uWhite;uniform vec4 uGrade; // saturation, contrast, vignette, warmth
uniform vec3 uLift,uGain;uniform float uDebug;uniform vec4 uEyeA,uEyeB,uEyeC,uEyeD; // pilots during an ultimate
float spot(vec4 e,vec2 p){vec2 d=(p-e.xy)/44.;return e.z*min(1.,1.5*exp(-dot(d,d)));}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 at=vUV*uView;float eye=max(max(spot(uEyeA,at),spot(uEyeB,at)),max(spot(uEyeC,at),spot(uEyeD,at)));
  vec2 b=textureLod(uBend,vUV,0.).rg/uView*(1.-eye),uv=clamp(vUV-b,.001,.999);
  float split=min(length(b*uView)*.09,1.6);vec2 ca=split*b*.6;
  vec3 c=vec3(textureLod(uScene,uv-ca,0.).r,textureLod(uScene,uv,0.).g,textureLod(uScene,uv+ca,0.).b);
  vec3 g=textureLod(uBloom,uv,0.).rgb;
  c+=g*uBloomGain*(1.-.86*eye);
  if(uDebug>.5){o=vec4(sqrt(c),1.);return;}
  vec2 v=(vUV-.5)*vec2(1.05,.95);float vig=1.-uGrade.z*smoothstep(.22,.78,length(v));
  float white=uWhite*(1.-.8*eye);c*=uExposure*vig*(1.+white*3.2);c+=white*white*.35;
  c=mix(vec3(lum(c)),c,uGrade.x);
  c=c*uGain+uLift*(1.-sat(lum(c)*3.));
  c=max(c,0.);
  // Mostly per channel, partly by luminance, so hot colour keeps its hue.
  vec3 t=film(c);float l=lum(c);vec3 h=c*(film(vec3(l)).r/max(l,.0001));c=mix(t,min(h,1.),.35);
  c=pow(c,vec3(1./2.2));
  c=mix(c,c*c*(3.-2.*c),uGrade.y);
  float edge=smoothstep(.34,.72,length((vUV-.5)*vec2(1.12,1.)));
  c=mix(c,vec3(.85,.05,.08),edge*uHurt);
  if(uFrost>0.){float n=textureLod(uNoise,vUV*vec2(1.6,2.4),0.).b*.6+textureLod(uNoise,vUV*vec2(5.,7.5),0.).b*.4;
    float ice=smoothstep(.25,.95,edge*1.25+n*.55-.42)*uFrost;c=mix(c,vec3(.72,.9,1.),ice*.5);c+=vec3(.8,.95,1.)*pow(n,6.)*ice;}
  float d=textureLod(uNoise,gl_FragCoord.xy/256.+fract(uClock*vec2(.61803,.7548)),0.).a-.5;
  c+=d*(uGrain*(1.-lum(c)*.6)+1.6/255.);
  o=vec4(c,1.);
}`;

  // Threats skip bloom, bending and grading. They are drawn on the finished
  // picture with a dark collar, so nothing can wash them out.
  const threatV = `${head}${place}
layout(location=0) in vec4 aPos;layout(location=1) in vec4 aSize;layout(location=2) in vec4 aTint;layout(location=3) in vec4 aMore;
out vec2 vP;out vec4 vTint;out vec4 vMore;out vec4 vBox;flat out int vKind;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=c*aSize.xy;vKind=int(aPos.w+.5);vTint=aTint;vMore=aMore;vBox=aSize;
gl_Position=clip(aPos.xy+rot(aPos.z)*(c*aSize.xy));}`;
  const threatF = `${head}${noise}
in vec2 vP;in vec4 vTint;in vec4 vMore;in vec4 vBox;flat in int vKind;out vec4 o;uniform float uClock,uPixel;
vec4 over(vec4 a,vec3 c,float k){return vec4(mix(a.rgb,c,k),k+a.a*(1.-k));}
void main(){
  vec4 z=vec4(0.);float r=length(vP),px=uPixel;vec3 col=vTint.rgb;
  if(vKind==0){ // round bullet, tail points along -y of the quad
    float R=vMore.x;
    float shade=smoothstep(R+11.,R+2.,r)*.42*(1.-vMore.w);z=vec4(vec3(0.),shade);
    float tail=smoothstep(R*.95*(1.-vP.y/(R*4.2)),0.,abs(vP.x))*step(0.,vP.y)*smoothstep(R*4.,R*.6,vP.y);
    z=over(z,col,tail*.62);
    z=over(z,vec3(.03,.0,.05),smoothstep(R+4.7+px,R+4.7-px,r)*(1.-vMore.w));
    z=over(z,vec3(1.,.93,.98),smoothstep(R+3.1+px,R+3.1-px,r));
    float pulse=.5+.5*sin(uClock*.22+vMore.y);
    z=over(z,mix(col,vec3(1.),.12*pulse),smoothstep(R+2.15+px,R+2.15-px,r));
    float a=atan(vP.y,vP.x);
    if(vMore.z>1.5){float s=.5+.5*cos(a*6.+uClock*.05);z=over(z,vec3(.02,.42,.82),smoothstep(R+.6+px,R+.6-px,r));z=over(z,vec3(.82,1.,1.),smoothstep(R*(.5+.32*s)+px,R*(.5+.32*s)-px,r));}
    else if(vMore.z>.5){z=over(z,vec3(1.,.78,.16),smoothstep(R+.7+px,R+.7-px,r));z=over(z,vec3(1.,.98,.86),smoothstep(R*.74+px,R*.74-px,r));}
    else{z=over(z,vec3(1.,.5,.8),smoothstep(R+.5+px,R+.5-px,r));z=over(z,vec3(1.,.97,.93),smoothstep(R*.76+px,R*.76-px,r));}
    z=over(z,vec3(1.),smoothstep(1.3+px,1.3-px,length(vP+vec2(R*.28,R*.34)))*.9);
  }else if(vKind==1){ // aiming corridor
    float x=abs(vP.x),y=vP.y+uClock*1.5,t=vMore.x;
    float hatch=step(.5,fract((vP.x+vP.y*.8-uClock*.9)/15.));
    z=vec4(vec3(1.,.16,.2)*1.,(.055+.10*hatch*t)*smoothstep(16.5,15.5,x));z.rgb=vec3(1.,.16,.2);
    float dash=step(.42,fract(y/16.));z=over(z,vec3(0.),smoothstep(2.4,1.2,abs(x-16.))*.45*dash);
    z=over(z,vec3(1.,.5,.38),smoothstep(.75+px,.75-px,abs(x-16.))*dash);
    float w=1.7+t*1.1;z=over(z,vec3(0.),smoothstep(w+2.6,w,x)*.5);z=over(z,vec3(1.,.14,.28),smoothstep(w+px,w-px,x));
    z=over(z,vec3(1.),smoothstep(.62+px,.62-px,x));
    float run=fract(t*3.2);float py=(vP.y/vBox.y)*.5+.5;z=over(z,vec3(1.,.95,.85),smoothstep(w+px,w-px,x)*smoothstep(.10,0.,abs(py-run)));
  }else if(vKind==2){ // firing beam
    float n=noise(vec2(vP.x*.008,(vP.y-uClock*26.)*.0035)).r-.5,x=abs(vP.x+n*3.),u=vMore.x;
    float w=mix(27.,21.,sat(u*4.))*smoothstep(1.,.86,u);
    z=vec4(vec3(1.,.05,.2),smoothstep(w+14.,w*.6,x)*.6);
    z=over(z,vec3(1.,.09,.27),smoothstep(w,w*.72,x));z=over(z,vec3(1.,.62,.5),smoothstep(w*.72,w*.4,x));z=over(z,vec3(1.,.985,.95),smoothstep(w*.46,w*.3,x));
    z=over(z,vec3(.45,.0,.09),smoothstep(1.5,.6,abs(x-w))*.8);
  }else if(vKind==3){ // hitbox
    float R=vMore.x;z=vec4(vec3(0.),smoothstep(R+6.,R+1.,r)*.42);
    z=over(z,vec3(.01,.07,.17),smoothstep(R+1.7+px,R+1.7-px,r));z=over(z,vec3(1.),smoothstep(R+px,R-px,r));
    if(vMore.y>0.){float ring=smoothstep(.65+px,.65-px,abs(r-8.5))*step(.2,fract(atan(vP.y,vP.x)/TAU*4.+uClock*.006));z=over(z,vec3(.62,1.,1.),ring*vMore.y);}
  }else if(vKind==4){ // supply beacon behind a pickup
    float R=vMore.x,a=atan(vP.y,vP.x);z=vec4(vec3(0.),smoothstep(R+8.,R*.6,r)*.45);
    float w=fract(uClock*.014+vMore.y);z=over(z,col,exp(-pow((r-R*(.75+w*.75))/1.5,2.))*(1.-w)*.75);
    float arc=smoothstep(1.15,.55,abs(r-R*1.02))*step(.62,fract(a/TAU*2.+uClock*.009));z=over(z,mix(col,vec3(1.),.55),arc);
  }
  z.a*=vTint.a;o=vec4(z.rgb*z.a,z.a);
}`;
  return {
    terrain: [full, terrain],
    deck: [full, deck],
    relief: [full, relief],
    soak: [full, soak],
    hull: [hullV, hullF],
    shade: [hullV, shadeF],
    aura: [auraV, auraF],
    stamp: [stampV, stampF],
    glow: [glowV, glowF],
    bend: [glowV, bendF],
    lamp: [glowV, lampF],
    strip: [stripV, stripF],
    spark: [sparkV, sparkF],
    sky: [skyV, skyF],
    down: [full, downF],
    up: [full, upF],
    composite: [full, composite],
    threat: [threatV, threatF],
  };
})();
