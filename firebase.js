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
      listUsers: async () => [],
      getTeachers: async () => ['mock@example.com'], setTeachers: async () => {},
      listStudents: async () => [], setStudentEmail: async () => {},
      myStudent: async () => ({ studentId: '1', name: '강민준', number: 1 }), myVotes: async () => ({}),
      sendCheck: async () => {}, sendVote: async () => {}, pullInputs: async () => ({ checks: [], votes: [] }), deleteChecks: async () => {},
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
  const teachersRef = fs.doc('config/teachers');
  // shortcut: db 항목(students, attendance …) 하나가 Firestore 문서 하나(1MB 한도). 학급 1개 규모엔 충분, 넘치면 항목을 쪼갤 것
  const lastSaved = {}; // 항목별로 마지막에 저장한 JSON — 바뀐 항목만 다시 씀

  window.Cloud = {
    configured: true,
    // 로그인할 때마다 계정을 기록해 둠 → 선생님이 설정에서 '가입한 계정' 목록으로 보고 역할을 지정
    onUser: (cb) => auth.onAuthStateChanged((u) => {
      if (u) fs.doc('users/' + u.uid).set({ email: (u.email || '').toLowerCase(), name: u.displayName || '', at: Date.now() }).catch(() => {});
      cb(u);
    }),
    async listUsers() { return (await fs.collection('users').get()).docs.map(d => d.data()).sort((a, b) => b.at - a.at); },
    signIn: () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' })), // 항상 계정 선택 창을 띄움
    signOut: () => auth.signOut(),
    async loadDb() {
      // 선생님 목록이 없으면 처음 로그인한 계정으로 만들고, 있으면 규칙이 목록에 없는 계정의 읽기를 거절함 (firestore.rules 의 isTeacher 와 짝)
      const email = (auth.currentUser.email || '').toLowerCase();
      const t = await teachersRef.get();
      if (!t.exists) await teachersRef.set({ emails: [email] });
      const snap = await dbCol.get();
      const out = { ...DEFAULT_DB };
      snap.forEach(d => { try { out[d.id] = JSON.parse(d.data().json); lastSaved[d.id] = d.data().json; } catch (e) { console.error('데이터를 읽지 못함:', d.id, e); } });
      return out;
    },
    // ----- 학생 계정 (선생님이 등록) / 학생이 보내는 활동 완료·투표
    async listStudents() { return (await fs.collection('students').get()).docs.map(d => ({ email: d.id, ...d.data() })); },
    async setStudentEmail(stu, email) { // stu = { studentId, name, number }, email 이 빈 값이면 등록 해제
      const old = await fs.collection('students').where('studentId', '==', stu.studentId).get();
      for (const d of old.docs) if (d.id !== email) await d.ref.delete();
      if (email) await fs.doc('students/' + email).set(stu);
    },
    async myStudent() { const d = await fs.doc('students/' + auth.currentUser.email.toLowerCase()).get(); return d.exists ? d.data() : null; },
    async myVotes() {
      const s = await fs.collection('votes').where('uid', '==', auth.currentUser.uid).get();
      return Object.fromEntries(s.docs.map(d => [d.data().pollId, d.data().option]));
    },
    sendCheck: (activityId, studentId) => fs.doc(`checks/${activityId}_${studentId}`).set({ activityId, studentId, at: Date.now() }),
    sendVote: (pollId, option) => fs.doc(`votes/${pollId}_${auth.currentUser.uid}`).set({ pollId, option, uid: auth.currentUser.uid }),
    async pullInputs() {
      const [c, v] = await Promise.all([fs.collection('checks').get(), fs.collection('votes').get()]);
      return { checks: c.docs.map(d => ({ id: d.id, ...d.data() })), votes: v.docs.map(d => d.data()) };
    },
    deleteChecks: async (ids) => { for (const id of ids) await fs.doc('checks/' + id).delete(); },
    getTeachers: async () => (await teachersRef.get()).data().emails,
    setTeachers: (emails) => teachersRef.update({ emails }),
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
