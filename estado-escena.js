/* Escena de la página de estado: la mascota de Spawnea vigila el panel de
   estado. Cuatro filas, una por servicio (tienda, panel, eu1, eu2), con su luz:
   verde si funciona, roja (parpadeando) si está caído. Encima, el pulso que
   recorre la pantalla y un visto verde que flota (o una exclamación roja si algo
   falla). Al lado, el servidor con sus luces.
   Usa el motor de las guías (engine.js, world.js, pieces.js de la tienda). */
window.SpawnEstado = (() => {
  const { C, ground, finish } = World;
  const P = Pieces;
  const { hex } = Vox;
  const base = S => S.group('base');
  const dot = (x, y, z, s, rgb, a, e = true) => ({ x, y, z, s, rgb, a, e, top: true, right: true, left: true });
  const SCREEN = '#0d1a12', LABEL = '#55645b';

  // states: ['up' | 'down' | 'degraded', ...] en el orden de las filas (4).
  function build(states) {
    states = states || ['up', 'up', 'up', 'up'];
    const allUp = states.every(s => s === 'up');
    const S = Vox.Scene(301);
    S.phase = 0;
    ground(S, 'spawn');

    // ---- el panel de estado, contra la pared del fondo ----
    const bx = 1, by = 0, bw = 9, bh = 10;
    base(S);
    S.box(bx, by, 0, bw, 2, 1, C.woodD);              // pie
    S.box(bx, by, 1, bw, 1, bh, C.dark);              // marco
    S.box(bx + 1, by, 2, bw - 2, 1, bh - 2, SCREEN, true); // pantalla
    // las filas: luz, etiqueta y la tira de días
    states.slice(0, 4).forEach((st, r) => {
      const z = 8 - r * 2, col = st === 'up' ? C.green : st === 'degraded' ? C.gold : C.red;
      if (st === 'down') S.part('alarma', P.A.flicker(0.9, 0.45, r)); else base(S);
      S.put(bx + 1, by, z, col, true);
      base(S);
      S.box(bx + 2, by, z, 3, 1, 1, LABEL);
      // la tira de días: verde; el último, del color del estado
      for (let i = 0; i < 3; i++) S.put(bx + 5 + i, by, z, i === 2 && st !== 'up' ? col : C.greenD, true);
    });
    base(S);

    // el pulso: una línea que recorre la parte de arriba de la pantalla
    const pulse = hex(allUp ? C.green : C.red);
    S.emit((t, out) => {
      const head = (t * 3.2) % (bw + 4);
      for (let i = 0; i < 14; i++) {
        const xx = bx + 1.3 + head - i * 0.45;
        if (xx < bx + 1.2 || xx > bx + bw - 1.2) continue;
        const mid = bx + bw / 2;
        const d = xx - mid, bump = Math.abs(d) < 1.4 ? (d < 0 ? 1.2 * (1 + d / 1.4) : -0.6 * (1 - d / 1.4)) : 0;
        out.push(dot(xx, by + 1.05, 9.4 + bump * 0.5, 0.22, pulse, 1 - i / 14));
      }
    });

    // ---- el visto (o la exclamación) que flota encima del panel ----
    S.part('marca', P.A.bob(0.35, 1.8));
    const mark = allUp ? C.green : C.red;
    const cells = allUp
      ? [[0, 2], [1, 1], [2, 0], [3, 1], [4, 2], [5, 3]]   // ✓ (x, altura)
      : [[2, 0], [2, 2], [2, 3], [2, 4]];                 // !
    for (const [cx, cz] of cells) S.put(bx + 2 + cx, by, bh + 2 + cz, mark, true);
    base(S);
    P.glints(S, bx + 4.5, by + 0.5, bh + 3.5, mark, 4, 2.6);

    // ---- el servidor de al lado, con sus luces ----
    P.rack(S, 0, 4, 0, 7);
    P.rack(S, 0, 7, 0, 5);

    // ---- la mascota, a la derecha del panel (sin taparlo), señalándolo ----
    P.bot(S, 13, 2, 0, { pose: 'point' });

    finish(S);
    S.stillT = 0.9;
    S.zoom = 0.92;
    S.focus = [7.5, 4.5, 10];
    return S;
  }

  return { build };
})();
