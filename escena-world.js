/* Colours and the world of each game: a layered floor, little things on it,
   a sky, its particles and its light. Every world is dark, like the store:
   each game gets its own time of day, and its glowing things stand out. */
window.World = (() => {
  const { rnd, hex } = Vox;
  // The store's own colours: gold #FCB900, green #49CF82, background #0B0E0C.
  const C = {
    gold: '#fcb900', goldD: '#c99400', green: '#49cf82', greenD: '#2f9e60', helmet: '#262e2a', helmetL: '#34403a',
    pants: '#3a4a5c', shoe: '#1a201c', toe: '#eeeeec', hand: '#e9b48c', eye: '#dcfff0', teal: '#2fb7a4', tealD: '#1f8a7b',
    wood: '#8a5a32', woodD: '#5f3d22', woodL: '#a8733f', stone: '#8b9399', stoneD: '#5d656b', iron: '#a9b3ba', ironD: '#6f7a81',
    dark: '#1a201c', white: '#eeeeec', paper: '#efe6cc', ink: '#b9ad8f', red: '#e0533d', orange: '#e8833a', blue: '#4a90d9',
    sky: '#6fc3ff', leaf: '#3f9b46', leafD: '#2f7a37', leafL: '#5cbf4f', dirt: '#7a5230', pcb: '#1f8a4c', rust: '#9c5a33',
    rustL: '#b8703f', snow: '#eef3f6', pink: '#f28bb5', fire: '#ffb02e', smoke: '#cfd6da',
  };

  // ---- sky (drawn on the card's dark gradient) ----
  function stars(ctx, W, H, t, n, seed, top = 0.6) {
    for (let i = 0; i < n; i++) {
      const x = rnd(i, 1, seed) * W, y = rnd(i, 2, seed) * H * top;
      const a = 0.2 + 0.6 * Math.abs(Math.sin(t * (0.6 + rnd(i, 3, seed)) + i)), s = rnd(i, 4, seed) < 0.15 ? 2 : 1.2;
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(x, y, s, s);
    }
  }
  function clouds(ctx, W, H, t, n, seed, color) {
    const u = Math.max(4, W / 70);
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const w = (5 + Math.floor(rnd(i, 6, seed) * 6)) * u, sp = 4 + rnd(i, 5, seed) * 7;
      const x = ((rnd(i, 7, seed) * (W + w * 2) + t * sp) % (W + w * 2)) - w, y = (0.06 + rnd(i, 8, seed) * 0.26) * H;
      ctx.fillRect(x, y, w, u * 2); ctx.fillRect(x + u * 1.5, y - u, w - u * 3, u); ctx.fillRect(x + u, y + u * 2, w - u * 2, u * 0.8);
    }
  }
  function glowAt(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // A round sun or moon made of little blocks (a stepped disc), shaded towards the
  // bottom right, with its halo. `moon` bites a crescent out of it.
  function orb(ctx, W, H, x, y, halo, core, size = 0.06, moon = false) {
    const cx = x * W, cy = y * H, r = H * size, u = r / 4, [cr, cg, cb] = core;
    glowAt(ctx, cx, cy, H * 0.4, halo);
    for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) {
      const di = i + 0.5, dj = j + 0.5;
      if (di * di + dj * dj > 16) continue;
      if (moon && (di - 1.7) ** 2 + (dj + 1.1) ** 2 < 10) continue;
      const f = 1 - Math.max(0, di + dj) * 0.035;
      ctx.fillStyle = `rgba(${cr * f | 0},${cg * f | 0},${cb * f | 0},0.95)`;
      ctx.fillRect(cx + i * u, cy + j * u, u + 0.5, u + 0.5);
    }
  }
  // Soft ribbons of light: several wide, faint passes added on top of each other.
  function aurora(ctx, W, H, t) {
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 2; b++) {
      const rgb = b ? '111,195,255' : '73,207,130';
      for (let p = 0; p < 4; p++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 6) {
          const y = H * (0.16 + b * 0.08) + Math.sin((x / W) * 6 + t * 0.6 + b * 2) * H * 0.05;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${rgb},${b ? 0.035 : 0.05})`; ctx.lineWidth = H * (0.03 + p * 0.035); ctx.lineCap = 'round'; ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // Banks of mist: soft-edged bands that breathe slowly.
  function fog(ctx, W, H, t, rgb) {
    for (let i = 0; i < 3; i++) {
      const y = H * (0.4 + i * 0.13), h = H * 0.12, a = 0.05 + Math.sin(t * 0.4 + i * 2) * 0.02;
      const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
      g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.5, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, y - h / 2, W, h);
    }
  }

  // ---- particles: rise, fall, wind (side to side) or float (fireflies) ----
  function particles(S, f) {
    const { w, d } = S.dims, top = f.top || 10, cols = f.colors.map(hex);
    S.emit((t, out) => {
      for (let i = 0; i < f.n; i++) {
        const a = rnd(i, 11, S.seed), b = rnd(i, 12, S.seed), c = rnd(i, 13, S.seed), sp = f.speed * (0.6 + c * 0.8);
        let x = a * w, y = b * d, z, al;
        if (f.mode === 'rise' || f.mode === 'fall') {
          const k = (t * sp / top + c) % 1;
          z = f.mode === 'rise' ? k * top : (1 - k) * top;
          x += Math.sin(t * 1.3 + i) * 0.5; y += Math.cos(t * 1.1 + i) * 0.3;
          al = Math.min(1, k * 6, (1 - k) * 6);
        } else if (f.mode === 'wind') {
          const span = w + 4, k = ((a * span + t * sp) % span) / span;
          x = k * span - 2; z = 0.5 + c * 7 + Math.sin(t * 2 + i) * 0.3;
          al = Math.min(1, k * 6, (1 - k) * 6) * 0.85;
        } else {
          z = 1.5 + c * 6 + Math.sin(t * 0.9 + i * 1.7) * 0.7;
          x += Math.sin(t * 0.5 + i) * 0.9; y += Math.cos(t * 0.45 + i * 2) * 0.9;
          al = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + i));
        }
        out.push({ x, y, z, s: f.size || 0.2, e: !!f.glow, a: al, rgb: cols[i % cols.length], top: true, right: true, left: true });
      }
    });
  }

  // ---- little things on the floor (small voxels, so they never block a piece) ----
  const tuft = (S, x, y, c) => { S.put(x + 0.1, y + 0.2, 0, c, false, 0.15, 0.3); S.put(x + 0.4, y + 0.45, 0, c, false, 0.15, 0.3); S.put(x + 0.4, y + 0.45, 0.3, c, false, 0.15, 0.3); };
  const flower = (S, x, y, c) => { S.put(x, y, 0, C.leafD, false, 0.1, 0.2); S.put(x, y, 0.2, C.leafD, false, 0.1, 0.2); S.put(x, y, 0.4, c, false, 0.05, 0.35); };
  const rock = (S, x, y) => { S.put(x, y, 0, C.stone, false, 0.15, 0.5); S.put(x + 0.3, y - 0.2, 0, C.stoneD, false, 0.1, 0.3); };
  const shroom = (S, x, y, cap, e = false) => { S.put(x, y, 0, C.white, false, 0.05, 0.2); S.put(x, y, 0.2, C.white, false, 0.05, 0.2); S.put(x, y, 0.4, cap, e, 0.05, 0.5); };
  const led = (S, x, y) => { S.put(x, y, 0, C.dark, false, 0.1, 0.5); S.put(x, y, 0.5, C.green, true, 0, 0.16); };
  const pine = (S, x, y) => { S.put(x, y, 0, C.leafD, false, 0.1, 0.55); S.put(x, y, 0.55, C.leafD, false, 0.1, 0.35); S.put(x, y, 0.9, C.snow, false, 0, 0.2); };
  const torch = (S, x, y) => { for (const z of [0, 0.2, 0.4]) S.put(x, y, z, C.woodL, false, 0.05, 0.2); S.put(x, y, 0.6, C.fire, true, 0, 0.26); };

  // tint: the light of that time of day (Spawni only gets part of it, to keep the brand gold).
  const T = {
    spawn: { top: '#2a332c', mid: '#18201a', low: '#0f1511', density: 0.2, tint: [0.92, 0.96, 0.93],
      deco: (S, x, y, r) => (r < 0.6 ? led(S, x, y) : S.put(x, y, 0, C.gold, true, 0, 0.14)),
      sky: (ctx, W, H, t) => { glowAt(ctx, W * 0.82, H * 0.12, H * 0.7, 'rgba(252,185,0,0.09)'); stars(ctx, W, H, t, 40, 3); },
      fx: { mode: 'rise', n: 10, colors: [C.green, C.gold], glow: true, speed: 1.2, size: 0.17 },
      env: 'night; a dark green-black tech platform with glowing green status lights and gold accents, starry sky' },
    mc: { top: '#5fb34a', mid: '#7a5230', low: '#6b6f73', ore: C.gold, density: 0.4, tint: [0.62, 0.7, 0.88],
      deco: (S, x, y, r) => (r < 0.4 ? tuft(S, x, y, C.leafL) : r < 0.65 ? flower(S, x, y, r < 0.52 ? C.red : C.gold) : r < 0.82 ? torch(S, x, y) : rock(S, x, y)),
      sky: (ctx, W, H, t) => { stars(ctx, W, H, t, 45, 2); orb(ctx, W, H, 0.84, 0.17, 'rgba(220,232,255,0.16)', [232, 240, 255], 0.065, true); clouds(ctx, W, H, t, 3, 2, 'rgba(180,200,255,0.05)'); },
      fx: { mode: 'float', n: 9, colors: ['#fff6a8', '#d8ff9e'], glow: true, speed: 1, size: 0.13 },
      env: 'night under a full blocky moon and stars; grass-topped blocks over brown dirt and grey stone, flowers, little torches and fireflies' },
    hy: { top: '#3fae8f', mid: '#6b4a2e', low: '#55606a', density: 0.38, tint: [0.72, 0.9, 0.82],
      deco: (S, x, y, r) => (r < 0.45 ? tuft(S, x, y, '#5fd1a9') : r < 0.8 ? shroom(S, x, y, C.red) : rock(S, x, y)),
      sky: (ctx, W, H, t) => { glowAt(ctx, W * 0.2, H * 0.12, H * 0.8, 'rgba(73,207,130,0.14)'); stars(ctx, W, H, t, 20, 5, 0.4); clouds(ctx, W, H, t, 3, 5, 'rgba(160,255,220,0.05)'); },
      fx: { mode: 'float', n: 10, colors: ['#9dfff0', '#e4ff8a'], glow: true, speed: 1, size: 0.14 },
      env: 'magical emerald twilight; lush teal-green forest floor with mushrooms and ferns and fireflies' },
    rust: { top: '#c49a68', mid: '#8a6342', low: '#5f646a', density: 0.3, tint: [0.86, 0.64, 0.55],
      deco: (S, x, y, r) => (r < 0.5 ? rock(S, x, y) : r < 0.8 ? S.put(x, y, 0, C.rust, false, 0.15, 0.35) : tuft(S, x, y, '#a89a5a')),
      sky: (ctx, W, H, t) => orb(ctx, W, H, 0.8, 0.36, 'rgba(214,88,44,0.3)', [255, 150, 96], 0.075),
      fx: { mode: 'wind', n: 12, colors: ['#e3c79a', '#bfa077'], speed: 2.2, size: 0.13 },
      env: 'dusty dusk with a low burnt-orange sun; dry sandy rock, scrap metal and rust, drifting dust' },
    val: { top: '#eef3f6', mid: '#7f8890', low: '#5d656b', density: 0.32, tint: [0.7, 0.8, 0.95],
      deco: (S, x, y, r) => (r < 0.4 ? rock(S, x, y) : r < 0.7 ? S.put(x, y, 0, C.snow, false, 0.04, 0.55) : pine(S, x, y)),
      sky: (ctx, W, H, t) => { aurora(ctx, W, H, t); stars(ctx, W, H, t, 45, 7); },
      fx: { mode: 'fall', n: 16, colors: ['#ffffff', '#dbeefe'], speed: 1.4, size: 0.14 },
      env: 'icy night with a green aurora; snowy ground and grey stone, gentle snowfall' },
    ter: { top: '#4caf50', mid: '#5b3a29', low: '#4a4f55', ore: '#7fd4ff', density: 0.4, tint: [0.6, 0.74, 0.86],
      deco: (S, x, y, r) => (r < 0.4 ? tuft(S, x, y, C.leafL) : r < 0.8 ? shroom(S, x, y, '#5aa9ff', true) : flower(S, x, y, C.gold)),
      sky: (ctx, W, H, t) => { stars(ctx, W, H, t, 35, 9); glowAt(ctx, W * 0.5, H * 0.9, H * 0.7, 'rgba(90,169,255,0.10)'); },
      fx: { mode: 'rise', n: 10, colors: ['#7fc4ff', '#bfe6ff'], glow: true, speed: 0.8, size: 0.14, top: 8 },
      env: 'jungle night; grass over dark mud with glowing blue mushrooms and rising blue spores' },
    pal: { top: '#8fd16a', mid: '#6d4c33', low: '#596066', density: 0.42, tint: [0.98, 0.82, 0.62],
      deco: (S, x, y, r) => (r < 0.35 ? tuft(S, x, y, '#a9e07f') : flower(S, x, y, r < 0.6 ? C.pink : r < 0.8 ? C.white : C.gold)),
      sky: (ctx, W, H, t) => { orb(ctx, W, H, 0.82, 0.4, 'rgba(252,200,40,0.3)', [255, 222, 120], 0.075); clouds(ctx, W, H, t, 4, 4, 'rgba(255,200,140,0.08)'); },
      fx: { mode: 'fall', n: 10, colors: [C.pink, '#ffd1e3'], speed: 0.8, size: 0.15 },
      env: 'golden hour with a low warm sun; a meadow full of flowers and drifting petals' },
    pz: { top: '#6b6a3c', mid: '#4a4232', low: '#3a3f44', density: 0.3, tint: [0.56, 0.62, 0.64],
      deco: (S, x, y, r) => (r < 0.45 ? tuft(S, x, y, '#8a7f45') : r < 0.8 ? S.put(x, y, 0, '#9a6a2e', false, 0.2, 0.3) : S.put(x, y, 0, C.red, false, 0.05, 0.25)),
      sky: (ctx, W, H, t) => { stars(ctx, W, H, t, 18, 11, 0.4); orb(ctx, W, H, 0.84, 0.17, 'rgba(200,215,210,0.12)', [220, 228, 225], 0.055, true); fog(ctx, W, H, t, '200,215,210'); },
      fx: { mode: 'wind', n: 9, colors: ['#9a6a2e', '#c08a3e'], speed: 1.6, size: 0.17 },
      env: 'misty moonlit night, cold grey-green light; olive grass and grey asphalt, dry leaves blowing, a quiet abandoned suburb' },
  };

  // Every scene stands on the same 15×9 floor, so Spawni is the same size in every card.
  // The floor has three layers; the top one drips over the visible edges, with ore specks below.
  const FLOOR = { w: 15, d: 9 };
  // Other pages (construction site, error pages) may ask for a bigger floor.
  function ground(S, key, w = FLOOR.w, d = FLOOR.d) {
    const th = T[key];
    S.dims = { w, d }; S.theme = th;
    S.group('floor');
    S.box(0, 0, -3, w, d, 1, th.low, false, 0.18);
    S.box(0, 0, -2, w, d, 1, th.mid, false, 0.16);
    S.box(0, 0, -1, w, d, 1, th.top, false, 0.12);
    for (let i = 0; i < w; i++) if (rnd(i, 21, S.seed) < 0.45) S.put(i, d - 1, -2, th.top, false, 0.12);
    for (let j = 0; j < d; j++) if (rnd(j, 22, S.seed) < 0.45) S.put(w - 1, j, -2, th.top, false, 0.12);
    if (th.ore) for (let i = 0; i < w; i++) if (rnd(i, 24, S.seed) < 0.18) S.put(i, d - 1, -3, th.ore, false, 0.1);
    S.group('base');
  }

  // After the pieces: decorate the free floor, light the scene, set sky and particles, and bake.
  function finish(S) {
    const { w, d } = S.dims, th = S.theme;
    S.group('deco');
    for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) {
      if (S.has(x, y, 0)) continue;
      if (rnd(x, y, 31, S.seed) < th.density) th.deco(S, x, y, rnd(x, y, 32, S.seed));
    }
    S.group('base');
    const tint = th.tint, soft = tint.map(v => v + (1 - v) * 0.65);
    for (const [name, g] of S.groups) for (const v of g.values()) {
      if (v.e) continue;
      const f = name.startsWith('bot') ? soft : tint;
      v.rgb = v.rgb.map((c, i) => c * f[i]);
    }
    S.sky = th.sky;
    particles(S, th.fx);
    Vox.bake(S);
  }

  return { C, T, FLOOR, ground, finish };
})();
