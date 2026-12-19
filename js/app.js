/* VERTICAL PRO — app */
{
  const { Player } = VPAnim;
  const { EX } = VPData;
  /* the active program: the built-in volleyball plan or a generated plan */
  const VPDAYS = VPData.DAYS.map((d, k) => Object.assign({}, d, { sh: ['Lower', 'Upper', 'Speed', 'Power'][k] }));
  const BUILTIN = { id: 'vp', name: 'Volleyball Explosiveness', sports: ['Volleyball'], builtin: true, days: VPDAYS, warmup: VPData.WARMUP, phases: VPData.PHASES };
  let P = BUILTIN, DAYS = VPDAYS, WARMUP = VPData.WARMUP, PHASES = VPData.PHASES;
  const ND = () => DAYS.length, DIDX = () => DAYS.map((_, d) => d);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
  const fmt = (d, o) => d.toLocaleDateString(undefined, o);
  const dayDiff = (a, b) => Math.round((b - a) / 864e5);
  const ICO = {
    chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------------- state ---------------- */
  const KEY = 'vpro.v1';
  const def = () => ({ v: 1, name: '', start: ymd(mondayOf(today())), d4def: 'fri', d4: {}, choice: { squat: 'backsquat', power: 'kbswing' }, ss: true, auto: true, sound: true, done: {}, sets: {}, exDone: {}, notes: {}, tests: [], wu: {}, active: null, prof: { bw: 0, lvl: 0, lifts: {} }, used: {}, plan: 'vp', plans: {}, store: {}, ath: null, onboarded: false, updated: 0 });
  const fix = s => { s.prof = Object.assign({ bw: 0, lvl: 0, lifts: {} }, s.prof || {}); s.prof.lifts = s.prof.lifts || {}; s.used = s.used || {}; s.plans = s.plans || {}; s.store = s.store || {}; if (!s.plan || (s.plan !== 'vp' && !s.plans[s.plan])) s.plan = 'vp'; return s; };
  function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1) return fix(Object.assign(def(), j)); } catch (e) { } return def(); }
  let S = load();
  function persist() { S.updated = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } pushRemote(); }
  function commit() { persist(); refresh(); }

  /* ---------------- programs ---------------- */
  const PKEYS = ['done', 'sets', 'exDone', 'notes', 'used', 'wu', 'active', 'start', 'd4', 'd4def', 'choice', 'ss'];
  const freshProg = start => ({ done: {}, sets: {}, exDone: {}, notes: {}, used: {}, wu: {}, active: null, start: start || ymd(mondayOf(today())), d4: {}, d4def: 'fri', choice: { squat: 'backsquat', power: 'kbswing' }, ss: true });
  function applyPlan() {
    P = S.plan !== 'vp' && S.plans[S.plan] ? S.plans[S.plan] : BUILTIN;
    DAYS = P.days; WARMUP = P.warmup || VPData.WARMUP; PHASES = P.phases || VPData.PHASES;
    if (typeof buildLib === 'function') buildLib();
  }
  function switchPlan(id, start) {
    if (id !== 'vp' && !S.plans[id]) return;
    if (id !== S.plan) {
      const cur = {}; PKEYS.forEach(k => { cur[k] = S[k]; });
      S.store[S.plan] = JSON.parse(JSON.stringify(cur));
      const st = S.store[id]; delete S.store[id];
      Object.assign(S, freshProg(), st || {});
      S.plan = id;
    }
    if (start) S.start = start;
    applyPlan(); calInit(); pickW = null; libF = 'all';
    commit();
  }
  function deletePlan(id) {
    if (id === 'vp' || !S.plans[id]) return;
    if (S.plan === id) switchPlan('vp');
    delete S.plans[id]; delete S.store[id]; commit();
  }
  const hasEq = (...k) => !P.eq || P.eq.includes('gym') || k.some(x => P.eq.includes(x));
  const heroAnim = () => { if (P.builtin) return 'approach'; const all = DAYS.flatMap(d => d.items.map(i => i.id)).filter(id => EX[id]); return all.find(id => ['jump', 'power', 'speed'].includes(EX[id].cat)) || all[0] || 'approach'; };
  applyPlan();

  /* account sync: through Claude when opened from the Claude link, otherwise through
     the optional Supabase account (js/config.js). Newest change wins. */
  let rdoc = null, rtimer = 0, rbusy = Promise.resolve();
  const inClaudeFrame = !!(window.claude && typeof claude.use === 'function');
  const cloudOn = !inClaudeFrame && !!(window.VPCloud && VPCloud.configured);
  /* mode: checking | account | local; via: claude | cloud */
  const SYNC = { mode: inClaudeFrame || cloudOn ? 'checking' : 'local', via: inClaudeFrame ? 'claude' : 'cloud', status: 'idle', at: 0, user: null, choice: null };
  function syncLine() {
    const acct = SYNC.via === 'claude' ? 'your Claude account' : 'your VERTICAL PRO account';
    if (SYNC.mode === 'checking') return { cls: 'wait', t: 'Checking your account…', s: 'Progress is saved on this device.' };
    if (SYNC.choice) return { cls: 'local', t: 'Choose which progress to keep', s: 'This device and your account both have progress. Pick one below.' };
    if (SYNC.mode === 'local') return { cls: 'local', t: 'Saved on this device only', s: inClaudeFrame ? 'Sign in to Claude to sync across devices, or keep a backup below.' : cloudOn ? 'Log in or create a free account below to sync your progress across devices.' : 'Your progress lives in this phone\u2019s browser. Copy a backup code now and then, and use it to move to a new phone.' };
    if (SYNC.status === 'saving') return { cls: 'wait', t: 'Saving to ' + acct + '…', s: 'Your progress follows you to any device.' };
    if (SYNC.status === 'error') return { cls: 'err', t: 'Couldn\u2019t reach your account', s: 'Your progress is still saved on this device. It will sync the next time you make a change while online.' };
    const who = SYNC.via === 'cloud' && SYNC.user ? 'Signed in as ' + SYNC.user.email : 'Signed in';
    return { cls: 'ok', t: who + ' · progress synced', s: (SYNC.at ? 'Last synced at ' + new Date(SYNC.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '. ' : '') + (SYNC.via === 'claude' ? 'Open the same link on any device while signed in to Claude to pick up where you left off.' : 'Log in with the same email on any device to pick up where you left off.') };
  }
  function paintSync() {
    const L = syncLine();
    document.querySelectorAll('[data-sync]').forEach(el => { el.className = 'sync-st ' + L.cls; el.querySelector('b').textContent = L.t; const sm = el.querySelector('small'); if (sm) sm.textContent = L.s; });
    const n = $('#sync-note'); if (n) n.textContent = SYNC.mode === 'account' ? ' and synced to ' + (SYNC.via === 'claude' ? 'your Claude account' : 'your account') : '';
  }
  function pushRemote(now) {
    if (!rdoc) return; clearTimeout(rtimer);
    SYNC.status = 'saving'; paintSync();
    rtimer = setTimeout(() => { const snap = JSON.parse(JSON.stringify(S)); rbusy = rbusy.then(() => rdoc.set(snap)).then(() => { SYNC.status = 'saved'; SYNC.at = Date.now(); paintSync(); }).catch(() => { SYNC.status = 'error'; paintSync(); }); }, now ? 0 : 900);
  }
  function takeRemote(j) {
    S = fix(Object.assign(def(), j)); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
    if (typeof refresh === 'function') { try { applyPlan(); calInit(); } catch (e) { } refresh(); }
  }
  const hasProgress = st => !!st && (Object.keys(st.done || {}).length > 0 || Object.keys(st.plans || {}).length > 0 || (st.tests || []).length > 0 || Object.values(st.store || {}).some(x => x && Object.keys(x.done || {}).length));
  (async () => {
    if (!inClaudeFrame) return;
    try {
      const db = await claude.use('db'), user = await claude.use('user');
      if (!db || !user) { SYNC.mode = 'local'; paintSync(); return; }
      const id = await user.id(); if (!id) { SYNC.mode = 'local'; paintSync(); return; }
      const doc = db.doc('data/users/' + id + '/state');
      const snap = await doc.get();
      rdoc = { set: st => doc.set({ json: JSON.stringify(st), updated: st.updated }) };
      if (snap.exists) {
        let j = null; try { j = JSON.parse(snap.data().json || 'null'); } catch (e) { }
        if (j && j.v === 1 && (j.updated || 0) > (S.updated || 0)) takeRemote(j);
        else if ((S.updated || 0) > ((j && j.updated) || 0)) pushRemote();
      } else if (!(snap.metadata && snap.metadata.fromCache) && S.updated) pushRemote();
      SYNC.mode = 'account'; if (SYNC.status === 'idle') { SYNC.status = 'saved'; SYNC.at = Date.now(); } paintSync();
    } catch (e) { rdoc = null; SYNC.mode = 'local'; paintSync(); }
  })();
  /* Supabase account (hosted copy) */
  const CLOUD_LINK = 'vpro.cloud';
  async function cloudLink(user) {
    SYNC.user = user; SYNC.mode = 'checking'; paintSync();
    let remote;
    try { remote = await VPCloud.load(user.id); } catch (e) { SYNC.mode = 'account'; SYNC.status = 'error'; rdoc = null; paintSync(); return; }
    let linked = ''; try { linked = localStorage.getItem(CLOUD_LINK) || ''; } catch (e) { }
    const rj = remote && remote.data && remote.data.v === 1 ? remote.data : null;
    rdoc = null;
    if (rj && linked !== user.id && hasProgress(S) && hasProgress(rj)) {
      // first sign-in on a device that already has its own progress: let the athlete choose
      SYNC.choice = { remote: rj, rDone: workoutsDone(rj), lDone: workoutsDone(S), rWhen: remote.updated };
      SYNC.mode = 'local'; paintSync(); if (view === 'dashboard') renderDash(); return;
    }
    finishLink(user, rj && (linked !== user.id ? !hasProgress(S) || (rj.updated || 0) > (S.updated || 0) : (rj.updated || 0) > (S.updated || 0)) ? rj : null, !rj || (S.updated || 0) > (rj.updated || 0));
  }
  function finishLink(user, take, push) {
    SYNC.choice = null;
    try { localStorage.setItem(CLOUD_LINK, user.id); } catch (e) { }
    rdoc = { set: st => VPCloud.save(user.id, st) };
    SYNC.mode = 'account'; SYNC.status = 'saved'; SYNC.at = Date.now();
    if (take) takeRemote(take); else if (push) { if (!S.updated) S.updated = Date.now(); pushRemote(true); }
    paintSync(); if (view === 'dashboard') renderDash();
  }
  if (cloudOn) {
    VPCloud.onAuth((ev, user) => {
      if (ev === 'PASSWORD_RECOVERY') { acct.mode = 'newpw'; acct.err = ''; if (view === 'dashboard') renderDash(); return; }
      if (ev === 'SIGNED_OUT') { rdoc = null; SYNC.user = null; SYNC.mode = 'local'; SYNC.choice = null; paintSync(); if (view === 'dashboard') renderDash(); }
    });
    const toLocal = () => { SYNC.mode = 'local'; paintSync(); if (view === 'dashboard') renderDash(); };
    VPCloud.init().then(u => { if (u) cloudLink(u); else toLocal(); }).catch(toLocal);
    // pick up changes made on another device when the app comes back to the front
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState !== 'visible' || SYNC.mode !== 'account' || !SYNC.user || SYNC.status === 'saving') return;
      try { const r = await VPCloud.load(SYNC.user.id); if (r && r.data && r.data.v === 1 && (r.data.updated || 0) > (S.updated || 0)) { takeRemote(r.data); toast('Synced changes from your other device'); } } catch (e) { }
    });
  }

  /* ---------------- program ---------------- */
  const startD = () => parse(S.start);
  const d4Of = w => S.d4[w] || S.d4def;
  const OFFS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
  const offs = w => P.builtin ? [0, 1, 3, d4Of(w) === 'sat' ? 5 : 4] : (OFFS[ND()] || OFFS[4]);
  const wid = (w, d) => `w${w}d${d + 1}`;
  const pid = id => { const m = /^w(\d+)d(\d+)$/.exec(id); return m ? { w: +m[1], d: +m[2] - 1 } : null; };
  const wDate = (w, d) => addDays(startD(), (w - 1) * 7 + offs(w)[d]);
  const weekStart = w => addDays(startD(), (w - 1) * 7);
  function allW() { const a = []; for (let w = 1; w <= 7; w++) for (let d = 0; d < ND(); d++) a.push({ w, d, id: wid(w, d), date: wDate(w, d) }); return a; }
  const phase = w => PHASES.find(p => p.weeks.includes(w)) || PHASES[0];
  const isDone = id => !!S.done[id];
  /* Streak: each scheduled workout completed by the end of the day after it is
     scheduled adds 1 (one day late is fine). One missed workout is forgiven;
     two misses in a row reset the streak to 0. */
  function streak() {
    const now = today(), list = allW().slice().sort((a, b) => a.date - b.date);
    let cur = 0, best = 0, miss = 0, today_ = null, late = null, next = null;
    const log = [];
    for (const x of list) {
      const dn = S.done[x.id], ok = !!dn && dn.at < addDays(x.date, 2).getTime();
      if (ok) { cur++; miss = 0; best = Math.max(best, cur); log.push({ x, s: 'done' }); continue; }
      if (x.date > now) { if (!next) next = x; log.push({ x, s: 'up' }); continue; }
      if (+x.date === +now) { today_ = x; log.push({ x, s: 'today' }); continue; }
      if (+addDays(x.date, 1) === +now) { late = x; log.push({ x, s: 'late' }); continue; }
      miss++; log.push({ x, s: 'miss', lost: miss >= 2 && cur > 0 }); if (miss >= 2) cur = 0;
    }
    return { cur, best, miss, today: today_, late, next: late || today_ || next, log };
  }
  function streakMsg(k) {
    const when = x => +x.date === +today() ? 'today' : fmt(x.date, { weekday: 'long' });
    const day = x => +x.date === +today() ? "today's" : fmt(x.date, { weekday: 'long' }) + "'s";
    if (k.late) return `You can still finish yesterday's workout today and keep your streak${k.today ? ', plus today\u2019s' : ''}.`;
    if (!k.log.some(l => l.s !== 'up')) return k.next ? `Your streak starts with your first workout ${when(k.next)}.` : '';
    if (k.miss === 1 && k.cur > 0) return k.next ? `You missed your last workout. Finish ${day(k.next)} workout or your streak resets.` : 'You missed your last workout.';
    if (k.miss >= 2) return k.next ? `Streak reset after two missed workouts. Start a new one ${when(k.next)}.` : 'Streak reset after two missed workouts.';
    if (k.today) return `Finish today's workout to make it ${k.cur + 1}.`;
    return k.next ? `Next workout ${when(k.next)}. Keep it going.` : 'Every workout in this plan is done.';
  }
  function streakToast() { const k = streak(); return k.cur > 1 ? `Workout complete. Streak: ${k.cur} workouts!` : 'Workout complete. Nice work!'; }
  function weekNow() {
    const diff = dayDiff(startD(), today());
    const raw = Math.floor(diff / 7) + 1;
    return { w: Math.max(1, Math.min(7, raw)), before: diff < 0, after: raw > 7, diff };
  }
  function items(w, d) {
    const list = DAYS[d].items.map((it, i) => {
      const id = it.choice ? S.choice[it.choice] : it.id;
      return { i, id, sets: w === 7 ? Math.ceil(it.sets / 2) : it.sets, base: it.sets, reps: typeof it.reps === 'object' ? it.reps[id] : it.reps, rest: it.rest, ss: S.ss ? it.ss : null, choice: it.choice, opts: it.opts, main: it.main, note: it.note || '' };
    });
    list.forEach(x => {
      if (!x.ss) return;
      const g = list.filter(y => y.ss === x.ss);
      x.ssIdx = g.indexOf(x); x.ssN = g.length; x.ssNext = g[x.ssIdx + 1] || null; x.ssRest = Math.max(...g.map(y => y.rest));
    });
    return list;
  }
  const secTxt = s => s === 120 ? '2 min' : s + ' sec';
  const restTxt = x => x.ss ? (x.ssNext ? 'None. Go straight to the next exercise' : secTxt(x.ssRest) + ' after the pair') : secTxt(x.rest);
  const restShort = x => x.ss ? (x.ssNext ? 'None' : secTxt(x.ssRest)) : secTxt(x.rest);
  const restFor = x => x.ss ? (x.ssNext ? 0 : x.ssRest) : x.rest;
  const setsOf = (id, i, n) => { const a = ((S.sets[id] || {})[i]) || []; return Array.from({ length: n }, (_, k) => !!a[k]); };
  const exIsDone = (id, x) => !!((S.exDone[id] || {})[x.i]) || setsOf(id, x.i, x.sets).every(Boolean);
  const exCount = id => { const p = pid(id); return items(p.w, p.d).filter(x => exIsDone(id, x)).length; };
  function nextW() { const t = today(), l = allW(); return l.find(x => !isDone(x.id) && x.date >= t) || l.find(x => !isDone(x.id)) || null; }
  function rxFor(exId) {
    const wu = WARMUP.find(x => x.id === exId);
    if (wu) return { where: 'Warm-up', dose: wu.dose || 'Easy, controlled reps' };
    const w = weekNow().w;
    for (let d = 0; d < ND(); d++) {
      const x = items(w, d).find(y => y.id === exId || (y.opts && y.opts.some(o => o[0] === exId)));
      if (x) { const it = DAYS[d].items[x.i]; return { where: 'Day ' + (d + 1), sets: x.sets, reps: typeof it.reps === 'object' ? it.reps[exId] : x.reps, rest: restShort(x), x, d }; }
    }
    return {};
  }
  const tests = () => S.tests.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at);

  /* ---------------- weight guide ---------------- */
  const LIFTS = {
    backsquat: { n: 'Back Squat', base: .70, caps: [.75, .80, .84, .87], inc: 10, bw: [.75, 1.1, 1.5], min: 45 },
    trapbar: { n: 'Trap-Bar Deadlift', base: .70, caps: [.75, .80, .84, .87], inc: 10, bw: [1, 1.4, 1.8], min: 55 },
    rdl: { n: 'Romanian Deadlift', base: .60, caps: [.65, .69, .73, .76], inc: 10, bw: [.6, .9, 1.2], min: 45 },
    pushpress: { n: 'Push Press', base: .68, caps: [.72, .76, .80, .84], inc: 5, bw: [.4, .6, .8], min: 45 },
    hangclean: { n: 'Hang Power Clean', base: .65, caps: [.70, .74, .78, .82], inc: 5, bw: [.4, .6, .85], min: 45 }
  };
  const LVL = ['New to lifting', 'Some experience', 'Experienced'];
  const KBS = [18, 26, 35, 44, 53, 62, 70, 80];
  const r5 = v => Math.round(v / 5) * 5;
  const bwNow = () => S.prof.bw || (tests().filter(t => t.bw > 0).slice(-1)[0] || {}).bw || 0;
  const e1rm = id => { const l = S.prof.lifts[id]; return l && l.w > 0 && l.r > 0 ? l.w * (1 + Math.min(l.r, 12) / 30) : 0; };
  const usedOf = (wd, i) => ((S.used[wd] || {})[i]) || null;
  function lastUsed(id, w) {
    for (let k = w - 1; k >= 1; k--) for (let d = 0; d < ND(); d++) {
      const wd = wid(k, d), u = S.used[wd] || {};
      for (const i in u) if (u[i] && u[i].id === id && u[i].lb > 0) {
        const it = DAYS[d].items[+i]; if (!it) continue; const n = k === 7 ? Math.ceil(it.sets / 2) : it.sets;
        return { lb: u[i].lb, w: k, full: setsOf(wd, +i, n).every(Boolean) || !!((S.exDone[wd] || {})[i]) };
      }
    }
    return null;
  }
  /* returns { v: short value, sub: what it is, note: how it was worked out, log: show a "weight used" box, unit } */
  function weightFor(id, w) {
    const L = LIFTS[id], bw = bwNow(), lv = S.prof.lvl || 0, lu = lastUsed(id, w);
    const steps = w <= 2 ? 0 : w === 7 ? 3 : Math.min(w - 2, 4);
    if (L) {
      const max = e1rm(id) || (bw ? bw * L.bw[lv] : 0), fromBw = !e1rm(id);
      const cap = max ? r5(max * (steps ? L.caps[steps - 1] : L.base)) : Infinity;
      if (lu) {
        let lb = lu.lb, how = `You logged ${lu.lb} lb in Week ${lu.w}`;
        if (w >= 3 && w <= 6 && lu.full && lu.w < w) { lb = lu.lb + L.inc; how += `, so add ${L.inc} lb`; }
        else if (w === 7 && lu.w === 6) { lb = lu.lb - L.inc; how += '. Deload: drop back to your Week 5 weight'; }
        else if (w >= 3 && w <= 6) how += '. Repeat it until every set is solid';
        return { v: lb + ' lb', sub: 'total, including the bar', note: how + '.', log: 1, unit: 'total' };
      }
      if (!max) return { v: 'Moderate', sub: 'leave 2–3 reps in the tank', note: 'Add your bodyweight or a recent best set in the Strength profile to get a number.', log: 1, unit: 'total' };
      const lb = Math.max(L.min, Math.min(r5(max * L.base) + steps * L.inc, cap));
      return { v: lb + ' lb', sub: 'total, including the bar', note: fromBw ? `Starting estimate from your bodyweight (${LVL[lv].toLowerCase()}). Every rep should look fast and clean, so adjust after Week 1.` : `About ${Math.round(lb / max * 100)}% of your estimated ${r5(max)} lb max.`, log: 1, unit: 'total' };
    }
    if ((id === 'bss' || id === 'jumpsquat') && !hasEq('db', 'kb')) return { v: 'Bodyweight', sub: 'no equipment needed', note: id === 'bss' ? 'Use a chair or couch for the back foot.' : 'Focus on jumping as fast as you can.', log: 0 };
    if (id === 'bss') {
      let lb = 0, how = '';
      if (lu) { lb = lu.lb; how = `You logged ${lu.lb} lb in Week ${lu.w}`; if (w >= 3 && w <= 6 && lu.full) { lb += 5; how += ', so add 5 lb'; } }
      else if (bw) { lb = Math.max(5, r5(bw * [.08, .12, .16][lv])) + (w === 6 ? 10 : w >= 3 ? 5 : 0); how = 'Starting estimate from your bodyweight'; }
      return lb ? { v: lb + ' lb', sub: 'dumbbell in each hand', note: how + '. Bodyweight only is fine while you learn the balance.', log: 1, unit: 'per hand' }
        : { v: 'Light', sub: 'dumbbells, or bodyweight', note: 'Add your bodyweight in the Strength profile to get a number.', log: 1, unit: 'per hand' };
    }
    if (id === 'jumpsquat') return bw ? { v: `${Math.max(5, r5(bw * .10))}–${Math.max(5, r5(bw * .15))} lb`, sub: 'dumbbell in each hand', note: '20–30% of your bodyweight in total. If the jump slows down, go lighter.', log: 1, unit: 'per hand' }
      : { v: 'Light', sub: 'dumbbells', note: '20–30% of your bodyweight in total. Speed beats load.', log: 1, unit: 'per hand' };
    if (id === 'kbswing') {
      let kb = bw ? KBS.reduce((p, c) => Math.abs(c - bw * [.2, .25, .3][lv]) < Math.abs(p - bw * [.2, .25, .3][lv]) ? c : p) : 0, how = 'Starting estimate from your bodyweight';
      if (lu) { kb = lu.lb; how = `You logged ${lu.lb} lb in Week ${lu.w}`; if (w >= 3 && w <= 6 && lu.full) { const nx = KBS.find(k => k > lu.lb); if (nx) { kb = nx; how += ', so try the next bell up'; } } }
      return kb ? { v: kb + ' lb', sub: 'kettlebell', note: how + '. Move up a bell when all 10 reps snap.', log: 1, unit: 'kettlebell' } : { v: '26–53 lb', sub: 'kettlebell', note: 'Common starting bells. Add your bodyweight in the Strength profile for a specific one.', log: 1, unit: 'kettlebell' };
    }
    const DBG = { gobletsquat: [[.15, .22, .3], 'one dumbbell or kettlebell', 'total', ['db', 'kb']], dbbench: [[.12, .18, .25], 'dumbbell in each hand', 'per hand', ['db']], dbrow: [[.12, .18, .25], 'one dumbbell', 'per hand', ['db', 'kb']], stepup: [[.05, .08, .12], 'dumbbell in each hand', 'per hand', ['db']], slrdl: [[.06, .1, .15], 'dumbbell in each hand', 'per hand', ['db', 'kb']], latlunge: [[.05, .08, .12], 'one weight at your chest', 'total', ['db', 'kb']] }[id];
    if (DBG) {
      if (!hasEq(...DBG[3])) return { v: 'Bodyweight', sub: 'no equipment needed', note: 'Slow the lowering to 3 seconds or add reps to make it harder.', log: 0 };
      let lb = bw ? Math.max(5, r5(bw * DBG[0][lv])) + (w === 6 ? 10 : w >= 3 ? 5 : 0) : 0, how = 'Starting estimate from your bodyweight';
      if (lu) { lb = lu.lb; how = `You logged ${lu.lb} lb in Week ${lu.w}`; if (w >= 3 && w <= 6 && lu.full && lu.w < w) { lb += 5; how += ', so add 5 lb'; } else if (w === 7) { lb = Math.max(5, lb - 5); how += '. Deload: a little lighter'; } }
      return lb ? { v: lb + ' lb', sub: DBG[1], note: how + '. Leave 2 reps in the tank.', log: 1, unit: DBG[2] } : { v: 'Moderate', sub: DBG[1], note: 'Pick a weight you could lift 2–3 more times. Add your bodyweight in the Strength profile for a number.', log: 1, unit: DBG[2] };
    }
    const T = {
      pushup: ['Bodyweight', 'hands on a bench to make it easier', 'Add a pause at the bottom once every rep is easy.'],
      plank: ['Bodyweight', 'hold for the time shown', 'Stop the set when your hips sag.'],
      glutebridge: ['Bodyweight', 'pause 1 second at the top', 'Add a dumbbell on your hips once it\u2019s easy.'],
      sprint: ['Bodyweight', 'full speed, full rest', 'Walk back and rest until you feel fresh before the next rep.'],
      tempo: ['Bodyweight', 'about 70% speed', 'You should be able to talk right after each rep.'],
      shuffle: ['Bodyweight', 'fast feet, stay low', ''], shuttle: ['Bodyweight', 'full speed, full rest', 'Rest 60\u201390 seconds between reps.'],
      broadjump: ['Bodyweight', 'stick every landing', 'Measure your best jump each week.'],
      chestpass: [bw && bw < 130 ? '4–6 lb' : '6–10 lb', 'medicine ball', 'Light enough to throw it hard every rep.'],
      pulldown: ['Medium band', 'or 20–40 lb on a cable', 'Keep the arms straight; go lighter if the elbows bend.'],
      calf: w <= 2 ? ['Bodyweight', 'no added load', 'Hold a dumbbell only once 10 slow reps feel easy.'] : ['Bodyweight', '+10–20 lb dumbbell if easy', 'Hold a dumbbell in the same-side hand once 10 slow reps feel easy.'],
      slam: [bw && bw < 130 ? '6–10 lb' : '10–15 lb', 'slam ball', 'Light enough to move fast on every rep.'],
      rotthrow: [bw && bw >= 180 ? '8–10 lb' : '6–8 lb', 'medicine ball', 'Light enough to throw hard and catch safely.'],
      scoop: [bw && bw < 130 ? '6–8 lb' : '8–12 lb', 'medicine ball', 'Go lighter if the throw doesn\u2019t go high.'],
      pullup: ['Bodyweight', 'add 5–10 lb once 8 reps is easy', 'Use a band if you can\u2019t get 5 clean reps yet.'],
      chop: ['Medium band', 'or 15–30 lb on a cable', 'Pick a load you can chop fast and return slowly.'],
      er9090: ['Light band', 'control matters most', 'If the elbow drops, the band is too heavy.'],
      pallof: ['Medium band', 'or 15–25 lb on a cable', 'Step farther from the anchor to make it harder.'],
      boxjump: ['Bodyweight', 'box at mid-shin to knee height', 'Jump height matters, box height doesn\u2019t.'],
      depth: ['Bodyweight', w <= 2 ? '12 inch box' : '12–18 inch box', 'If you sink deep on landing, use a lower box.'],
      nordic: ['Bodyweight', 'partner or anchor holds ankles', 'Lower a little farther each week.']
    }[id] || ['Bodyweight', 'no added load', ''];
    return { v: T[0], sub: T[1], note: T[2], log: 0 };
  }

  /* ---------------- players (kept alive across re-renders) ---------------- */
  const cache = new Map();
  const slot = (a, k, o = '') => `<div class="anim-slot" data-a="${a}" data-k="${esc(k)}" data-o="${o}"></div>`;
  function hydrate(root) {
    $$('.anim-slot', root).forEach(s => {
      const k = s.dataset.k, a = s.dataset.a, o = s.dataset.o;
      let p = cache.get(k);
      if (!p || p.id !== a || p.opt.sig !== o || p.el.isConnected) {
        if (p && !p.el.isConnected) p.destroy();
        p = new Player(a, { mini: o.includes('m'), controls: o.includes('c'), cls: o.includes('c') ? 'has-ctl' : '', label: EX[a] ? EX[a].n : a, sig: o });
        cache.set(k, p);
      }
      s.replaceWith(p.el);
    });
    for (const [k, p] of cache) if (!p.el.isConnected) { p.destroy(); cache.delete(k); }
  }
  const put = (el, html) => { el.innerHTML = html; hydrate(el); };

  /* ---------------- router ---------------- */
  const VIEWS = ['dashboard', 'calendar', 'workout', 'library', 'tracking', 'rules'];
  let view = 'dashboard';
  function route() {
    const h = location.hash.slice(1);
    const nv = VIEWS.includes(h) ? h : 'dashboard';
    const changed = nv !== view; view = nv;
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + view));
    $$('.tabs a, .tabbar a').forEach(a => { if (a.getAttribute('href') === '#' + view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    renderView();
    if (changed) window.scrollTo(0, 0);
  }
  function renderView() {
    if (view === 'dashboard') renderDash();
    if (view === 'calendar') renderCal();
    if (view === 'workout') renderPick();
    if (view === 'library') renderLib();
    if (view === 'tracking') renderTrk();
    hydrate(document);
  }
  function refresh() { applyPlan(); renderView(); if (drId) renderDrawer(); if (wmOpen()) renderWM(); }

  const toastEl = $('#toast'); let toastT = 0;
  function toast(m) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400); }

  /* ---------------- dashboard ---------------- */
  let deferredInstall = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const framed = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function ring(p) {
    const r = 30, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="${r}" fill="none" stroke="#0a1629" stroke-width="9"/><circle cx="38" cy="38" r="${r}" fill="none" stroke="#2e8bff" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * p / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 38 38)"/><text x="38" y="44" text-anchor="middle" fill="#f2f6fc" font-family="Barlow Condensed, sans-serif" font-size="21" font-weight="800">${p}%</text></svg>`;
  }

  function streakCard() {
    const k = streak(), recent = k.log.filter(l => l.s !== 'up').slice(-9).concat(k.log.filter(l => l.s === 'up').slice(0, Math.max(1, 10 - Math.min(9, k.log.filter(l => l.s !== 'up').length))));
    const lab = { done: 'Done', miss: 'Missed', today: 'Today', late: 'Still time: finish today', up: 'Upcoming' };
    const dots = recent.map(l => `<span class="sk-d ${l.s}${l.lost ? ' lost' : ''}" title="${esc(fmt(l.x.date, { weekday: 'short', month: 'short', day: 'numeric' }))}: ${lab[l.s]}${l.lost ? ', streak reset' : ''}"><i>${l.s === 'done' ? ICO.check : l.s === 'miss' ? ICO.x : ''}</i><b>${esc(fmt(l.x.date, { weekday: 'narrow' }))}</b></span>`).join('');
    const warn = (k.miss === 1 && k.cur > 0) || !!k.late;
    return `<div class="card streak${k.cur ? ' on' : ''}${warn ? ' warn' : ''}" id="streak">
      <div class="sk-main"><span class="sk-fl" aria-hidden="true">${ICO.flame}</span><div><span class="sk-n">${k.cur}</span><span class="sk-u">${k.cur === 1 ? 'workout' : 'workouts'} in a row</span></div></div>
      <div class="sk-mid"><h3>Workout streak</h3><p class="small${warn ? ' sk-w' : ' mut'}">${esc(streakMsg(k))}</p><div class="sk-dots" aria-label="Recent scheduled workouts">${dots}</div></div>
      <div class="sk-best"><span class="k">Best streak</span><span class="v">${k.best}</span><span class="small mut">One day late still counts. Miss two in a row and it resets</span></div>
    </div>`;
  }
  /* ---------------- AI coach setup outside Claude ---------------- */
  let aiUI = { open: false, busy: false, err: '', ok: '' };
  function aiCard() {
    if (inClaude || !window.VPAI) return '';
    const has = VPAI.hasKey(), on = has && coachState === 'on';
    const form = `<div class="bk-panel"><label class="f" for="ai-key">Anthropic API key</label><input type="password" id="ai-key" autocomplete="off" spellcheck="false" placeholder="sk-ant-…">
      <ol class="small ai-steps"><li>Go to <b>console.anthropic.com</b> on your phone or computer and sign in (or make a free account).</li><li>Add a little credit under <b>Billing</b>. A coach question costs about 1–3 cents; building a plan about 5–15 cents.</li><li>Open <b>API keys</b>, tap <b>Create key</b>, copy it, and paste it above.</li></ol>
      <p class="small mut">The key stays only on this device. It is never put in backups or sent anywhere except Anthropic. Anyone who uses this phone's browser can use it, so remove it if you lend the phone out.</p>
      <div class="row"><button type="button" class="btn sm pri" data-act="ai-save"${aiUI.busy ? ' disabled' : ''}>${aiUI.busy ? 'Checking…' : 'Save and test key'}</button><a class="btn sm" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">Open Anthropic console</a>${has ? '<button type="button" class="btn sm ghost" data-act="ai-cancel">Cancel</button>' : ''}</div>
      ${aiUI.err ? `<p class="small bk-err" role="alert">${esc(aiUI.err)}</p>` : ''}</div>`;
    return `<div class="card" id="ai-card"><div class="sect-h"><div><h3>AI coach</h3><p class="small mut">Ask Coach chat and AI-designed training plans</p></div></div>
      <div class="sync-st ${on ? 'ok' : has ? 'wait' : 'local'}"><span class="dot" aria-hidden="true"></span><div><b>${on ? 'AI coach is on' : has ? 'Connecting…' : 'AI coach is off on this device'}</b><small>${on ? 'Using your Anthropic API key, saved on this device only.' + (aiUI.ok ? ' ' + aiUI.ok : '') : has ? 'Loading the AI connection.' : 'Add your own Anthropic API key to use the coach and AI plan design here.'}</small></div></div>
      ${!has || aiUI.open ? form : `<div class="row bk-btns"><button type="button" class="btn sm pri" data-act="co-open">Ask Coach</button><button type="button" class="btn sm" data-act="ai-change">Change key</button><button type="button" class="btn sm ghost" data-act="ai-remove" id="ai-remove">Remove key</button></div>`}</div>`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act^="ai-"],[data-act="co-open"]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'co-open') { openCoach(null); return; }
    if (a === 'ai-setup') { closeCoach(); aiUI = { open: true, busy: false, err: '', ok: '' }; location.hash = '#dashboard'; route(); setTimeout(() => { const c = $('#ai-card'); if (c) { c.scrollIntoView({ block: 'center' }); const i = $('#ai-key'); if (i) i.focus(); } }, 60); return; }
    if (a === 'ai-change') { aiUI = { open: true, busy: false, err: '', ok: '' }; renderDash(); const i = $('#ai-key'); if (i) i.focus(); return; }
    if (a === 'ai-cancel') { aiUI = { open: false, busy: false, err: '', ok: '' }; renderDash(); return; }
    if (a === 'ai-remove') {
      if (confirmT !== 'ai') { confirmT = 'ai'; b.textContent = 'Tap again to remove'; setTimeout(() => { if (confirmT === 'ai') { confirmT = null; if (b.isConnected) b.textContent = 'Remove key'; } }, 3500); return; }
      confirmT = null; VPAI.clearKey(); aiUI = { open: false, busy: false, err: '', ok: '' }; toast('API key removed from this device'); connectAI(); return;
    }
    if (a === 'ai-save') {
      const inp = $('#ai-key'), k = ((inp && inp.value) || '').trim();
      if (!k) { aiUI.err = 'Paste your API key first.'; renderDash(); return; }
      if (!VPAI.looksLikeKey(k)) { aiUI.err = 'That doesn’t look like an Anthropic API key. It should start with sk-ant-.'; renderDash(); return; }
      aiUI.busy = true; aiUI.err = ''; renderDash();
      const r = await VPAI.test(k);
      aiUI.busy = false;
      if (!r.ok) { aiUI.err = r.code === 'bad_key' ? 'Anthropic didn’t accept that key. Copy it again from the console.' : r.code === 'billing' ? 'The key works, but the account has no credit. Add credit under Billing in the console, then try again.' : r.code === 'offline' ? 'Couldn’t reach Anthropic. Check your internet connection.' : r.code === 'rate_limited' ? 'Too many requests. Wait a minute and try again.' : 'Couldn’t check the key right now. Try again in a moment.'; renderDash(); return; }
      VPAI.setKey(k); aiUI = { open: false, busy: false, err: '', ok: 'Key checked and working.' }; toast('AI coach is on'); connectAI(); return;
    }
  });

  /* ---------------- save, sync and backup ---------------- */
  var acct = { mode: 'login', busy: false, err: '', msg: '', email: '' };
  function acctPanel() {
    if (!cloudOn) return '';
    const busy = acct.busy ? ' disabled' : '';
    if (SYNC.choice) { const c = SYNC.choice; return `<div class="bk-panel"><p><b>Which progress do you want to keep?</b></p><p class="small mut">Your account has ${c.rDone} workout${c.rDone === 1 ? '' : 's'} completed${c.rWhen ? ' (last saved ' + esc(fmt(new Date(c.rWhen), { month: 'short', day: 'numeric' })) + ')' : ''}. This device has ${c.lDone}.</p><div class="row"><button type="button" class="btn sm pri" data-act="acct-useremote">Use my account's progress</button><button type="button" class="btn sm" data-act="acct-uselocal" id="acct-uselocal">Keep this device's progress</button></div><p class="small mut">The one you don't pick is replaced. Copy a backup code first if you want to keep both.</p></div>`; }
    if (acct.mode === 'newpw') return `<div class="bk-panel"><label class="f" for="acct-newpw">Choose a new password</label><input type="password" id="acct-newpw" autocomplete="new-password" minlength="6"><div class="row"><button type="button" class="btn sm pri" data-act="acct-setpw"${busy}>Save new password</button></div>${acct.err ? `<p class="small bk-err" role="alert">${esc(acct.err)}</p>` : ''}</div>`;
    if (SYNC.mode === 'account' && SYNC.user) return `<div class="row bk-btns"><button type="button" class="btn sm" data-act="acct-syncnow">Sync now</button><button type="button" class="btn sm ghost" data-act="acct-logout" id="acct-logout">Log out</button></div>${acct.msg ? `<p class="small mut">${esc(acct.msg)}</p>` : ''}`;
    if (SYNC.mode === 'checking') return '';
    const forgot = acct.mode === 'forgot';
    return `<form class="bk-panel acct-form" id="acct-form" novalidate><p><b>${forgot ? 'Reset your password' : 'Sync across your devices'}</b></p>
      <div><label class="f" for="acct-email">Email</label><input type="email" id="acct-email" autocomplete="email" inputmode="email" value="${esc(acct.email)}" placeholder="you@example.com"></div>
      ${forgot ? '' : `<div><label class="f" for="acct-pw">Password</label><input type="password" id="acct-pw" autocomplete="current-password" placeholder="At least 6 characters"></div>`}
      <div class="row">${forgot ? `<button type="button" class="btn sm pri" data-act="acct-sendreset"${busy}>Email me a reset link</button><button type="button" class="btn sm ghost" data-act="acct-back">Back to log in</button>`
        : `<button type="submit" class="btn sm pri" data-act="acct-login"${busy}>${acct.busy ? 'Please wait…' : 'Log in'}</button><button type="button" class="btn sm" data-act="acct-signup"${busy}>Create account</button><button type="button" class="btn sm ghost" data-act="acct-forgot">Forgot password?</button>`}</div>
      ${acct.err ? `<p class="small bk-err" role="alert">${esc(acct.err)}</p>` : ''}${acct.msg ? `<p class="small ob-note">${esc(acct.msg)}</p>` : ''}
      ${forgot ? '' : '<p class="small mut">Free. Your progress is saved to your account and you can log in on any phone or computer.</p>'}</form>`;
  }
  document.addEventListener('submit', e => { if (e.target.id === 'acct-form') { e.preventDefault(); const b = $('[data-act="acct-login"]'); if (b) b.click(); } });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act^="acct-"]'); if (!b || !cloudOn) return;
    const a = b.dataset.act; if (b.type === 'submit') e.preventDefault();
    const em = $('#acct-email'), pw = $('#acct-pw');
    const email = em ? em.value.trim() : acct.email, pass = pw ? pw.value : '';
    if (em) acct.email = email;
    const run = async (fn) => { acct.busy = true; acct.err = ''; acct.msg = ''; renderDash(); try { await fn(); } catch (er) { acct.err = VPCloud.friendly(er); } acct.busy = false; renderDash(); };
    if (a === 'acct-forgot') { acct.mode = 'forgot'; acct.err = acct.msg = ''; renderDash(); return; }
    if (a === 'acct-back') { acct.mode = 'login'; acct.err = acct.msg = ''; renderDash(); return; }
    if ((a === 'acct-login' || a === 'acct-signup' || a === 'acct-sendreset') && !/^\S+@\S+\.\S+$/.test(email)) { acct.err = 'Enter your email address.'; renderDash(); return; }
    if ((a === 'acct-login' || a === 'acct-signup') && pass.length < 6) { acct.err = 'Enter a password with at least 6 characters.'; renderDash(); return; }
    if (a === 'acct-login') return run(async () => { const u = await VPCloud.signIn(email, pass); toast('Logged in'); await cloudLink(u); });
    if (a === 'acct-signup') return run(async () => { const r = await VPCloud.signUp(email, pass); if (r.user) { toast('Account created'); await cloudLink(r.user); } else { acct.msg = 'Check your email and tap the confirmation link, then come back and log in.'; } });
    if (a === 'acct-sendreset') return run(async () => { await VPCloud.resetPassword(email); acct.msg = 'If that email has an account, a reset link is on its way. Open it on this device.'; });
    if (a === 'acct-setpw') { const np = ($('#acct-newpw') || {}).value || ''; if (np.length < 6) { acct.err = 'Use at least 6 characters.'; renderDash(); return; } return run(async () => { await VPCloud.setPassword(np); acct.mode = 'login'; toast('Password changed'); const u = await VPCloud.init(); if (u) await cloudLink(u); }); }
    if (a === 'acct-syncnow') { if (!SYNC.user) return; return run(async () => { const r = await VPCloud.load(SYNC.user.id); if (r && r.data && r.data.v === 1 && (r.data.updated || 0) > (S.updated || 0)) { takeRemote(r.data); acct.msg = 'Pulled the latest progress from your account.'; } else { await VPCloud.save(SYNC.user.id, JSON.parse(JSON.stringify(S))); SYNC.at = Date.now(); SYNC.status = 'saved'; acct.msg = 'Everything is up to date.'; } }); }
    if (a === 'acct-logout') {
      if (confirmT !== 'logout') { confirmT = 'logout'; b.textContent = 'Tap again to log out'; setTimeout(() => { if (confirmT === 'logout') { confirmT = null; if (b.isConnected) b.textContent = 'Log out'; } }, 3500); return; }
      confirmT = null; clearTimeout(rtimer);
      return run(async () => { await VPCloud.signOut(); try { localStorage.removeItem(CLOUD_LINK); } catch (er) { } rdoc = null; SYNC.user = null; SYNC.mode = 'local'; acct.mode = 'login'; toast('Logged out. Your progress stays on this device.'); });
    }
    if (a === 'acct-useremote' && SYNC.choice) { finishLink(SYNC.user, SYNC.choice.remote, false); toast('Using your account\u2019s progress'); return; }
    if (a === 'acct-uselocal' && SYNC.choice) {
      if (confirmT !== 'uselocal') { confirmT = 'uselocal'; b.textContent = 'Tap again to replace your account\u2019s progress'; setTimeout(() => { if (confirmT === 'uselocal') { confirmT = null; if (b.isConnected) b.textContent = 'Keep this device\u2019s progress'; } }, 3500); return; }
      confirmT = null; S.updated = Date.now(); persist(); finishLink(SYNC.user, null, true); toast('This device\u2019s progress is now in your account'); return;
    }
  });
  let bk = { open: '', code: '', pending: null, err: '' };
  function workoutsDone(st) { return Object.keys(st.done || {}).length + Object.values(st.store || {}).reduce((n, x) => n + Object.keys((x && x.done) || {}).length, 0); }
  function syncCard() {
    const L = syncLine(), pd = bk.pending;
    let panel = '';
    if (bk.open === 'code') panel = `<div class="bk-panel"><label class="f" for="bk-code">Your backup code</label><textarea id="bk-code" readonly rows="4">${esc(bk.code)}</textarea><p class="small mut">${esc(bk.msg || '')} Keep it somewhere safe, like a note or an email to yourself. Paste it into Restore on any device.</p><div class="row"><button type="button" class="btn sm" data-act="bk-copy">Copy again</button><button type="button" class="btn sm ghost" data-act="bk-close">Done</button></div></div>`;
    if (bk.open === 'restore') panel = `<div class="bk-panel">${pd ? `<p><b>Backup from ${esc(pd.when)}</b></p><p class="small mut">${pd.plans} training plan${pd.plans === 1 ? '' : 's'} · ${pd.done} workout${pd.done === 1 ? '' : 's'} completed · ${pd.tests} test${pd.tests === 1 ? '' : 's'}${pd.name ? ' · ' + esc(pd.name) : ''}</p><p class="small">Restoring replaces the progress on this device${SYNC.mode === 'account' ? ' and in your account' : ''} with this backup.</p><div class="row"><button type="button" class="btn sm pri" data-act="bk-apply" id="bk-apply">Restore this backup</button><button type="button" class="btn sm ghost" data-act="bk-close">Cancel</button></div>`
      : `<label class="f" for="bk-in">Paste a backup code</label><textarea id="bk-in" rows="3" placeholder="VP1:…"></textarea><div class="row"><button type="button" class="btn sm pri" data-act="bk-check">Check code</button><label class="btn sm">Choose a backup file<input type="file" id="bk-file" accept=".json,application/json,text/plain" hidden></label><button type="button" class="btn sm ghost" data-act="bk-close">Cancel</button></div>`}${bk.err ? `<p class="small bk-err" role="alert">${esc(bk.err)}</p>` : ''}</div>`;
    return `<div class="card" id="sync-card"><div class="sect-h"><div><h3>Save and sync</h3><p class="small mut">Every tap saves automatically${SYNC.mode === 'account' ? ' and syncs to your account' : ''}. Nothing to press.</p></div></div>
      <div class="sync-st ${L.cls}" data-sync><span class="dot" aria-hidden="true"></span><div><b>${esc(L.t)}</b><small>${esc(L.s)}</small></div></div>
      ${acctPanel()}
      <div class="row bk-btns"><button type="button" class="btn sm" data-act="bk-file">Download backup file</button><button type="button" class="btn sm" data-act="bk-code">Copy backup code</button><button type="button" class="btn sm ghost" data-act="bk-restore">Restore from backup</button></div>
      ${panel}</div>`;
  }
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  async function makeCode() {
    const raw = new TextEncoder().encode(JSON.stringify(S));
    if (typeof CompressionStream === 'function') {
      try { const out = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); return 'VP1:' + b64(out); } catch (e) { }
    }
    return 'VP0:' + b64(raw);
  }
  async function readBackup(text) {
    text = String(text || '').trim().replace(/\s+/g, '');
    let j = null;
    if (/^VP1:/.test(text)) { if (typeof DecompressionStream !== 'function') throw new Error('This browser can\u2019t open compressed codes. Use a backup file instead.'); const out = await new Response(new Blob([unb64(text.slice(4))]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); j = JSON.parse(out); }
    else if (/^VP0:/.test(text)) j = JSON.parse(new TextDecoder().decode(unb64(text.slice(4))));
    else j = JSON.parse(text);
    if (j && j.app === 'vertical-pro' && j.state) j = j.state;
    if (!j || j.v !== 1 || typeof j.done !== 'object') throw new Error('That isn\u2019t a VERTICAL PRO backup.');
    return j;
  }
  function stageBackup(j) {
    bk.err = ''; bk.pending = { j, when: j.updated ? fmt(new Date(j.updated), { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'an earlier date', plans: 1 + Object.keys(j.plans || {}).length, done: workoutsDone(j), tests: (j.tests || []).length, name: j.name || '' };
    renderDash();
  }
  async function bkFromText(t) { try { stageBackup(await readBackup(t)); } catch (e) { bk.err = e && e.message && !/JSON|Unexpected|atob|decode|invalid/i.test(e.message) ? e.message : 'That code or file couldn\u2019t be read. Check that you copied all of it.'; renderDash(); } }
  async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act^="bk-"]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'bk-file') {
      const data = JSON.stringify({ app: 'vertical-pro', saved: new Date().toISOString(), state: S }, null, 1);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' })), l = document.createElement('a');
      l.href = url; l.download = 'vertical-pro-backup-' + ymd(today()) + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('Backup file downloaded. If nothing downloaded, use Copy backup code.'); return;
    }
    if (a === 'bk-code' || a === 'bk-copy') {
      if (a === 'bk-code') bk.code = await makeCode();
      const ok = await copyText(bk.code);
      bk.open = 'code'; bk.msg = ok ? 'Copied to your clipboard.' : 'Select the code and copy it.'; bk.pending = null; bk.err = '';
      renderDash(); const ta = $('#bk-code'); if (ta && !ok) { ta.focus(); ta.select(); }
      if (ok) toast('Backup code copied'); return;
    }
    if (a === 'bk-restore') { bk.open = 'restore'; bk.pending = null; bk.err = ''; renderDash(); const ta = $('#bk-in'); if (ta) ta.focus(); return; }
    if (a === 'bk-close') { bk = { open: '', code: '', pending: null, err: '' }; renderDash(); return; }
    if (a === 'bk-check') { const ta = $('#bk-in'); if (!ta || !ta.value.trim()) { bk.err = 'Paste your backup code first.'; renderDash(); return; } bkFromText(ta.value); return; }
    if (a === 'bk-apply' && bk.pending) {
      if (confirmT !== 'bk') { confirmT = 'bk'; b.textContent = 'Tap again to replace your progress'; setTimeout(() => { if (confirmT === 'bk') { confirmT = null; if (b.isConnected) b.textContent = 'Restore this backup'; } }, 3500); return; }
      confirmT = null;
      S = fix(Object.assign(def(), bk.pending.j)); bk = { open: '', code: '', pending: null, err: '' };
      applyPlan(); calInit(); pickW = null; commit(); toast('Backup restored'); return;
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id !== 'bk-file') return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 5e6) { bk.err = 'That file is too big to be a VERTICAL PRO backup.'; renderDash(); return; }
    f.text().then(bkFromText);
  });
  function renderDash() {
    const wk = weekNow(), w = wk.w, ph = phase(w), nx = nextW();
    const done = allW().filter(x => isDone(x.id)).length;
    const wDone = DIDX().filter(d => isDone(wid(w, d))).length, pct = Math.round(wDone / ND() * 100), TOT = 7 * ND();
    const T = tests(), withA = T.filter(t => t.appr > 0);
    const best = withA.length ? Math.max(...withA.map(t => t.appr)) : null;
    const gain = withA.length > 1 ? withA[withA.length - 1].appr - withA[0].appr : null;
    const status = wk.before ? `Program starts ${fmt(startD(), { weekday: 'long', month: 'short', day: 'numeric' })}` : wk.after ? 'All 7 weeks are behind you' : `Week ${w} of 7`;
    const act = S.active && pid(S.active.id) ? S.active : null;
    let next = '';
    if (nx) {
      const its = items(nx.w, nx.d), isToday = ymd(nx.date) === ymd(today());
      next = `<div class="next">
        <div class="next-top"><div><span class="chip">${isToday ? 'Today' : esc(fmt(nx.date, { weekday: 'long', month: 'short', day: 'numeric' }))}</span> <span class="chip o">Week ${nx.w} · Day ${nx.d + 1}</span>
        <h3>${esc(DAYS[nx.d].title)}</h3><p class="small mut">Next scheduled workout · ${exCount(nx.id)} of ${its.length} exercises done${nx.w === 7 ? ' · deload: half sets' : ''}</p></div></div>
        <ol>${its.map(x => { const g = weightFor(x.id, nx.w); return `<li>${esc(EX[x.id].n)} <span class="mut small">· ${x.sets}×${esc(x.reps)}${/\d/.test(g.v) ? ' · ' + esc(g.v) : ''}</span></li>`; }).join('')}</ol>
        <div class="row"><button class="btn pri big" data-act="start" data-id="${nx.id}">${ICO.play} ${act && act.id === nx.id ? 'RESUME WORKOUT' : 'START WORKOUT'}</button><button class="btn done-q" data-act="alldone" data-id="${nx.id}" title="Mark this whole workout as done">${ICO.check} Done</button><button class="btn" data-act="open" data-id="${nx.id}">View details</button><a class="btn ghost" href="#calendar">Open calendar</a></div>
      </div>`;
    } else next = `<div class="next"><h3>All ${7 * ND()} workouts complete</h3><p class="mut">Retest your vertical and approach reach, then compare with Week 1 on the Performance page.</p><div class="row" style="margin-top:12px"><a class="btn pri" href="#tracking">Log your retest</a></div></div>`;

    const ws = weekStart(w);
    const strip = Array.from({ length: 7 }, (_, k) => {
      const dt = addDays(ws, k), x = allW().find(y => ymd(y.date) === ymd(dt)), td = ymd(dt) === ymd(today()) ? ' today' : '';
      const head = `<span class="d">${fmt(dt, { weekday: 'short' })}</span><span class="n">${dt.getDate()}</span>`;
      return x ? `<button type="button" class="wd work${td}${isDone(x.id) ? ' isdone' : ''}" data-act="open" data-id="${x.id}" aria-label="${esc(DAYS[x.d].title)}, ${esc(fmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }))}">${head}<span class="t">${esc(DAYS[x.d].sh)}</span></button>`
        : `<div class="wd rest${td}">${head}<span class="t">Rest</span></div>`;
    }).join('');

    const install = standalone ? '<p class="small">Installed as an app on this device.</p>'
      : deferredInstall ? '<button class="btn pri" data-act="install">Install VERTICAL PRO</button>'
        : framed ? '<p class="small mut">To install on your phone, open your hosted copy of VERTICAL PRO in the phone\u2019s browser, then add it to the home screen. This preview runs inside another page, which can\u2019t install apps.</p>'
          : isIOS ? '<p class="small mut">In Safari, tap Share, then Add to Home Screen.</p>'
            : '<p class="small mut">Use your browser menu and choose Install app or Add to Home Screen.</p>';

    put($('#v-dashboard'), `
    <div class="hero"><div class="wrap">
      <div>
        <div class="phase-pill"><b>${wk.before ? 'SOON' : 'WEEK ' + w}</b>${esc(ph.name)} phase</div>
        <h1>Welcome back${S.name ? ', <span>' + esc(S.name) + '</span>' : ''}</h1>
        <p class="sub">${esc(status)}. ${esc(ph.txt)}</p>
        ${next}
      </div>
      <div>${slot(heroAnim(), 'hero')}</div>
    </div></div>
    <div class="wrap" style="display:grid;gap:22px;margin-top:22px">
      <div class="stats">
        <div class="stat"><span class="k">Current training week</span><span class="v">${w}<small> / 7</small></span><span class="small mut">${esc(ph.name)} phase</span><div class="bar"><i style="width:${w / 7 * 100}%"></i></div></div>
        <div class="stat"><span class="k">Workouts completed</span><span class="v">${done}<small> / ${TOT}</small></span><span class="small mut">${TOT - done} to go</span><div class="bar"><i style="width:${done / TOT * 100}%"></i></div></div>
        <div class="stat"><span class="k">This week</span><div class="ring">${ring(pct)}<span class="small mut">${wDone} of ${ND()} workouts done in week ${w}</span></div></div>
        <div class="stat"><span class="k">Best approach vertical</span><span class="v">${best != null ? best + '<small>″</small>' : '–'}</span><span class="small mut">${gain != null ? (gain >= 0 ? '+' : '') + gain.toFixed(2).replace(/\.?0+$/, '') + '″ since your first test' : 'Log a test to start tracking'}</span></div>
      </div>
      ${streakCard()}
      ${plansCard()}
      <div class="card">
        <div class="sect-h"><div><h3>This week</h3><p class="small mut">${esc(fmt(ws, { month: 'short', day: 'numeric' }))} – ${esc(fmt(addDays(ws, 6), { month: 'short', day: 'numeric' }))}</p></div><a class="btn sm" href="#calendar">Full calendar</a></div>
        <div class="weekstrip">${strip}</div>
      </div>
      <div class="two">
        <div class="card mini-chart"><div class="sect-h"><div><h3>Vertical jump progress</h3><p class="small mut">${withA.length ? 'Approach and standing vertical, Week 1 to 7' : 'No tests yet. Measure in Week 1 to set your baseline.'}</p></div><a class="btn sm" href="#tracking">Log a test</a></div><svg id="dc" height="190" aria-label="Vertical jump progress chart"></svg></div>
        <div class="card"><h3>${esc(ph.name)} phase focus</h3><p class="mut" style="margin-top:8px">${esc(ph.txt)}</p>
          <div class="steps">${[1, 2, 3, 4, 5, 6, 7].map(k => `<div class="${k === w && !wk.before ? 'cur' : k < w || wk.after ? 'past' : ''}"><b>W${k}</b>${esc(phase(k).name.split(' ')[0])}</div>`).join('')}</div>
          ${w === 7 ? '<p class="small" style="margin-top:12px">Deload week: set counts in your workouts are already halved.</p>' : ''}
        </div>
      </div>
      ${syncCard()}
      ${aiCard()}
      <div class="card">
        <div class="sect-h"><h3>Program settings</h3></div>
        <div class="settings">
          <div><label class="f" for="s-name">Athlete name</label><input type="text" id="s-name" value="${esc(S.name)}" maxlength="30" placeholder="Your name"></div>
          <div><label class="f" for="s-start">Program start (Monday of Week 1)</label><input type="date" id="s-start" value="${esc(S.start)}"></div>
          ${P.builtin ? `<div><span class="f" style="display:block;font-size:14px;font-weight:600;color:var(--mut);margin-bottom:6px">Default day for workout 4</span><div class="seg"><button type="button" data-act="d4def" data-v="fri" class="${S.d4def === 'fri' ? 'on' : ''}">Friday</button><button type="button" data-act="d4def" data-v="sat" class="${S.d4def === 'sat' ? 'on' : ''}">Saturday</button></div></div>
          <div><label class="f" for="s-squat">Day 1 main lift</label><select id="s-squat"><option value="backsquat"${S.choice.squat === 'backsquat' ? ' selected' : ''}>Back Squat</option><option value="trapbar"${S.choice.squat === 'trapbar' ? ' selected' : ''}>Trap-Bar Deadlift</option></select></div>
          <div><label class="f" for="s-power">Day 4 power lift</label><select id="s-power"><option value="kbswing"${S.choice.power === 'kbswing' ? ' selected' : ''}>Kettlebell Swing</option><option value="hangclean"${S.choice.power === 'hangclean' ? ' selected' : ''}>Hang Power Clean</option></select></div>` : ''}
          <div style="display:grid;gap:8px">
            <label style="display:flex;gap:10px;align-items:center;min-height:32px"><input type="checkbox" class="check" id="s-ss"${S.ss ? ' checked' : ''}> ${P.builtin ? 'Supersets on Days 2 and 4' : 'Use supersets where the plan has them'}</label>
            <label style="display:flex;gap:10px;align-items:center;min-height:32px"><input type="checkbox" class="check" id="s-auto"${S.auto ? ' checked' : ''}> Auto-start rest after each set</label>
            <label style="display:flex;gap:10px;align-items:center;min-height:32px"><input type="checkbox" class="check" id="s-sound"${S.sound ? ' checked' : ''}> Beep when rest ends</label>
          </div>
          <div><span style="display:block;font-size:14px;font-weight:600;color:var(--mut);margin-bottom:6px">Install as an app</span>${install}</div>
          <div><span style="display:block;font-size:14px;font-weight:600;color:var(--mut);margin-bottom:6px">Data</span><button class="btn sm ghost" data-act="reset" id="s-reset">Reset all progress</button></div>
        </div>
      </div>
    </div>`);
    drawChart($('#dc'), vertSeries(), { unit: '″', compact: true });
  }

  /* ---------------- calendar ---------------- */
  let calMode = 'month', calMonth = null, calWS = null;
  function calInit() {
    const t = today(), s = startD(), e = addDays(s, 48);
    const ref = t >= s && t <= e ? t : s;
    calMonth = new Date(ref.getFullYear(), ref.getMonth(), 1);
    calWS = mondayOf(ref);
  }
  calInit();
  const progWeekOf = dt => { const d = dayDiff(startD(), dt); return d >= 0 && d < 49 ? Math.floor(d / 7) + 1 : 0; };

  function cellFor(dt, inMonth) {
    const k = ymd(dt), x = allW().find(y => ymd(y.date) === k), pw = progWeekOf(dt);
    const td = k === ymd(today()) ? ' today' : '', out = inMonth ? '' : ' out';
    const dn = `<div class="dn"><span>${dt.getDate()}</span>${x && isDone(x.id) ? '<span class="tick" aria-label="completed">✓</span>' : ''}</div>`;
    if (x) return `<button type="button" class="cell work${td}${out}${isDone(x.id) ? ' isdone' : ''}" data-act="open" data-id="${x.id}" aria-label="${esc(fmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }))}: ${esc(DAYS[x.d].title)}${isDone(x.id) ? ', completed' : ''}">${dn}<div class="wk"><span class="dot"><span class="full">W${x.w} · DAY ${x.d + 1}</span></span><span class="full">${esc(DAYS[x.d].title)}</span><span class="shorty">${esc(DAYS[x.d].sh)}</span></div></button>`;
    if (pw) return `<div class="cell rest${td}${out}">${dn}<span class="tag">Rest day</span></div>`;
    return `<div class="cell${td} out">${dn}</div>`;
  }

  function renderCal() {
    $('#cv-month').classList.toggle('on', calMode === 'month');
    $('#cv-week').classList.toggle('on', calMode === 'week');
    const cw = progWeekOf(calMode === 'week' ? calWS : today());
    $('#cal-weeks').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(w => `<button type="button" data-act="calweek" data-w="${w}" class="${calMode === 'week' && progWeekOf(calWS) === w ? 'on' : ''}" aria-label="Week ${w}">W${w}</button>`).join('');
    let html = '';
    if (calMode === 'month') {
      $('#cal-title').textContent = fmt(calMonth, { month: 'long', year: 'numeric' });
      $('#cal-prev').setAttribute('aria-label', 'Previous month'); $('#cal-next').setAttribute('aria-label', 'Next month');
      const g0 = mondayOf(calMonth), last = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0);
      const days = dayDiff(g0, last) + 1, rows = Math.ceil(days / 7);
      const tw = progWeekOf(today());
      let cells = '';
      for (let k = 0; k < rows * 7; k++) { const dt = addDays(g0, k); cells += cellFor(dt, dt.getMonth() === calMonth.getMonth()); }
      html = `<div class="cal"><div class="cal-head">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div>${d}</div>`).join('')}</div><div class="cal-grid">${cells}</div></div>`;
      const inProg = allW().filter(x => x.date.getMonth() === calMonth.getMonth() && x.date.getFullYear() === calMonth.getFullYear());
      $('#cal-sub').textContent = inProg.length ? `${inProg.filter(x => isDone(x.id)).length} of ${inProg.length} workouts done this month` + (tw ? ` · today is in Week ${tw}` : '') : 'No program workouts this month';
    } else {
      const pw = progWeekOf(calWS);
      $('#cal-title').textContent = (pw ? `Week ${pw} · ` : '') + `${fmt(calWS, { month: 'short', day: 'numeric' })} – ${fmt(addDays(calWS, 6), { month: 'short', day: 'numeric' })}`;
      $('#cal-prev').setAttribute('aria-label', 'Previous week'); $('#cal-next').setAttribute('aria-label', 'Next week');
      $('#cal-sub').textContent = pw ? `${phase(pw).name} phase${pw === 7 ? ' · half sets' : ''}` : 'Outside the 7-week program';
      html = '<div class="wkview">' + Array.from({ length: 7 }, (_, k) => {
        const dt = addDays(calWS, k), x = allW().find(y => ymd(y.date) === ymd(dt)), td = ymd(dt) === ymd(today()) ? ' today' : '';
        const dd = `<div class="dd">${dt.getDate()}<small>${fmt(dt, { weekday: 'long' })}</small></div>`;
        if (x) return `<button type="button" class="wkrow work${td}" data-act="open" data-id="${x.id}">${dd}<div><span class="chip" style="margin-bottom:6px">Day ${x.d + 1}</span><div style="font-weight:700;font-size:17px">${esc(DAYS[x.d].title)}</div><div class="small mut">${items(x.w, x.d).map(i => esc(EX[i.id].n)).join(' · ')}</div></div><div>${isDone(x.id) ? '<span class="chip">✓ Done</span>' : `<span class="chip o">${exCount(x.id)}/${items(x.w, x.d).length}</span>`}</div></button>`;
        return `<div class="wkrow${pw ? ' rest' : ''}${td}">${dd}<div style="font-weight:600">${pw ? 'Rest and recovery' : 'Not in the program'}</div><div></div></div>`;
      }).join('') + '</div>';
    }
    put($('#cal-out'), html);
  }

  /* ---------------- drawer ---------------- */
  let drId = null, lastFocus = null;
  const drawer = $('#drawer'), scrim = $('#scrim');
  function openDrawer(id) {
    lastFocus = document.activeElement; drId = id; renderDrawer();
    drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden', 'false');
    setTimeout(() => { const b = $('.x', drawer); if (b) b.focus(); }, 50);
  }
  function closeDrawer() {
    drId = null; drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true');
    setTimeout(() => { if (!drId) { drawer.innerHTML = ''; hydrate(document); } }, 320);
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }
  function insHTML(e) {
    return `<div class="ins-body"><div><h5>Step by step</h5><ol>${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div><div><h5>Form tips</h5><ul>${e.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div><div><h5>Common mistakes</h5><ul>${e.miss.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div><div><h5>Targets</h5><p>${esc(e.mus)}. ${esc(e.abil)}.</p></div></div>`;
  }
  function choiceSeg(x, act) {
    if (!x.choice) return '';
    return `<div class="seg" role="group" aria-label="Choose exercise" style="margin:6px 0">${x.opts.map(o => `<button type="button" data-act="${act}" data-c="${x.choice}" data-v="${o[0]}" class="${S.choice[x.choice] === o[0] ? 'on' : ''}">${esc(o[1])}</button>`).join('')}</div>`;
  }
  function usedBox(id, x, g, u, pre) {
    const v = u && u.id === x.id && u.lb > 0 ? u.lb : '';
    return `<div class="used"><label for="${pre}-${id}-${x.i}">Weight you used <span class="mut">(lb, ${esc(g.unit)})</span></label><input type="number" id="${pre}-${id}-${x.i}" class="used-in" inputmode="decimal" min="0" max="999" step="2.5" data-id="${id}" data-i="${x.i}" data-ex="${x.id}" value="${v}" placeholder="${esc(/\d/.test(g.v) ? g.v.replace(/ lb$/, '') : '')}"></div>`;
  }
  function renderDrawer() {
    const p = pid(drId); if (!p) return;
    const { w, d } = p, id = drId, list = items(w, d), done = isDone(id), dt = wDate(w, d), n = exCount(id);
    const act = S.active && S.active.id === id;
    put(drawer, `
    <div class="dr-head"><div><span class="chip">Week ${w} · Day ${d + 1}</span> <span class="chip o">${esc(phase(w).name)}</span>${done ? ' <span class="chip">✓ Completed</span>' : ''}
      <h2 id="dr-title">${esc(DAYS[d].title)}</h2><p class="small mut" style="margin-top:4px">${esc(fmt(dt, { weekday: 'long', month: 'long', day: 'numeric' }))}${w === 7 ? ' · Deload week: half the normal sets' : ''}</p></div>
      <button type="button" class="x" data-act="close-dr" aria-label="Close workout details">${ICO.x}</button></div>
    <div class="dr-body">
      <button class="btn pri big" data-act="start" data-id="${id}">${ICO.play} ${act ? 'RESUME WORKOUT' : 'START WORKOUT'}</button>
      ${P.builtin && d === 3 ? `<div class="card" style="padding:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between"><div><b>Move this workout</b><div class="small mut">Train Day 4 on Friday or Saturday this week</div></div><div class="seg"><button type="button" data-act="d4" data-w="${w}" data-v="fri" class="${d4Of(w) === 'fri' ? 'on' : ''}">Friday</button><button type="button" data-act="d4" data-w="${w}" data-v="sat" class="${d4Of(w) === 'sat' ? 'on' : ''}">Saturday</button></div></div>` : ''}
      <div><div style="display:flex;justify-content:space-between;font-size:14px;font-weight:600;margin-bottom:6px"><span>Exercise progress</span><span class="mut">${n} of ${list.length} completed</span></div><div class="bar"><i style="width:${n / list.length * 100}%"></i></div></div>
      <details class="card" style="padding:14px"><summary style="cursor:pointer;font-weight:700;font-size:17px;min-height:32px;display:flex;align-items:center;justify-content:space-between">Warm-up · 6–8 minutes <span class="small mut">${WARMUP.length} movements</span></summary>
        <div class="wu" style="margin-top:12px">${WARMUP.map(x => `<div class="wu-row"><div data-act="ex" data-ex="${x.id}" style="cursor:pointer">${slot(x.id, 'dw-' + x.id, 'm')}</div><div><b>${esc(EX[x.id].n)}</b><span class="small mut">${esc(x.dose || 'Easy, controlled reps')}</span></div><button type="button" class="btn sm" data-act="ex" data-ex="${x.id}">Demo</button></div>`).join('')}</div>
      </details>
      ${list.map(x => {
      const e = EX[x.id], st = setsOf(id, x.i, x.sets), xd = exIsDone(id, x), g = weightFor(x.id, w), u = usedOf(id, x.i);
      return `<div class="exc${xd ? ' isdone' : ''}">
          ${x.ss ? `<div class="ss-lab"><span class="chip ss">SUPERSET ${x.ss}</span>${x.ssNext ? 'Go straight into ' + esc(EX[x.ssNext.id].n) : 'Rest after both exercises'}</div>` : ''}
          <div class="exc-top"><div data-act="ex" data-ex="${x.id}" data-ctx="${id}:${x.i}" role="button" aria-label="Open ${esc(e.n)} demonstration" tabindex="0">${slot(x.id, 'de-' + x.id, 'm')}</div>
            <div><h4>${x.i + 1}. ${esc(e.n)}</h4>${choiceSeg(x, 'choice')}
              <div class="rx"><span>Sets × reps <b>${x.sets} × ${esc(x.reps)}</b>${w === 7 ? ` <span class="small">(normally ${x.base})</span>` : ''}</span><span>Rest <b>${esc(restShort(x))}</b></span><span>Weight <b>${esc(g.v)}</b> <span class="small">${esc(g.sub)}</span></span></div>
              ${x.note ? `<p class="small" style="margin-top:4px"><b>Coach note:</b> ${esc(x.note)}</p>` : ''}
              ${g.note ? `<p class="small mut" style="margin-top:4px">${esc(g.note)}</p>` : ''}
              ${x.ss && x.ssNext ? '<p class="small mut" style="margin-top:4px">No rest between these two. Rest after the pair.</p>' : ''}</div></div>
          <div class="sets" role="group" aria-label="Completed sets">${st.map((v, k) => `<button type="button" class="setb${v ? ' on' : ''}" data-act="set" data-id="${id}" data-i="${x.i}" data-s="${k}" aria-pressed="${v}">${v ? '✓ ' : ''}Set ${k + 1}</button>`).join('')}</div>
          ${g.log ? usedBox(id, x, g, u, 'du') : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm${xd ? ' done' : ''}" data-act="exdone" data-id="${id}" data-i="${x.i}">${xd ? '✓ Completed · undo' : 'Mark exercise complete'}</button><button type="button" class="btn sm ghost" data-act="ex" data-ex="${x.id}" data-ctx="${id}:${x.i}">${ICO.play} Full demo</button><button type="button" class="btn sm ghost coach-btn" data-act="coach" data-ex="${x.id}" data-ctx="${id}:${x.i}">${ICO.chat} Ask Coach</button></div>
          <details class="ins"><summary>Instructions, form tips and mistakes</summary>${insHTML(e)}</details>
        </div>`;
    }).join('')}
      <div><label class="f" for="dr-notes">Workout notes</label><textarea id="dr-notes" data-id="${id}" placeholder="Weights used, how the jumps felt, anything to remember">${esc(S.notes[id] || '')}</textarea></div>
      <button type="button" class="btn big ${done ? 'done' : 'pri'}" data-act="wdone" data-id="${id}">${done ? '✓ WORKOUT COMPLETE · UNDO' : 'MARK WORKOUT COMPLETE'}</button>
    </div>`);
  }

  /* ---------------- exercise modal ---------------- */
  const modal = $('#modal');
  function openEx(exId, ctx) {
    const e = EX[exId]; if (!e) return;
    let rx = rxFor(exId), ctxTxt = '';
    if (ctx) {
      const [wd, i] = ctx.split(':'), p = pid(wd);
      if (p) { const x = items(p.w, p.d)[+i]; if (x) { rx = { where: 'Week ' + p.w + ' · Day ' + (p.d + 1), sets: x.sets, reps: x.reps, rest: restShort(x), x, w: p.w }; } }
    }
    const gw = weightFor(exId, rx.w || weekNow().w);
    const tiles = rx.dose ? `<div><b>${esc(rx.dose)}</b><span>Dose</span></div><div><b>Warm-up</b><span>Before every workout</span></div>`
      : rx.sets ? `<div><b>${rx.sets} × ${esc(rx.reps)}</b><span>Sets × reps</span></div><div><b>${esc(rx.rest)}</b><span>Rest</span></div><div><b>${esc(gw.v)}</b><span>${esc(gw.sub)}</span></div><div><b>${esc(rx.where)}</b><span>${rx.x && rx.x.ss ? 'Superset ' + rx.x.ss : 'In the program'}</span></div>` : '';
    const wnote = rx.sets && gw.note ? `<p class="small mut" style="margin-top:-6px">Weight: ${esc(gw.note)}</p>` : '';
    lastFocus = document.activeElement;
    put($('#md-card'), `<div class="md-bar"><span class="chip o">${esc(rx.where || 'Exercise')}</span><button type="button" class="x" data-act="close-md" aria-label="Close exercise">${ICO.x}</button></div><div class="md-grid">
      <div>${slot(exId, 'md-' + exId, 'c')}<p class="small mut" style="margin-top:8px">Looping demonstration. Use 0.5× to study each position and the replay button to start over.</p></div>
      <div class="md-side">
        <h2 id="md-title">${esc(e.n)}</h2>
        <button type="button" class="btn sm coach-btn" data-act="coach" data-ex="${exId}" data-w="${rx.w || ''}">${ICO.chat} Ask Coach about this</button>
        ${tiles ? `<div class="rxbig">${tiles}</div>${wnote}` : ''}
        <div class="lists">
          <div><h5>Step by step</h5><ol>${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
          <div><h5>Proper form tips</h5><ul>${e.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
          <div><h5>Common mistakes to avoid</h5><ul class="bad">${e.miss.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
          <div><h5>Muscles targeted</h5><p>${esc(e.mus)}</p></div>
          <div><h5>Athletic abilities</h5><p>${esc(e.abil)}</p></div>
        </div>
      </div></div>`);
    modal.classList.add('on');
    setTimeout(() => { const b = $('.x', modal); if (b) b.focus(); }, 30);
  }
  function closeEx() { modal.classList.remove('on'); $('#md-card').innerHTML = ''; hydrate(document); if (lastFocus && lastFocus.isConnected) lastFocus.focus(); }

  /* ---------------- library ---------------- */
  let libF = 'all';
  var LIBORDER; // filled by buildLib() from applyPlan()
  function buildLib() {
    const o = WARMUP.map(x => ({ id: x.id, g: 'warm', tag: 'Warm-up' })), seen = new Set(o.map(x => x.id));
    DAYS.forEach((d, k) => d.items.forEach(it => (it.choice ? it.opts.map(q => q[0]) : [it.id]).forEach(id => { if (EX[id]) { o.push({ id, g: 'd' + (k + 1), tag: 'Day ' + (k + 1) }); seen.add(id); } })));
    Object.keys(EX).forEach(id => { if (!seen.has(id)) o.push({ id, g: 'more', tag: 'More exercises' }); });
    LIBORDER = o;
  }
  function libList() {
    const q = $('#lib-q').value.trim().toLowerCase();
    return LIBORDER.filter(x => (libF === 'all' || x.g === libF) && (!q || [EX[x.id].n, EX[x.id].mus, EX[x.id].abil, x.tag].concat(EX[x.id].steps).join(' ').toLowerCase().includes(q)));
  }
  function renderLib() {
    $('#lib-f').innerHTML = [['all', 'All'], ['warm', 'Warm-up'], ...DIDX().map(d => ['d' + (d + 1), 'Day ' + (d + 1)]), ['more', 'More exercises']].map(f => `<button type="button" data-act="libf" data-v="${f[0]}" class="${libF === f[0] ? 'on' : ''}">${f[1]}</button>`).join('');
    const l = libList();
    put($('#lib'), l.length ? l.map(x => `<button type="button" class="lc" data-act="ex" data-ex="${x.id}">${slot(x.id, 'lib-' + x.id, 'm')}<b>${esc(EX[x.id].n)}</b><span class="small mut">${esc(EX[x.id].mus)}</span><span class="tags"><span class="chip">${x.tag}</span></span></button>`).join('') : '<div class="empty" style="grid-column:1/-1">No exercises match that search.</div>');
  }
  addEventListener('claude:export', e => { try { e.detail.setRows('#lib', LIBORDER.map(x => ({ Exercise: EX[x.id].n, Section: x.tag, Muscles: EX[x.id].mus, Abilities: EX[x.id].abil, Steps: EX[x.id].steps.join(' ') }))); } catch (er) { } });

  /* ---------------- workout picker ---------------- */
  let pickW = null;
  function pkCard(x, sug) {
    const n = exCount(x.id);
    return `<button type="button" class="pk${sug ? ' sug' : ''}" data-act="start" data-id="${x.id}"><span>${sug ? '<span class="chip">Suggested</span> ' : ''}<span class="chip o">Week ${x.w} · Day ${x.d + 1}</span></span><h4>${esc(DAYS[x.d].title)}</h4><span class="small mut">${esc(fmt(x.date, { weekday: 'long', month: 'short', day: 'numeric' }))}</span><span class="small">${isDone(x.id) ? '✓ Completed' : n ? n + ' of ' + items(x.w, x.d).length + ' exercises done' : items(x.w, x.d).length + ' exercises · about ' + (P.dur || '40–45 min')}</span><span class="btn pri" style="margin-top:6px">${ICO.play} ${S.active && S.active.id === x.id ? 'Resume' : 'Start'}</span></button>`;
  }
  function renderPick() {
    const nx = nextW(); if (pickW == null) pickW = nx ? nx.w : weekNow().w;
    const wk = allW().filter(x => x.w === pickW);
    put($('#pick'), `${nx ? `<div class="pick" style="margin-bottom:22px">${pkCard(nx, true)}</div>` : '<div class="card" style="margin-bottom:22px"><h3>Program complete</h3><p class="mut">Every workout is marked complete. You can still run any session again below.</p></div>'}
      <div class="sect-h"><h3>Choose any workout</h3><div class="seg" role="group" aria-label="Week">${[1, 2, 3, 4, 5, 6, 7].map(w => `<button type="button" data-act="pickw" data-w="${w}" class="${w === pickW ? 'on' : ''}">W${w}</button>`).join('')}</div></div>
      <div class="pick">${wk.map(x => pkCard(x, false)).join('')}</div>`);
  }

  /* ---------------- workout mode ---------------- */
  const wm = $('#wm');
  const wmOpen = () => wm.classList.contains('on');
  function startWorkout(id) {
    if (!S.active || S.active.id !== id) S.active = { id, step: 0, t0: Date.now() };
    persist();
    if (drId) closeDrawer();
    wm.classList.add('on'); document.body.style.overflow = 'hidden';
    T.run = false; enterStep();
    renderWM();
  }
  function closeWM() { wm.classList.remove('on'); document.body.style.overflow = ''; wm.innerHTML = ''; hydrate(document); T.run = false; refresh(); }
  function enterStep() {
    const a = S.active; if (!a) return; const p = pid(a.id);
    const L = items(p.w, p.d); if (a.step >= 1 && a.step <= L.length) { const x = L[a.step - 1]; if (!T.run) tSet(restFor(x)); }
  }
  function renderWM() {
    const a = S.active; if (!a) return; const p = pid(a.id); if (!p) return;
    const { w, d } = p, id = a.id, list = items(w, d), n = exCount(id), step = a.step;
    let body = '', foot = '';
    if (step === 0) {
      const wu = S.wu[id] || {};
      body = `<div class="wm-wu"><div><span class="chip">Before every workout</span><h2 style="margin-top:8px">Warm-up · 6–8 minutes</h2><p class="mut" style="margin-top:6px">Follow each demo, then tick it off.</p></div>
        <div class="wu-big">${WARMUP.map(x => `<div class="wu-c${wu[x.id] ? ' on' : ''}">${slot(x.id, 'wmw-' + x.id)}<label><input type="checkbox" class="check" data-act="wu" data-k="${x.id}"${wu[x.id] ? ' checked' : ''}><span>${esc(EX[x.id].n)}<span class="small mut" style="display:block;font-weight:500">${esc(x.dose || 'Easy, controlled reps')}</span></span></label><button type="button" class="btn sm ghost" data-act="ex" data-ex="${x.id}">Full demo and tips</button></div>`).join('')}</div></div>`;
    } else if (step <= list.length) {
      const x = list[step - 1], e = EX[x.id], st = setsOf(id, x.i, x.sets), g = weightFor(x.id, w);
      body = `<div class="wm-in">${slot(x.id, 'wm-' + x.id, 'c')}
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip">Exercise ${step} of ${list.length}</span>${x.ss ? `<span class="chip ss">SUPERSET ${x.ss}</span>` : ''}${exIsDone(id, x) ? '<span class="chip">✓ Complete</span>' : ''}</div>
          <h2 style="margin-top:10px">${esc(e.n)}</h2>${choiceSeg(x, 'choice')}
          <div class="wm-rx"><div><span>Sets</span><b>${x.sets}</b></div><div><span>Reps</span><b>${esc(x.reps)}</b></div><div><span>Rest</span><b>${esc(restShort(x))}</b></div><div class="wt"><span>Weight</span><b>${esc(g.v)}</b><span>${esc(g.sub)}</span></div></div>
          ${x.note ? `<p class="small"><b>Coach note:</b> ${esc(x.note)}</p>` : ''}
          ${g.note ? `<p class="small mut">${esc(g.note)}</p>` : ''}
          ${g.log ? usedBox(id, x, g, usedOf(id, x.i), 'wu') : ''}
          ${w === 7 ? `<p class="small mut">Deload week: ${x.sets} sets instead of ${x.base}.</p>` : ''}
          ${x.ss ? `<div class="ssbox">${x.ssNext ? `After each set, go straight into <b>${esc(EX[x.ssNext.id].n)}</b>. Rest after the pair.` : `Second half of the superset. Rest ${secTxt(x.ssRest)} after this exercise, then go back to the first one.`}</div>` : ''}
          <p class="small mut" style="margin-top:14px">Tap each set when you finish it</p>
          <div class="bigsets">${st.map((v, k) => `<button type="button" class="bigset${v ? ' on' : ''}" data-act="wset" data-i="${x.i}" data-s="${k}" aria-pressed="${v}"><b>${v ? '✓' : k + 1}</b>Set ${k + 1}</button>`).join('')}</div>
          <div class="timer" id="tmr"><div class="lab" id="tmr-lab">Rest timer</div><div class="tv num" id="tmr-v">0:00</div>
            <div class="row"><button type="button" class="btn pri big" data-act="t-go" id="tmr-go">START</button><button type="button" class="btn big" data-act="t-reset">RESET</button><button type="button" class="btn big" data-act="t-add" aria-label="Add 15 seconds">+15s</button></div></div>
          <details class="ins card" style="margin-top:14px;padding:14px"><summary>How to do it</summary>${insHTML(e)}</details><button type="button" class="btn coach-btn" style="margin-top:12px" data-act="coach" data-ex="${x.id}" data-w="${w}">${ICO.chat} Ask Coach about this exercise</button>
        </div></div>`;
    } else {
      const tot = list.reduce((s, x) => s + x.sets, 0), dn = list.reduce((s, x) => s + setsOf(id, x.i, x.sets).filter(Boolean).length, 0);
      const mins = Math.max(1, Math.round((Date.now() - a.t0) / 60000));
      body = `<div class="done-scr">
        <svg class="medal" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#123a72"/><circle cx="60" cy="60" r="44" fill="#2e8bff"/><path d="M38 61l15 15 30-32" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <h2>Workout complete</h2><p class="mut">${esc(DAYS[d].title)} · Week ${w}, Day ${d + 1}. It\u2019s saved to your calendar and training history.</p>
        <div class="done-stats"><div><b>${n}/${list.length}</b><span class="small mut">Exercises</span></div><div><b>${dn}/${tot}</b><span class="small mut">Sets</span></div><div><b>${mins}</b><span class="small mut">Minutes</span></div></div>
        <div style="width:100%;text-align:left"><label class="f" for="wm-notes">Workout notes</label><textarea id="wm-notes" data-id="${id}" placeholder="Weights used, how the jumps felt">${esc(S.notes[id] || '')}</textarea></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button type="button" class="btn pri big" data-act="wm-close">DONE</button><button type="button" class="btn" data-act="wm-prev">Back to last exercise</button><button type="button" class="btn ghost" data-act="wdone" data-id="${id}">${isDone(id) ? 'Undo completion' : 'Mark complete'}</button></div>
      </div>`;
    }
    if (step <= list.length) foot = `<div class="wm-foot"><button type="button" class="btn big" data-act="wm-prev"${step === 0 ? ' disabled style="opacity:.4"' : ''}>PREVIOUS</button><button type="button" class="btn pri big" data-act="wm-next">${step === 0 ? 'START EXERCISES' : step === list.length ? 'FINISH WORKOUT' : 'NEXT EXERCISE'}</button></div>`;
    put(wm, `<div class="wm-top"><button type="button" class="x" data-act="wm-close" aria-label="Leave workout mode">${ICO.x}</button>
        <div class="ttl"><b>${esc(DAYS[d].title)}</b><span>Week ${w} · Day ${d + 1} · ${n} of ${list.length} exercises completed · <span id="wm-el" class="num"></span></span></div>${step <= list.length ? `<button type="button" class="btn wm-done" data-act="alldone" data-id="${id}" title="Mark the whole workout as done">${ICO.check} Done</button>` : ''}</div>
      <div class="wm-prog"><i style="width:${Math.min(100, step / (list.length + 1) * 100)}%"></i></div>
      <div class="wm-body">${body}</div>${foot}`);
    tPaint();
  }
  /* One tap: the whole workout is done, every exercise ticked. */
  function markAllDone(id) {
    const p = pid(id); if (!p) return;
    const ex = S.exDone[id] = S.exDone[id] || {};
    const sets = S.sets[id] = S.sets[id] || {};
    items(p.w, p.d).forEach(x => { ex[x.i] = true; sets[x.i] = Array(x.sets).fill(true); });
    if (!isDone(id)) S.done[id] = { at: Date.now() };
    toast(streakToast());
    if (S.active && S.active.id === id && wm.classList.contains('on')) { S.active.step = items(p.w, p.d).length + 1; T.run = false; persist(); renderWM(); }
    commit();
  }
  function wmGo(dir) {
    const a = S.active; if (!a) return;
    const p = pid(a.id), last = items(p.w, p.d).length + 1;
    a.step = Math.max(0, Math.min(last, a.step + dir));
    if (a.step === last && !isDone(a.id)) { S.done[a.id] = { at: Date.now() }; toast(streakToast()); }
    persist(); T.run = false; enterStep(); renderWM();
    const b = $('.wm-body', wm); if (b) b.scrollTop = 0;
  }

  /* rest timer */
  const T = { dur: 0, left: 0, run: false, end: 0 };
  let actx = null;
  function unlockAudio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { } }
  function beep() {
    if (S.sound && actx) try { [0, 0.25, 0.5].forEach((o, k) => { const os = actx.createOscillator(), g = actx.createGain(); os.frequency.value = k === 2 ? 1320 : 880; g.gain.setValueAtTime(0.0001, actx.currentTime + o); g.gain.exponentialRampToValueAtTime(0.3, actx.currentTime + o + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + o + 0.2); os.connect(g).connect(actx.destination); os.start(actx.currentTime + o); os.stop(actx.currentTime + o + 0.22); }); } catch (e) { }
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { }
  }
  function tSet(sec) { T.dur = T.left = sec; T.run = false; tPaint(); }
  function tStart() { if (T.dur <= 0) return; if (T.left <= 0) T.left = T.dur; T.end = Date.now() + T.left * 1000; T.run = true; unlockAudio(); tPaint(); }
  function tPause() { T.left = Math.max(0, (T.end - Date.now()) / 1000); T.run = false; tPaint(); }
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
  function tPaint() {
    const v = $('#tmr-v'); if (!v) return;
    const box = $('#tmr'), go = $('#tmr-go'), lab = $('#tmr-lab');
    if (T.dur <= 0) { v.textContent = '0:00'; lab.textContent = 'No rest: superset. Go straight to the next exercise'; go.disabled = true; go.style.opacity = .4; box.classList.remove('run'); return; }
    go.disabled = false; go.style.opacity = '';
    v.textContent = mmss(T.left);
    box.classList.toggle('run', T.run);
    go.textContent = T.run ? 'PAUSE' : T.left > 0 && T.left < T.dur ? 'RESUME' : 'START';
    lab.textContent = T.run ? 'Resting. Breathe and reset' : T.left <= 0 ? 'Rest over. Next set!' : 'Rest timer · ' + mmss(T.dur);
  }
  setInterval(() => {
    if (T.run) { T.left = (T.end - Date.now()) / 1000; if (T.left <= 0) { T.left = 0; T.run = false; beep(); const b = $('#tmr'); if (b) { b.classList.remove('zero'); void b.offsetWidth; b.classList.add('zero'); } } }
    if (wmOpen()) { tPaint(); const el = $('#wm-el'); if (el && S.active) el.textContent = mmss((Date.now() - S.active.t0) / 1000) + ' elapsed'; }
  }, 250);

  /* ---------------- tracking ---------------- */
  let editT = null;
  function vertSeries() {
    const T2 = tests();
    return [
      { name: 'Approach', cls: '#2e8bff', pts: T2.filter(t => t.appr > 0).map(t => ({ x: parse(t.date), y: t.appr })) },
      { name: 'Standing', cls: '#9fd0ff', pts: T2.filter(t => t.stand > 0).map(t => ({ x: parse(t.date), y: t.stand })) }
    ];
  }
  function drawChart(svg, series, o = {}) {
    if (!svg) return;
    const draw = () => {
      const W = svg.clientWidth || 600, H = +svg.getAttribute('height');
      const padL = 40, padR = o.compact ? 96 : 112, padT = 14, padB = 30;
      const s0 = startD(), s1 = addDays(s0, 49);
      const allP = series.flatMap(s => s.pts);
      let x0 = s0, x1 = s1;
      allP.forEach(p => { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; });
      const xs = d => padL + (d - x0) / ((x1 - x0) || 1) * (W - padL - padR);
      let html = '';
      for (let k = 0; k < 7; k++) {
        const a = xs(addDays(s0, k * 7)), b = xs(addDays(s0, k * 7 + 7));
        if (k % 2 === 0) html += `<rect class="wkb" x="${a.toFixed(1)}" y="${padT}" width="${(b - a).toFixed(1)}" height="${H - padT - padB}"/>`;
        html += `<text x="${((a + b) / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle">W${k + 1}</text>`;
      }
      if (!allP.length) {
        html += `<text x="${(W / 2).toFixed(0)}" y="${(H / 2).toFixed(0)}" text-anchor="middle" style="font-size:14px">No measurements yet</text>`;
        svg.innerHTML = html; return;
      }
      let y0 = Math.min(...allP.map(p => p.y)), y1 = Math.max(...allP.map(p => p.y));
      const raw = Math.max(4, y1 - y0) * 1.5 / 3, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
      y0 = Math.floor((y0 - step * 0.4) / step) * step; y1 = Math.ceil((y1 + step * 0.4) / step) * step;
      const ys = v => padT + (1 - (v - y0) / ((y1 - y0) || 1)) * (H - padT - padB);
      for (let v = y0; v <= y1 + 1e-9; v += step) { const y = ys(v); html += `<line class="ax" x1="${padL}" x2="${W - padR + 6}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${+v.toFixed(2)}</text>`; }
      const ends = [];
      series.forEach(s => {
        if (!s.pts.length) return;
        const d = s.pts.map((p, k) => (k ? 'L' : 'M') + xs(p.x).toFixed(1) + ' ' + ys(p.y).toFixed(1)).join(' ');
        html += `<path d="${d}" fill="none" stroke="${s.cls}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
        html += s.pts.map(p => `<circle cx="${xs(p.x).toFixed(1)}" cy="${ys(p.y).toFixed(1)}" r="4.5" fill="#07101f" stroke="${s.cls}" stroke-width="2.5"><title>${esc(s.name)}: ${p.y}″ on ${esc(fmt(p.x, { month: 'short', day: 'numeric' }))}</title></circle>`).join('');
        const lp = s.pts[s.pts.length - 1];
        ends.push({ y: ys(lp.y), x: xs(lp.x), t: `${s.name} ${lp.y}${o.unit || ''}`, c: s.cls });
      });
      ends.sort((a, b) => a.y - b.y);
      for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 16) ends[k].y = ends[k - 1].y + 16;
      ends.forEach(e => { html += `<text class="lbl" x="${(e.x + 10).toFixed(1)}" y="${(e.y + 4).toFixed(1)}" fill="${e.c}" style="fill:${e.c}">${esc(e.t)}</text>`; });
      svg.innerHTML = html;
    };
    draw();
    if (!svg._ro) { svg._ro = new ResizeObserver(() => svg._draw && svg._draw()); svg._ro.observe(svg); }
    svg._draw = draw;
  }
  function kpi(k, v, s, up) { return `<div class="kpi"><div class="k">${k}</div><div class="v${up ? ' up' : ''}">${v}</div><div class="s">${s}</div></div>`; }
  const fx = v => (Math.round(v * 100) / 100).toString();
  function renderProf() {
    const bw = bwNow(), w = weekNow().w;
    $('#sp').innerHTML = `<div class="sect-h"><div><h3>Strength profile</h3><p class="small mut" style="margin-top:4px">Used to suggest the weight for every exercise. Enter a recent best set for any lift you know and the app estimates your max. Leave a lift blank to start from bodyweight. Once you log the weight you actually used, next week’s suggestion builds on it.</p></div></div>
      <div class="sp-top"><div><label class="f" for="sp-bw">Bodyweight (lb)</label><input type="number" id="sp-bw" inputmode="decimal" min="50" max="400" step="0.5" value="${S.prof.bw || ''}" placeholder="${bw ? esc(bw) : 'e.g. 165'}"></div>
        <div><span class="f">Lifting experience</span><div class="seg" role="group" aria-label="Lifting experience">${LVL.map((l, k) => `<button type="button" data-act="lvl" data-v="${k}" class="${(S.prof.lvl || 0) === k ? 'on' : ''}">${l}</button>`).join('')}</div></div></div>
      <div class="scroll" style="margin-top:14px"><table class="stack sp-t"><thead><tr><th>Lift</th><th>Best recent set: weight (lb)</th><th>Reps</th><th>Estimated max</th><th>Week ${w} weight</th></tr></thead><tbody>
      ${Object.keys(LIFTS).map(id => { const l = S.prof.lifts[id] || {}, m = e1rm(id), g = weightFor(id, w); return `<tr><td><b>${esc(LIFTS[id].n)}</b></td><td><input type="number" id="sp-w-${id}" inputmode="decimal" min="0" max="999" step="5" value="${l.w || ''}" aria-label="${esc(LIFTS[id].n)} weight"></td><td><input type="number" id="sp-r-${id}" inputmode="numeric" min="1" max="12" step="1" value="${l.r || ''}" aria-label="${esc(LIFTS[id].n)} reps"></td><td>${m ? r5(m) + ' lb' : bw ? '<span class="mut">from bodyweight</span>' : '–'}</td><td><b>${esc(g.v)}</b></td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="small mut" style="margin-top:10px">Suggestions are starting points. Every rep should look fast and clean, so drop the weight if form breaks down. Use a spotter or safety bars for loaded lifts.</p>`;
  }
  function renderTrk() {
    renderProf();
    const T2 = tests();
    if (!$('#t-date').value) $('#t-date').value = ymd(today());
    const A = T2.filter(t => t.appr > 0), St = T2.filter(t => t.stand > 0), R = T2.filter(t => t.reach > 0);
    const first = A[0], lastA = A[A.length - 1];
    const sd = d => esc(fmt(parse(d), { month: 'short', day: 'numeric' }));
    $('#t-kpis').innerHTML = [
      kpi('Starting measurement', first ? fx(first.appr) + '″' : '–', first ? `Approach vertical · ${sd(first.date)}${St[0] ? ' · standing ' + fx(St[0].stand) + '″' : ''}` : 'Log your Week 1 test'),
      kpi('Latest measurement', lastA ? fx(lastA.appr) + '″' : '–', lastA ? `Approach vertical · ${sd(lastA.date)}${St.length ? ' · standing ' + fx(St[St.length - 1].stand) + '″' : ''}` : 'No tests yet'),
      kpi('Total improvement', A.length > 1 ? (lastA.appr - first.appr >= 0 ? '+' : '') + fx(lastA.appr - first.appr) + '″' : '–', A.length > 1 ? `Approach${St.length > 1 ? ' · standing ' + (St[St.length - 1].stand - St[0].stand >= 0 ? '+' : '') + fx(St[St.length - 1].stand - St[0].stand) + '″' : ''}${R.length > 1 ? ' · reach ' + (R[R.length - 1].reach - R[0].reach >= 0 ? '+' : '') + fx(R[R.length - 1].reach - R[0].reach) + '″' : ''}` : 'Needs two tests', A.length > 1 && lastA.appr > first.appr),
      kpi('Best vertical jump', A.length ? fx(Math.max(...A.map(t => t.appr))) + '″' : St.length ? fx(Math.max(...St.map(t => t.stand))) + '″' : '–', A.length ? 'Best approach vertical' : St.length ? 'Best standing vertical' : 'No tests yet')
    ].join('');
    drawChart($('#c1'), vertSeries(), { unit: '″' });
    drawChart($('#c2'), [{ name: 'Reach', cls: '#57e3a0', pts: R.map(t => ({ x: parse(t.date), y: t.reach })) }], { unit: '″' });
    const ft = v => v ? `${fx(v)}″ <span class="mut small">(${Math.floor(v / 12)}′${fx(v % 12)}″)</span>` : '–';
    $('#t-table').innerHTML = T2.length ? `<table class="stack"><thead><tr><th>Date</th><th>Standing</th><th>Approach</th><th>Reach</th><th>Bodyweight</th><th></th></tr></thead><tbody>${T2.slice().reverse().map(t => `<tr><td>${esc(fmt(parse(t.date), { month: 'short', day: 'numeric', year: 'numeric' }))}${progWeekOf(parse(t.date)) ? ` <span class="chip o">W${progWeekOf(parse(t.date))}</span>` : ''}</td><td>${t.stand ? fx(t.stand) + '″' : '–'}</td><td>${t.appr ? fx(t.appr) + '″' : '–'}</td><td>${ft(t.reach)}</td><td>${t.bw ? fx(t.bw) + ' lb' : '–'}</td><td style="white-space:nowrap"><button type="button" class="btn sm" data-act="t-edit" data-id="${esc(t.id)}">Edit</button> <button type="button" class="btn sm ghost" data-act="t-del" data-id="${esc(t.id)}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Your measurements will appear here. Start with a Week 1 baseline: standing vertical, approach vertical and approach reach.</div>';
    const H2 = allW().filter(x => isDone(x.id)).sort((a, b) => S.done[b.id].at - S.done[a.id].at);
    $('#h-count').textContent = H2.length + ' of 28 completed';
    $('#hist').innerHTML = H2.length ? H2.map(x => `<div class="hrow"><span class="badge">D${x.d + 1}</span><div><b>${esc(DAYS[x.d].title)}</b><div class="small mut">Week ${x.w} · scheduled ${esc(fmt(x.date, { month: 'short', day: 'numeric' }))} · done ${esc(fmt(new Date(S.done[x.id].at), { month: 'short', day: 'numeric' }))} · ${exCount(x.id)}/5 exercises</div>${S.notes[x.id] ? `<div class="small" style="margin-top:4px">“${esc(S.notes[x.id].slice(0, 120))}”</div>` : ''}</div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:end"><button type="button" class="btn sm" data-act="open" data-id="${x.id}">View</button><button type="button" class="btn sm ghost" data-act="wdone" data-id="${x.id}">Undo</button></div></div>`).join('') : '<div class="empty">Completed workouts show up here with your notes.</div>';
  }
  $('#t-form').addEventListener('submit', e => {
    e.preventDefault();
    const num = id => { const v = parseFloat($(id).value); return isFinite(v) && v > 0 ? v : 0; };
    const rec = { date: $('#t-date').value || ymd(today()), stand: num('#t-stand'), appr: num('#t-appr'), reach: num('#t-reach'), bw: num('#t-bw') };
    if (!rec.stand && !rec.appr && !rec.reach) { toast('Enter at least one measurement'); return; }
    if (editT) { const t = S.tests.find(x => x.id === editT); if (t) Object.assign(t, rec); editT = null; toast('Measurement updated'); }
    else { S.tests.push(Object.assign({ id: 't' + Date.now().toString(36), at: Date.now() }, rec)); toast('Measurement saved'); }
    ['#t-stand', '#t-appr', '#t-reach', '#t-bw'].forEach(i => $(i).value = '');
    $('#t-form-title').textContent = 'Log a test'; $('#t-save').textContent = 'Save measurement'; $('#t-cancel').hidden = true;
    commit();
  });
  $('#t-cancel').addEventListener('click', () => { editT = null; $('#t-form').reset(); $('#t-date').value = ymd(today()); $('#t-form-title').textContent = 'Log a test'; $('#t-save').textContent = 'Save measurement'; $('#t-cancel').hidden = true; });

  /* ---------------- events ---------------- */
  let confirmT = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, id = b.dataset.id;
    if (a === 'open') { openDrawer(id); return; }
    if (a === 'close-dr') return closeDrawer();
    if (a === 'close-md') return closeEx();
    if (a === 'ex') { e.preventDefault(); openEx(b.dataset.ex, b.dataset.ctx); return; }
    if (a === 'coach') { const p = b.dataset.ctx ? pid(b.dataset.ctx.split(':')[0]) : null; openCoach({ ex: b.dataset.ex, w: p ? p.w : (+b.dataset.w || 0) }); return; }
    if (a === 'start') { unlockAudio(); startWorkout(id); return; }
    if (a === 'set' || a === 'wset') {
      const wd = a === 'wset' ? S.active.id : id, i = +b.dataset.i, s = +b.dataset.s, p = pid(wd);
      const x = items(p.w, p.d)[i];
      const cur = setsOf(wd, i, x.sets); cur[s] = !cur[s];
      (S.sets[wd] = S.sets[wd] || {})[i] = cur;
      if (!cur[s] && S.exDone[wd]) delete S.exDone[wd][i];
      if (a === 'wset' && cur[s]) {
        unlockAudio();
        if (x.ss && x.ssNext) toast('Go straight into ' + EX[x.ssNext.id].n);
        else if (S.auto && restFor(x) > 0) { tSet(restFor(x)); tStart(); }
        if (cur.every(Boolean)) toast(EX[x.id].n + ' complete');
      }
      commit(); return;
    }
    if (a === 'exdone') {
      const p = pid(id), x = items(p.w, p.d)[+b.dataset.i];
      if (exIsDone(id, x)) { if (S.exDone[id]) delete S.exDone[id][x.i]; if (S.sets[id]) delete S.sets[id][x.i]; }
      else (S.exDone[id] = S.exDone[id] || {})[x.i] = true;
      commit(); return;
    }
    if (a === 'alldone') { markAllDone(id); return; }
    if (a === 'wdone') {
      if (isDone(id)) { delete S.done[id]; toast('Workout marked as not complete'); }
      else { markAllDone(id); return; }
      commit(); return;
    }
    if (a === 'd4') { S.d4[+b.dataset.w] = b.dataset.v; toast('Day 4 moved to ' + (b.dataset.v === 'sat' ? 'Saturday' : 'Friday')); commit(); return; }
    if (a === 'lvl') { S.prof.lvl = +b.dataset.v; commit(); return; }
    if (a === 'd4def') { S.d4def = b.dataset.v; commit(); return; }
    if (a === 'choice') { S.choice[b.dataset.c] = b.dataset.v; commit(); return; }
    if (a === 'calweek') { calMode = 'week'; calWS = weekStart(+b.dataset.w); calMonth = new Date(calWS.getFullYear(), calWS.getMonth(), 1); renderCal(); return; }
    if (a === 'libf') { libF = b.dataset.v; renderLib(); return; }
    if (a === 'pickw') { pickW = +b.dataset.w; renderPick(); return; }
    if (a === 'wm-close') return closeWM();
    if (a === 'wm-next') return wmGo(1);
    if (a === 'wm-prev') return wmGo(-1);
    if (a === 't-go') { T.run ? tPause() : tStart(); return; }
    if (a === 't-reset') { tSet(T.dur); return; }
    if (a === 't-add') { if (T.dur <= 0) return; if (T.run) T.end += 15000; else T.left += 15; T.dur = Math.max(T.dur, Math.ceil(T.run ? (T.end - Date.now()) / 1000 : T.left)); tPaint(); return; }
    if (a === 'install') { if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; renderView(); }); } return; }
    if (a === 't-edit') {
      const t = S.tests.find(x => x.id === id); if (!t) return; editT = id;
      $('#t-date').value = t.date; $('#t-stand').value = t.stand || ''; $('#t-appr').value = t.appr || ''; $('#t-reach').value = t.reach || ''; $('#t-bw').value = t.bw || '';
      $('#t-form-title').textContent = 'Edit measurement'; $('#t-save').textContent = 'Update measurement'; $('#t-cancel').hidden = false;
      $('#t-form').scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    if (a === 't-del') {
      if (confirmT !== 'del' + id) { confirmT = 'del' + id; b.textContent = 'Tap to confirm'; setTimeout(() => { if (confirmT === 'del' + id) { confirmT = null; if (b.isConnected) b.textContent = 'Delete'; } }, 3000); return; }
      confirmT = null; S.tests = S.tests.filter(x => x.id !== id); toast('Measurement deleted'); commit(); return;
    }
    if (a === 'reset') {
      if (confirmT !== 'reset') { confirmT = 'reset'; b.textContent = 'Tap again to erase everything'; setTimeout(() => { if (confirmT === 'reset') { confirmT = null; if (b.isConnected) b.textContent = 'Reset all progress'; } }, 3500); return; }
      confirmT = null; Object.assign(S, freshProg(S.start), { choice: S.choice, d4def: S.d4def }); if (P.builtin) { S.tests = []; } toast('Progress reset for this plan'); commit(); return;
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (modal.classList.contains('on')) closeEx(); else if (drId) closeDrawer(); else if (wmOpen()) closeWM(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
  });
  scrim.addEventListener('click', closeDrawer);
  modal.addEventListener('click', e => { if (e.target === modal) closeEx(); });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 's-name') { S.name = t.value.trim().slice(0, 30); commit(); }
    if (t.id === 's-start' && t.value) { const m = mondayOf(parse(t.value)); S.start = ymd(m); if (ymd(m) !== t.value) toast('Start moved to Monday, ' + fmt(m, { month: 'short', day: 'numeric' })); calInit(); pickW = null; commit(); }
    if (t.id === 's-squat') { S.choice.squat = t.value; commit(); }
    if (t.id === 's-power') { S.choice.power = t.value; commit(); }
    if (t.id === 's-ss') { S.ss = t.checked; commit(); }
    if (t.id === 's-auto') { S.auto = t.checked; persist(); }
    if (t.id === 's-sound') { S.sound = t.checked; persist(); }
    if (t.id === 'sp-bw') { const v = parseFloat(t.value); S.prof.bw = isFinite(v) && v > 0 ? v : 0; commit(); }
    if (t.id && t.id.startsWith('sp-w-') || t.id && t.id.startsWith('sp-r-')) { const lid = t.id.slice(5), k = t.id[3], v = parseFloat(t.value); const l = S.prof.lifts[lid] = S.prof.lifts[lid] || {}; l[k] = isFinite(v) && v > 0 ? v : 0; commit(); }
    if (t.classList.contains('used-in')) { const v = parseFloat(t.value), wd = t.dataset.id; S.used[wd] = S.used[wd] || {}; if (isFinite(v) && v > 0) S.used[wd][t.dataset.i] = { id: t.dataset.ex, lb: v }; else delete S.used[wd][t.dataset.i]; persist(); toast('Weight saved'); }
    if (t.dataset.act === 'wu' && S.active) { const id = S.active.id; (S.wu[id] = S.wu[id] || {})[t.dataset.k] = t.checked; persist(); t.closest('.wu-c').classList.toggle('on', t.checked); }
  });
  let noteT = 0;
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'dr-notes' || t.id === 'wm-notes') { const id = t.dataset.id; S.notes[id] = t.value; clearTimeout(noteT); noteT = setTimeout(persist, 400); }
    if (t.id === 'lib-q') renderLib();
  });
  $('#cv-month').addEventListener('click', () => { calMode = 'month'; calMonth = new Date(calWS.getFullYear(), calWS.getMonth(), 1); renderCal(); });
  $('#cv-week').addEventListener('click', () => { calMode = 'week'; const t = today(); calWS = (t.getMonth() === calMonth.getMonth() && t.getFullYear() === calMonth.getFullYear()) ? mondayOf(t) : mondayOf(calMonth); if (calWS < mondayOf(calMonth)) calWS = mondayOf(calMonth); renderCal(); });
  $('#cal-prev').addEventListener('click', () => { if (calMode === 'month') calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); else calWS = addDays(calWS, -7); renderCal(); });
  $('#cal-next').addEventListener('click', () => { if (calMode === 'month') calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); else calWS = addDays(calWS, 7); renderCal(); });
  $('#cal-today').addEventListener('click', () => { const t = today(); calMonth = new Date(t.getFullYear(), t.getMonth(), 1); calWS = mondayOf(t); renderCal(); });
  addEventListener('hashchange', route);

  /* ---------------- PWA ---------------- */
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (view === 'dashboard') renderView(); });
  if ('serviceWorker' in navigator && !framed && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
  }


  /* ---------------- AI coach (asks Claude when opened inside Claude) ---------------- */
  const coachEl = $('#coach'), coachLog = $('#co-log'), coachIn = $('#co-in'), coachSend = $('#co-send'), coachFab = $('#co-fab');
  const inClaude = !!(window.claude && typeof claude.use === 'function');
  let sample = null, coachState = inClaude || (window.VPAI && VPAI.hasKey()) ? 'wait' : 'off';
  let coachToolsOk = false, chat = [], coachFocus = null, coachBusy = null, coachLastFocus = null;
  try { const c = JSON.parse(localStorage.getItem('vpro.chat') || 'null'); if (Array.isArray(c)) chat = c.slice(-30); } catch (e) { }
  const saveChat = () => { try { localStorage.setItem('vpro.chat', JSON.stringify(chat.slice(-30))); } catch (e) { } };
  async function connectAI() {
    sample = null; coachToolsOk = false;
    if (inClaude) { try { sample = await claude.use('sample'); } catch (e) { sample = null; } }
    else if (window.VPAI && VPAI.hasKey()) { try { sample = await VPAI.make(); } catch (e) { sample = null; } }
    if (sample) { try { const lim = await sample.limits(); coachToolsOk = !!(lim && lim.tools); } catch (e) { coachToolsOk = false; } }
    coachState = sample ? 'on' : 'off';
    // outside Claude the coach buttons stay visible, so the athlete can find the setup
    document.body.classList.toggle('has-coach', !!sample || !inClaude);
    paintCoach(); const o = document.getElementById('ob'); if (view === 'dashboard' && !(o && o.classList.contains('on'))) renderDash();
  }
  Promise.resolve().then(connectAI); // after the rest of the app has set up

  const exList = () => Object.keys(EX).map(k => k + ' = ' + EX[k].n).join('; ');
  function dayPlan(w, d) {
    return items(w, d).map(x => {
      const g = weightFor(x.id, w), u = usedOf(wid(w, d), x.i);
      return `${EX[x.id].n} [${x.id}]: ${x.sets} x ${x.reps}, rest ${restShort(x)}, weight ${g.v}${g.sub ? ' (' + g.sub + ')' : ''}${u && u.lb ? ', logged ' + u.lb + ' lb' : ''}${x.ss ? ', superset ' + x.ss : ''}`;
    }).join('\n');
  }
  function coachContext() {
    const wn = weekNow(), w = wn.w, ph = phase(w), bw = bwNow(), nx = nextW();
    const lifts = Object.keys(LIFTS).map(k => { const l = S.prof.lifts[k]; return l && l.w ? `${LIFTS[k].n} best set ${l.w} lb x ${l.r} (estimated max ${r5(e1rm(k))} lb)` : ''; }).filter(Boolean);
    const t = tests(), t0 = t[0], tl = t[t.length - 1];
    let s = `TODAY: ${fmt(today(), { weekday: 'long', month: 'long', day: 'numeric' })}. Program start ${S.start}. ${wn.before ? 'The program has not started yet.' : wn.after ? 'The 7 weeks are over.' : ''}
STREAK: ${(k => k.cur + ' scheduled workouts in a row (best ' + k.best + ')' + (k.miss === 1 && k.cur > 0 ? ', missed the last one: one more miss resets it' : ''))(streak())}. Rule: each scheduled workout done on its day or the day after adds one; two misses in a row reset it.
CURRENT WEEK: ${w} of 7, phase "${ph.name}": ${ph.txt}
ATHLETE: ${S.name ? 'name ' + S.name + ', ' : ''}bodyweight ${bw ? bw + ' lb' : 'not entered'}, lifting experience "${LVL[S.prof.lvl || 0]}".${lifts.length ? ' Strength profile: ' + lifts.join('; ') + '.' : ' No best sets entered in the Strength profile yet.'}
${P.builtin ? `PLAN: built-in 7-week volleyball program. Day 1 main lift ${EX[S.choice.squat].n}; Day 4 power lift ${EX[S.choice.power].n}.` : `PLAN: "${P.name}" (${ND()} days a week, about ${P.dur}, ${P.season || ''}). ${P.summary || ''}`}
${S.ath ? athText() : ''}
${t0 ? `TESTS: first ${t0.date} standing ${t0.stand || '-'} in, approach ${t0.appr || '-'} in; latest ${tl.date} standing ${tl.stand || '-'} in, approach ${tl.appr || '-'} in.` : 'TESTS: none logged yet.'}
${nx ? `NEXT WORKOUT: Week ${nx.w} Day ${nx.d + 1} (${DAYS[nx.d].title}) on ${ymd(nx.date)}.` : 'All workouts are complete.'}
THIS WEEK'S WORKOUTS (weights come from the app's weight guide):
${DIDX().map(d => `Day ${d + 1}, ${DAYS[d].title}${isDone(wid(w, d)) ? ' (done)' : ''}:\n${dayPlan(w, d)}`).join('\n')}`;
    if (coachFocus) {
      const e = EX[coachFocus.ex];
      if (e) s += `\n\nTHE ATHLETE IS LOOKING AT: ${e.n} [${coachFocus.ex}]${coachFocus.w ? ' in Week ' + coachFocus.w : ''}. Muscles: ${e.mus}. Builds: ${e.abil}.\nSteps: ${e.steps.join(' ')}\nForm tips: ${e.tips.join(' ')}\nCommon mistakes: ${e.miss.join(' ')}\nApp weight guide: ${(g => g.v + (g.sub ? ' (' + g.sub + ')' : '') + '. ' + (g.note || ''))(weightFor(coachFocus.ex, coachFocus.w || w))}`;
    }
    return s;
  }
  const coachRules = () => `You are the strength and conditioning coach inside VERTICAL PRO. ${P.builtin ? 'The athlete follows the built-in 7-week volleyball program to jump higher and hit harder (4 days a week: Day 1 lower strength and jumps, Day 2 upper body and hitting power, Day 3 speed and reactive jumps, Day 4 full-body power, shoulders and core).' : `The athlete follows a personalized 7-week plan built for ${(P.sports || []).join(', ')}, ${ND()} days a week.`} Every plan lasts 7 weeks: weeks 1-2 learn the movements with moderate weights, weeks 3-5 add 5-10 lb to main lifts when technique stays solid, week 6 is the heaviest, week 7 is a deload at half the sets plus a retest.
Answer the athlete's questions about exercises, form, which weight to use, sets, reps, rest, soreness and the program.
- For weight questions, start from the app's weight guide number shown in the data and explain it simply. Adjust it from what the athlete tells you: if every rep is fast and clean with 2 or more reps left, go up 5-10 lb next time; if form breaks down or reps slow a lot, go down 5-10 lb. Jumps and throws are about speed, never grinding.
- Use the tools to look up any exercise, week or day that isn't in the data below. Exercise ids: ${exList()}.
- Be direct and practical, like a coach at the gym. Keep answers short enough to read on a phone between sets: usually 2-6 sentences or a few short bullets. Plain text only; you may use "- " bullets and **bold**, no headings or tables.
- Safety: you are not a doctor. If they describe sharp pain, joint pain, numbness, dizziness or an injury, tell them to stop that exercise and see a qualified professional, and don't prescribe through it. Never encourage training through pain.
- Stay on training, recovery, nutrition basics and volleyball. If asked something unrelated, briefly steer back.
- Don't invent app features. The athlete can change their bodyweight, experience level and best sets under Tracking > Strength profile, and log the weight they used on each exercise.`;
  const coachTools = [
    { name: 'get_exercise', description: 'Instructions, form tips, common mistakes and muscles for one exercise in the program.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Exercise id' } }, required: ['id'] },
      execute: ({ id }) => { const e = EX[id]; if (!e) throw new Error('Unknown exercise id. Valid ids: ' + Object.keys(EX).join(', ')); return { name: e.n, muscles: e.mus, builds: e.abil, steps: e.steps, tips: e.tips, mistakes: e.miss }; } },
    { name: 'get_weight', description: "The app's suggested weight for an exercise in a given week (1-7), based on the athlete's profile and what they logged.", inputSchema: { type: 'object', properties: { id: { type: 'string' }, week: { type: 'integer', minimum: 1, maximum: 7 } }, required: ['id', 'week'] },
      execute: ({ id, week }) => { if (!EX[id]) throw new Error('Unknown exercise id'); const w = Math.max(1, Math.min(7, +week || 1)), g = weightFor(id, w); return { week: w, weight: g.v, what: g.sub, how: g.note }; } },
    { name: 'get_workout', description: 'The full workout for a week (1-7) and training day number (1 to the number of days in the plan): exercises, sets, reps, rest, suggested weights and whether it is done.', inputSchema: { type: 'object', properties: { week: { type: 'integer', minimum: 1, maximum: 7 }, day: { type: 'integer', minimum: 1, maximum: 6 } }, required: ['week', 'day'] },
      execute: ({ week, day }) => { const w = Math.max(1, Math.min(7, +week || 1)), d = Math.max(1, Math.min(ND(), +day || 1)) - 1; return { title: DAYS[d].title, date: ymd(wDate(w, d)), done: isDone(wid(w, d)), plan: dayPlan(w, d) }; } }
  ];

  /* safe formatting: escape first, then allow **bold** and "- " bullets */
  function fmtAnswer(t) {
    const lines = esc(t).split('\n'); let out = '', inList = false;
    for (const raw of lines) {
      const l = raw.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,6}\s+/, '');
      const m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
      if (m) { if (!inList) { out += '<ul>'; inList = true; } out += '<li>' + m[1] + '</li>'; continue; }
      if (inList) { out += '</ul>'; inList = false; }
      out += l.trim() ? '<p>' + l + '</p>' : '';
    }
    return out + (inList ? '</ul>' : '');
  }
  const SUGG_GEN = ['What weight should I use for squats this week?', 'How do I know if a weight is too heavy?', 'My legs are sore from Day 1. Should I still do Day 2?', 'How can I jump higher on my approach?'];
  const suggFor = f => { const n = EX[f.ex] ? EX[f.ex].n : ''; return [`Is the weight for ${n} right for me?`, `What are the key form cues for ${n}?`, `What can I do instead of ${n} if I don't have the equipment?`]; };
  function paintCoach() {
    coachFab.hidden = false;
    if (!coachEl.classList.contains('on')) return;
    const f = coachFocus && EX[coachFocus.ex] ? coachFocus : null;
    $('#co-about').innerHTML = f ? `<span class="chip o">About: ${esc(EX[f.ex].n)}${f.w ? ' · Week ' + f.w : ''}</span><button type="button" class="btn sm ghost" data-act="co-unfocus">Ask about anything</button>` : '';
    let h = '';
    if (coachState === 'off') h = inClaude ? `<div class="co-note"><b>The coach isn't available right now.</b><p>Claude isn't allowed for this app at the moment. Everything else works normally.</p></div>`
      : `<div class="co-note"><b>Turn on your AI coach</b><p>Add your Anthropic API key once on this device, and the coach and AI plan design work right here. It takes about two minutes.</p><button type="button" class="btn pri sm" data-act="ai-setup">Set up the AI coach</button></div>`;
    else {
      if (!chat.length) h += `<div class="co-msg bot"><p>Hi${S.name ? ' ' + esc(S.name) : ''}! I'm your VERTICAL PRO coach. Ask me about any exercise, your form, or what weight to use. I can see your program, this week's suggested weights and your strength profile.</p></div>`;
      h += chat.map((m, k) => `<div class="co-msg ${m.role === 'user' ? 'me' : 'bot'}${m.err ? ' err' : ''}"${k === chat.length - 1 && coachBusy && m.role === 'assistant' ? ' id="co-live"' : ''}>${m.role === 'user' ? '<p>' + esc(m.content) + '</p>' : (m.content ? fmtAnswer(m.content) : '<p class="mut">Thinking…</p>')}</div>`).join('');
      if (!coachBusy && !chat.length) h += `<div class="co-sugg">${(f ? suggFor(f) : SUGG_GEN).map(q => `<button type="button" class="chip" data-act="co-q" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
      if (chat.length && !coachBusy) h += `<div style="text-align:center"><button type="button" class="btn sm ghost" data-act="co-clear">Clear chat</button></div>`;
    }
    coachLog.innerHTML = h;
    const off = coachState !== 'on';
    coachIn.disabled = off; coachSend.disabled = off && !coachBusy;
    coachSend.textContent = coachBusy ? 'Stop' : 'Send';
    coachIn.placeholder = coachState === 'wait' ? 'Connecting…' : off ? (inClaude ? 'Coach unavailable' : 'Add your API key to ask the coach') : 'Ask the coach…';
    coachLog.scrollTop = coachLog.scrollHeight;
  }
  function openCoach(focus) {
    if (focus !== undefined) coachFocus = focus;
    coachLastFocus = document.activeElement;
    coachEl.classList.add('on'); coachEl.setAttribute('aria-hidden', 'false');
    paintCoach();
    setTimeout(() => { if (!coachIn.disabled && matchMedia('(pointer:fine)').matches) coachIn.focus(); else $('#co-x').focus(); }, 60);
  }
  function aiErrMsg(c) {
    return c === 'rate_limited' ? (inClaude ? 'You’ve hit the limit for coach questions for now. Try again in a little while.' : 'Too many requests right now. Wait a minute and try again.')
      : c === 'bad_key' ? 'Your API key didn’t work. Check it in AI coach settings on the dashboard.'
        : c === 'billing' ? 'Your Anthropic account is out of credit. Add credit at console.anthropic.com, then try again.'
          : c === 'refused' ? 'The coach can’t help with that one. Try asking a different way.'
            : c === 'overloaded' ? 'The AI is busy right now. Try again in a moment.'
              : c === 'offline' ? 'You look offline. The coach needs an internet connection.'
                : 'Something went wrong reaching the coach. Please try again.';
  }
  function closeCoach() { coachEl.classList.remove('on'); coachEl.setAttribute('aria-hidden', 'true'); if (coachLastFocus && coachLastFocus.focus) coachLastFocus.focus(); }
  async function askCoach(q) {
    q = String(q || '').trim(); if (!q || coachBusy || !sample) return;
    chat.push({ role: 'user', content: q });
    const reply = { role: 'assistant', content: '' }; chat.push(reply);
    coachBusy = new AbortController(); coachIn.value = ''; paintCoach();
    const prev = chat.slice(0, -2), hist = [];
    for (let k = 0; k + 1 < prev.length; k++) if (prev[k].role === 'user' && prev[k + 1].role === 'assistant' && !prev[k + 1].err && prev[k + 1].content) { hist.push(prev[k], prev[k + 1]); k++; }
    hist.splice(0, Math.max(0, hist.length - 12));
    const input = [...hist.map(m => ({ role: m.role, content: m.content })), { role: 'user', content: coachRules() + '\n\n=== APP DATA (live) ===\n' + coachContext() + '\n=== END DATA ===\n\nAthlete\'s question: ' + q }];
    while (input.length > 1 && input[0].role !== 'user') input.shift();
    try {
      const r = await sample(input, {
        cache: false, modelTier: 'default', signal: coachBusy.signal, ...(coachToolsOk ? { tools: coachTools } : {}),
        onText: ({ text }) => { reply.content = text; const el = $('#co-live'); if (el) { el.innerHTML = fmtAnswer(text) || '<p class="mut">Thinking…</p>'; coachLog.scrollTop = coachLog.scrollHeight; } }
      });
      reply.content = (r && r.text) || reply.content || 'Sorry, I didn’t get an answer. Try asking again.';
    } catch (err) {
      const c = err && err.code;
      if (c === 'not_granted') { sample = null; coachState = 'off'; document.body.classList.remove('has-coach'); chat.splice(-2, 2); }
      else if (coachBusy && coachBusy.signal.aborted) { reply.content = (reply.content ? reply.content + '\n\n' : '') + '(Stopped)'; }
      else { const msg = aiErrMsg(c); if (err && err.text) reply.content = err.text + '\n\n(' + msg + ')'; else { reply.content = msg; reply.err = true; } }
    }
    coachBusy = null; saveChat(); paintCoach();
    if (matchMedia('(pointer:fine)').matches && !coachIn.disabled) coachIn.focus();
  }
  $('#co-form').addEventListener('submit', e => { e.preventDefault(); if (coachBusy) { coachBusy.abort(); return; } askCoach(coachIn.value); });
  coachIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#co-form').requestSubmit(); } });
  coachFab.addEventListener('click', () => openCoach());
  $('#co-x').addEventListener('click', closeCoach);
  coachEl.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'co-q') askCoach(b.dataset.q);
    if (a === 'co-unfocus') { coachFocus = null; paintCoach(); }
    if (a === 'co-clear') { chat = []; saveChat(); paintCoach(); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && coachEl.classList.contains('on')) { e.stopImmediatePropagation(); closeCoach(); } }, true);


  /* ---------------- onboarding and personalized plans ---------------- */
  const VPP = VPPlans, obEl = $('#ob');
  const STEPS = ['Sports', 'Position & goals', 'Profile', 'Review'];
  let ob = null, obGen = null;
  const blankAns = () => ({ sports: [], other: '', pos: {}, otherPos: '', goals: {}, lvl: S.prof.lvl || 0, age: '', days: 4, dur: '45', eq: [], season: '', start: '' });
  const sportName = id => id === 'other' ? (ob && ob.a.other) || 'Other sport' : (VPP.SPORTS.find(s => s.id === id) || {}).n || id;
  function athText(a) {
    a = a || S.ath; if (!a) return '';
    const goals = a.sports.map(sid => { const sp = VPP.SPORTS.find(s => s.id === sid); const g = (a.goals[sid] || []).map(gid => (sp.goals.find(x => x.id === gid) || {}).n).filter(Boolean); const ps = posList(a, sid); return `${sid === 'other' ? (a.other || 'Other sport') : sp.n}${ps.length ? ' (position: ' + ps.map(p => p.n).join(' / ') + ')' : sid === 'other' && a.otherPos ? ' (position: ' + a.otherPos + ')' : ''}: ${g.join('; ') || 'general athletic development'}`; }).join(' | ');
    const foc = a.sports.flatMap(sid => posList(a, sid).map(p => `${p.n}: ${p.f}`));
    return `ATHLETE PROFILE: sports and goals: ${goals}. Experience: ${VPP.LEVELS[a.lvl || 0]}. Age range: ${(VPP.AGES.find(x => x[0] === a.age) || [0, 'not given'])[1]}. Trains ${a.days} days a week, ${VPP.durOf(a)[1]} per session. Equipment: ${(a.eq || []).map(k => (VPP.EQUIP.find(e => e[0] === k) || [0, k])[1]).join(', ') || 'none'}. Season: ${(VPP.SEASONS.find(x => x[0] === a.season) || [0, 'not given'])[1]}.${foc.length ? ' POSITION NEEDS: ' + foc.join(' | ') + '.' : ''}`;
  }
  const posList = (a, sid) => ((a.pos || {})[sid] || []).map(pid => (VPP.POS[sid] || []).find(p => p.id === pid)).filter(Boolean);
  function openOB(step, fromProfile) {
    ob = { step: step || 0, a: S.ath ? JSON.parse(JSON.stringify(S.ath)) : blankAns(), err: '', edit: !!fromProfile };
    if (!ob.a.start) ob.a.start = ymd(nextStart());
    ob.a.pos = ob.a.pos || {}; ob.a.otherPos = ob.a.otherPos || '';
    obEl.classList.add('on'); obEl.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    paintOB();
  }
  function closeOB() {
    if (obGen) { obGen.abort(); obGen = null; }
    ob = null; obEl.classList.remove('on'); obEl.setAttribute('aria-hidden', 'true'); obEl.innerHTML = ''; document.body.style.overflow = ''; hydrate(document);
  }
  const nextStart = () => { const t = today(), d = (t.getDay() + 6) % 7; return d <= 1 ? mondayOf(t) : addDays(mondayOf(t), 7); };
  const chk = on => on ? '<span class="ob-chk" aria-hidden="true">✓</span>' : '';
  function stepValid(k) {
    const a = ob.a;
    if (k === 1) { if (!a.sports.length) return 'Pick at least one sport.'; if (a.sports.includes('other') && !a.other.trim()) return 'Type the name of your other sport.'; }
    if (k === 2) { const np = a.sports.find(s => VPP.POS[s] && !(a.pos[s] || []).length); if (np) return `Pick your position for ${sportName(np)}.`; const miss = a.sports.find(s => !(a.goals[s] || []).length); if (miss) return `Pick at least one goal for ${sportName(miss)}.`; }
    if (k === 3) { if (!a.age) return 'Choose your age range.'; if (!a.eq.length) return 'Choose your equipment, or No equipment.'; if (!a.season) return 'Choose your current season.'; }
    return '';
  }
  function optGroup(key, opts, multi, cls) {
    const v = ob.a[key];
    return `<div class="ob-opts ${cls || ''}" role="group">${opts.map(([val, lab, sub]) => { const on = multi ? v.includes(val) : String(v) === String(val); return `<button type="button" class="ob-opt${on ? ' on' : ''}" data-ob="${multi ? 'multi' : 'pick'}" data-k="${key}" data-v="${esc(val)}" aria-pressed="${on}">${chk(on)}<b>${esc(lab)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`; }).join('')}</div>`;
  }
  function posBlock(sid) {
    const P = VPP.POS[sid], a = ob.a;
    if (sid === 'other') return `<div class="ob-pos"><label class="f" for="ob-opos">Your position <span class="mut">(optional)</span></label><input type="text" id="ob-opos" maxlength="40" placeholder="For example: attack, midfield, goalie" value="${esc(a.otherPos || '')}"></div>`;
    if (!P) return '';
    const sel = a.pos[sid] || [], one = sel.length === 1 ? P.find(p => p.id === sel[0]) : null;
    return `<div class="ob-pos"><h4 class="ob-sub">Position <span class="small mut">(pick all you play)</span></h4><div class="ob-posl" role="group" aria-label="${esc(sportName(sid))} position">${P.map(p => { const on = sel.includes(p.id); return `<button type="button" class="ob-pchip${on ? ' on' : ''}" data-ob="pos" data-s="${sid}" data-v="${p.id}" aria-pressed="${on}">${on ? '✓ ' : ''}${esc(p.n)}</button>`; }).join('')}</div>
      ${one ? `<p class="small ob-pf"><b>${esc(one.n)} focus:</b> ${esc(one.f)}.</p>` : sel.length > 1 ? `<p class="small ob-pf">Your plan blends the needs of ${sel.length} positions.</p>` : ''}</div>`;
  }
  function paintOB() {
    if (!ob) return;
    const a = ob.a, k = ob.step;
    let body = '', foot = '';
    const prog = k >= 1 && k <= 4 ? `<div class="ob-steps">${STEPS.map((s, i) => `<span class="${i + 1 < k ? 'past' : i + 1 === k ? 'cur' : ''}"><i>${i + 1}</i>${s}</span>`).join('')}</div>` : '';
    if (k === 0) {
      body = `<div class="ob-welcome">
        <div class="ob-logo"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2e8bff"/><path d="M17 19l15 28 15-28" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="14" r="5" fill="#fff"/></svg></div>
        <h1>WELCOME TO <span>VERTICAL PRO</span></h1>
        <p class="ob-tag">\u201cYour performance. Your goals. Your training plan.\u201d</p>
        <p class="ob-intro">The ultimate sports training app. VERTICAL PRO builds a personalized training program around you: the sports you play, what you want to improve in each one, your experience, and how many days you can train. Every exercise comes with an animated demo, a workout mode for the gym, and progress tracking.</p>
        <div class="ob-feats"><div><b>1</b>Pick your sports</div><div><b>2</b>Choose your goals</div><div><b>3</b>Get your plan</div></div>
        <button type="button" class="btn pri big ob-cta" data-ob="go">BUILD MY TRAINING PLAN</button>
        ${S.onboarded ? '<button type="button" class="btn ghost" data-ob="close">Back to my dashboard</button>' : '<button type="button" class="btn ghost" data-ob="skip">Skip for now and use the volleyball program</button>'}
      </div>`;
    } else if (k === 1) {
      body = `<div class="ob-h"><h2>Which sports do you play?</h2><p class="mut">Pick every sport you play or want to train for.</p></div>
        <div class="ob-sports">${VPP.SPORTS.map(sp => { const on = a.sports.includes(sp.id); return `<button type="button" class="ob-sport${on ? ' on' : ''}" data-ob="sport" data-v="${sp.id}" aria-pressed="${on}">${chk(on)}<span class="ic">${VPP.ICONS[sp.id]}</span><b>${esc(sp.n)}</b></button>`; }).join('')}</div>
        ${a.sports.includes('other') ? `<div class="ob-other"><label class="f" for="ob-other">Your other sport</label><input type="text" id="ob-other" maxlength="30" placeholder="For example: lacrosse, rugby, badminton" value="${esc(a.other)}"></div>` : ''}`;
    } else if (k === 2) {
      body = `<div class="ob-h"><h2>Your position and goals</h2><p class="mut">Pick your position, then what you want to improve, for each sport. Your plan is built around both.</p></div>
        ${a.sports.map(sid => { const sp = VPP.SPORTS.find(s => s.id === sid), g = a.goals[sid] || []; return `<div class="ob-gsec"><div class="ob-gh"><span class="ic">${VPP.ICONS[sid]}</span><h3>${esc(sportName(sid))}</h3><span class="small mut">${g.length ? g.length + (g.length === 1 ? ' goal' : ' goals') : 'Choose at least one goal'}</span></div>
          ${posBlock(sid)}<h4 class="ob-sub">Goals</h4><div class="ob-goals">${sp.goals.map(x => { const on = g.includes(x.id); return `<button type="button" class="ob-goal${on ? ' on' : ''}" data-ob="goal" data-s="${sid}" data-v="${x.id}" aria-pressed="${on}">${chk(on)}${esc(x.n)}</button>`; }).join('')}</div></div>`; }).join('')}`;
    } else if (k === 3) {
      body = `<div class="ob-h"><h2>Tell us about you</h2><p class="mut">This sets your exercise choices, volume and starting weights.</p></div>
        <div class="ob-q"><h4>Experience level</h4>${optGroup('lvl', [[0, 'Beginner', 'New to structured training'], [1, 'Intermediate', '1–3 years of lifting'], [2, 'Advanced', '3+ years, solid technique']], false, 'c3')}</div>
        <div class="ob-q"><h4>Age range</h4>${optGroup('age', VPP.AGES, false, 'c5')}</div>
        <div class="ob-q"><h4>Training availability</h4>${optGroup('days', VPP.DAYSN.map(n => [n, n + ' days', 'per week']), false, 'c5')}</div>
        <div class="ob-q"><h4>Workout duration</h4>${optGroup('dur', VPP.DURS.map(d => [d[0], d[1]]), false, 'c4')}</div>
        <div class="ob-q"><h4>Available equipment <span class="small mut">(choose all that apply)</span></h4>${optGroup('eq', VPP.EQUIP, true, 'c3')}</div>
        <div class="ob-q"><h4>Current season</h4>${optGroup('season', VPP.SEASONS, false, 'c4')}</div>
        ${a.age === 'u15' ? '<p class="small ob-note">Under 15: the plan uses bodyweight and light dumbbell work, with an adult supervising any lifting.</p>' : ''}`;
    } else if (k === 4) {
      const row = (l, v) => `<div class="ob-rv"><span>${l}</span><b>${esc(v)}</b></div>`;
      body = `<div class="ob-h"><h2>Review your answers</h2><p class="mut">Check everything, then build your plan.</p></div>
        <div class="card ob-review">
          ${row('Sports', a.sports.map(sportName).join(', '))}
          ${a.sports.map(sid => { const ps = posList(a, sid); const t = ps.length ? ps.map(p => p.n).join(', ') : sid === 'other' ? a.otherPos : ''; return t ? row(sportName(sid) + ' position', t) : ''; }).join('')}
          ${a.sports.map(sid => row(sportName(sid) + ' goals', (a.goals[sid] || []).map(g => (VPP.SPORTS.find(s => s.id === sid).goals.find(x => x.id === g) || {}).n).join(', '))).join('')}
          ${row('Experience', VPP.LEVELS[a.lvl])}${row('Age range', (VPP.AGES.find(x => x[0] === a.age) || [0, ''])[1])}
          ${row('Training', a.days + ' days a week, ' + VPP.durOf(a)[1])}
          ${row('Equipment', a.eq.map(e => (VPP.EQUIP.find(x => x[0] === e) || [0, e])[1]).join(', '))}
          ${row('Season', (VPP.SEASONS.find(x => x[0] === a.season) || [0, ''])[1])}
          <div class="ob-rv"><label for="ob-start">Start date (Monday of Week 1)</label><input type="date" id="ob-start" value="${esc(a.start)}"></div>
          <div class="ob-edits">${STEPS.slice(0, 3).map((s, i) => `<button type="button" class="btn sm ghost" data-ob="jump" data-v="${i + 1}">Edit ${s.toLowerCase()}</button>`).join('')}</div>
        </div>
        <p class="small mut">${sample ? 'Your AI coach will design the plan from these answers, using exercises that all have animated demos. It takes up to a minute.' : 'The plan builder will design your plan from these answers, using exercises that all have animated demos.'}</p>`;
    } else if (k === 5) {
      body = `<div class="ob-gen"><div class="ob-spin" aria-hidden="true"></div><h2>Building your plan…</h2><p class="mut" id="ob-gen-msg">${sample ? 'Your AI coach is choosing exercises for your sports and goals.' : 'Matching exercises to your sports and goals.'}</p><p class="small mut" id="ob-gen-t"></p>
        <button type="button" class="btn ghost" data-ob="stopgen">Stop and use the quick plan</button></div>`;
    } else if (k === 6) {
      const pl = ob.plan, p7 = VPP.phasesFor(a.season);
      body = `<div class="ob-h"><span class="chip">${pl.by === 'ai' ? 'Designed by your AI coach' : 'Built by the plan builder'}</span><h2 style="margin-top:10px">${esc(pl.name)}</h2><p class="mut">${esc(pl.summary)}</p></div>
        ${ob.note ? `<p class="small ob-note">${esc(ob.note)}</p>` : ''}
        <div class="ob-phases">${p7.map(ph => `<div><b>W${ph.weeks[0]}${ph.weeks.length > 1 ? '–' + ph.weeks[ph.weeks.length - 1] : ''}</b><span>${esc(ph.name)}</span></div>`).join('')}</div>
        <div class="ob-days">${pl.days.map((d, i) => `<div class="card ob-day"><div class="ob-dh"><span class="chip o">Day ${i + 1}</span><h3>${esc(d.title)}</h3></div>
          <ol>${d.items.map(x => `<li><div class="ob-ex" data-act="ex" data-ex="${x.id}" role="button" tabindex="0" aria-label="Open ${esc(EX[x.id].n)} demonstration">${slot(x.id, 'ob-' + i + '-' + x.id, 'm')}</div><div><b>${esc(EX[x.id].n)}</b><span class="small mut">${x.sets} × ${esc(x.reps)} · rest ${x.rest >= 120 ? (x.rest / 60).toFixed(x.rest % 60 ? 1 : 0) + ' min' : x.rest + ' sec'}${x.ss ? ' · superset ' + x.ss : ''}</span>${x.note ? `<span class="small">${esc(x.note)}</span>` : ''}</div></li>`).join('')}</ol></div>`).join('')}</div>
        ${pl.tips && pl.tips.length ? `<div class="card"><h3>Coach tips</h3><ul class="ob-tips">${pl.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
        <p class="small mut">Every plan runs 7 weeks with weekly progression and a deload in Week 7. Starts ${esc(fmt(parse(a.start), { weekday: 'long', month: 'long', day: 'numeric' }))}.</p>`;
    }
    if (k >= 1 && k <= 4) foot = `<div class="ob-foot">${ob.err ? `<p class="ob-err" role="alert">${esc(ob.err)}</p>` : ''}<div class="row"><button type="button" class="btn big" data-ob="back">BACK</button><button type="button" class="btn pri big" data-ob="next">${k === 4 ? 'BUILD MY PLAN' : 'CONTINUE'}</button></div></div>`;
    if (k === 6) foot = `<div class="ob-foot"><div class="row"><button type="button" class="btn pri big" data-ob="accept">START THIS PLAN</button><button type="button" class="btn" data-ob="regen">Build it again</button><button type="button" class="btn ghost" data-ob="jump" data-v="4">Change answers</button></div></div>`;
    put(obEl, `<div class="ob-top"><div class="brand-s"><b>VERTICAL PRO</b></div>${prog}${k > 0 || S.onboarded ? `<button type="button" class="x" data-ob="close" aria-label="Close plan builder">${ICO.x}</button>` : ''}</div>
      <div class="ob-body" id="ob-body"><div class="ob-in">${body}</div></div>${foot}`);
    const ob1 = $('#ob-body'); if (ob1) ob1.scrollTop = 0;
  }

  async function buildPlan() {
    const a = ob.a, draft = VPP.generate(a);
    ob.step = 5; ob.note = ''; paintOB();
    const t0 = Date.now(), tick = setInterval(() => { const el = $('#ob-gen-t'); if (el) el.textContent = Math.round((Date.now() - t0) / 1000) + ' seconds'; }, 1000);
    let plan = null;
    if (sample) {
      obGen = new AbortController();
      const ok = VPP.available(a), cat = ok.map(id => `${id} | ${EX[id].n} | ${VPP.META[id].slot} | ${VPP.META[id].t.join(', ')}`).join('\n');
      const nEx = VPP.durOf(a)[2];
      const prompt = `You are an expert strength and conditioning coach designing a 7-week training plan inside the VERTICAL PRO app.
${athText(a)}
Design exactly ${a.days} training days, each with ${nEx} exercises (${nEx - 1} is fine for a lighter day), in the order they should be done: explosive work first, then strength, then accessories and core. Use ONLY exercise ids from this catalog (each has an animated demo in the app). Never repeat an exercise within a day. Tailor the plan to each position's needs listed above: pick exercises that build the qualities that position uses most, and write coaching notes that use that position's game situations. Match the exercises, sets, reps and rest to the athlete's sports, positions, goals, experience, age and season (in season: less volume; under 15 or beginners: simpler, lighter, technique first). Balance the week so the same muscles get recovery between hard days.
CATALOG (id | name | type | qualities):
${cat}
A rule-based draft you may improve or replace:
${JSON.stringify(draft.days.map(d => ({ title: d.title, items: d.items.map(i => [i.id, i.sets, i.reps, i.rest]) })))}
Reply with only JSON in this shape:
{"name": "short plan name", "summary": "2 sentences on what the plan targets and why", "days": [{"title": "day title, max 40 chars", "short": "1-word label", "items": [{"id": "catalog id", "sets": 3, "reps": "5", "rest": 90, "note": "one short coaching cue tied to their sport and position, or empty", "ss": "A only if paired with the next exercise as a superset, else omit"}]}], "tips": ["3 short tips for this athlete"]}
Rest is in seconds. Reps is text such as "5", "6 per leg", "30 sec" or "15 yd".`;
      try {
        const res = await sample.json(prompt, { modelTier: 'default', signal: obGen.signal, cache: false });
        const v = VPP.validate(res, draft, a);
        if (v) { plan = Object.assign(v, { by: 'ai' }); if (v.fixes) ob.note = `The coach suggested ${v.fixes} exercise${v.fixes > 1 ? 's' : ''} the app can\u2019t demo or that didn\u2019t fit your equipment, so those were swapped for matching ones.`; }
        else ob.note = 'The AI plan didn\u2019t come back in a usable shape, so this plan comes from the built-in plan builder.';
      } catch (e) {
        const c = e && e.code;
        if (c === 'not_granted' || c === 'sampling_disabled') ob.note = 'Claude wasn\u2019t allowed for this app, so the built-in plan builder made this plan.';
        else if (c === 'cancelled') ob.note = '';
        else if (c === 'rate_limited') ob.note = 'You\u2019ve hit your Claude usage limit for now, so the built-in plan builder made this plan. You can build it again with AI later.';
        else if (c === 'bad_key' || c === 'billing' || c === 'offline') ob.note = aiErrMsg(c).replace(/\.$/, '') + '. The built-in plan builder made this plan for now.';
        else ob.note = 'The AI coach couldn\u2019t be reached, so the built-in plan builder made this plan.';
      }
      obGen = null;
    }
    clearInterval(tick);
    if (!ob) return;
    ob.plan = plan || Object.assign({}, draft, { by: 'rules', tips: [] });
    ob.step = 6; paintOB();
  }
  function acceptPlan() {
    const a = ob.a, pl = ob.plan, id = 'p' + Date.now().toString(36);
    S.plans[id] = {
      id, name: pl.name, summary: pl.summary, tips: pl.tips || [], by: pl.by, created: Date.now(),
      sports: VPP.sportNames(a), pos: VPP.posText(a) || a.otherPos || '', dur: VPP.durOf(a)[1].replace(' minutes', ' min'), eq: VPP.eqSet(a).concat(a.eq.includes('gym') ? ['gym'] : []),
      season: (VPP.SEASONS.find(x => x[0] === a.season) || [0, ''])[1], level: VPP.LEVELS[a.lvl], age: a.age,
      days: pl.days.map(d => ({ title: d.title, sh: d.sh, items: d.items.map(x => { const o = { id: x.id, sets: x.sets, reps: x.reps, rest: x.rest }; if (x.note) o.note = x.note; if (x.ss) o.ss = x.ss; return o; }) })),
      warmup: VPP.warmupFor(a), phases: VPP.phasesFor(a.season)
    };
    S.ath = JSON.parse(JSON.stringify(a)); S.onboarded = true; S.prof.lvl = a.lvl;
    const start = a.start && /^\d{4}-\d{2}-\d{2}$/.test(a.start) ? ymd(mondayOf(parse(a.start))) : ymd(nextStart());
    closeOB();
    switchPlan(id, start);
    location.hash = '#dashboard'; route();
    toast('Your new plan is ready');
  }
  obEl.addEventListener('click', e => {
    const b = e.target.closest('[data-ob]'); if (!b || !ob) return;
    const act = b.dataset.ob, a = ob.a;
    if (act === 'go') { ob.step = 1; ob.err = ''; return paintOB(); }
    if (act === 'skip') { S.onboarded = true; persist(); return closeOB(); }
    if (act === 'close') { if (!S.onboarded) { S.onboarded = true; persist(); } return closeOB(); }
    if (act === 'sport') { const v = b.dataset.v, i = a.sports.indexOf(v); if (i >= 0) a.sports.splice(i, 1); else a.sports.push(v); ob.err = ''; paintOB(); if (v === 'other' && i < 0) { const inp = $('#ob-other'); if (inp) inp.focus(); } return; }
    if (act === 'pos') { const g = a.pos[b.dataset.s] = a.pos[b.dataset.s] || [], i = g.indexOf(b.dataset.v); if (i >= 0) g.splice(i, 1); else g.push(b.dataset.v); ob.err = ''; return paintOB(); }
    if (act === 'goal') { const g = a.goals[b.dataset.s] = a.goals[b.dataset.s] || [], i = g.indexOf(b.dataset.v); if (i >= 0) g.splice(i, 1); else g.push(b.dataset.v); ob.err = ''; return paintOB(); }
    if (act === 'pick') { const k = b.dataset.k; a[k] = (k === 'lvl' || k === 'days') ? +b.dataset.v : b.dataset.v; ob.err = ''; return paintOB(); }
    if (act === 'multi') {
      const k = b.dataset.k, v = b.dataset.v, arr = a[k], i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1); else { if (v === 'none') arr.length = 0; else { const n = arr.indexOf('none'); if (n >= 0) arr.splice(n, 1); } arr.push(v); }
      ob.err = ''; return paintOB();
    }
    if (act === 'back') { ob.err = ''; ob.step = ob.step === 1 ? 0 : ob.step - 1; return paintOB(); }
    if (act === 'next') {
      const err = stepValid(ob.step); if (err) { ob.err = err; return paintOB(); }
      Object.keys(a.goals).forEach(s => { if (!a.sports.includes(s)) delete a.goals[s]; });
      if (ob.step === 4) return buildPlan();
      ob.step++; ob.err = ''; return paintOB();
    }
    if (act === 'jump') { ob.step = +b.dataset.v; ob.err = ''; return paintOB(); }
    if (act === 'stopgen') { if (obGen) obGen.abort(); return; }
    if (act === 'regen') return buildPlan();
    if (act === 'accept') return acceptPlan();
  });
  obEl.addEventListener('input', e => {
    if (!ob) return;
    if (e.target.id === 'ob-other') ob.a.other = e.target.value;
    if (e.target.id === 'ob-opos') ob.a.otherPos = e.target.value;
    if (e.target.id === 'ob-start') ob.a.start = e.target.value;
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && ob && S.onboarded && !modal.classList.contains('on')) { e.stopImmediatePropagation(); closeOB(); } }, true);

  /* plans card on the dashboard */
  function plansCard() {
    const list = [BUILTIN].concat(Object.values(S.plans).sort((x, y) => (y.created || 0) - (x.created || 0)));
    return `<div class="card" id="plans-card"><div class="sect-h"><div><h3>Your training plans</h3><p class="small mut">${S.ath ? esc(athText().replace('ATHLETE PROFILE: ', '').split('. Experience')[0].replace('sports and goals: ', '')) : 'Build a plan for your sports, goals and schedule.'}</p></div><div class="row" style="gap:8px"><button type="button" class="btn pri sm" data-act="plan-new">Build a new plan</button>${S.ath ? '<button type="button" class="btn sm ghost" data-act="plan-profile">Edit athlete profile</button>' : ''}</div></div>
      <div class="plans">${list.map(pl => { const on = (pl.builtin ? 'vp' : pl.id) === S.plan; return `<div class="plan${on ? ' on' : ''}"><div><b>${esc(pl.name)}</b><span class="small mut">${pl.builtin ? '7 weeks · 4 days a week · volleyball jump and hitting power' : `7 weeks · ${pl.days.length} days a week · ${esc(pl.dur)} · ${esc((pl.sports || []).join(', '))}${pl.pos ? ' · ' + esc(pl.pos) : ''}`}</span></div><div class="row" style="gap:8px">${on ? '<span class="chip">Active</span>' : `<button type="button" class="btn sm" data-act="plan-use" data-id="${pl.builtin ? 'vp' : pl.id}">Switch to this plan</button>`}${pl.builtin ? '' : `<button type="button" class="btn sm ghost" data-act="plan-del" data-id="${pl.id}" aria-label="Delete ${esc(pl.name)}">Delete</button>`}</div></div>`; }).join('')}</div>
      <p class="small mut" style="margin-top:10px">Each plan keeps its own calendar and workout history. Your performance tests are shared.</p></div>`;
  }
  let delT = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'plan-new') { openOB(S.ath ? 1 : 0); return; }
    if (a === 'plan-profile') { openOB(1, true); return; }
    if (a === 'plan-use') { switchPlan(b.dataset.id); toast('Switched plans'); return; }
    if (a === 'plan-del') {
      if (delT !== b.dataset.id) { delT = b.dataset.id; b.textContent = 'Tap again to delete'; setTimeout(() => { if (delT === b.dataset.id) { delT = null; if (b.isConnected) b.textContent = 'Delete'; } }, 3500); return; }
      delT = null; deletePlan(b.dataset.id); toast('Plan deleted'); return;
    }
  });
  if (!S.onboarded) openOB(0);

  route();
  if (S.active && pid(S.active.id) && location.hash === '#workout') startWorkout(S.active.id);
}
