/* The 3D background: a wooden cross on a hilltop above the valley, with paper lanterns drifting round it,
   by starlight in the dark theme and at first light in the light one. Away from the home page the hill
   folds away, and the gold dust drifts behind the wishes or settles around the wish form.
   Shared goals add to it: light behind the cross, five great stars (sunrise rays by day), a lit path, valley lamps, northern lights and fireworks.
   Everything on the page works without this file. */
window.makeScene = function (canvas, reduced) {
  const T = window.THREE, L = window.LOOK.scene;       // the colours of this page, from its own js/look.js
  const CAM = 14, FOV = 45, FALL = 16;
  const CROSS = { beam: 2.75, span: 2.1, top: 5, foot: -2.75, w: .225, fall: .055, shore: -1.50 }, FRAME = { top: 5.35, foot: -4.5, half: 2.7 };   // in the scene's own units; FRAME is what must fit on the home page
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !window.WebGL2RenderingContext, powerPreference: 'high-performance' });
  // Always drawn at full sharpness. A slow device gets fewer particles first, and never drops below 2x.
  let ratio = Math.min(devicePixelRatio || 1, small ? 2.5 : 2);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAM;

  let seedN = 7;                                       // the same scene every time
  const rnd = (a = 1, b = 0) => { seedN = (seedN * 16807) % 2147483647; return b + seedN / 2147483647 * (a - b); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const step = (x, lo, hi) => { x = clamp((x - lo) / (hi - lo), 0, 1); return x * x * (3 - 2 * x); };

  const SHELLS = 8;                                    // fireworks that can be in the air together
  const U = {
    uTime: { value: 0 }, uTree: { value: 1 }, uFrame: { value: 0 }, uLit: { value: 0 }, uShow: { value: 0 }, uNight: { value: 0 },
    uScroll: { value: 0 }, uVel: { value: 0 }, uSpin: { value: 0 }, uYaw: { value: 0 }, uPan: { value: new T.Vector3(0, 0, 40) }, uPx: { value: 1 }, uScale: { value: 1 }, uFlash: { value: 0 },
    uStar: { value: 0 }, uBlow: { value: 0 }, uDone: { value: [0, 0, 0, 0, 0] },
    uGold: { value: 0 }, uPath: { value: 0 }, uAurora: { value: 0 }, uValley: { value: 0 }, uZoom: { value: 1 }, uPaper: { value: 1 }, uBack: { value: 0 }, uHalf: { value: new T.Vector2(1, 1) },
    uAt: { value: new T.Vector3() }, uEye: { value: new T.Vector2() }, uPrev: { value: null }, uPrevOn: { value: 0 }, uExposure: { value: 1 }, uSmoke: { value: 0 }, uRing: { value: Array.from({ length: 3 }, () => new T.Vector3(0, 0, 9)) }, uKeep: { value: new T.Vector4(0, 0, -1, -1) }, uRich: { value: 1 }, uBoom: { value: 0 }, uMeteor: { value: new T.Vector4(0, 0, 0, 9) },
    uShell: { value: Array.from({ length: SHELLS }, () => new T.Vector4(0, 0, 0, 9)) }, uHue: { value: Array.from({ length: SHELLS }, () => new T.Vector4(1, .7, .4, 1)) }, uPool: { value: Array.from({ length: 4 }, () => new T.Vector2()) }, uPtr: { value: new T.Vector3(99, 99, 0) }, uBurst: { value: new T.Vector3(0, 0, 9) },
  };
  const COMMON = `
    uniform float uTime,uTree,uFrame,uLit,uShow,uNight,uScroll,uVel,uSpin,uYaw,uPx,uScale,uFlash,uGold; uniform vec3 uAt,uPan,uPtr,uBurst; uniform vec2 uEye; uniform vec4 uKeep;
    vec3 around(vec3 p){ float c=cos(uSpin+uYaw),n=sin(uSpin+uYaw); return vec3(p.x*c+p.z*n,p.y,p.z*c-p.x*n)*uScale+uAt; }
    vec3 fixedAt(vec3 p){ return p*uScale+uAt; }`;

  /* ---------- reflections: a dark room with soft windows and a string of lights ---------- */
  {
    const room = new T.Scene();
    room.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x0b1220, side: T.BackSide })));
    const panel = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(0xfff6e6, 9, 4, 7, -6, 4, 7); panel(0xffd9a0, 4, 1.6, 8, 8, 1, 4); panel(0xdfeaf5, 3, 9, 3, 0, 9, 0); panel(0x9fb0d0, .8, 14, 5, 0, -8, 3); panel(0xffe2b8, 3, 3, 5, 2, 2, -9);
    const dot = new T.SphereGeometry(.16, 8, 6), hot = new T.MeshBasicMaterial({ color: new T.Color(0xffc97a).multiplyScalar(26) });
    for (let i = 0; i < 46; i++) { const m = new T.Mesh(dot, hot), a = i * 2.4; m.position.set(Math.cos(a) * 7, -6 + i * .27, Math.sin(a) * 7); room.add(m); }
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, .015).texture;
    pm.dispose();
  }
  const key = new T.DirectionalLight(0xdfe6f5, 1); key.position.set(-6, 6, 7); scene.add(key);
  const behind = new T.PointLight(0xffc36e, 0, 0, 0); scene.add(behind);   // the warm light behind the cross catches its edges

  const glow = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

  /* ---------- the sky, the far ridges and the hill: two layers, one behind the cross and one in front of its foot ---------- */
  U.uCloud = { value: (() => {                          // soft cloud shapes, made once, that repeat without a seam
    const n = 256, d = new Uint8Array(n * n * 4), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
    for (let ch = 0; ch < 2; ch++) {
      const sum = new Float32Array(n * n); let amp = .5;
      for (let o = 4; o <= 128; o *= 2, amp *= .55) {
        const g = Float32Array.from({ length: o * o }, () => Math.random()), z = n / o;
        for (let y = 0; y < n; y++) { const j = Math.floor(y / z), v = ease(y / z - j), a = j * o, b = (j + 1) % o * o; for (let x = 0; x < n; x++) { const i = Math.floor(x / z), u = ease(x / z - i), k = (i + 1) % o; sum[y * n + x] += amp * mix(mix(g[a + i], g[a + k], u), mix(g[b + i], g[b + k], u), v); } }
      }
      let lo = 9, hi = -9; for (const x of sum) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
      sum.forEach((x, i) => { d[i * 4 + ch] = (x - lo) / (hi - lo) * 255; });
    }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })() };
  const LAND = `precision highp float;
    uniform vec3 uPan; uniform float uYaw,uRich,uBoom,uSmoke,uPrevOn,uDone[5]; uniform vec3 uRing[3]; uniform sampler2D uPrev; uniform vec2 uEye,uPool[4]; uniform vec4 uKeep,uMeteor,uShell[${SHELLS}],uHue[${SHELLS}]; uniform sampler2D uCloud;
    vec4 tap(vec2 p){ return textureLod(uCloud,p,0.); }
    vec3 boom(vec2 w){ vec3 c=vec3(0.); if(uBoom>.004) for(int i=0;i<${SHELLS};i++){ vec4 s=uShell[i]; if(s.w<0.||s.w>1.8) continue; vec2 d=w-s.xy; c+=uHue[i].rgb*uHue[i].w*.58*exp(-s.w*3.4)*(exp(-dot(d,d)*.10)+.8*exp(-dot(d,d)*.9)*exp(-s.w*7.)); } return c; }
    uniform float uTime,uNight,uTree,uShow,uScale,uZoom,uStar,uValley,uFlash; uniform vec3 uAt; uniform vec2 uHalf; varying vec2 v;
    float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
    float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(hash(vec2(i,7.)),hash(vec2(i+1.,7.)),f); }
    float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
    float ridge(float x,float k){ return n1(x*k)*.55+n1(x*k*2.3+9.)*.26+n1(x*k*5.1+3.)*.12+n1(x*k*13.+5.)*.045+n1(x*k*31.)*.018; }
    // the far country goes all the way round: x runs from -20 to 20, and the last stretch melts into the first
    float circle(float x){ return mod(x+20.,40.)-20.; }
    float round1(float x,float off,float k){ float h=ridge(x+off,k); return x>16.?mix(h,ridge(x-40.+off,k),smoothstep(16.,20.,x)):h; }
    // a row of pines, seen from far away: how high the trees stand at x
    float pine(float x){ float i=floor(x),f=abs(fract(x)-.5+(hash(vec2(i,3.))-.5)*.3),e=max(0.,1.-f/(.27+.16*hash(vec2(i,5.)))); return (e*.62+.38*floor(e*5.)*.2)*(.45+.55*hash(vec2(i,9.))); }
    float crestAt(float x){ return ${(CROSS.foot + .17).toFixed(2)}-${CROSS.fall}*x*x-.10*smoothstep(0.,2.6,abs(x))+(n1(x*1.7+3.)-.5)*.10; }
    vec2 here(){ return (v*uHalf-uAt.xy)/uScale; }`;
  const layer = (order, z, frag) => {
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...glow, depthTest: z > 0, uniforms: U,
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,${z.toFixed(4)},1.); }`, fragmentShader: LAND + frag }));
    m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m;
  };
  const land = layer(-4, .9995, `
    void main(){
      vec2 p=here(), q=p*pow(uZoom,.55), w=v*uHalf; float px=fwidth(q.y), on=uTree*uShow; q.y-=(1.-uTree)*1.6;
      if(uTree*uShow>.99&&p.y<${(CROSS.foot - .25).toFixed(2)}-${CROSS.fall}*p.x*p.x-.10*smoothstep(0.,2.6,abs(p.x))-max(0.,1.-uZoom)*3.-abs(uEye.x)*.35-abs(uEye.y)*.35){ gl_FragColor=vec4(0.); return; }   // hidden by the hill
      float wpx=fwidth(w.x); vec2 eye=uEye/uScale, far=w-uEye+vec2(uPan.y,0.), lone=vec2(mod(far.x+uPan.z*.25,uPan.z*.5)-uPan.z*.25,far.y); float other=mod(floor((far.x+uPan.z*.25)/(uPan.z*.5)),2.)*.37; vec3 fire=boom(w);           // the further away, the more it moves with the camera
      vec4 o=vec4(0.);
      // stars, only at night
      vec2 g=far*3.1*pow(1./uZoom,.25), c=floor(g), f=fract(g)-.5; float h=hash(c+3.), hb=hash(c+41.);
      vec2 off=(vec2(hash(c+11.),hash(c+23.))-.5)*.7; float d=length(f-off)/fwidth(g.x), mag=smoothstep(.62,1.,h);
      float st=mag*(.35+.65*hb)*smoothstep(1.+1.5*mag,.2,d)*(.75+.25*sin(uTime*(.6+hb*1.7)+h*90.))*uNight*smoothstep(-1.4,1.6,q.y);
      o+=vec4(mix(vec3(.78,.86,1.),vec3(1.,.92,.78),hb)*st,st*.6);
      vec2 kc=max(uKeep.xy-w,w-uKeep.zw); st*=mix(.35,1.,smoothstep(0.,.3,max(kc.x,kc.y))); o*=mix(.35,1.,smoothstep(0.,.3,max(kc.x,kc.y)));   // quieter behind the title
      float high=smoothstep(-1.2,2.2,q.y);
      if(q.y>${(CROSS.shore - .05).toFixed(2)}){
        float tall=smoothstep(1.15,.8,uHalf.x/uHalf.y); vec2 m=lone-vec2(-.55*tall,1.6); float along=m.x*.50+m.y*.866, off2=m.x*.866-m.y*.50;                    // the Milky Way, leaning across the sky
        vec2 tw=tap(vec2(along*.075,off2*.13)+.21+other).rg; float bend=off2+(tw.g-.5)*1.1;
        if(uNight>.01){                                                             // a warm core, a wide pale edge, dark lanes of dust, and thousands of small stars
          float core=exp(-bend*bend*2.6), wide=exp(-bend*bend*mix(.45,.75,tall)), grain=tap(vec2(along*.21,off2*.37)+other).r*.6+tap(vec2(along*.63,off2*1.1)+other).g*.4;
          float lane=smoothstep(.47,.62,tap(vec2(along*.15+.4,off2*.36)+other).g*.62+tap(vec2(along*.55,off2*1.25)+.3).r*.38)*exp(-(bend+.08)*(bend+.08)*3.2);
          float calmer=mix(.40,1.,smoothstep(-.1,.7,max(kc.x,kc.y)))*high*uNight;                                                     // softer behind the title
          vec3 milk=(vec3(.98,.86,.72)*core*(.10+1.15*grain*grain)*.62+vec3(.56,.66,.84)*wide*(.08+grain*grain)*.26)*(1.-lane*.88)*calmer; o+=vec4(milk,milk.g*.12);
          for(int i=0;i<2;i++){
            if(i==1&&(uRich<.5||wide<.06)) break;
            float S=i==0?11.:20.; vec2 g2=far*S+float(i)*31.,c2=floor(g2),f2=fract(g2)-.5; float h2=hash(c2+7.),big=hash(c2+3.),r2=length(f2-(vec2(hash(c2+1.),hash(c2+2.))-.5)*.7)/(wpx*S);
            float many=(.05+.62*wide*(.35+.9*grain))*(1.-lane*.80), fine=step(1.-many,h2)*smoothstep(.75+1.1*big*big,.15,r2)*(.22+.78*big*big*big)*(.8+.2*sin(uTime*(1.+big*2.)+h2*80.))*calmer;
            o+=vec4(mix(vec3(.80,.88,1.),vec3(1.,.90,.76),hash(c2+17.))*fine*mix(.75,1.,tall),fine*.5);
          }
        }
        if(uNight<.99){                                                             // by day, a cooler sky above and five great rays from the sunrise
          float day=1.-uNight, top=smoothstep(-.8,6.,q.y)*.46*day; o=vec4(vec3(${L.skyTop})*top,top)+o*(1.-top);
          vec2 r=p-vec2(0.,${CROSS.beam.toFixed(2)}); float an=atan(r.x,r.y), l=length(r), ray=0.;
          for(int i=0;i<5;i++){ float k=float(i), a0=(k-2.)*.60+.05*sin(uTime*.05+k*2.), wd=.075+.022*mod(k*3.,2.); float da=an-a0; ray+=exp(-da*da/(wd*wd))*(.16*uStar+.84*uDone[i])*(.85+.15*sin(uTime*.23+k*1.9)); }
          float thin=.5+.5*sin(an*31.+uTime*.03)*sin(an*17.-uTime*.04); ray=(ray*.62+thin*.16*(.3+uStar))*exp(-l*.17)*smoothstep(.2,1.6,l)*day*(.72+.4*tw.r);
          ray=min(ray,.85); o=vec4(vec3(1.,.93,.74)*ray,ray*.86)+o*(1.-ray*.86);
        }
        if(uRich>.5){
        vec2 cl=vec2(q.x-eye.x*.9+uPan.x,q.y)*vec2(.045,.17); float cd=tap(cl+vec2(uTime*.0021,0.)).r*.62+tap(cl*2.3+vec2(uTime*.0034,.37)).g*.38;   // thin moving cloud
        float veil=smoothstep(.50,.86,cd)*smoothstep(-1.6,.4,q.y)*smoothstep(9.,3.,q.y)*mix(.60,.26,uNight);
        vec3 cc=mix(vec3(1.,.97,.93),vec3(${L.cloud}),uNight)+vec3(.50,.32,.17)*exp(-dot(p-vec2(0.,${CROSS.beam.toFixed(2)}),p-vec2(0.,${CROSS.beam.toFixed(2)}))*.10)*uNight*(.35+.65*uStar)*.42+fire*mix(.08,.30,uNight);
        o=vec4(cc*veil,veil)+o*(1.-veil);
        }
      }
      if(uMeteor.w<1.&&uNight>.5){                                                  // now and then, a shooting star
        vec2 dir=vec2(cos(uMeteor.z),sin(uMeteor.z)), h0=uMeteor.xy+dir*uMeteor.w*4.6, b=w-h0; float back=-dot(b,dir), side=abs(dot(b,vec2(-dir.y,dir.x)));
        float tail=step(0.,back)*exp(-back*1.7)*smoothstep(wpx*1.6*exp(-back*.5)+.004,0.,side)+exp(-dot(b,b)*900.)*1.2;
        tail*=sin(uMeteor.w*3.1416)*high; o+=vec4(vec3(.90,.94,1.)*tail,tail*.6);
      }
      o+=vec4(fire*mix(.035,.20,uNight),0.);
      // the first light low in the sky
      float low=exp(-max(q.y+1.7,0.)*.62)*max(exp(-pow(abs(circle(q.x+uPan.x)),2.)*.022),.42*min(1.,abs(uPan.x)));
      vec3 dawn=mix(vec3(${L.dawn}),vec3(${L.dawnNight}),uNight); float da=low*mix(.62,.50,uNight)*(1.+uStar*.25);
      o=vec4(dawn*da,da*mix(.85,.45,uNight))+o*(1.-da*.6);
      if(uSmoke>.5) for(int i=0;i<${SHELLS};i++){                                    // smoke hangs where a firework opened, and the next one lights it
        vec4 z=uShell[i]; if(z.w<.15||z.w>6.5) continue; vec2 c0=vec2(z.x+.09*z.w,z.y-.05*z.w), dd=(w-c0)/(.45+.85*uHue[i].w*(1.-exp(-z.w*1.3)));
        float puff=exp(-dot(dd,dd)*1.7)*smoothstep(.15,.9,z.w)*exp(-z.w*.36)*smoothstep(.26,.74,tap((w-c0)*.13+z.xy*.31+vec2(0.,-z.w*.004)).r)*.85;
        o=vec4((mix(vec3(.80,.79,.78),vec3(${L.smoke}),uNight)+fire*.8+uHue[i].rgb*exp(-z.w*1.5)*.30)*puff,puff)+o*(1.-puff);
      }
      float under=${CROSS.shore.toFixed(2)}-q.y;                                             // how far below the shore of the lake
      if(under<px*2.){
      // three ridges, each nearer and darker, with mist lying between them
      for(int i=0;i<3;i++){
        float k=float(i); if(q.y>.02-.33*k) continue; vec2 q0=q-eye*(.80-.22*k), q=q0+vec2(uPan.x,0.); float turn=circle(q.x); float tall=.075+.060*k, wood=smoothstep(.30,.62,n1(q.x*(.8+.35*k)+k*7.+2.)), top=-1.45-.275*k+round1(turn,k*17.3+4.,.30+.10*k)*(1.25-.20*k)-.20*smoothstep(3.,0.,abs(turn))*k+(wood*.8+.2)*tall*max(pine(q.x*(21.-6.*k)),.85*pine(q.x*(28.7-8.*k)+.5)), a=smoothstep(-px,px,top-q.y), deep=top-q.y;
        vec3 night=mix(vec3(${L.hillNight}),vec3(${L.hillNightFar}),k*.5), day=mix(vec3(${L.hillDay}),vec3(${L.hillDayFar}),k*.5);
        vec3 s=mix(day,night,uNight); float haze=smoothstep(0.,.95,deep)*(.62-.12*k)*(.8+.4*noise(vec2(q.x*.7+uTime*.012,q.y*2.+k)));
        s=mix(s,mix(vec3(.93,.90,.87),vec3(${L.hazeNight}),uNight),haze);
        if(a>0.){ vec2 sl=vec2(q.x*.17-q.y*.16*(k-.8)+k*.3,q.y*.34+k*.2); float lean=tap(sl+vec2(clamp(-q0.x,-1.,1.)*.014,.017)).r-tap(sl-vec2(0.,.006)).r;   // slopes that face the light, and folds that do not
        s*=1.+clamp(lean*mix(1.7,4.4,uNight)*(1.+.3*k),-.36,mix(.16,.42,uNight)); s*=1.-.30*(wood*.7+.3)*smoothstep(tall*2.4,0.,deep)*(.4+.6*k*.5)-.22*(tap(q*vec2(.62,1.7)*(1.4-.3*k)).g-.5)*(.4+.3*k); }
        s+=vec3(.55,.34,.14)*exp(-max(deep,0.)*7.)*low*.34*mix(.4,1.,uNight);              // the ridge catches the light behind it
        s+=fire*(.10+.34*exp(-max(deep,0.)*3.5))*mix(.35,1.,uNight);
        if(uRich>.5){ float drift=tap(vec2(q.x*.055+uTime*(.0035+.0016*k)+k*.37,q.y*.16+k*.21)).r; float mist=smoothstep(.36,.80,drift)*exp(-(deep-.34)*(deep-.34)*11.)*mix(.66,.30,uNight); s=mix(s,mix(vec3(1.,.965,.92),vec3(${L.mistNight}),uNight)+fire*.15,mist); }
        o=mix(o,vec4(s,1.),a);
        if(i>0){                                                                    // lamps of homes in the valley
          vec2 e=q*vec2(7.5,11.)+k*31.,ec=floor(e),ef=fract(e)-.5; float r=hash(ec+k),near=smoothstep(.42,.75,noise(ec*.16+k*5.));
          float lamp=step(1.-near*.62,r)*step(.10,deep)*smoothstep(1.25,.5,deep), all=hash(ec+77.);
          float shine=lamp*smoothstep(all*.8-.05,all*.8+.15,uValley*1.0+.16)*(.85+.15*sin(uTime*(1.+all)+r*60.));
          vec2 u=(ef-(vec2(hash(ec+5.),hash(ec+8.))-.5)*.92)/vec2(7.5,11.); float l=length(u);
          float core=smoothstep(max(px*1.5,.017),px*.4,l), air=exp(-l*l*900.)*.5;
          o.rgb+=mix(vec3(.62,.34,.06),vec3(1.,.70,.32),uNight)*(core+air)*shine*mix(.55,1.,uNight);
        }
      }
      }
      if(under>-px){                                                                // the lake: the picture above the shore, seen again in moving water
        float z=1./(under+.09), zz=pow(uZoom,.55), sx=q.x-eye.x*.35+uPan.x;
        float w1=noise(vec2(sx*(.9+z*.16),under*6.5+z*2.3+uTime*.42))+noise(vec2(sx*(2.1+z*.4)+uTime*.16,under*13.+z*5.1-uTime*.58))-1., w2=noise(vec2(sx*(1.5+z*.25)-7.,under*9.+z*3.7+uTime*.5))-.5, ring=0.;
        for(int i=0;i<3;i++) if(uRing[i].z<5.){ float l=length(vec2(q.x-uRing[i].x,(q.y-uRing[i].y)*3.6)); l=(l-uRing[i].z*.42)*7.; ring+=exp(-l*l)*exp(-uRing[i].z*.8); }
        vec3 seen=vec3(0.);
        for(int i=0;i<3;i++){ if(i>0&&uRich<.5){ seen*=.90/.42; break; } float up=under*(2.3+.35*float(i))+w1*(.03+.26*under/(1.+under*1.4))+ring*.25+.02; vec2 uv=v*.5+.5+.5*vec2(w2*(.02+.10*under/(1.+under)),up+under)*uScale/(zz*uHalf); vec4 r=texture2D(uPrev,min(uv,.995))*uPrevOn*smoothstep(1.,.70,uv.y); seen+=(r.rgb+mix(vec3(${L.mirrorDay}),vec3(${L.mirrorNight}),uNight)*(1.-r.a))*(.42-.12*float(i)); }
        vec3 deepc=mix(vec3(${L.lakeDay}),vec3(${L.lakeNight}),uNight); vec3 lake=mix(deepc,seen/.90,mix(.80,.88,uNight)-.10*smoothstep(0.,1.6,under));
        lake*=1.+.16*w1; lake+=vec3(1.,.80,.48)*(ring*.50*mix(.5,1.,uNight)+low*exp(-under*16.)*.10);
        lake=mix(lake,mix(vec3(1.,.97,.92),deepc*3.2,uNight),exp(-under*13.)*.30);     // a thin mist along the far shore
        o=mix(o,vec4(lake,1.),smoothstep(-px,px,under));
      }
      float t=smoothstep(0.,.8,on); gl_FragColor=o*t;
    }`);
  const hill = layer(-1, 0, `
    void main(){
      vec2 p=here(); p.y-=(1.-uTree)*-2.2; float px=fwidth(p.y); vec3 fire=boom(v*uHalf); p.x+=uEye.x/uScale*.16*clamp(-p.y-2.6,0.,3.);
      float crest=crestAt(p.x), gust=tap(vec2(p.x*.050-uTime*.021,.31)).r*1.25-.12+.22*sin(p.x*1.3-uTime*1.25), bx=p.x-uYaw*.6-(gust-.2)*max(p.y-crest,0.)*1.5;   // the wind crosses the hill and the grass leans with it
      float blade=n1(bx*26.)*.060+n1(bx*61.+4.)*.070*step(.35,n1(bx*9.))+.10*smoothstep(.72,1.,n1(bx*43.+9.)), top=crest+blade, deep=crest-p.y;
      float a=smoothstep(-px,px,top-p.y); if(a<.002) discard;
      float turf;
      if(uYaw==0.) turf=noise(vec2(p.x*34.+p.y*9.,p.y*13.))*.6+noise(vec2(p.x*90.,p.y*30.))*.4;
      else {                                                                        // the near side of the round hill turns past: two short slides that take over from each other
        float out1=sqrt(max(deep,0.)/${CROSS.fall}), k=uYaw/.5; vec2 s=(fract(vec2(k,k+.5))-.5)*.5; vec2 x=p.x-out1*s;
        vec2 h=vec2(noise(vec2(x.x*34.+p.y*9.+37.,p.y*13.))*.6+noise(vec2(x.x*90.+37.,p.y*30.))*.4,noise(vec2(x.y*34.+p.y*9.,p.y*13.))*.6+noise(vec2(x.y*90.,p.y*30.))*.4);
        turf=mix(h.x,h.y,abs(fract(k)*2.-1.));
      }
      vec3 night=mix(vec3(${L.groundNight}),vec3(${L.groundNightFar}),smoothstep(0.,1.6,deep)), day=mix(vec3(${L.groundDay}),vec3(${L.groundDayFar}),smoothstep(0.,1.6,deep));
      vec3 c=mix(day,night,uNight)*(.72+.56*turf)*(.86+.42*gust*smoothstep(1.7,0.,deep));
      float pool=exp(-p.x*p.x*.42)*exp(-max(deep+.05,0.)*2.1)*(.55+.45*uStar+uFlash*.4);
      c+=vec3(.62,.40,.17)*pool*(.25+.75*turf)*mix(.35,.62,uNight);                // light from behind spills over the grass
      for(int i=0;i<4;i++){ vec2 d=vec2(p.x-uPool[i].x,(deep-.12)*1.5); c+=vec3(.95,.46,.15)*exp(-dot(d,d)*1.5)*uPool[i].y*(.2+.8*turf)*mix(.22,.46,uNight); }   // the lowest lanterns warm the grass
      c+=fire*(.10+.26*turf)*exp(-max(deep,0.)*.55)*mix(.35,1.,uNight);
      float t=a*smoothstep(0.,.6,uTree*uShow); gl_FragColor=vec4(c*t,t);
    }`);

  /* ---------- the cross: two weathered timbers ---------- */
  const cross = new T.Group();
  {
    const W = 256, H = 2048, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = W; c.height = b.height = H;
    const g = c.getContext('2d'), k = b.getContext('2d');
    g.fillStyle = '#6d5138'; g.fillRect(0, 0, W, H); k.fillStyle = '#808080'; k.fillRect(0, 0, W, H);
    const fibre = (n, wide, dark) => { for (let i = 0; i < n; i++) {     // grain that wanders a little as it runs up the beam
      const x = rnd(W), y = rnd(H, -300), l = rnd(900, 160), v = rnd(), w = rnd(wide, .5), bend = rnd(9, -9), up = rnd() > .5 && !dark;
      for (const [q, col] of [[g, up ? `rgba(${168 + 40 * v | 0},${128 + 30 * v | 0},${88 + 24 * v | 0},.20)` : `rgba(${38 + 24 * v | 0},${25 + 16 * v | 0},${15 + 10 * v | 0},${dark ? .75 : .24})`], [k, up ? 'rgba(200,200,200,.22)' : `rgba(20,20,20,${dark ? .85 : .25})`]]) {
        q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x + bend, y + l * .3, x - bend, y + l * .7, x + bend * .4, y + l); q.stroke();
      }
    } };
    fibre(1500, 3, false); fibre(46, 3.4, true);
    for (let i = 0; i < 5; i++) { const x = rnd(W - 40, 40), y = rnd(H); for (let r = 26; r > 2; r -= 3) { g.strokeStyle = `rgba(44,28,16,${.5 - r * .012})`; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y, r * .55, r * 1.25, 0, 0, 7); g.stroke(); } }   // knots
    const tex = (n, colour) => { const t = new T.CanvasTexture(n); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / .8, 1 / 9); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (colour) t.colorSpace = T.SRGBColorSpace; return t; };
    const wood = new T.MeshStandardMaterial({ map: tex(c, true), bumpMap: tex(b), bumpScale: 1.6, transparent: true, roughness: .86, metalness: 0, envMapIntensity: .30 });
    wood.onBeforeCompile = sh => {
      sh.uniforms.uExposure = U.uExposure;
      sh.fragmentShader = 'uniform float uExposure;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', `
        { vec3 c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*(gl_FragColor.rgb*uExposure/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
          c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); gl_FragColor.rgb=mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }`).replace('#include <colorspace_fragment>', '');
    };
    wood.toneMapped = false;
    const timber = (w, h, d) => {                      // a beam with slightly worn edges
      const e = .022, q = new T.Shape(), x = w / 2 - e, y = h / 2 - e; q.moveTo(-x, -y); q.lineTo(x, -y); q.lineTo(x, y); q.lineTo(-x, y); q.closePath();
      const m = new T.ExtrudeGeometry(q, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 2 }); m.translate(0, 0, -d / 2 + e);
      const P = m.attributes.position, M = m.attributes.normal, uv = m.attributes.uv;   // the grain runs along the beam on every side
      for (let i = 0; i < P.count; i++) uv.setXY(i, Math.abs(M.getX(i)) > Math.abs(M.getZ(i)) ? P.getZ(i) + .37 : P.getX(i), P.getY(i) + 4.4);
      return new T.Mesh(m, wood);
    };
    const post = timber(CROSS.w * 2, CROSS.top - CROSS.foot + .3, .36), beam = timber(CROSS.w * 1.94, CROSS.span * 2, .33);
    post.renderOrder = beam.renderOrder = -1.5; cross.userData.wood = wood;
    post.position.y = (CROSS.top + CROSS.foot - .3) / 2; beam.rotation.z = Math.PI / 2; beam.position.set(0, CROSS.beam, .05);
    cross.add(post, beam); scene.add(cross);
  }

  /* ---------- paper lanterns drifting round the cross ---------- */
  const balls = [], B = 26, sheets = [[1, [44, 20]], [2, [30, 26]], [3, [66, 22]], [4, [150, 40]]].map(([n, hue]) => {
    const t = new T.CanvasTexture(window.lanternPaper(n, hue, true)); t.anisotropy = 4; return t;
  });
  const blank = new T.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const sheet = new T.PlaneGeometry(2 * 116 / 82, 2 * 150 / 82), today = new Date(), secret = (today.getMonth() * 31 + today.getDate()) * 7 % B;   // the golden lantern moves to a new place every day and never carries a name
  for (let i = 0; i < B; i++) {
    const own = rnd(), a = i / B * 6.2832 + rnd(.16, -.16), r = i % 2 ? rnd(4.2, 3.4) : rnd(3.2, 2.4), y = -1.6 + 5.5 * ((i * .38197 + .5 * (i % 2)) % 1) + rnd(.25, -.25), size = rnd(.27, .19);
    const uOn = { value: 0 }, uName = { value: blank }, uKey = { value: new T.Vector3() }, uFire = { value: 1 }, uTurn = { value: own * 6 }, m = new T.Mesh(sheet, new T.ShaderMaterial({ ...glow,
      uniforms: { uNight: U.uNight, uPaper: U.uPaper, uBack: U.uBack, uMap: { value: sheets[i === secret ? 3 : i % 3] }, uName, uOn, uKey, uFire, uTurn, uGilt: { value: i === secret ? 1 : 0 }, uS: { value: own } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D uMap,uName; uniform vec3 uKey; uniform float uNight,uPaper,uBack,uOn,uGilt,uS,uFire,uTurn; varying vec2 v;
        void main(){ vec4 t=texture2D(uMap,v); vec3 c=t.rgb; float body=smoothstep(.70,.95,t.a), air=1.-body;
          c=mix(c,dot(c,vec3(.4,.5,.1))*vec3(1.35,1.10,.46),uGilt*.75);
          // the paper is round: find where on it this point lies, from the outline painted in paper.js
          float h=((1.-v.y)*300.-30.)/224., up=clamp(1.-h/.30,0.,1.), w=h<.30?sqrt(max(1.-pow(up,2.3),0.)):1.-.36*pow(clamp((h-.30)/.70,0.,1.),1.35);
          float n=clamp((v.x-.5)*232./(82.*max(w,.05)),-1.,1.), turn=asin(n), side=body*smoothstep(0.,.06,h)*smoothstep(1.,.97,h); vec3 N=normalize(vec3(n,mix(.95,-.18,smoothstep(0.,.45,h)),sqrt(1.-n*n)+.02));
          float f=(turn+uTurn)*.9549, seam=abs(fract(f)-.5)*1.0472*cos(turn)*w*82.;                      // six sheets, joined by seams that turn with it
          c*=1.-.24*side*(1.-smoothstep(.6,2.4,seam)); c*=1.+side*.07*sin(floor(f)*2.4);
          c*=mix(1.,.66+.40*sqrt(1.-n*n),side);
          float to=dot(N.xy,uKey.xy); c=mix(c,c*(1.+.30*to)+vec3(1.,.80,.50)*pow(max(to,0.),2.5)*.34,side*uKey.z);       // the light behind the cross catches the near side
          c*=mix(1.,uFire,mix(.55,1.,smoothstep(.1,.95,h)))*mix(.94,1.18,uOn)*(1.-uBack);
          vec2 q=vec2(.5+turn*.535,(v.y-.50+.018*(1.-cos(turn)))/.24+.5); float ink=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture2D(uName,q).a*uOn*body:0.;
          c=mix(c,vec3(.23,.05,.05),ink);
          float a=body*t.a+air*t.a*mix(.45,1.,uNight)*(1.+uOn*.35)*(uFire*1.6-.6); a=clamp(a,0.,1.)*smoothstep(uS*.45,uS*.45+.55,uPaper);
          gl_FragColor=vec4(c*a,a*mix(1.,mix(.45,1.,body),uNight)); }` }));
    m.renderOrder = 3; m.frustumCulled = false; scene.add(m);
    balls.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r * .8], size, s: own, m, uOn, uName, uKey, uFire, uTurn });
  }
  const lampsOn = Array.from({ length: 3 }, () => { const l = new T.PointLight(0xff9a45, 0, 0, 2); scene.add(l); return l; });   // the lanterns nearest the wood light it
  const boomLight = new T.PointLight(0xffffff, 0, 0, 0); scene.add(boomLight);                                             // and so does a firework

  /* ---------- far lanterns, rising out of the valley ---------- */
  const AWAY = small ? 12 : 22, ap = new Float32Array(AWAY * 3), as = new Float32Array(AWAY * 3);
  for (let i = 0; i < AWAY; i++) { const deep = Math.random(); ap.set([((i * .618034) % 1 - .5) * 2, Math.random(), -5 - 14 * deep], i * 3); as.set([Math.random(), .30 - .17 * deep, 1 - .45 * deep], i * 3); }
  const awayGeo = new T.BufferGeometry(); awayGeo.setAttribute('position', new T.BufferAttribute(ap, 3)); awayGeo.setAttribute('aS', new T.BufferAttribute(as, 3));
  const away = new T.Points(awayGeo, new T.ShaderMaterial({ ...glow, depthTest: false, uniforms: { ...U, uMap: { value: sheets[0] } },
    vertexShader: `${COMMON} uniform float uPaper; uniform vec2 uHalf; attribute vec3 aS; varying float vA;
      void main(){ float k=fract(position.y+uTime*.0045*(.6+aS.x)); vec2 p=vec2(uAt.x*.4+(fract(position.x*.5+.5-uPan.y/(uHalf.x*2.1))*2.-1.)*uHalf.x*1.05+sin(uTime*.09+aS.x*40.)*.25,uAt.y+(-1.35+5.1*k)*uScale);
        float d=(${CAM}.-position.z)/${CAM}.; vec4 mv=viewMatrix*vec4(p*d,position.z,1.); gl_Position=projectionMatrix*mv;   // placed by where it is seen, so only the camera shifts it
        vA=smoothstep(0.,.14,k)*smoothstep(1.,.55,k)*uTree*uShow*uPaper*aS.z*(.88+.12*sin(uTime*(2.+aS.x*3.)+aS.x*50.)); gl_PointSize=max(aS.y*uPx*clamp(uScale,.45,1.3)/${CAM}.,6.); }`,
    fragmentShader: 'uniform sampler2D uMap; uniform float uNight; varying float vA; void main(){ vec4 t=texture2D(uMap,vec2((gl_PointCoord.x-.5)*1.293+.5,1.-gl_PointCoord.y)); if(abs(gl_PointCoord.x-.5)>.386) discard; float a=t.a*vA*mix(.60,.90,uNight); gl_FragColor=vec4(t.rgb*a,a*mix(1.,.8,uNight)); }' }));
  away.frustumCulled = false; away.renderOrder = -2.5; scene.add(away);

  /* ---------- soft points: gold dust round the cross, and sparks that rise through the air ---------- */
  const DUST = small ? 620 : 1100, SPARKS_UP = small ? 300 : 560, N = DUST + SPARKS_UP;
  const pos = new Float32Array(N * 3), field = new Float32Array(N * 3), frame = new Float32Array(N * 3), data = new Float32Array(N * 3), around = [];
  for (let i = 0; i < N; i++) {
    const kind = i < DUST ? 1 : 2;
    let p = [0, 0, 0], size;
    if (kind === 1) {                                  // a loose scarf of gold winding up round the cross
      const h = rnd(), a = h * 6.2832 * 1.7 + rnd(.6, -.6), r = 1.5 + 1.5 * Math.sin(h * 3.1) + rnd(.22, -.22) + Math.pow(rnd(), 4) * 1.4;
      p = [Math.cos(a) * r, h * 7.4 - 2.6 + rnd(.2, -.2), Math.sin(a) * r]; size = .16 + Math.pow(rnd(), 3) * .42;
    } else { const big = rnd() > .93; size = big ? rnd(.95, .75) : .3 + Math.pow(rnd(), 2) * .75; }
    pos.set(p, i * 3); field.set([rnd(12, -12), rnd(FALL), kind === 2 && size > 2 ? rnd(6, 1) : rnd(5, -10)], i * 3); data.set([rnd(), kind, size], i * 3);
    const g = rnd(6.2832), q = Math.pow(rnd(), 1.7) * .34; around.push([rnd(), Math.cos(g) * q, Math.sin(g) * q, rnd(.3, -.3)]);
  }
  // shuffle so that drawing only the first part still draws some of everything
  const geo = new T.BufferGeometry(), order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  geo.setIndex(order);
  for (const [n, a] of [['position', pos], ['aField', field], ['aFrame', frame], ['aData', data]]) geo.setAttribute(n, new T.BufferAttribute(a, 3));
  const points = new T.Points(geo, new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `${COMMON}
      attribute vec3 aField,aFrame,aData; varying vec4 vC; varying float vK,vSoft;
      void main(){
        float s=aData.x,k=aData.y; vK=k;
        vec3 f=aField;
        f.y=mod(f.y+uTime*(.10+.22*s)+uScroll*(.5+.9*s),${FALL}.)-${FALL / 2}.;
        f.x+=sin(uTime*.35+s*40.)*.5+uVel*sin(f.y*.8+s*6.)*.8;
        vec3 t=position;
        if(k>.5&&k<1.5){ float a=uTime*.22; t=vec3(t.x*cos(a)-t.z*sin(a),t.y+sin(uTime*.6+s*30.)*.07,t.x*sin(a)+t.z*cos(a)); }
        t=around(t);
        vec3 g=aFrame; g.xy+=vec2(sin(uTime*.7+s*50.),cos(uTime*.6+s*70.))*.05;
        float wt=smoothstep(s*.45,s*.45+.55,uTree), wf=smoothstep(s*.45,s*.45+.55,uFrame);
        vec3 p=f;
        if(k<1.5){ p=mix(mix(f,t,wt),g,wf); p.xy+=(sin(wt*3.1416)+sin(wf*3.1416))*vec2(cos(s*31.),sin(s*31.))*.9; }
        vec4 mv=viewMatrix*vec4(p,1.);
        float near=0.;
        if(k>.5){
          float z=${CAM}./max(-mv.z,1.); vec2 q=mv.xy*z+uEye,d=q-uPtr.xy; float l=length(d)+1e-4;
          near=smoothstep(1.8,0.,l)*uPtr.z; mv.xy+=d/l*near*.95;
          d=q-uBurst.xy; l=length(d)+1e-4; float b=exp(-pow((l-uBurst.z*7.)*1.,2.))*exp(-uBurst.z*1.7); mv.xy+=d/l*b*1.3;
        }
        gl_Position=projectionMatrix*mv;
        vec2 at=mv.xy*(${CAM}./max(-mv.z,1.))+uEye, kd=max(uKeep.xy-at,at-uKeep.zw); float clear=mix(1.,smoothstep(0.,.35,max(kd.x,kd.y)),uTree);   // none in front of the title
        float tw=.72+.28*sin(uTime*(1.+s*1.8)+s*60.), far=smoothstep(-24.,-12.,mv.z);
        vSoft=k>1.5?clamp((aData.z-.9)/1.8,0.,1.):0.;
        if(k<1.5){ vC=vec4(mix(vec3(0.530,0.389,0.000),vec3(0.916,0.771,0.477),uNight),far*tw*uShow*mix(.75,1.,uNight)); gl_PointSize=max(aData.z*uPx*.12*mix(1.,clamp(uScale,.55,2.),wt)*(1.+near*.5)/-mv.z,2.2); }
        else { vC=vec4(mix(vec3(0.640,0.560,0.400),vec3(0.960,0.860,0.660),uNight),far*uShow*mix(mix(.5,.8,uNight),mix(.06,.06,uNight),vSoft)); gl_PointSize=max(aData.z*uPx*.12/-mv.z,2.); if(vSoft>.5) vC.rgb=mix(vec3(0.669,0.564,0.353),vec3(0.917,0.789,0.534),uNight);
          vC.rgb=mix(vC.rgb,mix(vec3(.74,.47,.08),vec3(1.,.78,.30),uNight),uGold); gl_PointSize*=1.+uGold*.7*(1.-vSoft); }
        vC.a*=clear;
      }`,
    fragmentShader: `
      uniform float uNight; varying vec4 vC; varying float vK,vSoft;
      void main(){
        float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard;
        float a; vec3 c=vC.rgb; float cover=1.;
        if(vK<1.5){ a=smoothstep(1.,.25,r); c=mix(c,vec3(1.,.95,.82),smoothstep(.45,0.,r)*uNight*.7); cover=mix(1.,.5,uNight); }
        else { a=mix(pow(1.-r*r,1.6),smoothstep(1.,.82,r)*(.7+.4*r),vSoft); cover=mix(1.,mix(1.,.1,uNight),vSoft); }
        a*=vC.a; gl_FragColor=vec4(c*a,a*cover);
      }`,
  }));
  points.frustumCulled = false; points.renderOrder = 2;
  scene.add(points);

  // the light behind the cross
  const halo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...glow, uniforms: U,
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uNight,uLit,uTree,uShow,uFlash,uStar,uTime; varying vec2 v;
      void main(){ float r=length(v), t=atan(v.y,v.x), edge=pow(max(0.,1.-r),2.);
        float ray=.5+.5*(sin(t*7.+uTime*.05)*.5+sin(t*13.-uTime*.07+1.)*.3+sin(t*23.+uTime*.04+2.)*.2); ray=pow(ray,2.2);
        float a=(exp(-r*r*7.)*.42+exp(-r*r*42.)*(.30+.40*uStar)+edge*ray*(.10+.42*uStar))*edge*2.*smoothstep(0.,1.,uLit)*uTree*uShow*(1.+uFlash*.7)*mix(.62,.72,uNight); a=min(a,1.);
        gl_FragColor=vec4(mix(vec3(1.,.72,.36),vec3(1.,.93,.78),clamp(a*1.1,0.,1.))*a,a*mix(.9,.55,uNight)); }` }));
  halo.renderOrder = -3; scene.add(halo);

  /* ---------- five great stars, for the second shared goal ---------- */
  const five = new T.BufferGeometry();
  five.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => {
    return [[-2.75, 4.35, -1], [2.5, 4.75, -1], [-1.55, 1.1, -1], [2.95, 2.0, -1], [1.45, .35, -1]][i];
  }), 3));
  five.setAttribute('aI', new T.Float32BufferAttribute([0, 1, 2, 3, 4], 1));
  const lights = new T.Points(five, new T.ShaderMaterial({ ...glow, uniforms: U,
    vertexShader: `${COMMON} uniform float uDone[5]; attribute float aI; varying float vOn;
      void main(){ vOn=uDone[int(aI+.5)]*uTree*uShow*uNight; vec3 q=fixedAt(position); q.x=mod(q.x-uPan.y+uPan.z*.5,uPan.z)-uPan.z*.5; vec4 mv=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv;
        gl_PointSize=uPx*1.35*clamp(uScale,.4,2.)*(.94+.06*sin(uTime*2.+aI*2.))*vOn/-mv.z; }`,
    fragmentShader: `uniform float uNight; varying float vOn; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r=length(p); if(r>1.) discard;
        float core=smoothstep(.13,.07,r), halo=pow(1.-r,3.)*.75, ray=(exp(-abs(p.x)*60.)+exp(-abs(p.y)*60.))*pow(1.-r,2.)*.6;
        float a=min(1.,core+halo+ray)*vOn; gl_FragColor=vec4(mix(mix(vec3(.93,.62,.18),vec3(.62,.76,1.),uNight),vec3(1.,.98,.94),clamp(core+ray,0.,1.))*a,a*mix(mix(.7,.1,uNight),1.,core)); }` }));
  lights.frustumCulled = false; lights.renderOrder = -2; scene.add(lights);

  /* ---------- a path of small lights winding up the hill to the cross, for the third shared goal ---------- */
  /* Where the path runs: on a phone the buttons hide most of the hill, so its first bends lie wide across the part that shows */
  U.uShort = { value: 0 };
  const STEPS = small ? 420 : 460, rp = new Float32Array(STEPS * 3), rh = new Float32Array(STEPS * 3);
  for (let i = 0; i < STEPS; i++) {                     // from the foot of the cross (0) down towards the reader (1), wider as it comes nearer
    const t = i / STEPS, side = i % 2 ? 1 : -1, wide = .10 + .42 * t * t;
    rp.set([Math.sin(t * 5.2) * (.12 + 1.15 * t) + side * wide + rnd(.03, -.03), CROSS.foot + .12 - 2.6 * Math.pow(t, 1.15), .3], i * 3); rh.set([1 - t, rnd(), t], i * 3);
  }
  const pathGeo = new T.BufferGeometry(); pathGeo.setAttribute('position', new T.BufferAttribute(rp, 3)); pathGeo.setAttribute('aH', new T.BufferAttribute(rh, 3));
  const path = new T.Points(pathGeo, new T.ShaderMaterial({ ...glow, depthTest: false, uniforms: U,
    vertexShader: `${COMMON} uniform float uPath,uShort; attribute vec3 aH; varying float vA,vHot;
      void main(){ float t=aH.z; vec3 w=vec3(sin(t*9.5)*(.10+2.3*t)+(position.x-sin(t*5.2)*(.12+1.15*t))*mix(.45,1.,t),${(CROSS.foot + .13).toFixed(2)}-.95*pow(t,.92)-${CROSS.fall}*pow(sin(t*9.5)*2.3*t,2.),position.z);
        w=mix(position,w,uShort); float deep=sqrt(max((${(CROSS.foot + .17).toFixed(2)}-w.y)/${CROSS.fall}-w.x*w.x,0.)), c=cos(uYaw), n=sin(uYaw), front=smoothstep(-.4,.3,deep*c-w.x*n); w.x=w.x*c+deep*n;   // it lies on the round hill and turns with it
        vec4 mv=viewMatrix*vec4(fixedAt(w),1.); gl_Position=projectionMatrix*mv;
        float run=pow(.5+.5*sin(aH.x*11.-uTime*1.1),5.); vHot=run; vA=smoothstep(aH.x-.04,aH.x+.02,uPath*1.06)*uTree*uShow*(.50+.50*run)*(.85+.15*sin(uTime*3.+aH.y*60.))*mix(1.,front,min(1.,abs(uYaw)*4.));
        gl_PointSize=max(uPx*(.07+.10*aH.z+.05*run)*clamp(uScale,.5,2.4)/-mv.z,2.5); }`,
    fragmentShader: 'uniform float uNight; varying float vA,vHot; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=(smoothstep(.42,.2,r)+pow(1.-r,2.)*.6)*vA; vec3 c=mix(mix(vec3(.96,.70,.30),vec3(1.,.86,.52),vHot),mix(vec3(1.,.66,.22),vec3(1.,.93,.72),vHot),uNight); gl_FragColor=vec4(c*a,a*mix(.7,.3,uNight)); }' }));
  path.frustumCulled = false; path.renderOrder = 0; path.visible = false; scene.add(path);

  /* ---------- northern lights, for the fifth shared goal ---------- */
  const aurora = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...glow, depthTest: false, uniforms: U,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime,uAurora,uNight,uTree,uShow; uniform vec3 uPan; uniform vec2 uHalf; varying vec2 v;
      float veil(float x,float k,float s){ float t=uTime*s; return .34+.16*sin(x*3.1*k+t)+.08*sin(x*7.3*k-t*1.4+k)+.04*sin(x*15.*k+t*2.1); }
      vec3 band(vec2 p,float k,float s,vec3 low,vec3 high){
        float d=p.y-veil(p.x,k,s); float up=smoothstep(0.,.05,d)*exp(-max(d,0.)*4.6);
        float fold=.55+.45*sin(p.x*34.*k+sin(p.x*9.+uTime*s*2.)*3.+uTime*s*3.); fold*=.6+.4*sin(p.x*71.*k-uTime*s*2.);
        return mix(low,high,clamp(d*2.6,0.,1.))*up*(.35+.65*max(fold,0.)); }
      void main(){
        vec2 p=v+vec2(uPan.y/(uHalf.x*3.2),0.); vec3 c=band(p,1.,.16,vec3(.10,.95,.58),vec3(.55,.20,.62))+band(p+vec2(.4,.10),.7,.11,vec3(.12,.72,.66),vec3(.85,.28,.42))*.8;
        float a=uAurora*uTree*uShow*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(1.,.75,v.y)*smoothstep(0.,.14,v.y);
        c*=a*mix(.55,.62,uNight); gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*mix(.75,.12,uNight)); }` }));
  aurora.renderOrder = -5; aurora.frustumCulled = false; aurora.visible = false; scene.add(aurora);

  /* ---------- fireworks, for the last shared goal and for midnight ---------- */
  /* Every spark is a thin ribbon that follows its own path, so it streaks, droops and fades. The first few of each shell are the trail it climbs on. */
  const SPARKS = small ? 150 : 220, TRAIL = 7, JOINTS = 8, FN = SHELLS * SPARKS, fd = new Float32Array(FN * 3), fk = new Float32Array(FN * 3);
  for (let i = 0; i < FN; i++) { const n = i % SPARKS, y = 1 - 2 * (n + .5) / SPARKS, a = n * 2.39996 + rnd(.25, -.25), r = Math.sqrt(1 - y * y), k = rnd(1.06, .80); fd.set([Math.cos(a) * r * k, y * k, Math.sin(a) * r * k], i * 3); fk.set([Math.floor(i / SPARKS), rnd(), n < TRAIL ? 1 : 0], i * 3); }
  const fireGeo = new T.InstancedBufferGeometry(), strip = [], ribs = [];
  for (let i = 0; i < JOINTS; i++) { const u = Math.pow(i / (JOINTS - 1), 1.7); strip.push(u, -1, 0, u, 1, 0); if (i) ribs.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  fireGeo.setAttribute('position', new T.Float32BufferAttribute(strip, 3)); fireGeo.setIndex(ribs); fireGeo.instanceCount = FN;
  fireGeo.setAttribute('aDir', new T.InstancedBufferAttribute(fd, 3)); fireGeo.setAttribute('aK', new T.InstancedBufferAttribute(fk, 3));
  const RISE = 1.15, LIFE = 3.6, HANG = 6.6, shells = U.uShell.value, shellHue = U.uHue.value, shellKind = Array.from({ length: SHELLS }, () => new T.Vector2());   // kind: x is 1 for a willow, whose sparks hang and fall; y is the height it leaves from
  const fire = new T.Mesh(fireGeo, new T.ShaderMaterial({ ...glow, side: T.DoubleSide, uniforms: { ...U, uKind: { value: shellKind } },
    vertexShader: `${COMMON} uniform vec4 uShell[${SHELLS}],uHue[${SHELLS}]; uniform vec2 uKind[${SHELLS}],uHalf; attribute vec3 aDir,aK; varying vec4 vC; varying vec2 vR; varying float vHead;
      vec4 S,H; vec2 Q;
      vec3 way(float t){
        if(aK.z>.5){ float k=clamp(t/${RISE}+1.,0.,1.2), e=1.-pow(1.-min(k,1.),2.2); return vec3(S.x+(1.-e)*sin(S.x*9.)*.5+aDir.x*.05*(1.-k)+sin(k*22.+aK.y*30.)*.012,mix(Q.y,S.y,e)-aK.y*.10*(1.-k),S.z); }
        t=max(t,0.); float drag=mix(2.5,1.7,Q.x), out1=1.-exp(-t*drag); vec3 p=S.xyz+aDir*H.w*out1; p.y-=H.w*mix(.20,.36,Q.x)*(t-out1/drag)*(1.+.25*aK.y); p.x+=.05*t*t; return p; }
      void main(){ int i=int(aK.x+.5); S=uShell[i]; H=uHue[i]; Q=uKind[i]; float t=S.w, u=position.x, up=aK.z;
        float lag=mix(mix(.10,.16,aK.y)+.06*min(t,1.),.62*min(1.,.25+t*.5),Q.x); lag=mix(lag,.42*(1.-aK.y*.5),up); lag=min(lag,up>.5?t+${RISE}:max(t,0.));
        float life=mix(1.9,${LIFE}-.5,Q.x)*(.72+.28*aK.y), pop=(1.-up)*(1.-Q.x)*smoothstep(life*.42,life*.55,t)*smoothstep(life*1.12,life*.9,t)*step(.95,fract(sin(floor(uTime*21.)*12.99+aK.y*911.+aK.x*37.)*43758.5)); lag*=1.-.93*pop;   // crackle: a spark bursts white for an instant
        vec4 a=viewMatrix*vec4(way(t-lag*u),1.), b=viewMatrix*vec4(way(t-lag*u-.02),1.); vec2 d=a.xy-b.xy; d=length(d)>1e-5?normalize(d):vec2(0.,1.);
        float on=up>.5?smoothstep(-${RISE},-${RISE}+.12,t)*(1.-smoothstep(-.10,.06,t))*(aK.y<.35?1.:.5):step(0.,t)*smoothstep(life,life*.45,t);
        on=max(on,pop*.95);
        float wide=max((up>.5?.019:mix(.0125,.0100,Q.x))*(1.+.5*exp(-t*5.)*(1.-up))*(1.+1.6*pop),-a.z*1.1*uHalf.y*2./(uPx*${CAM}.)); a.xy+=vec2(-d.y,d.x)*position.y*wide*mix(1.,.40,u)*mix(smoothstep(-.03,.13,u),1.,pop)*2.0;
        gl_Position=projectionMatrix*a; vR=vec2(u,position.y);
        float late=smoothstep(.55,1.3,t)*(1.-up), glint=mix(1.,.25+.95*step(.45,fract(sin(floor(uTime*17.)+aK.y*911.)*43.7)),late*.85);
        vec3 ember=mix(H.rgb,vec3(1.,.42,.12),.55*Q.x+.25); vHead=glint;
        vC=vec4(mix(mix(vec3(1.,.97,.90),H.rgb,smoothstep(.02,.40,t+u*.3)),ember,smoothstep(.9,2.2,t)*.6),on*uShow); if(up>.5) vC.rgb=vec3(1.,.80,.48); vC.rgb=mix(vC.rgb,vec3(1.,.97,.90),pop); }`,
    fragmentShader: `uniform float uNight; varying vec4 vC; varying vec2 vR; varying float vHead; void main(){
        float line=exp(-vR.y*vR.y*5.), fall=pow(1.-vR.x,1.6), a=line*fall*vC.a*mix(.75,1.,vHead); vec3 c=mix(vC.rgb,vec3(1.,.98,.92),smoothstep(.16,0.,vR.x)*exp(-vR.y*vR.y*9.)*.75*vHead);
        gl_FragColor=vec4(mix(c*c*.70,c*1.15,uNight)*a,a*mix(.95,.15,uNight)); }` }));
  fire.frustumCulled = false; fire.renderOrder = 4; fire.visible = false; scene.add(fire);
  let shellN = 0;
  const HUES = [[1, .68, .26], [.80, .88, 1], [1, .86, .58], [.46, .62, 1]];   // gold, silver, champagne and blue

  /* ---------- writing in gold dust ---------- */
  const INK = small ? 9600 : 15600, inkTo = new Float32Array(INK * 3), inkFrom = new Float32Array(INK * 3), inkBorn = new Float32Array(INK * 2).fill(-1);
  const inkGeo = new T.BufferGeometry();
  inkGeo.setAttribute('position', new T.BufferAttribute(inkTo, 3)); inkGeo.setAttribute('aFrom', new T.BufferAttribute(inkFrom, 3)); inkGeo.setAttribute('aBorn', new T.BufferAttribute(inkBorn, 2));
  const ink = new T.Points(inkGeo, new T.ShaderMaterial({ ...glow, uniforms: { ...U, uClock: { value: 0 } },
    vertexShader: `${COMMON} uniform float uBlow,uClock; attribute vec3 aFrom; attribute vec2 aBorn; varying float vA,vS;
      void main(){ vS=aBorn.y; float t=clamp((uClock-aBorn.x)/(.35+.55*vS),0.,1.), e=1.-pow(1.-t,3.);
        vec3 p=mix(aFrom,position,e); p.xy+=vec2(sin(uTime*1.3+vS*50.),cos(uTime*1.1+vS*70.))*.012;
        p+=vec3(sin(vS*40.)*1.6+1.2,cos(vS*63.)*1.2+.9,sin(vS*90.))*uBlow*uBlow*2.2;
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        vA=step(0.,aBorn.x)*(1.-uBlow)*smoothstep(0.,.2,t)*(.7+.3*sin(uTime*(2.+vS*4.)+vS*60.)); gl_PointSize=max(uPx*(.035+.07*vS*vS*vS)*(1.+(1.-e))/-mv.z,2.4); }`,
    fragmentShader: 'uniform float uNight; varying float vA,vS; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,r)*vA; vec3 c=mix(mix(vec3(0.447,0.329,0.021),vec3(0.642,0.475,0.000),vS),mix(vec3(0.887,0.698,0.281),vec3(0.965,0.897,0.766),vS),uNight); gl_FragColor=vec4(c*a,a*mix(1.,.45,uNight)); }' }));
  ink.frustumCulled = false; ink.renderOrder = 4; ink.visible = false; scene.add(ink);
  let inkN = 0, inkLast = null, clock = 0;

  /* ---------- the glint on a lantern that was tapped ---------- */
  const glint = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...glow, depthTest: false, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uK; varying vec2 v; void main(){ float r=length(v), a=(pow(max(0.,1.-r),5.)+(exp(-abs(v.x)*42.)+exp(-abs(v.y)*42.))*pow(max(0.,1.-r),2.))*uK; a=min(a,1.); gl_FragColor=vec4(vec3(1.,.95,.84)*a,a*.5); }' }));
  glint.renderOrder = 5; glint.visible = false; scene.add(glint);

  /* ---------- wishes: a lantern with the sender's name on it ---------- */
  function nameplate(name) {
    const c = document.createElement('canvas'), W = 512, H = 256, x = c.getContext('2d');
    c.width = W; c.height = H; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    const words = name.split(/\s+/), half = Math.ceil(words.length / 2);
    const lines = name.length > 11 && words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [name];
    let px = lines.length > 1 ? 104 : 150;
    const font = () => { x.font = `400 ${px}px Marcellus, "Noto Sans", serif`; };
    font(); while (px > 34 && Math.max(...lines.map(l => x.measureText(l).width)) > W - 44) { px -= 4; font(); }
    lines.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * px * 1.02));
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function label(b, name) {
    if (b.lit) { b.lit.map.dispose(); b.uName.value = blank; b.lit = null; }
    b.uOn.value = name ? 1 : 0; if (!name) return;
    b.uName.value = nameplate(name); b.lit = { name, map: b.uName.value, n: ++litN };
  }
  let litN = 0, rung = null, plain = false;                      // plain: no names, for a picture that leaves the site

  /* ---------- the picture is drawn off screen first, so bright things can glow softly and the lake can show it again ---------- */
  const post = renderer.capabilities.isWebGL2 && (() => {
    const soft = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, type: soft ? T.HalfFloatType : T.UnsignedByteType, ...o });
    const full = rt({ depthBuffer: true, samples: 4, type: T.UnsignedByteType }), half = rt({ type: T.UnsignedByteType }), down = [rt(), rt(), rt(), rt()], up = [rt(), rt(), rt()];
    const stage = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; stage.add(quad);
    const pass = (frag, more = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { a: { value: null }, px: { value: new T.Vector2() }, uNight: U.uNight, ...more },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; uniform sampler2D a; uniform vec2 px; uniform float uNight; varying vec2 v;\nvec4 four(sampler2D t,float r){ return (texture2D(t,v+px*vec2(-r,-r))+texture2D(t,v+px*vec2(r,-r))+texture2D(t,v+px*vec2(-r,r))+texture2D(t,v+px*vec2(r,r)))*.25; }\n' + frag });
    const copy = pass('void main(){ gl_FragColor=texture2D(a,v); }'), shrink = pass('void main(){ gl_FragColor=four(a,1.)*.6+texture2D(a,v)*.4; }');
    const bright = pass('void main(){ vec4 c=four(a,1.); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c.rgb*smoothstep(mix(.86,.50,uNight),1.,l)*mix(c.a,1.,uNight),1.); }');
    const grow = pass('uniform sampler2D b; uniform float k; void main(){ vec4 c=four(a,1.)*.55+(texture2D(a,v+px*vec2(1.6,0.))+texture2D(a,v-px*vec2(1.6,0.))+texture2D(a,v+px*vec2(0.,1.6))+texture2D(a,v-px*vec2(0.,1.6)))*.1125; gl_FragColor=c*k+texture2D(b,v); }', { b: { value: null }, k: { value: .8 } });
    const last = pass('uniform sampler2D b; uniform float k; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec4 c=texture2D(a,v); vec3 g=texture2D(b,v).rgb*k; g=g/(1.+g*.6); c.rgb+=g*(1.-c.rgb*.75)+(h(gl_FragCoord.xy)-.5)/255.*c.a; gl_FragColor=vec4(c.rgb,max(c.a,min(1.,max(g.r,max(g.g,g.b))*.35))); }', { b: { value: null }, k: { value: 0 } });
    const go = (m, from, to) => { quad.material = m; m.uniforms.a.value = from.texture; m.uniforms.px.value.set(1 / from.width, 1 / from.height); renderer.setRenderTarget(to); renderer.render(stage, eye); };
    return {
      size(w, h) {
        full.setSize(w, h); half.setSize(w >> 1, h >> 1); U.uPrevOn.value = 0;
        down.forEach((t, i) => t.setSize(Math.max(2, w >> i + 2), Math.max(2, h >> i + 2))); up.forEach((t, i) => t.setSize(down[i].width, down[i].height));
      },
      draw(glowing) {
        U.uPrev.value = half.texture; renderer.setRenderTarget(full); renderer.render(scene, camera);
        go(copy, full, half); U.uPrevOn.value = 1;
        if (glowing) {
          go(bright, half, down[0]); for (let i = 1; i < 4; i++) go(shrink, down[i - 1], down[i]);
          for (let i = 2; i >= 0; i--) { grow.uniforms.b.value = down[i].texture; go(grow, i === 2 ? down[3] : up[i + 1], up[i]); }
          last.uniforms.b.value = up[0].texture;
        }
        last.uniforms.k.value = glowing ? .16 + .09 * U.uNight.value : 0; go(last, full, null);
      },
    };
  })();

  /* ---------- layout ---------- */
  const base = { s: 1, x: 0, y: 0 }, home = { s: 1, x: 0, y: 0 }, zoom = { z: 1, x: 0, y: 0 };
  let W = 1, H = 1, visW = 1, visH = 1, dirty = true;       // dirty: the canvas was cleared and must be drawn again
  const toWorld = (x, y) => [(x / W - .5) * visW, -(y / H - .5) * visH];
  let slotNow = null;
  function resize(slot) {
    slotNow = slot; fit(innerWidth, innerHeight, slot, ratio);
    const h = document.querySelector('.intro h1'); if (!h) return;                 // the title's own place, whatever animation is moving it
    const r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(); let dy = 0;
    for (const e of [h, h.parentElement]) dy += new DOMMatrix(getComputedStyle(e).transform).m42;
    if (b.width) { const [x0, y0] = toWorld(b.left - 4, b.bottom - dy + 2), [x1, y1] = toWorld(b.right + 4, b.top - dy - 2); U.uKeep.value.set(x0, y0, x1, y1); }
  }
  function fit(w, h, slot, ratio) {
    W = w; H = h; dirty = true;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); if (post) post.size(canvas.width, canvas.height);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    visH = 2 * Math.tan(FOV * Math.PI / 360) * CAM; visW = visH * W / H;
    U.uPx.value = H * ratio * 1.2;
    const sw = slot.width / W * visW, sh = slot.height / H * visH;
    const foot = slot.height < 330 && W < H ? -3.62 : slot.height < 300 ? -3 : FRAME.foot; U.uShort.value = W < H ? 1 : 0;  // on a short screen the hill runs on behind the buttons
    const s = home.s = Math.min(sh / (FRAME.top - foot), sw / (FRAME.half * 2), 1.5);
    const [x, y] = toWorld(slot.left + slot.width / 2, slot.top + slot.height / 2);
    home.x = x; home.y = y - (FRAME.top + foot) / 2 * s; U.uHalf.value.set(visW / 2, visH / 2);
    place();
    aurora.position.set(0, visH * .32, -3); aurora.scale.set(visW * 1.6, visH * .78, 1);
  }
  function place() {
    Object.assign(base, home); U.uZoom.value = zoom.z;
    U.uScale.value = base.s * zoom.z; U.uAt.value.set(base.x * zoom.z + zoom.x, base.y * zoom.z + zoom.y, 0);
  }
  /* Settle the gold dust around a rectangle given in screen pixels */
  function garland(r) {
    const [x0, y0] = toWorld(r.left, r.top), [x1, y1] = toWorld(r.right, r.bottom), w = x1 - x0, h = y0 - y1, total = 2 * (w + h);
    for (let i = 0; i < N; i++) {
      const a = around[i]; let d = a[0] * total, x, y;
      if (d < w) { x = x0 + d; y = y0; } else if ((d -= w) < h) { x = x1; y = y0 - d; } else if ((d -= h) < w) { x = x1 - d; y = y1; } else { x = x0; y = y1 + d - w; }
      frame[i * 3] = x + a[1]; frame[i * 3 + 1] = y + a[2]; frame[i * 3 + 2] = a[3];
    }
    geo.attributes.aFrame.needsUpdate = true;
  }

  /* ---------- input ---------- */
  const eye = U.uEye.value, tilt = { x: 0, y: 0 }, lift = { k: 0 }; let calm = 1, meteorIn = 9;    // calm: 1 while the lanterns float freely, 0 while one is being shown
  const ptr = { x: 99, y: 99, on: 0 }, opening = { k: 0, up: 0 };   // k: 1 while the lanterns are behind the numbers on the loading screen, 0 once they are home; up: how far they have drifted
  let yawV = 0, yawBy = 0, spinV = 0, scrollTo = 0, night = -1;
  const api = {
    U, resize, garland, reduced, renderer,
    point(x, y, on) { if (on) [ptr.x, ptr.y] = toWorld(x, y); if (on && U.uPtr.value.x > 50) { U.uPtr.value.x = ptr.x; U.uPtr.value.y = ptr.y; } ptr.on = on ? 1 : 0; },
    burst(x, y) { if (reduced()) return; const [a, b] = toWorld(x, y); U.uBurst.value.set(a, b, 0); },
    /* Come closer and the whole hilltop can be turned, all the way round. `turn` is in screen widths; `gripped` while a finger is down. */
    orbiting: false, gripped: false,
    orbit(turn) { yawBy += turn * 3.4; },
    spin(v) { spinV = clamp(spinV + v, -6, 6); },
    scroll(y, v) { scrollTo = y / H * 2.2; U.uVel.value += (clamp(v / 40, -1, 1) - U.uVel.value) * .3; },
    zoom, toWorld,
    /* The numbers on the loading screen, moved by app.js and then taken away */
    years() {
      // every lantern begins lower down and larger, spread over the screen, and rises to its own place by the cross
      const rank = balls.map((b, i) => i).sort((i, j) => balls[i].p[1] - balls[j].p[1]), long = visW > visH, wide = Math.min(visW, visH * (long ? 1.4 : .9)), low = long ? -.24 : -.36, top = .34;
      rank.forEach((i, n) => {
        const b = balls[i], u = (n + .5) / balls.length;
        b.from = [((n * .618034 + .2) % 1 - .5) * wide * .84, visH * (low + (top - low) * u), -2.6 + 2 * b.s]; b.big = Math.min(2.3, wide * .078 / (b.size * home.s)) * (.72 + .5 * b.s);
      });
      const y = window.makeYears(T, scene, U, visW, visH, small, balls, sheets.map(t => t.image));
      return { U: y.U, opening, remove() { y.remove(); api.endOpening(); } };
    },
    /* The midnight finale, moved by goals.js: all the lanterns rise, the view opens out, and gold sparks write the new year */
    finale() {
      const y = window.makeYears(T, scene, U, visW, visH, small, balls, sheets.map(t => t.image)), wide = visW > visH, z = wide ? .62 : .74; y.U.uTurn.value = 1; y.U.uLift.value = visH * (wide ? .20 : .13);
      return { U: y.U, lift, view: { z, x: wide ? -base.x * z : 0, y: visH * (wide ? .11 : -.05) - (home.y + CROSS.top * home.s) * z }, end() { y.remove(); lift.k = 0; } };
    },
    endOpening() { opening.k = opening.up = U.uBack.value = 0; U.uPaper.value = U.uTree.value = 1; },
    hold: false,                                       // true while a new wish is being shown: the lanterns stop drifting
    lanterns: balls.length - 1,                         // how many can carry a name
    secret,
    /* Names for the lanterns, newest first. A lantern keeps its name for as long as the name is on the list. */
    names(list) {
      const has = new Map();
      balls.forEach((b, i) => { if (b.lit && i !== secret && list.includes(b.lit.name) && !(has.get(b.lit.name)?.lit.n > b.lit.n)) has.set(b.lit.name, b); });
      balls.forEach((b, i) => { if (b.lit && i !== secret && has.get(b.lit.name) !== b) label(b, ''); });
      const free = balls.map((_, i) => i * 7 % balls.length).filter(i => i !== secret && !balls[i].lit).map(i => balls[i]);
      for (const n of list) if (!has.has(n) && free.length) label(free.shift(), n);
    },
    nameAt(i) { return balls[i]?.lit?.name || ''; },
    /* Light the lantern that is nearest the reader. Returns it with the zoom that brings it to the middle. */
    lightUp(name, z = 3.6) {
      let i = -1, top = -9;
      balls.forEach((b, k) => { if (!b.w || k === secret) return; const v = b.w[2] / U.uScale.value - Math.abs(b.p[1] - .6) * .7 - (b.lit ? .5 : 0); if (v > top) { top = v; i = k; } });
      if (i < 0) i = 0;
      const b = balls[i], a = U.uSpin.value + U.uYaw.value, s = base.s * z;
      label(b, name); b.uOn.value = 0; b.grow = 1; b.front = 0;
      return { i, b, on: b.uOn, x: -base.x * z - (b.p[0] * Math.cos(a) + b.p[2] * Math.sin(a)) * s, y: -base.y * z - b.p[1] * s, z };
    },
    /* Zoom to z, keeping the point that was under (x0, y0) under the finger at (x, y) */
    pinch(from, x0, y0, z, x, y) {
      const [ax, ay] = toWorld(x0, y0), [bx, by] = toWorld(x, y), lx = base.s * 3 * z, ly = base.s * 4 * z;
      zoom.z = clamp(z, .85, 3.6);
      zoom.x = bx - (ax - from.x) / from.z * zoom.z; zoom.y = by - (ay - from.y) / from.z * zoom.z;
      zoom.x = clamp(zoom.x, -lx - base.x * zoom.z, lx - base.x * zoom.z); zoom.y = clamp(zoom.y, -ly - base.y * zoom.z, ly - base.y * zoom.z);
    },
    /* The lantern nearest to a tap, or -1 */
    pick(x, y) {
      const [px, py] = toWorld(x, y), reach = Math.max(28 / H * visH, 0); let best = -1, d = 9;
      balls.forEach((b, i) => {
        if (!b.w) return;
        const k = CAM / (CAM - b.w[2]), l = Math.hypot(b.w[0] * k + eye.x * (1 - k) - px, b.w[1] * k + eye.y * (1 - k) - py);
        if (l < Math.max(reach, b.size * U.uScale.value * 1.3) && l < d) { d = l; best = i; }
      });
      return best;
    },
    ring(i, push) { balls[i].hit = { t: 0, a: push || .8 }; rung = balls[i]; },
    shake() { for (const b of balls) b.hit = { t: 0, a: Math.random() * 1.2 - .6 }; },
    inkAt(x, y) {
      const [wx, wy] = toWorld(x, y), d = inkLast ? Math.hypot(wx - inkLast[0], wy - inkLast[1]) : 0, n = inkLast ? Math.ceil(d / .011) : 8, from = inkN % INK;
      const was = inkN; U.uBlow.value = 0; ink.visible = true;
      for (let i = 1; i <= Math.min(n, 400); i++) {
        const u = i / n, k = inkN++ % INK, g = Math.random() * 6.2832, q = Math.pow(Math.random(), 2) * .1;
        const ex = inkLast ? inkLast[0] + (wx - inkLast[0]) * u : wx, ey = inkLast ? inkLast[1] + (wy - inkLast[1]) * u : wy;
        inkTo.set([ex + Math.cos(g) * q, ey + Math.sin(g) * q, (Math.random() - .5) * .2], k * 3);
        const f = Math.random() * 6.2832, r = 1 + Math.random() * 2.4;
        inkFrom.set([ex + Math.cos(f) * r, ey + Math.sin(f) * r, Math.random() * 2], k * 3);
        inkBorn.set([clock, Math.random()], k * 2);
      }
      inkLast = [wx, wy];
      inkGeo.setDrawRange(0, Math.min(inkN, INK));
      for (const a of ['position', 'aFrom', 'aBorn']) {    // send only the new grains; a full buffer starts again from its first one
        const q = inkGeo.attributes[a], z = q.itemSize; q.needsUpdate = true;
        if (from + inkN - was > INK) q.addUpdateRange(0, INK * z); else q.addUpdateRange(from * z, (inkN - was) * z);
      }
    },
    inkUp() { inkLast = null; },
    inkGone() { inkBorn.fill(-1); inkGeo.attributes.aBorn.addUpdateRange(0, INK * 2); inkGeo.attributes.aBorn.needsUpdate = true; ink.visible = false; inkN = 0; U.uBlow.value = 0; },
    get inked() { return inkN; },
    /* Send up a firework. With no place given, it opens somewhere above the middle of the screen. */
    firework(x = (Math.random() - .5) * visW * .8, y = visH * (.06 + Math.random() * .24), size = 1.5 + Math.random() * .9, hue = Math.floor(Math.random() * HUES.length)) {
      if (reduced()) return;
      const i = shellN++ % SHELLS, willow = hue % 2 === 0 && Math.random() < .5;
      shells[i].set(x, y, -1.5, -RISE); shellHue[i].set(...HUES[hue], size * Math.min(1, visW / 9 + .35) * (willow ? 1.12 : 1)); shellKind[i].set(willow ? 1 : 0, U.uAt.value.y - 2.3 * U.uScale.value); fire.visible = true;
    },
    meteor() { meteorIn = 0; },
    onburst: null,                                     // called as a firework opens, with where it is across the screen and its size
    /* How far the phone is tilted, from -1 to 1 each way */
    tilt(x, y) { tilt.x = clamp(x, -1, 1); tilt.y = clamp(y, -1, 1); },
    /* A wish that has just come in: its lantern rises off the lake to its place by the cross */
    arrive(name) {
      const b = balls.find(b => b.lit?.name === name); if (!b || reduced()) return false;
      const x = (b.s < .5 ? -1 : 1) * (1.5 + .7 * ((b.s * 9) % 1)), y = CROSS.shore - .42; b.up = { t: 0, x, y };
      U.uRing.value.reduce((a, r) => r.z > a.z ? r : a).set(x * Math.pow(U.uZoom.value, .55), y, 0); return true;
    },
    get crossAt() { return [U.uAt.value.x, U.uAt.value.y + CROSS.beam * U.uScale.value]; },
    /* Draw the cross and the hill by themselves at w by h pixels, inside `slot`, and hand the canvas to `use`. The screen never shows it. */
    portrait(w, h, slot, use) {
      const want = { uTree: 1, uShow: 1, uLit: 1, uFrame: 0, uNight: 1, uScroll: 0, uVel: 0, uSpin: .4, uYaw: 0, uFlash: 0, uStar: Math.max(.45, U.uStar.value) };
      const kept = {}, z = { ...zoom }, spun = spinV, to = scrollTo, light = api.light, burst = U.uBurst.value.z, on = U.uPtr.value.z, seen = eye.clone(), boomed = U.uBoom.value, float = calm, fell = U.uMeteor.value.w; posing = true; U.uMeteor.value.w = 9;
      for (const k in want) { kept[k] = U[k].value; U[k].value = want[k]; }
      Object.assign(zoom, { z: 1, x: 0, y: 0 }); spinV = scrollTo = 0; plain = api.light = true; U.uBurst.value.z = 9; U.uPtr.value.z = 0;
      try { fit(w, h, slot, 1); render(0); render(0); use(canvas); }
      finally {
        posing = false; eye.copy(seen); U.uMeteor.value.w = fell; U.uBoom.value = boomed; calm = float;
        for (const k in want) U[k].value = kept[k];
        Object.assign(zoom, z); spinV = spun; scrollTo = to; plain = false; api.light = light; U.uBurst.value.z = burst; U.uPtr.value.z = on;
        resize(slotNow); render(0);
      }
    },
    light: false,                                      // true behind another page: drawn less often, see app.js
    idle: false,                                       // true while the scene rests: drawn only now and then
    /* Something is still on its way by itself, so a resting scene must be drawn until it is there */
    get moving() { return dirty || fire.visible || U.uMeteor.value.w < 1 || Math.abs(spinV) > .001 || !!yawBy || Math.abs(yawV) > .001 || !api.orbiting && U.uYaw.value !== 0 || Math.abs(scrollTo - U.uScroll.value) > .001 || balls.some(b => b.up || b.hit); },
    render,
  };

  /* ---------- drawing ---------- */
  const v = new T.Vector3();
  let slow = 0, frames = 0, share = 1, posing = false;
  /* How near a lantern is to the wood of the cross, in the scene's own units */
  const toWood = (x, y, z) => Math.min(Math.hypot(x, y - clamp(y, CROSS.foot, CROSS.top), z), Math.hypot(x - clamp(x, -CROSS.span, CROSS.span), y - CROSS.beam, z));
  /* The strongest few of a list. Each is counted from the next one down, so a light never jumps when another takes its place. */
  const strongest = (list, n) => { list.sort((a, b) => b.k - a.k); const least = list[n]?.k || 0; return list.slice(0, n).map(o => ({ ...o, k: o.k - least })); };
  /* The camera drifts slowly, and leans a little towards a finger. The picture is sheared so that the cross and the page's own plane stay put
     while everything nearer or further away slides past it. */
  function look(dt, still) {
    const t = U.uTime.value, p = U.uPtr.value, free = still || posing ? 0 : calm / Math.max(1, zoom.z * zoom.z), wide = Math.min(1, .55 + visW / 40);
    const x = (Math.sin(t * .13) * .72 + Math.sin(t * .071) * .28 + p.z * clamp(p.x / visW, -.5, .5) * .9 + tilt.x * 1.25) * free * wide, y = (Math.sin(t * .097) * .30 + p.z * clamp(p.y / visH, -.5, .5) * .4 + tilt.y * .55) * free * wide, e = posing ? 1 : 1 - Math.exp(-dt * (tilt.x || tilt.y ? 5 : 1.8));
    eye.x += (x - eye.x) * e; eye.y += (y - eye.y) * e;
    camera.position.set(eye.x, eye.y, CAM); camera.updateProjectionMatrix();
    const m = camera.projectionMatrix.elements; m[8] = -m[0] * eye.x / CAM; m[9] = -m[5] * eye.y / CAM; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  function turn(dt) {
    const y = U.uYaw, was = y.value, full = 2 * Math.PI;
    if (yawBy) { y.value += yawBy; yawV += (clamp(yawBy / Math.max(dt, .008), -5, 5) - yawV) * .4; zoom.x += (-base.x * zoom.z - zoom.x) * Math.min(1, Math.abs(yawBy) * 1.5); yawBy = 0; }   // the cross comes to the middle, since everything turns round it
    else if (!api.orbiting) {                          // back on the page: the shortest way round to the front
      yawV = 0; const home = Math.round(y.value / full) * full, d = home - y.value;
      if (Math.abs(d) < .002 || reduced()) y.value = 0; else y.value += d * (1 - Math.exp(-dt * 4.5));
    } else if (api.gripped || reduced()) yawV *= Math.exp(-dt * 14);
    else { y.value += yawV * dt; yawV *= Math.exp(-dt * 1.9); if (Math.abs(yawV) < .004) yawV = 0; }
    const k = base.s * 1.48, far = y.value / full * 40, slid = posing || !y.value ? 0 : (y.value - was) / full * 40 * k;
    U.uPan.value.set(far, far * k, 40 * k);
    if (slid) for (const q of shells) q.x -= slid;     // fireworks and their smoke belong to the sky behind
  }
  /* Keep a lantern off the wood: near the cross-beam its way round widens, so it passes the end of the beam and never goes through it */
  const lean = () => -.20 + clamp(spinV, -3, 3) * .05 - eye.x * .10;   // the cross stands at a slight angle, and gives a little
  function clear(v, room, k = 1) {
    const a = lean(), c = Math.cos(a), n = Math.sin(a), x = v.x * c - v.z * n, z = v.x * n + v.z * c, h = v.y - CROSS.beam;   // as the cross sees it
    const by = step(1.9 - Math.abs(z), 0, 1.9 - .30 - room) * step(1.7 - Math.abs(h), 0, 1.7 - .35 - room * 1.5) * k; if (by <= 0) return;
    const least = (CROSS.span + .12 + room) * by, d = Math.abs(x) - least, out = least + .5 * (d + Math.sqrt(d * d + .03 * by)), q = (x < 0 ? -1 : 1) * out;
    v.x = q * c + z * n; v.z = z * c - q * n;
  }
  function render(dt) {
    dt = Math.min(dt, .05);
    for (const r of U.uRing.value) r.z += dt;
    const still = reduced();
    if (!still) { U.uTime.value += dt; if (!api.hold) U.uSpin.value += (.014 + spinV) * dt; }
    else if (!api.hold) U.uSpin.value += spinV * dt;   // with reduced motion the lanterns move only when a finger moves them
    spinV *= Math.exp(-dt * 1.7);
    U.uScroll.value += (scrollTo - U.uScroll.value) * (1 - Math.exp(-dt * 6));
    U.uVel.value *= Math.exp(-dt * 2.5);
    U.uBurst.value.z += dt; turn(dt); place();
    clock += dt; ink.material.uniforms.uClock.value = clock;
    if (fire.visible) { let on = false; for (const q of shells) { const was = q.w; q.w += dt; if (was < 0 && q.w >= 0) api.onburst?.(q.x / visW, shellHue[shells.indexOf(q)].w); if (q.w < HANG) on = true; } fire.visible = on; U.uSmoke.value = on && U.uRich.value ? 1 : 0; }
    const p = U.uPtr.value, e = 1 - Math.exp(-dt * 9);
    p.x += (ptr.x - p.x) * e; p.y += (ptr.y - p.y) * e; p.z += (ptr.on - p.z) * (1 - Math.exp(-dt * 5));
    calm += ((still || api.hold ? 0 : 1) - calm) * (posing ? 0 : 1 - Math.exp(-dt * 3.5)); look(dt, still);
    let top = 0, lead = 0; shells.forEach((q, i) => { const k = q.w < 0 || posing ? 0 : Math.exp(-q.w * 3.4) * shellHue[i].w; if (k > top) { top = k; lead = i; } });
    U.uBoom.value = fire.visible ? top : 0; boomLight.intensity = fire.visible ? top * 1.3 : 0;
    if (top) { boomLight.position.set(shells[lead].x, shells[lead].y, 3); boomLight.color.setRGB(shellHue[lead].x, shellHue[lead].y, shellHue[lead].z); }
    const fall = U.uMeteor.value;                      // a shooting star every half minute or so, by night
    if (fall.w < 1) fall.w += dt / .95; else if (!still && !posing && (meteorIn -= dt) < 0) { meteorIn = 18 + Math.random() * 22; const side = Math.random() < .5 ? -1 : 1; fall.set(-side * visW * (.05 + Math.random() * .3), visH * (.18 + Math.random() * .24), side > 0 ? -.42 - Math.random() * .3 : Math.PI + .42 + Math.random() * .3, 0); }
    if (night !== U.uNight.value) { night = U.uNight.value; U.uExposure.value = 1.1 - night * .2; key.intensity = 2.4 - night * 1.5; }

    const t = U.uTime.value, wT = U.uTree.value, s = U.uScale.value, at = U.uAt.value, show = U.uShow.value, c = Math.cos(U.uSpin.value), n = Math.sin(U.uSpin.value), yaw = U.uYaw.value, cy = Math.cos(yaw), ny = Math.sin(yaw);
    const there = wT * show > .002;
    path.visible = there && U.uPath.value > .001; aurora.visible = there && U.uAurora.value > .001;
    land.visible = hill.visible = cross.visible = halo.visible = away.visible = there;
    const early = opening.k > 0;
    for (const b of balls) b.m.visible = there || early;
    const near = [];
    if (there || early) {
      const span = visH / s + 1.8, roof = (visH / 2 - at.y) / s + .9;   // for the lanterns that all rise together
      balls.forEach(b => {
        v.set(b.p[0] * c + b.p[2] * n, b.p[1], b.p[2] * c - b.p[0] * n);
        const q0 = b.s * 40, air = Math.sin(t * .23 - v.x * .38) + .5 * Math.sin(t * .41 + v.y * .5 + v.z * .3);   // one breeze that passes from lantern to lantern
        if (calm > .001) {                              // and each one's own slow way through it
          v.x += calm * (Math.sin(t * (.10 + .11 * b.s) + q0) * .34 + air * .11); v.z += calm * Math.cos(t * (.09 + .08 * (1 - b.s)) + q0 * 1.7) * .34;
          v.y += calm * (Math.sin(t * (.13 + .12 * ((b.s * 7) % 1)) + q0 * 2.3) * .27 + Math.sin(t * .63 + q0) * .035);
        }
        if (lift.k > 0) { v.y += span * step(lift.k * 1.45 - b.s * .45, 0, 1); if (v.y > roof) v.y -= span; }
        const room = b.size * (b.lit ? 1.25 : 1), leaving = early ? step(1 - opening.k, b.s * .3, b.s * .3 + .7) : 1; clear(v, room, leaving);
        v.set(v.x * cy + v.z * ny, v.y, v.z * cy - v.x * ny); const depth = v.z;
        near.push({ x: v.x, y: v.y, z: v.z, k: 1 / (toWood(v.x, v.y, v.z) ** 2 + .3), b });
        v.multiplyScalar(s).add(at);
        let big = 1;
        if (early) {                                    // each one leaves in its own time, swaying a little as it climbs
          const q = 1 - step(1 - opening.k, b.s * .3, b.s * .3 + .7), f = b.from; big = 1 + (b.big - 1) * q;
          v.x += (f[0] - v.x) * q + Math.sin(q * Math.PI) * Math.sin(b.s * 40) * .3; v.y += (f[1] + opening.up * visH * (.05 + .06 * b.s) + (still ? 0 : Math.sin(t * .9 + b.s * 30) * .04) - v.y) * q; v.z += (f[2] - v.z) * q;
        }
        let born = 1;
        if (b.up) {                                     // from the lake, slowly at first, growing as it comes nearer
          b.up.t += dt / 7.5; const q = step(b.up.t, 0, 1), a = 1 - q, far = 1 + 3.2 * s / CAM; born = .5 + .5 * q + .45 * Math.sin(q * Math.PI);
          v.x = v.x * q + (at.x + (b.up.x + Math.sin(q * 5) * .25) * s) * far * a; v.y = v.y * q + (at.y + b.up.y * s) * far * a; v.z = v.z * q - 3.2 * s * a;
          if (b.up.t >= 1) b.up = null;
        }
        const dx = v.x - p.x, dy = v.y - p.y, l = Math.hypot(dx, dy) + 1e-3, k = Math.max(0, 1 - l / 1.4) * p.z;
        v.x += dx / l * k * .2; v.y += dy / l * k * .1;
        let sw = calm * (Math.sin(t * (.45 + .5 * b.s) + b.s * 20) * .045 - air * .045) - spinV * .06 + dx / l * k * .3;
        if (b.hit) { b.hit.t += dt; sw += Math.sin(b.hit.t * 6) * b.hit.a * .5 * Math.exp(-b.hit.t * 1.5); if (b.hit.t > 4) b.hit = null; }
        b.w = [v.x, v.y, v.z];
        v.z += (b.front || 0) * s;
        const far = clamp(.86 + (b.p[2] * c * cy - b.p[2] * n * ny) * .03, .7, 1), grown = Math.max(1e-4, b.size * s * far * (b.lit ? 1.25 : 1) * (b.grow || 1) * born * big * (early ? 1 : step(wT * show, b.s * .4, b.s * .4 + .6)));
        b.m.renderOrder = b.up && b.up.t < .5 || early && v.z < 0 && v.y > at.y + (CROSS.foot + .6) * s ? -1.7 : 3;   // on the way up, those passing behind the cross are painted before it
        const lx = at.x - v.x, ly = at.y + CROSS.beam * s - v.y, ll = Math.hypot(lx, ly) + 1e-3, f = t * (1.6 + b.s) + q0;
        b.uKey.value.set(lx / ll, ly / ll, U.uLit.value * wT * clamp(1.25 - ll / (4.6 * s), 0, 1) * (.35 + .65 * U.uNight.value));
        b.uFire.value = (still ? 1 : 1 + .055 * Math.sin(f * 2.3) * Math.sin(f * 1.31 + 1) + .035 * Math.sin(f * 5.7) - .10 * Math.pow(Math.max(0, Math.sin(f * .37)), 24)) * (1 + clamp(depth, -4, 0) * .06);
        b.uTurn.value = b.s * 6 + t * (.10 + .16 * b.s) * (b.s > .5 ? 1 : -1) + (U.uSpin.value + yaw) * .6;
        b.m.position.copy(v); b.m.rotation.z = sw; b.m.scale.setScalar(grown);
        if (b.lit && plain) { b.m.material.uniforms.uName.value = blank; } else if (b.lit) b.uName.value = b.lit.map;
      });
    }
    if (there) {
      const g = step(wT, 0, .8);
      cross.position.set(at.x, at.y - (1 - g) * 2.2 * s, 0); cross.scale.setScalar(Math.max(1e-4, s)); cross.userData.wood.opacity = g * show; cross.userData.wood.depthWrite = !early || g * show > .98;   // a cross still fading in must not cut into the lanterns
      cross.rotation.y = yaw + lean();
      const lampK = s * s * wT * show * U.uPaper.value * (.35 + .65 * U.uNight.value), low = near.map(o => ({ x: o.x, k: Math.min(1, Math.exp(-(o.y + 2.6) * 1.15)) * U.uPaper.value * o.b.uFire.value }));
      strongest(near, 3).forEach((o, i) => { lampsOn[i].position.set(at.x + o.x * s, at.y + o.y * s, o.z * s); lampsOn[i].intensity = o.k * 3.2 * lampK * o.b.uFire.value; });
      strongest(low, 4).forEach((o, i) => U.uPool.value[i].set(o.x, o.k * 2.2));
      halo.position.set(at.x, at.y + CROSS.beam * s, -1.2 * s); halo.scale.setScalar((9 + 3 * U.uStar.value) * s);
      behind.position.set(at.x + 1.6 * s, at.y + (CROSS.beam + 1.4) * s, -2.2 * s); behind.intensity = (2.6 + 2.4 * U.uStar.value + U.uFlash.value * 2) * U.uLit.value;
    }
    const h = rung?.hit;
    glint.visible = !!(there && h && h.t < .9);
    if (glint.visible) { glint.position.set(rung.w[0] - rung.size * s * .3, rung.w[1] + rung.size * s * .35, rung.w[2] + rung.size * s * 1.1); glint.scale.setScalar(rung.size * s * (6 + h.t * 3)); glint.rotation.z = h.t * .5; glint.material.uniforms.uK.value = Math.sin(Math.min(1, h.t / .9) * Math.PI); }
    lights.visible = there; dirty = false;
    if (post) post.draw(U.uRich.value > .5); else renderer.render(scene, camera);
    if (++frames > 45 && !api.light && !api.idle && (share > .4 || U.uRich.value || ratio > 2)) {
      slow = slow * .95 + dt * .05;
      if (slow > .028) {
        if (share > .4) { share -= .2; geo.setDrawRange(0, Math.round(N * share)); }
        else if (U.uRich.value) U.uRich.value = 0;      // then the glow, the cloud and the mist; the Milky Way and the lake always stay
        else { ratio = 2; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); if (post) post.size(canvas.width, canvas.height); U.uPx.value = H * ratio * 1.2; }
        slow = 0; frames = 0;
      }
    }
  }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  return api;
};
