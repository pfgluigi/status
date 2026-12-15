/* Spawni and the props of the scenes. Whatever moves lives in its own group
   (S.part), and Vox moves that group as one piece. */
window.Pieces = (() => {
  const { C } = World;
  const { hex, rnd } = Vox;
  const base = S => S.group('base');
  const A = {
    bob: (amp, sp, ph = 0) => t => [0, 0, Math.sin(t * sp + ph) * amp],
    hop: (amp, sp, ph = 0) => t => [0, 0, Math.abs(Math.sin(t * sp + ph)) * amp],
    sway: (amp, sp, ph = 0) => t => [Math.sin(t * sp + ph) * amp, 0, 0],
    blink: (ph = 0) => t => [0, 0, 0, (t + ph) % 3.7 < 0.13],
    flicker: (period, on, ph = 0) => t => [0, 0, 0, (t + ph) % period > on],
  };
  const dot = (x, y, z, s, rgb, a, e = true) => ({ x, y, z, s, rgb, a, e, top: true, right: true, left: true });
  const P = { A };
  // phones: the earlier helmet, with a headphone band and cups around the head.
  P.style = { phones: false };

  // ---- effects ----
  P.glints = (S, cx, cy, cz, color = C.gold, n = 4, r = 2) => {
    const rgb = hex(color);
    S.emit((t, out) => {
      for (let i = 0; i < n; i++) {
        const a = t * 1.2 + (i * Math.PI * 2) / n;
        out.push(dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + Math.sin(t * 2 + i) * 0.6, 0.2, rgb, 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i))));
      }
    });
  };
  P.smoke = (S, x, y, z, n = 6, rise = 5) => {
    const rgb = hex(C.smoke);
    S.emit((t, out) => {
      for (let i = 0; i < n; i++) {
        const k = (t * 0.35 + i / n) % 1;
        out.push(dot(x + Math.sin(t + i) * 0.3 + k * 0.8, y, z + k * rise, 0.35 + k * 0.6, rgb, (1 - k) * 0.55, false));
      }
    });
  };
  P.flames = (S, x, y, z) => {
    const cols = [hex(C.fire), hex(C.orange), hex('#fff1a8')];
    S.emit((t, out) => {
      for (let i = 0; i < 9; i++) {
        const k = (t * 1.5 + i / 9) % 1;
        out.push(dot(x + Math.sin(i * 2.3 + t * 3) * 0.25 * (1 - k), y + Math.cos(i * 1.7 + t * 2) * 0.2 * (1 - k), z + k * 2, 0.4 * (1 - k) + 0.1, cols[i % 3], 1 - k * 0.8));
      }
    });
  };
  P.rise = (S, x, y, z, w, color, n = 5, top = 6) => {
    const rgb = hex(color);
    S.emit((t, out) => {
      for (let i = 0; i < n; i++) {
        const k = (t * 0.4 + i / n) % 1;
        out.push(dot(x + rnd(i, 1, x) * w + Math.sin(t * 2 + i) * 0.2, y, z + k * top, 0.2, rgb, Math.min(1, (1 - k) * 3, k * 6)));
      }
    });
  };

  // ---- Spawni ----
  // pose: idle | wave | hold | type | hammer. With "hammer" the head strikes at (x+3, y+5, z+3).
  P.bot = (S, x, y, z, o = {}) => {
    const hood = o.hood || C.gold, hoodD = o.hoodD || C.goldD, pose = o.pose || 'idle', ph = o.ph || 0;
    const busy = pose === 'type' || pose === 'hammer' || pose === 'pound' || pose === 'plans';
    // o.move: the scene moves Spawni around itself (the construction site); o.arm: it drives the arm.
    const id = S.part('bot', o.move || (busy ? A.bob(0.05, 3, ph) : A.hop(0.3, 2.4, ph)));
    S.shadow(x, y, 3, 2, id);
    S.box(x, y, z, 1, 2, 1, C.shoe); S.box(x + 2, y, z, 1, 2, 1, C.shoe);
    S.put(x, y + 1, z, C.toe); S.put(x + 2, y + 1, z, C.toe);
    S.box(x, y, z + 1, 3, 2, 1, C.pants);
    S.box(x, y, z + 2, 3, 2, 3, hood);
    S.box(x, y, z + 2, 3, 2, 1, hoodD);
    S.put(x + 1, y + 1, z + 3, hoodD);
    S.put(x + 1, y + 1, z + 4, C.green, true);
    // o.pack: a backpack (with a bedroll on top), for the mascot arriving in a game's world.
    if (o.pack) { S.box(x, y - 1, z + 2, 3, 1, 3, C.woodD); S.box(x, y - 1, z + 5, 3, 1, 1, '#4a7a3a'); }
    // Arms are 1×1 thick in every pose.
    // Every arm is 4 blocks long (3 of sleeve and the hand), whatever the pose.
    if (pose === 'point') {
      // Pointing to the left, arm straight out: 3 of sleeve and the hand.
      S.part(id + '.larm', A.bob(0.06, 3, ph)); S.box(x - 3, y, z + 4, 3, 1, 1, hood); S.put(x - 4, y, z + 4, C.hand);
      S.group(id);
    } else if (pose !== 'type' && pose !== 'plans') { S.box(x - 1, y, z + 2, 1, 1, 3, hood); S.put(x - 1, y, z + 1, C.hand); }
    // helmet: lighter top, visor, grille, headphones, antenna
    S.box(x, y, z + 5, 3, 3, 3, C.helmet);
    S.box(x, y, z + 7, 3, 3, 1, C.helmetL);
    S.put(x + 1, y + 2, z + 6, C.green, true);
    S.put(x + 1, y + 2, z + 5, C.dark);
    S.del(x, y + 2, z + 6); S.del(x + 2, y + 2, z + 6);
    if (P.style.phones) {
      S.box(x - 1, y + 1, z + 5, 1, 1, 3, C.dark); S.box(x + 3, y + 1, z + 5, 1, 1, 3, C.dark); S.box(x - 1, y + 1, z + 8, 5, 1, 1, C.dark);
      S.put(x + 3, y + 1, z + 6, C.green, true);
    }
    S.put(x + 2, y, z + 8, C.iron); S.put(x + 2, y, z + 9, C.iron);
    S.part(id + '.ant', A.sway(0.1, 4, ph)); S.put(x + 2, y, z + 10, C.gold, true);
    S.part(id + '.eye', A.blink(ph)); S.put(x, y + 2, z + 6, C.eye, true); S.put(x + 2, y + 2, z + 6, C.eye, true);
    if (pose === 'wave' || pose === 'stop') {
      // Shoulder and elbow stick out sideways, clear of the headphones; the forearm and
      // hand swing outwards from the elbow (each block a little more), never into the head.
      // "stop" is the same raised hand, held still.
      const w = pose === 'stop' ? () => 0 : t => (1 - Math.cos(t * 7 + ph)) / 2;
      S.group(id); S.box(x + 3, y, z + 4, 2, 1, 1, hood);
      // Shoulder and elbow (2), forearm (1) and hand (1): 4, like every other arm.
      const a1 = S.part(id + '.arm', t => [w(t) * 0.16, 0, 0]); S.put(x + 4, y, z + 5, hood);
      S.part(a1 + '.h', t => [w(t) * 0.22, 0, -w(t) * 0.05]); S.put(x + 4, y, z + 6, C.hand);
    } else if (pose === 'hold' || pose === 'point') {
      const arm = S.part(id + '.arm', A.bob(0.1, 3, ph));
      S.box(x + 3, y, z + 4, 1, 3, 1, hood); S.put(x + 3, y + 3, z + 4, C.hand);
      // Something in that hand: a lantern hanging from it, or a wrench held up.
      if (o.item === 'lantern') {
        S.put(x + 3, y + 3, z + 3.4, C.ironD, false, 0.05, 0.3);
        S.part(arm + '.lamp', A.flicker(2.3, 2.15, ph)); S.put(x + 3, y + 3, z + 2.6, C.fire, true, 0, 0.6);
      } else if (o.item === 'wrench') {
        S.put(x + 3, y + 3, z + 5, C.iron); S.put(x + 3, y + 3, z + 6, C.iron); S.put(x + 3, y + 4, z + 6, C.iron); S.put(x + 3, y + 2, z + 6, C.iron);
      } else if (o.item === 'pickaxe') {
        // A pickaxe held up: wooden handle, iron head across it.
        S.put(x + 3, y + 3, z + 5, C.woodL); S.put(x + 3, y + 3, z + 6, C.woodL); S.box(x + 3, y + 2, z + 7, 1, 3, 1, C.iron);
      }
    } else if (pose === 'type') {
      for (const [ax, p] of [[x - 1, 0], [x + 3, 1.6]]) {
        S.part(id + '.arm', t => [0, 0, Math.abs(Math.sin(t * 12 + ph + p)) * 0.2]);
        S.box(ax, y, z + 4, 1, 3, 1, hood); S.put(ax, y + 3, z + 4, C.hand);
      }
    } else if (pose === 'plans') {
      // Both arms forward (3 of sleeve and the hand each) holding a small blueprint by its
      // sides and reading it: tilted like a sheet being read (top further from the face), so
      // we see its plain back and the drawing faces Spawni (its lines show on the top edge).
      // It sways a little, nothing more.
      S.part(id + '.arm', A.bob(0.06, 1.6, ph));
      for (const ax of [x - 1, x + 3]) { S.box(ax, y, z + 4, 1, 3, 1, hood); S.put(ax, y + 3, z + 4, C.hand); }
      S.box(x, y + 3, z + 3, 3, 1, 2, '#8fb3e6', false, 0.03); S.box(x, y + 4, z + 5, 3, 1, 1, '#8fb3e6', false, 0.03);
      for (const a of [0, 1, 2]) S.put(x + a, y + 4, z + 6, '#2a62b0', false, 0, 0.3);
    } else if (pose === 'pound') {
      // A mallet hanging from the hand (arm 3 + hand), pounding straight down: its head,
      // 3 wide, lands on (x+2..x+4, y+3) at the height of Spawni's feet.
      S.part(id + '.arm', o.arm || (t => [0, 0, (1 - Math.max(0, Math.sin(t * 4.5 + ph))) * 1.4]));
      S.box(x + 3, y, z + 4, 1, 3, 1, hood); S.put(x + 3, y + 3, z + 4, C.hand);
      S.box(x + 3, y + 3, z + 2, 1, 1, 2, C.wood); S.box(x + 2, y + 3, z, 3, 1, 2, C.ironD);
    } else if (pose === 'hammer') {
      S.part(id + '.arm', t => [0, 0, (1 - Math.max(0, Math.sin(t * 4.5 + ph))) * 1.3]);
      S.box(x + 3, y, z + 4, 1, 3, 1, hood); S.put(x + 3, y + 3, z + 4, C.hand);
      S.put(x + 3, y + 4, z + 4, C.wood); S.box(x + 3, y + 5, z + 3, 1, 1, 3, C.ironD);
    } else {
      S.part(id + '.arm', null);
      S.box(x + 3, y, z + 2, 1, 1, 3, hood); S.put(x + 3, y, z + 1, C.hand);
    }
    base(S);
    return id;
  };

  // ---- props ----
  P.flag = (S, x, y, z, c = C.gold) => {
    base(S);
    S.box(x - 1, y - 1, z, 3, 3, 1, C.stoneD);
    S.box(x, y, z + 1, 1, 1, 8, C.iron); S.put(x, y, z + 9, C.gold, true);
    for (let i = 0; i < 4; i++) {
      S.part('flag', t => [0, (Math.sin(t * 4 - i * 0.8) * 0.22 * (i + 1)) / 4, 0]);
      S.box(x + 1 + i, y, z + 6, 1, 1, 3, c);
      if (i === 1 || i === 2) S.put(x + 1 + i, y, z + 7, C.green, true);
    }
    base(S);
  };
  P.chest = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 4, 3, 2, C.wood); S.box(x, y, z + 2, 4, 3, 1, C.woodD);
    for (const [a, b] of [[0, 0], [3, 0], [0, 2], [3, 2]]) S.box(x + a, y + b, z, 1, 1, 3, C.ironD);
    S.put(x + 1, y + 2, z + 1, C.gold, true); S.put(x + 2, y + 2, z + 1, C.gold, true);
    S.part('world', t => [0, 0, 0.6 + Math.sin(t * 2) * 0.35]);
    S.box(x + 1, y, z + 3, 2, 2, 1, C.dirt); S.box(x + 1, y, z + 4, 2, 2, 1, C.leafL);
    S.put(x + 2, y + 1, z + 5, C.leaf, false, 0.1, 0.5); S.put(x + 1, y, z + 5, C.red, false, 0, 0.3);
    base(S);
    P.glints(S, x + 1.5, y + 1, z + 4, C.gold, 4, 2.2);
  };
  P.rack = (S, x, y, z, h = 7) => {
    base(S);
    S.box(x, y, z, 2, 2, h, C.dark); S.box(x, y, z + h, 2, 2, 1, C.ironD);
    for (let k = 1; k < h; k++) {
      S.part('led', A.flicker(1.3 + rnd(k, x, 9) * 2, 0.9 + rnd(x, k, 3) * 0.6, k * 0.7));
      S.put(x + (k % 2), y + 1.7, z + k + 0.3, k % 3 ? C.green : C.gold, true, 0, 0.36);
      if (k % 2) { S.part('led', A.flicker(2, 1.6, k)); S.put(x + 1.7, y + 1, z + k + 0.3, C.green, true, 0, 0.3); }
    }
    base(S);
  };
  P.ram = (S, x, y, z) => {
    S.part('ram', A.bob(0.35, 2));
    S.box(x, y, z, 6, 1, 1, C.gold); S.box(x, y, z + 1, 6, 1, 2, C.pcb);
    for (let i = 0; i < 3; i++) S.put(x + 0.5 + i * 2, y + 0.75, z + 1.3, C.dark, false, 0.05, 0.6);
    base(S);
  };
  P.arrow = (S, x, y, z, c = C.gold) => {
    S.part('arrow', A.bob(0.5, 2.4, 1));
    S.box(x + 2, y, z, 1, 1, 3, c, true); S.box(x, y, z + 3, 5, 1, 1, c, true); S.box(x + 1, y, z + 4, 3, 1, 1, c, true); S.put(x + 2, y, z + 5, c, true);
    base(S);
  };
  const crate = (S, x, y, z, label) => {
    S.box(x, y, z, 2, 2, 1, C.woodL); S.box(x, y, z + 1, 2, 2, 1, C.wood);
    S.put(x + 0.5, y + 1.75, z + 0.6, label, false, 0.02, 0.6);
  };
  P.crates = (S, x, y, z) => {
    base(S);
    crate(S, x, y, z, C.orange); crate(S, x + 2, y, z, C.blue); crate(S, x + 1, y, z + 2, C.teal);
    S.part('pop', t => { const k = (t * 0.6) % 1; return [0, 0, k * 3, k > 0.92]; });
    S.put(x + 1.5, y + 0.5, z + 4, C.gold, true, 0, 0.5);
    base(S);
  };
  P.machine = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 4, 3, 4, C.stoneD); S.box(x, y, z, 4, 3, 1, C.ironD); S.box(x, y, z + 4, 4, 3, 1, C.ironD);
    S.box(x + 1, y + 2, z + 2, 2, 1, 1, C.gold, true); S.put(x + 3, y + 1, z + 2, C.green, true);
    S.box(x - 1, y + 1, z + 1, 1, 1, 1, C.iron); S.box(x + 3, y, z + 5, 1, 1, 3, C.iron);
    S.part('piston', A.bob(0.4, 5)); S.box(x + 1, y + 1, z + 5, 1, 1, 1, C.iron);
    base(S);
    P.smoke(S, x + 3, y, z + 8);
  };
  // Sparks fly when a Spawni with pose "hammer" hits (x+1, y): place Spawni at (x-2, y-5).
  P.anvil = (S, x, y, z, ph = 0) => {
    base(S);
    S.box(x, y, z, 3, 2, 1, C.ironD); S.box(x + 1, y, z + 1, 1, 2, 1, C.ironD); S.box(x - 1, y, z + 2, 5, 2, 1, C.iron);
    S.put(x + 2, y + 1, z + 3, C.orange, true, 0, 0.5);
    const cols = [hex(C.fire), hex(C.gold)];
    S.emit((t, out) => {
      const th = (t * 4.5 + ph) % (Math.PI * 2);
      if (th < 1.571 || th > 2.6) return;
      const p = (th - 1.571) / 1.03, burst = Math.floor((t * 4.5 + ph) / (Math.PI * 2));
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8 + burst * 1.7;
        out.push(dot(x + 1 + Math.cos(a) * p * 1.8, y + Math.sin(a) * p * 1.2, z + 3.2 + Math.sin(p * Math.PI) * 1.4, 0.16, cols[i % 2], 1 - p * 0.7));
      }
    });
  };
  P.puzzle = (S, x, y, z, a = C.teal, b = C.orange) => {
    base(S);
    S.box(x, y, z, 3, 2, 4, a); S.box(x + 3, y, z + 1, 1, 2, 2, a); S.put(x + 1, y, z + 4, a);
    S.part('piece', t => { const k = Math.max(0, Math.sin(t * 1.6)); return [k * 1.6, 0, k * 0.5]; });
    S.box(x + 3, y, z, 3, 2, 4, b);
    for (const k of [1, 2]) { S.del(x + 3, y, z + k); S.del(x + 3, y + 1, z + k); }
    S.put(x + 4, y, z + 4, b);
    base(S);
  };
  P.door = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 1, 1, 7, C.stoneD); S.box(x + 4, y, z, 1, 1, 7, C.stoneD); S.box(x, y, z + 7, 5, 1, 1, C.stoneD);
    for (let i = 1; i < 4; i++) S.box(x + i, y, z, 1, 1, 7, i % 2 ? C.wood : C.woodL);
    S.box(x + 1, y, z + 3, 3, 1, 1, C.woodD);
    S.put(x + 3, y + 0.75, z + 3.2, C.gold, true, 0, 0.35);
    S.put(x + 5, y, z + 5, C.ironD);
    S.part('lamp', A.flicker(2.6, 2.4)); S.put(x + 5, y, z + 4, C.fire, true);
    base(S);
  };
  P.list = (S, x, y, z) => {
    S.part('list', A.bob(0.15, 2.4));
    S.box(x, y, z, 3, 1, 4, C.paper); S.put(x + 1, y, z + 4, C.iron);
    for (const [r, c] of [[3, C.green], [2, C.green], [1, C.red]]) { S.put(x, y, z + r, c, true); S.box(x + 1, y, z + r, 2, 1, 1, C.ink); }
    base(S);
  };
  P.portal = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 6, 1, 1, C.stoneD); S.box(x, y, z + 7, 6, 1, 1, C.stoneD);
    S.box(x, y, z + 1, 1, 1, 6, C.stoneD); S.box(x + 5, y, z + 1, 1, 1, 6, C.stoneD);
    for (const [a, b] of [[0, 0], [5, 0], [0, 7], [5, 7]]) S.put(x + a, y, z + b, C.gold, true);
    for (let k = 1; k < 7; k++) S.box(x + 1, y, z + k, 4, 1, 1, k % 2 ? C.teal : '#5fe0cf', true);
    P.rise(S, x + 1, y + 0.6, z + 1, 4, C.white, 6, 6);
  };
  P.phone = (S, x, y, z) => {
    S.part('phone', A.bob(0.3, 2, 2));
    S.box(x, y, z, 3, 1, 5, C.dark); S.box(x, y, z + 1, 3, 1, 3, C.sky, true); S.put(x + 1, y, z + 2, C.green, true);
    base(S);
  };
  P.island = (S, x, y, z) => {
    S.part('island', A.bob(0.35, 1.6));
    S.box(x, y, z, 4, 4, 1, C.dirt); S.box(x + 1, y + 1, z - 1, 2, 2, 1, C.dirt); S.put(x + 1, y + 2, z - 2, C.dirt);
    S.box(x, y, z + 1, 4, 4, 1, C.leafL);
    S.box(x + 1, y + 1, z + 2, 1, 1, 2, C.wood); S.box(x, y, z + 4, 3, 3, 2, C.leaf); S.put(x + 1, y + 1, z + 6, C.leafL);
    base(S);
  };
  // A clock on a stand of height z; its red hand ticks round once every 4 seconds.
  P.clock = (S, x, y, z) => {
    base(S);
    S.box(x + 2, y, 0, 1, 1, z, C.ironD);
    S.box(x, y, z, 5, 1, 5, C.white);
    S.box(x, y, z, 5, 1, 1, C.gold); S.box(x, y, z + 4, 5, 1, 1, C.gold); S.box(x, y, z + 1, 1, 1, 3, C.gold); S.box(x + 4, y, z + 1, 1, 1, 3, C.gold);
    S.put(x + 2, y, z + 5, C.goldD);
    S.put(x + 2, y + 0.75, z + 2, C.dark, false, 0, 0.6);
    S.put(x + 1.5, y + 0.8, z + 2.6, C.dark, false, 0, 0.4);
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([dx, dz], i) => {
      S.part('tick', t => [0, 0, 0, Math.floor(t) % 4 !== i]);
      S.put(x + 2 + dx, y + 0.75, z + 2 + dz, C.red, true, 0, 0.5);
    });
    base(S);
  };
  // A desk with a screen whose lines type themselves.
  P.monitor = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 7, 3, 2, C.woodD); S.box(x + 3, y, z + 2, 1, 1, 1, C.iron);
    S.box(x, y, z + 3, 7, 1, 5, C.dark);
    [5, 3, 4, 2].forEach((len, r) => {
      S.part('line', t => [0, 0, 0, Math.floor(t * 1.5) % 6 < r + 1]);
      S.box(x + 1, y, z + 6 - r, len, 1, 1, r === 1 ? C.gold : C.green, true);
    });
    S.part('cursor', A.flicker(0.8, 0.4)); S.put(x + 3, y, z + 3, C.green, true);
    base(S);
  };
  P.keyboard = (S, x, y) => {
    base(S);
    S.box(x + 1, y, 0, 1, 1, 3, C.iron); S.box(x - 1, y, 3, 5, 1, 1, C.ironD);
    for (let i = 0; i < 5; i++) S.put(x - 1 + i, y, 3.7, i % 2 ? C.white : C.stone, false, 0.05, 0.4);
  };
  P.key = (S, x, y, z) => {
    S.part('key', A.bob(0.4, 2.2));
    for (const [a, c] of [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]]) S.put(x + a, y, z + c, C.gold);
    S.put(x + 1, y, z + 1, C.green, true);
    S.box(x + 3, y, z + 1, 4, 1, 1, C.gold); S.put(x + 5, y, z, C.gold); S.put(x + 6, y, z, C.gold);
    base(S);
    P.glints(S, x + 3, y, z + 1, C.gold, 3, 1.8);
  };
  P.files = (S, x, y, z) => {
    base(S);
    for (const fx of [x, x + 6]) {
      S.box(fx, y, z, 3, 1, 4, C.goldD); S.put(fx, y, z + 4, C.goldD);
      S.box(fx, y + 1, z, 3, 1, 3, C.paper); S.box(fx, y + 2, z, 3, 1, 2, C.gold);
    }
    S.part('sheet', t => { const k = (t * 0.45) % 1; return [k * 6, 0, Math.sin(k * Math.PI) * 3]; });
    S.box(x, y + 1, z + 3, 2, 1, 2, C.paper); S.put(x + 1, y + 1, z + 4, C.ink);
    base(S);
    const g = hex(C.green);
    S.emit((t, out) => {
      const k0 = (t * 0.45) % 1;
      for (let i = 1; i <= 5; i++) {
        const k = k0 - i * 0.04;
        if (k > 0) out.push(dot(x + 0.5 + k * 6, y + 1.5, z + 4 + Math.sin(k * Math.PI) * 3, 0.18, g, 1 - i / 6));
      }
    });
  };
  P.hourglass = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 3, 3, 1, C.woodD); S.box(x, y, z + 6, 3, 3, 1, C.woodD);
    S.box(x, y, z + 1, 1, 1, 5, C.woodL); S.box(x + 2, y + 2, z + 1, 1, 1, 5, C.woodL);
    const k = t => (t / 6) % 1;
    for (const [dz, hide] of [[5, t => k(t) > 0.33], [4, t => k(t) > 0.66], [1, t => k(t) < 0.2], [2, t => k(t) < 0.55]]) {
      S.part('sand', t => [0, 0, 0, hide(t)]); S.put(x + 1, y + 1, z + dz, C.gold);
    }
    S.part('sand', A.flicker(0.3, 0.15)); S.put(x + 1, y + 1, z + 3, C.gold, true, 0, 0.25);
    base(S);
  };
  P.ports = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 4, 3, 4, C.dark); S.box(x, y, z + 4, 4, 3, 1, C.ironD);
    for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) {
      S.part('port', A.flicker(1 + rnd(i, r, 4) * 2, 0.8 + rnd(r, i, 5), i + r));
      S.put(x + i, y + 2.75, z + 1.3 + r * 1.4, (i + r) % 2 ? C.gold : C.green, true, 0, 0.4);
    }
    base(S);
    [C.green, C.blue, C.orange].forEach((c, i) => {
      S.put(x + i, y + 2.9, z + 0.45, c, false, 0.05, 0.4);
      for (let j = 3; j < 7; j++) S.put(x + i + (j > 4 ? i - 1 : 0), y + j, z, c, false, 0.05, 0.4);
    });
  };
  P.pedestals = (S, x, y, z) => {
    [C.white, C.orange, C.blue].forEach((c, i) => {
      const px = x + i * 3, h = i === 1 ? 3 : 2;
      base(S);
      S.box(px, y, z, 2, 2, h, C.stone); S.box(px, y, z + h - 1, 2, 2, 1, C.stoneD);
      S.part('gem', A.bob(i === 1 ? 0.45 : 0.15, 2, i * 2));
      S.box(px, y, z + h + 0.5, 2, 2, 2, c, i === 1);
    });
    base(S);
    P.glints(S, x + 3.5, y + 1, z + 5.5, C.orange, 4, 2);
  };
  P.house = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 6, 4, 4, '#7a6248');
    for (let i = 0; i < 6; i += 2) S.box(x + i, y + 3, z, 1, 1, 4, '#6b5640');
    S.box(x - 1, y - 1, z + 4, 8, 6, 1, '#3d3a36'); S.box(x, y, z + 5, 6, 4, 1, '#4a4642'); S.box(x + 1, y + 1, z + 6, 4, 2, 1, '#3d3a36');
    S.box(x + 1, y + 3, z, 1, 1, 3, C.dark);
    S.box(x + 4, y + 1, z + 6, 1, 1, 2, C.stoneD);
    S.part('win', A.flicker(3.1, 2.8)); S.box(x + 3, y + 3, z + 2, 2, 1, 1, '#ffd27a', true); S.box(x + 5, y + 1, z + 2, 1, 2, 1, '#ffd27a', true);
    base(S);
    for (const dx of [0, 0.5, 1]) S.put(x + 3 + dx, y + 3.8, z + 2.25, C.woodD, false, 0.05, 0.5);
    P.smoke(S, x + 4, y + 1, z + 8, 5, 4);
  };
  P.runestone = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 2, 2, 6, C.stone); S.box(x, y, z, 2, 2, 1, C.stoneD); S.box(x, y, z + 6, 1, 2, 1, C.stone);
    for (const [a, b, k] of [[0, 1, 1], [1, 1, 3], [0, 1, 4], [1, 0, 2], [1, 0, 5]]) S.put(x + a, y + b, z + k, C.sky, true);
    P.rise(S, x + 0.5, y + 2, z + 2, 1, C.sky, 4, 6);
  };
  P.shack = (S, x, y, z) => {
    base(S);
    for (let i = 0; i < 6; i++) S.box(x + i, y, z, 1, 4, 4, i % 2 ? C.rust : C.rustL);
    S.box(x - 1, y - 1, z + 4, 8, 6, 1, C.ironD);
    S.box(x + 1, y + 3, z, 2, 1, 3, C.dark);
    S.part('win', A.flicker(2.2, 2)); S.put(x + 4, y + 3, z + 2, C.fire, true);
    base(S);
  };
  P.campfire = (S, x, y, z) => {
    base(S);
    for (const [a, b] of [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]]) S.put(x + a, y + b, z, C.stoneD, false, 0.1, 0.4);
    S.put(x, y, z, C.woodD, false, 0.1, 0.5);
    P.flames(S, x, y, z + 0.3);
    P.smoke(S, x, y, z + 2.5, 4, 4);
  };
  P.tree = (S, x, y, z, leaf = C.leaf) => {
    base(S);
    S.box(x, y, z, 1, 1, 3, C.wood);
    S.part('crown', A.sway(0.08, 1.4, x));
    S.box(x - 2, y - 1, z + 3, 5, 3, 1, leaf); S.box(x - 1, y - 2, z + 3, 3, 5, 1, leaf);
    S.box(x - 1, y - 1, z + 4, 3, 3, 1, leaf); S.put(x, y, z + 5, C.leafL);
    S.put(x - 1, y + 1.8, z + 3.3, C.red, false, 0, 0.35);
    base(S);
  };
  P.pine = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 1, 1, 2, C.woodD);
    S.part('crown', A.sway(0.06, 1.2, y));
    S.box(x - 2, y - 2, z + 2, 5, 5, 1, C.leafD); S.box(x - 1, y - 1, z + 3, 3, 3, 2, C.leafD); S.put(x, y, z + 5, C.leafD); S.put(x, y, z + 6, C.snow);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if ((Math.abs(i) === 2 || Math.abs(j) === 2) && rnd(i, j, x) < 0.5) S.put(x + i, y + j, z + 3, C.snow, false, 0.03, 0.45);
    }
    base(S);
  };
  P.gate = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 6, 1, 7, C.stoneD); S.box(x + 1, y, z, 4, 1, 6, C.stone);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) if ((i === 0 || i === 5 || k === 6) && rnd(i, k, 77) < 0.3) S.put(x + i, y, z + k, '#4f8f5a');
    S.put(x + 2, y, z + 3, C.dark); S.put(x + 2, y, z + 2, C.dark);
    S.put(x + 1, y, z + 6, C.teal, true); S.put(x + 4, y, z + 6, C.teal, true);
  };

  // Something turning: `frames` poses drawn up front, one shown at a time (fps poses a second).
  P.spin = (S, frames, fps, draw) => {
    for (let f = 0; f < frames; f++) {
      S.part('spin', t => [0, 0, 0, Math.floor(t * fps) % frames !== f]);
      draw(f / frames);
    }
    base(S);
  };

  // A water wheel in the plane y, fed by a chute, over a pool; its hub sits on a pillar behind.
  P.waterwheel = (S, x, y, z) => {
    const cx = x + 3, cz = z + 3, water = '#3b8fd6';
    const ring = (r, a, c, s) => S.put(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, c, false, 0.06, s);
    S.group('floor'); S.box(x + 1, y - 1, -1, 5, 3, 1, water, false, 0.05);
    base(S);
    S.box(cx, y - 1, 0, 1, 1, cz + 1, C.stoneD); S.put(cx, y, cz, C.ironD);
    for (let i = 0; i < 24; i++) ring(2.6, (i / 24) * Math.PI * 2, C.woodD, 0.55);
    P.spin(S, 8, 8, k => {
      const a0 = (k * Math.PI) / 4;
      for (let q = 0; q < 4; q++) for (let r = 0.7; r < 2.4; r += 0.45) ring(r, a0 + (q * Math.PI) / 2, C.wood, 0.45);
      for (let q = 0; q < 8; q++) ring(3, a0 + (q * Math.PI) / 4, C.woodL, 0.7);
    });
    S.box(x, y - 1, 0, 1, 1, z + 7, C.woodD);
    S.box(x, y, z + 7, 3, 1, 1, C.wood); S.box(x, y, z + 8, 3, 1, 1, water, false, 0.05);
    const cols = [hex('#6fb6ff'), hex(C.white)];
    S.emit((t, out) => {
      for (let i = 0; i < 7; i++) {
        const k = (t * 1.3 + i / 7) % 1;
        out.push(dot(x + 3 + k * 0.8 + Math.sin(i * 2) * 0.12, y + 0.2, z + 8 - k * 2.4, 0.28, cols[i % 2], 1 - k * 0.4, false));
      }
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.9 + i / 4) % 1;
        out.push(dot(cx + 2 + Math.cos(i * 1.7) * k, y + 0.6, k * 0.8, 0.2, cols[1], 1 - k, false));
      }
    });
  };

  // A tall tech wind turbine: white blades with gold tips facing +y, and a red beacon.
  P.windmill = (S, x, y, z) => {
    base(S);
    S.box(x - 1, y - 1, z, 3, 3, 1, C.stoneD); S.box(x, y, z + 1, 1, 1, 8, C.iron);
    S.box(x, y - 1, z + 9, 1, 3, 1, C.white); S.put(x, y + 2, z + 9, C.gold, true);
    S.part('beacon', A.flicker(1.4, 0.7)); S.put(x, y - 1, z + 10, C.red, true, 0, 0.4);
    base(S);
    const hz = z + 9;
    P.spin(S, 12, 16, k => {
      for (let b = 0; b < 3; b++) {
        const a = ((k + b) * Math.PI * 2) / 3;
        for (let r = 0.75; r < 3.3; r += 0.42) S.put(x + Math.cos(a) * r, y + 2.6, hz + Math.sin(a) * r, r > 2.8 ? C.gold : C.white, false, 0.04, r < 1.6 ? 0.5 : 0.4);
      }
    });
    (S.extra = S.extra || []).push([x - 3.6, y + 2.6, hz + 3.8], [x + 3.6, y + 2.6, hz + 3.8]);
  };

  // The Spawnea logo in blocks: a stone cage with a 3×3 grid on every face, a light
  // server inside with dark slots, a green and a gold light, and four little flames.
  let logoImg = null;
  P.logo = () => {
    if (logoImg) return logoImg;
    const S = Vox.Scene(5), bars = new Set([0, 2, 4, 6]);
    for (let x = 0; x < 7; x++) for (let y = 0; y < 7; y++) for (let z = 0; z < 7; z++) {
      const side = [x, y, z].map(v => v === 0 || v === 6), out = side.filter(Boolean).length;
      if (!out) continue;
      if (out >= 2) { S.put(x, y, z, '#4d5a51', false, 0.08); continue; }
      const inFace = [x, y, z].filter((v, i) => !side[i]);
      if (inFace.some(v => bars.has(v))) S.put(x, y, z, '#7d8a80', false, 0.1);
    }
    S.box(2, 2, 2, 3, 3, 2, '#c4d2c8', false, 0.04); S.box(2, 2, 4, 3, 3, 1, '#dfe9e2', false, 0.03);
    for (const x of [2, 3, 4]) S.put(x, 4, 3, '#18211b');
    for (const y of [2, 3]) S.put(4, y, 3, '#18211b');
    S.put(2, 4, 2, C.green, true); S.put(4, 4, 2, C.gold, true); S.put(4, 2, 2, C.green, true);
    for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) { S.put(x, y, 7, C.fire, true, 0, 0.55); S.put(x, y, 7.55, C.orange, true, 0, 0.3); }
    logoImg = Vox.snapshot(S, 14);
    return logoImg;
  };

  // Files going up to the server (small green and gold blocks, high lane) and others coming
  // back down (blue and white, low lane), with the logo making the trip now and then.
  P.transfer = (S, a, b, o = {}) => {
    const up = [hex(C.green), hex(C.gold)], down = [hex(C.sky), hex(C.white)], n = o.n || 5;
    const arc = (p, q, k, h) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k + Math.sin(k * Math.PI) * h];
    const fade = k => Math.min(1, k * 8, (1 - k) * 8);
    S.emit((t, out) => {
      for (let i = 0; i < n; i++) {
        const k = (t * 0.32 + i / n) % 1, [x, y, z] = arc(a, b, k, 2.4);
        out.push(dot(x, y, z, 0.34, up[i % 2], fade(k)));
      }
      for (let i = 0; i < n - 1; i++) {
        const k = (t * 0.27 + i / (n - 1) + 0.13) % 1, [x, y, z] = arc(b, a, k, 0.8);
        out.push(dot(x, y + 1.2, z - 1.4, 0.26, down[i % 2], fade(k)));
      }
      if (o.logo !== false) {
        const c = (t * 0.16) % 1, goUp = c < 0.5, k = goUp ? c * 2 : (c - 0.5) * 2;
        const [x, y, z] = goUp ? arc(a, b, k, 4) : arc(b, a, k, 4);
        out.push({ x: x + 0.5, y: y + 0.5, z: z + 0.8 + Math.sin(t * 3) * 0.15, img: P.logo(), k: 0.27, a: Math.min(1, k * 10, (1 - k) * 10) });
      }
    });
  };

  // A computer: desk, screen with a progress bar that fills, and a tower with a light.
  P.pc = (S, x, y, z) => {
    base(S);
    S.box(x, y, z, 5, 3, 2, C.woodD); S.box(x + 2, y, z + 2, 1, 1, 1, C.iron);
    S.box(x, y, z + 3, 5, 1, 4, C.dark); S.box(x + 1, y, z + 4, 3, 1, 2, C.blue, true);
    S.put(x + 2, y, z + 5, C.gold, true);
    S.box(x + 5, y, z, 1, 2, 4, C.dark);
    for (let i = 0; i < 3; i++) { S.part('bar', t => [0, 0, 0, Math.floor(t * 2) % 4 < i + 1]); S.put(x + 1 + i, y, z + 4, C.green, true); }
    S.part('led', A.flicker(0.6, 0.3)); S.put(x + 5, y + 1.7, z + 3.3, C.green, true, 0, 0.3);
    base(S);
  };

  // ---- each game's own touch: generic figures of the genre or creatures of our own ----
  // A zombie (nobody owns zombies): green skin, torn shirt, arms out (4 blocks, like Spawni's),
  // red eyes; it shuffles slowly from side to side.
  P.zombie = (S, x, y) => {
    const g = S.part('zombie', t => [0.3 + Math.sin(t * 0.45) * 1.2, 0, Math.abs(Math.sin(t * 2.6)) * 0.12]);
    S.shadow(x, y, 3, 2, g);
    const skin = '#7f9a5a', shirt = '#6b5a3a', torn = '#4a3e2a', pants = '#3b3f4a';
    S.box(x, y, 0, 1, 2, 2, pants); S.box(x + 2, y, 0, 1, 2, 2, pants);
    S.box(x, y, 2, 3, 2, 3, shirt); S.put(x, y + 1, 3, torn); S.put(x + 2, y + 1, 4, torn); S.put(x + 1, y + 1, 2, skin);
    for (const ax of [x - 1, x + 3]) { S.box(ax, y, 4, 1, 3, 1, shirt); S.put(ax, y + 3, 4, skin); }
    S.box(x, y, 5, 3, 3, 3, skin); S.box(x, y, 8, 3, 2, 1, '#3a2e22');
    S.put(x, y + 2, 6, '#e04a3a', true); S.put(x + 2, y + 2, 6, '#e04a3a', true); S.put(x + 1, y + 2, 5, '#2a1a1a');
    base(S);
  };
  // A slime (the jelly blob of every role-playing game), bouncing.
  P.slime = (S, x, y) => {
    const g = S.part('slime', t => [Math.sin(t * 0.6) * 0.5, 0, Math.abs(Math.sin(t * 2.2)) * 1.6]);
    S.shadow(x, y, 3, 3, g);
    S.box(x, y, 0, 3, 3, 2, '#3f8cff'); S.box(x, y, 2, 3, 3, 1, '#62a6ff');
    S.put(x, y + 2, 1, '#10203a'); S.put(x + 2, y + 2, 1, '#10203a'); S.put(x + 2, y, 2, '#cfe6ff');
    base(S);
  };
  // A falling star every few seconds, with its trail.
  P.fallingStar = S => {
    const cols = [Vox.hex('#fff6c7'), Vox.hex(C.gold)];
    S.emit((t, out) => {
      const k = (t % 5) / 1.3;
      if (k >= 1) return;
      for (let i = 0; i < 7; i++) {
        const q = Math.max(0, k - i * 0.04);
        out.push(dot(1 + q * 9, -3 + q * 6, 15 - q * 7, 0.35 - i * 0.04, cols[i ? 1 : 0], (1 - i / 7) * (1 - k * 0.5)));
      }
    });
  };
  // A woolly creature of our own and the cube Spawni throws at it (blue and white, just a cube):
  // it vanishes in sparkles when hit and pops out again a moment later.
  P.woollyCatch = (S, bx, by, x, y, period = 4.5) => {
    const caught = t => { if (bx == null) return false; const p = t % period; return p > 1 && p < 2.4; };
    const g = S.part('woolly', t => [0, 0, Math.abs(Math.sin(t * 3)) * 0.6, caught(t)]);
    S.shadow(x, y, 3, 3, g);
    for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) S.put(x + a, y + b, 0, '#5a4632');
    S.box(x, y, 1, 3, 3, 2, '#f4efe2'); S.box(x, y, 3, 3, 3, 1, '#fbf8f0'); S.del(x, y, 3); S.del(x + 2, y + 2, 3);
    S.box(x + 1, y + 2, 1, 1, 1, 2, '#e9c9a0');
    S.put(x + 0.4, y + 2.7, 2.2, '#2a1a1a', false, 0, 0.3); S.put(x + 1.6, y + 2.7, 2.2, '#2a1a1a', false, 0, 0.3);
    S.put(x - 0.2, y + 1, 3.6, '#f2a0b8', false, 0, 0.45); S.put(x + 2.2, y + 1, 3.6, '#f2a0b8', false, 0, 0.45);
    base(S);
    if (bx == null) return;
    const hx = bx + 3, hy = by + 3, hz = 5, tx = x + 1, ty = y + 1, tz = 2;
    S.part('cube', t => { const p = t % period; if (p >= 1) return [0, 0, 0, true]; return [(tx - hx) * p, (ty - hy) * p, (tz - hz) * p + Math.sin(p * Math.PI) * 3]; });
    S.put(hx, hy, hz, '#f2f4f6', false, 0, 0.55); S.put(hx, hy, hz + 0.55, '#2f7de0', false, 0, 0.55);
    base(S);
    const spark = [Vox.hex('#2f7de0'), Vox.hex('#ffffff')];
    S.emit((t, out) => {
      const p = t % period;
      for (const at of [1, 2.4]) {
        const k = (p - at) / 0.6;
        if (k < 0 || k >= 1) continue;
        for (let j = 0; j < 9; j++) { const a = j * 0.7; out.push(dot(tx - 0.5 + Math.cos(a) * k * 2, ty - 0.5 + Math.sin(a) * k * 2, tz + Math.sin(k * Math.PI) * 1.8, 0.2, spark[j % 2], 1 - k)); }
      }
    });
  };

  // Rust: a supply drop coming down on its parachute, swaying; once landed the chute folds
  // away and a flare beside it puffs red smoke. Then it all starts again.
  P.airdrop = (S, x, y) => {
    const loop = 8, land = 5;
    const fall = t => { const p = t % loop; return p < land ? 12 * (1 - p / land) : 0; };
    const g = S.part('drop', t => { const p = t % loop, z = fall(t); return [z > 0 ? Math.sin(t * 1.5) * 0.4 : 0, 0, z, p > loop - 0.5]; });
    S.shadow(x, y, 2, 2, g);
    S.box(x, y, 0, 2, 2, 2, '#5d6b3a'); S.box(x, y, 1, 2, 2, 1, '#eeeeec', false, 0.02); S.put(x, y + 1, 0, '#4a5530');
    S.part(g + '.chute', t => [0, 0, 0, t % loop > land + 0.3]);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) S.put(x + a, y + b, 2.5, '#cfd6da', false, 0, 0.15);
    for (let a = -1; a < 3; a++) for (let b = -1; b < 3; b++) S.put(x + a, y + b, 5, (a + b) % 2 ? '#d04a3a' : '#eeeeec', false, 0.03);
    base(S);
    const red = Vox.hex('#ff5a4a'), smokeRed = Vox.hex('#d8786c');
    S.emit((t, out) => {
      if (t % loop < land) return;
      out.push(dot(x + 2.6, y + 1.2, 0, 0.3, red, 1));
      for (let i = 0; i < 6; i++) { const k = (t * 0.5 + i / 6) % 1; out.push(dot(x + 2.6 + Math.sin(t + i) * 0.3 + k * 0.6, y + 1.2, 0.4 + k * 5, 0.35 + k * 0.6, smokeRed, (1 - k) * 0.6, false)); }
    });
  };
  // Valheim: two ravens circling high over the ship, flapping (two poses of the wings).
  P.raven = (S, cx, cy, cz, r, speed, ph) => {
    const x0 = cx, y0 = cy, z0 = cz;
    const g = S.part('raven', t => { const a = t * speed + ph; return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(t * 1.3 + ph) * 0.5]; });
    const col = '#1d2026';
    S.put(x0, y0, z0, col, false, 0.05, 0.7); S.put(x0 + 0.6, y0, z0 + 0.25, col, false, 0.05, 0.45); S.put(x0 + 1.05, y0, z0 + 0.3, '#c9a03a', false, 0, 0.2);
    S.part(g + '.up', t => [0, 0, 0, Math.floor((t + ph) * 6) % 2 === 1]);
    S.put(x0, y0 - 0.7, z0 + 0.6, col, false, 0, 0.5); S.put(x0, y0 + 0.7, z0 + 0.6, col, false, 0, 0.5);
    S.part(g + '.down', t => [0, 0, 0, Math.floor((t + ph) * 6) % 2 === 0]);
    S.put(x0, y0 - 0.75, z0 - 0.15, col, false, 0, 0.5); S.put(x0, y0 + 0.75, z0 - 0.15, col, false, 0, 0.5);
    base(S);
  };
  // Hytale: a forest spirit of our own: a little moss creature with a sprout and glowing eyes,
  // floating by the crystals and leaving spores behind.
  P.spirit = (S, x, y) => {
    const g = S.part('spirit', t => [Math.sin(t * 0.5) * 1, 0, 1.4 + Math.sin(t * 1.8) * 0.5]);
    S.box(x, y, 0, 2, 2, 2, '#3f8f5a'); S.box(x, y, 1, 2, 2, 1, '#57b073'); S.put(x, y, 2, '#6fc98a', false, 0.05, 0.5);
    S.put(x + 0.5, y + 0.5, 2, '#8fe07a', false, 0, 0.35); S.put(x + 0.5, y + 0.5, 2.35, '#8fe07a', false, 0, 0.3);
    S.put(x + 0.1, y + 1.7, 0.9, '#9dfff0', true, 0, 0.35); S.put(x + 1.1, y + 1.7, 0.9, '#9dfff0', true, 0, 0.35);
    base(S);
    const spore = Vox.hex('#9dfff0');
    S.emit((t, out) => {
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.4 + i / 5) % 1, sx = x + 1 + Math.sin(t * 0.5) * 1 + Math.sin(i * 2.1) * 0.8;
        out.push(dot(sx, y + 1 + Math.cos(i * 1.7) * 0.8, 1.4 + k * 3, 0.14, spore, Math.min(1, k * 5, (1 - k) * 2)));
      }
    });
  };

  // The woolly creature on its own, hopping (no cube: Spawni's hands are busy).
  P.woolly = (S, x, y) => P.woollyCatch(S, null, null, x, y);

  return P;
})();
