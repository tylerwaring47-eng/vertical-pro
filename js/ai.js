/* VERTICAL PRO: AI outside Claude.
   When the app is not opened through its Claude link, the athlete can add their own
   Anthropic API key. The key is kept only in this browser's storage (never in backups
   or sync), and requests go straight from the phone to the Anthropic API.
   This exposes the same small interface the app uses inside Claude:
   sample(messages, { onText, signal, tools }) -> { text }, sample.json(prompt, opts), sample.limits(). */
(function () {
  const KEY = 'vpro.aikey', MODEL = 'claude-opus-5-5';
  const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const setKey = k => { try { localStorage.setItem(KEY, k); } catch (e) { } };
  const clearKey = () => { try { localStorage.removeItem(KEY); } catch (e) { } };
  const looksLikeKey = k => /^sk-ant-[A-Za-z0-9_\-]{20,}$/.test(k);

  let loading = null;
  function loadSDK() {
    if (window.Anthropic) return Promise.resolve();
    if (!loading) loading = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'js/anthropic-sdk.js'; s.async = true;
      s.onload = () => res(); s.onerror = () => { loading = null; rej({ code: 'offline' }); };
      document.head.appendChild(s);
    });
    return loading;
  }
  const client = key => new window.Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 });
  // Refused requests are retried on a fallback model chosen by the API.
  const BASE = { model: MODEL, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };

  function mapErr(e, signal) {
    if ((signal && signal.aborted) || (e && e.name === 'APIUserAbortError')) return { code: 'cancelled' };
    const A = window.Anthropic;
    if (A && e instanceof A.APIError) {
      const msg = String(e.message || '');
      if (e.status === 401 || e.status === 403) return { code: 'bad_key' };
      if (e.status === 429) return { code: 'rate_limited' };
      if (e.status === 400 && /credit|billing|balance/i.test(msg)) return { code: 'billing' };
      if (e.status === 529 || e.status >= 500) return { code: 'overloaded' };
      if (e.status === undefined) return { code: 'offline' };
      return { code: 'error', message: msg };
    }
    return { code: 'offline' };
  }
  // tool inputs stream in as they are written, so check them before running a tool
  function badInput(schema, input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return true;
    for (const k of (schema.required || [])) if (!(k in input)) return true;
    for (const [k, p] of Object.entries(schema.properties || {})) {
      if (!(k in input)) continue;
      const v = input[k];
      if (p.type === 'string' && typeof v !== 'string') return true;
      if (p.type === 'integer' && !(Number.isInteger(v) || (typeof v === 'string' && /^\d+$/.test(v)))) return true;
    }
    return false;
  }

  async function make() {
    const key = getKey(); if (!key) return null;
    await loadSDK();
    const c = client(key);
    async function sample(input, opts) {
      opts = opts || {};
      const tools = opts.tools || [];
      const apiTools = tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema, eager_input_streaming: true }));
      const messages = input.map(m => ({ role: m.role, content: m.content }));
      let text = '', retries = 0;
      for (let turn = 0; turn < 8; turn++) {
        const before = text;
        let msg;
        try {
          const stream = c.beta.messages.stream(Object.assign({}, BASE, {
            max_tokens: opts.maxTokens || 8000, output_config: { effort: opts.effort || 'low' }, messages
          }, apiTools.length ? { tools: apiTools } : {}), { signal: opts.signal });
          stream.on('text', d => { text += d; if (opts.onText) opts.onText({ text }); });
          msg = await stream.finalMessage(); retries = 0;
        } catch (e) {
          const m = mapErr(e, opts.signal);
          // a dropped connection or unreadable tool input: try the turn again
          if (m.code === 'offline' && !(window.Anthropic && e instanceof window.Anthropic.APIError) && retries++ < 2 && !(opts.signal && opts.signal.aborted)) { text = before; continue; }
          throw Object.assign(m, { text });
        }
        if (msg.stop_reason === 'refusal') throw { code: 'refused', text };
        if (msg.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: msg.content }); continue; }
        const uses = msg.content.filter(b => b.type === 'tool_use');
        if (msg.stop_reason !== 'tool_use' || !uses.length) return { text };
        messages.push({ role: 'assistant', content: msg.content });
        const results = [];
        for (const u of uses) {
          const t = tools.find(x => x.name === u.name);
          if (!t) { results.push({ type: 'tool_result', tool_use_id: u.id, is_error: true, content: 'Unknown tool' }); continue; }
          if (badInput(t.inputSchema, u.input)) { results.push({ type: 'tool_result', tool_use_id: u.id, is_error: true, content: JSON.stringify({ INVALID_JSON: JSON.stringify(u.input) }) }); continue; }
          try { results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(await t.execute(u.input)) }); }
          catch (e) { results.push({ type: 'tool_result', tool_use_id: u.id, is_error: true, content: String((e && e.message) || e) }); }
        }
        messages.push({ role: 'user', content: results });
        if (text && !/\n\n$/.test(text)) text += '\n\n';
      }
      return { text };
    }
    sample.json = async (prompt, opts) => {
      opts = opts || {};
      const r = await sample([{ role: 'user', content: prompt }], { signal: opts.signal, effort: 'medium', maxTokens: 16000 });
      const t = String(r.text || '').replace(/```(?:json)?/g, '');
      const a = t.indexOf('{'), b = t.lastIndexOf('}');
      if (a < 0 || b <= a) throw { code: 'bad_json' };
      try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { throw { code: 'bad_json' }; }
    };
    sample.limits = async () => ({ tools: true });
    return sample;
  }

  // check a key with one very small request before saving it
  async function test(key) {
    await loadSDK();
    try {
      await client(key).beta.messages.create(Object.assign({}, BASE, { max_tokens: 64, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with the word OK.' }] }));
      return { ok: true };
    } catch (e) { return Object.assign({ ok: false }, mapErr(e)); }
  }

  window.VPAI = { getKey, setKey, clearKey, hasKey: () => !!getKey(), looksLikeKey, make, test };
})();
