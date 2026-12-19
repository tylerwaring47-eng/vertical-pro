/* VERTICAL PRO account sync outside Claude, using Supabase (email + password sign-in).
   Each athlete has one row in the vp_state table; row-level security lets people read
   and write only their own row. */
(function () {
  const cfg = window.VP_CONFIG || {};
  const configured = !!(cfg.supabaseUrl && cfg.supabaseKey);
  let sb = null, loading = null, onChange = null;

  function loadLib() {
    if (window.supabaseCreateClient) return Promise.resolve();
    if (!loading) loading = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'js/supabase.js'; s.async = true;
      s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('offline')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  async function client() {
    if (sb) return sb;
    await loadLib();
    sb = window.supabaseCreateClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'vpro.auth' } });
    sb.auth.onAuthStateChange((ev, session) => { if (onChange) setTimeout(() => onChange(ev, session ? session.user : null), 0); });
    return sb;
  }
  function friendly(err) {
    const m = String((err && (err.message || err.error_description)) || err || '');
    if (/invalid login credentials/i.test(m)) return 'Wrong email or password.';
    if (/already registered|already been registered|user_already_exists/i.test(m)) return 'That email already has an account. Log in instead.';
    if (/email not confirmed/i.test(m)) return 'Confirm your email first (check your inbox), then log in.';
    if (/password.*(at least|short|characters)|weak_password/i.test(m)) return 'Use a password with at least 6 characters.';
    if (/valid email|invalid.*email|email_address_invalid/i.test(m)) return 'Enter a valid email address.';
    if (/rate limit|too many|over_email_send_rate/i.test(m)) return 'Too many tries. Wait a few minutes and try again.';
    if (/fetch|network|offline|load failed/i.test(m)) return 'Couldn\u2019t reach the sync server. Check your internet connection.';
    return m || 'Something went wrong. Please try again.';
  }
  const ok = r => { if (r.error) throw r.error; return r.data; };

  const api = {
    configured,
    onAuth(fn) { onChange = fn; },
    async init() { if (!configured) return null; const c = await client(); const { data } = await c.auth.getSession(); return (data && data.session && data.session.user) || null; },
    async signIn(email, password) { const c = await client(); return ok(await c.auth.signInWithPassword({ email, password })).user; },
    async signUp(email, password) { const c = await client(); const d = ok(await c.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } })); return { user: d.session ? d.user : null, confirm: !d.session }; },
    async signOut() { const c = await client(); await c.auth.signOut(); },
    async resetPassword(email) { const c = await client(); ok(await c.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })); },
    async setPassword(password) { const c = await client(); ok(await c.auth.updateUser({ password })); },
    async load(userId) { const c = await client(); const d = ok(await c.from('vp_state').select('data, updated').eq('user_id', userId).maybeSingle()); return d ? { data: d.data, updated: Number(d.updated) || 0 } : null; },
    async save(userId, state) { const c = await client(); ok(await c.from('vp_state').upsert({ user_id: userId, data: state, updated: state.updated || Date.now() }, { onConflict: 'user_id' })); },
    friendly
  };
  window.VPCloud = api;
})();
