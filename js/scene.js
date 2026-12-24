/* The 3D background: a fir tree with needle boughs, glass baubles, warm lights and a
   copper star, in soft out-of-focus snow. Away from the home page the tree folds away,
   and the copper dust drifts behind the wishes or settles around the wish form.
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
    uAt: { value: new T.Vector3() }, uPtr: { value: new T.Vector3(99, 99, 0) }, uBurst: { value: new T.Vector3(0, 0, 9) },
  };
  const COMMON = `
    uniform float uTime,uTree,uFrame,uLit,uShow,uNight,uScroll,uVel,uSpin,uPx,uScale,uFlash; uniform vec3 uAt,uPtr,uBurst;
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
        else { vC=vec4(mix(vec3(.62,.68,.65),vec3(.93,.96,1.),uNight),far*uShow*mix(mix(.5,.8,uNight),mix(.06,.06,uNight),vSoft)); gl_PointSize=max(aData.z*uPx*.12/-mv.z,2.); if(vSoft>.5) vC.rgb=mix(vec3(.74,.52,.42),vec3(1.,.74,.60),uNight); }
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
    uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uNight,uLit,uTree,uShow,uFlash,uStar,uTime; varying vec2 v; void main(){ float r=length(v), t=atan(v.y,v.x), ray=pow(abs(cos(t*4.+uTime*.12)),26.)+.7*pow(abs(cos(t*6.-uTime*.09)),40.), a=(pow(max(0.,1.-r),2.8)*(1.+uStar*.7)+uStar*ray*pow(max(0.,1.-r),2.)*.75)*smoothstep(.85,1.,uLit)*uTree*uShow*(1.+uFlash)*mix(.35,.6,uNight); gl_FragColor=vec4(vec3(1.,.77,.4)*a,a*mix(.9,.15,uNight)); }',
  }));
  halo.renderOrder = 1; scene.add(halo);

  const glow = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

  /* ---------- five larger lights, one for each action in the report ---------- */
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
  let rung = null;

  /* ---------- layout ---------- */
  const base = { s: 1, x: 0, y: 0 }, zoom = { z: 1, x: 0, y: 0 };
  let W = 1, H = 1, visW = 1, visH = 1;
  const toWorld = (x, y) => [(x / W - .5) * visW, -(y / H - .5) * visH];
  function resize(slot) {
    W = innerWidth; H = innerHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    visH = 2 * Math.tan(FOV * Math.PI / 360) * CAM; visW = visH * W / H;
    U.uPx.value = H * ratio * 1.2;
    const sw = slot.width / W * visW, sh = slot.height / H * visH;
    const s = base.s = Math.min(sh / (TREE_H + 1.5), sw / (TREE_R * 2 + .3), 1.5);
    const [x, y] = toWorld(slot.left + slot.width / 2, slot.top + slot.height / 2);
    base.x = x; base.y = y - .02 * s; place();
  }
  function place() { U.uScale.value = base.s * zoom.z; U.uAt.value.set(base.x * zoom.z + zoom.x, base.y * zoom.z + zoom.y, 0); }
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
    hold: false,                                       // true while a new wish is being shown: the tree stops turning
    baubles: balls.length,
    /* Names for the baubles, newest first */
    names(list) { const spread = balls.map((_, i) => i * 17 % balls.length); balls.forEach((b, i) => { const n = list[spread.indexOf(i)] || ''; if ((b.lit?.name || '') !== n) label(b, n); }); },
    nameAt(i) { return balls[i]?.lit?.name || ''; },
    /* Light the bauble that faces the reader. Returns it with the zoom that brings it to the middle. */
    lightUp(name, z = 3.6) {
      let i = -1, top = -9;
      balls.forEach((b, k) => { if (!b.w) return; const v = b.w[2] / U.uScale.value - Math.abs(b.p[1] + .7) * .5 - (b.lit ? .5 : 0); if (v > top) { top = v; i = k; } });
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
    U.uPuff.value += dt; if (U.uPuff.value > 3.2) puff.visible = false;
    const p = U.uPtr.value, e = 1 - Math.exp(-dt * 9);
    p.x += (ptr.x - p.x) * e; p.y += (ptr.y - p.y) * e; p.z += (ptr.on - p.z) * (1 - Math.exp(-dt * 5));
    if (night !== U.uNight.value) { night = U.uNight.value; renderer.toneMappingExposure = 1.15 - night * .25; key.intensity = 2.6 - night * 1.2; }

    const t = U.uTime.value, wT = U.uTree.value, s = U.uScale.value, at = U.uAt.value, show = U.uShow.value, c = Math.cos(U.uSpin.value), n = Math.sin(U.uSpin.value);
    const there = wT * show > .002;
    fir.visible = trunk.visible = glass.visible = caps.visible = star.visible = halo.visible = shade.visible = there;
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
      const g = step(wT, .3, 1) * show;
      star.position.set(at.x, at.y + (TREE_H / 2 + .42) * s, .05);
      star.rotation.y = still ? .35 : Math.sin(t * .5) * .35 + spinV * .1;
      star.scale.setScalar(Math.max(1e-4, s * .92 * g));
      halo.position.copy(star.position); halo.position.z = -.3; halo.scale.setScalar(3.6 * s);
      trunk.position.set(at.x, at.y - (TREE_H / 2 + .2) * s, 0); trunk.scale.setScalar(Math.max(1e-4, s * g));
      shade.position.set(at.x, at.y - (TREE_H / 2 + .72) * s, -.6); shade.scale.set(7.4 * s, 1.25 * s, 1);
    }
    for (const b of balls) if (b.lit) b.lit.face.visible = b.lit.aura.visible = there;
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
