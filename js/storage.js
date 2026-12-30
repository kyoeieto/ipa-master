// 学習履歴・苦手問題・模擬試験結果の永続化と合格判定ロジック
window.IPAStorage = (() => {
  const KEY = 'ipa_master_state_v1';

  const defaultStudyTime = () => ({
    totalSec: 0,
    dailySec: {}, // { 'YYYY-MM-DD': seconds }
    bySection: { cards: 0, qa: 0, qb: 0, mock: 0 },
    byDomain: {}  // { domainId: seconds }
  });

  const defaultState = () => ({
    activeCourse: 'sg',
    streak: { count: 0, lastDate: null },
    dailyGoal: 20,
    dailyLog: {}, // { 'YYYY-MM-DD': count }
    courses: {
      sg: {
        terms: {},     // { termId: { status: 'again'|'fuzzy'|'mastered', count, lastAt } }
        questions: {}, // { qId: { attempts, correct, lastCorrect, wrongFlag, lastAt } }
        mocks: [],     // [ { date, mode, total, correct, score1000, rate, domainStats, passed } ]
        studyTime: defaultStudyTime(),
        lookupHistory: [], // [ { key, termId, term, query, count, lastAt } ]
        highlights: {}     // { itemId: [ { text, color } ] }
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

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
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
    return state.courses[courseId];
  }

  function addHighlight(courseId, itemId, text, color = 'yellow') {
    const clean = String(text || '').trim();
    if (!itemId || clean.length < 1 || clean.length > 160) return [];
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
    setActiveCourse,
    computeAnalytics,
    exportJSON,
    importJSON,
    resetAll
  };
})();
