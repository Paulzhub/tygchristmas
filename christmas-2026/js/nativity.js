/* The nativity on the loading screen. The figures gather out of loose particles in their own colours,
   a star in the sky sends its light slowly down to baby Jesus, and then they drift apart into particles again.
   Used once by scene.js while the site opens, then taken away. */
window.makeNativity = function (T, scene, U, art, small) {
  const ASPECT = art.picture.naturalHeight / art.picture.naturalWidth, BABY = [.492, .425];   // where He lies in the picture, from its lower left
  const STEP = 1;                                   // seconds between one group arriving and the next
  const N = { // everything here is moved by the timeline in app.js
    uClock: { value: 0 }, uGone: { value: 0 }, uGlow: { value: 0 }, uBeam: { value: 0 }, uRays: { value: 1 }, uEdge: { value: 0 }, uFlare: { value: new T.Vector2() }, uStarOn: { value: 0 }, uNear: { value: 1 },
    uMid: { value: new T.Vector2() }, uSize: { value: new T.Vector2(1, 1) }, uStarAt: { value: new T.Vector2() }, uBaby: { value: new T.Vector2() },
    uTreeAt: { value: new T.Vector3() }, uHalf: { value: new T.Vector2(1, 1) },
  };
  const uniforms = { uTime: U.uTime, uPx: U.uPx, ...N };
  const mix = { transparent: true, depthWrite: false, depthTest: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const COMMON = `
    precision highp float;
    uniform float uTime,uClock,uGone,uGlow,uBeam,uRays,uStarOn,uNear,uPx; uniform vec2 uMid,uSize,uStarAt,uBaby,uHalf,uFlare; uniform float uEdge; uniform vec3 uTreeAt;
    const vec2 BABY=vec2(${BABY[0]},${BABY[1]});
    float hash(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
    float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
    float begins(float group,vec2 q,float s){ return group*${(STEP * 3).toFixed(2)}+abs(q.x-.5)*.5+s*.6; }
    float leaves(vec2 q,float s){ return abs(q.x-BABY.x)*-.5+.25+s*.5; }
    float open(vec2 q){ float x=min(q.x,1.-q.x)+(noise(q*vec2(26.,16.))-.5)*.05; return mix(1.,smoothstep(.0,.13,x),uEdge*smoothstep(.56,.42,q.y)); }   // on wide screens the outer animals melt into the dark
    vec3 lit(vec3 c,vec2 q){                               // night first, then the light that falls around the manger
      vec2 d=(q-BABY)*vec2(1.,${ASPECT.toFixed(4)}); float r=dot(d,d);
      float all=.42+.12*uStarOn+.12*uGlow, k=exp(-r*17.)*uGlow, heart=exp(-r*150.)*uGlow;
      vec3 night=c*all*mix(vec3(.96,.86,1.),vec3(1.05,.98,.90),uGlow);
      return min(night+c*(k*.50*vec3(1.08,.95,.78)+heart*.06*vec3(1.,.95,.84)),vec3(1.)); }`;
  const quad = 'varying vec2 q; void main(){ q=uv;';

  const tex = (img, crisp) => { const t = new T.Texture(img); t.premultiplyAlpha = crisp; t.generateMipmaps = crisp; t.minFilter = crisp ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = crisp ? 4 : 1; t.needsUpdate = true; return t; };
  const maps = [tex(art.picture, true), tex(art.order, false)];

  /* the ground: the tree sinks into the dark behind the figures, and the light pools under the manger */
  const ground = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...mix, uniforms,
    vertexShader: `${COMMON}${quad} vec2 p=uMid+vec2(position.x*uSize.x*1.5,-uSize.y*.21+position.y*uSize.y*.72)*uNear; gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.); }`,
    fragmentShader: `${COMMON} varying vec2 q; void main(){ vec2 d=(q-.5)*2.; float r=length(d*vec2(1.,1.)), a=smoothstep(1.,.35,r)*smoothstep(.0,1.6,uClock)*(1.-smoothstep(.3,1.7,uGone));
      float pool=exp(-dot(d*vec2(2.,2.6)+vec2(0.,.75),d*vec2(2.,2.6)+vec2(0.,.75)))*uGlow; vec3 c=vec3(.075,.026,.045)+vec3(.50,.35,.21)*pool; c+=(hash(q*911.)-.5)*.012; gl_FragColor=vec4(max(c,0.)*a*.86,a*.86); }` }));

  /* the finished picture, which takes over from the particles once they have settled */
  const picture = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...mix, uniforms: { ...uniforms, uMap: { value: maps[0] }, uOrder: { value: maps[1] } },
    vertexShader: `${COMMON}${quad} vec2 p=uBaby+(uv-BABY)*uSize*uNear; gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.); }`,
    fragmentShader: `${COMMON} uniform sampler2D uMap,uOrder; varying vec2 q; void main(){
      vec4 t=texture2D(uMap,q); if(t.a<.004) discard;
      float s=noise(q*vec2(70.,43.))*.6+noise(q*vec2(210.,128.))*.4, at=begins(texture2D(uOrder,q).r,q,s);
      float a=smoothstep(at+1.5,at+2.3,uClock)*(1.-smoothstep(0.,.45,uGone-leaves(q,s)))*open(q);
      gl_FragColor=vec4(lit(t.rgb/max(t.a,.01),q)*t.a*a,t.a*a); }` }));

  /* the particles: each one carries the colour of the spot it settles on */
  const PIC = small ? 15000 : 24000, EDGE = small ? 1300 : 2000, C = PIC + EDGE;
  const at = new Float32Array(C * 3), tint = new Float32Array(C * 3), seed = new Float32Array(C * 3);
  {
    const w = 480, h = Math.round(w * ASPECT), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(art.picture, 0, 0, w, h); const p = g.getImageData(0, 0, w, h).data;
    g.clearRect(0, 0, w, h); g.drawImage(art.order, 0, 0, w, h); const o = g.getImageData(0, 0, w, h).data;
    const solid = []; for (let i = 0; i < w * h; i++) if (p[i * 4 + 3] > 120) solid.push(i);
    for (let i = 0; i < PIC; i++) {                    // evenly spread over the figures
      const k = solid[Math.floor((i + Math.random()) / PIC * solid.length)];
      at.set([(k % w + Math.random()) / w, 1 - (Math.floor(k / w) + Math.random()) / h, 0], i * 3);
      tint.set([p[k * 4] / 255, p[k * 4 + 1] / 255, p[k * 4 + 2] / 255], i * 3);
      seed.set([Math.random(), Math.random(), o[k * 4] / 255], i * 3);
    }
    N.grain = Math.sqrt(solid.length / (w * w) / PIC) * 1.75;   // big enough to cover the picture between them
  }
  const [beam, span, top, half] = art.cross;
  for (let i = PIC; i < C; i++) {                      // and copper ones that draw the cross behind the tree
    const up = Math.random() < .55, a = Math.random() * 2 - 1, b = Math.random() * 2 - 1;
    at.set(up ? [b * half, beam - 1.4 + (a * .5 + .5) * (top - beam + 1.4), 1] : [a * span, beam + b * half, 1], i * 3);
    tint.set([.93, .62 + Math.random() * .2, .46 + Math.random() * .2], i * 3); seed.set([Math.random(), Math.random(), 0], i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(at, 3)); geo.setAttribute('aTint', new T.BufferAttribute(tint, 3)); geo.setAttribute('aSeed', new T.BufferAttribute(seed, 3));
  const grains = new T.Points(geo, new T.ShaderMaterial({ ...mix, uniforms: { ...uniforms, uGrain: { value: N.grain } },
    vertexShader: `${COMMON} uniform float uGrain; attribute vec3 aTint,aSeed; varying vec4 vC;
      void main(){
        float s=aSeed.x,z=aSeed.y,tree=position.z; vec2 q=position.xy;
        float at=mix(begins(aSeed.z,q,s),s*.7,tree), e=clamp((uClock-at)/1.8,0.,1.); e=e*e*(3.-2.*e);
        vec2 goal=mix(uBaby+(q-BABY)*uSize*uNear,uTreeAt.xy+q*uTreeAt.z,tree);
        float turn=z*6.2832+(1.-e)*2.6, far=(1.-e)*(.10+.42*s*s+.2*z);           // they spiral in from all around
        vec2 p=goal+vec2(cos(turn),sin(turn)*.8+.35)*far*uSize.x;
        p+=vec2(sin(uTime*1.1+z*40.),cos(uTime*.9+s*50.))*.03*(1.-e);
        float g=clamp((uGone-leaves(q,s))/1.9,0.,1.)*(1.-tree), f=g*g*(1.6-.6*g);     // and float up and away at the end
        p+=vec2(cos(z*6.2832+g*2.2)*.34+(q.x-.5)*.5,.30+.46*s+sin(z*6.2832+g*2.2)*.2)*f*uSize.x;
        float settled=smoothstep(at+1.7,at+2.4,uClock);
        float a=smoothstep(0.,.35,e)*max(1.-settled,smoothstep(0.,.10,g)*(1.-tree))*(1.-smoothstep(.35,1.,g))*mix(open(q),1.,max(tree,1.-e));
        float loose=max(1.-e,min(1.,g*2.)); 
        vec3 c=mix(lit(aTint,q),aTint*.55+vec3(.42,.28,.19),loose*.75); c=mix(c,aTint,tree);
        vC=vec4(c,a); vec4 mv=viewMatrix*vec4(p,0.,1.); gl_Position=projectionMatrix*mv;
        gl_PointSize=max(uPx*mix(uGrain*uSize.x*uNear,.035,tree)*mix(1.,.35+.75*z*z,loose)/-mv.z,1.8); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2., a=smoothstep(1.,.55,r)*vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb*a,a); }' }));

  /* the star's light, and the rays that come down from it */
  const rays = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...mix, uniforms,
    vertexShader: `${COMMON} varying vec2 p; void main(){ p=position.xy*uHalf; gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.); }`,
    fragmentShader: `${COMMON} varying vec2 p; void main(){
      vec2 way=uBaby-uStarAt; float far=length(way); way/=far; vec2 d=p-uStarAt; float unit=far*.12;
      float t=dot(d,way)/far, side=dot(d,vec2(-way.y,way.x))/far;
      float wide=mix(.012,.115,clamp(t,0.,1.2)), bend=side/max(wide,.004);
      float strands=.50+.34*noise(vec2(bend*3.2+uTime*.10,1.))+.30*noise(vec2(bend*8.5-uTime*.14,7.));
      float fall=uRays*smoothstep(uBeam,uBeam-.30,t)*smoothstep(-.01,.05,t)*(1.-smoothstep(.96,1.16,t));
      float ray=exp(-bend*bend*1.15)*strands*fall*mix(.62,.34,clamp(t,0.,1.));
      float core=exp(-bend*bend*7.)*fall*.12;
      vec2 b=(p-uBaby)/uSize.x; float rest=exp(-dot(b*vec2(5.,6.),b*vec2(5.,6.)))*uGlow*.05;       // it comes to rest on Him
      d=p-uFlare; float r=length(d)/unit, breathe=.92+.08*sin(uTime*1.7)*sin(uTime*1.1+1.);
      vec2 v=abs(d)/unit; float spike=exp(-v.x*30.)*exp(-v.y*(d.y<0.?.95:1.3))+exp(-v.y*30.)*exp(-v.x*1.25);
      vec2 x=abs(vec2(d.x+d.y,d.x-d.y))/unit*.7071; spike+=.45*(exp(-x.x*34.)*exp(-x.y*2.6)+exp(-x.y*34.)*exp(-x.x*2.6));
      float star=(exp(-r*r*3.2)*.55+exp(-r*1.5)*.30+spike*.85)*uStarOn*breathe;
      vec3 c=vec3(1.,.90,.72)*(ray+core)+vec3(1.,.90,.70)*rest+mix(vec3(1.,.80,.52),vec3(1.,.97,.90),clamp(star*1.2,0.,1.))*star;
      c+=(hash(p*91.7+fract(uTime))-.5)*.010*step(.002,max(c.r,c.g));
      gl_FragColor=vec4(max(c,0.),min(1.,(ray+core+rest+star)*.35)); }` }));

  const all = [ground, picture, grains, rays];
  all.forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 10 + i; scene.add(m); });
  return {
    U: N,
    ends: STEP * 3 + 3.4,                              // when the last group has settled
    /* All in the scene's own units: the picture's foot and width, the star, half the screen */
    place(x, foot, width, sx, sy, halfW, halfH) {
      N.uEdge.value = width < halfW * 2 ? 1 : 0;
      const h = width * ASPECT;
      N.uSize.value.set(width, h); N.uMid.value.set(x, foot + h / 2); N.uStarAt.value.set(sx, sy); N.uHalf.value.set(halfW, halfH);
      N.uBaby.value.set(x + (BABY[0] - .5) * width, foot + BABY[1] * h);
    },
    remove() { for (const m of all) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } maps.forEach(t => t.dispose()); },
  };
};
