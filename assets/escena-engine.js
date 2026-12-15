/* Spawni voxel engine: an isometric voxel renderer where pieces live in groups
   that move as one (hops, waves, blinks), plus particles and sprites.
   Speed: whatever never moves (and nothing moving can pass in front of) is
   drawn once into a cached layer; each frame only redraws the moving groups,
   what they overlap, and the particles. Glows are a pre-drawn halo image. */
window.Vox = (() => {
  const U = Math.cos(Math.PI / 6);
  const ZERO = [0, 0, 0, false];
  const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];

  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const tone = (c, f) => (f >= 1 ? c.map(v => v + (255 - v) * Math.min(1, f - 1)) : c.map(v => v * Math.max(0, f)));
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const rnd = (a, b, c, d = 0) => {
    let h = Math.imul((a * 7) | 0, 374761393) ^ Math.imul((b * 7) | 0, 668265263) ^ Math.imul((c * 7) | 0, 1442695041) ^ Math.imul(d | 0, 362437);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const halos = new Map();
  function halo(rgb) {
    const key = `${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0}`;
    let c = halos.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${key},0.9)`); gr.addColorStop(0.4, `rgba(${key},0.3)`); gr.addColorStop(1, `rgba(${key},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      halos.set(key, c);
    }
    return c;
  }

  function Scene(seed = 1) {
    const groups = new Map(), anims = new Map(), emitters = [], shadows = [];
    let cur = 'base', n = 0;
    const key = (x, y, z) => `${x},${y},${z}`;
    const S = {
      seed, groups, anims, emitters, shadows, phase: 0,
      group(name = 'base') { cur = name; return name; },
      // A new group; "parent.child" groups add their parent's movement to their own.
      part(prefix, fn) { const name = `${prefix}${++n}`; cur = name; if (fn) anims.set(name, fn); return name; },
      emit(fn) { emitters.push(fn); },
      shadow(x, y, w, d, g) { shadows.push({ x, y, w, d, g }); },
      put(x, y, z, c, e = false, j = 0.07, s = 1) {
        let g = groups.get(cur);
        if (!g) groups.set(cur, (g = new Map()));
        const base = hex(c);
        g.set(key(x, y, z), { x, y, z, e, s, g: cur, rgb: e ? base : tone(base, 1 + (rnd(x, y, z, seed) - 0.5) * j * 2) });
      },
      box(x, y, z, w, d, h, c, e = false, j = 0.07) {
        for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let m = 0; m < h; m++) S.put(x + i, y + k, z + m, c, e, j);
      },
      del(x, y, z) { const g = groups.get(cur); if (g) g.delete(key(x, y, z)); },
      has(x, y, z) { for (const [name, g] of groups) if (name !== 'floor' && g.has(key(x, y, z))) return true; return false; },
    };
    return S;
  }

  function offsets(S, t) {
    const memo = new Map();
    const get = name => {
      if (memo.has(name)) return memo.get(name);
      const dot = name.lastIndexOf('.');
      const parent = dot > 0 ? get(name.slice(0, dot)) : ZERO;
      const fn = S.anims.get(name), own = fn ? fn(t) : null;
      const o = own ? [parent[0] + (own[0] || 0), parent[1] + (own[1] || 0), parent[2] + (own[2] || 0), parent[3] || !!own[3]] : parent;
      memo.set(name, o);
      return o;
    };
    return get;
  }
  const animated = (S, name) => {
    for (let n = name; ;) {
      if (S.anims.has(n)) return true;
      const d = n.lastIndexOf('.');
      if (d < 0) return false;
      n = n.slice(0, d);
    }
  };
  // A voxel's box on screen, in units: [left, right, top, bottom].
  const area = v => {
    const k = v.s, m = (1 - k) / 2, x = v.x + m, y = v.y + m, z = v.z;
    return [(x - y - k) * U, (x + k - y) * U, (x + y) * 0.5 - z - k, (x + y + 2 * k) * 0.5 - z];
  };
  const meets = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  const byDepth = (a, b) => a.d0 - b.d0 || a.z - b.z;

  function bake(S) {
    const items = [];
    for (const g of S.groups.values()) {
      const solid = (x, y, z) => { const v = g.get(`${x},${y},${z}`); return v && v.s >= 1; };
      for (const v of g.values()) {
        const small = v.s < 1;
        v.top = small || !solid(v.x, v.y, v.z + 1);
        v.right = small || !solid(v.x + 1, v.y, v.z);
        v.left = small || !solid(v.x, v.y + 1, v.z);
        if (v.top || v.right || v.left) items.push(v);
      }
    }
    for (const v of items) { v.d0 = v.x + v.y + v.z + (v.s < 1 ? v.s / 2 - 0.5 : 0); v.dyn = animated(S, v.g); }
    S.items = items;

    // Where each moving group can get to on screen (sampled over 16 s: the longest loop, the construction site, is ~14 s).
    const moving = [...new Set(items.filter(v => v.dyn).map(v => v.g))];
    const reach = new Map(moving.map(g => [g, [0, 0, 0, 0, 0]]));
    for (let t = 0; t < 16; t += 0.1) {
      const get = offsets(S, t);
      for (const g of moving) {
        const o = get(g), r = reach.get(g), px = (o[0] - o[1]) * U, py = (o[0] + o[1]) * 0.5 - o[2];
        r[0] = Math.min(r[0], px); r[1] = Math.max(r[1], px); r[2] = Math.min(r[2], py); r[3] = Math.max(r[3], py);
        r[4] = Math.min(r[4], o[0] + o[1] + o[2]);
      }
    }
    // Each live box also carries the nearest depth it can reach: whatever sits fully
    // behind it can stay in the cached layer, since the moving piece is always drawn over it.
    const live = [];
    for (const v of items) if (v.dyn) {
      const a = area(v), r = reach.get(v.g);
      live.push([a[0] + r[0] - 0.1, a[1] + r[1] + 0.1, a[2] + r[2] - 0.1, a[3] + r[3] + 0.1, v.d0 + r[4]]);
    }
    // A still voxel joins the live set if it overlaps something live that can be behind it.
    S.floorItems = items.filter(v => v.g === 'floor').sort(byDepth);
    S.still = [];
    for (const v of items) v.live = v.dyn;
    for (const v of items.filter(v => !v.dyn && v.g !== 'floor').sort(byDepth)) {
      const a = area(v);
      if (live.some(b => v.d0 >= b[4] - 0.01 && meets(a, b))) { v.live = true; a.push(v.d0); live.push(a); } else S.still.push(v);
    }
    // Live voxels keep the order they were made in: at equal depth, a screen line or a
    // window light made after its wall is drawn over it.
    S.rest = items.filter(v => v.live && v.g !== 'floor');
  }

  function fit(S, W, H) {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    const add = (x, y, z) => {
      const px = (x - y) * U, py = (x + y) * 0.5 - z;
      if (px < a) a = px; if (px > b) b = px; if (py < c) c = py; if (py > d) d = py;
    };
    // fitTight: frame to what's in the scene (error and "coming soon" pages fill their box).
    if (S.dims && !S.fitTight) {
      // Same frame for every scene (the floor plus a fixed height): same scale, same place.
      for (const [x, y, z] of CORNERS) add(x * S.dims.w, y * S.dims.d, z * 14.5 - 3);
    } else {
      for (const v of S.items) for (const [dx, dy, dz] of CORNERS) add(v.x + dx, v.y + dy, v.z + dz);
      c -= 1.5; // headroom for hops and particles
    }
    const pad = Math.min(W, H) * 0.07;
    let s = Math.min((W - 2 * pad) / (b - a), (H - 2 * pad) / (d - c));
    let ox = (W - (b - a) * s) / 2 - a * s, oy = (H - (d - c) * s) / 2 - c * s;
    // Closer framing (store cards): zoom in, pulling the focus point halfway to the centre.
    if (S.zoom && S.focus) {
      const [fx, fy, fz] = S.focus, fu = (fx - fy) * U, fv = (fx + fy) * 0.5 - fz;
      const px = (W / 2 + ox + fu * s) / 2, py = (H / 2 + oy + fv * s) / 2;
      s *= S.zoom; ox = px - fu * s; oy = py - fv * s;
    }
    return { s, ox, oy };
  }
  const proj = (L, x, y, z) => [L.ox + (x - y) * U * L.s, L.oy + ((x + y) * 0.5 - z) * L.s];

  function cube(ctx, L, v, o, glow) {
    const s = L.s, k = v.s, m = (1 - k) / 2, a = v.a == null ? 1 : v.a;
    const bx = v.x + o[0] + m, by = v.y + o[1] + m, bz = v.z + o[2];
    const P = (dx, dy, dz) => [L.ox + (bx + dx * k - by - dy * k) * U * s, L.oy + (bx + dx * k + by + dy * k) * 0.5 * s - (bz + dz * k) * s];
    const face = (p, c) => {
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath(); ctx.fillStyle = css(c, a); ctx.fill();
      const edge = !v.e && k >= 1;
      ctx.strokeStyle = css(edge ? tone(c, 0.8) : c, a);
      ctx.lineWidth = edge ? Math.max(0.5, s * 0.045) : 0.5;
      ctx.stroke();
    };
    const c = v.rgb;
    if (v.top) face([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], v.e ? tone(c, 1.18) : tone(c, 1.1));
    if (v.right) face([P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), P(1, 0, 0)], v.e ? c : tone(c, 0.7));
    if (v.left) face([P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)], v.e ? tone(c, 0.92) : tone(c, 0.85));
    if (v.e) {
      const [gx, gy] = P(0.5, 0.5, 0.5), r = s * Math.max(k, 0.4) * 1.5 * glow;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 * a;
      ctx.drawImage(halo(c), gx - r, gy - r, r * 2, r * 2);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  // A soft shadow on the plane z: under a character (shrinks as it hops) or under the whole floor.
  function blob(ctx, L, sh, o, z, strength = 0.38) {
    const cx = sh.x + sh.w / 2 + o[0], cy = sh.y + sh.d / 2 + o[1];
    const [px, py] = proj(L, cx, cy, z);
    const lift = Math.max(0, o[2]), r = L.s * (sh.w + sh.d) * 0.42 * Math.max(0.3, 1 - lift * 0.15);
    ctx.save(); ctx.translate(px, py); ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(0,0,0,${Math.max(0.05, strength - lift * 0.1)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  function render(cv, S, t) {
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (cv._w !== W || cv._h !== H || cv._S !== S) {
      cv._w = W; cv._h = H; cv._S = S; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      S.L = fit(S, W, H); S.cache = null;
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.sky) S.sky(ctx, W, H, t);
    if (!S.cache) {
      const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
      const c2 = off.getContext('2d'); c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (S.dims) blob(c2, S.L, { x: 0, y: 0, w: S.dims.w * 1.15, d: S.dims.d * 1.15 }, [-S.dims.w * 0.07, -S.dims.d * 0.07, 0], -3.6, 0.55);
      for (const v of S.floorItems) cube(c2, S.L, v, ZERO, 1);
      for (const v of S.still) cube(c2, S.L, v, ZERO, 1);
      S.cache = off;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(S.cache, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const get = offsets(S, t);
    for (const sh of S.shadows) blob(ctx, S.L, sh, get(sh.g), 0);
    const list = [];
    for (const v of S.rest) { const o = get(v.g); if (!o[3]) list.push({ v, o, d: v.d0 + o[0] + o[1] + o[2] }); }
    list.sort((A, B) => A.d - B.d || A.v.z - B.v.z);
    const glow = 0.85 + 0.25 * Math.sin(t * 3);
    for (const it of list) cube(ctx, S.L, it.v, it.o, glow);
    // Particles and sprites go on top of the scene.
    const parts = [];
    for (const em of S.emitters) em(t, parts);
    parts.sort((A, B) => A.x + A.y + A.z - (B.x + B.y + B.z));
    for (const p of parts) {
      if (p.img) {
        const w = p.img.wu * p.k * S.L.s, h = p.img.hu * p.k * S.L.s, [cx, cy] = proj(S.L, p.x, p.y, p.z);
        ctx.globalAlpha = p.a == null ? 1 : p.a; ctx.drawImage(p.img.img, cx - w / 2, cy - h / 2, w, h); ctx.globalAlpha = 1;
      } else cube(ctx, S.L, p, ZERO, glow);
    }
  }

  // A baked scene drawn once into an image (for small things that travel, like the logo).
  function snapshot(S, unit = 16) {
    bake(S);
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const v of S.items) { const r = area(v); a = Math.min(a, r[0]); b = Math.max(b, r[1]); c = Math.min(c, r[2]); d = Math.max(d, r[3]); }
    const pad = 4, cv = document.createElement('canvas');
    cv.width = Math.ceil((b - a) * unit) + pad * 2; cv.height = Math.ceil((d - c) * unit) + pad * 2;
    const ctx = cv.getContext('2d'), L = { s: unit, ox: -a * unit + pad, oy: -c * unit + pad };
    for (const v of [...S.items].sort(byDepth)) cube(ctx, L, v, ZERO, 1);
    return { img: cv, wu: b - a + (pad * 2) / unit, hu: d - c + (pad * 2) / unit };
  }

  // Draws only what's on screen, at ~30 fps; paused (or reduced motion) it draws one still frame.
  // Each canvas has a mode: "live" (the scene running), "still" (one fixed frame, like a
  // picture) or "gif" (what an animated image would show: 12 frames a second, 4 s loop).
  function player(entries, reduce) {
    const vis = new Set(), map = new Map();
    const io = new IntersectionObserver(es => {
      for (const e of es) { if (e.isIntersecting) { vis.add(e.target); e.target._dirty = true; } else vis.delete(e.target); }
    }, { rootMargin: '80px' });
    const add = e => { map.set(e.cv, e.S); e.cv._mode = e.mode || 'live'; io.observe(e.cv); };
    for (const e of entries) add(e);
    let playing = !reduce, t0 = performance.now(), frozen = 0.9, last = 0;
    const dirty = () => { for (const cv of map.keys()) cv._dirty = true; };
    const ro = new ResizeObserver(dirty);
    ro.observe(document.body);
    let raf = 0;
    const tick = now => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      const t = playing ? (now - t0) / 1000 : frozen;
      for (const cv of vis) {
        if (cv.offsetParent === null) continue;
        const S = map.get(cv), mode = cv._mode;
        let tt;
        if (!playing || mode === 'still') {
          if (!cv._dirty) continue;
          tt = mode === 'still' ? (S.stillT == null ? 0.9 : S.stillT) : frozen + S.phase;
        } else if (mode === 'gif') {
          tt = Math.floor((t % 4) * 12) / 12 + S.phase;
          if (tt === cv._lastT && !cv._dirty) continue;
          cv._lastT = tt;
        } else tt = t + S.phase;
        render(cv, S, tt);
        cv._dirty = false;
      }
    };
    raf = requestAnimationFrame(tick);
    return {
      get playing() { return playing; },
      set(p) {
        if (p === playing) return;
        if (p) t0 = performance.now() - frozen * 1000; else frozen = (performance.now() - t0) / 1000;
        playing = p; dirty();
      },
      swap(cv, S) { map.set(cv, S); cv._dirty = true; },
      add,
      mode(cv, m) { cv._mode = m; cv._dirty = true; },
      // Leaving the page: no more frames, no more observers.
      stop() { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); map.clear(); vis.clear(); },
      refresh: dirty,
    };
  }

  return { Scene, bake, snapshot, player, render, rnd, hex };
})();
