/* Alencar's Home — login e dados compartilhados.
   Dentro do claude.ai usa o banco do próprio Claude; no GitHub Pages usa o Supabase
   (tabela home_docs); sem nenhum dos dois, guarda só neste aparelho.
   Expõe window.HomeStore.ready → Promise<{db, me, mode, nome(k)}>.
   db imita a API do Claude: db.doc('col/id').set/get/delete/onSnapshot e db.collection('col').onSnapshot. */
(function () {
  const C = window.HOME_CONFIG || {};
  const PEOPLE = C.pessoas || { a: { nome: 'Julia' }, b: { nome: 'Paulinho' } };
  const LS = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } }, del(k) { try { localStorage.removeItem(k) } catch (e) { } } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const split = p => { const a = p.split('/'); const id = a.pop(); return [a.join('/'), id] };
  const snap = (id, d) => ({ id, exists: d != null, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
  const nome = k => (PEOPLE[k] && PEOPLE[k].nome) || (k === 'a' ? 'Julia' : 'Paulinho');

  /* ---------- Supabase ---------- */
  function supaDb(sb) {
    const ls = []; let ch = null;
    const on = l => { ls.push(l); if (!ch) ch = sb.channel('home_docs').on('postgres_changes', { event: '*', schema: 'public', table: 'home_docs' }, p => { const row = p.eventType === 'DELETE' ? p.old : p.new; if (!row) return; ls.forEach(x => { if (x.col === row.col) x.fn(p.eventType, row) }) }).subscribe(); return () => { const i = ls.indexOf(l); if (i >= 0) ls.splice(i, 1) } };
    const api = {
      doc(path) {
        const [col, id] = split(path);
        return {
          async set(data) { const { error } = await sb.from('home_docs').upsert({ col, id, data, updated_at: new Date().toISOString() }); if (error) throw error },
          async delete() { const { error } = await sb.from('home_docs').delete().match({ col, id }); if (error) throw error },
          async get() { const { data, error } = await sb.from('home_docs').select('data').match({ col, id }).maybeSingle(); if (error) throw error; return snap(id, data ? data.data : null) },
          onSnapshot(cb, err) {
            let cur = null;
            sb.from('home_docs').select('data').match({ col, id }).maybeSingle().then(({ data, error }) => { if (error) { err && err(error); return } cur = data ? data.data : null; cb(snap(id, cur)) });
            return on({ col, fn(ev, row) { if (row.id !== id) return; cur = ev === 'DELETE' ? null : row.data; cb(snap(id, cur)) } });
          }
        };
      },
      collection(col) {
        return {
          doc: id => api.doc(col + '/' + id),
          onSnapshot(cb, err) {
            const m = new Map(); const emit = () => cb({ docs: [...m].map(([id, d]) => snap(id, d)), metadata: { fromCache: false } });
            sb.from('home_docs').select('id,data').eq('col', col).limit(10000).then(({ data, error }) => { if (error) { err && err(error); return } data.forEach(r => m.set(r.id, r.data)); emit() });
            return on({ col, fn(ev, row) { if (ev === 'DELETE') m.delete(row.id); else m.set(row.id, row.data); emit() } });
          }
        };
      }
    };
    return api;
  }

  /* ---------- só neste aparelho ---------- */
  function localDb() {
    const KEY = 'home_local_docs'; let all = {}; try { all = JSON.parse(LS.get(KEY) || '{}') } catch (e) { }
    const ls = []; const persist = () => LS.set(KEY, JSON.stringify(all));
    const fire = col => ls.forEach(l => { if (l.col === col) l.fn() });
    const api = {
      doc(path) {
        const [col, id] = split(path);
        return {
          async set(d) { (all[col] = all[col] || {})[id] = JSON.parse(JSON.stringify(d)); persist(); fire(col) },
          async delete() { if (all[col]) delete all[col][id]; persist(); fire(col) },
          async get() { return snap(id, all[col] && all[col][id] || null) },
          onSnapshot(cb) { const fn = () => cb(snap(id, all[col] && all[col][id] || null)); const l = { col, fn }; ls.push(l); setTimeout(fn, 0); return () => ls.splice(ls.indexOf(l), 1) }
        };
      },
      collection(col) {
        return {
          doc: id => api.doc(col + '/' + id),
          onSnapshot(cb) { const fn = () => cb({ docs: Object.entries(all[col] || {}).map(([id, d]) => snap(id, d)), metadata: { fromCache: false } }); const l = { col, fn }; ls.push(l); setTimeout(fn, 0); return () => ls.splice(ls.indexOf(l), 1) }
        };
      }
    };
    return api;
  }

  /* ---------- tela de entrada ---------- */
  const css = `.hs-login{position:fixed;inset:0;z-index:100;background:#101214;color:#fff;display:flex;flex-direction:column;justify-content:center;padding:32px max(8vw,24px);font-family:Inter,system-ui,sans-serif}
.hs-login h1{font:700 clamp(44px,13vw,72px)/.95 "Inter Tight",Inter,sans-serif;margin:0;letter-spacing:-.01em}
.hs-login p{color:#b9c2c9;margin:14px 0 30px;max-width:32ch;font-size:16px}
.hs-who{display:grid;gap:12px;max-width:420px}
.hs-who button{display:flex;align-items:center;gap:14px;border:1px solid #2a3035;background:#1b1f22;color:#fff;border-radius:20px;padding:14px 16px;min-height:72px;text-align:left;font:600 18px Inter,sans-serif;cursor:pointer}
.hs-av{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font:700 18px "Inter Tight",Inter,sans-serif;flex:none;background:#fff;color:#101214}.hs-av.b{background:#8c99a3}
.hs-pw{display:grid;gap:10px;max-width:420px}
.hs-pw input{border:1px solid #2a3035;background:#1b1f22;color:#fff;border-radius:16px;padding:14px;font:16px Inter,sans-serif;min-height:52px}
.hs-pw .go{border:0;background:#fff;color:#101214;border-radius:16px;min-height:52px;font:700 16px Inter,sans-serif;cursor:pointer}
.hs-pw .back{border:0;background:transparent;color:#98a3ab;font:600 14px Inter,sans-serif;cursor:pointer;min-height:40px}
.hs-err{color:#ff8a80;font-size:14px;min-height:20px}`;
  function overlay(withPassword, sb) {
    return new Promise(resolve => {
      const st = document.createElement('style'); st.textContent = css; document.head.append(st);
      const el = document.createElement('div'); el.className = 'hs-login'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Entrar');
      document.body.append(el);
      const pickView = () => {
        el.innerHTML = `<h1>Alencar's<br>Home</h1><p>Finanças, tarefas, agenda, inglês e mandarim da casa. Quem está entrando?</p><div class="hs-who">${['a', 'b'].map(k => `<button data-k="${k}"><span class="hs-av ${k === 'b' ? 'b' : ''}">${esc(nome(k)[0])}</span>${esc(nome(k))}</button>`).join('')}</div>`;
        el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => withPassword ? pwView(b.dataset.k) : done(b.dataset.k));
      };
      const pwView = k => {
        const em = PEOPLE[k] && PEOPLE[k].email;
        el.innerHTML = `<h1>Oi, ${esc(nome(k))}</h1><p>Digite sua senha para entrar.</p><form class="hs-pw"><input type="email" name="e" placeholder="E-mail" value="${esc(em || '')}" ${em ? 'hidden' : ''} autocomplete="username"><input type="password" name="p" placeholder="Senha" autocomplete="current-password" autofocus><div class="hs-err"></div><button class="go">Entrar</button><button type="button" class="back">‹ Voltar</button></form>`;
        const f = el.querySelector('form'); f.querySelector('.back').onclick = pickView;
        setTimeout(() => f.p.focus(), 50);
        f.onsubmit = async e => {
          e.preventDefault(); const err = f.querySelector('.hs-err'); err.textContent = 'Entrando…';
          const { error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
          if (error) { err.textContent = 'E-mail ou senha não conferem.'; return }
          done(k);
        };
      };
      const done = k => { LS.set('ha_user', k); el.remove(); resolve(k) };
      pickView();
    });
  }

  /* ---------- início ---------- */
  async function boot() {
    // 1) dentro do claude.ai
    const wait = /github\.io$/.test(location.hostname) ? 0 : 3000;
    for (let t = 0; t < wait && !window.claude; t += 100) await sleep(100);
    if (window.claude && window.claude.use) {
      let db = null; try { db = await window.claude.use('db') } catch (e) { }
      if (db) { let me = LS.get('ha_user'); if (me !== 'a' && me !== 'b') me = await overlay(false); return { db, me, mode: 'claude' } }
    }
    // 2) GitHub Pages + Supabase
    if (C.supabaseUrl && C.supabaseAnonKey) {
      if (!window.supabase) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js'; s.onload = r; s.onerror = j; document.head.append(s) }).catch(() => { });
      if (window.supabase) {
        const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
        HomeStore.client = sb;
        const { data } = await sb.auth.getSession();
        let me = LS.get('ha_user');
        const email = data && data.session && data.session.user.email;
        if (email) { const k = ['a', 'b'].find(k => (PEOPLE[k].email || '').toLowerCase() === email.toLowerCase()); if (k) me = k }
        if (!email || (me !== 'a' && me !== 'b')) me = await overlay(true, sb);
        return { db: supaDb(sb), me, mode: 'supabase' };
      }
    }
    // 3) só neste aparelho
    let me = LS.get('ha_user'); if (me !== 'a' && me !== 'b') me = await overlay(false);
    return { db: localDb(), me, mode: 'local' };
  }

  const HomeStore = {
    nome,
    people: PEOPLE,
    client: null,
    async logout() { LS.del('ha_user'); try { if (HomeStore.client) await HomeStore.client.auth.signOut() } catch (e) { } location.reload() }
  };
  HomeStore.ready = new Promise(r => { const go = () => boot().then(r); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go) });
  window.HomeStore = HomeStore;
})();
