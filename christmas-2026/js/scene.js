/* The 3D background: a fir tree with needle boughs, glass baubles, warm lights and a
   copper star, in soft out-of-focus snow. Away from the home page the tree folds away,
   and the copper dust drifts behind the wishes or settles around the wish form.
   Shared goals add to it: a blazing star, great lights, a gold ribbon, gifts, northern lights and fireworks.
   Everything on the page works without this file. */
window.makeScene = function (canvas, reduced) {
  const T = window.THREE;
  const CAM = 14, FOV = 45, FALL = 16, TREE_H = 6.4, TREE_R = 2.35;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  // Always drawn at full sharpness. A slow device gets fewer particles first, and never drops below 2x.
  let ratio = Math.min(devicePixelRatio || 1, small ? 2.5 : 2);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = CAM;

  let seedN = 7;                                       // the same tree every time
  const rnd = (a = 1, b = 0) => { seedN = (seedN * 16807) % 2147483647; return b + seedN / 2147483647 * (a - b); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const step = (x, lo, hi) => { x = clamp((x - lo) / (hi - lo), 0, 1); return x * x * (3 - 2 * x); };

  const U = {
    uTime: { value: 0 }, uTree: { value: 1 }, uFrame: { value: 0 }, uLit: { value: 0 }, uShow: { value: 0 }, uNight: { value: 0 },
    uScroll: { value: 0 }, uVel: { value: 0 }, uSpin: { value: 0 }, uPx: { value: 1 }, uScale: { value: 1 }, uFlash: { value: 0 },
    uSnow: { value: .5 }, uPuff: { value: 9 }, uStar: { value: 0 }, uBlow: { value: 0 }, uDone: { value: [0, 0, 0, 0, 0] },
    uGold: { value: 0 }, uStorm: { value: 0 }, uGust: { value: 0 }, uRibbon: { value: 0 }, uAurora: { value: 0 }, uGifts: { value: 0 },
    uCandle: { value: 0 }, uFlame: { value: 1 }, uLean: { value: 0 }, uOut: { value: 99 }, uAspect: { value: 1 },
    uAt: { value: new T.Vector3() }, uPtr: { value: new T.Vector3(99, 99, 0) }, uBurst: { value: new T.Vector3(0, 0, 9) },
  };
  const COMMON = `
    uniform float uTime,uTree,uFrame,uLit,uShow,uNight,uScroll,uVel,uSpin,uPx,uScale,uFlash,uGold; uniform vec3 uAt,uPtr,uBurst;
    vec3 onTree(vec3 p){ float c=cos(uSpin),n=sin(uSpin); return vec3(p.x*c+p.z*n,p.y,p.z*c-p.x*n)*uScale+uAt; }
    float lamp(float y){ return smoothstep(0.,.12,uLit*1.12-(y+${TREE_H / 2})/${TREE_H + .4}); }`;

  /* ---------- reflections: a dark room with soft windows and a string of lights ---------- */
  {
    const room = new T.Scene();
    room.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x190a10, side: T.BackSide })));
    const panel = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(0xfff6e6, 9, 4, 7, -6, 4, 7); panel(0xffd9a0, 4, 1.6, 8, 8, 1, 4); panel(0xdfeaf5, 3, 9, 3, 0, 9, 0); panel(0x9fc0b0, .8, 14, 5, 0, -8, 3); panel(0xffe2b8, 3, 3, 5, 2, 2, -9);
    const dot = new T.SphereGeometry(.16, 8, 6), hot = new T.MeshBasicMaterial({ color: new T.Color(0xffc97a).multiplyScalar(26) });
    for (let i = 0; i < 46; i++) { const m = new T.Mesh(dot, hot), a = i * 2.4; m.position.set(Math.cos(a) * 7, -6 + i * .27, Math.sin(a) * 7); room.add(m); }
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, .015).texture;
    pm.dispose();
  }
  const key = new T.DirectionalLight(0xfff1dc, 2.2); key.position.set(-4, 7, 9); scene.add(key);

  /* ---------- fir boughs ---------- */
  function boughTexture() {
    const W = 512, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.lineCap = 'round';
    const line = (x, y, a, l, w, s) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); };
    const twig = (x, y, a, l) => {
      line(x, y, a, l, 5, '#4a3a28');
      const n = Math.round(l / 5);
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= n; i++) {
        const u = i / n, px = x + Math.sin(a) * l * u, py = y - Math.cos(a) * l * u, len = rnd(33, 22) * (1 - u * .5);
        const v = pass ? Math.pow(rnd(), 1.4) * .75 + .25 : rnd(.25);
        const col = `rgb(${14 + 66 * v | 0},${36 + 102 * v | 0},${30 + 64 * v | 0})`;
        for (const s of [-1, 1]) line(px, py, a + s * rnd(.95, .4) * (1 - u * .5), len, pass ? 2.3 : 3, col);
      }
    };
    const stem = 940;
    for (let i = 0; i < 11; i++) {
      const u = i / 11, y = H - 60 - u * stem * .84, l = 226 * Math.pow(1 - u, .72) * (i < 1 ? .6 : 1) + 26;
      for (const s of [-1, 1]) twig(W / 2, y - rnd(34), s * rnd(1, .72), l * rnd(1.05, .8));
    }
    twig(W / 2, H - 8, 0, stem);
    const t = new T.CanvasTexture(c);
    t.premultiplyAlpha = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  const tips = [], spots = [];                         // where baubles hang and lamps sit
  const boughs = [];
  const radiusAt = h => TREE_R * Math.pow(1 - h, .86) + .1;
  const TIERS = 24;
  for (let i = 0; i < TIERS; i++) {
    const h = i / TIERS, n = Math.round(23 - 15 * h), r = radiusAt(h);
    for (let j = 0; j < n; j++) {
      const a = (j + rnd(.35, -.35)) / n * 6.2832 + i * 1.9, l = r * (i % 2 ? rnd(1.1, .9) : rnd(.92, .66)), y = h * TREE_H - TREE_H / 2 + rnd(.12, -.12);
      const up = .1 + h * .75 + rnd(.12, -.12), droop = (.5 - h * .3) * rnd(1.2, .8);
      const roll = rnd(.5, .2) * (j % 2 ? 1 : -1);
      boughs.push([a, y, l, up, droop, roll, rnd()]);
      if (l > r * .86) tips.push([a, y + l * .86 * (up * .62 - droop * .47), l * .86, h]);
      for (let k = 0; k < 2; k++) { const u = rnd(1, .5); spots.push([Math.cos(a) * l * u, y + l * u * (up * .62 - droop * u * .55) + .07, Math.sin(a) * l * u, rnd()]); }
    }
  }
  for (let j = 0; j < 7; j++) boughs.push([j * .9, TREE_H / 2 - .22 + j * .035, .34 - j * .02, 1.5 + j * .25, 0, 0, rnd()]);   // the leader

  const cards = boughs.length * 2, card = new T.PlaneGeometry(1, 1, 2, 5); card.translate(0, .5, 0);
  const bg = new T.InstancedBufferGeometry(); bg.index = card.index;
  bg.setAttribute('position', card.attributes.position); bg.setAttribute('uv', card.attributes.uv);
  const A = new Float32Array(cards * 4), Bv = new Float32Array(cards * 4);
  boughs.forEach((b, i) => { for (let k = 0; k < 2; k++) { A.set([b[0], b[1], b[2], b[3]], (i * 2 + k) * 4); Bv.set([b[4], b[5] + k * 1.45, b[6], k], (i * 2 + k) * 4); } });
  bg.setAttribute('aA', new T.InstancedBufferAttribute(A, 4)); bg.setAttribute('aB', new T.InstancedBufferAttribute(Bv, 4));
  bg.instanceCount = cards;
  const fir = new T.Mesh(bg, new T.ShaderMaterial({
    uniforms: { ...U, uMap: { value: boughTexture() } }, side: T.DoubleSide, alphaToCoverage: true,
    vertexShader: `${COMMON}
      attribute vec4 aA,aB; varying vec2 vUv; varying vec3 vTint; varying float vOut,vWarm,vUp;
      void main(){
        vUv=uv; float s=aB.z, grow=smoothstep(s*.45,s*.45+.55,uTree)*uShow;
        float L=aA.z*grow, w=max(.3,aA.z*.5)*mix(.3,1.,grow);
        float u=position.y, r=u*L, side=position.x*w;
        float bend=sin(uTime*.7+s*9.+aA.y)*.018*u;
        vec3 p=vec3(r, u*L*(aA.w*.62-aB.x*u*.55)+side*sin(aB.y)+bend, side*cos(aB.y));   // out along x, then turned to its angle
        float c=cos(aA.x),n=sin(aA.x);
        vec3 q=vec3(p.x*c-p.z*n,p.y+aA.y,p.x*n+p.z*c);
        vec3 wp=onTree(q), d3=wp-vec3(uPtr.xy,wp.z); float l=length(d3.xy)+1e-3;
        wp.xy+=d3.xy/l*smoothstep(1.5,0.,l)*uPtr.z*u*.22;
        vec3 o=normalize(vec3(q.x,.55*length(q.xz)+.2,q.z)); float sc=cos(uSpin),ss=sin(uSpin); o=vec3(o.x*sc+o.z*ss,o.y,o.z*sc-o.x*ss);
        float key=clamp(dot(o,normalize(vec3(-.5,.65,.75)))*.62+.42,0.,1.);
        vOut=u; vUp=clamp(o.y+side*sin(aB.y)*2.,0.,1.);
        vTint=mix(vec3(.55,.66,.64),vec3(1.08,1.06,.98),key)*mix(.86,1.12,s);
        vWarm=lamp(q.y)*(.55+.45*sin(q.y*9.+aA.x*3.))*(1.+uFlash);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uNight,uSnow; varying vec2 vUv; varying vec3 vTint; varying float vOut,vWarm,vUp;
      void main(){
        vec4 t=texture2D(uMap,vUv);
        float a=t.a*1.35; a=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.);
        if(a<.04) discard;
        vec3 c=t.rgb/max(t.a,.02);
        float ao=mix(.07,1.,pow(smoothstep(.05,.95,vOut),1.35))*mix(.62,1.,vUp);
        c*=vTint*ao*mix(1.18,1.,uNight);
        c+=c*vec3(1.25,.55,.12)*vWarm*mix(.15,.6,uNight)*ao;                       // glow of the lamps on the needles
        float frost=smoothstep(.45,1.,vOut)*vUp*smoothstep(.35,.75,c.g+.18);
        c=mix(c,vec3(.86,.92,.93)*mix(1.,.72,uNight),frost*.13);                      // a little frost at the tips
        float lie=uSnow*smoothstep(.22,.8,vOut)*smoothstep(.2,.7,vUp)*smoothstep(.12,.5,c.g*1.6+vOut*.25);   // snow that has settled
        c=mix(c,mix(vec3(.93,.96,.97),vec3(.66,.74,.80)+vWarm*vec3(.16,.09,.0),uNight),min(1.,lie*.92));
        gl_FragColor=vec4(c,a);
      }`,
  }));
  fir.frustumCulled = false;
  scene.add(fir);

  /* ---------- trunk and the soft shadow under the tree ---------- */
  const trunk = new T.Mesh(new T.CylinderGeometry(.1, .17, 1.5, 12), new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1, envMapIntensity: .4 }));
  scene.add(trunk);
  const shade = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uNight,uTree,uShow,uLit; varying vec2 v; void main(){ float r=length(v), k=pow(max(0.,1.-r),1.6)*uTree*uShow; vec3 c=mix(vec3(.20,.10,.12),mix(vec3(.0),vec3(.75,.48,.2),smoothstep(.15,.75,r)),uNight); gl_FragColor=vec4(c,k*mix(.42,.55,uNight)); }',
  }));
  shade.renderOrder = -1;
  scene.add(shade);

  /* ---------- glass baubles ---------- */
  const COLORS = [0x9c1f3c, 0xc9805c, 0x7a1230, 0xf0ddd0, 0x9c1f3c, 0xc9805c];
  const balls = [], B = 46;
  for (let i = 0; i < B; i++) {                        // evenly spaced round the tree, each on the nearest bough tip
    const h = .02 + .84 * Math.pow((i + .5) / B, 1.2), want = i * 2.39996 % 6.2832;
    let best = null, d = 9;
    for (const t of tips) { const da = Math.abs(((t[0] - want) % 6.2832 + 9.4248) % 6.2832 - 3.1416), e = da * .5 + Math.abs(t[3] - h) * 5; if (e < d) { d = e; best = t; } }
    const size = rnd(.15, .1) * (1.15 - h * .4), q = [Math.cos(best[0]) * best[2], best[1] - size * 1.1, Math.sin(best[0]) * best[2]];
    if (balls.some(b => Math.hypot(b.p[0] - q[0], b.p[1] - q[1], b.p[2] - q[2]) < .34)) continue;
    balls.push({ p: q, size, s: rnd(), c: COLORS[balls.length % COLORS.length] });
  }
  const glass = new T.InstancedMesh(new T.SphereGeometry(1, 48, 32), new T.MeshPhysicalMaterial({ metalness: .82, roughness: .2, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.25 }), balls.length);
  const cap = new T.CylinderGeometry(.2, .24, .22, 16); cap.translate(0, 1.06, 0);
  const caps = new T.InstancedMesh(cap, new T.MeshStandardMaterial({ color: 0xd99a78, metalness: 1, roughness: .3 }), balls.length);
  glass.frustumCulled = caps.frustumCulled = false;
  balls.forEach((b, i) => glass.setColorAt(i, new T.Color(b.c)));
  /* One bauble is gold and hides a message. It moves to a new place every day and never carries a name. */
  const today = new Date(), secret = (today.getMonth() * 31 + today.getDate()) * 7 % balls.length;
  glass.setColorAt(secret, new T.Color(0xffb20f));
  scene.add(glass, caps);

  /* ---------- the star: ten bevelled facets a side, in polished copper ---------- */
  const star = new T.Group();
  {
    const v = [], ring = [];
    for (let i = 0; i < 10; i++) { const r = i % 2 ? .19 : .5, a = i * Math.PI / 5 + Math.PI / 2; ring.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
    for (let i = 0; i < 10; i++) { const p = ring[i], q = ring[(i + 1) % 10]; v.push(0, 0, .15, ...p, ...q, 0, 0, -.15, ...q, ...p); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    star.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xe8a27c, metalness: 1, roughness: .2, envMapIntensity: 1.7, emissive: 0x4a1c0a, flatShading: true })));
  }
  scene.add(star);

  /* ---------- soft points: lamps, copper dust, snow ---------- */
  const LAMPS = 230, DUST = small ? 750 : 1300, SNOW = small ? 420 : 800, N = LAMPS + DUST + SNOW;
  const pos = new Float32Array(N * 3), field = new Float32Array(N * 3), frame = new Float32Array(N * 3), data = new Float32Array(N * 3), around = [];
  for (let i = 0; i < N; i++) {
    const kind = i < LAMPS ? 0 : i < LAMPS + DUST ? 1 : 2;
    let p = [0, 0, 0], size;
    if (kind === 0) { const s = spots[Math.floor(i / LAMPS * spots.length)]; p = s.slice(0, 3); size = rnd(1.25, .8); }
    else if (kind === 1) {                             // a loose ribbon of gold winding up the tree
      const h = rnd(), a = h * 6.2832 * 2.6 + rnd(.5, -.5), r = radiusAt(h * .96) * 1.22 + .22 + rnd(.16, -.16) + Math.pow(rnd(), 4) * .8;
      p = [Math.cos(a) * r, h * TREE_H * 1.02 - TREE_H / 2 + rnd(.14, -.14), Math.sin(a) * r]; size = .16 + Math.pow(rnd(), 3) * .42;
    } else { const big = rnd() > .93; size = big ? rnd(5.5, 2.6) : .3 + Math.pow(rnd(), 2) * .75; }
    pos.set(p, i * 3); field.set([rnd(12, -12), rnd(FALL), kind === 2 && size > 2 ? rnd(6, 1) : rnd(5, -10)], i * 3); data.set([rnd(), kind, size], i * 3);
    const g = rnd(6.2832), q = Math.pow(rnd(), 1.7) * .34; around.push([rnd(), Math.cos(g) * q, Math.sin(g) * q, rnd(.3, -.3)]);
  }
  // shuffle so that drawing only the first part still draws some of everything
  const geo = new T.BufferGeometry(), order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  order.sort((a, b) => (data[a * 3 + 1] ? 1 : 0) - (data[b * 3 + 1] ? 1 : 0));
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
        f.y=mod(f.y-uTime*(.16+.3*s)+uScroll*(.5+.9*s),${FALL}.)-${FALL / 2}.;
        f.x+=sin(uTime*.35+s*40.)*.5+uVel*sin(f.y*.8+s*6.)*.8;
        vec3 t=position;
        if(k>.5&&k<1.5){ float a=uTime*.22; t=vec3(t.x*cos(a)-t.z*sin(a),t.y+sin(uTime*.6+s*30.)*.07,t.x*sin(a)+t.z*cos(a)); }
        t=onTree(t);
        vec3 g=aFrame; g.xy+=vec2(sin(uTime*.7+s*50.),cos(uTime*.6+s*70.))*.05;
        float wt=smoothstep(s*.45,s*.45+.55,uTree), wf=smoothstep(s*.45,s*.45+.55,uFrame);
        vec3 p=f;
        if(k<.5) p=t;
        else if(k<1.5){ p=mix(mix(f,t,wt),g,wf); p.xy+=(sin(wt*3.1416)+sin(wf*3.1416))*vec2(cos(s*31.),sin(s*31.))*.9; }
        vec4 mv=viewMatrix*vec4(p,1.);
        float near=0.;
        if(k>.5){
          float z=${CAM}./max(-mv.z,1.); vec2 q=mv.xy*z,d=q-uPtr.xy; float l=length(d)+1e-4;
          near=smoothstep(1.8,0.,l)*uPtr.z; mv.xy+=d/l*near*.95;
          d=q-uBurst.xy; l=length(d)+1e-4; float b=exp(-pow((l-uBurst.z*7.)*1.,2.))*exp(-uBurst.z*1.7); mv.xy+=d/l*b*1.3;
        }
        gl_Position=projectionMatrix*mv;
        float tw=.72+.28*sin(uTime*(1.+s*1.8)+s*60.), far=smoothstep(-24.,-12.,mv.z);
        vSoft=k>1.5?clamp((aData.z-.9)/1.8,0.,1.):0.;
        if(k<.5){ float on=lamp(position.y)*wt*uShow; vC=vec4(mix(vec3(.96,.62,.18),vec3(1.,.76,.42),uNight),on*tw*(1.+uFlash*.6)); gl_PointSize=aData.z*uPx*.36*clamp(uScale,.4,2.6)/-mv.z; }
        else if(k<1.5){ vC=vec4(mix(vec3(.62,.32,.18),vec3(1.,.72,.54),uNight),far*tw*uShow*mix(.75,1.,uNight)); gl_PointSize=max(aData.z*uPx*.12*mix(1.,clamp(uScale,.55,2.),wt)*(1.+near*.5)/-mv.z,2.2); }
        else { vC=vec4(mix(vec3(.62,.68,.65),vec3(.93,.96,1.),uNight),far*uShow*mix(mix(.5,.8,uNight),mix(.06,.06,uNight),vSoft)); gl_PointSize=max(aData.z*uPx*.12/-mv.z,2.); if(vSoft>.5) vC.rgb=mix(vec3(.74,.52,.42),vec3(1.,.74,.60),uNight);
          vC.rgb=mix(vC.rgb,mix(vec3(.74,.47,.08),vec3(1.,.78,.30),uNight),uGold); gl_PointSize*=1.+uGold*.7*(1.-vSoft); }
      }`,
    fragmentShader: `
      uniform float uNight; varying vec4 vC; varying float vK,vSoft;
      void main(){
        float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard;
        float a; vec3 c=vC.rgb; float cover=1.;
        if(vK<.5){                                         // a lamp: hot centre and a soft halo
          float core=smoothstep(.2,.1,r), halo=pow(1.-r,2.6)*.55;
          c=mix(c,vec3(1.,.97,.88),core); a=min(1.,core+halo); cover=mix(mix(.75,.12,uNight),1.,core);
        } else if(vK<1.5){ a=smoothstep(1.,.25,r); c=mix(c,vec3(1.,.95,.82),smoothstep(.45,0.,r)*uNight*.7); cover=mix(1.,.5,uNight); }
        else { a=mix(pow(1.-r*r,1.6),smoothstep(1.,.82,r)*(.7+.4*r),vSoft); cover=mix(1.,mix(1.,.1,uNight),vSoft); }
        a*=vC.a; gl_FragColor=vec4(c*a,a*cover);
      }`,
  }));
  points.frustumCulled = false; points.renderOrder = 2;
  scene.add(points);

  // the star's glow
  const halo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    uniforms: { ...U, uHere: { value: 1 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uNight,uLit,uTree,uShow,uFlash,uStar,uTime,uHere; varying vec2 v; void main(){ float r=length(v), t=atan(v.y,v.x), ray=pow(abs(cos(t*4.+uTime*.12)),26.)+.7*pow(abs(cos(t*6.-uTime*.09)),40.), a=(pow(max(0.,1.-r),2.8)*(1.+uStar*.7)+uStar*ray*pow(max(0.,1.-r),2.)*.75)*smoothstep(.85,1.,uLit)*uTree*uShow*uHere*(1.+uFlash)*mix(.35,.6,uNight); gl_FragColor=vec4(vec3(1.,.77,.4)*a,a*mix(.9,.15,uNight)); }',
  }));
  halo.renderOrder = 1; scene.add(halo);

  const glow = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

  /* ---------- five great lights, for the second shared goal ---------- */
  const five = new T.BufferGeometry();
  five.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => {
    const h = [.1, .46, .22, .62, .34][i], a = i * 1.2566 + .9, r = radiusAt(h) * 1.0;
    return [Math.cos(a) * r, h * TREE_H - TREE_H / 2 + .08, Math.sin(a) * r];
  }), 3));
  five.setAttribute('aI', new T.Float32BufferAttribute([0, 1, 2, 3, 4], 1));
  const lights = new T.Points(five, new T.ShaderMaterial({ ...glow, uniforms: U,
    vertexShader: `${COMMON} uniform float uDone[5]; attribute float aI; varying float vOn;
      void main(){ vOn=uDone[int(aI+.5)]*uTree*uShow; vec4 mv=viewMatrix*vec4(onTree(position),1.); mv.z+=.25*uScale; gl_Position=projectionMatrix*mv;
        gl_PointSize=uPx*1.9*clamp(uScale,.4,2.)*(.94+.06*sin(uTime*2.+aI*2.))*vOn/-mv.z; }`,
    fragmentShader: `uniform float uNight; varying float vOn; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r=length(p); if(r>1.) discard;
        float core=smoothstep(.13,.07,r), halo=pow(1.-r,3.)*.75, ray=(exp(-abs(p.x)*60.)+exp(-abs(p.y)*60.))*pow(1.-r,2.)*.6;
        float a=min(1.,core+halo+ray)*vOn; gl_FragColor=vec4(mix(vec3(1.,.66,.26),vec3(1.,.97,.9),clamp(core+ray,0.,1.))*a,a*mix(mix(.7,.1,uNight),1.,core)); }` }));
  lights.frustumCulled = false; lights.renderOrder = 3; scene.add(lights);

  /* ---------- a ribbon of gold light winding up the tree, for the third shared goal ---------- */
  const RIB = small ? 420 : 640, rp = new Float32Array(RIB * 3), rh = new Float32Array(RIB * 2);
  for (let i = 0; i < RIB; i++) {
    const h = i / RIB, a = h * 6.2832 * 4.2, r = radiusAt(h * .97) * 1.08 + .1, j = rnd(.05, -.05);
    rp.set([Math.cos(a) * r, h * TREE_H * .98 - TREE_H / 2 + j, Math.sin(a) * r], i * 3); rh.set([h, rnd()], i * 2);
  }
  const ribGeo = new T.BufferGeometry(); ribGeo.setAttribute('position', new T.BufferAttribute(rp, 3)); ribGeo.setAttribute('aH', new T.BufferAttribute(rh, 2));
  const ribbon = new T.Points(ribGeo, new T.ShaderMaterial({ ...glow, uniforms: U,
    vertexShader: `${COMMON} uniform float uRibbon; attribute vec2 aH; varying float vA,vHot;
      void main(){ vec4 mv=viewMatrix*vec4(onTree(position),1.); gl_Position=projectionMatrix*mv;
        float run=pow(.5+.5*sin(aH.x*19.-uTime*1.5),5.); vHot=run; vA=smoothstep(aH.x-.04,aH.x+.02,uRibbon*1.06)*uTree*uShow*(.38+.62*run)*(.8+.2*sin(uTime*3.+aH.y*60.));
        gl_PointSize=max(uPx*(.10+.05*aH.y+.12*run)*clamp(uScale,.5,2.4)/-mv.z,2.5); }`,
    fragmentShader: 'uniform float uNight; varying float vA,vHot; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=(smoothstep(.42,.2,r)+pow(1.-r,2.)*.6)*vA; vec3 c=mix(mix(vec3(.80,.46,.06),vec3(.95,.62,.14),vHot),mix(vec3(1.,.66,.22),vec3(1.,.93,.72),vHot),uNight); gl_FragColor=vec4(c*a,a*mix(.95,.3,uNight)); }' }));
  ribbon.frustumCulled = false; ribbon.renderOrder = 3; ribbon.visible = false; scene.add(ribbon);

  /* ---------- wrapped gifts under the tree, for the fourth shared goal ---------- */
  const gifts = new T.Group();
  {
    const box = (w, h, d, e) => {                      // a box with softly rounded edges
      const q = new T.Shape(), x = w / 2 - e, y = h / 2 - e; q.moveTo(-x, -y); q.lineTo(x, -y); q.lineTo(x, y); q.lineTo(-x, y); q.closePath();
      const g = new T.ExtrudeGeometry(q, { depth: d - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 3 }); g.translate(0, h / 2, -d / 2 + e); return g;
    };
    const loop = new T.TorusGeometry(.5, .13, 10, 32); loop.scale(1, .62, 1.5);
    const satin = c => new T.MeshPhysicalMaterial({ color: c, roughness: .34, metalness: .25, sheen: 1, sheenRoughness: .4, sheenColor: new T.Color(0xffe6d2), envMapIntensity: 1.1 });
    const paper = c => new T.MeshPhysicalMaterial({ color: c, roughness: .42, metalness: .12, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .9 });
    const copper = satin(0xd08a62), cream = satin(0xf2dfd0), wine = satin(0x8c1a36);
    for (const [w, h, d, x, z, turn, c, tie] of [[1, .62, .8, -1.15, 1.25, .35, 0x7a1230, copper], [.72, .82, .72, -.1, 1.65, -.3, 0x14523a, cream], [.95, .5, .75, .82, 1.5, .22, 0xe9d6c8, wine], [.6, .56, .6, 1.62, 1.0, -.5, 0xa8603e, cream]]) {
      const g = new T.Group(), k = .16;
      g.add(new T.Mesh(box(w, h, d, .025), paper(c)), new T.Mesh(box(k, h + .02, d + .02, .008), tie), new T.Mesh(box(w + .02, h + .02, k, .008), tie));
      for (const s of [-1, 1]) { const l = new T.Mesh(loop, tie); l.scale.setScalar(.27); l.position.set(s * .13, h + .1, 0); l.rotation.set(0, s * .35, s * .42); g.add(l); }
      const knot = new T.Mesh(new T.SphereGeometry(.07, 20, 14), tie); knot.position.y = h + .06; knot.scale.set(1.1, .8, 1.2); g.add(knot);
      g.position.set(x, 0, z + .3); g.rotation.y = turn; g.userData.s = gifts.children.length * .18; gifts.add(g);
    }
  }
  gifts.visible = false; scene.add(gifts);

  /* ---------- northern lights behind the tree, for the fifth shared goal ---------- */
  const aurora = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...glow, depthTest: false, uniforms: U,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime,uAurora,uNight,uTree,uShow; varying vec2 v;
      float veil(float x,float k,float s){ float t=uTime*s; return .34+.16*sin(x*3.1*k+t)+.08*sin(x*7.3*k-t*1.4+k)+.04*sin(x*15.*k+t*2.1); }
      vec3 band(vec2 p,float k,float s,vec3 low,vec3 high){
        float d=p.y-veil(p.x,k,s); float up=smoothstep(0.,.05,d)*exp(-max(d,0.)*4.6);
        float fold=.55+.45*sin(p.x*34.*k+sin(p.x*9.+uTime*s*2.)*3.+uTime*s*3.); fold*=.6+.4*sin(p.x*71.*k-uTime*s*2.);
        return mix(low,high,clamp(d*2.6,0.,1.))*up*(.35+.65*max(fold,0.)); }
      void main(){
        vec3 c=band(v,1.,.16,vec3(.10,.95,.58),vec3(.55,.20,.62))+band(v+vec2(.4,.10),.7,.11,vec3(.12,.72,.66),vec3(.85,.28,.42))*.8;
        float a=uAurora*uTree*uShow*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(1.,.75,v.y);
        c*=a*mix(.55,.62,uNight); gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*mix(.75,.12,uNight)); }` }));
  aurora.renderOrder = -3; aurora.frustumCulled = false; aurora.visible = false; scene.add(aurora);

  /* ---------- the cross: a dark silhouette behind the tree, with a low warm light behind it ---------- */
  const CROSS = [3.62, 2.05, 5.0, .2];   // beam height, half span, top, half width
  const cross = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...glow,
    uniforms: { ...U, uBox: { value: new T.Vector4() }, uArm: { value: new T.Vector4() }, uHere: { value: 1 } },
    vertexShader: 'uniform vec4 uBox; varying vec2 v; void main(){ v=mix(uBox.xy,uBox.zw,uv); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime,uNight,uTree,uShow,uLit,uHere; uniform vec4 uBox,uArm; varying vec2 v;
      float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
      void main(){                                         // uArm: beam height, half span, top, half width
        float foot=uBox.y+1.2, mid=(uArm.z+foot)*.5, w=uArm.w;
        float d=min(box(v-vec2(0.,mid),vec2(w,uArm.z-mid)),box(v-vec2(0.,uArm.x),vec2(uArm.y,w)));
        float px=fwidth(d), body=smoothstep(px,-px,d);
        float low=smoothstep(foot,foot+2.6,v.y);           // the foot fades into the dark under the tree
        float r=length((v-vec2(0.,uArm.x))*vec2(.8,.62));
        vec2 e=min(v-uBox.xy,uBox.zw-v); float edge=smoothstep(0.,2.4,e.x)*smoothstep(0.,2.4,e.y);
        float light=(exp(-r*r*.16)*.30+exp(-max(d,0.)*1.5)*.10*low)*edge*(.95+.05*sin(uTime*.5));
        float rim=smoothstep(.03,0.,abs(d))*low*.16*exp(-r*.2);
        float on=uTree*uShow*uHere*mix(.35,1.,uLit);
        vec3 warm=mix(vec3(.96,.66,.42),vec3(.86,.68,.58),uNight);
        vec3 dark=mix(vec3(.36,.17,.20),vec3(.035,.008,.018),uNight);
        float cover=body*low*mix(.62,.94,uNight), la=(light*(1.-body)+rim)*mix(.55,1.,uNight);
        gl_FragColor=vec4(dark*cover+warm*la,min(1.,cover+la*mix(.9,.2,uNight)))*on; }` }));
  cross.renderOrder = -2; cross.frustumCulled = false; scene.add(cross);

  /* ---------- fireworks, for the last shared goal and for midnight ---------- */
  const SHELLS = 5, SPARKS = small ? 170 : 260, FN = SHELLS * SPARKS, fd = new Float32Array(FN * 3), fk = new Float32Array(FN * 2);
  for (let i = 0; i < FN; i++) { const y = rnd(1, -1), a = rnd(6.2832), r = Math.sqrt(1 - y * y), k = rnd(1.05, .82); fd.set([Math.cos(a) * r * k, y * k, Math.sin(a) * r * k], i * 3); fk.set([Math.floor(i / SPARKS), rnd()], i * 2); }
  const fireGeo = new T.BufferGeometry(); fireGeo.setAttribute('position', new T.BufferAttribute(fd, 3)); fireGeo.setAttribute('aK', new T.BufferAttribute(fk, 2));
  const shells = Array.from({ length: SHELLS }, () => new T.Vector4(0, 0, 0, 9)), shellHue = Array.from({ length: SHELLS }, () => new T.Vector4(1, .7, .4, 1));
  const fire = new T.Points(fireGeo, new T.ShaderMaterial({ ...glow, uniforms: { ...U, uShell: { value: shells }, uHue: { value: shellHue } },
    vertexShader: `${COMMON} uniform vec4 uShell[${SHELLS}],uHue[${SHELLS}]; attribute vec2 aK; varying vec4 vC;
      void main(){ int i=int(aK.x+.5); vec4 s=uShell[i],h=uHue[i]; float t=s.w;
        vec3 p=s.xyz+position*h.w*(1.-exp(-t*2.6)); p.y-=t*t*.28*h.w;
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float a=smoothstep(0.,.05,t)*smoothstep(1.6+aK.y,.5,t)*(t>1.?.55+.45*sin(uTime*24.+aK.y*90.):1.);
        vC=vec4(mix(vec3(1.,.96,.86),h.rgb,smoothstep(.0,.5,t)),a*uShow); gl_PointSize=max(uPx*(.07+.06*aK.y)*mix(1.5,.8,min(t,1.))/-mv.z,2.4); }`,
    fragmentShader: 'uniform float uNight; varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=(smoothstep(.45,.15,r)+pow(1.-r,2.)*.5)*vC.a; gl_FragColor=vec4(mix(vC.rgb*.8,vC.rgb,uNight)*a,a*mix(.95,.2,uNight)); }' }));
  fire.frustumCulled = false; fire.renderOrder = 4; fire.visible = false; scene.add(fire);
  let shellN = 0;
  const HUES = [[1, .66, .28], [1, .34, .38], [.45, 1, .66], [1, .84, .72]];

  /* ---------- the snowstorm ---------- */
  const FLAKES = small ? 1700 : 2600, sp = new Float32Array(FLAKES * 3), sk = new Float32Array(FLAKES);
  for (let i = 0; i < FLAKES; i++) { sp.set([rnd(20), rnd(FALL), rnd(8, -8)], i * 3); sk[i] = rnd(); }
  const stormGeo = new T.BufferGeometry(); stormGeo.setAttribute('position', new T.BufferAttribute(sp, 3)); stormGeo.setAttribute('aS', new T.BufferAttribute(sk, 1));
  const storm = new T.Points(stormGeo, new T.ShaderMaterial({ ...glow, uniforms: U,
    vertexShader: `${COMMON} uniform float uStorm,uGust; attribute float aS; varying float vA;
      void main(){ vec3 p=position; float sway=sin(uTime*1.7+aS*40.)*.35;
        p.x=mod(p.x+uGust*(5.+aS*4.)+sway,20.)-10.; p.y=mod(p.y-uGust*(3.4+aS*3.),${FALL}.)-${FALL / 2}.; p.y+=sin(p.x*.8+uTime*2.)*.3;
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=smoothstep(aS*.5,aS*.5+.5,uStorm)*uShow*(.55+.4*aS);
        gl_PointSize=max(uPx*(.05+.10*aS*aS)/-mv.z,2.2); }`,
    fragmentShader: 'uniform float uNight,uGold; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,r)*vA; vec3 c=mix(mix(vec3(.62,.69,.72),vec3(.95,.97,1.),uNight),vec3(1.,.8,.36),uGold); gl_FragColor=vec4(c*a,a); }' }));
  storm.frustumCulled = false; storm.renderOrder = 5; storm.visible = false; scene.add(storm);

  /* ---------- snow shaken off the tree ---------- */
  const PUFF = small ? 500 : 800, pf = new Float32Array(PUFF * 3), pv = new Float32Array(PUFF * 4);
  for (let i = 0; i < PUFF; i++) { const s = spots[Math.floor(rnd(spots.length))]; pf.set(s.slice(0, 3), i * 3); const a = Math.atan2(s[2], s[0]); pv.set([Math.cos(a) * rnd(1.6, .2), rnd(.7, -.3), Math.sin(a) * rnd(1.6, .2), rnd()], i * 4); }
  const puffGeo = new T.BufferGeometry(); puffGeo.setAttribute('position', new T.BufferAttribute(pf, 3)); puffGeo.setAttribute('aV', new T.BufferAttribute(pv, 4));
  const puff = new T.Points(puffGeo, new T.ShaderMaterial({ ...glow, uniforms: U,
    vertexShader: `${COMMON} uniform float uPuff; attribute vec4 aV; varying float vA;
      void main(){ float t=max(0.,uPuff-aV.w*.35); vec3 p=onTree(position)+aV.xyz*(1.-exp(-t*2.2))*uScale; p.y-=t*t*(.5+aV.w*.6)*uScale; p.x+=sin(t*3.+aV.w*30.)*.1*t;
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=step(.001,t)*smoothstep(2.6,.6,t)*.85; gl_PointSize=max(uPx*(.05+aV.w*.09)*clamp(uScale,.6,2.)/-mv.z,2.); }`,
    fragmentShader: 'uniform float uNight; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,r)*vA; gl_FragColor=vec4(mix(vec3(.72,.78,.77),vec3(.95,.97,1.),uNight)*a,a); }' }));
  puff.frustumCulled = false; puff.renderOrder = 3; puff.visible = false; scene.add(puff);

  /* ---------- writing in copper dust ---------- */
  const INK = small ? 3200 : 5200, inkTo = new Float32Array(INK * 3), inkFrom = new Float32Array(INK * 3), inkBorn = new Float32Array(INK * 2).fill(-1);
  const inkGeo = new T.BufferGeometry();
  inkGeo.setAttribute('position', new T.BufferAttribute(inkTo, 3)); inkGeo.setAttribute('aFrom', new T.BufferAttribute(inkFrom, 3)); inkGeo.setAttribute('aBorn', new T.BufferAttribute(inkBorn, 2));
  const ink = new T.Points(inkGeo, new T.ShaderMaterial({ ...glow, uniforms: { ...U, uClock: { value: 0 } },
    vertexShader: `${COMMON} uniform float uBlow,uClock; attribute vec3 aFrom; attribute vec2 aBorn; varying float vA,vS;
      void main(){ vS=aBorn.y; float t=clamp((uClock-aBorn.x)/(.35+.55*vS),0.,1.), e=1.-pow(1.-t,3.);
        vec3 p=mix(aFrom,position,e); p.xy+=vec2(sin(uTime*1.3+vS*50.),cos(uTime*1.1+vS*70.))*.012;
        p+=vec3(sin(vS*40.)*1.6+1.2,cos(vS*63.)*1.2+.9,sin(vS*90.))*uBlow*uBlow*2.2;
        vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        vA=step(0.,aBorn.x)*(1.-uBlow)*smoothstep(0.,.2,t)*(.7+.3*sin(uTime*(2.+vS*4.)+vS*60.)); gl_PointSize=max(uPx*(.035+.07*vS*vS*vS)*(1.+(1.-e))/-mv.z,2.4); }`,
    fragmentShader: 'uniform float uNight; varying float vA,vS; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,r)*vA; vec3 c=mix(mix(vec3(.56,.24,.12),vec3(.74,.40,.24),vS),mix(vec3(1.,.62,.42),vec3(1.,.88,.78),vS),uNight); gl_FragColor=vec4(c*a,a*mix(1.,.45,uNight)); }' }));
  ink.frustumCulled = false; ink.renderOrder = 4; ink.visible = false; scene.add(ink);
  let inkN = 0, inkLast = null, clock = 0;

  /* ---------- the glint on a bauble that was tapped ---------- */
  const glint = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...glow, depthTest: false, uniforms: { uK: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uK; varying vec2 v; void main(){ float r=length(v), a=(pow(max(0.,1.-r),5.)+(exp(-abs(v.x)*42.)+exp(-abs(v.y)*42.))*pow(max(0.,1.-r),2.))*uK; a=min(a,1.); gl_FragColor=vec4(vec3(1.,.95,.84)*a,a*.5); }' }));
  glint.renderOrder = 5; glint.visible = false; scene.add(glint);

  /* ---------- wishes: a bauble lit from inside, with the sender's name on it ---------- */
  const face = new T.SphereGeometry(1.012, 40, 28, 0, Math.PI), aura = new T.PlaneGeometry(2, 2);
  const over = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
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
    if (b.lit) { scene.remove(b.lit.face, b.lit.aura); b.lit.map.dispose(); b.lit.face.material.dispose(); b.lit.aura.material.dispose(); b.lit = null; }
    if (!name) return;
    const uOn = { value: 1 }, map = nameplate(name);
    const f = new T.Mesh(face, new T.ShaderMaterial({ ...over, uniforms: { uOn, uMap: { value: map } },
      vertexShader: 'varying vec3 n; void main(){ n=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uOn; uniform sampler2D uMap; varying vec3 n; void main(){
        vec3 q=normalize(n); float k=smoothstep(.12,.95,q.z);
        vec3 c=mix(vec3(.78,.24,.07),vec3(1.,.87,.62),k); float a=(.12+.84*k)*uOn;
        vec2 t=vec2(atan(q.x,q.z)/2.1+.5, asin(q.y)/1.05+.5);
        float ink=(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)?texture2D(uMap,t).a:0.;
        c=mix(c,vec3(.25,.03,.07),ink*uOn); a=max(a,ink*uOn); gl_FragColor=vec4(c*a,a); }` }));
    const g = new T.Mesh(aura, new T.ShaderMaterial({ ...over, uniforms: { uOn, uNight: U.uNight },
      vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uOn,uNight; varying vec2 v; void main(){ float a=pow(max(0.,1.-length(v)),2.2)*uOn*mix(.5,.75,uNight); gl_FragColor=vec4(vec3(1.,.62,.30)*a,a*mix(.8,.15,uNight)); }' }));
    f.renderOrder = 3; g.renderOrder = 2; f.frustumCulled = g.frustumCulled = false;
    scene.add(g, f); b.lit = { name, uOn, map, face: f, aura: g };
  }
  let rung = null, plain = false;                      // plain: no names, for a picture that leaves the site

  /* ---------- candlelight: a wax candle in front of the dimmed tree ---------- */
  const candle = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...over, depthTest: false, uniforms: U,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `precision highp float; uniform float uTime,uCandle,uFlame,uLean,uOut,uAspect; varying vec2 v;
      float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
      float drip(vec2 p,float x,float len,float w){ p.x-=x; p.y+=clamp(-p.y,0.,len); float d=length(p*vec2(1.,.8))/w; return smoothstep(1.,.0,d*d); }
      float drips(vec2 p){ p.x+=.0022*sin(p.y*70.+p.x*90.); return max(max(drip(p,-.056,.074,.0120),drip(p,-.030,.026,.0150)),max(drip(p,.022,.128,.0125),max(drip(p,.041,.060,.0140),drip(p,.066,.036,.0090)))); }
      void lay(inout vec4 o,vec3 c,float a){ o.rgb=mix(o.rgb,c,a); o.a=max(o.a,a); }
      void main(){
        vec2 p=v*vec2(uAspect,1.)*.5; const float R=.078, TOP=-.185; float px=fwidth(p.y)*1.2;
        float fl=noise(vec2(uTime*2.1,3.))*.6+noise(vec2(uTime*5.3,9.))*.4, L=uFlame*(.90+.12*fl);
        vec2 heart=vec2(uLean*.045,TOP+.115); float d=length((p-heart)*vec2(1.,.86));
        vec4 o=vec4(vec3(1.,.46,.15)*(exp(-d*5.2)*.34+exp(-d*15.)*.62)*L, mix(.93,.70,exp(-d*d*9.)*L));
        o.rgb+=(hash(p*911.+fract(uTime))-.5)*.012;                                        // keeps the wide glow free of bands

        // wax
        float rim=TOP+.005*sin(p.x*61.)+.004*noise(vec2(p.x*70.,2.)), nx=p.x/R, bow=sqrt(max(0.,1.-nx*nx));
        float h=rim-.011*bow-p.y;                                                          // depth below the near edge of the rim
        float inside=smoothstep(px,-px,abs(p.x)-R)*smoothstep(-px,px,rim+.013*bow-p.y);
        if(inside>0.){
          vec2 q0=vec2(p.x,p.y-TOP+.012); float dr=drips(q0), lean=dr-drips(q0+vec2(.0035,-.004));
          float dd=max(h,0.), side=pow(bow,.7);
          vec3 c=vec3(.80,.60,.46)*(.05+.05*side);
          c+=L*vec3(1.,.50,.20)*exp(-dd*8.5)*(.32+.55*side)*.95;                           // light carried down inside the wax
          c+=L*vec3(1.,.66,.36)*exp(-dd*34.)*.38*side;
          c*=.94+.12*noise(p*vec2(26.,9.));
          c+=(L*.9+.05)*exp(-dd*7.)*vec3(1.,.70,.46)*(dr*.10+lean*.34);
          if(h<0.){                                                                        // the melted pool on top
            vec2 e=vec2(nx,(p.y-rim)/.0125); float r=length(e);
            vec3 pool=vec3(.98,.60,.27)*(.05+.80*L)*(.72+.28*(1.-r)); pool+=L*vec3(1.,.86,.6)*exp(-(p.x-uLean*.01)*(p.x-uLean*.01)*7200.)*.7*smoothstep(1.,.2,r);
            c=mix(pool,vec3(1.,.74,.48)*(.06+.94*L),smoothstep(.74,.95,r));
          }
          lay(o,c,inside);
        }
        // wick
        float wy=(p.y-TOP+.004)/.034, wx=.0035*sin(max(wy,0.)*2.6);
        float wick=smoothstep(.0026+px,.0026-px*.5,abs(p.x-wx))*step(0.,wy)*smoothstep(1.02,.96,wy);
        float ember=smoothstep(.62,1.,wy)*max(uFlame*.9,exp(-uOut*.9));
        lay(o,mix(vec3(.05,.025,.02)+L*vec3(.12,.04,.01),vec3(1.,.36,.08),ember),wick);

        // flame
        float tall=.185*(.93+.09*fl)*sqrt(max(uFlame,0.))*(1.-.22*min(abs(uLean),1.4)), t=(p.y-TOP-.016)/max(tall,.001);
        if(t>0.&&t<1.&&uFlame>.01){
          float cx=uLean*.105*pow(t,1.55)+(noise(vec2(t*2.2-uTime*2.4,1.))-.5)*.017*t*t, hw=.058*pow(t,.46)*pow(1.-t,.80)*(.55+.45*uFlame), q=abs(p.x-cx)/max(hw,.0004);
          float body=smoothstep(1.,.38,q)*smoothstep(0.,.07,t);
          vec3 c=mix(vec3(1.,.36,.05),vec3(1.,.74,.30),smoothstep(1.,.62,q)); c=mix(c,vec3(1.,.95,.76),smoothstep(.80,.18,q)*smoothstep(.16,.42,t)*smoothstep(1.05,.55,t));
          float low=smoothstep(.27,.06,t); c=mix(c,vec3(.20,.30,.92)*.75,low*smoothstep(.15,.9,q)*.85);
          float dark=smoothstep(.6,.0,q)*smoothstep(.30,.10,t); c=mix(c,vec3(.62,.27,.08),dark*.75);
          lay(o,c,body*mix(1.,.60,max(low,dark))*min(1.,uFlame*1.6));
        }
        // smoke after it is put out
        if(uOut<7.){
          float y=p.y-TOP-.03, rise=uOut*.13, s=smoothstep(rise,rise-.10,y)*step(0.,y);
          float x=p.x-wx-(noise(vec2(y*7.-uTime*.9,4.))-.5)*.16*min(y*3.2,1.)-(noise(vec2(y*19.-uTime*1.7,7.))-.5)*.035*min(y*4.,1.), w=.0028+y*.040;
          float a=(exp(-x*x/(w*w))*.5+exp(-(x-w*.9*sin(y*22.-uTime*1.2))*(x-w*.9*sin(y*22.-uTime*1.2))/(w*w*.12))*.35)*s*smoothstep(0.,.25,uOut)*smoothstep(6.5,2.5,uOut)*exp(-y*3.2);
          o.rgb+=vec3(.62,.58,.60)*a*.55; o.a=max(o.a,a*.5);
        }
        gl_FragColor=vec4(o.rgb,min(o.a,1.))*uCandle;
      }` }));
  candle.frustumCulled = false; candle.renderOrder = 20; candle.visible = false; scene.add(candle);

  /* ---------- layout ---------- */
  const base = { s: 1, x: 0, y: 0 }, home = { s: 1, x: 0, y: 0 }, zoom = { z: 1, x: 0, y: 0 };
  let W = 1, H = 1, visW = 1, visH = 1;
  const toWorld = (x, y) => [(x / W - .5) * visW, -(y / H - .5) * visH];
  let slotNow = null;
  function resize(slot) { slotNow = slot; fit(innerWidth, innerHeight, slot, ratio); }
  function fit(w, h, slot, ratio) {
    W = w; H = h; U.uAspect.value = W / H;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    visH = 2 * Math.tan(FOV * Math.PI / 360) * CAM; visW = visH * W / H;
    U.uPx.value = H * ratio * 1.2;
    const sw = slot.width / W * visW, sh = slot.height / H * visH;
    const s = home.s = Math.min(sh / (CROSS[2] + TREE_H / 2 + .9), sw / (TREE_R * 2 + .3), 1.5);
    const [x, y] = toWorld(slot.left + slot.width / 2, slot.top + slot.height / 2);
    home.x = x; home.y = Math.min(y - .02 * s, y + sh / 2 - (CROSS[2] + .05) * s);   // the cross stays below the words above it
    if (crib) stable();
    place();
    aurora.position.set(0, visH * .32, -3); aurora.scale.set(visW * 1.6, visH * .78, 1);
  }
  /* On the loading screen the figures stand in front of the tree, and the star is up in the sky */
  let crib = null;
  const opening = { k: 0, cross: 1, star: 1, s: 1, x: 0, y: 0, sx: 0, sy: 0 };   // k: 1 on the loading screen, 0 at home
  function stable() {
    const tall = W / H < .8, u = visH / H, wide = tall ? Math.min(W * 1.04, H * .64) : Math.min(H * .84, W * .7), high = wide * 1100 / 1800, foot = H - Math.max(H * .112, 82);
    const top = H * (tall ? .165 : .09), under = foot - high * .40, o = opening;
    o.s = Math.min((under - top) * u / (CROSS[2] + TREE_H / 2 + .9), W * u / (TREE_R * 2 + .3));
    o.x = 0; o.y = toWorld(0, top)[1] - (CROSS[2] + .05) * o.s;
    [o.sx, o.sy] = toWorld(tall ? W * .8 : W / 2 + Math.min(H * .42, W * .36), H * (tall ? .115 : .14));
    crib.place(0, toWorld(0, foot)[1], wide * u, o.sx, o.sy, visW / 2, visH / 2);
  }
  function place() {
    for (const k of ['s', 'x', 'y']) base[k] = home[k] + (opening[k] - home[k]) * (crib ? opening.k : 0);
    U.uScale.value = base.s * zoom.z; U.uAt.value.set(base.x * zoom.z + zoom.x, base.y * zoom.z + zoom.y, 0);
  }
  /* Settle the copper dust around a rectangle given in screen pixels */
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
  const ptr = { x: 99, y: 99, on: 0 };
  let spinV = 0, scrollTo = 0, night = -1;
  const api = {
    U, resize, garland, reduced, renderer,
    point(x, y, on) { if (on) [ptr.x, ptr.y] = toWorld(x, y); if (on && U.uPtr.value.x > 50) { U.uPtr.value.x = ptr.x; U.uPtr.value.y = ptr.y; } ptr.on = on ? 1 : 0; },
    burst(x, y) { if (reduced()) return; const [a, b] = toWorld(x, y); U.uBurst.value.set(a, b, 0); },
    spin(v) { spinV = clamp(spinV + v, -6, 6); },
    scroll(y, v) { scrollTo = y / H * 2.2; U.uVel.value += (clamp(v / 40, -1, 1) - U.uVel.value) * .3; },
    zoom, toWorld,
    /* The nativity for the loading screen: `opening` and the dials it returns are moved by app.js, then endNativity clears it away */
    opening,
    nativity(art) { crib = window.makeNativity(T, scene, U, { ...art, cross: CROSS }, small); opening.k = 1; opening.cross = opening.star = 0; stable(); place(); return crib; },
    endNativity() { crib?.remove(); crib = null; opening.k = 0; opening.cross = opening.star = 1; place(); },
    hold: false,                                       // true while a new wish is being shown: the tree stops turning
    baubles: balls.length - 1,                         // how many can carry a name
    secret,
    /* Names for the baubles, newest first */
    names(list) { const spread = balls.map((_, i) => i * 17 % balls.length).filter(i => i !== secret); balls.forEach((b, i) => { const n = list[spread.indexOf(i)] || ''; if ((b.lit?.name || '') !== n) label(b, n); }); },
    nameAt(i) { return balls[i]?.lit?.name || ''; },
    /* Light the bauble that faces the reader. Returns it with the zoom that brings it to the middle. */
    lightUp(name, z = 3.6) {
      let i = -1, top = -9;
      balls.forEach((b, k) => { if (!b.w || k === secret) return; const v = b.w[2] / U.uScale.value - Math.abs(b.p[1] + .7) * .5 - (b.lit ? .5 : 0); if (v > top) { top = v; i = k; } });
      if (i < 0) i = 0;
      const b = balls[i], a = U.uSpin.value, s = base.s * z;
      label(b, name); b.lit.uOn.value = 0; b.grow = 1; b.front = 0;
      return { i, b, on: b.lit.uOn, x: -base.x * z - (b.p[0] * Math.cos(a) + b.p[2] * Math.sin(a)) * s, y: -base.y * z - b.p[1] * s, z };
    },
    /* Zoom to z, keeping the point that was under (x0, y0) under the finger at (x, y) */
    pinch(from, x0, y0, z, x, y) {
      const [ax, ay] = toWorld(x0, y0), [bx, by] = toWorld(x, y), lx = base.s * 3 * z, ly = base.s * 4 * z;
      zoom.z = clamp(z, .85, 3.6);
      zoom.x = bx - (ax - from.x) / from.z * zoom.z; zoom.y = by - (ay - from.y) / from.z * zoom.z;
      zoom.x = clamp(zoom.x, -lx - base.x * zoom.z, lx - base.x * zoom.z); zoom.y = clamp(zoom.y, -ly - base.y * zoom.z, ly - base.y * zoom.z);
    },
    /* The bauble nearest to a tap, or -1 */
    pick(x, y) {
      const [px, py] = toWorld(x, y), reach = Math.max(28 / H * visH, 0); let best = -1, d = 9;
      balls.forEach((b, i) => {
        if (!b.w || b.w[2] < -.25 * U.uScale.value) return;
        const k = CAM / (CAM - b.w[2]), l = Math.hypot(b.w[0] * k - px, b.w[1] * k - py);
        if (l < Math.max(reach, b.size * U.uScale.value * 1.3) && l < d) { d = l; best = i; }
      });
      return best;
    },
    ring(i, push) { balls[i].hit = { t: 0, a: push || .8 }; rung = balls[i]; },
    shake() { U.uPuff.value = 0; puff.visible = true; for (const b of balls) if (Math.random() < .6) b.hit = { t: 0, a: Math.random() - .5 }; },
    inkAt(x, y) {
      const [wx, wy] = toWorld(x, y), d = inkLast ? Math.hypot(wx - inkLast[0], wy - inkLast[1]) : 0, n = inkLast ? Math.ceil(d / .011) : 8;
      U.uBlow.value = 0; ink.visible = true;
      for (let i = 1; i <= Math.min(n, 400); i++) {
        const u = i / n, k = inkN++ % INK, g = Math.random() * 6.2832, q = Math.pow(Math.random(), 2) * .1;
        const ex = inkLast ? inkLast[0] + (wx - inkLast[0]) * u : wx, ey = inkLast ? inkLast[1] + (wy - inkLast[1]) * u : wy;
        inkTo.set([ex + Math.cos(g) * q, ey + Math.sin(g) * q, (Math.random() - .5) * .2], k * 3);
        const f = Math.random() * 6.2832, r = 1 + Math.random() * 2.4;
        inkFrom.set([ex + Math.cos(f) * r, ey + Math.sin(f) * r, Math.random() * 2], k * 3);
        inkBorn.set([clock, Math.random()], k * 2);
      }
      inkLast = [wx, wy];
      for (const a of ['position', 'aFrom', 'aBorn']) inkGeo.attributes[a].needsUpdate = true;
    },
    inkUp() { inkLast = null; },
    inkGone() { inkBorn.fill(-1); inkGeo.attributes.aBorn.needsUpdate = true; ink.visible = false; inkN = 0; U.uBlow.value = 0; },
    get inked() { return inkN; },
    /* Send up a firework. With no place given, it opens somewhere above the middle of the screen. */
    firework(x = (Math.random() - .5) * visW * .8, y = visH * (.1 + Math.random() * .3), size = 1.5 + Math.random() * .9, hue = Math.floor(Math.random() * HUES.length)) {
      if (reduced()) return;
      const i = shellN++ % SHELLS; shells[i].set(x, y, -1.5, 0); shellHue[i].set(...HUES[hue], size * Math.min(1, visW / 9 + .35)); fire.visible = true;
    },
    get starAt() { return [star.position.x, star.position.y]; },
    /* Draw the lit tree by itself at w by h pixels, inside `slot`, and hand the canvas to `use`. The screen never shows it. */
    portrait(w, h, slot, use) {
      const want = { uTree: 1, uShow: 1, uLit: 1, uFrame: 0, uNight: 1, uScroll: 0, uVel: 0, uSpin: .4, uFlash: 0, uStorm: 0, uCandle: 0, uStar: Math.max(.45, U.uStar.value) };
      const kept = {}, z = { ...zoom }, spun = spinV, to = scrollTo, light = api.light, burst = U.uBurst.value.z, on = U.uPtr.value.z;
      for (const k in want) { kept[k] = U[k].value; U[k].value = want[k]; }
      Object.assign(zoom, { z: 1, x: 0, y: 0 }); spinV = scrollTo = 0; plain = api.light = true; U.uBurst.value.z = 9; U.uPtr.value.z = 0;
      try { fit(w, h, slot, 1); render(0); use(canvas); }
      finally {
        for (const k in want) U[k].value = kept[k];
        Object.assign(zoom, z); spinV = spun; scrollTo = to; plain = false; api.light = light; U.uBurst.value.z = burst; U.uPtr.value.z = on;
        resize(slotNow); render(0);
      }
    },
    light: false,                                      // true while the wish form is open: draw every other frame
    render,
  };

  /* ---------- drawing ---------- */
  const m = new T.Matrix4(), v = new T.Vector3(), quat = new T.Quaternion(), size = new T.Vector3(), tiltE = new T.Euler();
  let slow = 0, frames = 0, share = 1;
  function render(dt) {
    dt = Math.min(dt, .05);
    const still = reduced();
    if (!still) { U.uTime.value += dt; if (!api.hold) U.uSpin.value += (.12 + spinV) * dt; }
    spinV *= Math.exp(-dt * 1.7);
    U.uScroll.value += (scrollTo - U.uScroll.value) * (1 - Math.exp(-dt * 6));
    U.uVel.value *= Math.exp(-dt * 2.5);
    U.uBurst.value.z += dt; place();
    clock += dt; ink.material.uniforms.uClock.value = clock;
    if (U.uStorm.value > .001) U.uGust.value += dt * U.uStorm.value; storm.visible = U.uStorm.value > .001;
    if (fire.visible) { let on = false; for (const q of shells) { q.w += dt; if (q.w < 2.7) on = true; } fire.visible = on; }
    U.uPuff.value += dt; if (U.uPuff.value > 3.2) puff.visible = false;
    const p = U.uPtr.value, e = 1 - Math.exp(-dt * 9);
    p.x += (ptr.x - p.x) * e; p.y += (ptr.y - p.y) * e; p.z += (ptr.on - p.z) * (1 - Math.exp(-dt * 5));
    U.uOut.value += dt; candle.visible = U.uCandle.value > .002;
    if (night !== U.uNight.value) { night = U.uNight.value; renderer.toneMappingExposure = 1.15 - night * .25; key.intensity = 2.6 - night * 1.2; }

    const t = U.uTime.value, wT = U.uTree.value, s = U.uScale.value, at = U.uAt.value, show = U.uShow.value, c = Math.cos(U.uSpin.value), n = Math.sin(U.uSpin.value);
    const there = wT * show > .002;
    ribbon.visible = there && U.uRibbon.value > .001; aurora.visible = there && U.uAurora.value > .001; gifts.visible = there && U.uGifts.value > .001;
    fir.visible = trunk.visible = glass.visible = caps.visible = cross.visible = star.visible = halo.visible = shade.visible = there;
    if (there) {
      balls.forEach((b, i) => {
        v.set(b.p[0] * c + b.p[2] * n, b.p[1], b.p[2] * c - b.p[0] * n).multiplyScalar(s).add(at);
        const dx = v.x - p.x, dy = v.y - p.y, l = Math.hypot(dx, dy) + 1e-3, k = Math.max(0, 1 - l / 1.4) * p.z;
        v.x += dx / l * k * .2; v.y += dy / l * k * .1;
        let sw = Math.sin(t * 1.1 + b.s * 20) * .06 - spinV * .08 + dx / l * k * .5;
        if (b.hit) { b.hit.t += dt; sw += Math.sin(b.hit.t * 8) * b.hit.a * Math.exp(-b.hit.t * 1.5); if (b.hit.t > 4) b.hit = null; }
        b.w = [v.x + Math.sin(sw) * b.size * s * 1.1, v.y + (1 - Math.cos(sw)) * b.size * s * 1.1, v.z];   // it swings from its hook
        v.set(...b.w);
        quat.setFromEuler(tiltE.set(spinV * .05, 0, sw));
        v.z += (b.front || 0) * s;
        const grown = Math.max(1e-4, b.size * s * (b.lit ? 1.22 : 1) * (b.grow || 1) * step(wT * show, b.s * .4, b.s * .4 + .6));
        m.compose(v, quat, size.setScalar(grown));
        if (b.lit) {
          b.lit.face.position.copy(v); b.lit.face.quaternion.copy(quat); b.lit.face.scale.setScalar(grown);
          b.lit.aura.position.copy(v); b.lit.aura.scale.setScalar(grown * (2.5 + (still ? 0 : Math.sin(t * 1.3 + b.s * 30) * .15)));
        }
        glass.setMatrixAt(i, m); caps.setMatrixAt(i, m);
      });
      glass.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
      if (gifts.visible) {
        gifts.position.set(at.x, at.y - (TREE_H / 2 + .5) * s, 0); gifts.scale.setScalar(s);
        for (const q of gifts.children) { const k = step(U.uGifts.value * wT * show, q.userData.s, q.userData.s + .4); q.scale.setScalar(Math.max(1e-4, k)); q.position.y = (1 - k) * 1.2; }
      }
      const g = step(wT, .3, 1) * show;
      star.position.set(at.x, at.y + (TREE_H / 2 + .42) * s, .05);
      star.rotation.y = U.uSpin.value;                    // fixed to the tree, so it turns with it
      star.scale.setScalar(Math.max(1e-4, s * .92 * g * opening.star));
      if (crib) {
        const k = opening.k; star.position.x += (opening.sx - star.position.x) * k; star.position.y += (opening.sy - star.position.y) * k + Math.sin(k * Math.PI) * .25;
        crib.U.uTreeAt.value.set(at.x, at.y, s); crib.U.uFlare.value.set(star.position.x, star.position.y);
      }
      halo.material.uniforms.uHere.value = opening.star; cross.material.uniforms.uHere.value = opening.cross;
      halo.position.copy(star.position); halo.position.z = -.3; halo.scale.setScalar((3.6 + 3.4 * U.uStar.value) * s);
      trunk.position.set(at.x, at.y - (TREE_H / 2 + .2) * s, 0); trunk.scale.setScalar(Math.max(1e-4, s * g));
      {                                                // set back behind the boughs, sized to look level with the tree
        const z = -2.7 * s, k = (CAM - z) / CAM * s, [y, a, top, w] = CROSS, x0 = -a - 2.6, y0 = -TREE_H / 2 - 1.9, y1 = top + 2.4;
        cross.material.uniforms.uArm.value.set(y, a, top, w); cross.material.uniforms.uBox.value.set(x0, y0, -x0, y1);
        cross.position.set(at.x / s * k, at.y / s * k + (y0 + y1) / 2 * k, z); cross.scale.set(-2 * x0 * k, (y1 - y0) * k, 1);
      }
      shade.position.set(at.x, at.y - (TREE_H / 2 + .72) * s, -.6); shade.scale.set(7.4 * s, 1.25 * s, 1);
    }
    for (const b of balls) if (b.lit) b.lit.face.visible = b.lit.aura.visible = there && !plain;
    const h = rung?.hit;
    glint.visible = !!(there && h && h.t < .9);
    if (glint.visible) { glint.position.set(rung.w[0] - rung.size * s * .3, rung.w[1] + rung.size * s * .35, rung.w[2] + rung.size * s * 1.1); glint.scale.setScalar(rung.size * s * (6 + h.t * 3)); glint.rotation.z = h.t * .5; glint.material.uniforms.uK.value = Math.sin(Math.min(1, h.t / .9) * Math.PI); }
    lights.visible = there;
    renderer.render(scene, camera);
    if (++frames > 45 && !api.light && (share > .4 || ratio > 2)) {
      slow = slow * .95 + dt * .05;
      if (slow > .028) {
        if (share > .4) { share -= .2; geo.setDrawRange(0, Math.round(LAMPS + (N - LAMPS) * share)); }
        else { ratio = 2; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); U.uPx.value = H * ratio * 1.2; }
        slow = 0; frames = 0;
      }
    }
  }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  return api;
};
