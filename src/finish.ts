import { Vector3, CanvasTexture, DoubleSide, ShaderMaterial, Vector4 } from 'three'

// Studio reflections stay fixed as the visitor rotates the drink.
const vertexShader = `
uniform vec4 shape,fill;
varying vec3 p, N, V;
void main(){
  p=position;
  vec3 surface=position;
  #if LAYER > 0
    float y=LAYER==1?position.y*fill.x:fill.x+position.y*fill.y;
    float t=clamp(y/(shape.y-.157),0.,1.);
    float radius=shape.x*mix(shape.z,1.,pow(t,shape.w))-.056;
    surface=vec3(position.x*radius,y,position.z*radius);
  #endif
  vec4 eye=modelViewMatrix*vec4(surface,1.);
  N=normalize(normalMatrix*normal);
  V=-eye.xyz;
  gl_Position=projectionMatrix*eye;
}`
const common = `
varying vec3 p, N, V;
float sat(float x){return clamp(x,0.,1.);}
float bell(float d,float w){return exp(-d*d/(w*w));}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 q){
  float v=0.;
  for(int i=0;i<5;i++){v+=noise(q)*exp2(-float(i)-1.);q=mat2(1.7,1.1,-1.1,1.7)*q+3.1;}
  return v;
}
`

function surfaceArt() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const ctx = canvas.getContext('2d')!
  ctx.translate(384, 384)
  ctx.scale(3.84, 3.84)
  ctx.fillStyle = 'black'
  ctx.fillRect(-100, -100, 200, 200)
  // Stacked tulip, with concentric lines drawn through the crema.
  function leaf(w: number, y: number, h: number, color: string) {
    ctx.beginPath()
    ctx.moveTo(0, y + h)
    for (const d of [-1, 1]) {
      ctx.bezierCurveTo(
        d * w * 0.83,
        y + h * 0.92,
        d * w * 1.21,
        y - h * 0.25,
        d * w * 0.79,
        y - h * 0.41,
      )
      ctx.bezierCurveTo(d * w * 0.53, y - h * 0.53, d * w * 0.16, y - h * 0.36, 0, y)
      if (d === -1) ctx.moveTo(0, y + h)
    }
    ctx.fillStyle = color
    ctx.fill()
  }
  for (let i = 0; i < 5; i++) {
    const y = 3 - i * 7,
      w = 84 - i * 8,
      h = 70 - i * 5.35
    leaf(w, y, h, 'white')
    leaf(w - 3, y - 6, h + 1, i < 2 ? '#553' : '#111')
  }
  leaf(47, -26, 55, 'white')
  leaf(42, -33, 50, 'black')
  leaf(32, -45, 46, 'white')
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.moveTo(-3, -49)
  ctx.quadraticCurveTo(-3, 42, 0, 82)
  ctx.quadraticCurveTo(2, 38, 3, -49)
  ctx.fill()
  const t = new CanvasTexture(canvas)
  t.flipY = false
  return t
}

export function finishes() {
  const art = surfaceArt()
  const uniforms = {
    shape: { value: new Vector4(1, 2.215, 1, 1) },
    fill: { value: new Vector4() },
    styleId: { value: 0 },
    milk: { value: 0.75 },
    impact: { value: new Vector4(0, 0, 0, 1) },
    dilution: { value: 0 },
    waterFlow: { value: 0 },
    drops: { value: Array.from({ length: 5 }, () => new Vector3(0, 0, 10)) },
    dose: { value: 0 },
    shot: { value: 0 },
    strength: { value: 0 },
    flow: { value: 0 },
    time: { value: 0 },
    froth: { value: 0.3 },
    roast: { value: 0 },
    art: { value: art },
  }
  function shader(fragmentShader: string, transparent = false, deform = 0) {
    return new ShaderMaterial({
      uniforms,
      vertexShader,
      defines: { LAYER: deform },
      fragmentShader: common + fragmentShader,
      transparent,
      depthWrite: !transparent,
      side: DoubleSide,
    })
  }
  const porcelain = shader(`
  void main(){
    vec3 n=normalize(N),v=normalize(V);
    float r=length(p.xz);
    float light=sat(dot(n,normalize(vec3(-.48,.82,.36))));
    vec3 color=mix(vec3(.56,.40,.30),vec3(1.,.974,.913),light);
    color*=.54+.46*smoothstep(.26,.62,r);
    color+=.23*pow(sat(dot(reflect(-v,n),normalize(vec3(.6,.74,-.28)))),36.);
    float trim=bell(r-.974,.006)+.65*bell(r-.948,.003);
    color=mix(color,vec3(.75,.45,.17)+.24*sin(n.x*7.),trim);
    gl_FragColor=vec4(color,1.);
  }`)
  const glass = shader(
    `uniform vec4 shape;
  void main(){
    vec3 n=normalize(N), v=normalize(V);
    float x=n.x, y=p.y;
    float edge=pow(1.-abs(dot(n,v)),3.);
    float rim=smoothstep(shape.y-.045,shape.y,y);
    float base=1.-smoothstep(.125,.18,y);
    float inside=step(.001,-dot(n,v));
    float slit=bell(x+.72,.047)*.43+bell(x+.79,.009)*.68+bell(x+.6,.016)*.21+
        bell(x-.87,.034)*.69+bell(x-.53,.013)*.16+bell(x+.32,.17)*.12;
    float light=slit*(.73+.27*sin(y*2.8))+.7*bell(x+.965,.01)+.46*edge;
    float dark=.83*bell(abs(x)-.925,.026)+.27*bell(x-.75,.11);
    float refl=sin(9.*n.y+3.*x+1.4*sin(9.*x));
    float facets=sin(x*23.+4.*sin(x*9.)+n.y*9.);
    float bands=smoothstep(-.4,.6,refl+.5*facets);
    light+=rim*(.24+bands*.89)+base*(.22+.7*bands+.2*facets);
    dark+=rim*.64*(1.-bands)+base*(.76-.54*bands+.31*facets);
    dark+=.64*bell(y-.013,.008)+.28*bell(y-shape.y+.023,.007);
    light+=.65*bell(y-.04,.01)+.55*bell(y-shape.y+.007,.004);
    float t=clamp((y-.13)/(shape.y-.157),0.,1.);
    float wall=shape.x*mix(shape.z,1.,pow(t,shape.w));
    float handle=smoothstep(.002,.055,p.x-wall);
    float bevel=abs(dot(n,v));
    float reflection=dot(reflect(-v,n),normalize(vec3(-.35,.8,.45)));
    dark+=handle*(.21+.84*bell(bevel-.41,.18)+.55*bell(reflection+.62,.21));
    light+=handle*(.32+1.5*bell(bevel-.73,.10)+1.6*bell(reflection-.8,.12));
    float sum=light+dark+.0001;
    vec3 col=mix(vec3(.17,.073,.028),vec3(1.,.994,.966),sat(light/sum));
    gl_FragColor=vec4(col,min(.97,sum)*mix(.91,.47,inside));
  }`,
    true,
  )
  const liquid = shader(
    `
  uniform float milk,flow,time,roast,dilution,shot,strength;
  void main(){
    vec3 n=normalize(N);
    vec2 uv=vec2(p.x+.64*p.z,p.y);
    float a=noise(uv*vec2(1.25,2.6)+vec2(.05,time*.32*flow));
    float b=noise(uv*vec2(1.3,1.7)+vec2(a*1.6-time*.38*flow,a*.84));
    float swirl=fbm(vec2(b*3.+uv.x*.9,a*1.7+p.y*2.15));
    float cloud=smoothstep(.21,.81,swirl+.13*sin(10.*b+2.*a));
    float level=sat(milk*(.45+.36*p.y+.72*(cloud-.42))+flow*.33*cloud);
    vec3 coffee=mix(vec3(.11,.036,.016),vec3(.315,.106,.027),p.y*p.y);
    vec3 color=mix(coffee,vec3(.79,.444,.21),smoothstep(0.,.68,level));
    color=mix(color,vec3(1.,.886,.695),sat((level-.52)*1.65+flow*.52*cloud));
    float current=noise(vec2(uv.x*5.+p.y*2.,p.y*3.+time*1.8));
    color=mix(color,coffee,shot*smoothstep(.25,.7,current)*smoothstep(.08,.95,p.y));
    color*=1.-.13*strength;
    color*=1.+.048*roast+dilution*(.69+.51*cloud);
    color*=.82+.22*sat(-n.x+.61)-.25*pow(abs(n.x),5.);
    color*=.72+.28*smoothstep(0.,.17,p.y);
    color+=vec3(.2,.085,.014)*bell(p.y-.977,.038);
    color+=.022*(hash(p.xy*391.+p.z)-.5);
    gl_FragColor=vec4(color,1.);
  }`,
    false,
    1,
  )
  const foam = shader(
    `
  uniform sampler2D art;
  uniform vec4 impact;
  uniform vec3 drops[5];
  uniform float dose,shot,strength;
  uniform float froth, milk, time, flow,styleId,waterFlow;
  void main(){
    float r=length(p.xz);
    float grit=hash(p.xz*430.+p.y*180.);
    float grain=fbm(p.xz*7.+time*.13*flow);
    float milkiness=smoothstep(.055,.34,froth);
    vec2 warp=.016*vec2(noise(p.zx*8.),grain)+flow*.065*(1.-impact.w)*sin(p.zx*5.+time);
    float motif=texture2D(art,.5+vec2(p.x,p.z)*.52+warp).r;
    if(styleId==1.) motif=0.;
    if(styleId==2.) motif=1.-smoothstep(.42,.51,r+.18*(grain-.45));
    if(styleId==3.) motif=smoothstep(.05,.45,motif)*.5+.5;
    if(styleId==4.){
      vec2 uv=p.xz*1.6;
      uv.y=-uv.y+.1;
      float d=dot(uv,uv)-.70;
      motif=1.-smoothstep(-.01,.01,d*d*d-uv.x*uv.x*pow(abs(uv.y),3.)*sign(uv.y));
    }
    float reveal=(styleId==2.||styleId==3.||styleId==4.)?r:(.75-p.z)*.66;
    motif*=smoothstep(reveal-.07,reveal+.06,impact.w*1.24-.10);
    float rings=0.;
    for(int i=0;i<5;i++){
      float age=drops[i].z;
      if(age>=0.&&age<.86){
        float d=distance(p.xz,drops[i].xy);
        rings+=sin(36.*d-age*48.)*bell(d-age*1.54,.22)*exp(-3.2*age);
      }
    }
    float white=sat(motif*(styleId==4.?smoothstep(.02,.13,froth):milkiness)+smoothstep(.82,.96,r+.073*grain)*.38);
    vec3 crema=mix(vec3(.46,.195,.052),vec3(.844,.494,.226),sat(milk+froth));
    float ripple=length(p.xz-impact.xy);
    crema+=vec3(.29,.26,.21)*(grain-.42)+flow*(.08*sin(23.*ripple-time*10.)+.45*bell(ripple,.21));
    if(styleId==1.) {
      crema*=.83+.25*grain;
      crema+=vec3(.35,.21,.07)*smoothstep(.64,.95,r+.35*(grain-.5));
    }
    crema=mix(crema,vec3(1.,.972,.879),white);
    float pressure=max(flow,max(impact.z,waterFlow));
    crema+=pressure*.09*sin(35.*ripple-time*15.)*exp(-2.*ripple);
    crema=mix(crema,vec3(.19,.06,.012),impact.z*bell(ripple,.18));
    if(styleId==3.)crema*=1.-impact.w*.71*step(.94,hash(floor(p.xz*88.)))*smoothstep(.25,.71,grain);
    crema+=rings*.32+dose*(.17*bell(r,.24)+.09*sin(r*39.-time*19.)*exp(-2.*r));
    crema=mix(crema,vec3(.23,.08,.022),(.12*strength+.58*shot)*bell(r,.45+.25*grain));
    vec3 side=mix(vec3(.59,.28,.078),vec3(.993,.897,.731),milkiness);
    vec3 col=mix(side,crema,smoothstep(.9,.986,p.y));
    col*=1.-.16*pow(r,7.)-.15*smoothstep(.1,.97,N.x);
    col*=.85+.15*smoothstep(0.,.45,p.y);
    col+=.067*(grit-.5)-step(.976,grit)*.115;
    gl_FragColor=vec4(col,1.);
  }`,
    false,
    2,
  )
  const bean = shader(`
  uniform float roast;
  void main(){
    vec3 n=normalize(N);
    float seam=abs(p.x-.010*sin(p.z*20.));
    float slit=bell(seam,.012)*step(0.,p.y);
    float textureValue=fbm(p.xz*vec2(78.,26.)+p.y*63.);
    float diffuse=sat(dot(n,normalize(vec3(-.56,.75,.48)))+.22);
    vec3 col=mix(vec3(.115,.041,.021),vec3(.51,.26,.127),diffuse);
    col*=.68+.65*textureValue+.11*roast;
    col+=pow(diffuse,12.)*.23*smoothstep(.38,.81,textureValue);
    col*=1.-.79*slit;
    gl_FragColor=vec4(col,1.);
  }`)
  const ice = shader(
    `
    void main(){
      vec3 n=normalize(N),v=normalize(V);
      float rim=pow(1.-abs(dot(n,v)),2.);
      float cloud=noise(p.xy*12.+p.z*8.);
      float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.6,.76,.3)))),12.);
      vec3 c=mix(vec3(.38,.60,.74),vec3(.98,1.,1.),.24+cloud*.48+glint+rim);
      gl_FragColor=vec4(c-.34*bell(rim-.42,.16),.29+.21*cloud+.48*rim+.58*glint);
    }`,
    true,
  )
  const water = shader(
    `
    uniform float time;
    void main(){
      vec3 n=normalize(N);
      float wave=.1*sin(p.y*47.+time*21.);
      float x=n.x+wave;
      float edge=1.-abs(dot(n,normalize(V)));
      float glint=bell(x+.54,.15)+bell(x-.76,.085);
      vec3 color=mix(vec3(.28,.46,.53),vec3(.91,.99,1.),sat(glint+.49+wave));
      gl_FragColor=vec4(color-.28*edge,.23+.57*edge+.48*glint);
    }`,
    true,
  )
  const steel = shader(`
  void main(){
    vec3 dir=reflect(-normalize(V),normalize(N));
    float a=atan(dir.z,dir.x);
    float t=.11+.56*bell(cos(a+.4),.53)+.17*bell(sin(a*2.),.3)+.31*bell(cos(a-1.),.14);
    t+=.14*dir.y+.057*hash(vec2(floor(p.y*920.),0.));
    gl_FragColor=vec4(vec3(1.,.958,.91)*t+.09,1.);
  }`)
  return { ice, water, uniforms, porcelain, glass, liquid, foam, bean, steel, art }
}
