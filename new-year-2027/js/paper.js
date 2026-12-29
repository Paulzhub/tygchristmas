/* The lit paper of a wish lantern, painted once on a canvas. `plain` leaves out the seams, for a lantern that turns. Used by the home page and the lantern sky. */
window.lanternPaper = function (seed, hue, plain) {
  const W = 232, H = 300, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
  const img = g.createImageData(W, H), d = img.data, mix = (a, b, t) => a + (b - a) * t, cl = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const TOP = 30, BASE = 254, R = 82;                  // the lantern's height and widest half-width, in pixels
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = (y - TOP) / (BASE - TOP), k = (y * W + x) * 4, px = x - W / 2;
    const w = t < 0 ? 0 : t < .30 ? R * Math.pow(1 - Math.pow(1 - t / .30, 2.3), .5) : R * (1 - .36 * Math.pow((cl(t) - .30) / .70, 1.35));
    let r = 0, gr = 0, b = 0, a = 0;
    const gx = px / 116, gy = (y - 158) / 142, halo = Math.pow(cl(1 - Math.hypot(gx, gy)), 2.1) * .55;   // light in the air around it
    r = 255; gr = 128; b = 46; a = halo;
    const wob = w + (noise(y * .05, 3) - .5) * 3, open = Math.hypot(px / (R * .635), (y - BASE) / 10);
    const cover = t < 0 ? 0 : y <= BASE ? ss(wob + .8, wob - .8, Math.abs(px)) : ss(1.03, .97, open);
    if (cover > 0) {
      const n = px / Math.max(w, 1), round = Math.sqrt(Math.max(0, 1 - n * n));
      let L = .30 + .78 * Math.pow(cl(t), 1.25) * (.55 + .45 * round) + .20 * Math.exp(-(((t - .84) / .16) ** 2) - (n / .55) ** 2);   // brightest over the flame
      L *= .72 + .28 * round;
      if (!plain) for (const s of [-.62, 0, .62]) L *= 1 - .17 * Math.exp(-(((n - s) * w / 1.7) ** 2));      // seams between the sheets
      L *= .90 + .10 * noise(x * .06, y * .035) + .07 * (noise(x * .5, y * .09) - .5) + .05 * (noise(x * .8, y * .8) - .5);   // fibres and folds
      let R0 = mix(118, 255, cl(L * 1.15)), G0 = mix(hue[0], 222, Math.pow(cl(L), 1.55)), B0 = mix(hue[1], 138, Math.pow(cl(L), 2.5));
      if (open < 1.0) {                                // the open mouth, with the flame inside
        const f = Math.exp(-((px / 17) ** 2) - ((y - BASE + 1) / 7) ** 2);
        R0 = mix(150, 255, .35 + f); G0 = mix(52, 246, cl(.15 + f)); B0 = mix(16, 200, cl(f)); if (open > .88) { R0 *= .55; G0 *= .5; B0 *= .5; }
      }
      r = mix(r, R0, cover); gr = mix(gr, G0, cover); b = mix(b, B0, cover); a = Math.max(a, cover * .97);
    }
    d[k] = r; d[k + 1] = gr; d[k + 2] = b; d[k + 3] = a * 255;
  }
  g.putImageData(img, 0, 0); return c;
};
