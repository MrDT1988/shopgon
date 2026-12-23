/* Giả lập Firebase tối thiểu cho test giao diện LK (không mạng). Dữ liệu chung giữa các tab qua localStorage 'mockdb'. */
(function () {
  const K = 'mockdb', load = () => JSON.parse(localStorage.getItem(K) || '{}'), save = (d) => localStorage.setItem(K, JSON.stringify(d));
  const subs = [];
  const notify = () => subs.forEach(s => s());
  window.addEventListener('storage', (e) => { if (e.key === K) notify(); });
  const auth = { currentUser: null, cbs: [] };
  const users = { 'chu@lk.test': { uid: 'uChu', pw: '123456' }, 'nv@lk.test': { uid: 'uNv', pw: '123456' } };
  const docObj = (path, data) => ({ id: path.split('/').pop(), exists: () => data !== undefined, data: () => data, metadata: { hasPendingWrites: false } });
  const getPath = (path) => load()[path];
  const role = () => { const u = auth.currentUser; if (!u) return null; const n = load()['nv/' + u.uid]; return n && !n.khoa ? n.q : null; };
  const canRead = (col) => { const q = role(); if (['von', 'vonpk', 'nhatky'].includes(col)) return q === 'chu' || q === 'ql'; return !!q || col === 'nv'; };
  window.FB = {
    initializeApp: (c, name) => ({ name: name || 'main' }), deleteApp: async () => {},
    getAuth: (app) => app && app.name !== 'main' ? { sub: true } : auth,
    setPersistence: async () => {}, browserLocalPersistence: {},
    onAuthStateChanged: (a, cb) => { auth.cbs.push(cb); const s = localStorage.getItem('mockuser'); auth.currentUser = s ? JSON.parse(s) : null; setTimeout(() => cb(auth.currentUser), 0); return () => {}; },
    signInWithEmailAndPassword: async (a, e, p) => { const u = users[e]; if (!u || u.pw !== p) throw { code: 'auth/invalid-credential' }; auth.currentUser = { uid: u.uid, email: e }; localStorage.setItem('mockuser', JSON.stringify(auth.currentUser)); auth.cbs.forEach(cb => cb(auth.currentUser)); },
    signOut: async () => { auth.currentUser = null; localStorage.removeItem('mockuser'); auth.cbs.forEach(cb => cb(null)); },
    createUserWithEmailAndPassword: async (a, e, p) => { const uid = 'u' + Math.random().toString(36).slice(2, 7); users[e] = { uid, pw: p }; return { user: { uid } }; },
    initializeFirestore: () => ({}), persistentLocalCache: () => ({}), persistentMultipleTabManager: () => ({}),
    doc: (db, path) => ({ path }), collection: (db, col) => ({ col, wh: [] }),
    query: (c, ...w) => ({ col: c.col, wh: w }), where: (f, op, v) => ({ f, op, v }),
    getDoc: async (ref) => docObj(ref.path, getPath(ref.path)),
    setDoc: async (ref, data) => { const d = load(); d[ref.path] = data; save(d); notify(); },
    increment: (n) => ({ __inc: n }), serverTimestamp: () => Date.now(),
    onSnapshot: (ref, opt, cb, err) => {
      if (typeof opt === 'function') { err = cb; cb = opt; }
      const run = () => {
        if (ref.path) return cb(docObj(ref.path, getPath(ref.path)));
        if (!canRead(ref.col)) return err && err({ code: 'permission-denied' });
        const d = load(), docs = Object.keys(d).filter(p => p.startsWith(ref.col + '/') && p.split('/').length === 2).map(p => ({ ...d[p], __id: p.split('/')[1] })).filter(x => (ref.wh || []).every(w => w.op === '>=' ? x[w.f] >= w.v : w.op === '<=' ? x[w.f] <= w.v : x[w.f] === w.v));
        cb({ docs: docs.map(x => ({ id: x.__id, data: () => { const { __id, ...r } = x; return r; }, metadata: { hasPendingWrites: false } })) });
      };
      subs.push(run); setTimeout(run, 0); return () => { const i = subs.indexOf(run); if (i >= 0) subs.splice(i, 1); };
    },
    getDocs: (ref) => new Promise((ok, no) => { let un = null; un = window.FB.onSnapshot(ref, (sn) => { ok(sn); setTimeout(() => un && un(), 0); }, (e) => no(e)); }),
    writeBatch: () => {
      const ops = [];
      return {
        set: (ref, data, o) => ops.push(['set', ref.path, data, o]), update: (ref, data) => ops.push(['update', ref.path, data]),
        commit: async () => {
          const d = load(), q = role();
          for (const [op, path, data, o] of ops) {
            const col = path.split('/')[0];
            if (['von', 'vonpk'].includes(col) && !(q === 'chu' || q === 'ql')) throw { code: 'permission-denied' };
            const cur = d[path] || {};
            const nx = op === 'set' && !(o && o.merge) ? {} : { ...cur };
            Object.entries(data).forEach(([k, v]) => { nx[k] = v && v.__inc !== undefined ? (Number(cur[k]) || 0) + v.__inc : v; });
            if (op === 'update' && !d[path]) throw { code: 'not-found' };
            d[path] = nx;
          }
          save(d); notify();
        }
      };
    },
  };
})();
