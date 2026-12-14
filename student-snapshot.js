/* 학생 화면(QR)에 보여줄 내용만 골라 담는 함수
   전화번호·알레르기·생일·출결·학생 기록·비밀번호·API 키는 절대 넣지 않음 (아래에 적은 항목만 골라 담음) */
(function (root) {
  // 학교·학급·교사 이름은 설정(settings)에서 가져옴. atpt/schul 은 학생 화면이 급식을 찾을 NEIS 코드
  function classLabel(s) {
    s = s || {};
    return { school: s.schoolName || '', klass: [s.grade && s.grade + '학년', s.classNo && s.classNo + '반'].filter(Boolean).join(' '),
      teacher: s.teacherName ? s.teacherName + ' 선생님' : '', mark: s.grade && s.classNo ? s.grade + '·' + s.classNo : '', atpt: s.neisAtpt || '', schul: s.neisSchul || '' };
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function weekStart(d) { var x = new Date(d); var day = x.getDay(); x.setDate(x.getDate() - (day === 0 ? 6 : day - 1)); x.setHours(0, 0, 0, 0); return x; }

  function build(db, now) {
    db = db || {};
    var students = db.students || [], weeklyPlans = db.weeklyPlans || {}, ddays = db.ddays || [];
    var announcements = db.announcements || [], quickLinks = db.quickLinks || [], settings = db.settings || {};
    var ws = weekStart(now || new Date());
    var plans = {};
    [-7, 0, 7, 14].forEach(function (off) {
      var d = new Date(ws); d.setDate(d.getDate() + off);
      var k = isoDate(d), wk = weeklyPlans[k];
      if (!wk) return;
      plans[k] = {};
      Object.keys(wk).forEach(function (day) {
        var periods = wk[day];
        if (!periods || typeof periods !== 'object') return;
        plans[k][day] = {};
        Object.keys(periods).forEach(function (p) {
          var v = periods[p];
          if (v && (v.subject || v.content)) plans[k][day][p] = { subject: v.subject || '', content: v.content || '' };
        });
      });
    });
    var ranked = students.slice().sort(function (a, b) { return (b.points || 0) - (a.points || 0); }).slice(0, 5);
    return {
      v: 1,
      label: classLabel(settings),
      weeklyPlans: plans,
      ddays: ddays.map(function (e) { return { name: e.name, date: e.date, emoji: e.emoji || '' }; }),
      announcements: announcements.map(function (n) { return { id: n.id, title: n.title, content: n.content || '', type: n.type || 'general', date: n.date }; }),
      thermometer: { total: students.reduce(function (s, x) { return s + (x.points || 0); }, 0), goal: settings.thermometerGoal || 1500, reward: settings.thermometerReward || '' },
      ranking: ranked.map(function (s) { return { name: s.name, points: s.points || 0 }; }),
      // 투표/설문: 진행 중인 것만 (질문·항목·표 수. 누가 냈는지는 원래 기록되지 않음)
      polls: (db.polls || []).filter(function (p) { return p && p.isActive !== false && Array.isArray(p.options); }).map(function (p) {
        return { id: String(p.id), question: p.question, options: p.options.slice(), votes: p.options.map(function (_, i) { return (p.votes && p.votes[i]) || 0; }) };
      }),
      // 활동 목록(학생이 '끝냈어요'를 보낼 대상): 최근 것부터 최대 30개, 완료한 학생 id 포함
      activities: (db.assignments || []).filter(function (a) { return a.subject === '활동'; })
        .sort(function (a, b) { return new Date(b.createdAt || 0) - new Date(a.createdAt || 0); }).slice(0, 30)
        .map(function (a) { return { id: String(a.id), title: a.title, type: a.type || '과제', date: (a.createdAt || a.dueDate || '').slice(0, 10), done: Object.keys(a.submissions || {}).filter(function (k) { return a.submissions[k]; }) }; }),
      links: quickLinks.filter(function (l) { return /^https?:\/\//i.test(l.url || ''); }).map(function (l) { return { id: l.id, title: l.title, url: l.url, icon: l.icon || '', desc: l.desc || '' }; }),
    };
  }

  root.StudentSnapshot = { build: build, classLabel: classLabel };
})(typeof window !== 'undefined' ? window : globalThis);
