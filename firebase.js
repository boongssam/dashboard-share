/* Firebase 연결 — 로그인(구글), 학급 데이터(Firestore db/*), 학생 화면용 공개 데이터(public/snapshot)
   주소 끝에 ?mock=1 이면 Firebase 없이 가짜 데이터로 동작 */
(function () {
  const DEFAULT_DB = window.LocalStore.DEFAULT_DB;

  if (window.MOCK_DB) {
    const read = () => { try { return JSON.parse(sessionStorage.getItem('mockDb')) || window.MOCK_DB; } catch { return window.MOCK_DB; } };
    window.Cloud = {
      configured: true,
      onUser: (cb) => { cb({ email: 'mock@example.com' }); return () => {}; },
      signIn: async () => {}, signOut: async () => {},
      loadDb: async () => ({ ...DEFAULT_DB, ...read() }),
      saveDb: async (db) => { try { sessionStorage.setItem('mockDb', JSON.stringify(db)); } catch {} },
      publish: async (snap) => { try { sessionStorage.setItem('mockSnap', JSON.stringify(snap)); } catch {} },
      getSnapshot: async () => { try { return JSON.parse(sessionStorage.getItem('mockSnap')); } catch { return null; } },
    };
    return;
  }

  const cfg = window.FIREBASE_CONFIG || {};
  const configured = !!cfg.apiKey && !/^YOUR_/.test(cfg.apiKey) && !!window.firebase;
  if (!configured) { window.Cloud = { configured: false }; return; }

  firebase.initializeApp(cfg);
  const auth = firebase.auth();
  const fs = firebase.firestore();
  const dbCol = fs.collection('db');
  const pubDoc = fs.doc('public/snapshot');
  // shortcut: db 항목(students, attendance …) 하나가 Firestore 문서 하나(1MB 한도). 학급 1개 규모엔 충분, 넘치면 항목을 쪼갤 것
  const lastSaved = {}; // 항목별로 마지막에 저장한 JSON — 바뀐 항목만 다시 씀

  window.Cloud = {
    configured: true,
    onUser: (cb) => auth.onAuthStateChanged(cb),
    signIn: () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' })), // 항상 계정 선택 창을 띄움
    signOut: () => auth.signOut(),
    async loadDb() {
      // 처음 로그인한 계정을 주인으로 등록, 다른 계정이면 거절 (firestore.rules 의 isOwner 와 짝)
      const ownerRef = fs.doc('config/owner'), uid = auth.currentUser.uid;
      const owner = await ownerRef.get();
      if (!owner.exists) await ownerRef.set({ uid, email: auth.currentUser.email || '' });
      else if (owner.data().uid !== uid) throw Object.assign(new Error('not-owner'), { code: 'permission-denied' });
      const snap = await dbCol.get();
      const out = { ...DEFAULT_DB };
      snap.forEach(d => { try { out[d.id] = JSON.parse(d.data().json); lastSaved[d.id] = d.data().json; } catch (e) { console.error('데이터를 읽지 못함:', d.id, e); } });
      return out;
    },
    async saveDb(db) {
      for (const k of Object.keys(db)) {
        const json = JSON.stringify(db[k]);
        if (json === lastSaved[k]) continue;
        await dbCol.doc(k).set({ json });
        lastSaved[k] = json;
      }
    },
    publish: (snap) => pubDoc.set({ json: JSON.stringify(snap), updatedAt: snap.updatedAt }),
    async getSnapshot() {
      const d = await pubDoc.get();
      return d.exists ? JSON.parse(d.data().json) : null;
    },
  };
})();
