// 学習履歴・苦手問題・模擬試験結果の永続化と合格判定ロジック
window.IPAStorage = (() => {
  const KEY = 'ipa_master_state_v1';

  const defaultStudyTime = () => ({
    totalSec: 0,
    dailySec: {}, // { 'YYYY-MM-DD': seconds }
    bySection: { cards: 0, qa: 0, qb: 0, mock: 0 },
    byDomain: {}  // { domainId: seconds }
  });

  const defaultNotes = () => ([
    {
      id: 'note_exec_pitch',
      tag: '上層部説明',
      title: '上層部向け：取得を目指す3つの国家試験（SG・FE・MG）の説明',
      updatedAt: Date.now(),
      body: `## 取得を目指す3つの国家試験（経済産業省所管・情報処理技術者試験）

- **SG｜情報セキュリティマネジメント** ＝ **会社の情報を守る**（情報漏えい・サイバー攻撃・内部不正から守り安全にIT活用）
- **FE｜基本情報技術者** ＝ **ITの仕組みを理解する**（システムの企画・開発・運用を自社で判断できる基礎知識）
- **MG｜高度情報技術マネジメント（2027年秋以降新設）** ＝ **ITで会社を変革する**（IT・AIを活用した経営戦略・業務改革・投資判断・組織変革）

### 1. 情報セキュリティマネジメント（SG）
企業の情報管理や情報セキュリティを担う管理者のための資格。ISO（品質・環境・安全衛生）と同様に、情報セキュリティを組織的に管理するための資格。
- 顧客情報や営業秘密の漏えい防止
- ランサムウェアによる工場の操業停止への対策
- 社員の情報セキュリティ教育・生成AIの安全な利用ルール策定
- 外部システム業者・委託先の管理、事故発生時の対応体制整備

### 2. 基本情報技術者（FE）
ITシステムの構築・運用に必要な基礎知識を体系的に身につける資格。設備管理者がメーカー見積りを判断できるように、ITも専門業者任せにせず自社で判断するための知識。
- 社内業務アプリの企画・開発、システム業者の提案・見積り評価
- 業務の自動化・データ一元管理・AIを利用したシステム開発
- システムトラブル発生時の原因把握

### 3. 高度情報技術マネジメント（MG：2027年秋以降新設予定）
経営課題をIT・デジタル技術で解決し、企業変革を推進する人材のための高度国家試験（旧ST・PM・SM・AU領域を包含）。経営者・管理職の仕事に最も直結。
- 全社的なDX戦略策定・IT/AI投資効果の評価
- 部門横断の業務改革・属人化業務の標準化・人手不足対応の業務再設計
- システム導入プロジェクト管理・部分最適ではなく全体最適の推進

### 4. 例：事務業務のAI自動化における役割の違い
- **SG（守る力）**：顧客情報をAIに入力して問題ないか、どう安全に運用するか
- **FE（作る・理解する力）**：どのようなシステム構成にすれば自動化できるか
- **MG（経営に生かす力）**：どの業務から自動化し、どれだけ投資し、削減した時間・人員をどう活用するか

### 5. 上層部にそのまま説明する場合のトーク例
現在、当社の業務効率化やDX推進に必要な知識を体系的に身につけるため、3つの国家試験の合格を目指しています。
1つ目は「情報セキュリティマネジメント」です。情報漏えいやサイバー攻撃から会社を守り、ITやAIを安全に活用するための管理能力を身につけるものです。
2つ目は「基本情報技術者」です。ITシステムの仕組みを理解し、システムの導入や開発を外部業者任せにせず、自社でも適切に判断できるようになるためのものです。
3つ目は、2027年秋以降に新設される予定の「高度情報技術マネジメント」です。ITやAIを単なる便利な道具としてではなく、経営課題の解決、生産性の向上、組織全体の業務改革に結びつけるための高度な知識を身につけるものです。
資格取得そのものが目的ではなく、情報を安全に管理する能力、ITを理解し活用する能力、そしてITを経営に生かす能力を身につけ、当社の継続的な業務改善と企業価値の向上につなげることを目的としています。`
    }
  ]);

  const defaultState = () => ({
    activeCourse: 'sg',
    streak: { count: 0, lastDate: null },
    dailyGoal: 20,
    dailyLog: {}, // { 'YYYY-MM-DD': count }
    notes: defaultNotes(),
    courses: {
      sg: {
        terms: {},     // { termId: { status: 'again'|'fuzzy'|'mastered', count, lastAt } }
        questions: {}, // { qId: { attempts, correct, lastCorrect, wrongFlag, lastAt } }
        mocks: [],     // [ { date, mode, total, correct, score1000, rate, domainStats, passed } ]
        studyTime: defaultStudyTime(),
        lookupHistory: [], // [ { key, termId, term, query, count, lastAt } ]
        highlights: {},    // { itemId: [ { text, color } ] }
        customTerms: [],   // [ { id, domain, rank, term, reading, meaning, tip, createdAt } ]
        recalls: {},       // { qId: { status: 'ng'|'fuzzy'|'ok', count, lastAt } }
        cardQas: {}        // { termId: [ { id, q, a, model, createdAt } ] }
      }
    }
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  }

  let onChangeListener = null;

  function setOnChange(fn) {
    onChangeListener = typeof fn === 'function' ? fn : null;
  }

  function save(state, silent = false) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      if (!silent && onChangeListener) onChangeListener(state);
    } catch (e) {
      console.warn('localStorage save failed', e);
    }
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function ensureCourse(state, courseId) {
    if (!state.courses[courseId]) {
      state.courses[courseId] = { terms: {}, questions: {}, mocks: [], studyTime: defaultStudyTime() };
    }
    if (!state.courses[courseId].studyTime) {
      state.courses[courseId].studyTime = defaultStudyTime();
    }
    if (!state.courses[courseId].studyTime.bySection) {
      state.courses[courseId].studyTime.bySection = { cards: 0, qa: 0, qb: 0, mock: 0 };
    }
    if (!state.courses[courseId].studyTime.byDomain) {
      state.courses[courseId].studyTime.byDomain = {};
    }
    if (!state.courses[courseId].studyTime.dailySec) {
      state.courses[courseId].studyTime.dailySec = {};
    }
    if (!Array.isArray(state.courses[courseId].lookupHistory)) {
      state.courses[courseId].lookupHistory = [];
    }
    if (!state.courses[courseId].highlights || typeof state.courses[courseId].highlights !== 'object') {
      state.courses[courseId].highlights = {};
    }
    if (!Array.isArray(state.courses[courseId].customTerms)) {
      state.courses[courseId].customTerms = [];
    }
    if (!state.courses[courseId].recalls || typeof state.courses[courseId].recalls !== 'object') {
      state.courses[courseId].recalls = {};
    }
    return state.courses[courseId];
  }

  function recordRecall(courseId, qId, status) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const prev = c.recalls[qId] || { count: 0 };
    c.recalls[qId] = {
      status, // 'ng' | 'fuzzy' | 'ok'
      count: prev.count + 1,
      lastAt: Date.now()
    };
    touchActivity(state, 1);
    save(state);
    return state;
  }

  function getRecalls(courseId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    return c.recalls;
  }

  function getCustomTerms(courseId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    return c.customTerms;
  }

  function addCustomTerm(courseId, { term, reading, domain, rank, meaning, tip }) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const created = {
      id: 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      domain: domain || 'sec-basic',
      rank: rank || 'A',
      term: String(term || '').trim(),
      reading: String(reading || '').trim(),
      meaning: String(meaning || '').trim() || '（解説メモ未記入）',
      tip: String(tip || '').trim() || '自分で追加したマイ単語カード',
      isCustom: true,
      createdAt: Date.now()
    };
    c.customTerms.unshift(created);
    save(state);
    return created;
  }

  function deleteCustomTerm(courseId, termId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    c.customTerms = c.customTerms.filter((t) => t.id !== termId);
    save(state);
    return c.customTerms;
  }

  function addHighlight(courseId, itemId, text, color = 'yellow') {
    const clean = String(text || '').trim();
    if (!itemId || clean.length < 1 || clean.length > 400) return [];
    const state = load();
    const c = ensureCourse(state, courseId);
    const list = c.highlights[itemId] || [];
    const existing = list.find((h) => h.text === clean);
    if (existing) {
      existing.color = color;
    } else {
      list.push({ text: clean, color });
    }
    c.highlights[itemId] = list;
    save(state);
    return list;
  }

  function removeHighlight(courseId, itemId, text) {
    const state = load();
    const c = ensureCourse(state, courseId);
    if (!c.highlights[itemId]) return [];
    c.highlights[itemId] = c.highlights[itemId].filter((h) => h.text !== text);
    if (c.highlights[itemId].length === 0) delete c.highlights[itemId];
    save(state);
    return c.highlights[itemId] || [];
  }

  function getHighlights(courseId, itemId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    return c.highlights[itemId] || [];
  }

  function recordLookup(courseId, { termId = null, term = '', query = '' }) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const key = termId ? `term:${termId}` : `q:${query.trim().toLowerCase()}`;
    if (!key || key === 'q:') return c.lookupHistory;
    const idx = c.lookupHistory.findIndex((x) => x.key === key);
    let count = 1;
    if (idx >= 0) {
      count = (c.lookupHistory[idx].count || 1) + 1;
      c.lookupHistory.splice(idx, 1);
    }
    c.lookupHistory.unshift({
      key,
      termId,
      term: term || query.trim(),
      query: query.trim(),
      count,
      lastAt: Date.now()
    });
    if (c.lookupHistory.length > 60) {
      c.lookupHistory = c.lookupHistory.slice(0, 60);
    }
    save(state);
    return c.lookupHistory;
  }

  function getLookupHistory(courseId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    return c.lookupHistory;
  }

  function removeLookup(courseId, key) {
    const state = load();
    const c = ensureCourse(state, courseId);
    c.lookupHistory = c.lookupHistory.filter((x) => x.key !== key);
    save(state);
    return c.lookupHistory;
  }

  function clearLookupHistory(courseId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    c.lookupHistory = [];
    save(state);
    return [];
  }

  function addStudySeconds(courseId, section, domainId, sec) {
    if (!sec || sec <= 0) return;
    const state = load();
    const c = ensureCourse(state, courseId);
    const st = c.studyTime;
    const today = todayStr();
    st.totalSec = (st.totalSec || 0) + sec;
    st.dailySec[today] = (st.dailySec[today] || 0) + sec;
    if (section && st.bySection[section] !== undefined) {
      st.bySection[section] += sec;
    }
    if (domainId) {
      st.byDomain[domainId] = (st.byDomain[domainId] || 0) + sec;
    }
    save(state);
    return st;
  }

  function getStudyTime(courseId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const st = c.studyTime;
    return {
      todaySec: st.dailySec[todayStr()] || 0,
      totalSec: st.totalSec || 0,
      bySection: { ...st.bySection },
      byDomain: { ...st.byDomain }
    };
  }

  function touchActivity(state, amount = 1) {
    const today = todayStr();
    state.dailyLog[today] = (state.dailyLog[today] || 0) + amount;
    if (state.streak.lastDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      if (state.streak.lastDate === yStr) {
        state.streak.count += 1;
      } else {
        state.streak.count = 1;
      }
      state.streak.lastDate = today;
    }
  }

  function recordTerm(courseId, termId, status) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const prev = c.terms[termId] || { count: 0 };
    c.terms[termId] = {
      status,
      count: prev.count + 1,
      lastAt: Date.now()
    };
    touchActivity(state, 1);
    save(state);
    return state;
  }

  function recordAnswer(courseId, qId, isCorrect) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const prev = c.questions[qId] || { attempts: 0, correct: 0, wrongFlag: false };
    c.questions[qId] = {
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      lastCorrect: isCorrect,
      wrongFlag: isCorrect ? false : true,
      lastAt: Date.now()
    };
    touchActivity(state, 1);
    save(state);
    return state;
  }

  function toggleWeak(courseId, qId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const prev = c.questions[qId] || { attempts: 0, correct: 0, lastCorrect: null, wrongFlag: false };
    prev.wrongFlag = !prev.wrongFlag;
    c.questions[qId] = prev;
    save(state);
    return prev.wrongFlag;
  }

  function recordMock(courseId, mockResult) {
    const state = load();
    const c = ensureCourse(state, courseId);
    c.mocks.unshift(mockResult);
    if (c.mocks.length > 30) c.mocks = c.mocks.slice(0, 30);
    save(state);
    return state;
  }

  function setActiveCourse(courseId) {
    const state = load();
    state.activeCourse = courseId;
    save(state);
    return state;
  }

  // 分野別・総合の合格判定指標を計算
  function computeAnalytics(courseId, termsList, qaList, qbList) {
    const state = load();
    const c = ensureCourse(state, courseId);
    const course = window.IPA_COURSES[courseId];
    const allQuestions = [...qaList, ...qbList];

    // 用語集計
    let termsMastered = 0;
    let termsFuzzy = 0;
    let termsAgain = 0;
    termsList.forEach((t) => {
      const rec = c.terms[t.id];
      if (!rec) return;
      if (rec.status === 'mastered') termsMastered++;
      else if (rec.status === 'fuzzy') termsFuzzy++;
      else if (rec.status === 'again') termsAgain++;
    });

    // 分野別集計
    const domainStats = {};
    course.domains.forEach((d) => {
      domainStats[d.id] = {
        id: d.id,
        name: d.name,
        group: d.group,
        weight: d.weight,
        totalQ: 0,
        attemptedQ: 0,
        lastCorrectQ: 0,
        totalAttempts: 0,
        totalCorrect: 0,
        weakCount: 0,
        rate: null
      };
    });

    let weakIds = [];
    let totalAttemptedQ = 0;
    let totalLastCorrectQ = 0;

    allQuestions.forEach((q) => {
      const st = domainStats[q.domain];
      if (!st) return;
      st.totalQ++;
      const rec = c.questions[q.id];
      if (rec && rec.attempts > 0) {
        st.attemptedQ++;
        totalAttemptedQ++;
        st.totalAttempts += rec.attempts;
        st.totalCorrect += rec.correct;
        if (rec.lastCorrect) {
          st.lastCorrectQ++;
          totalLastCorrectQ++;
        }
      }
      if (rec && rec.wrongFlag) {
        st.weakCount++;
        weakIds.push(q.id);
      }
    });

    // 各分野の正答率（直近の正誤ベース）
    let weightedSum = 0;
    let weightedTotal = 0;
    let minDomainRate = 100;
    let allDomainsAttempted = true;

    Object.values(domainStats).forEach((st) => {
      if (st.attemptedQ > 0) {
        st.rate = Math.round((st.lastCorrectQ / st.attemptedQ) * 100);
        weightedSum += st.rate * st.weight;
        weightedTotal += st.weight;
        if (st.rate < minDomainRate) minDomainRate = st.rate;
      } else {
        st.rate = null;
        allDomainsAttempted = false;
      }
    });

    const coverageRate = allQuestions.length > 0
      ? Math.round((totalAttemptedQ / allQuestions.length) * 100)
      : 0;
    const overallRate = totalAttemptedQ > 0
      ? Math.round((totalLastCorrectQ / totalAttemptedQ) * 100)
      : 0;

    // 予想スコア（1000点換算）：直近模試と普段の演習を加味
    const latestMock = c.mocks[0] || null;
    const baseRate = weightedTotal > 0 ? Math.round(weightedSum / weightedTotal) : 0;
    let estimatedScore = 0;
    if (latestMock && totalAttemptedQ > 0) {
      estimatedScore = Math.round((latestMock.score1000 * 0.6) + (baseRate * 10 * 0.4));
    } else if (latestMock) {
      estimatedScore = latestMock.score1000;
    } else {
      // カバー率が低い段階では過大評価しないよう係数をかける
      const reliability = Math.min(1, 0.55 + (coverageRate / 100) * 0.45);
      estimatedScore = Math.round(baseRate * 10 * reliability);
    }

    // 合格判定ラベル
    let verdict = { level: 'start', label: '学習スタート', desc: 'まずは単語帳や科目Aから全分野を一周してみましょう。' };
    if (totalAttemptedQ >= 10) {
      if (coverageRate >= 70 && overallRate >= 80 && allDomainsAttempted && minDomainRate >= 65 && latestMock && latestMock.rate >= 80) {
        verdict = { level: 'safe', label: '合格確実ライン', desc: '全分野で弱点がなく、模試でも80%以上を達成！本番でも十分合格できます。' };
      } else if (estimatedScore >= 650 && overallRate >= 70) {
        verdict = { level: 'likely', label: '合格圏内', desc: '合格基準（600点）を上回るペースです。苦手分野を潰し、模試80%を目指しましょう。' };
      } else if (estimatedScore >= 550) {
        verdict = { level: 'close', label: 'あと一歩', desc: '基礎は定着しつつあります。65%未満の分野と間違いリストを重点復習しましょう。' };
      } else {
        verdict = { level: 'build', label: '基礎固め中', desc: 'まずは用語カードで頻出キーワードを覚え、科目Aの解説を読み込みましょう。' };
      }
    }

    return {
      todayCount: state.dailyLog[todayStr()] || 0,
      dailyGoal: state.dailyGoal,
      streak: state.streak.count,
      studyTime: {
        todaySec: c.studyTime.dailySec[todayStr()] || 0,
        totalSec: c.studyTime.totalSec || 0,
        bySection: { ...c.studyTime.bySection },
        byDomain: { ...c.studyTime.byDomain }
      },
      termsTotal: termsList.length,
      termsMastered,
      termsFuzzy,
      termsAgain,
      questionsTotal: allQuestions.length,
      totalAttemptedQ,
      coverageRate,
      overallRate,
      estimatedScore,
      verdict,
      weakIds,
      domainStats,
      mocks: c.mocks
    };
  }

  function ensureNotes(state) {
    if (!Array.isArray(state.notes)) {
      state.notes = defaultNotes();
    }
    return state.notes;
  }

  function getNotes() {
    const state = load();
    const notes = ensureNotes(state);
    save(state);
    return notes;
  }

  function saveNote({ id, title, tag, body }) {
    const state = load();
    const notes = ensureNotes(state);
    const now = Date.now();
    if (id) {
      const idx = notes.findIndex((n) => n.id === id);
      if (idx >= 0) {
        notes[idx] = { ...notes[idx], title, tag: tag || 'メモ', body, updatedAt: now };
        save(state);
        return notes[idx];
      }
    }
    const created = {
      id: 'note_' + now + '_' + Math.floor(Math.random() * 1000),
      tag: tag || 'メモ',
      title: title || '無題のメモ',
      body: body || '',
      updatedAt: now
    };
    notes.unshift(created);
    save(state);
    return created;
  }

  function deleteNote(id) {
    const state = load();
    const notes = ensureNotes(state);
    state.notes = notes.filter((n) => n.id !== id);
    save(state);
    return state.notes;
  }

  // クラウドデータとローカルデータを安全にマージ（0秒や空データで上書きされない）
  function mergeFromCloud(remote) {
    if (!remote || typeof remote !== 'object') return load();
    const local = load();

    // dailyLog（日別解答数）
    const mergedDailyLog = { ...(remote.dailyLog || {}), ...(local.dailyLog || {}) };
    Object.keys(mergedDailyLog).forEach((d) => {
      mergedDailyLog[d] = Math.max(local.dailyLog?.[d] || 0, remote.dailyLog?.[d] || 0);
    });

    // streak
    const lStreak = local.streak || { count: 0, lastDate: null };
    const rStreak = remote.streak || { count: 0, lastDate: null };
    const mergedStreak = (rStreak.lastDate || '') > (lStreak.lastDate || '')
      ? rStreak
      : (lStreak.lastDate === rStreak.lastDate
        ? { count: Math.max(lStreak.count || 0, rStreak.count || 0), lastDate: lStreak.lastDate }
        : lStreak);

    // notes（IDごとに新しい方を採用）
    const noteMap = new Map();
    (Array.isArray(remote.notes) ? remote.notes : []).forEach((n) => noteMap.set(n.id, n));
    (Array.isArray(local.notes) ? local.notes : []).forEach((n) => {
      const prev = noteMap.get(n.id);
      if (!prev || (n.updatedAt || 0) >= (prev.updatedAt || 0)) noteMap.set(n.id, n);
    });
    const mergedNotes = Array.from(noteMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    // courses
    const courseIds = new Set([...Object.keys(local.courses || {}), ...Object.keys(remote.courses || {})]);
    const mergedCourses = {};
    courseIds.forEach((cid) => {
      const lc = ensureCourse({ courses: { [cid]: local.courses?.[cid] } }, cid);
      const rc = ensureCourse({ courses: { [cid]: remote.courses?.[cid] } }, cid);

      // terms
      const terms = { ...rc.terms };
      Object.entries(lc.terms || {}).forEach(([tid, lt]) => {
        const rt = terms[tid];
        if (!rt || (lt.lastAt || 0) >= (rt.lastAt || 0)) terms[tid] = lt;
      });

      // questions
      const questions = { ...rc.questions };
      Object.entries(lc.questions || {}).forEach(([qid, lq]) => {
        const rq = questions[qid];
        if (!rq || (lq.lastAt || 0) >= (rq.lastAt || 0)) questions[qid] = lq;
      });

      // mocks（日付＋モードで重複排除）
      const mockMap = new Map();
      [...(rc.mocks || []), ...(lc.mocks || [])].forEach((m) => {
        mockMap.set(`${m.date}_${m.mode}_${m.score1000}`, m);
      });
      const mocks = Array.from(mockMap.values()).slice(0, 30);

      // studyTime（大きい方を採用して学習時間の消失を防ぐ）
      const dailySec = {};
      new Set([...Object.keys(lc.studyTime.dailySec || {}), ...Object.keys(rc.studyTime.dailySec || {})]).forEach((d) => {
        dailySec[d] = Math.max(lc.studyTime.dailySec?.[d] || 0, rc.studyTime.dailySec?.[d] || 0);
      });
      const bySection = { cards: 0, qa: 0, qb: 0, mock: 0 };
      Object.keys(bySection).forEach((s) => {
        bySection[s] = Math.max(lc.studyTime.bySection?.[s] || 0, rc.studyTime.bySection?.[s] || 0);
      });
      const byDomain = {};
      new Set([...Object.keys(lc.studyTime.byDomain || {}), ...Object.keys(rc.studyTime.byDomain || {})]).forEach((d) => {
        byDomain[d] = Math.max(lc.studyTime.byDomain?.[d] || 0, rc.studyTime.byDomain?.[d] || 0);
      });
      const sumDaily = Object.values(dailySec).reduce((a, b) => a + b, 0);
      const totalSec = Math.max(lc.studyTime.totalSec || 0, rc.studyTime.totalSec || 0, sumDaily);

      // lookupHistory
      const lMap = new Map();
      [...(rc.lookupHistory || []), ...(lc.lookupHistory || [])].forEach((h) => {
        const prev = lMap.get(h.key);
        if (!prev) lMap.set(h.key, { ...h });
        else {
          lMap.set(h.key, {
            ...(h.lastAt >= prev.lastAt ? h : prev),
            count: Math.max(h.count || 1, prev.count || 1)
          });
        }
      });
      const lookupHistory = Array.from(lMap.values()).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)).slice(0, 60);

      // highlights
      const highlights = {};
      new Set([...Object.keys(lc.highlights || {}), ...Object.keys(rc.highlights || {})]).forEach((iid) => {
        const hMap = new Map();
        [...(rc.highlights?.[iid] || []), ...(lc.highlights?.[iid] || [])].forEach((h) => hMap.set(h.text, h));
        if (hMap.size > 0) highlights[iid] = Array.from(hMap.values());
      });

      // customTerms（マイ単語カード）
      const ctMap = new Map();
      [...(rc.customTerms || []), ...(lc.customTerms || [])].forEach((ct) => ctMap.set(ct.id, ct));
      const customTerms = Array.from(ctMap.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      // recalls（講座：思い出す判定履歴）
      const recalls = { ...(rc.recalls || {}) };
      Object.entries(lc.recalls || {}).forEach(([qid, lrec]) => {
        const rrec = recalls[qid];
        if (!rrec || (lrec.lastAt || 0) >= (rrec.lastAt || 0)) recalls[qid] = lrec;
      });

      // cardQas（単語帳AI質問＆応答履歴）
      const cardQas = {};
      new Set([...Object.keys(lc.cardQas || {}), ...Object.keys(rc.cardQas || {})]).forEach((tid) => {
        const qMap = new Map();
        [...(rc.cardQas?.[tid] || []), ...(lc.cardQas?.[tid] || [])].forEach((item) => {
          if (item && item.id) qMap.set(item.id, item);
        });
        if (qMap.size > 0) {
          cardQas[tid] = Array.from(qMap.values()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        }
      });

      mergedCourses[cid] = {
        terms,
        questions,
        mocks,
        studyTime: { totalSec, dailySec, bySection, byDomain },
        lookupHistory,
        highlights,
        customTerms,
        recalls,
        cardQas
      };
    });

    const merged = {
      ...local,
      streak: mergedStreak,
      dailyLog: mergedDailyLog,
      notes: mergedNotes,
      courses: mergedCourses
    };
    save(merged, true);
    return merged;
  }

  function getCardQas(courseId, termId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    if (!c.cardQas) c.cardQas = {};
    return Array.isArray(c.cardQas[termId]) ? c.cardQas[termId] : [];
  }

  function addCardQa(courseId, termId, q, a, model = '') {
    const state = load();
    const c = ensureCourse(state, courseId);
    if (!c.cardQas) c.cardQas = {};
    if (!Array.isArray(c.cardQas[termId])) c.cardQas[termId] = [];
    const item = {
      id: 'qa_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      q: String(q || '').trim(),
      a: String(a || '').trim(),
      model: String(model || ''),
      createdAt: Date.now()
    };
    c.cardQas[termId].push(item);
    save(state);
    return item;
  }

  function deleteCardQa(courseId, termId, qaId) {
    const state = load();
    const c = ensureCourse(state, courseId);
    if (!c.cardQas || !Array.isArray(c.cardQas[termId])) return;
    c.cardQas[termId] = c.cardQas[termId].filter((x) => x.id !== qaId);
    if (c.cardQas[termId].length === 0) delete c.cardQas[termId];
    save(state);
  }

  function exportJSON() {
    return JSON.stringify(load(), null, 2);
  }

  function importJSON(str) {
    const parsed = JSON.parse(str);
    if (!parsed || typeof parsed !== 'object' || !parsed.courses) {
      throw new Error('無効なバックアップデータです');
    }
    save({ ...defaultState(), ...parsed });
    return load();
  }

  function resetAll() {
    const fresh = defaultState();
    save(fresh);
    return fresh;
  }

  return {
    load,
    save,
    setOnChange,
    mergeFromCloud,
    recordTerm,
    recordAnswer,
    toggleWeak,
    recordMock,
    addStudySeconds,
    getStudyTime,
    recordLookup,
    getLookupHistory,
    removeLookup,
    clearLookupHistory,
    addHighlight,
    removeHighlight,
    getHighlights,
    getCustomTerms,
    addCustomTerm,
    deleteCustomTerm,
    recordRecall,
    getRecalls,
    getCardQas,
    addCardQa,
    deleteCardQa,
    getNotes,
    saveNote,
    deleteNote,
    setActiveCourse,
    computeAnalytics,
    exportJSON,
    importJSON,
    resetAll
  };
})();
