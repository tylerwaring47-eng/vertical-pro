/* VERTICAL PRO — exercise animation engine.
   A 2D athlete rig (side or front view) driven by keyframes.
   Model coordinates: x right, y up, ground at y = 0. Limb angles: 0 = pointing down, +90 = forward, 180 = up. */
(function () {
  const G = 238;                       // svg y of the ground line
  const VB = [0, 0, 360, 252];
  const L = { th: 40, sh: 40, ua: 27, fa: 25, to: 50, hd: 14, hr: 9, ft: 13 };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const dirA = a => [Math.sin(rad(a)), -Math.cos(rad(a))];
  const add = (p, v, s = 1) => [p[0] + v[0] * s, p[1] + v[1] * s];
  const lerp = (a, b, u) => a + (b - a) * u;
  const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const angOf = (p, q) => deg(Math.atan2(q[0] - p[0], -(q[1] - p[1])));
  const norm = (x, lo) => { while (x <= lo) x += 360; while (x > lo + 360) x -= 360; return x; };
  const ease = u => u * u * (3 - 2 * u);

  function ik(root, target, l1, l2, sign) {
    const dx = target[0] - root[0], dy = target[1] - root[1];
    let d = Math.hypot(dx, dy);
    d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(d, l1 + l2 - 0.05));
    const th = Math.atan2(dy, dx);
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const j = [root[0] + l1 * Math.cos(th + sign * a), root[1] + l1 * Math.sin(th + sign * a)];
    const e = [root[0] + Math.cos(th) * d, root[1] + Math.sin(th) * d];
    return [j, e];
  }

  /* ---------- keyframe helpers ---------- */
  const ST = (x = 180, o = {}) => Object.assign({ p: [x, 84], t: 0, l1: [x + 3, 5], l2: [x - 3, 5], a1: 6, e1: 10, a2: -4, e2: 4, f1: 90, f2: 90 }, o);
  const DOWN = { a1: 0, e1: 0, a2: 0, e2: 0 };

  function build(frames) {
    let prev = { t: 0, hd: 0, am: 1, fs1: 1, fs2: 1, f1: 90, f2: 90, bf: 0, bv: 1, g: 0, bx: 0, by: 0, r: 0, c: '' };
    return frames.map(fr => {
      const o = Object.assign({}, prev);
      delete o.cut; delete o._ang;
      for (const i of [1, 2]) {
        if (('w' + i) in fr || ('w' + i + 'r') in fr || ('a' + i) in fr) { delete o['w' + i]; delete o['w' + i + 'r']; delete o['a' + i]; delete o['e' + i]; }
        if (('l' + i) in fr || ('h' + i) in fr) { delete o['l' + i]; delete o['h' + i]; delete o['k' + i]; }
      }
      Object.assign(o, fr);
      for (const i of [1, 2]) {
        if (!o['w' + i] && !o['w' + i + 'r'] && o['a' + i] == null) { o['a' + i] = i === 1 ? 6 : -4; o['e' + i] = i === 1 ? 10 : 4; }
        if (o['a' + i] != null && o['e' + i] == null) o['e' + i] = o['a' + i];
        if (!o['l' + i] && o['h' + i] == null) { o['h' + i] = 0; o['k' + i] = 0; }
      }
      o.hold = fr.hold || 0; o.d = fr.d == null ? 400 : fr.d;
      prev = o; return o;
    });
  }

  /* ---------- the rig ---------- */
  function solve(f, A) {
    const front = A.view === 'front';
    const P = f.p, tv = [Math.sin(rad(f.t)), Math.cos(rad(f.t))];
    const S = add(P, tv, L.to);
    const ht = f.t + (f.hd || 0);
    const H = add(S, [Math.sin(rad(ht)), Math.cos(rad(ht))], L.hd);
    const perp = [tv[1], -tv[0]];
    const sw = front ? 12 : 0, hw = front ? 7 : 0;
    const J = { P, S, H };
    J.S1 = add(S, perp, sw); J.S2 = add(S, perp, -sw);
    J.P1 = add(P, perp, hw); J.P2 = add(P, perp, -hw);
    for (const i of [1, 2]) {
      const Si = J['S' + i], am = f.am == null ? 1 : f.am, fs = f['fs' + i] == null ? 1 : f['fs' + i];
      const la = L.ua * am, lb = L.fa * am * fs;
      const eb = f['eb' + i] != null ? f['eb' + i] : (front ? (i === 1 ? 1 : -1) : -1);
      let E, W;
      if (f['w' + i]) [E, W] = ik(Si, f['w' + i], la, lb, eb);
      else if (f['w' + i + 'r']) [E, W] = ik(Si, add(Si, f['w' + i + 'r']), la, lb, eb);
      else { E = add(Si, dirA(f['a' + i]), la); W = add(E, dirA(f['e' + i]), lb); }
      J['E' + i] = E; J['W' + i] = W;
      const Pi = J['P' + i];
      const kb = f['kb' + i] != null ? f['kb' + i] : (front ? (i === 1 ? 1 : -1) : 1);
      let K, An;
      if (f['l' + i]) [K, An] = ik(Pi, f['l' + i], L.th, L.sh, kb);
      else { K = add(Pi, dirA(f['h' + i]), L.th); An = add(K, dirA(f['k' + i]), L.sh); }
      J['K' + i] = K; J['A' + i] = An;
      J['T' + i] = add(An, dirA(f['f' + i]), front ? 6 : L.ft);
    }
    return J;
  }

  function angs(F, A) {
    if (F._ang) return F._ang;
    const J = solve(F, A), o = {};
    for (const i of [1, 2]) {
      o['a' + i] = norm(angOf(J['S' + i], J['E' + i]), -150);
      o['e' + i] = norm(angOf(J['E' + i], J['W' + i]), -150);
      o['h' + i] = norm(angOf(J['P' + i], J['K' + i]), -180);
      o['k' + i] = norm(angOf(J['K' + i], J['A' + i]), -180);
    }
    return (F._ang = o);
  }

  const NUM = ['t', 'hd', 'am', 'fs1', 'fs2', 'f1', 'f2', 'r', 'bf', 'bx', 'by', 'bv', 'g'];
  function lerpFrame(Fa, Fb, u, A) {
    const o = {};
    for (const k of NUM) o[k] = lerp(Fa[k] ?? 0, Fb[k] ?? 0, u);
    o.p = lerp2(Fa.p, Fb.p, u);
    const src = u < 0.5 ? Fa : Fb;
    for (const i of [1, 2]) {
      for (const s of ['eb', 'kb']) if (src[s + i] != null) o[s + i] = src[s + i];
      const ma = Fa['w' + i] ? 'w' : Fa['w' + i + 'r'] ? 'r' : 'a';
      const mb = Fb['w' + i] ? 'w' : Fb['w' + i + 'r'] ? 'r' : 'a';
      if (ma === mb && ma !== 'a') { const key = ma === 'w' ? 'w' + i : 'w' + i + 'r'; o[key] = lerp2(Fa[key], Fb[key], u); }
      else {
        const qa = ma === 'a' ? Fa : angs(Fa, A), qb = mb === 'a' ? Fb : angs(Fb, A);
        o['a' + i] = lerp(qa['a' + i], qb['a' + i], u); o['e' + i] = lerp(qa['e' + i], qb['e' + i], u);
      }
      const la = Fa['l' + i] ? 'l' : 'h', lb = Fb['l' + i] ? 'l' : 'h';
      if (la === 'l' && lb === 'l') o['l' + i] = lerp2(Fa['l' + i], Fb['l' + i], u);
      else {
        const qa = la === 'h' ? Fa : angs(Fa, A), qb = lb === 'h' ? Fb : angs(Fb, A);
        o['h' + i] = lerp(qa['h' + i], qb['h' + i], u); o['k' + i] = lerp(qa['k' + i], qb['k' + i], u);
      }
    }
    return o;
  }

  /* ---------- animation library ---------- */
  function approach(peak, hit) {
    const Y = 98 + peak;
    const f = [
      { p: [40, 83], t: 8, l1: [44, 5], l2: [36, 5], a1: 6, e1: 10, a2: -4, e2: 4, bv: 0, bx: 240, by: Y + 90, hold: 300, d: 300, c: 'Start relaxed, eyes on the setter' },
      { p: [75, 82], t: 12, l1: [92, 5], l2: [58, 12], f2: 55, a1: 20, e1: 25, a2: -15, e2: -10, d: 260, c: 'Step 1: short and directional' },
      { p: [125, 76], t: 24, l2: [155, 6], f2: 90, l1: [100, 14], f1: 55, a1: -70, e1: -60, a2: -75, e2: -65, d: 240, c: 'Step 2: long and fast, arms swing back' },
      { p: [168, 62], t: 36, l1: [184, 5], l2: [176, 6], f1: 90, f2: 90, a1: -95, e1: -85, a2: -100, e2: -90, d: 200, c: 'Plant both feet and load deep' },
      { p: [186, 98], t: 4, l1: [189, 18], l2: [185, 18], f1: 55, f2: 55, a1: 170, e1: 175, a2: 165, e2: 172, d: 200, c: 'Swing both arms up and explode' },
      { p: [194, Y], t: -8, l1: [192, Y - 60], l2: [186, Y - 62], f1: 60, f2: 60, a1: hit ? 195 : 178, e1: hit ? 255 : 182, a2: 160, e2: 166, bv: hit ? 1 : 0, bx: 238, by: Y + 88, d: hit ? 150 : 320, c: hit ? 'Bow and arrow: reach high' : 'Reach to the top of the jump' }
    ];
    if (hit) f.push({ p: [198, Y - 2], t: 18, a1: 150, e1: 140, a2: 20, e2: 30, bx: 246, by: Y + 88, d: 180, c: 'Snap the arm through the ball' });
    f.push({ p: [206, 68], t: 28, l1: [214, 5], l2: [206, 5], f1: 90, f2: 90, a1: 40, e1: 60, a2: 30, e2: 50, bx: hit ? 372 : 238, by: hit ? Y - 30 : Y + 88, bv: hit ? 1 : 0, hold: 300, d: 400, cut: 1, c: 'Land on two feet with soft knees' });
    return f;
  }
  const nord = phi => [170 + 40 * Math.sin(rad(phi)), 6 + 40 * Math.cos(rad(phi))];

  const ANIMS = {
    rope: { props: [{ type: 'rope', R: 96 }], f: [
      ST(180, { a1: 10, e1: 55, a2: 5, e2: 50, r: 0, d: 230, c: 'Small, quick hops on the balls of your feet' }),
      { p: [180, 93], l1: [183, 14], l2: [177, 14], f1: 62, f2: 62, r: 180, d: 230 },
      { p: [180, 84], l1: [183, 5], l2: [177, 5], f1: 90, f2: 90, r: 360, d: 0 }] },
    pogo: { f: [
      ST(180, { p: [180, 85], l1: [183, 7], l2: [177, 7], f1: 75, f2: 75, a1: 12, e1: 30, a2: 8, e2: 26, d: 170, c: 'Stiff ankles: bounce off the balls of your feet' }),
      { p: [180, 99], l1: [183, 20], l2: [177, 20], f1: 58, f2: 58, d: 170 }] },
    legswing: { props: [{ type: 'post', x: 200, y1: 0, y2: 150 }], f: [
      ST(180, { l2: [178, 5], w2: [199, 118], h1: -32, k1: -42, a1: 30, e1: 40, t: 6, d: 550, c: 'Swing back, relaxed and loose' }),
      { h1: 72, k1: 58, a1: -30, e1: -20, t: -6, d: 550, c: 'Swing forward with a tall posture' }] },
    lunge: { f: [
      ST(150, { a1: 85, e1: 85, a2: 85, e2: 85, hold: 200, d: 450, c: 'Step forward into a long lunge' }),
      { p: [165, 46], t: 2, l1: [200, 5], l2: [118, 12], f2: 55, hold: 150, d: 500, c: 'Back knee hovers just above the floor' },
      { a1: -70, e1: -60, a2: 95, e2: 95, hold: 300, d: 400, c: 'Rotate your chest over the front leg' },
      { a1: 85, e1: 85, a2: 85, e2: 85, d: 400, c: 'Return to center' },
      { p: [198, 84], t: 0, l1: [200, 5], l2: [194, 5], f2: 90, hold: 150, d: 400, cut: 1, c: 'Drive up and step through' }] },
    hipcirc: { view: 'front', f: [
      { p: [190, 83], t: -7, l1: [191, 5], l2: [169, 5], w1r: [2, -46], w2r: [-2, -46], d: 450, c: 'Hands on hips, draw big slow circles' },
      { p: [180, 81], t: 0, d: 450 },
      { p: [170, 83], t: 7, d: 450 },
      { p: [180, 85], t: 0, d: 450 }] },
    pullapart: { view: 'front', props: [{ type: 'band', a: 'W2', b: 'W1' }], f: [
      { p: [180, 84], t: 0, l1: [189, 5], l2: [171, 5], a1: 92, e1: 92, a2: -92, e2: -92, am: 0.15, hold: 250, d: 700, c: 'Arms straight in front, band at chest height' },
      { a1: 90, e1: 90, a2: -90, e2: -90, am: 1, hold: 400, d: 800, c: 'Pull apart and squeeze your shoulder blades' }] },
    approach70: { props: [{ type: 'net', x: 318 }], f: approach(26, false) },
    approach: { props: [{ type: 'net', x: 318 }, { type: 'vball' }], f: approach(40, true) },

    boxjump: { props: [{ type: 'box', x: 205, w: 72, h: 45 }], f: [
      ST(168, { hold: 300, d: 280, c: 'Stand tall, feet hip-width apart' }),
      { p: [160, 62], t: 42, l1: [172, 5], l2: [168, 5], a1: -70, e1: -60, a2: -75, e2: -65, d: 220, c: 'Hips back, arms back' },
      { p: [182, 98], t: 6, l1: [178, 16], l2: [174, 16], f1: 55, f2: 55, a1: 168, e1: 172, a2: 163, e2: 168, d: 220, c: 'Explode and swing your arms up' },
      { p: [214, 122], t: 20, l1: [226, 82], l2: [222, 80], f1: 90, f2: 90, a1: 120, e1: 110, a2: 115, e2: 105, d: 200, c: 'Pull your knees up' },
      { p: [236, 108], t: 38, l1: [250, 50], l2: [246, 50], a1: 70, e1: 80, a2: 65, e2: 75, g: 45, hold: 150, d: 350, c: 'Land soft and quiet in a half squat' },
      { p: [246, 128], t: 2, a1: 6, e1: 10, a2: -4, e2: 4, hold: 300, d: 400, c: 'Stand up tall on the box' },
      { p: [222, 80], t: 4, l2: [198, 5], g: 0, d: 400, c: 'Step down. Never jump down' },
      { p: [200, 84], l1: [203, 5], l2: [197, 5], hold: 200, d: 500, cut: 1, c: 'Reset and repeat' }] },
    backsquat: { props: [{ type: 'bar', at: 'back' }], f: [
      { p: [178, 84], t: 6, l1: [183, 5], l2: [178, 5], w1r: [-7, -5], w2r: [-9, -5], eb1: 1, eb2: 1, hold: 300, d: 1000, c: 'Brace, then sit down between your hips' },
      { p: [154, 46], t: 40, hold: 150, d: 650, c: 'Chest up and drive up fast' }] },
    trapbar: { props: [{ type: 'trap' }], f: [
      { p: [166, 50], t: 40, l1: [182, 5], l2: [178, 5], a1: 0, e1: 0, a2: 0, e2: 0, hold: 250, d: 800, c: 'Chest proud, then push the floor away' },
      { p: [180, 84], t: 0, hold: 300, d: 900, c: 'Stand tall, then lower with control' }] },
    bss: { props: [{ type: 'bench', x: 100, w: 48, h: 28 }, { type: 'db' }], f: [
      { p: [176, 80], t: 8, l1: [200, 5], l2: [134, 34], f2: -100, a1: 0, e1: 0, a2: 0, e2: 0, hold: 200, d: 900, c: 'Rear foot on the bench, lower straight down' },
      { p: [170, 46], t: 14, hold: 150, d: 700, c: 'Drive up through the front heel' }] },
    rdl: { props: [{ type: 'bar', at: 'W1' }], f: [
      { p: [176, 84], t: 0, l1: [184, 5], l2: [180, 5], a1: 0, e1: 0, a2: 0, e2: 0, hold: 300, d: 1300, c: 'Soft knees, push your hips back, bar slides down your thighs' },
      { p: [150, 75], t: 72, hold: 150, d: 900, c: 'Squeeze your glutes and drive your hips forward' }] },
    calf: { vb: [70, 40, 220, 212], props: [{ type: 'post', x: 205, y1: 0, y2: 150 }], f: [
      { p: [180, 84], t: 0, l1: [183, 5], f1: 90, h2: -5, k2: -80, f2: 20, w2: [204, 116], a1: 6, e1: 10, hold: 200, d: 500, c: 'Rise up onto the ball of your foot' },
      { p: [181, 93], l1: [184, 14], f1: 42, hold: 600, d: 3000, c: 'Lower for a slow 3-count' }] },

    slam: { props: [{ type: 'ball', r: 11, off: 'fa' }], f: [
      ST(178, { w1r: [12, -14], w2r: [10, -14], hold: 250, d: 350, c: 'Ball at your chest, feet shoulder-width' }),
      { p: [178, 95], l1: [181, 15], l2: [175, 15], f1: 58, f2: 58, t: -8, a1: 178, e1: 182, a2: 175, e2: 180, d: 220, c: 'Rise up and reach tall' },
      { p: [166, 58], t: 55, l1: [181, 5], l2: [175, 5], f1: 90, f2: 90, a1: 35, e1: 25, a2: 32, e2: 22, bf: 1, bx: 208, by: 11, hold: 350, d: 450, c: 'Slam it down hard, through the floor' },
      { p: [162, 42], t: 52, a1: 10, e1: 4, a2: 8, e2: 2, d: 300, c: 'Squat down to pick it up' },
      { bf: 0, d: 500, c: 'Stand up and reset' }] },
    rotthrow: { view: 'front', props: [{ type: 'wall', x: 30, w: 18 }, { type: 'ball', r: 11, off: 'none' }], f: [
      { p: [184, 80], t: 0, l1: [202, 5], l2: [166, 5], w1: [190, 112], w2: [178, 112], hold: 250, d: 400, c: 'Stand side-on to the wall, ball at your chest' },
      { p: [192, 74], t: 6, w1: [222, 90], w2: [212, 92], d: 260, c: 'Load the back hip' },
      { p: [176, 80], t: -8, w1: [132, 118], w2: [124, 120], bf: 1, bx: 60, by: 122, d: 200, c: 'Rotate the hips first, then throw' },
      { bx: 70, by: 118, hold: 150, d: 380, c: 'Catch the rebound' },
      { p: [184, 80], t: 0, w1: [190, 112], w2: [178, 112], bf: 0, d: 300 }] },
    pushpress: { props: [{ type: 'bar', at: 'W1', r: 13 }], f: [
      ST(178, { w1r: [11, -2], w2r: [9, -2], hold: 300, d: 350, c: 'Bar in the front rack, elbows forward' }),
      { p: [178, 72], d: 160, c: 'Quick dip, torso stays vertical' },
      { p: [179, 95], l1: [183, 15], l2: [178, 15], f1: 58, f2: 58, w1r: [3, 50], w2r: [1, 50], d: 260, c: 'Drive with your legs and punch the bar up' },
      { p: [178, 84], l1: [181, 5], l2: [175, 5], f1: 90, f2: 90, hold: 400, d: 700, c: 'Lock out overhead, then lower to your shoulders' }] },
    pullup: { props: [{ type: 'pullbar', x1: 130, x2: 230, y: 214 }], f: [
      { p: [178, 112], t: -4, w1: [184, 212], w2: [180, 212], h1: 12, k1: -30, h2: 8, k2: -35, f1: 50, f2: 50, hold: 300, d: 800, c: 'Dead hang, then pull your chest to the bar' },
      { p: [176, 154], t: -6, hold: 350, d: 1000, c: 'Chin over the bar, then lower all the way' }] },
    chop: { view: 'front', props: [{ type: 'cable', x: 304, y: 206 }], f: [
      { p: [186, 82], t: 4, l1: [204, 5], l2: [168, 5], w1: [232, 168], w2: [226, 166], hold: 200, d: 500, c: 'Arms long, start high, chop across your body' },
      { p: [178, 78], t: -10, w1: [160, 84], w2: [154, 86], hold: 200, d: 1100, c: 'Control the return for 2 seconds' }] },

    depth: { props: [{ type: 'box', x: 60, w: 72, h: 45 }], f: [
      ST(96, { p: [96, 129], l1: [99, 50], l2: [93, 50], g: 45, hold: 400, d: 260, c: 'Stand at the edge of the box' }),
      { p: [124, 124], t: 4, l1: [144, 46], f1: 70, d: 200, c: 'Step off. Don\u2019t jump off' },
      { p: [156, 92], l1: [160, 14], l2: [156, 14], f1: 60, f2: 60, g: 0, a1: -30, e1: -25, a2: -35, e2: -30, d: 150, c: 'Drop' },
      { p: [164, 64], t: 30, l1: [174, 5], l2: [170, 5], f1: 90, f2: 90, a1: -75, e1: -65, a2: -80, e2: -70, d: 150, c: 'Hit and go, minimal ground time' },
      { p: [172, 140], t: 2, l1: [173, 62], l2: [169, 62], f1: 55, f2: 55, a1: 170, e1: 175, a2: 165, e2: 170, d: 320, c: 'Explode as high as you can' },
      { p: [180, 66], t: 26, l1: [186, 5], l2: [182, 5], f1: 90, f2: 90, a1: 50, e1: 70, a2: 45, e2: 65, hold: 500, d: 500, cut: 1, c: 'Land soft, knees over toes' }] },
    jumpsquat: { props: [{ type: 'db' }], f: [
      ST(180, Object.assign({ hold: 250, d: 300, c: 'Light dumbbells at your sides' }, DOWN)),
      { p: [170, 58], t: 35, l1: [183, 5], l2: [178, 5], d: 200, c: 'Quick dip to a quarter squat' },
      { p: [182, 112], t: 2, l1: [184, 32], l2: [180, 32], f1: 55, f2: 55, d: 260, c: 'Jump fast: speed over load' },
      { p: [174, 64], t: 30, l1: [184, 5], l2: [180, 5], f1: 90, f2: 90, hold: 300, d: 400, c: 'Land soft, reset, repeat' }] },
    bound: { view: 'front', f: [
      { p: [132, 80], t: -4, l2: [126, 5], l1: [148, 32], a1: 30, e1: 40, a2: -30, e2: -40, hold: 1000, d: 260, c: 'Stick it and hold for 2 seconds' },
      { p: [124, 62], t: -14, l1: [140, 26], a1: -20, e1: -10, a2: -40, e2: -30, d: 240, c: 'Load the outside leg' },
      { p: [182, 104], t: 12, l2: [150, 40], l1: [214, 62], a1: 120, e1: 130, a2: 60, e2: 70, d: 260, c: 'Bound sideways and push off hard' },
      { p: [230, 64], t: 14, l1: [238, 5], l2: [214, 30], a1: 60, e1: 70, a2: -60, e2: -70, d: 220, c: 'Land on one leg, knee over toes' },
      { p: [232, 78], t: 6, l2: [216, 32], a1: 30, e1: 40, a2: -30, e2: -40, hold: 1000, d: 240, c: 'Stick it and hold for 2 seconds' },
      { p: [240, 62], t: 14, l2: [222, 26], a1: 40, e1: 30, a2: 20, e2: 10, d: 240, c: 'Load the outside leg' },
      { p: [182, 104], t: -12, l1: [214, 40], l2: [150, 62], a1: -60, e1: -70, a2: -120, e2: -130, d: 260, c: 'Bound back the other way' },
      { p: [134, 64], t: -14, l2: [126, 5], l1: [150, 30], a1: 60, e1: 70, a2: -60, e2: -70, d: 220, c: 'Land on one leg, knee over toes' }] },
    nordic: { vb: [50, 120, 290, 132], shadowW: 70, props: [{ type: 'pad', x: 129 }], f: [
      { p: nord(0), t: 0, l1: [130, 6], l2: [127, 6], f1: -100, f2: -100, w1r: [14, -18], w2r: [12, -18], hold: 400, d: 1300, c: 'Kneel tall, then lower as slowly as you can' },
      { p: nord(27), t: 27, d: 1300 },
      { p: nord(55), t: 55, d: 250, c: 'Catch yourself' },
      { p: nord(78), t: 78, w1: [262, 8], w2: [258, 8], hold: 300, d: 1000, c: 'Push lightly, pull back up with your hamstrings' }] },

    kbswing: { props: [{ type: 'kb' }], f: [
      { p: [150, 74], t: 62, l1: [176, 5], l2: [172, 5], a1: -25, e1: -30, a2: -28, e2: -33, hold: 100, d: 380, c: 'Hike the bell back, hips back' },
      { p: [174, 84], t: -4, l1: [178, 5], l2: [174, 5], a1: 90, e1: 92, a2: 88, e2: 90, hold: 150, d: 380, c: 'Snap your hips and the bell floats to chest height' }] },
    hangclean: { props: [{ type: 'bar', at: 'W1', r: 14 }], f: [
      ST(178, Object.assign({ hold: 250, d: 450, c: 'Bar at mid-thigh, arms long' }, DOWN)),
      { p: [166, 80], t: 30, l1: [183, 5], l2: [178, 5], d: 200, c: 'Hinge to just above the knees' },
      { p: [180, 96], t: -8, l1: [184, 16], l2: [179, 16], f1: 56, f2: 56, a1: -8, e1: 20, a2: -10, e2: 18, d: 160, c: 'Jump and shrug: full extension' },
      { p: [178, 68], t: 6, l1: [183, 5], l2: [178, 5], f1: 90, f2: 90, w1r: [11, -2], w2r: [9, -2], hold: 300, d: 400, c: 'Fast elbows, catch in a quarter squat' },
      { p: [178, 84], hold: 400, d: 700, c: 'Stand up, then lower the bar to your thighs' }] },
    scoop: { props: [{ type: 'ball', r: 11, off: 'fa' }], f: [
      { p: [158, 50], t: 45, l1: [180, 5], l2: [175, 5], a1: 2, e1: 0, a2: 0, e2: -2, hold: 300, d: 300, c: 'Squat with the ball low between your knees' },
      { p: [180, 100], t: -14, l1: [184, 18], l2: [179, 18], f1: 55, f2: 55, a1: 192, e1: 196, a2: 188, e2: 192, d: 200, c: 'Explode: scoop it up and back' },
      { p: [180, 84], t: -2, l1: [184, 5], l2: [179, 5], f1: 90, f2: 90, a1: 170, e1: 172, a2: 168, e2: 170, bf: 1, bx: 120, by: 236, hold: 250, d: 400, cut: 1, c: 'Full extension, throw for height' }] },
    er9090: { view: 'front', props: [{ type: 'cable', x: 318, y: 150, a: 'W1', short: 1 }], f: [
      { p: [180, 84], t: 0, l1: [190, 5], l2: [170, 5], a1: 90, e1: 100, fs1: 0.22, a2: -10, e2: -5, hold: 300, d: 800, c: 'Elbow out at shoulder height, bent 90\u00b0' },
      { e1: 180, fs1: 1, hold: 500, d: 1300, c: 'Rotate up with the elbow still, then lower slowly' }] },
    pallof: { props: [{ type: 'post', x: 112, y1: 0, y2: 150, far: 1 }, { type: 'band', a: [114, 118], b: 'WM' }], f: [
      { p: [176, 78], t: 4, l1: [182, 5], l2: [176, 5], w1r: [14, -18], w2r: [12, -18], hold: 300, d: 600, c: 'Band at your chest, anchor at your side' },
      { a1: 90, e1: 90, a2: 88, e2: 88, hold: 1500, d: 600, c: 'Press out and hold. Don\u2019t let it twist you' }] },
    deadbug: { vb: [70, 120, 260, 128], shadowW: 90, f: [
      { p: [200, 10], t: -90, a1: 180, e1: 180, a2: 180, e2: 180, h1: 180, k1: 90, h2: 180, k2: 90, f1: 180, f2: 180, hold: 400, d: 700, c: 'Back flat, arms up, knees at 90\u00b0' },
      { h1: 98, k1: 94, f1: 120, a2: 272, e2: 272, hold: 500, d: 700, c: 'Extend opposite arm and leg, exhale, ribs down' },
      { h1: 180, k1: 90, f1: 180, a2: 180, e2: 180, hold: 300, d: 700, c: 'Return to the start' },
      { h2: 98, k2: 94, f2: 120, a1: 272, e1: 272, hold: 500, d: 700, c: 'Switch sides' }] }
  };
  ANIMS.deadbug.f[1].a1 = 180; ANIMS.deadbug.f[1].e1 = 180;
  ANIMS.deadbug.f[3].a2 = 180; ANIMS.deadbug.f[3].e2 = 180; ANIMS.deadbug.f[3].h1 = 180; ANIMS.deadbug.f[3].k1 = 90; ANIMS.deadbug.f[3].f1 = 180;

  /* ---------- multi-sport additions ---------- */
  function runCycle(x0, strides, dx, o) {
    const lean = o.lean, kn = o.knee, y = o.y;
    const A = { t: lean, h1: kn, k1: kn - 85, f1: 70, h2: -24, k2: -40, f2: 30, a1: -50, e1: 35, a2: 55, e2: 145 };
    const B = { t: lean, h1: -24, k1: -40, f1: 30, h2: kn, k2: kn - 85, f2: 70, a1: 55, e1: 145, a2: -50, e2: 35 };
    const f = [];
    for (let i = 0; i < strides; i++) f.push(Object.assign({ p: [x0 + i * dx, y + (i % 2 ? 0 : 1)], d: o.d }, i % 2 ? B : A, i === 0 ? { c: o.c1 } : i === 2 ? { c: o.c2 } : {}));
    return f;
  }
  Object.assign(ANIMS, {
    sprint: { f: [
      { p: [92, 74], t: 34, l1: [114, 5], l2: [72, 5], f1: 90, f2: 60, a1: -55, e1: 30, a2: 60, e2: 140, hold: 450, d: 260, c: 'Two-point start: weight on the front foot, lean in' },
      ...runCycle(118, 5, 34, { lean: 26, knee: 78, y: 76, d: 175, c1: 'Drive the knees, push the ground back', c2: 'Stay low and lean for the first steps' }),
      { p: [292, 80], t: 12, l1: [306, 5], l2: [282, 9], f1: 90, f2: 60, a1: 30, e1: 80, a2: -20, e2: 20, hold: 300, d: 400, cut: 1, c: 'Rise gradually, then walk back and reset' }] },
    tempo: { f: [
      ...runCycle(120, 6, 26, { lean: 8, knee: 50, y: 78, d: 230, c1: 'Relaxed rhythm at about 70% speed', c2: 'Tall posture, loose shoulders' }),
      { p: [276, 82], t: 6, l1: [282, 5], l2: [270, 5], f1: 90, f2: 90, a1: 10, e1: 40, a2: -10, e2: 20, hold: 200, d: 400, cut: 1, c: 'Walk back to recover' }] },
    shuffle: { view: 'front', f: [
      { p: [150, 70], t: 0, l1: [172, 5], l2: [128, 5], a1: 30, e1: 70, a2: -30, e2: -70, hold: 300, d: 230, c: 'Athletic stance: hips back, chest up' },
      { p: [168, 70], l1: [200, 5], l2: [142, 5], d: 200, c: 'Push off the left foot, step right' },
      { p: [184, 70], l1: [208, 5], l2: [162, 5], d: 200, c: 'Feet never click together' },
      { p: [204, 70], l1: [236, 5], l2: [178, 5], d: 200 },
      { p: [218, 70], l1: [244, 5], l2: [196, 5], hold: 200, d: 200, c: 'Plant and change direction' },
      { p: [200, 70], l1: [228, 5], l2: [170, 5], d: 200, c: 'Shuffle back the other way' },
      { p: [184, 70], l1: [206, 5], l2: [160, 5], d: 200 },
      { p: [166, 70], l1: [194, 5], l2: [136, 5], d: 200 },
      { p: [150, 70], l1: [172, 5], l2: [128, 5], d: 220 }] },
    shuttle: { view: 'front', props: [{ type: 'line', x: 80 }, { type: 'line', x: 180 }, { type: 'line', x: 280 }], f: [
      { p: [180, 68], t: 0, l1: [202, 5], l2: [158, 5], a1: 20, e1: 40, a2: -20, e2: -40, hold: 400, d: 220, c: 'Start straddling the middle line, low and ready' },
      { p: [216, 72], t: 8, l1: [238, 5], l2: [196, 12], d: 180, c: 'Sprint 5 yards right' },
      { p: [258, 56], t: 18, l1: [290, 5], l2: [236, 5], a1: 40, e1: 20, w2r: [6, -40], hold: 120, d: 200, c: 'Plant outside foot, touch the line' },
      { p: [216, 72], t: -8, l1: [226, 12], l2: [188, 5], a1: -20, e1: -40, a2: -40, e2: -60, d: 200, c: 'Drive back 10 yards left' },
      { p: [150, 72], t: -8, l1: [170, 5], l2: [126, 12], d: 200 },
      { p: [102, 56], t: -18, l1: [124, 5], l2: [70, 5], w1r: [-6, -40], a2: -40, e2: -20, hold: 120, d: 200, c: 'Plant, touch the far line' },
      { p: [144, 72], t: 8, l1: [166, 12], l2: [128, 5], a1: 30, e1: 50, a2: -10, e2: -20, d: 200, c: 'Finish 5 yards back through the middle' },
      { p: [190, 78], t: 4, l1: [206, 5], l2: [174, 5], a1: 20, e1: 40, a2: -20, e2: -40, hold: 300, d: 400, cut: 1, c: 'Walk back and reset' }] },
    broadjump: { f: [
      ST(96, { hold: 300, d: 280, c: 'Feet hip-width, eyes forward' }),
      { p: [88, 60], t: 45, l1: [100, 5], l2: [96, 5], a1: -75, e1: -65, a2: -80, e2: -70, d: 240, c: 'Hips back, arms back' },
      { p: [116, 86], t: 30, l1: [104, 10], l2: [100, 10], f1: 50, f2: 50, a1: 150, e1: 158, a2: 145, e2: 152, d: 220, c: 'Swing and jump out, not up' },
      { p: [180, 116], t: 20, l1: [210, 72], l2: [206, 70], f1: 90, f2: 90, a1: 110, e1: 100, a2: 105, e2: 95, d: 240, c: 'Pull your knees forward' },
      { p: [236, 58], t: 40, l1: [256, 5], l2: [252, 5], a1: 70, e1: 80, a2: 65, e2: 75, hold: 600, d: 300, c: 'Stick the landing: hips back, knees over toes' },
      { p: [248, 84], t: 2, l1: [256, 5], l2: [250, 5], a1: 6, e1: 10, a2: -4, e2: 4, hold: 200, d: 400, cut: 1, c: 'Stand, walk back, reset' }] },
    gobletsquat: { props: [{ type: 'db', v: 1 }], f: [
      { p: [178, 84], t: 4, l1: [190, 5], l2: [184, 5], w1r: [13, -16], w2r: [11, -16], eb1: -1, eb2: -1, hold: 300, d: 1000, c: 'Hold the weight at your chest, elbows down' },
      { p: [160, 42], t: 30, hold: 200, d: 700, c: 'Sit deep between your heels, drive up' }] },
    pushup: { vb: [60, 120, 270, 130], shadowW: 90, f: [
      { p: [150, 28], t: 72.5, l1: [74, 12], l2: [72, 12], f1: -12, f2: -12, w1: [199, 3], w2: [196, 3], eb1: -1, eb2: -1, hd: 4, hold: 300, d: 900, c: 'Hands under shoulders, body in one straight line' },
      { p: [150, 15], t: 82, hold: 150, d: 650, c: 'Lower your chest to a fist from the floor, then push' }] },
    dbbench: { props: [{ type: 'bench', x: 110, w: 110, h: 28 }, { type: 'db' }], f: [
      { p: [196, 40], t: -90, hd: 0, l1: [246, 5], l2: [242, 5], kb1: 1, kb2: 1, f1: 90, f2: 90, w1: [146, 92], w2: [144, 92], eb1: 1, eb2: 1, hold: 300, d: 1000, c: 'Feet flat, shoulder blades pinned to the bench' },
      { w1: [150, 58], w2: [148, 58], hold: 150, d: 700, c: 'Lower to chest level, then press up' }] },
    dbrow: { props: [{ type: 'bench', x: 206, w: 78, h: 46 }, { type: 'db', one: 1 }], f: [
      { p: [166, 74], t: 72, l1: [196, 5], l2: [146, 5], w2: [222, 48], w1r: [0, -46], hold: 300, d: 700, c: 'Flat back, free arm long under the shoulder' },
      { w1r: [-14, -12], eb1: -1, hold: 400, d: 900, c: 'Pull the elbow to your hip, lower slowly' }] },
    plank: { vb: [60, 120, 270, 130], shadowW: 90, f: [
      { p: [160, 18], t: 75, h1: -69, k1: -90, f1: -90, h2: -69, k2: -90, f2: -90, a1: 0, e1: 90, a2: 0, e2: 90, hold: 500, d: 700, c: 'Start on forearms and knees' },
      { p: [160, 23.7], t: 81.6, l1: [81, 12], l2: [79, 12], f1: -12, f2: -12, hold: 2600, d: 600, c: 'Lift into one straight line. Squeeze glutes, brace and breathe' }] },
    chestpass: { props: [{ type: 'wall', x: 300, w: 18 }, { type: 'ball', r: 11, off: 'none' }], f: [
      ST(176, { w1r: [14, -16], w2r: [12, -16], hold: 300, d: 260, c: 'Ball at your chest, athletic stance' }),
      { p: [174, 76], t: 14, d: 180, c: 'Load slightly' },
      { p: [194, 82], t: 10, l1: [222, 5], w1r: [50, -4], w2r: [48, -4], bf: 1, bx: 289, by: 128, d: 200, c: 'Step and throw hard from the chest' },
      { bx: 289, by: 128, hold: 120, d: 260, c: 'Ball rebounds off the wall' },
      { p: [180, 82], t: 4, l1: [198, 5], w1r: [30, -6], w2r: [28, -6], bf: 0, d: 260, c: 'Catch, reset and repeat' },
      { p: [176, 84], l1: [179, 5], w1r: [14, -16], w2r: [12, -16], d: 300 }] },
    latlunge: { view: 'front', props: [{ type: 'db', v: 1 }], f: [
      { p: [180, 82], t: 0, l1: [212, 5], l2: [148, 5], w1r: [6, -20], w2r: [-6, -20], hold: 300, d: 700, c: 'Wide stance, weight at your chest' },
      { p: [204, 48], t: 4, hold: 300, d: 700, c: 'Sit back into the right hip, left leg straight' },
      { p: [180, 82], t: 0, d: 700, c: 'Push back to the middle' },
      { p: [156, 48], t: -4, hold: 300, d: 700, c: 'Repeat to the left' }] },
    glutebridge: { vb: [70, 120, 260, 128], shadowW: 90, f: [
      { p: [190, 10], t: -90, a1: 90, e1: 90, a2: 90, e2: 90, l2: [232, 3], kb2: 1, f2: 90, h1: 130, k1: 130, f1: 130, hold: 400, d: 700, c: 'One foot flat, other leg straight, arms on the floor' },
      { p: [190, 34], t: -116, h1: 100, k1: 100, f1: 100, hold: 600, d: 900, c: 'Drive through the heel, hips up, squeeze glutes' }] },
    stepup: { props: [{ type: 'box', x: 196, w: 74, h: 42 }, { type: 'db' }], f: [
      ST(170, Object.assign({ hold: 300, d: 400, c: 'Dumbbells at your sides, box in front' }, DOWN)),
      { p: [180, 82], t: 10, l1: [222, 47], l2: [168, 5], d: 400, c: 'Whole foot on the box' },
      { p: [214, 112], t: 14, l1: [224, 47], l2: [198, 50], d: 500, c: 'Drive up through the top leg' },
      { p: [224, 126], t: 2, l1: [228, 47], h2: 85, k2: 0, f2: 90, hold: 300, d: 450, c: 'Stand tall, drive the other knee up' },
      { p: [212, 120], t: 6, l1: [226, 47], l2: [206, 60], d: 400, c: 'Step down with control' },
      { p: [190, 84], t: 2, l1: [196, 5], l2: [186, 5], d: 500, cut: 1, c: 'Switch legs' }] },
    slrdl: { props: [{ type: 'db' }], f: [
      ST(180, Object.assign({ l1: [182, 5], l2: [180, 5], hold: 300, d: 1100, c: 'Stand on one leg, slight knee bend' }, DOWN)),
      { p: [166, 82], t: 78, h2: -78, k2: -82, f2: -170, hold: 300, d: 900, c: 'Hinge forward, back leg lifts in line with your body' }] },
    pulldown: { props: [{ type: 'cable', x: 290, y: 200 }], f: [
      { p: [172, 82], t: 22, l1: [182, 5], l2: [168, 5], a1: 150, e1: 152, a2: 146, e2: 148, hold: 300, d: 900, c: 'Arms long, slight hinge, hold the band high' },
      { a1: -4, e1: 0, a2: -8, e2: -4, hold: 400, d: 900, c: 'Sweep straight arms down to your thighs' }] }
  });
  for (const k in ANIMS) {
    const A = ANIMS[k];
    A.F = build(A.f);
    let t = 0;
    A.seg = A.F.map(F => { const s = { start: t, hold: F.hold, d: F.d }; t += F.hold + F.d; return s; });
    A.total = t;
  }

  function poseAt(A, t) {
    const n = A.F.length;
    t = ((t % A.total) + A.total) % A.total;
    let i = 0; while (i < n - 1 && t >= A.seg[i + 1].start) i++;
    const s = A.seg[i], F = A.F[i], N = A.F[(i + 1) % n];
    const loc = t - s.start;
    if (loc < s.hold || s.d <= 0) return { f: F, op: 1, i };
    const u = Math.min(1, (loc - s.hold) / s.d);
    if (F.cut) return u < 0.5 ? { f: F, op: 1 - u * 2, i } : { f: N, op: u * 2 - 1, i };
    return { f: lerpFrame(F, N, ease(u), A), op: 1, i };
  }

  /* ---------- auto-framing: fit the camera to the whole movement ---------- */
  const STATICX = { line: p => [[p.x - 3, 0], [p.x + 3, 2]], box: p => [[p.x, 0], [p.x + p.w, p.h]], bench: p => [[p.x, 0], [p.x + p.w, p.h]], wall: p => [[p.x, 0], [p.x + p.w, 60]], post: p => [[p.x - 3, p.y1], [p.x + 3, p.y2]], pullbar: p => [[p.x1, 0], [p.x2, p.y + 4]], net: p => [[p.x, 150], [p.x + 16, 206]], pad: p => [[p.x - 12, 8], [p.x + 12, 20]], cable: p => [[p.x - 6, p.y - 6], [p.x + 8, p.y + 8]] };
  function fit(A) {
    if (A.fit) return A.fit;
    let x0 = 1e9, x1 = -1e9, top = 0;
    const take = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > top) top = y; };
    for (let k = 0; k < 90; k++) {
      const { f } = poseAt(A, A.total * k / 90), J = solve(f, A);
      for (const key in J) take(J[key][0], J[key][1]);
      take(J.H[0], J.H[1] + L.hr + 2);
      for (const pr of A.props || []) {
        if (pr.type === 'ball') { const WM = lerp2(J.W1, J.W2, 0.5); let c = WM; if (pr.off === 'fa') c = add(WM, unit(J.E1, J.W1), pr.r * 0.9); c = lerp2(c, [f.bx, f.by], Math.max(0, Math.min(1, f.bf))); take(c[0] - pr.r, c[1] + pr.r); take(c[0] + pr.r, c[1]); }
        if (pr.type === 'vball' && f.bv > 0.5 && f.bx < 330) { take(f.bx, f.by + 9); }
        if (pr.type === 'bar' && pr.at !== 'back') { take(J.W1[0], J.W1[1] + (pr.r || 17)); }
        if (pr.type === 'rope') { const WM = lerp2(J.W1, J.W2, 0.5), r = rad(f.r); take(WM[0] + pr.R * Math.sin(r) * 0.75, WM[1] + pr.R * Math.cos(r) * 0.75); }
      }
    }
    for (const pr of A.props || []) if (STATICX[pr.type]) { const [a, b] = STATICX[pr.type](pr); take(a[0], a[1]); take(b[0], b[1]); }
    const pad = 16, R = 360 / 252;
    const bottom = G + 12;
    let svgTop = G - top - pad, h = bottom - svgTop, w = x1 - x0 + pad * 2, cx = (x0 + x1) / 2;
    h = Math.max(h, 150);
    if (w / h < R) w = h * R; else h = w / R;
    return (A.fit = [cx - w / 2, bottom - h, w, h].map(v => +v.toFixed(1)));
  }

  /* ---------- SVG drawing ---------- */
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const X = p => p[0].toFixed(1), Y = p => (G - p[1]).toFixed(1);
  const ln = (e, p, q) => { e.setAttribute('x1', X(p)); e.setAttribute('y1', Y(p)); e.setAttribute('x2', X(q)); e.setAttribute('y2', Y(q)); };
  const at = (e, p, kx = 'cx', ky = 'cy') => { e.setAttribute(kx, X(p)); e.setAttribute(ky, Y(p)); };
  const unit = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };

  function staticProp(pr, g) {
    if (pr.type === 'box') { mk('rect', { x: pr.x, y: G - pr.h, width: pr.w, height: pr.h, rx: 4, class: 'pbox' }, g); mk('line', { x1: pr.x + 6, y1: G - pr.h + 6, x2: pr.x + pr.w - 6, y2: G - pr.h + 6, class: 'pedge' }, g); }
    if (pr.type === 'bench') { mk('rect', { x: pr.x, y: G - pr.h, width: pr.w, height: 8, rx: 3, class: 'pbox' }, g); mk('rect', { x: pr.x + 6, y: G - pr.h + 8, width: 5, height: pr.h - 8, class: 'pleg' }, g); mk('rect', { x: pr.x + pr.w - 11, y: G - pr.h + 8, width: 5, height: pr.h - 8, class: 'pleg' }, g); }
    if (pr.type === 'wall') mk('rect', { x: pr.x, y: -300, width: pr.w, height: G + 300, class: 'pwall' }, g);
    if (pr.type === 'post') mk('line', { x1: pr.x, y1: G - pr.y1, x2: pr.x, y2: G - pr.y2, class: pr.far ? 'ppost far' : 'ppost' }, g);
    if (pr.type === 'pullbar') { mk('line', { x1: pr.x1, y1: G - pr.y, x2: pr.x2, y2: G - pr.y, class: 'pbar' }, g); mk('line', { x1: pr.x1, y1: G - pr.y, x2: pr.x1, y2: G, class: 'ppost far' }, g); mk('line', { x1: pr.x2, y1: G - pr.y, x2: pr.x2, y2: G, class: 'ppost far' }, g); }
    if (pr.type === 'net') { mk('line', { x1: pr.x + 14, y1: G, x2: pr.x + 14, y2: G - 206, class: 'ppost' }, g); mk('rect', { x: pr.x, y: G - 200, width: 12, height: 46, class: 'pnet' }, g); mk('line', { x1: pr.x, y1: G - 200, x2: pr.x + 12, y2: G - 200, class: 'pnettop' }, g); }
    if (pr.type === 'line') mk('rect', { x: pr.x - 3, y: G - 1, width: 6, height: 5, rx: 1, class: 'pline' }, g);
    if (pr.type === 'pad') mk('rect', { x: pr.x - 12, y: G - 20, width: 24, height: 12, rx: 5, class: 'ppad' }, g);
    if (pr.type === 'cable') { if (!pr.short) mk('line', { x1: pr.x + 6, y1: G, x2: pr.x + 6, y2: G - pr.y - 8, class: 'ppost' }, g); else mk('line', { x1: pr.x + 6, y1: G, x2: pr.x + 6, y2: G - pr.y - 8, class: 'ppost far' }, g); mk('circle', { cx: pr.x, cy: G - pr.y, r: 5, class: 'ppulley' }, g); }
  }

  function dynProp(pr, g) {
    const o = { pr };
    if (pr.type === 'bar') { o.plate = mk('circle', { r: pr.r || 17, class: 'pplate' }, g); o.hub = mk('circle', { r: 4, class: 'phub' }, g); }
    if (pr.type === 'trap') { o.frame = mk('line', { class: 'ptrap' }, g); o.plate = mk('circle', { r: 16, class: 'pplate' }, g); o.hub = mk('circle', { r: 4, class: 'phub' }, g); }
    if (pr.type === 'db') { o.d1 = mk('rect', { width: 16, height: 9, rx: 3, class: 'pdb' }, g); o.d2 = mk('rect', { width: 16, height: 9, rx: 3, class: 'pdb far' }, g); if (pr.one) o.d2.style.display = 'none'; }
    if (pr.type === 'kb') { o.h = mk('circle', { r: 6, class: 'pkbh' }, g); o.b = mk('circle', { r: 10, class: 'pkb' }, g); }
    if (pr.type === 'ball') o.b = mk('circle', { r: pr.r, class: 'pball' }, g);
    if (pr.type === 'vball') { o.b = mk('circle', { r: 8, class: 'pvb' }, g); o.s = mk('path', { class: 'pvbs', d: '' }, g); }
    if (pr.type === 'band' || pr.type === 'cable') o.l = mk('line', { class: 'pband' }, g);
    if (pr.type === 'rope') o.l = mk('path', { class: 'prope' }, g);
    return o;
  }

  function updProp(o, J, f) {
    const pr = o.pr, WM = lerp2(J.W1, J.W2, 0.5);
    if (pr.type === 'bar') { const c = pr.at === 'back' ? add(J.S, unit(J.S, J.P), 6) : J.W1; at(o.plate, c); at(o.hub, c); }
    if (pr.type === 'trap') { at(o.plate, J.W1); at(o.hub, J.W1); ln(o.frame, add(J.W1, [-26, 0]), add(J.W1, [26, 0])); }
    if (pr.type === 'db') { o.d1.setAttribute('x', (J.W1[0] - 8).toFixed(1)); o.d1.setAttribute('y', (G - J.W1[1] - 4.5).toFixed(1)); o.d2.setAttribute('x', (J.W2[0] - 8).toFixed(1)); o.d2.setAttribute('y', (G - J.W2[1] - 4.5).toFixed(1)); }
    if (pr.type === 'kb') { const u = unit(J.E1, J.W1); at(o.h, add(J.W1, u, 4)); at(o.b, add(J.W1, u, 13)); }
    if (pr.type === 'ball') {
      let c = WM;
      if (pr.off === 'fa') c = add(WM, unit(J.E1, J.W1), pr.r * 0.9);
      c = lerp2(c, [f.bx, f.by], Math.max(0, Math.min(1, f.bf)));
      at(o.b, c);
    }
    if (pr.type === 'vball') {
      const c = [f.bx, f.by]; at(o.b, c);
      o.b.style.opacity = o.s.style.opacity = Math.max(0, Math.min(1, f.bv));
      o.s.setAttribute('d', `M${(c[0] - 8).toFixed(1)} ${(G - c[1]).toFixed(1)} Q${c[0].toFixed(1)} ${(G - c[1] - 5).toFixed(1)} ${(c[0] + 8).toFixed(1)} ${(G - c[1]).toFixed(1)} M${c[0].toFixed(1)} ${(G - c[1] - 8).toFixed(1)} Q${(c[0] + 4).toFixed(1)} ${(G - c[1]).toFixed(1)} ${c[0].toFixed(1)} ${(G - c[1] + 8).toFixed(1)}`);
    }
    if (pr.type === 'band') {
      const pa = typeof pr.a === 'string' ? (pr.a === 'WM' ? WM : J[pr.a]) : pr.a;
      const pb = pr.b === 'WM' ? WM : J[pr.b];
      ln(o.l, pa, pb);
    }
    if (pr.type === 'cable') ln(o.l, [pr.x, pr.y], pr.a ? J[pr.a] : WM);
    if (pr.type === 'rope') {
      const c = WM, r = rad(f.r), v = [Math.sin(r), Math.cos(r)], n = [v[1], -v[0]];
      const F = add(c, v, pr.R), m = add(c, v, pr.R * 0.62), c1 = add(m, n, 16), c2 = add(m, n, -16);
      o.l.setAttribute('d', `M${X(J.W1)} ${Y(J.W1)} Q${X(c1)} ${Y(c1)} ${X(F)} ${Y(F)} Q${X(c2)} ${Y(c2)} ${X(J.W2)} ${Y(J.W2)}`);
    }
  }

  /* ---------- player ---------- */
  const players = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.target._p) e.target._p.vis = e.isIntersecting; }, { rootMargin: '60px' }) : null;
  let last = 0;
  function loop(ts) {
    const dt = last ? Math.min(64, ts - last) : 16; last = ts;
    for (const p of players) {
      if (!p.el.isConnected) continue;
      if (p.playing && (p.vis || !io)) { p.t += dt * p.speed; p.draw(); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>'
  };

  class Player {
    constructor(id, opt = {}) {
      this.id = id; this.A = ANIMS[id]; this.opt = opt;
      this.t = 0; this.speed = 1; this.vis = false; this.playing = !RM || !!opt.force;
      const el = this.el = document.createElement('div');
      el.className = 'anim' + (opt.mini ? ' mini' : '') + (opt.cls ? ' ' + opt.cls : '');
      el._p = this;
      const vb = fit(this.A);
      const svg = this.svg = mk('svg', { viewBox: vb.join(' '), role: 'img', 'aria-label': (opt.label || id) + ' demonstration, animated' });
      el.appendChild(svg);
      mk('rect', { x: -300, y: G, width: 960, height: 60, class: 'floor' }, svg);
      mk('line', { x1: -300, y1: G, x2: 660, y2: G, class: 'gline' }, svg);
      const back = mk('g', {}, svg);
      (this.A.props || []).forEach(pr => staticProp(pr, back));
      this.shadow = mk('ellipse', { class: 'shadow', rx: 26, ry: 3.5 }, svg);
      const fig = this.fig = mk('g', { class: 'fig' + (this.A.view === 'front' ? ' front' : '') }, svg);
      this.behind = mk('g', {}, fig);
      const far = mk('g', { class: 'farg' }, fig);
      const B = this.B = {};
      B.ua2 = mk('line', { class: 'limb sk far w8' }, far); B.fa2 = mk('line', { class: 'limb sk far w7' }, far); B.hn2 = mk('circle', { r: 3.6, class: 'hand far' }, far);
      B.th2 = mk('line', { class: 'limb sk far w11' }, far); B.sh2 = mk('line', { class: 'limb sk far w9' }, far); B.ft2 = mk('line', { class: 'limb shoe far w6' }, far);
      B.to = mk('line', { class: 'limb jy w17' }, fig);
      B.pel = mk('circle', { r: 10, class: 'pel' }, fig);
      B.nk = mk('line', { class: 'limb sk w6' }, fig);
      B.hd = mk('circle', { r: L.hr, class: 'head' }, fig);
      this.mid = mk('g', {}, fig);
      const near = mk('g', {}, fig);
      B.th1 = mk('line', { class: 'limb sk w11' }, near); B.sh1 = mk('line', { class: 'limb sk w9' }, near); B.ft1 = mk('line', { class: 'limb shoe w6' }, near);
      this.front = mk('g', {}, fig);
      B.ua1 = mk('line', { class: 'limb sk w8' }, near); B.fa1 = mk('line', { class: 'limb sk w7' }, near); B.hn1 = mk('circle', { r: 3.6, class: 'hand' }, near);
      this.dyn = (this.A.props || []).filter(pr => !['box', 'bench', 'wall', 'post', 'pullbar', 'net', 'pad', 'line'].includes(pr.type) && !(pr.type === 'cable' && false)).map(pr => dynProp(pr, pr.type === 'vball' ? svg : (pr.at === 'back' ? this.behind : this.mid)));
      if (!opt.mini) {
        const cap = this.cap = document.createElement('div'); cap.className = 'anim-cap'; cap.setAttribute('aria-live', 'off'); el.appendChild(cap);
      }
      if (opt.controls) {
        const c = document.createElement('div'); c.className = 'anim-ctl';
        c.innerHTML = `<button type="button" class="ic" data-act="pp" aria-label="Pause demonstration">${this.playing ? ICON.pause : ICON.play}</button><button type="button" class="ic" data-act="re" aria-label="Replay from the start">${ICON.replay}</button><div class="spd" role="group" aria-label="Playback speed"><button type="button" data-s="0.5">0.5×</button><button type="button" data-s="1" class="on">1×</button></div>`;
        c.addEventListener('click', e => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.act === 'pp') this.toggle();
          if (b.dataset.act === 're') this.restart();
          if (b.dataset.s) { this.speed = +b.dataset.s; c.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); }
        });
        this.ctl = c; el.appendChild(c);
      }
      if (!opt.controls && RM) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'anim-rm'; b.innerHTML = ICON.play + '<span>Play demo</span>';
        b.addEventListener('click', e => { e.stopPropagation(); this.toggle(); b.remove(); });
        el.appendChild(b);
      }
      if (io) io.observe(el);
      players.add(this);
      this.draw();
    }
    toggle() { this.playing = !this.playing; this.syncBtn(); }
    play() { this.playing = true; this.syncBtn(); }
    pause() { this.playing = false; this.syncBtn(); }
    restart() { this.t = 0; this.playing = true; this.syncBtn(); this.draw(); }
    syncBtn() { if (!this.ctl) return; const b = this.ctl.querySelector('[data-act=pp]'); b.innerHTML = this.playing ? ICON.pause : ICON.play; b.setAttribute('aria-label', this.playing ? 'Pause demonstration' : 'Play demonstration'); }
    destroy() { players.delete(this); if (io) io.unobserve(this.el); }
    draw() {
      const { f, op, i } = poseAt(this.A, this.t);
      const J = solve(f, this.A), B = this.B;
      this.fig.style.opacity = op;
      ln(B.ua1, J.S1, J.E1); ln(B.fa1, J.E1, J.W1); at(B.hn1, J.W1);
      ln(B.ua2, J.S2, J.E2); ln(B.fa2, J.E2, J.W2); at(B.hn2, J.W2);
      ln(B.th1, J.P1, J.K1); ln(B.sh1, J.K1, J.A1); ln(B.ft1, J.A1, J.T1);
      ln(B.th2, J.P2, J.K2); ln(B.sh2, J.K2, J.A2); ln(B.ft2, J.A2, J.T2);
      const tv = unit(J.P, J.S);
      ln(B.to, add(J.P, tv, 4), add(J.S, tv, -3)); at(B.pel, J.P); ln(B.nk, J.S, add(J.S, unit(J.S, J.H), 6)); at(B.hd, J.H);
      for (const o of this.dyn) { updProp(o, J, f); }
      const lowY = Math.min(J.A1[1], J.A2[1]) - (f.g || 0) - 5;
      const s = Math.max(0.35, Math.min(1, 1 - lowY / 110));
      const sx = this.A.view === 'front' ? J.P[0] : (J.A1[0] + J.A2[0] + J.P[0]) / 3;
      this.shadow.setAttribute('cx', sx.toFixed(1)); this.shadow.setAttribute('cy', (G - (f.g || 0)).toFixed(1));
      this.shadow.setAttribute('rx', ((this.A.shadowW || 28) * s).toFixed(1)); this.shadow.style.opacity = (0.55 * s * op).toFixed(2);
      if (this.cap) {
        const c = f.c || this.A.F[i].c || '';
        if (c !== this._c) { this._c = c; this.cap.textContent = c; }
      }
    }
  }

  window.VPAnim = { Player, ANIMS, RM };
})();
