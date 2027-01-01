// IPA MASTER メインアプリケーション
(() => {
  const APP_VERSION = 'v60';

  function buildAidevData() {
    const lectures = (window.AIDEV_LECTURES || []).sort((a, b) => a.lectureNo - b.lectureNo);
    return {
      lectures,
      recalls: lectures.flatMap((l) => l.recalls || []),
      keyPoints: lectures.flatMap((l) => l.keyPoints || []),
      terms: lectures.flatMap((l) => l.terms || []),
      termsDeep: {},
      qa: lectures.flatMap((l) => l.mcqs || []),
      qb: []
    };
  }

  const COURSE_DATA = {
    sg: {
      terms: [
        ...(window.SG_TERMS || []),
        ...(window.SG_TERMS_SOLO || []),
        ...(window.SG_TERMS_IDX_SEC1 || []),
        ...(window.SG_TERMS_IDX_SEC2 || []),
        ...(window.SG_TERMS_IDX_TECH || []),
        ...(window.SG_TERMS_IDX_MGMT || []),
        ...(window.SG_TERMS_INDEX1 || []),
        ...(window.SG_TERMS_INDEX2 || [])
      ],
      termsDeep: window.SG_TERMS_DEEP || {},
      qa: [
        ...(window.SG_QA_SEC1 || []),
        ...(window.SG_QA_SEC2 || []),
        ...(window.SG_QA_REL || [])
      ],
      qb: window.SG_QB_CASES || []
    },
    fe: {
      terms: [
        ...(window.FE_SOLO_ARCH || []),
        ...(window.FE_SOLO_OS_ALGO || []),
        ...(window.FE_SOLO_TECH || []),
        ...(window.FE_SOLO_MGMT || []),
        ...(window.FE_TERMS_ARCH || []),
        ...(window.FE_TERMS_ALGO || []),
        ...(window.FE_TERMS_TECH || []),
        ...(window.FE_TERMS_MGMT_STRAT || [])
      ],
      termsDeep: {},
      qa: [],
      qb: []
    },
    am: {
      terms: window.AM_TERMS || [],
      termsDeep: {},
      qa: window.AM_QA || [],
      qb: window.AM_QB || []
    },
    aidev: buildAidevData()
  };

  const ui = {
    course: window.IPAStorage.load().activeCourse || 'sg',
    view: 'home',
    // 単語帳状態
    cardFilter: { domain: 'all', status: 'all', rank: 'all', kind: 'all' },
    cardFilterOpen: false,
    cardStrictMode: false, // true: 表面の日本語ヒントや読みを隠して英単語/用語名のみでチェック
    cardDeck: [],
    cardIndex: 0,
    cardFlipped: false,
    cardAiLoading: false,
    cardAiError: '',
    // 科目A状態
    qaConfig: { mode: 'all', domain: 'all', count: 10 },
    qaSession: null,
    // 科目B状態
    qbSession: null,
    // 模試状態
    mockSession: null,
    mockTimerId: null,
    // 学習時間計測（操作なし90秒で自動一時停止）
    lastInteractionAt: Date.now(),
    // 用語検索モーダル状態
    lookupOpen: false,
    lookupQuery: '',
    lookupSelectedTermId: null,
    // 蛍光ペン選択状態
    pendingHighlight: null, // { itemId, text }
    // メモ帳状態
    noteSelectedId: null,
    noteEditing: false,
    // ハイライト一覧フィルタ
    hlColorFilter: 'all',
    // 単語帳一覧フィルタ
    listFilter: { q: '', domain: 'all', rank: 'all', status: 'all', kind: 'all' },
    listHideAnswers: true, // true: 単語だけ表示してチェックカード化（ホバー / ⓘ で答え表示）
    // 用語プレビューポップオーバー状態
    previewTermId: null,
    previewHideTimer: null,
    // リンクジャンプ戻り履歴（A → B → C → 戻る）
    navBackStack: [],
    // 講座：思い出すモード状態
    recallFilter: { part: 'all', status: 'all', examTag: 'all', judge: 'priority' },
    recallFilterOpen: false,
    recallDeck: [],
    recallIndex: 0,
    recallRevealed: false,
    recallMemo: '',
    // 講座：要点カードフィルタ
    kpPartFilter: 'all'
  };

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    if (s < 60) return `${s}秒`;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}時間${m}分`;
    return `${m}分`;
  }

  function getActiveStudyContext() {
    if (getCourseMeta().status !== 'active') return null;
    if (document.hidden) return null;
    if (Date.now() - ui.lastInteractionAt > 90000) return null;

    if (ui.view === 'cards' || ui.view === 'recall' || ui.view === 'keypoints') {
      const card = ui.view === 'cards' ? ui.cardDeck[ui.cardIndex] : null;
      return { section: 'cards', domain: card ? card.domain : null };
    }
    if (ui.view === 'qa' && ui.qaSession && !ui.qaSession.finished) {
      const q = ui.qaSession.items[ui.qaSession.index];
      return { section: 'qa', domain: q ? q.domain : null };
    }
    if (ui.view === 'qb' && ui.qbSession && !ui.qbSession.finished) {
      const q = ui.qbSession.items[ui.qbSession.index];
      return { section: 'qb', domain: q ? q.domain : 'subject-b' };
    }
    if (ui.view === 'mock' && ui.mockSession && !ui.mockSession.finished) {
      const q = ui.mockSession.items[ui.mockSession.index];
      return { section: 'mock', domain: q ? q.domain : null };
    }
    return null;
  }

  function updateStudyLiveBadge() {
    const st = window.IPAStorage.getStudyTime(ui.course);
    const textEl = document.getElementById('studyLiveText');
    const dotEl = document.getElementById('studyLiveDot');
    const ctx = getActiveStudyContext();
    if (textEl) textEl.textContent = `今日 ${formatDuration(st.todaySec)}`;
    if (dotEl) dotEl.classList.toggle('active', !!ctx);
  }

  const CHOICE_LABELS = ['ア', 'イ', 'ウ', 'エ'];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // 保存済みハイライト＋重要語（「〜」）太字強調＋本文中用語のアンダーライン自動リンク
  const termLinkCache = {};

  function findBestAcronymMatch(dictItem, terms) {
    const abbr = dictItem.abbr || '';
    const isAscii = /^[A-Za-z0-9-]+$/.test(abbr);
    const matches = terms.filter((t) => {
      const head = `${t.term || ''} ${t.reading || ''}`;
      if (isAscii) {
        return new RegExp(`(^|[^A-Za-z0-9])${escRegex(abbr)}($|[^A-Za-z0-9])`).test(head);
      }
      return (t.term || '').includes(abbr);
    });
    if (matches.length === 0) return null;
    // 単独カードを優先し、タイトルが短い（より直接的な）カードを優先
    matches.sort((a, b) => {
      const sa = isSummaryCard(a) ? 1 : 0;
      const sb = isSummaryCard(b) ? 1 : 0;
      if (sa !== sb) return sa - sb;
      const ea = stripParentheticalHint(a.term).toUpperCase() === abbr.toUpperCase() ? 0 : 1;
      const eb = stripParentheticalHint(b.term).toUpperCase() === abbr.toUpperCase() ? 0 : 1;
      if (ea !== eb) return ea - eb;
      return (a.term || '').length - (b.term || '').length;
    });
    return matches[0];
  }

  function findAcronymForCard(card) {
    const dict = [...(window.SG_ACRONYMS || []), ...(window.AM_ACRONYMS || [])];
    const shortTitle = stripParentheticalHint(card.term || '').trim();
    const head = `${card.term || ''} ${card.reading || ''}`;
    let hit = dict.find((d) => d.abbr && d.abbr.toUpperCase() === shortTitle.toUpperCase());
    if (hit) return hit;
    hit = dict.find((d) => {
      if (!d.abbr || !/^[A-Za-z0-9-]+$/.test(d.abbr)) return false;
      return new RegExp(`(^|[^A-Za-z0-9])${escRegex(d.abbr)}($|[^A-Za-z0-9])`).test(head);
    });
    return hit || null;
  }

  function getTermLinkIndex() {
    const courseId = ui.course;
    const data = getCourseData();
    const terms = data.terms || [];
    const sig = `${courseId}:${terms.length}`;
    if (termLinkCache[courseId] && termLinkCache[courseId].sig === sig) {
      return termLinkCache[courseId];
    }

    const map = new Map();
    const addKey = (key, termId, acr) => {
      if (!key || !termId) return;
      if (map.has(key)) return;
      map.set(key, { key, termId, abbr: acr ? acr.abbr : '' });
    };

    // 1) 実務で頻出する別名・フレーズ
    if (courseId === 'sg') {
      const aliases = [
        ['アウトバウンド通信監視', 't240'],
        ['インバウンド', 't240'],
        ['アウトバウンド', 't240'],
        ['入口対策', 't240'],
        ['出口対策', 't240'],
        ['ボットネット', 't016'],
        ['C&Cサーバ', 't016'],
        ['DNS水責め', 't214'],
        ['DNSキャッシュポイズニング', 't058'],
        ['ランサムウェア', 't003'],
        ['フィッシング', 't089'],
        ['ゼロデイ攻撃', 't008'],
        ['パスワードリスト攻撃', 't009'],
        ['パスワードスプレー攻撃', 't102'],
        ['SQLインジェクション', 't036'],
        ['ディレクトリトラバーサル', 't153'],
        ['バッファオーバーフロー', 't155'],
        ['OSコマンドインジェクション', 't154'],
        ['ディジタルフォレンジックス', 't023'],
        ['イミュータブルバックアップ', 't109'],
        ['ラテラルムーブメント', 't220'],
        ['ハルシネーション', 't173'],
        ['データポイズニング', 't179'],
        ['ディープフェイク', 't184'],
        ['サンドボックス', 't164'],
        ['シャドーAI', 't183']
      ];
      aliases.forEach(([alias, id]) => {
        if (terms.some((t) => t.id === id)) addKey(alias, id, null);
      });
    }

    // 2) 略称辞典（CDN, SIEM, EDR, DMARC 等）
    const dict = courseId === 'aidev' ? [] : [...(window.SG_ACRONYMS || []), ...(window.AM_ACRONYMS || [])];
    dict.forEach((item) => {
      const abbr = (item.abbr || '').trim();
      if (!abbr || abbr.length < 2) return;
      const card = findBestAcronymMatch(item, terms);
      if (card) addKey(abbr, card.id, item);
    });

    // 3) 単独カードの短い見出し名（4文字以上、汎用すぎる語は除外）
    const stopWords = new Set(['情報セキュリティ', 'クラウド', 'ネットワーク', 'セキュリティ', 'データベース', 'システム']);
    terms.forEach((t) => {
      if (isSummaryCard(t)) return;
      const short = stripParentheticalHint(t.term || '').trim();
      if (short.length >= 4 && short.length <= 24 && !/[・／\/]/.test(short) && !stopWords.has(short)) {
        addKey(short, t.id, null);
      }
    });

    const keys = [...map.keys()].sort((a, b) => b.length - a.length);
    const regex = keys.length > 0 ? new RegExp(keys.map(escRegex).join('|'), 'g') : null;
    const built = { sig, map, regex };
    termLinkCache[courseId] = built;
    return built;
  }

  function applyInlineTermLinks(html, itemId) {
    const idx = getTermLinkIndex();
    if (!idx.regex) return html;
    // HTMLタグとハイライト退避トークンを除いたプレーン文字列だけにリンクを付ける
    const parts = html.split(/(<[^>]+>|\u0000HL\d+\u0000)/g);
    const linkedIds = new Set();
    return parts.map((part) => {
      if (!part || part.startsWith('<') || part.startsWith('\u0000HL')) return part;
      return part.replace(idx.regex, (matched, offset, fullStr) => {
        const entry = idx.map.get(matched);
        if (!entry || entry.termId === itemId) return matched;
        // 英数字略称は前後に英数字が続かない場合のみ一致（CAがSCANやCAPTCHAに誤爆するのを防止）
        if (/^[A-Za-z0-9-]+$/.test(matched)) {
          const prev = offset > 0 ? fullStr[offset - 1] : '';
          const next = offset + matched.length < fullStr.length ? fullStr[offset + matched.length] : '';
          if (/[A-Za-z0-9]/.test(prev) || /[A-Za-z0-9]/.test(next)) return matched;
        }
        // 同じ段落内で同じ単語へのリンクが過剰に並ばないよう、1回目だけ付ける
        if (linkedIds.has(entry.termId)) return matched;
        linkedIds.add(entry.termId);
        const abbrAttr = entry.abbr ? ` data-term-abbr="${esc(entry.abbr)}"` : '';
        return `<span class="inline-term-link" data-term-preview="${esc(entry.termId)}"${abbrAttr} tabindex="0">${matched}</span>`;
      });
    }).join('');
  }

  function getTermPreviewInfo(termId, abbrHint) {
    const data = getCourseData();
    const card = (data.terms || []).find((t) => t.id === termId);
    if (!card) return null;
    const dict = [...(window.SG_ACRONYMS || []), ...(window.AM_ACRONYMS || [])];
    const acr = (abbrHint && dict.find((d) => d.abbr === abbrHint)) || findAcronymForCard(card);
    const sStudy = (window.SG_TERMS_S_STUDY && window.SG_TERMS_S_STUDY[card.id]) || null;
    const parts = [];
    if (acr && acr.easy) parts.push(acr.easy);
    if (card.wish && card.means) {
      parts.push(`${card.wish} → ${card.means}`);
    } else if (sStudy && sStudy.wish && sStudy.means) {
      parts.push(`${sStudy.wish} → ${sStudy.means}`);
    } else if (card.meaning && !(acr && acr.easy && acr.easy === card.meaning)) {
      parts.push(card.meaning);
    }
    const desc = parts.join('\n') || (card.meaning || '');
    return {
      termId: card.id,
      title: card.term || '',
      read: (acr && acr.read) ? acr.read : (card.reading || ''),
      en: (acr && acr.full) ? acr.full : '',
      words: (acr && acr.words) ? acr.words : '',
      desc
    };
  }

  function positionTermPreview(anchorEl) {
    const pop = document.getElementById('termPreviewPopover');
    if (!pop || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const pw = popRect.width || 320;
    const ph = popRect.height || 150;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(12, Math.min(vw - pw - 12, left));
    let top = rect.bottom + 8;
    if (top + ph > vh - 12) {
      top = Math.max(12, rect.top - ph - 8);
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function showTermPreview(termId, anchorEl, abbrHint) {
    const pop = document.getElementById('termPreviewPopover');
    const info = getTermPreviewInfo(termId, abbrHint);
    if (!pop || !info) return;
    if (ui.previewHideTimer) {
      clearTimeout(ui.previewHideTimer);
      ui.previewHideTimer = null;
    }
    ui.previewTermId = info.termId;
    document.getElementById('tpTitle').textContent = info.title;
    document.getElementById('tpRead').textContent = info.read ? `[${info.read}]` : '';
    const enEl = document.getElementById('tpEn');
    const wordsEl = document.getElementById('tpWords');
    if (info.en) {
      enEl.textContent = info.en;
      enEl.style.display = '';
    } else {
      enEl.style.display = 'none';
    }
    if (info.words) {
      wordsEl.textContent = info.words;
      wordsEl.style.display = '';
    } else {
      wordsEl.style.display = 'none';
    }
    document.getElementById('tpDesc').textContent = info.desc;
    pop.classList.add('show');
    pop.setAttribute('aria-hidden', 'false');
    positionTermPreview(anchorEl);
  }

  function hideTermPreview(immediate) {
    const pop = document.getElementById('termPreviewPopover');
    if (!pop) return;
    if (ui.previewHideTimer) {
      clearTimeout(ui.previewHideTimer);
      ui.previewHideTimer = null;
    }
    const doHide = () => {
      ui.previewTermId = null;
      pop.classList.remove('show');
      pop.setAttribute('aria-hidden', 'true');
    };
    if (immediate) doHide();
    else ui.previewHideTimer = setTimeout(doHide, 220);
  }

  function renderWithHighlights(rawText, itemId) {
    let html = esc(rawText);
    const list = window.IPAStorage.getHighlights(ui.course, itemId) || [];

    const tokens = [];
    // ① ユーザーハイライトを最優先で保護
    const sorted = [...list].sort((a, b) => b.text.length - a.text.length);
    sorted.forEach((h) => {
      const target = esc(h.text);
      if (!target) return;
      const re = new RegExp(escRegex(target), 'g');
      html = html.replace(re, (m) => {
        const idx = tokens.length;
        const color = ['yellow', 'pink', 'blue'].includes(h.color) ? h.color : 'yellow';
        tokens.push(`<mark class="user-hl hl-${color}" data-hl-item="${esc(itemId)}" data-hl-text="${esc(h.text)}" title="タップでハイライト解除">${m}</mark>`);
        return `\u0000HL${idx}\u0000`;
      });
    });

    // ② カギ括弧内の核心語（2〜22文字・トークン未含有）をさりげなく太字強調
    html = html.replace(/「([^「」\u0000]{2,22})」/g, '「<strong class="key-em">$1</strong>」');

    // ③ 本文中の用語・略称（CDNなど）にホバー／タップ可能なアンダーラインを付与
    html = applyInlineTermLinks(html, itemId);

    tokens.forEach((tag, idx) => {
      html = html.split(`\u0000HL${idx}\u0000`).join(tag);
    });
    return html;
  }

  function renderHighlightManager(itemId) {
    const list = window.IPAStorage.getHighlights(ui.course, itemId);
    if (!list || list.length === 0) return '';
    return `
      <div class="hl-manage-bar">
        <span class="muted" style="font-size:0.74rem;">🖍 消す:</span>
        ${list.map((h) => {
          const color = ['yellow', 'pink', 'blue'].includes(h.color) ? h.color : 'yellow';
          const shortTxt = h.text.length > 14 ? h.text.slice(0, 14) + '…' : h.text;
          return `<button type="button" class="hl-chip hl-${color}" data-remove-hl-item="${esc(itemId)}" data-remove-hl-text="${esc(h.text)}">${esc(shortTxt)} ✕</button>`;
        }).join('')}
        ${list.length >= 2 ? `<button type="button" class="hl-clear-all-btn" data-clear-hl-item="${esc(itemId)}">すべて消す</button>` : ''}
      </div>
    `;
  }

  function hideHlToolbar() {
    ui.pendingHighlight = null;
    const tb = document.getElementById('hlToolbar');
    if (tb) {
      tb.classList.remove('show');
      tb.setAttribute('aria-hidden', 'true');
    }
  }

  function handleSelectionChange() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      hideHlToolbar();
      return;
    }
    const rawText = sel.toString();
    const trimmed = rawText.trim();
    const segments = rawText
      .split(/\r?\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 400);
    if (!segments.length || trimmed.length > 600) {
      hideHlToolbar();
      return;
    }
    const nodeToEl = (n) => (n?.nodeType === 1 ? n : n?.parentElement);
    let rangeScope = null;
    try {
      const range = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      rangeScope = nodeToEl(range?.commonAncestorContainer)?.closest?.('.hl-scope[data-hl-id]');
    } catch (_) {}
    const scope =
      nodeToEl(sel.anchorNode)?.closest?.('.hl-scope[data-hl-id]') ||
      nodeToEl(sel.focusNode)?.closest?.('.hl-scope[data-hl-id]') ||
      rangeScope;
    if (!scope) {
      hideHlToolbar();
      return;
    }
    ui.pendingHighlight = { itemId: scope.dataset.hlId, text: trimmed, segments };
    const tb = document.getElementById('hlToolbar');
    if (tb) {
      tb.classList.add('show');
      tb.setAttribute('aria-hidden', 'false');
    }
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 選択肢の位置の丸暗記を防ぐため、出題ごとに選択肢をランダムシャッフル
  function shuffleQuestionChoices(q) {
    const indexed = q.choices.map((text, origIdx) => ({ text, isAnswer: origIdx === q.answer }));
    const mixed = shuffle(indexed);
    return {
      ...q,
      choices: mixed.map((x) => x.text),
      answer: mixed.findIndex((x) => x.isAnswer)
    };
  }

  async function forceUpdateApp() {
    showToast('最新版へ更新しています…');
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {}
    location.reload();
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._tid);
    el._tid = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function getCourseMeta() {
    return window.IPA_COURSES[ui.course];
  }

  function getCourseData() {
    const base = COURSE_DATA[ui.course] || { terms: [], termsDeep: {}, qa: [], qb: [] };
    const customTerms = window.IPAStorage.getCustomTerms(ui.course) || [];
    return {
      ...base,
      terms: [...customTerms, ...base.terms]
    };
  }

  // カードに含まれる略称（CA, PKI, CSIRT, EVM, SRE等）を自動検出し、
  // 表の用語・読みに直結するもの（top）と解説内の関連略称（bottom）に分けて返す
  function buildAcronymBlocks(card) {
    const dict = [...(window.SG_ACRONYMS || []), ...(window.AM_ACRONYMS || [])];
    if (dict.length === 0) return { topHtml: '', bottomHtml: '' };
    const deep = card.deep || (getCourseData().termsDeep && getCourseData().termsDeep[card.id]) || null;
    const sStudy = (window.SG_TERMS_S_STUDY && window.SG_TERMS_S_STUDY[card.id]) || null;
    const trapText = sStudy
      ? (Array.isArray(sStudy.traps) ? sStudy.traps : (sStudy.trap ? [sStudy.trap] : []))
          .map((tr) => `${tr.wrong || ''} ${tr.reason || ''} ${tr.right || ''}`).join(' ')
      : '';
    const sStudyText = sStudy ? `${sStudy.wish || ''} ${sStudy.means || ''} ${sStudy.mechanism || ''} ${sStudy.diff || ''} ${trapText} ${(sStudy.patterns || []).map((p) => `${p.q || ''} ${p.a || ''} ${p.note || ''}`).join(' ')}` : '';
    const headText = `${card.term || ''} ${card.reading || ''}`;
    const bodyText = `${card.meaning || ''} ${card.tip || ''} ${card.wish || ''} ${card.means || ''} ${card.mechanism || ''} ${card.diff || ''} ${sStudyText} ${deep ? `${deep.intuition || ''} ${deep.theory || ''} ${deep.around || ''}` : ''}`;

    const matchIn = (text, abbr) => {
      const isAscii = /^[A-Za-z0-9-]+$/.test(abbr);
      return isAscii
        ? new RegExp(`(^|[^A-Za-z0-9])${escRegex(abbr)}($|[^A-Za-z0-9])`).test(text)
        : text.includes(abbr);
    };

    const topMatched = [];
    const bottomMatched = [];
    const seen = new Set();
    dict.forEach((item) => {
      if (seen.has(item.abbr)) return;
      if (matchIn(headText, item.abbr)) {
        seen.add(item.abbr);
        topMatched.push(item);
      } else if (matchIn(bodyText, item.abbr)) {
        seen.add(item.abbr);
        bottomMatched.push(item);
      }
    });

    const renderList = (list, title) => {
      if (list.length === 0) return '';
      return `
        <div class="deep-block deep-acronym">
          <div class="deep-block-title">${title}</div>
          ${list.slice(0, 6).map((m) => `
            <div class="acronym-row">
              <span class="acronym-abbr">${esc(m.abbr)}${m.read ? `［${esc(m.read)}］` : ''}${m.ja ? `（${esc(m.ja)}）` : ''}</span> ＝ <span class="acronym-full">${esc(m.full)}</span>
              ${m.easy ? `<div class="acronym-easy">👉 ${esc(m.easy)}</div>` : ''}
              <span class="acronym-words">${esc(m.words)}</span>
            </div>
          `).join('')}
        </div>
      `;
    };

    return {
      topHtml: renderList(topMatched, '🔤 英語・略称の意味'),
      bottomHtml: renderList(bottomMatched, '🔤 解説内の略称・英語')
    };
  }

  // 単語帳裏面・用語辞書で共通利用する「直感＋理論＋周辺知識＋関連リンク」4段レンダラ
  function renderTermRichBlocks(card) {
    const data = getCourseData();
    const deep = card.deep || (data.termsDeep && data.termsDeep[card.id]) || null;
    const allTerms = data.terms || [];

    // 関連用語チップ（明示リンクがあればそれを使い、なければ同分野から自動抽出）
    let relatedTerms = [];
    if (deep && Array.isArray(deep.links)) {
      relatedTerms = deep.links.map((id) => allTerms.find((t) => t.id === id)).filter(Boolean);
    } else {
      relatedTerms = allTerms.filter((t) => t.domain === card.domain && t.id !== card.id).slice(0, 4);
    }

    const chipsHtml = relatedTerms.length > 0 ? `
      <div class="rel-chip-row">
        ${relatedTerms.map((rt) => `<button type="button" class="rel-chip" data-jump-term="${esc(rt.id)}">🔍 ${esc(rt.term)}</button>`).join('')}
      </div>
    ` : '';

    const { topHtml: topAcronymHtml, bottomHtml: bottomAcronymHtml } = buildAcronymBlocks(card);
    const diag = window.IPA_DIAGRAMS ? window.IPA_DIAGRAMS.getForCard(card.id) : null;
    const diagramHtml = diag ? `
      <div class="deep-block deep-diagram">
        <div class="deep-block-title">${esc(diag.title)}</div>
        <div class="diagram-svg-wrap">${diag.svg}</div>
      </div>
    ` : '';

    // 因果ストーリー型カード（SG重要度S全140語 ＋ FE単独カードなど wish/means を持つカード共通）
    // 4パターン自動切替：
    //   problem : 困りごと → 解決策（防御・対策・技術）
    //   attack  : 狙い → 手口（攻撃・脅威・マルウェア）
    //   law     : 放置すると… → 役割・ルール（法律・制度・組織・管理）
    //   defense : 目的 → 仕組み（概念・プロトコル・指標・分析）
    //   wish    : 願望 → 手段（現行FE単独カード互換）
    const inlineCausal = (card.wish && card.means)
      ? { kind: card.kind || 'wish', wish: card.wish, means: card.means, mechanism: card.mechanism || '', diff: card.diff || card.tip || '', trap: card.trap || null, traps: card.traps || null, patterns: card.patterns || null }
      : null;
    const sStudy = (window.SG_TERMS_S_STUDY && window.SG_TERMS_S_STUDY[card.id]) || inlineCausal || null;
    if (inlineCausal || (ui.course === 'sg' && sStudy)) {
      const CAUSAL_META = {
        problem: { title: '1. 🔧 困りごとと解決策', left: '困りごと', leftCls: 'tag-problem', right: '解決策', rightCls: 'tag-solution', step2: '2. ⚙️ 具体的な仕組み' },
        attack:  { title: '1. 😈 狙いと手口',       left: '狙い',     leftCls: 'tag-attack',  right: '手口',   rightCls: 'tag-hand',     step2: '2. 🛡️ 仕組みと対策' },
        law:     { title: '1. ⚖️ 放置リスクとルール・役割', left: '放置すると', leftCls: 'tag-risk', right: '役割・ルール', rightCls: 'tag-rule', step2: '2. ⚙️ 具体的なルール・手順' },
        defense: { title: '1. 🎯 目的と仕組み',     left: '目的',     leftCls: 'tag-wish',    right: '仕組み', rightCls: 'tag-means',    step2: '2. ⚙️ 具体的な仕組み' },
        wish:    { title: '1. 🎯 目的と役割（願望 → 手段）', left: '願望', leftCls: 'tag-wish', right: '手段', rightCls: 'tag-means', step2: '2. ⚙️ 具体的な仕組み' }
      };
      const cm = CAUSAL_META[(sStudy && sStudy.kind) || 'defense'] || CAUSAL_META.defense;
      const step1Html = sStudy ? `
        <div class="causal-pair">
          <div class="causal-row causal-wish"><span class="causal-tag ${cm.leftCls}">${cm.left}</span><span>${renderWithHighlights(sStudy.wish, card.id)}</span></div>
          <div class="causal-arrow">↓</div>
          <div class="causal-row causal-means"><span class="causal-tag ${cm.rightCls}">${cm.right}</span><span>${renderWithHighlights(sStudy.means, card.id)}</span></div>
        </div>
      ` : `<div>${renderWithHighlights(deep ? deep.intuition : card.meaning, card.id)}</div>`;
      const step2Text = sStudy ? sStudy.mechanism : (deep ? deep.theory : card.meaning);
      const step3Text = sStudy ? sStudy.diff : (deep ? `${deep.around} ${card.tip || ''}`.trim() : (card.tip || ''));
      const diffNum = step2Text ? 3 : 2;
      const trapList = sStudy
        ? (Array.isArray(sStudy.traps) && sStudy.traps.length > 0
            ? sStudy.traps
            : (sStudy.trap ? [sStudy.trap] : []))
        : [];
      const trapHtml = trapList.length > 0 ? `
        <div class="trap-list">
          ${trapList.map((tr, i) => `
            <div class="trap-box">
              <div class="trap-row trap-wrong">⚠️ よく出る引っかけ${trapList.length > 1 ? ` ${i + 1}` : ''}：「${renderWithHighlights(tr.wrong, card.id)}」→ <strong>❌ 誤り</strong></div>
              <div class="trap-reason">（理由：${renderWithHighlights(tr.reason, card.id)}）</div>
              <div class="trap-row trap-right">⭕ <strong>正解</strong>：${renderWithHighlights(tr.right, card.id)}</div>
            </div>
          `).join('')}
        </div>
      ` : '';
      const patternsHtml = sStudy && Array.isArray(sStudy.patterns) && sStudy.patterns.length > 0 ? `
        <div class="deep-block deep-patterns">
          <div class="deep-block-title">${diffNum + 1}. 📝 本番での出題パターン（${sStudy.patterns.length}つ）</div>
          <div class="exam-patterns-list">
            ${sStudy.patterns.map((p) => `
              <div class="exam-pattern-item">
                <div class="exam-pattern-label">${esc(p.label)}</div>
                <div class="exam-pattern-q">${renderWithHighlights(p.q, card.id)}</div>
                <div class="exam-pattern-a">→ ${renderWithHighlights(p.a, card.id)}</div>
                ${p.note ? `<div class="exam-pattern-note">※ <strong>混同注意</strong>：${renderWithHighlights(p.note, card.id)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';
      const diffLabel = `${diffNum}. 🔀 似た用語との違い・注意点`;

      return `
        <div class="term-deep-blocks hl-scope" data-hl-id="${esc(card.id)}">
          <div class="deep-block deep-step1">
            <div class="deep-block-title">${cm.title}</div>
            ${step1Html}
          </div>
          ${topAcronymHtml}
          ${diagramHtml}
          ${step2Text ? `
            <div class="deep-block deep-step2">
              <div class="deep-block-title">${cm.step2}</div>
              <div>${renderWithHighlights(step2Text, card.id)}</div>
            </div>
          ` : ''}
          ${(step3Text || trapHtml || chipsHtml) ? `
            <div class="deep-block deep-step3">
              <div class="deep-block-title">${diffLabel}</div>
              ${step3Text ? `<div>${renderWithHighlights(step3Text, card.id)}</div>` : ''}
              ${trapHtml}
              ${chipsHtml}
            </div>
          ` : ''}
          ${patternsHtml}
          ${bottomAcronymHtml}
          ${renderHighlightManager(card.id)}
        </div>
      `;
    }

    if (deep) {
      return `
        <div class="term-deep-blocks hl-scope" data-hl-id="${esc(card.id)}">
          ${topAcronymHtml}
          ${diagramHtml}
          <div class="deep-block deep-intuition">
            <div class="deep-block-title">💡 直感イメージ</div>
            <div>${renderWithHighlights(deep.intuition, card.id)}</div>
          </div>
          <div class="deep-block deep-theory">
            <div class="deep-block-title">📘 理論・仕組み</div>
            <div>${renderWithHighlights(deep.theory, card.id)}</div>
          </div>
          <div class="deep-block deep-around">
            <div class="deep-block-title">🔗 周辺知識</div>
            <div>${renderWithHighlights(deep.around, card.id)}</div>
            ${chipsHtml}
          </div>
          <div class="deep-block deep-tip">
            <div class="deep-block-title">🎯 試験ポイント</div>
            <div>${renderWithHighlights(card.tip, card.id)}</div>
          </div>
          ${bottomAcronymHtml}
          ${renderHighlightManager(card.id)}
        </div>
      `;
    }

    return `
      <div class="term-deep-blocks hl-scope" data-hl-id="${esc(card.id)}">
        ${topAcronymHtml}
        ${diagramHtml}
        <div class="deep-block deep-theory">
          <div class="deep-block-title">📘 解説</div>
          <div>${renderWithHighlights(card.meaning, card.id)}</div>
        </div>
        <div class="deep-block deep-tip">
          <div class="deep-block-title">🎯 試験ポイント</div>
          <div>${renderWithHighlights(card.tip, card.id)}</div>
        </div>
        ${relatedTerms.length > 0 ? `
          <div class="deep-block deep-around">
            <div class="deep-block-title">🔗 関連用語</div>
            ${chipsHtml}
          </div>
        ` : ''}
        ${bottomAcronymHtml}
        ${renderHighlightManager(card.id)}
      </div>
    `;
  }

  function domainName(domainId) {
    const d = getCourseMeta().domains.find((x) => x.id === domainId);
    return d ? d.name : domainId;
  }

  function syncNavUI() {
    const labels = { sg: 'SG 情報セキュ', fe: 'FE 基本情報', am: '高度マネジメント', aidev: 'AI開発講座' };
    const lbl = document.getElementById('courseCurrentLabel');
    if (lbl) lbl.textContent = labels[ui.course] || ui.course.toUpperCase();
    const isLecture = getCourseMeta().mode === 'lecture';
    ['navRecallBtn', 'navKeypointsBtn', 'drawerRecallBtn', 'drawerKeypointsBtn'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = isLecture ? '' : 'none';
    });
    ['navQbBtn', 'navMockBtn', 'drawerQbBtn', 'drawerMockBtn'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = isLecture ? 'none' : '';
    });
    const navQa = document.getElementById('navQaBtn');
    const drawerQa = document.getElementById('drawerQaBtn');
    if (navQa) navQa.textContent = isLecture ? '✅ 4択(補助)' : '科目A 4択';
    if (drawerQa) drawerQa.textContent = isLecture ? '✅ 4択問題（補助）' : '✅ 科目A 4択';

    document.querySelectorAll('.course-menu-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.course === ui.course);
    });
    document.querySelectorAll('.nav-btn, .drawer-nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === ui.view);
    });
  }

  function setView(view) {
    hideTermPreview(true);
    if (ui.mockSession && !ui.mockSession.finished && ui.view === 'mock' && view !== 'mock') {
      if (!confirm('模擬試験の途中です。中断して別画面へ移動しますか？')) return;
      stopMockTimer();
      ui.mockSession = null;
    }
    ui.view = view;
    const verEl = document.getElementById('brandVer');
    if (verEl) {
      verEl.textContent = APP_VERSION;
      verEl.title = 'クリックで最新版へ強制更新';
      verEl.addEventListener('click', (e) => {
        e.stopPropagation();
        forceUpdateApp();
      });
    }
    syncNavUI();
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function setCourse(courseId) {
    hideTermPreview(true);
    if (ui.mockSession && !ui.mockSession.finished) {
      if (!confirm('模擬試験の途中です。中断してコースを切り替えますか？')) return;
      stopMockTimer();
      ui.mockSession = null;
    }
    ui.course = courseId;
    window.IPAStorage.setActiveCourse(courseId);
    ui.qaSession = null;
    ui.qbSession = null;
    ui.cardDeck = [];
    ui.recallDeck = [];
    // 講座コースなら「思い出す」を初期画面に、資格コースで講座専用タブにいたらホームへ戻す
    if (getCourseMeta().mode === 'lecture') {
      if (['qb', 'mock'].includes(ui.view) || ui.view === 'home') ui.view = 'recall';
    } else {
      if (['recall', 'keypoints'].includes(ui.view)) ui.view = 'home';
    }
    const verEl = document.getElementById('brandVer');
    if (verEl) {
      verEl.textContent = APP_VERSION;
      verEl.title = 'クリックで最新版へ強制更新';
      verEl.addEventListener('click', (e) => {
        e.stopPropagation();
        forceUpdateApp();
      });
    }
    syncNavUI();
    render();
  }

  function render() {
    const main = document.getElementById('mainContent');
    const course = getCourseMeta();
    if (course.status !== 'active') {
      main.innerHTML = renderPlannedCourse(course);
      bindPlannedCourseEvents();
      return;
    }

    switch (ui.view) {
      case 'home':
        main.innerHTML = getCourseMeta().mode === 'lecture' ? renderLectureHome() : renderHome();
        if (getCourseMeta().mode === 'lecture') bindLectureHomeEvents();
        else bindHomeEvents();
        break;
      case 'recall':
        if (ui.recallDeck.length === 0) rebuildRecallDeck(true);
        main.innerHTML = renderRecall();
        bindRecallEvents();
        break;
      case 'keypoints':
        main.innerHTML = renderKeyPoints();
        bindKeyPointsEvents();
        break;
      case 'cards':
        if (ui.cardDeck.length === 0) rebuildCardDeck(false);
        main.innerHTML = renderCards();
        bindCardEvents();
        break;
      case 'list':
        main.innerHTML = renderWordList();
        bindWordListEvents();
        break;
      case 'qa':
        main.innerHTML = renderQA();
        bindQAEvents();
        break;
      case 'qb':
        main.innerHTML = renderQB();
        bindQBEvents();
        break;
      case 'mock':
        main.innerHTML = renderMock();
        bindMockEvents();
        break;
      case 'highlights':
        main.innerHTML = renderHighlightsView();
        bindHighlightsEvents();
        break;
      case 'notes':
        main.innerHTML = renderNotes();
        bindNotesEvents();
        break;
      case 'settings':
        main.innerHTML = renderSettings();
        bindSettingsEvents();
        break;
    }
  }

  // =========================================================
  // 将来コース（FE / 高度情報技術マネジメント）プレビュー画面
  // =========================================================
  function renderPlannedCourse(course) {
    return `
      <section class="panel">
        <span class="roadmap-badge">${esc(course.targetSchedule || '準備中')}</span>
        <h2 class="panel-title" style="font-size:1.3rem;margin-bottom:8px;">${esc(course.name)}</h2>
        <p class="muted" style="margin-bottom:16px;">${esc(course.summary)}</p>

        <div class="grid-4" style="margin-bottom:16px;">
          <div class="stat-box">
            <div class="stat-label">試験形式</div>
            <div class="stat-value" style="font-size:1.1rem;">CBT 多肢選択</div>
            <div class="stat-sub">共通学習エンジン対応</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">科目A 目安</div>
            <div class="stat-value">${course.examFormat.subjectACount}問</div>
            <div class="stat-sub">知識・4択</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">科目B 目安</div>
            <div class="stat-value">${course.examFormat.subjectBCount}問</div>
            <div class="stat-sub">実践・ケース/アルゴリズム</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">合格基準</div>
            <div class="stat-value">${course.examFormat.passingScore}点</div>
            <div class="stat-sub">1000点満点（安全圏80%）</div>
          </div>
        </div>

        <h3 class="panel-title" style="margin-bottom:10px;">収録予定の出題ドメイン</h3>
        <div class="domain-list" style="margin-bottom:18px;">
          ${course.domains.map((d) => `
            <div class="domain-row" style="cursor:default;">
              <div class="domain-row-top">
                <span class="domain-name">${esc(d.name)}</span>
                <span class="badge badge-b">${esc(d.group)}</span>
              </div>
              <div class="domain-meta">${esc(d.desc)}</div>
            </div>
          `).join('')}
        </div>

        <div class="explain-box" style="margin-top:0;margin-bottom:16px;">
          <div class="explain-title">拡張準備OK</div>
          このアプリはコース別データ構造（<code>js/data/${esc(course.id)}/</code>）に対応しています。SGの学習が軌道に乗ったら、ここに ${esc(course.code)} 用の用語カード・科目A・科目Bデータパックを追加するだけでそのまま稼働します。
        </div>

        <button class="btn btn-primary" id="backToSgBtn">SG（情報セキュリティマネジメント）に戻る</button>
      </section>
    `;
  }

  function bindPlannedCourseEvents() {
    const btn = document.getElementById('backToSgBtn');
    if (btn) btn.addEventListener('click', () => setCourse('sg'));
  }

  // =========================================================
  // ホーム・合格判定ダッシュボード
  // =========================================================
  function renderHome() {
    const data = getCourseData();
    const a = window.IPAStorage.computeAnalytics(ui.course, data.terms, data.qa, data.qb);
    const course = getCourseMeta();
    const scorePct = Math.min(100, Math.round((a.estimatedScore / 1000) * 100));
    const latestMock = a.mocks[0] || null;
    const minRate = Object.values(a.domainStats).reduce((acc, s) => {
      if (s.rate === null) return 0;
      return Math.min(acc, s.rate);
    }, 100);

    const checks = [
      { ok: a.coverageRate >= 70, text: `全分野の問題カバー率 70%以上（現在 ${a.coverageRate}%）` },
      { ok: a.overallRate >= 80 && a.totalAttemptedQ >= 10, text: `全体正答率 80%以上（現在 ${a.overallRate}%）` },
      { ok: minRate >= 65 && a.totalAttemptedQ >= 10, text: `全${course.domains.length}分野で65%以上（弱点分野なし）` },
      { ok: !!(latestMock && latestMock.rate >= 80), text: `模擬試験モードで80%以上達成（直近 ${latestMock ? latestMock.rate + '%' : '未受験'}）` }
    ];

    return `
      <!-- 合格判定カード -->
      <section class="verdict-card">
        <div class="verdict-top">
          <div>
            <div class="muted" style="margin-bottom:4px;">${esc(course.name)}｜予想スコア</div>
            <div>
              <span class="score-big">${a.estimatedScore}</span>
              <span class="score-unit"> / 1000点（合格基準 600点）</span>
            </div>
          </div>
          <span class="badge badge-${esc(a.verdict.level)}">${esc(a.verdict.label)}</span>
        </div>

        <div class="progress-track" style="margin:12px 0 8px;">
          <div class="progress-fill ${a.estimatedScore >= 750 ? 'good' : a.estimatedScore >= 600 ? '' : 'warn'}" style="width:${scorePct}%"></div>
          <div class="pass-marker" style="left:60%;" title="合格ライン 600点"></div>
          <div class="pass-marker" style="left:80%;background:var(--success);" title="安全合格ライン 800点"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--text-muted);margin-bottom:10px;">
          <span>0点</span>
          <span>合格ライン 600点</span>
          <span style="color:var(--success);">合格確実 800点</span>
        </div>
        <p style="font-size:0.88rem;margin-bottom:12px;">${esc(a.verdict.desc)}</p>

        <div style="display:grid;gap:6px;background:rgba(11,17,32,0.45);padding:10px 12px;border-radius:10px;font-size:0.82rem;">
          <div style="font-weight:700;color:var(--primary);margin-bottom:2px;">「合格確実」判定の4条件</div>
          ${checks.map((c) => `<div>${c.ok ? '✅' : '⬜'} ${esc(c.text)}</div>`).join('')}
        </div>
      </section>

      <!-- サマリー4指標 -->
      <section class="grid-4" style="margin-bottom:16px;">
        <div class="stat-box">
          <div class="stat-label">今日の学習</div>
          <div class="stat-value">${formatDuration(a.studyTime.todaySec)}</div>
          <div class="stat-sub">${a.todayCount}問解答 ／ 連続 ${a.streak} 日</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">累計学習時間</div>
          <div class="stat-value">${formatDuration(a.studyTime.totalSec)}</div>
          <div class="stat-sub">単語習得 ${a.termsMastered}/${a.termsTotal}語</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">演習カバー率</div>
          <div class="stat-value">${a.coverageRate}%</div>
          <div class="stat-sub">${a.totalAttemptedQ} / ${a.questionsTotal} 問解答</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">要復習（苦手）</div>
          <div class="stat-value" style="color:${a.weakIds.length > 0 ? 'var(--warning)' : 'var(--success)'};">${a.weakIds.length}問</div>
          <div class="stat-sub">間違えた問題</div>
        </div>
      </section>

      <!-- 学習時間の内訳 -->
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">⏱ 学習時間の内訳（どこに何分使ったか）</h2>
          <span class="muted">今日 ${formatDuration(a.studyTime.todaySec)} ／ 累計 ${formatDuration(a.studyTime.totalSec)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
          ${[
            { key: 'cards', label: '🃏 単語帳' },
            { key: 'qa',    label: '✅ 科目A 4択' },
            { key: 'qb',    label: '📄 科目B ケース' },
            { key: 'mock',  label: '⏱ 本番模擬試験' }
          ].map((secItem) => {
            const sVal = a.studyTime.bySection[secItem.key] || 0;
            const pct = a.studyTime.totalSec > 0 ? Math.round((sVal / a.studyTime.totalSec) * 100) : 0;
            return `
              <div class="time-bar-row">
                <span style="font-weight:700;">${secItem.label}</span>
                <div class="progress-track" style="height:8px;">
                  <div class="progress-fill" style="width:${pct}%"></div>
                </div>
                <span style="text-align:right;font-weight:700;font-variant-numeric:tabular-nums;">${formatDuration(sVal)}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="muted" style="font-size:0.78rem;">分野別の学習時間</div>
        <div class="time-chip-grid">
          ${course.domains.map((d) => {
            const dSec = a.studyTime.byDomain[d.id] || 0;
            return `
              <div class="time-chip">
                <span style="color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:6px;">${esc(d.name)}</span>
                <strong style="white-space:nowrap;font-variant-numeric:tabular-nums;">${formatDuration(dSec)}</strong>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- クイックアクション -->
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">すぐ始める</h2>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" id="quickCards">🃏 単語帳を回す</button>
          <button class="btn btn-primary" id="quickQa">✅ 科目A 10問テスト</button>
          <button class="btn btn-primary" id="quickQb">📄 科目B ケース演習</button>
          <button class="btn btn-warning" id="quickWeak" ${a.weakIds.length === 0 ? 'disabled' : ''}>🔁 苦手問題を復習 (${a.weakIds.length})</button>
          <button class="btn btn-success" id="quickMock">⏱️ 本番模擬試験</button>
          <button class="btn" id="quickLookup">🔍 用語を調べる</button>
          <button class="btn" id="quickHighlights">🖍 ハイライト一覧</button>
          <button class="btn" id="quickNotes">📝 メモ帳</button>
        </div>
      </section>

      <!-- シラバス全分野の習得状況 -->
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">シラバス全${course.domains.length}分野の習得状況</h2>
          <span class="muted">分野をタップして演習へ</span>
        </div>
        <div class="domain-list domain-grid-fold">
          ${course.domains.map((d) => {
            const st = a.domainStats[d.id];
            const rateText = st.rate === null ? '未演習' : `${st.rate}%`;
            const barClass = st.rate === null ? '' : st.rate >= 80 ? 'good' : st.rate >= 65 ? 'warn' : 'bad';
            return `
              <div class="domain-row" data-domain-jump="${esc(d.id)}">
                <div class="domain-row-top">
                  <div>
                    <span class="badge badge-b" style="margin-right:6px;">${esc(d.group)}</span>
                    <span class="domain-name">${esc(d.name)}</span>
                  </div>
                  <div style="font-weight:800;font-size:0.9rem;">
                    ${rateText}
                    <span class="domain-meta">（${st.attemptedQ}/${st.totalQ}問）</span>
                  </div>
                </div>
                <div class="progress-track" style="height:8px;margin-bottom:6px;">
                  <div class="progress-fill ${barClass}" style="width:${st.rate ?? 0}%"></div>
                </div>
                <div class="domain-meta">${esc(d.desc)}</div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- 直近の模擬試験履歴 -->
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">模擬試験の履歴</h2>
          <button class="btn btn-sm" id="openSettingsBtn">⚙️ データ管理</button>
        </div>
        ${a.mocks.length === 0 ? `<p class="muted">まだ模擬試験の記録はありません。「本番模擬試験」タブから受験できます。</p>` : `
          <div class="domain-list">
            ${a.mocks.slice(0, 5).map((m) => `
              <div class="domain-row" style="cursor:default;">
                <div class="domain-row-top">
                  <span class="domain-name">${esc(m.modeLabel)}（${esc(m.date)}）</span>
                  <span class="badge ${m.rate >= 80 ? 'badge-safe' : m.score1000 >= 600 ? 'badge-likely' : 'badge-danger'}">
                    ${m.score1000}点 / ${m.rate}%（${m.correct}/${m.total}）
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    `;
  }

  function bindHomeEvents() {
    document.getElementById('quickCards')?.addEventListener('click', () => setView('cards'));
    document.getElementById('quickQa')?.addEventListener('click', () => {
      startQASession({ mode: 'all', domain: 'all', count: 10 });
      setView('qa');
    });
    document.getElementById('quickQb')?.addEventListener('click', () => {
      startQBSession(false);
      setView('qb');
    });
    document.getElementById('quickWeak')?.addEventListener('click', () => {
      const data = getCourseData();
      const state = window.IPAStorage.load();
      const c = state.courses[ui.course] || { questions: {} };
      const weakQa = data.qa.filter((q) => c.questions[q.id]?.wrongFlag);
      if (weakQa.length > 0) {
        startQASession({ mode: 'weak', domain: 'all', count: 999 });
        setView('qa');
      } else {
        startQBSession(true);
        setView('qb');
      }
    });
    document.getElementById('quickMock')?.addEventListener('click', () => setView('mock'));
    document.getElementById('quickLookup')?.addEventListener('click', () => openLookupModal());
    document.getElementById('quickHighlights')?.addEventListener('click', () => setView('highlights'));
    document.getElementById('quickNotes')?.addEventListener('click', () => setView('notes'));
    document.getElementById('openSettingsBtn')?.addEventListener('click', () => setView('settings'));

    document.querySelectorAll('[data-domain-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        const domainId = el.dataset.domainJump;
        if (domainId === 'subject-b') {
          startQBSession(false);
          setView('qb');
        } else {
          startQASession({ mode: 'domain', domain: domainId, count: 999 });
          setView('qa');
        }
      });
    });
  }

  // =========================================================
  // 単語帳（フラッシュカード）
  // =========================================================
  function isSummaryCard(t) {
    if (t.isSummary) return true;
    // 旧FEまとめカード（fe001〜fe199）は体系まとめ扱い（単独カードは fes001〜）
    if (/^fe\d{3}$/.test(t.id)) return true;
    const m = /^t(\d+)$/.exec(t.id);
    if (!m) return false;
    const n = Number(m[1]);
    return n >= 115 && n <= 152;
  }

  function rebuildCardDeck(doShuffle = false) {
    const data = getCourseData();
    const state = window.IPAStorage.load();
    const cTerms = (state.courses[ui.course] && state.courses[ui.course].terms) || {};

    let list = data.terms.filter((t) => {
      if (ui.cardFilter.domain !== 'all' && t.domain !== ui.cardFilter.domain) return false;
      if (ui.cardFilter.rank !== 'all' && t.rank !== ui.cardFilter.rank) return false;
      if (ui.cardFilter.kind === 'summary' && !isSummaryCard(t)) return false;
      if (ui.cardFilter.kind === 'basic' && isSummaryCard(t)) return false;
      const st = cTerms[t.id]?.status || 'unseen';
      if (ui.cardFilter.status === 'unseen' && st !== 'unseen') return false;
      if (ui.cardFilter.status === 'todo' && st === 'mastered') return false;
      if (ui.cardFilter.status === 'again' && st !== 'again') return false;
      if (ui.cardFilter.status === 'fuzzy' && st !== 'fuzzy') return false;
      if (ui.cardFilter.status === 'mastered' && st !== 'mastered') return false;
      return true;
    });

    if (doShuffle) list = shuffle(list);
    ui.cardDeck = list;
    ui.cardIndex = 0;
    ui.cardFlipped = false;
  }

  function renderCards() {
    const course = getCourseMeta();
    const state = window.IPAStorage.load();
    const cTerms = (state.courses[ui.course] && state.courses[ui.course].terms) || {};
    const termDomains = course.domains.filter((d) => d.id !== 'subject-b');
    const card = ui.cardDeck[ui.cardIndex];
    const cardStatus = card ? (cTerms[card.id]?.status || 'unseen') : null;
    const statusMap = {
      unseen: ['未学習', 'badge-start'],
      again: ['もう一度', 'badge-danger'],
      fuzzy: ['あいまい', 'badge-close'],
      mastered: ['覚えた', 'badge-safe']
    };

    const filterSummaryParts = [];
    if (ui.cardFilter.domain !== 'all') filterSummaryParts.push(domainName(ui.cardFilter.domain));
    if (ui.cardFilter.status !== 'all') {
      const stLabels = { unseen: '未学習のみ', todo: '覚えた以外', again: 'もう一度', fuzzy: 'あいまい', mastered: '覚えた' };
      filterSummaryParts.push(stLabels[ui.cardFilter.status] || ui.cardFilter.status);
    }
    if (ui.cardFilter.rank !== 'all') filterSummaryParts.push(`重要度${ui.cardFilter.rank}`);
    if (ui.cardFilter.kind === 'basic') filterSummaryParts.push('基本のみ');
    if (ui.cardFilter.kind === 'summary') filterSummaryParts.push('体系まとめ');
    const filterSummary = filterSummaryParts.length > 0 ? filterSummaryParts.join(' / ') : '全分野・すべて';

    const backEntry = ui.navBackStack.length > 0 ? ui.navBackStack[ui.navBackStack.length - 1] : null;
    const backBarHtml = backEntry ? `
      <div class="jump-back-bar">
        <button type="button" class="btn btn-sm jump-back-btn" id="jumpBackBtn">
          ← 元の「${esc(backEntry.label)}」へ戻る${ui.navBackStack.length > 1 ? ` <span class="muted">(${ui.navBackStack.length})</span>` : ''}
        </button>
      </div>
    ` : '';

    return `
      <section class="panel ${card ? 'cards-panel-with-dock' : ''}">
        ${backBarHtml}
        <div class="panel-header" style="margin-bottom:8px;">
          <h2 class="panel-title">重要用語 暗記カード</h2>
          <span class="muted">${ui.cardDeck.length > 0 ? `${ui.cardIndex + 1} / ${ui.cardDeck.length} 語` : '0 語'}</span>
        </div>

        <div class="filter-compact-bar">
          <button type="button" class="btn btn-sm filter-toggle-btn" id="cardFilterToggleBtn">
            ⚙️ 絞り込み：<span style="color:var(--primary);">${esc(filterSummary)}</span> ${ui.cardFilterOpen ? '▴' : '▾'}
          </button>
          <button type="button" class="btn btn-sm ${ui.cardStrictMode ? 'btn-warning' : ''}" id="cardStrictBtn" title="表面の日本語訳や読みヒントを隠してガチチェック">
            ${ui.cardStrictMode ? '🎯 ヒント隠中' : '🎯 ガチ'}
          </button>
          <button type="button" class="btn btn-sm" id="cardOpenListBtn" title="単語帳一覧を開く">📋 一覧</button>
          <button type="button" class="btn btn-sm" id="cardShuffleBtn">🔀</button>
        </div>

        ${ui.cardFilterOpen ? `
          <div class="filter-bar" style="margin-top:8px;">
            <select class="input-select" id="cardDomainSel">
              <option value="all">全分野</option>
              ${termDomains.map((d) => `<option value="${esc(d.id)}" ${ui.cardFilter.domain === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            </select>
            <select class="input-select" id="cardStatusSel">
              <option value="all" ${ui.cardFilter.status === 'all' ? 'selected' : ''}>すべての状態</option>
              <option value="unseen" ${ui.cardFilter.status === 'unseen' ? 'selected' : ''}>未学習のみ（まだ見ていない）</option>
              <option value="again" ${ui.cardFilter.status === 'again' ? 'selected' : ''}>「もう一度」のみ</option>
              <option value="fuzzy" ${ui.cardFilter.status === 'fuzzy' ? 'selected' : ''}>「あいまい」のみ</option>
              <option value="todo" ${ui.cardFilter.status === 'todo' ? 'selected' : ''}>「覚えた」以外すべて（未学習＋復習）</option>
              <option value="mastered" ${ui.cardFilter.status === 'mastered' ? 'selected' : ''}>「覚えた」のみ</option>
            </select>
            <select class="input-select" id="cardRankSel">
              <option value="all" ${ui.cardFilter.rank === 'all' ? 'selected' : ''}>重要度：すべて</option>
              <option value="S" ${ui.cardFilter.rank === 'S' ? 'selected' : ''}>重要度 S（超頻出）</option>
              <option value="A" ${ui.cardFilter.rank === 'A' ? 'selected' : ''}>重要度 A（頻出）</option>
              <option value="B" ${ui.cardFilter.rank === 'B' ? 'selected' : ''}>重要度 B（押さえ）</option>
            </select>
            <select class="input-select" id="cardKindSel">
              <option value="all" ${ui.cardFilter.kind === 'all' ? 'selected' : ''}>種類：すべて</option>
              <option value="basic" ${ui.cardFilter.kind === 'basic' ? 'selected' : ''}>基本カードのみ</option>
              <option value="summary" ${ui.cardFilter.kind === 'summary' ? 'selected' : ''}>📚 体系まとめのみ</option>
            </select>
          </div>
        ` : ''}

        ${!card ? `
          <div style="text-align:center;padding:36px 12px;">
            <p class="muted" style="margin-bottom:12px;">この条件に該当する単語カードはありません。</p>
            <button class="btn btn-primary" id="cardResetFilterBtn">絞り込みをリセット</button>
          </div>
        ` : `
          <div class="flashcard-wrap">
            <div class="flashcard ${ui.cardFlipped ? 'flipped' : ''}" id="flashcardEl">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                  <span class="badge badge-${card.rank.toLowerCase()}">重要度 ${esc(card.rank)}</span>
                  <span class="badge badge-b" style="margin-left:4px;">${esc(domainName(card.domain))}</span>
                  ${isSummaryCard(card) ? `<span class="badge badge-likely" style="margin-left:4px;">📚 体系まとめ</span>` : ''}
                </div>
                <span class="badge ${statusMap[cardStatus][1]}">${statusMap[cardStatus][0]}</span>
              </div>

              <div id="flashcardBody">
                ${renderFlashcardBody(card)}
              </div>
            </div>
          </div>

          <div class="card-fixed-dock">
            <div class="card-fixed-dock-inner">
              <div class="rate-buttons">
                <button class="btn btn-danger" data-rate="again">✕ もう一度</button>
                <button class="btn btn-warning" data-rate="fuzzy">△ あいまい</button>
                <button class="btn btn-success" data-rate="mastered">◎ 覚えた！</button>
              </div>
              <div class="card-nav-buttons">
                <button class="btn card-nav-btn" id="cardPrevBtn" ${ui.cardIndex === 0 ? 'disabled' : ''}>← 前のカード</button>
                <button class="btn btn-primary card-nav-btn" id="cardNextBtn" ${ui.cardIndex >= ui.cardDeck.length - 1 ? 'disabled' : ''}>次のカード →</button>
              </div>
            </div>
          </div>
        `}
      </section>
    `;
  }

  function stripParentheticalHint(termStr) {
    // 「CRL（証明書失効リスト）」→「CRL」のようにカッコ内の日本語補足を隠す（全文字が消えない場合のみ）
    const stripped = String(termStr || '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
    return stripped.length >= 2 ? stripped : termStr;
  }

  function renderFlashcardBody(card) {
    if (!ui.cardFlipped) {
      const displayTerm = ui.cardStrictMode ? stripParentheticalHint(card.term) : card.term;
      return `
        <div>
          <div class="card-term">${esc(displayTerm)}</div>
          ${ui.cardStrictMode ? '' : `<div class="card-reading">${esc(card.reading)}</div>`}
        </div>
      `;
    }
    return `
      <div>
        <div style="font-size:1.18rem;font-weight:800;color:var(--primary);margin-top:12px;">${esc(card.term)}</div>
        <div class="muted" style="font-size:0.8rem;">${esc(card.reading)}</div>
        ${renderTermRichBlocks(card)}
        ${renderCardAiSection(card)}
      </div>
    `;
  }

  function formatAiAnswerHtml(text) {
    const escaped = esc(String(text || ''));
    return escaped
      .replace(/\*\*(.+?)\*\*/g, '<strong class="kw-bold">$1</strong>')
      .replace(/\n/g, '<br/>');
  }

  function renderCardAiSection(card) {
    const qas = window.IPAStorage.getCardQas(ui.course, card.id);
    const isSignedIn = !!(window.IPACloud && window.IPACloud.getUser());
    return `
      <div class="card-ai-box" id="cardAiBox">
        <div class="card-ai-head">
          <span class="card-ai-title">🤖 この用語についてAIに質問${qas.length > 0 ? `（記録 ${qas.length}件）` : ''}</span>
          ${!isSignedIn ? `<span class="muted" style="font-size:0.72rem;">※右上の「同期」ログインで利用可</span>` : ''}
        </div>

        ${qas.length > 0 ? `
          <div class="card-ai-list">
            ${qas.map((item) => `
              <div class="card-ai-item">
                <div class="card-ai-q-row">
                  <div class="card-ai-q">Q. ${esc(item.q)}</div>
                  <button type="button" class="card-ai-del" data-del-card-qa="${esc(item.id)}" title="このQ&Aを削除">✕</button>
                </div>
                <div class="card-ai-a">${formatAiAnswerHtml(item.a)}</div>
                <div class="card-ai-meta">${formatDateTime(item.createdAt)}${item.model ? ` ・ ${esc(item.model)}` : ''}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="card-ai-chips">
          <button type="button" class="card-ai-chip" data-ai-quick="工場の業務にたとえてわかりやすく教えてください" ${ui.cardAiLoading ? 'disabled' : ''}>🏭 工場の例で</button>
          <button type="button" class="card-ai-chip" data-ai-quick="似た用語との違いを簡潔に教えてください" ${ui.cardAiLoading ? 'disabled' : ''}>🔀 似た用語と違い</button>
          <button type="button" class="card-ai-chip" data-ai-quick="試験ではどんなひっかけや問われ方をしやすいですか？" ${ui.cardAiLoading ? 'disabled' : ''}>📝 試験の狙われ方</button>
        </div>

        <div class="card-ai-form">
          <input type="text" id="cardAiInput" class="card-ai-input" placeholder="疑問を入力（例：なぜこれが必要？）" ${ui.cardAiLoading ? 'disabled' : ''} />
          <button type="button" class="btn btn-primary btn-sm" id="cardAiSendBtn" ${ui.cardAiLoading ? 'disabled' : ''}>
            ${ui.cardAiLoading ? '回答中…' : '質問する'}
          </button>
        </div>
        ${ui.cardAiError ? `<div class="card-ai-error">${esc(ui.cardAiError)}</div>` : ''}
      </div>
    `;
  }

  async function askCardAiQuestion(card, questionText) {
    const q = String(questionText || '').trim();
    if (!q || ui.cardAiLoading) return;
    ui.cardAiLoading = true;
    ui.cardAiError = '';
    const box = document.getElementById('cardAiBox');
    if (box) box.outerHTML = renderCardAiSection(card);
    bindCardAiEvents(card);

    try {
      const course = getCourseMeta();
      const history = window.IPAStorage.getCardQas(ui.course, card.id).slice(-4).map((x) => ({ q: x.q, a: x.a }));
      const res = await window.IPACloud.askCardAI({
        courseName: course.name,
        term: card.term,
        reading: card.reading || '',
        meaning: card.meaning || card.means || '',
        tip: card.tip || card.diff || '',
        question: q,
        history
      });
      window.IPAStorage.addCardQa(ui.course, card.id, q, res.answer, res.model || 'gemini');
      showToast('AIの回答をこのカードに記録しました');
    } catch (err) {
      ui.cardAiError = err.message || 'AIへの質問に失敗しました';
    } finally {
      ui.cardAiLoading = false;
      const cur = ui.cardDeck[ui.cardIndex];
      if (cur && cur.id === card.id && ui.cardFlipped) {
        const curBox = document.getElementById('cardAiBox');
        if (curBox) {
          curBox.outerHTML = renderCardAiSection(cur);
          bindCardAiEvents(cur);
        }
      }
    }
  }

  function bindCardAiEvents(card) {
    if (!card) return;
    const send = () => {
      const inp = document.getElementById('cardAiInput');
      if (!inp) return;
      askCardAiQuestion(card, inp.value);
    };
    document.getElementById('cardAiSendBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      send();
    });
    document.getElementById('cardAiInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        send();
      }
    });
    document.querySelectorAll('#cardAiBox [data-ai-quick]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        askCardAiQuestion(card, btn.dataset.aiQuick);
      });
    });
    document.querySelectorAll('#cardAiBox [data-del-card-qa]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.IPAStorage.deleteCardQa(ui.course, card.id, btn.dataset.delCardQa);
        const curBox = document.getElementById('cardAiBox');
        if (curBox) {
          curBox.outerHTML = renderCardAiSection(card);
          bindCardAiEvents(card);
        }
        showToast('Q&A記録を削除しました');
      });
    });
  }

  function flipCardInPlace() {
    const card = ui.cardDeck[ui.cardIndex];
    const cardEl = document.getElementById('flashcardEl');
    const bodyEl = document.getElementById('flashcardBody');
    if (!card || !cardEl || !bodyEl) {
      render();
      return;
    }
    ui.cardFlipped = !ui.cardFlipped;
    ui.cardAiError = '';
    cardEl.classList.toggle('flipped', ui.cardFlipped);
    bodyEl.innerHTML = renderFlashcardBody(card);
    bodyEl.querySelectorAll('[data-jump-term]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLookupWithTerm(btn.dataset.jumpTerm);
      });
    });
    if (ui.cardFlipped) bindCardAiEvents(card);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => window.scrollTo(0, 0));
  }

  function rateCurrentCard(status) {
    const card = ui.cardDeck[ui.cardIndex];
    if (!card) return;
    window.IPAStorage.recordTerm(ui.course, card.id, status);
    if (ui.cardIndex < ui.cardDeck.length - 1) {
      ui.cardIndex++;
      ui.cardFlipped = false;
    } else {
      ui.cardFlipped = false;
      showToast('このデッキの最後まで到達しました！');
    }
    render();
    window.scrollTo(0, 0);
  }

  function bindCardEvents() {
    document.getElementById('cardFilterToggleBtn')?.addEventListener('click', () => {
      ui.cardFilterOpen = !ui.cardFilterOpen;
      render();
    });
    document.getElementById('cardStrictBtn')?.addEventListener('click', () => {
      ui.cardStrictMode = !ui.cardStrictMode;
      showToast(ui.cardStrictMode ? 'ガチチェックON：表面の日本語ヒントを隠します' : '通常表示に戻しました');
      render();
    });
    document.getElementById('cardDomainSel')?.addEventListener('change', (e) => {
      ui.cardFilter.domain = e.target.value;
      rebuildCardDeck(false);
      render();
    });
    document.getElementById('cardStatusSel')?.addEventListener('change', (e) => {
      ui.cardFilter.status = e.target.value;
      rebuildCardDeck(false);
      render();
    });
    document.getElementById('cardRankSel')?.addEventListener('change', (e) => {
      ui.cardFilter.rank = e.target.value;
      rebuildCardDeck(false);
      render();
    });
    document.getElementById('cardKindSel')?.addEventListener('change', (e) => {
      ui.cardFilter.kind = e.target.value;
      rebuildCardDeck(false);
      render();
    });
    document.getElementById('jumpBackBtn')?.addEventListener('click', () => goBackFromJump());
    document.getElementById('cardOpenListBtn')?.addEventListener('click', () => setView('list'));
    document.getElementById('cardShuffleBtn')?.addEventListener('click', () => {
      rebuildCardDeck(true);
      showToast('カードをシャッフルしました');
      render();
    });
    document.getElementById('cardResetFilterBtn')?.addEventListener('click', () => {
      ui.cardFilter = { domain: 'all', status: 'all', rank: 'all', kind: 'all' };
      rebuildCardDeck(false);
      render();
    });
    document.getElementById('flashcardEl')?.addEventListener('click', (e) => {
      if (e.target.closest('[data-jump-term], .inline-term-link, mark.user-hl, .hl-manage-bar, .card-ai-box')) return;
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      flipCardInPlace();
    });
    if (ui.cardFlipped && ui.cardDeck[ui.cardIndex]) {
      bindCardAiEvents(ui.cardDeck[ui.cardIndex]);
    }
    document.querySelectorAll('#flashcardEl [data-jump-term]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLookupWithTerm(btn.dataset.jumpTerm);
      });
    });
    document.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => rateCurrentCard(btn.dataset.rate));
    });
    document.getElementById('cardPrevBtn')?.addEventListener('click', () => {
      if (ui.cardIndex > 0) {
        ui.cardIndex--;
        ui.cardFlipped = false;
        render();
        window.scrollTo(0, 0);
      }
    });
    document.getElementById('cardNextBtn')?.addEventListener('click', () => {
      if (ui.cardIndex < ui.cardDeck.length - 1) {
        ui.cardIndex++;
        ui.cardFlipped = false;
        render();
        window.scrollTo(0, 0);
      }
    });
  }

  // =========================================================
  // 科目A 4択演習
  // =========================================================
  function startQASession(config) {
    const data = getCourseData();
    const state = window.IPAStorage.load();
    const qRecs = (state.courses[ui.course] && state.courses[ui.course].questions) || {};

    let pool = [...data.qa];
    if (config.mode === 'domain' && config.domain !== 'all') {
      pool = pool.filter((q) => q.domain === config.domain);
    } else if (config.mode === 'weak') {
      pool = pool.filter((q) => qRecs[q.id]?.wrongFlag);
    } else if (config.mode === 'unseen') {
      pool = pool.filter((q) => !qRecs[q.id] || qRecs[q.id].attempts === 0);
    }

    pool = shuffle(pool).slice(0, config.count).map(shuffleQuestionChoices);
    ui.qaConfig = { ...config };
    ui.qaSession = {
      items: pool,
      index: 0,
      selected: null,
      correctCount: 0,
      finished: pool.length === 0
    };
  }

  function renderQA() {
    const course = getCourseMeta();
    const data = getCourseData();
    const state = window.IPAStorage.load();
    const qRecs = (state.courses[ui.course] && state.courses[ui.course].questions) || {};
    const qaDomains = course.domains.filter((d) => d.id !== 'subject-b');
    const weakCount = data.qa.filter((q) => qRecs[q.id]?.wrongFlag).length;
    const unseenCount = data.qa.filter((q) => !qRecs[q.id] || qRecs[q.id].attempts === 0).length;

    if (!ui.qaSession) {
      return `
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">科目A 4択問題 演習（全${data.qa.length}問）</h2>
          </div>
          <p class="muted" style="margin-bottom:14px;">出題モードと問題数を選んでスタートしてください。解答後に詳しい解説が表示されます。</p>

          <div class="filter-bar">
            <select class="input-select" id="qaModeSel">
              <option value="all" ${ui.qaConfig.mode === 'all' ? 'selected' : ''}>全分野からランダム</option>
              <option value="domain" ${ui.qaConfig.mode === 'domain' ? 'selected' : ''}>分野を指定して集中演習</option>
              <option value="weak" ${ui.qaConfig.mode === 'weak' ? 'selected' : ''}>苦手・間違えた問題のみ（${weakCount}問）</option>
              <option value="unseen" ${ui.qaConfig.mode === 'unseen' ? 'selected' : ''}>未解答のみ（${unseenCount}問）</option>
            </select>

            <select class="input-select" id="qaDomainSel" style="${ui.qaConfig.mode === 'domain' ? '' : 'display:none;'}">
              ${qaDomains.map((d) => `<option value="${esc(d.id)}" ${ui.qaConfig.domain === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            </select>

            <select class="input-select" id="qaCountSel">
              <option value="5" ${ui.qaConfig.count === 5 ? 'selected' : ''}>5問（スキマ時間）</option>
              <option value="10" ${ui.qaConfig.count === 10 ? 'selected' : ''}>10問（標準）</option>
              <option value="20" ${ui.qaConfig.count === 20 ? 'selected' : ''}>20問（しっかり）</option>
              <option value="999" ${ui.qaConfig.count === 999 ? 'selected' : ''}>該当する全問</option>
            </select>
          </div>

          <button class="btn btn-primary" id="startQaBtn">演習をスタート</button>
        </section>
      `;
    }

    const s = ui.qaSession;
    if (s.items.length === 0) {
      return `
        <section class="panel" style="text-align:center;padding:30px;">
          <p class="muted" style="margin-bottom:14px;">この条件に該当する問題がありません（すべてクリア済みです！）。</p>
          <button class="btn btn-primary" id="qaBackConfigBtn">条件選択へ戻る</button>
        </section>
      `;
    }

    if (s.finished) {
      const rate = Math.round((s.correctCount / s.items.length) * 100);
      return `
        <section class="panel">
          <h2 class="panel-title" style="margin-bottom:10px;">科目A 演習結果</h2>
          <div style="margin-bottom:14px;">
            <span class="score-big">${rate}%</span>
            <span class="score-unit">（${s.correctCount} / ${s.items.length} 問正解）</span>
          </div>
          <p class="muted" style="margin-bottom:16px;">${rate >= 80 ? '素晴らしい正答率です！この調子で全分野80%以上をキープしましょう。' : '間違えた問題は自動で「苦手リスト」に追加されました。解説を復習して再挑戦しましょう！'}</p>
          <div class="btn-row">
            <button class="btn btn-primary" id="qaRetryBtn">同じ条件でもう一度</button>
            <button class="btn" id="qaBackConfigBtn">条件を変更する</button>
            <button class="btn" id="qaGoHomeBtn">ダッシュボードへ</button>
          </div>
        </section>
      `;
    }

    const q = s.items[s.index];
    const isAnswered = s.selected !== null;
    const isCorrect = s.selected === q.answer;
    const isWeak = !!qRecs[q.id]?.wrongFlag;

    return `
      <section class="panel">
        <div class="q-header">
          <div>
            <span class="badge badge-b">${esc(domainName(q.domain))}</span>
            <span class="muted" style="margin-left:8px;">問題 ${s.index + 1} / ${s.items.length}</span>
          </div>
          <div class="btn-row">
            <button class="btn btn-sm ${isWeak ? 'btn-warning' : ''}" id="qaToggleWeakBtn">
              ${isWeak ? '★ 苦手登録中' : '☆ 苦手に追加'}
            </button>
            <button class="btn btn-sm" id="qaBackConfigBtn">終了</button>
          </div>
        </div>

        <div class="q-stem">${esc(q.q)}</div>

        <div class="choices">
          ${q.choices.map((ch, idx) => {
            let cls = 'choice-btn';
            if (isAnswered) {
              if (idx === q.answer) cls += ' correct';
              else if (idx === s.selected) cls += ' wrong';
            }
            return `
              <button class="${cls}" data-qa-choice="${idx}" ${isAnswered ? 'disabled' : ''}>
                <span class="choice-key">${CHOICE_LABELS[idx]}</span>
                <span>${esc(ch)}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${isAnswered ? `
          <div class="explain-box hl-scope ${isCorrect ? '' : 'is-wrong'}" data-hl-id="${esc(q.id)}">
            <div class="explain-title">${isCorrect ? '✅ 正解！' : `✕ 不正解（正解：${CHOICE_LABELS[q.answer]}）`}</div>
            <div>${renderWithHighlights(q.explain, q.id)}</div>
            ${renderHighlightManager(q.id)}
          </div>
          <div class="btn-row" style="margin-top:14px;justify-content:space-between;">
            ${isCorrect && !isWeak ? `<button class="btn btn-warning btn-sm" id="qaGuessWeakBtn">🤔 勘で正解（復習に残す）</button>` : '<span></span>'}
            <button class="btn btn-primary" id="qaNextBtn">
              ${s.index < s.items.length - 1 ? '次の問題へ →' : '結果を見る'}
            </button>
          </div>
        ` : ''}
      </section>
    `;
  }

  function bindQAEvents() {
    document.getElementById('qaModeSel')?.addEventListener('change', (e) => {
      ui.qaConfig.mode = e.target.value;
      render();
    });
    document.getElementById('qaDomainSel')?.addEventListener('change', (e) => {
      ui.qaConfig.domain = e.target.value;
    });
    document.getElementById('qaCountSel')?.addEventListener('change', (e) => {
      ui.qaConfig.count = Number(e.target.value);
    });
    document.getElementById('startQaBtn')?.addEventListener('click', () => {
      const mode = document.getElementById('qaModeSel').value;
      const domain = document.getElementById('qaDomainSel')?.value || 'all';
      const count = Number(document.getElementById('qaCountSel').value);
      startQASession({ mode, domain, count });
      render();
    });

    document.querySelectorAll('[data-qa-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.qaChoice);
        const s = ui.qaSession;
        const q = s.items[s.index];
        s.selected = idx;
        const ok = idx === q.answer;
        if (ok) s.correctCount++;
        window.IPAStorage.recordAnswer(ui.course, q.id, ok);
        render();
      });
    });

    document.getElementById('qaNextBtn')?.addEventListener('click', () => {
      const s = ui.qaSession;
      if (s.index < s.items.length - 1) {
        s.index++;
        s.selected = null;
      } else {
        s.finished = true;
      }
      render();
    });

    document.getElementById('qaToggleWeakBtn')?.addEventListener('click', () => {
      const q = ui.qaSession.items[ui.qaSession.index];
      const flagged = window.IPAStorage.toggleWeak(ui.course, q.id);
      showToast(flagged ? '苦手リストに追加しました' : '苦手リストから外しました');
      render();
    });

    document.getElementById('qaGuessWeakBtn')?.addEventListener('click', () => {
      const q = ui.qaSession.items[ui.qaSession.index];
      window.IPAStorage.toggleWeak(ui.course, q.id);
      showToast('「勘で正解」として苦手復習リストに残しました');
      render();
    });

    document.getElementById('qaRetryBtn')?.addEventListener('click', () => {
      startQASession(ui.qaConfig);
      render();
    });

    document.getElementById('qaBackConfigBtn')?.addEventListener('click', () => {
      ui.qaSession = null;
      render();
    });

    document.getElementById('qaGoHomeBtn')?.addEventListener('click', () => {
      ui.qaSession = null;
      setView('home');
    });
  }

  // =========================================================
  // 科目B 長文ケーススタディ演習
  // =========================================================
  function startQBSession(weakOnly = false, startIndex = 0) {
    const data = getCourseData();
    const state = window.IPAStorage.load();
    const qRecs = (state.courses[ui.course] && state.courses[ui.course].questions) || {};
    let items = [...data.qb];
    if (weakOnly) {
      items = items.filter((q) => qRecs[q.id]?.wrongFlag);
    }
    items = items.map(shuffleQuestionChoices);
    ui.qbSession = {
      items,
      index: Math.min(startIndex, Math.max(0, items.length - 1)),
      selected: null,
      correctCount: 0,
      finished: false
    };
  }

  function renderQB() {
    const data = getCourseData();
    const state = window.IPAStorage.load();
    const qRecs = (state.courses[ui.course] && state.courses[ui.course].questions) || {};

    if (!ui.qbSession) {
      const weakCount = data.qb.filter((q) => qRecs[q.id]?.wrongFlag).length;
      return `
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">科目B 長文ケーススタディ（全${data.qb.length}問）</h2>
          </div>
          <p class="muted" style="margin-bottom:14px;">実務で起こるセキュリティ事案を読み、担当者として最も適切な判断・対策を選ぶ実践演習です。</p>
          <div class="btn-row" style="margin-bottom:16px;">
            <button class="btn btn-primary" id="qbStartAllBtn">全${data.qb.length}ケースを順に解く</button>
            <button class="btn btn-warning" id="qbStartWeakBtn" ${weakCount === 0 ? 'disabled' : ''}>苦手ケースのみ復習 (${weakCount})</button>
          </div>

          <div class="domain-list">
            ${data.qb.map((c, i) => {
              const rec = qRecs[c.id];
              const badge = !rec || rec.attempts === 0
                ? '<span class="badge badge-start">未演習</span>'
                : rec.lastCorrect
                  ? '<span class="badge badge-safe">正解済</span>'
                  : '<span class="badge badge-danger">要復習</span>';
              return `
                <div class="domain-row" data-qb-jump="${i}">
                  <div class="domain-row-top">
                    <span class="domain-name">${esc(c.title)}</span>
                    ${badge}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }

    const s = ui.qbSession;
    if (s.items.length === 0) {
      return `
        <section class="panel" style="text-align:center;padding:30px;">
          <p class="muted" style="margin-bottom:12px;">対象のケース問題はありません。</p>
          <button class="btn btn-primary" id="qbBackBtn">ケース一覧へ戻る</button>
        </section>
      `;
    }

    if (s.finished) {
      const rate = Math.round((s.correctCount / s.items.length) * 100);
      return `
        <section class="panel">
          <h2 class="panel-title" style="margin-bottom:10px;">科目B ケース演習 完了</h2>
          <div style="margin-bottom:14px;">
            <span class="score-big">${rate}%</span>
            <span class="score-unit">（${s.correctCount} / ${s.items.length} 問正解）</span>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary" id="qbBackBtn">ケース一覧へ戻る</button>
            <button class="btn" id="qbHomeBtn">ダッシュボードへ</button>
          </div>
        </section>
      `;
    }

    const q = s.items[s.index];
    const isAnswered = s.selected !== null;
    const isCorrect = s.selected === q.answer;
    const isWeak = !!qRecs[q.id]?.wrongFlag;

    return `
      <section class="panel">
        <div class="q-header">
          <div>
            <span class="badge badge-b">科目B 実践ケース</span>
            <span class="muted" style="margin-left:8px;">${s.index + 1} / ${s.items.length}</span>
          </div>
          <div class="btn-row">
            <button class="btn btn-sm ${isWeak ? 'btn-warning' : ''}" id="qbToggleWeakBtn">
              ${isWeak ? '★ 苦手登録中' : '☆ 苦手に追加'}
            </button>
            <button class="btn btn-sm" id="qbBackBtn">一覧へ</button>
          </div>
        </div>

        <div class="fold-split">
          <div class="fold-pane-left sticky-pane">
            <div class="case-box hl-scope" data-hl-id="${esc(q.id)}" style="margin-bottom:0;">
              <div class="case-title">${esc(q.title)}</div>
              <div>${renderWithHighlights(q.scenario, q.id)}</div>
              ${renderHighlightManager(q.id)}
            </div>
          </div>

          <div class="fold-pane-right">
            <div class="q-stem">${esc(q.q)}</div>

            <div class="choices">
              ${q.choices.map((ch, idx) => {
                let cls = 'choice-btn';
                if (isAnswered) {
                  if (idx === q.answer) cls += ' correct';
                  else if (idx === s.selected) cls += ' wrong';
                }
                return `
                  <button class="${cls}" data-qb-choice="${idx}" ${isAnswered ? 'disabled' : ''}>
                    <span class="choice-key">${CHOICE_LABELS[idx]}</span>
                    <span>${esc(ch)}</span>
                  </button>
                `;
              }).join('')}
            </div>

            ${isAnswered ? `
              <div class="explain-box hl-scope ${isCorrect ? '' : 'is-wrong'}" data-hl-id="${esc(q.id)}">
                <div class="explain-title">${isCorrect ? '✅ 正解！' : `✕ 不正解（正解：${CHOICE_LABELS[q.answer]}）`}</div>
                <div>${renderWithHighlights(q.explain, q.id)}</div>
              </div>
              <div class="btn-row" style="margin-top:14px;justify-content:flex-end;">
                <button class="btn btn-primary" id="qbNextBtn">
                  ${s.index < s.items.length - 1 ? '次のケースへ →' : '結果を見る'}
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function bindQBEvents() {
    document.getElementById('qbStartAllBtn')?.addEventListener('click', () => {
      startQBSession(false, 0);
      render();
    });
    document.getElementById('qbStartWeakBtn')?.addEventListener('click', () => {
      startQBSession(true, 0);
      render();
    });
    document.querySelectorAll('[data-qb-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        startQBSession(false, Number(el.dataset.qbJump));
        render();
      });
    });
    document.querySelectorAll('[data-qb-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.qbChoice);
        const s = ui.qbSession;
        const q = s.items[s.index];
        s.selected = idx;
        const ok = idx === q.answer;
        if (ok) s.correctCount++;
        window.IPAStorage.recordAnswer(ui.course, q.id, ok);
        render();
      });
    });
    document.getElementById('qbNextBtn')?.addEventListener('click', () => {
      const s = ui.qbSession;
      if (s.index < s.items.length - 1) {
        s.index++;
        s.selected = null;
      } else {
        s.finished = true;
      }
      render();
    });
    document.getElementById('qbToggleWeakBtn')?.addEventListener('click', () => {
      const q = ui.qbSession.items[ui.qbSession.index];
      const flagged = window.IPAStorage.toggleWeak(ui.course, q.id);
      showToast(flagged ? '苦手リストに追加しました' : '苦手リストから外しました');
      render();
    });
    document.getElementById('qbBackBtn')?.addEventListener('click', () => {
      ui.qbSession = null;
      render();
    });
    document.getElementById('qbHomeBtn')?.addEventListener('click', () => {
      ui.qbSession = null;
      setView('home');
    });
  }

  // =========================================================
  // 本番CBT模擬試験（60問/120分・ハーフ30問/60分）
  // =========================================================
  function stopMockTimer() {
    if (ui.mockTimerId) {
      clearInterval(ui.mockTimerId);
      ui.mockTimerId = null;
    }
  }

  function formatSec(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function startMock(mode) {
    const data = getCourseData();
    const isFull = mode === 'full';
    const qaTarget = isFull ? 48 : 24;
    const qbTarget = isFull ? 12 : 6;
    const timeSec = isFull ? 120 * 60 : 60 * 60;

    const state = window.IPAStorage.load();
    const qRecs = (state.courses[ui.course] && state.courses[ui.course].questions) || {};
    const pickPrioritizingUnseen = (list, n) => {
      const unseen = shuffle(list.filter((q) => !qRecs[q.id] || qRecs[q.id].attempts === 0));
      const seen = shuffle(list.filter((q) => qRecs[q.id] && qRecs[q.id].attempts > 0));
      return [...unseen, ...seen].slice(0, Math.min(n, list.length)).map(shuffleQuestionChoices);
    };

    // 初見（未解答）問題を優先抽出しつつ、選択肢もシャッフル
    const qaPicked = pickPrioritizingUnseen(data.qa, qaTarget);
    const qbPicked = pickPrioritizingUnseen(data.qb, qbTarget);
    const items = [
      ...qaPicked.map((q) => ({ ...q, part: 'A' })),
      ...qbPicked.map((q) => ({ ...q, part: 'B' }))
    ];

    ui.mockSession = {
      mode,
      modeLabel: isFull ? '本番フル模試（60問）' : 'ハーフ模試（30問）',
      items,
      answers: new Array(items.length).fill(null),
      flags: new Array(items.length).fill(false),
      index: 0,
      remainingSec: timeSec,
      finished: false,
      result: null
    };

    stopMockTimer();
    ui.mockTimerId = setInterval(() => {
      if (!ui.mockSession || ui.mockSession.finished) {
        stopMockTimer();
        return;
      }
      ui.mockSession.remainingSec--;
      const tEl = document.getElementById('mockTimerDisplay');
      if (tEl) tEl.textContent = formatSec(Math.max(0, ui.mockSession.remainingSec));
      if (ui.mockSession.remainingSec <= 0) {
        finishMock();
      }
    }, 1000);

    render();
  }

  function finishMock() {
    stopMockTimer();
    const m = ui.mockSession;
    if (!m || m.finished) return;

    let correct = 0;
    let aTotal = 0, aCorrect = 0;
    let bTotal = 0, bCorrect = 0;
    const domainRes = {};

    m.items.forEach((q, idx) => {
      const chosen = m.answers[idx];
      const ok = chosen === q.answer;
      if (ok) correct++;
      if (q.part === 'A') { aTotal++; if (ok) aCorrect++; }
      else { bTotal++; if (ok) bCorrect++; }

      if (!domainRes[q.domain]) domainRes[q.domain] = { total: 0, correct: 0 };
      domainRes[q.domain].total++;
      if (ok) domainRes[q.domain].correct++;

      // 学習履歴へ反映（未解答・不正解は苦手フラグON）
      window.IPAStorage.recordAnswer(ui.course, q.id, ok);
    });

    const rate = Math.round((correct / m.items.length) * 100);
    const score1000 = Math.round((correct / m.items.length) * 1000);
    const now = new Date();
    const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const result = {
      date: dateStr,
      mode: m.mode,
      modeLabel: m.modeLabel,
      total: m.items.length,
      correct,
      rate,
      score1000,
      aTotal, aCorrect,
      bTotal, bCorrect,
      domainRes,
      passed: score1000 >= 600
    };

    window.IPAStorage.recordMock(ui.course, result);
    m.finished = true;
    m.result = result;
    render();
  }

  function renderMock() {
    if (!ui.mockSession) {
      return `
        <section class="panel">
          <div class="panel-header">
            <h2 class="panel-title">本番CBT 模擬試験モード</h2>
          </div>
          <p class="muted" style="margin-bottom:16px;">
            本番のCBT試験と同じく、<strong>途中で答え合わせをせず最後まで解き切って一括採点</strong>します。<br/>
            「見直しフラグ」や「問題番号ジャンプ」も本番同様に利用できます。
          </p>

          <div class="grid-2" style="margin-bottom:16px;">
            <div class="stat-box">
              <div class="badge badge-safe" style="margin-bottom:6px;">本番完全準拠</div>
              <div style="font-weight:800;font-size:1.05rem;margin-bottom:4px;">フル模擬試験（60問 / 120分）</div>
              <p class="muted" style="margin-bottom:12px;">科目A 48問 ＋ 科目B 12問。ここで安定して<strong>80%以上（800点以上）</strong>を取れれば合格確実ラインです。</p>
              <button class="btn btn-primary" id="startFullMockBtn">フル模試を開始</button>
            </div>
            <div class="stat-box">
              <div class="badge badge-b" style="margin-bottom:6px;">時短チェック</div>
              <div style="font-weight:800;font-size:1.05rem;margin-bottom:4px;">ハーフ模擬試験（30問 / 60分）</div>
              <p class="muted" style="margin-bottom:12px;">科目A 24問 ＋ 科目B 6問。普段の実力測定やスキマ時間の模試練習に最適です。</p>
              <button class="btn btn-primary" id="startHalfMockBtn">ハーフ模試を開始</button>
            </div>
          </div>
        </section>
      `;
    }

    const m = ui.mockSession;
    if (m.finished && m.result) {
      const r = m.result;
      const verdictClass = r.rate >= 80 ? 'badge-safe' : r.score1000 >= 600 ? 'badge-likely' : 'badge-danger';
      const verdictText = r.rate >= 80 ? '合格確実レベル！' : r.score1000 >= 600 ? '合格基準クリア（あと少しで安全圏）' : '不合格圏（弱点分野を復習しよう）';

      return `
        <section class="verdict-card">
          <div class="verdict-top">
            <div>
              <div class="muted">${esc(r.modeLabel)} 採点結果</div>
              <div>
                <span class="score-big">${r.score1000}</span>
                <span class="score-unit"> / 1000点（正答率 ${r.rate}%：${r.correct}/${r.total}問）</span>
              </div>
            </div>
            <span class="badge ${verdictClass}">${verdictText}</span>
          </div>
          <div class="grid-2" style="margin-top:14px;">
            <div class="stat-box">
              <div class="stat-label">科目A（知識4択）</div>
              <div class="stat-value">${Math.round((r.aCorrect / r.aTotal) * 100)}%</div>
              <div class="stat-sub">${r.aCorrect} / ${r.aTotal} 問正解</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">科目B（実践ケース）</div>
              <div class="stat-value">${Math.round((r.bCorrect / r.bTotal) * 100)}%</div>
              <div class="stat-sub">${r.bCorrect} / ${r.bTotal} 問正解</div>
            </div>
          </div>
        </section>

        <section class="panel">
          <h3 class="panel-title" style="margin-bottom:10px;">分野別スコア</h3>
          <div class="domain-list" style="margin-bottom:16px;">
            ${Object.entries(r.domainRes).map(([dId, d]) => {
              const pct = Math.round((d.correct / d.total) * 100);
              const cls = pct >= 80 ? 'good' : pct >= 65 ? 'warn' : 'bad';
              return `
                <div class="domain-row" style="cursor:default;">
                  <div class="domain-row-top">
                    <span class="domain-name">${esc(domainName(dId))}</span>
                    <span><strong>${pct}%</strong>（${d.correct}/${d.total}）</span>
                  </div>
                  <div class="progress-track" style="height:8px;">
                    <div class="progress-fill ${cls}" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <h3 class="panel-title" style="margin-bottom:10px;">間違えた問題の振り返り</h3>
          <div class="domain-list" style="margin-bottom:16px;">
            ${m.items.map((q, idx) => {
              const chosen = m.answers[idx];
              if (chosen === q.answer) return '';
              return `
                <div class="explain-box is-wrong" style="margin-top:0;">
                  <div class="explain-title">問${idx + 1} [${esc(domainName(q.domain))}] — あなたの解答：${chosen === null ? '未解答' : CHOICE_LABELS[chosen]} ／ 正解：${CHOICE_LABELS[q.answer]}</div>
                  <div style="font-weight:600;margin-bottom:6px;">${esc(q.title ? q.title + '：' : '')}${esc(q.q)}</div>
                  <div style="color:var(--success);margin-bottom:4px;">正解：${CHOICE_LABELS[q.answer]}. ${esc(q.choices[q.answer])}</div>
                  <div class="muted">${esc(q.explain)}</div>
                </div>
              `;
            }).join('') || '<p style="color:var(--success);font-weight:700;">全問正解です！完璧です！</p>'}
          </div>

          <div class="btn-row">
            <button class="btn btn-primary" id="mockResetBtn">模試トップへ戻る</button>
            <button class="btn" id="mockGoHomeBtn">ダッシュボードへ</button>
          </div>
        </section>
      `;
    }

    const q = m.items[m.index];
    const answeredCount = m.answers.filter((x) => x !== null).length;

    return `
      <section class="panel">
        <div class="mock-topbar">
          <div>
            <strong>${esc(m.modeLabel)}</strong>
            <span class="muted" style="margin-left:8px;">解答済 ${answeredCount} / ${m.items.length}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="timer-pill">⏱ <span id="mockTimerDisplay">${formatSec(m.remainingSec)}</span></span>
            <button class="btn btn-danger btn-sm" id="mockSubmitBtn">採点して終了</button>
          </div>
        </div>

        <div class="mock-layout">
          <div>
            <div class="q-header">
              <div>
                <span class="badge badge-b">問${m.index + 1} / ${m.items.length}（科目${q.part}）</span>
                <span class="muted" style="margin-left:6px;">${esc(domainName(q.domain))}</span>
              </div>
              <button class="btn btn-sm ${m.flags[m.index] ? 'btn-warning' : ''}" id="mockFlagBtn">
                ${m.flags[m.index] ? '🚩 見直しフラグON' : '🏳 あとで見直す'}
              </button>
            </div>

            ${q.scenario ? `
              <div class="case-box">
                <div class="case-title">${esc(q.title)}</div>
                <div>${esc(q.scenario)}</div>
              </div>
            ` : ''}

            <div class="q-stem">${esc(q.q)}</div>

            <div class="choices">
              ${q.choices.map((ch, idx) => `
                <button class="choice-btn ${m.answers[m.index] === idx ? 'selected' : ''}" data-mock-choice="${idx}">
                  <span class="choice-key">${CHOICE_LABELS[idx]}</span>
                  <span>${esc(ch)}</span>
                </button>
              `).join('')}
            </div>

            <div class="btn-row" style="justify-content:space-between;margin-top:16px;">
              <button class="btn" id="mockPrevBtn" ${m.index === 0 ? 'disabled' : ''}>← 前の問題</button>
              <button class="btn btn-primary" id="mockNextBtn" ${m.index >= m.items.length - 1 ? 'disabled' : ''}>次の問題 →</button>
            </div>
          </div>

          <aside class="mock-sidebar">
            <div style="font-weight:700;font-size:0.88rem;margin-bottom:4px;">CBT 問題一覧</div>
            <div class="muted" style="font-size:0.76rem;margin-bottom:8px;">青＝解答済 ／ 黄点＝見直しフラグ</div>
            <div class="q-grid">
              ${m.items.map((_, idx) => {
                let cls = 'q-grid-btn';
                if (m.answers[idx] !== null) cls += ' answered';
                if (idx === m.index) cls += ' current';
                if (m.flags[idx]) cls += ' flagged';
                return `<button class="${cls}" data-mock-jump="${idx}">${idx + 1}</button>`;
              }).join('')}
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  function bindMockEvents() {
    document.getElementById('startFullMockBtn')?.addEventListener('click', () => startMock('full'));
    document.getElementById('startHalfMockBtn')?.addEventListener('click', () => startMock('half'));

    document.querySelectorAll('[data-mock-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.mockSession.answers[ui.mockSession.index] = Number(btn.dataset.mockChoice);
        render();
      });
    });

    document.getElementById('mockFlagBtn')?.addEventListener('click', () => {
      ui.mockSession.flags[ui.mockSession.index] = !ui.mockSession.flags[ui.mockSession.index];
      render();
    });

    document.getElementById('mockPrevBtn')?.addEventListener('click', () => {
      if (ui.mockSession.index > 0) {
        ui.mockSession.index--;
        render();
      }
    });

    document.getElementById('mockNextBtn')?.addEventListener('click', () => {
      if (ui.mockSession.index < ui.mockSession.items.length - 1) {
        ui.mockSession.index++;
        render();
      }
    });

    document.querySelectorAll('[data-mock-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.mockSession.index = Number(btn.dataset.mockJump);
        render();
      });
    });

    document.getElementById('mockSubmitBtn')?.addEventListener('click', () => {
      const unanswered = ui.mockSession.answers.filter((x) => x === null).length;
      const msg = unanswered > 0
        ? `まだ未解答の問題が ${unanswered} 問あります。このまま採点して終了しますか？`
        : 'すべての問題に解答済みです。採点して終了しますか？';
      if (confirm(msg)) finishMock();
    });

    document.getElementById('mockResetBtn')?.addEventListener('click', () => {
      ui.mockSession = null;
      render();
    });

    document.getElementById('mockGoHomeBtn')?.addEventListener('click', () => {
      ui.mockSession = null;
      setView('home');
    });
  }

  // =========================================================
  // 講座コース専用：ホーム・思い出す（アクティブリコール）・要点カード
  // =========================================================
  function renderLectureHome() {
    const data = getCourseData();
    const course = getCourseMeta();
    const recalls = window.IPAStorage.getRecalls(ui.course) || {};
    const st = window.IPAStorage.getStudyTime(ui.course);
    const allRecalls = data.recalls || [];
    const okCount = allRecalls.filter((q) => recalls[q.id]?.status === 'ok').length;
    const fuzzyCount = allRecalls.filter((q) => recalls[q.id]?.status === 'fuzzy').length;
    const ngCount = allRecalls.filter((q) => recalls[q.id]?.status === 'ng').length;
    const rate = allRecalls.length ? Math.round((okCount / allRecalls.length) * 100) : 0;

    return `
      <section class="verdict-card">
        <div class="verdict-top">
          <div>
            <div class="muted" style="margin-bottom:4px;">${esc(course.name)}</div>
            <div>
              <span class="score-big">${rate}%</span>
              <span class="score-unit"> 自分の言葉で言えた（${okCount} / ${allRecalls.length}問）</span>
            </div>
          </div>
          <span class="badge badge-likely">全${(data.lectures || []).length}回 収録中</span>
        </div>
        <div class="progress-track" style="margin:12px 0 10px;">
          <div class="progress-fill good" style="width:${rate}%"></div>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" id="lhStartRecall">🧠 思い出す演習をスタート</button>
          <button class="btn" id="lhStartKp">📌 要点カードを読む</button>
          <button class="btn" id="lhStartTerms">🃏 用語カード (${(data.terms || []).length})</button>
          <button class="btn" id="lhStartQa">✅ 4択補助 (${(data.qa || []).length})</button>
        </div>
      </section>

      <section class="grid-4" style="margin-bottom:16px;">
        <div class="stat-box">
          <div class="stat-label">言えた ◎</div>
          <div class="stat-value" style="color:var(--success);">${okCount}</div>
          <div class="stat-sub">定着済み</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">あやふや △</div>
          <div class="stat-value" style="color:var(--warning);">${fuzzyCount}</div>
          <div class="stat-sub">優先出題</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">言えなかった ✕</div>
          <div class="stat-value" style="color:var(--danger);">${ngCount}</div>
          <div class="stat-sub">最優先出題</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">講座の学習時間</div>
          <div class="stat-value">${formatDuration(st.totalSec)}</div>
          <div class="stat-sub">今日 ${formatDuration(st.todaySec)}</div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">収録済みの回</h2>
        </div>
        <div class="domain-list">
          ${(data.lectures || []).map((lec) => {
            const lRecs = lec.recalls || [];
            const lOk = lRecs.filter((q) => recalls[q.id]?.status === 'ok').length;
            return `
              <div class="domain-row" data-jump-lecture="${lec.lectureNo}">
                <div class="domain-row-top">
                  <div>
                    <span class="badge ${lec.status === '確定' ? 'badge-safe' : 'badge-close'}" style="margin-right:6px;">${esc(lec.status)}</span>
                    <span class="domain-name">${esc(lec.title)}</span>
                  </div>
                  <strong>${lOk}/${lRecs.length}問</strong>
                </div>
                <div class="domain-meta">問い${lRecs.length}問・要点${(lec.keyPoints || []).length}枚・用語${(lec.terms || []).length}語・4択${(lec.mcqs || []).length}問</div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function bindLectureHomeEvents() {
    document.getElementById('lhStartRecall')?.addEventListener('click', () => setView('recall'));
    document.getElementById('lhStartKp')?.addEventListener('click', () => setView('keypoints'));
    document.getElementById('lhStartTerms')?.addEventListener('click', () => setView('cards'));
    document.getElementById('lhStartQa')?.addEventListener('click', () => setView('qa'));
    document.querySelectorAll('[data-jump-lecture]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.recallFilter.part = 'all';
        rebuildRecallDeck(true);
        setView('recall');
      });
    });
  }

  function rebuildRecallDeck(weighted = true) {
    const data = getCourseData();
    const recalls = window.IPAStorage.getRecalls(ui.course) || {};
    let list = (data.recalls || []).filter((q) => {
      if (ui.recallFilter.part !== 'all' && q.part !== ui.recallFilter.part) return false;
      if (ui.recallFilter.status !== 'all' && q.status !== ui.recallFilter.status) return false;
      if (ui.recallFilter.examTag !== 'all' && q.examTag !== ui.recallFilter.examTag) return false;
      const st = recalls[q.id]?.status || 'unseen';
      if (ui.recallFilter.judge === 'weak' && !['ng', 'fuzzy'].includes(st)) return false;
      if (ui.recallFilter.judge === 'unseen' && st !== 'unseen') return false;
      return true;
    });

    if (weighted || ui.recallFilter.judge === 'priority') {
      // 重み付け出題：言えなかった(ng) → あやふや(fuzzy) → 未学習(unseen) → 言えた(ok) の優先順でシャッフル
      const ng = shuffle(list.filter((q) => recalls[q.id]?.status === 'ng'));
      const fuzzy = shuffle(list.filter((q) => recalls[q.id]?.status === 'fuzzy'));
      const unseen = shuffle(list.filter((q) => !recalls[q.id]));
      const ok = shuffle(list.filter((q) => recalls[q.id]?.status === 'ok'));
      list = [...ng, ...fuzzy, ...unseen, ...ok];
    }

    ui.recallDeck = list;
    ui.recallIndex = 0;
    ui.recallRevealed = false;
    ui.recallMemo = '';
  }

  function renderRecall() {
    const data = getCourseData();
    const recalls = window.IPAStorage.getRecalls(ui.course) || {};
    const parts = Array.from(new Set((data.recalls || []).map((q) => q.part)));
    const q = ui.recallDeck[ui.recallIndex];
    const qSt = q ? (recalls[q.id]?.status || 'unseen') : null;
    const stBadge = {
      unseen: ['未学習', 'badge-start'],
      ng: ['言えなかった', 'badge-danger'],
      fuzzy: ['あやふや', 'badge-close'],
      ok: ['言えた', 'badge-safe']
    };

    const sumParts = [];
    if (ui.recallFilter.part !== 'all') sumParts.push(ui.recallFilter.part);
    if (ui.recallFilter.status !== 'all') sumParts.push(ui.recallFilter.status);
    if (ui.recallFilter.examTag !== 'all') sumParts.push(ui.recallFilter.examTag);
    if (ui.recallFilter.judge === 'priority') sumParts.push('苦手優先');
    if (ui.recallFilter.judge === 'weak') sumParts.push('要復習のみ');
    if (ui.recallFilter.judge === 'unseen') sumParts.push('未学習のみ');
    const summaryText = sumParts.join(' / ') || 'すべて';

    return `
      <section class="panel ${q ? 'cards-panel-with-dock' : ''}">
        <div class="panel-header" style="margin-bottom:8px;">
          <h2 class="panel-title">🧠 問いを見て思い出す</h2>
          <span class="muted">${ui.recallDeck.length > 0 ? `${ui.recallIndex + 1} / ${ui.recallDeck.length} 問` : '0 問'}</span>
        </div>

        <div class="filter-compact-bar">
          <button type="button" class="btn btn-sm filter-toggle-btn" id="recallFilterToggleBtn">
            ⚙️ 絞り込み：<span style="color:var(--primary);">${esc(summaryText)}</span> ${ui.recallFilterOpen ? '▴' : '▾'}
          </button>
          <button type="button" class="btn btn-sm" id="recallShuffleBtn" title="苦手優先でシャッフル">🔀</button>
        </div>

        ${ui.recallFilterOpen ? `
          <div class="filter-bar" style="margin-top:8px;">
            <select class="input-select" id="recallPartSel">
              <option value="all">すべてのパート</option>
              ${parts.map((p) => `<option value="${esc(p)}" ${ui.recallFilter.part === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
            <select class="input-select" id="recallJudgeSel">
              <option value="priority" ${ui.recallFilter.judge === 'priority' ? 'selected' : ''}>苦手優先（おすすめ）</option>
              <option value="all" ${ui.recallFilter.judge === 'all' ? 'selected' : ''}>順番どおり</option>
              <option value="weak" ${ui.recallFilter.judge === 'weak' ? 'selected' : ''}>言えなかった・あやふやのみ</option>
              <option value="unseen" ${ui.recallFilter.judge === 'unseen' ? 'selected' : ''}>未学習のみ</option>
            </select>
            <select class="input-select" id="recallExamSel">
              <option value="all">試験対応：すべて</option>
              <option value="SG" ${ui.recallFilter.examTag === 'SG' ? 'selected' : ''}>SG対応</option>
              <option value="FE" ${ui.recallFilter.examTag === 'FE' ? 'selected' : ''}>FE対応</option>
              <option value="両方" ${ui.recallFilter.examTag === '両方' ? 'selected' : ''}>SG・FE両方</option>
              <option value="実務のみ" ${ui.recallFilter.examTag === '実務のみ' ? 'selected' : ''}>実務のみ</option>
            </select>
            <select class="input-select" id="recallStatusSel">
              <option value="all">確定・仮：すべて</option>
              <option value="確定" ${ui.recallFilter.status === '確定' ? 'selected' : ''}>確定のみ</option>
              <option value="予定（仮）" ${ui.recallFilter.status === '予定（仮）' ? 'selected' : ''}>予定（仮）のみ</option>
            </select>
          </div>
        ` : ''}

        ${!q ? `
          <div style="text-align:center;padding:30px 12px;">
            <p class="muted" style="margin-bottom:12px;">該当する問いはありません。</p>
            <button class="btn btn-primary" id="recallResetBtn">絞り込みをリセット</button>
          </div>
        ` : `
          <div class="stat-box" style="padding:18px;margin-top:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
              <div>
                <span class="badge badge-b">${esc(q.part)}</span>
                <span class="badge ${q.status === '確定' ? 'badge-safe' : 'badge-close'}" style="margin-left:4px;">${esc(q.status)}</span>
                <span class="badge badge-a" style="margin-left:4px;">${esc(q.type)}</span>
                <span class="badge badge-start" style="margin-left:4px;">${esc(q.examTag)}${q.syllabus ? ': ' + esc(q.syllabus) : ''}</span>
              </div>
              <span class="badge ${stBadge[qSt][1]}">${stBadge[qSt][0]}</span>
            </div>

            <div class="q-stem" style="font-size:1.08rem;margin-bottom:14px;">${esc(q.q)}</div>

            <textarea id="recallMemoInput" class="note-textarea" style="min-height:66px;margin-bottom:12px;" placeholder="自分の考えメモ（空欄のまま頭の中で考えてもOK）">${esc(ui.recallMemo)}</textarea>

            ${!ui.recallRevealed ? `
              <button type="button" class="btn btn-primary" id="recallRevealBtn" style="width:100%;min-height:48px;">答えを見る</button>
            ` : `
              <div class="term-deep-blocks hl-scope" data-hl-id="${esc(q.id)}">
                <div class="deep-block deep-tip">
                  <div class="deep-block-title">✅ 短い正解</div>
                  <div style="font-weight:700;font-size:0.96rem;">${renderWithHighlights(q.answer, q.id)}</div>
                </div>
                <div class="deep-block deep-theory">
                  <div class="deep-block-title">📘 解説</div>
                  <div>${renderWithHighlights(q.explain, q.id)}</div>
                </div>
                ${renderHighlightManager(q.id)}
              </div>
            `}
          </div>

          <div class="card-fixed-dock">
            <div class="card-fixed-dock-inner">
              <div class="rate-buttons">
                <button class="btn btn-danger" data-recall-rate="ng">✕ 言えなかった</button>
                <button class="btn btn-warning" data-recall-rate="fuzzy">△ あやふや</button>
                <button class="btn btn-success" data-recall-rate="ok">◎ 言えた</button>
              </div>
              <div class="card-nav-buttons">
                <button class="btn card-nav-btn" id="recallPrevBtn" ${ui.recallIndex === 0 ? 'disabled' : ''}>← 前の問い</button>
                <button class="btn btn-primary card-nav-btn" id="recallNextBtn" ${ui.recallIndex >= ui.recallDeck.length - 1 ? 'disabled' : ''}>次の問い →</button>
              </div>
            </div>
          </div>
        `}
      </section>
    `;
  }

  function bindRecallEvents() {
    document.getElementById('recallFilterToggleBtn')?.addEventListener('click', () => {
      ui.recallFilterOpen = !ui.recallFilterOpen;
      render();
    });
    document.getElementById('recallShuffleBtn')?.addEventListener('click', () => {
      rebuildRecallDeck(true);
      showToast('苦手を優先してシャッフルしました');
      render();
    });
    document.getElementById('recallPartSel')?.addEventListener('change', (e) => {
      ui.recallFilter.part = e.target.value;
      rebuildRecallDeck(ui.recallFilter.judge === 'priority');
      render();
    });
    document.getElementById('recallJudgeSel')?.addEventListener('change', (e) => {
      ui.recallFilter.judge = e.target.value;
      rebuildRecallDeck(e.target.value === 'priority');
      render();
    });
    document.getElementById('recallExamSel')?.addEventListener('change', (e) => {
      ui.recallFilter.examTag = e.target.value;
      rebuildRecallDeck(ui.recallFilter.judge === 'priority');
      render();
    });
    document.getElementById('recallStatusSel')?.addEventListener('change', (e) => {
      ui.recallFilter.status = e.target.value;
      rebuildRecallDeck(ui.recallFilter.judge === 'priority');
      render();
    });
    document.getElementById('recallResetBtn')?.addEventListener('click', () => {
      ui.recallFilter = { part: 'all', status: 'all', examTag: 'all', judge: 'priority' };
      rebuildRecallDeck(true);
      render();
    });
    document.getElementById('recallMemoInput')?.addEventListener('input', (e) => {
      ui.recallMemo = e.target.value;
    });
    document.getElementById('recallRevealBtn')?.addEventListener('click', () => {
      ui.recallRevealed = true;
      render();
    });
    document.querySelectorAll('[data-recall-rate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = ui.recallDeck[ui.recallIndex];
        if (!q) return;
        window.IPAStorage.recordRecall(ui.course, q.id, btn.dataset.recallRate);
        if (ui.recallIndex < ui.recallDeck.length - 1) {
          ui.recallIndex++;
          ui.recallRevealed = false;
          ui.recallMemo = '';
        } else {
          showToast('このセットの最後まで到達しました！');
        }
        render();
      });
    });
    document.getElementById('recallPrevBtn')?.addEventListener('click', () => {
      if (ui.recallIndex > 0) {
        ui.recallIndex--;
        ui.recallRevealed = false;
        ui.recallMemo = '';
        render();
      }
    });
    document.getElementById('recallNextBtn')?.addEventListener('click', () => {
      if (ui.recallIndex < ui.recallDeck.length - 1) {
        ui.recallIndex++;
        ui.recallRevealed = false;
        ui.recallMemo = '';
        render();
      }
    });
  }

  function renderKeyPoints() {
    const data = getCourseData();
    const allKp = data.keyPoints || [];
    const parts = Array.from(new Set(allKp.map((k) => k.part)));
    const list = allKp.filter((k) => ui.kpPartFilter === 'all' || k.part === ui.kpPartFilter);

    return `
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">📌 要点カード（${list.length}枚）</h2>
          <select class="input-select" id="kpPartSel">
            <option value="all">すべてのパート</option>
            ${parts.map((p) => `<option value="${esc(p)}" ${ui.kpPartFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </div>

        <div class="domain-list">
          ${list.map((k) => `
            <div class="stat-box hl-scope" data-hl-id="${esc(k.id)}" style="padding:16px;">
              <div style="margin-bottom:8px;">
                <span class="badge badge-b">${esc(k.part)}</span>
                <span class="badge ${k.status === '確定' ? 'badge-safe' : 'badge-close'}" style="margin-left:4px;">${esc(k.status)}</span>
                <span class="badge badge-start" style="margin-left:4px;">${esc(k.examTag)}${k.syllabus ? ': ' + esc(k.syllabus) : ''}</span>
              </div>
              <div style="font-size:1.04rem;font-weight:800;color:var(--primary);margin-bottom:10px;">${esc(k.title)}</div>
              <div class="term-deep-blocks" style="margin-top:0;">
                <div class="deep-block deep-theory">
                  <div class="deep-block-title">📌 要点</div>
                  <div>${renderWithHighlights(k.point, k.id)}</div>
                </div>
                <div class="deep-block deep-intuition">
                  <div class="deep-block-title">⚠️ 採用しないと何が起きるか</div>
                  <div>${renderWithHighlights(k.withoutIt, k.id)}</div>
                </div>
                <div class="deep-block deep-tip">
                  <div class="deep-block-title">🧭 判断の目安</div>
                  <div>${renderWithHighlights(k.guideline, k.id)}</div>
                </div>
                ${renderHighlightManager(k.id)}
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  function bindKeyPointsEvents() {
    document.getElementById('kpPartSel')?.addEventListener('change', (e) => {
      ui.kpPartFilter = e.target.value;
      render();
    });
  }

  // =========================================================
  // 単語帳一覧（絞り込み＋ホバー/タップで英語・直感解説＋ジャンプ）
  // =========================================================
  function getFilteredWordList() {
    const data = getCourseData();
    const state = window.IPAStorage.load();
    const cTerms = (state.courses[ui.course] && state.courses[ui.course].terms) || {};
    const f = ui.listFilter;
    const qLower = (f.q || '').trim().toLowerCase();

    return (data.terms || []).filter((t) => {
      if (f.domain !== 'all' && t.domain !== f.domain) return false;
      if (f.rank !== 'all' && t.rank !== f.rank) return false;
      if (f.kind === 'basic' && isSummaryCard(t)) return false;
      if (f.kind === 'summary' && !isSummaryCard(t)) return false;
      const st = (cTerms[t.id] && cTerms[t.id].status) || 'unseen';
      if (f.status === 'todo' && st === 'mastered') return false;
      if (f.status !== 'all' && f.status !== 'todo' && st !== f.status) return false;

      if (qLower) {
        const acr = findAcronymForCard(t);
        const sStudy = (window.SG_TERMS_S_STUDY && window.SG_TERMS_S_STUDY[t.id]) || null;
        const hay = [
          t.term, t.reading, t.meaning, t.tip, t.wish, t.means, t.mechanism, t.diff,
          sStudy ? `${sStudy.wish || ''} ${sStudy.means || ''} ${sStudy.mechanism || ''} ${sStudy.diff || ''}` : '',
          acr ? `${acr.abbr || ''} ${acr.full || ''} ${acr.easy || ''} ${acr.words || ''}` : ''
        ].join(' ').toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }

  function renderWordListResultsHtml() {
    const data = getCourseData();
    const total = (data.terms || []).length;
    const state = window.IPAStorage.load();
    const cTerms = (state.courses[ui.course] && state.courses[ui.course].terms) || {};
    const items = getFilteredWordList();
    const statusLabel = { unseen: '未学習', again: 'もう一度', fuzzy: 'あいまい', mastered: '覚えた' };
    const statusClass = { unseen: 'badge-start', again: 'badge-danger', fuzzy: 'badge-close', mastered: 'badge-safe' };

    const hide = ui.listHideAnswers;
    const modeHint = hide
      ? 'チェック中（カーソル／ⓘ で答え表示）'
      : '全表示中（クリック／タップで単語帳へ）';
    const metaHtml = `
      <span>表示中：<strong>${items.length}</strong> / ${total} 語｜${modeHint}</span>
      ${(ui.listFilter.q || ui.listFilter.domain !== 'all' || ui.listFilter.rank !== 'all' || ui.listFilter.status !== 'all' || ui.listFilter.kind !== 'all')
        ? `<button type="button" class="btn btn-sm" id="wlResetBtn">リセット</button>`
        : ''}
    `;

    if (items.length === 0) {
      return {
        metaHtml,
        gridHtml: `<div class="empty-state">条件に一致する単語がありません。絞り込みを緩めてみてください。</div>`
      };
    }

    const gridHtml = `
      <div class="wl-grid ${hide ? 'is-hidden' : ''}">
        ${items.map((t) => {
          const st = (cTerms[t.id] && cTerms[t.id].status) || 'unseen';
          const acr = findAcronymForCard(t);
          const sStudy = (window.SG_TERMS_S_STUDY && window.SG_TERMS_S_STUDY[t.id]) || null;
          const rankBadge = t.rank ? `<span class="badge badge-${esc(String(t.rank).toLowerCase())}">${esc(t.rank)}</span>` : '';
          const summaryBadge = isSummaryCard(t) ? `<span class="badge badge-b">まとめ</span>` : '';
          let fullDetailHtml = '';
          if (!hide) {
            const blocks = [];
            if (acr && acr.full) {
              blocks.push(`<div class="wl-item-en">${esc(acr.full)}${acr.words ? `<span class="wl-item-words">（${esc(acr.words)}）</span>` : ''}</div>`);
            }
            if (acr && acr.easy) {
              blocks.push(`<div class="wl-item-easy">👉 ${esc(acr.easy)}</div>`);
            }
            if (sStudy && sStudy.wish && sStudy.means) {
              blocks.push(`<div class="wl-item-desc">${esc(sStudy.wish)}<br><strong>→</strong> ${esc(sStudy.means)}</div>`);
            } else if (t.wish && t.means) {
              blocks.push(`<div class="wl-item-desc">${esc(t.wish)}<br><strong>→</strong> ${esc(t.means)}</div>`);
            } else if (t.meaning) {
              blocks.push(`<div class="wl-item-desc">${esc(t.meaning)}</div>`);
            }
            fullDetailHtml = blocks.join('');
          }
          return `
            <div class="wl-item ${hide ? 'is-hidden' : ''}" data-wl-jump="${esc(t.id)}" data-term-preview="${esc(t.id)}"${acr ? ` data-term-abbr="${esc(acr.abbr)}"` : ''} role="button" tabindex="0">
              <div class="wl-item-main">
                <div class="wl-item-top">
                  ${rankBadge}
                  <span class="badge ${statusClass[st] || 'badge-start'}">${statusLabel[st] || '未学習'}</span>
                  ${summaryBadge}
                  <span class="wl-item-title">${esc(t.term)}</span>
                </div>
                ${fullDetailHtml}
              </div>
              <button type="button" class="wl-peek-btn" data-wl-peek="${esc(t.id)}"${acr ? ` data-term-abbr="${esc(acr.abbr)}"` : ''} title="英語・直感解説を表示" aria-label="${esc(t.term)}の解説を表示">ⓘ</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
    return { metaHtml, gridHtml };
  }

  function renderWordList() {
    const course = getCourseMeta();
    const termDomains = course.domains.filter((d) => d.id !== 'subject-b');
    const hasRank = (getCourseData().terms || []).some((t) => !!t.rank);
    const f = ui.listFilter;
    const { metaHtml, gridHtml } = renderWordListResultsHtml();

    return `
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">📋 単語帳一覧</h2>
          <div class="wl-head-actions">
            <button type="button" class="btn btn-sm ${ui.listHideAnswers ? '' : 'btn-warning'}" id="wlToggleAnswersBtn">
              ${ui.listHideAnswers ? '👁 答えを全部表示' : '🙈 答えを隠す'}
            </button>
            <button type="button" class="btn btn-sm btn-primary" id="wlGoCardsBtn">🃏 カード画面へ</button>
          </div>
        </div>

        <div class="wl-filter-box">
          <input type="search" id="wlSearchInput" class="wl-search-input" value="${esc(f.q)}" placeholder="用語・英語略称・意味で絞り込み（例：CDN, 署名, ランサム）" autocomplete="off" />
          <div class="wl-filter-row">
            <select class="input-select" id="wlDomainSel">
              <option value="all">全分野</option>
              ${termDomains.map((d) => `<option value="${esc(d.id)}" ${f.domain === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
            </select>
            ${hasRank ? `
              <select class="input-select" id="wlRankSel">
                <option value="all" ${f.rank === 'all' ? 'selected' : ''}>重要度：すべて</option>
                <option value="S" ${f.rank === 'S' ? 'selected' : ''}>重要度 S（超頻出）</option>
                <option value="A" ${f.rank === 'A' ? 'selected' : ''}>重要度 A（頻出）</option>
                <option value="B" ${f.rank === 'B' ? 'selected' : ''}>重要度 B（押さえ）</option>
              </select>
            ` : ''}
            <select class="input-select" id="wlStatusSel">
              <option value="all" ${f.status === 'all' ? 'selected' : ''}>状態：すべて</option>
              <option value="unseen" ${f.status === 'unseen' ? 'selected' : ''}>未学習のみ</option>
              <option value="again" ${f.status === 'again' ? 'selected' : ''}>もう一度</option>
              <option value="fuzzy" ${f.status === 'fuzzy' ? 'selected' : ''}>あいまい</option>
              <option value="todo" ${f.status === 'todo' ? 'selected' : ''}>覚えた以外すべて</option>
              <option value="mastered" ${f.status === 'mastered' ? 'selected' : ''}>覚えたのみ</option>
            </select>
            <select class="input-select" id="wlKindSel">
              <option value="all" ${f.kind === 'all' ? 'selected' : ''}>種類：すべて</option>
              <option value="basic" ${f.kind === 'basic' ? 'selected' : ''}>単独のみ</option>
              <option value="summary" ${f.kind === 'summary' ? 'selected' : ''}>体系まとめのみ</option>
            </select>
          </div>
        </div>

        <div class="wl-meta-row" id="wlMetaRow">${metaHtml}</div>
        <div id="wlResultsWrap">${gridHtml}</div>
      </section>
    `;
  }

  function refreshWordListResults() {
    const metaEl = document.getElementById('wlMetaRow');
    const wrapEl = document.getElementById('wlResultsWrap');
    if (!metaEl || !wrapEl) return;
    const { metaHtml, gridHtml } = renderWordListResultsHtml();
    metaEl.innerHTML = metaHtml;
    wrapEl.innerHTML = gridHtml;
    bindWordListResultItems();
  }

  function bindWordListResultItems() {
    document.getElementById('wlResetBtn')?.addEventListener('click', () => {
      ui.listFilter = { q: '', domain: 'all', rank: 'all', status: 'all', kind: 'all' };
      render();
    });
    document.querySelectorAll('[data-wl-peek]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        showTermPreview(btn.dataset.wlPeek, btn, btn.dataset.termAbbr || '');
      });
    });
    document.querySelectorAll('[data-wl-jump]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-wl-peek]')) return;
        hideTermPreview(true);
        jumpToTermCard(row.dataset.wlJump);
      });
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          hideTermPreview(true);
          jumpToTermCard(row.dataset.wlJump);
        }
      });
    });
  }

  function bindWordListEvents() {
    document.getElementById('wlToggleAnswersBtn')?.addEventListener('click', (e) => {
      ui.listHideAnswers = !ui.listHideAnswers;
      const btn = e.currentTarget;
      btn.textContent = ui.listHideAnswers ? '👁 答えを全部表示' : '🙈 答えを隠す';
      btn.classList.toggle('btn-warning', !ui.listHideAnswers);
      refreshWordListResults();
    });
    document.getElementById('wlGoCardsBtn')?.addEventListener('click', () => setView('cards'));
    document.getElementById('wlSearchInput')?.addEventListener('input', (e) => {
      ui.listFilter.q = e.target.value;
      refreshWordListResults();
    });
    document.getElementById('wlDomainSel')?.addEventListener('change', (e) => {
      ui.listFilter.domain = e.target.value;
      refreshWordListResults();
    });
    document.getElementById('wlRankSel')?.addEventListener('change', (e) => {
      ui.listFilter.rank = e.target.value;
      refreshWordListResults();
    });
    document.getElementById('wlStatusSel')?.addEventListener('change', (e) => {
      ui.listFilter.status = e.target.value;
      refreshWordListResults();
    });
    document.getElementById('wlKindSel')?.addEventListener('change', (e) => {
      ui.listFilter.kind = e.target.value;
      refreshWordListResults();
    });
    bindWordListResultItems();
  }

  // =========================================================
  // ハイライト一覧（引いた蛍光ペンをまとめて確認＆単語帳へジャンプ）
  // =========================================================
  function renderHighlightsView() {
    const state = window.IPAStorage.load();
    const hlMap = (state.courses[ui.course] && state.courses[ui.course].highlights) || {};
    const data = getCourseData();
    const termById = new Map((data.terms || []).map((t) => [t.id, t]));
    const qById = new Map([...(data.qa || []), ...(data.qb || [])].map((q) => [q.id, q]));

    const entries = [];
    Object.entries(hlMap).forEach(([itemId, list]) => {
      const filtered = (list || []).filter((h) => ui.hlColorFilter === 'all' || h.color === ui.hlColorFilter);
      if (filtered.length === 0) return;
      const term = termById.get(itemId);
      const q = qById.get(itemId);
      entries.push({
        itemId,
        kind: term ? 'term' : (q ? 'question' : 'other'),
        title: term ? term.term : (q ? (q.title || q.q.slice(0, 46) + (q.q.length > 46 ? '…' : '')) : itemId),
        domain: term ? term.domain : (q ? q.domain : null),
        highlights: filtered
      });
    });

    const totalMarks = entries.reduce((sum, e) => sum + e.highlights.length, 0);

    return `
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">🖍 ハイライト一覧（${totalMarks}件）</h2>
          <div class="btn-row">
            <button class="btn btn-sm ${ui.hlColorFilter === 'all' ? 'btn-primary' : ''}" data-hl-filter="all">すべて</button>
            <button class="btn btn-sm ${ui.hlColorFilter === 'yellow' ? 'hl-pick-yellow' : ''}" data-hl-filter="yellow">黄</button>
            <button class="btn btn-sm ${ui.hlColorFilter === 'pink' ? 'hl-pick-pink' : ''}" data-hl-filter="pink">ピンク</button>
            <button class="btn btn-sm ${ui.hlColorFilter === 'blue' ? 'hl-pick-blue' : ''}" data-hl-filter="blue">青</button>
          </div>
        </div>

        ${entries.length === 0 ? `
          <div style="text-align:center;padding:30px 12px;">
            <p class="muted" style="margin-bottom:12px;">該当するハイライトはまだありません。<br/>単語帳の裏面や解説で文字を選択すると、ここに自動でまとまります。</p>
            <button class="btn btn-primary" id="hlGoCardsBtn">🃏 単語帳を開く</button>
          </div>
        ` : `
          <div class="domain-list">
            ${entries.map((e) => `
              <div class="stat-box" style="padding:14px;">
                <div class="panel-header" style="margin-bottom:8px;">
                  <div>
                    ${e.domain ? `<span class="badge badge-b" style="margin-right:6px;">${esc(domainName(e.domain))}</span>` : ''}
                    <strong style="font-size:0.96rem;">${esc(e.title)}</strong>
                  </div>
                  ${e.kind === 'term' ? `
                    <div class="btn-row">
                      <button class="btn btn-sm" data-hl-open-lookup="${esc(e.itemId)}">🔍 詳細</button>
                      <button class="btn btn-sm btn-primary" data-hl-jump-card="${esc(e.itemId)}">🃏 単語帳へ</button>
                    </div>
                  ` : ''}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  ${e.highlights.map((h) => {
                    const color = ['yellow', 'pink', 'blue'].includes(h.color) ? h.color : 'yellow';
                    return `
                      <span class="hl-chip hl-${color}" style="font-size:0.84rem;padding:5px 10px;cursor:default;">
                        <span>${esc(h.text)}</span>
                        <button type="button" data-remove-hl-item="${esc(e.itemId)}" data-remove-hl-text="${esc(h.text)}" style="background:none;border:none;color:inherit;font-weight:900;cursor:pointer;margin-left:4px;" title="消す">✕</button>
                      </span>
                    `;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </section>
    `;
  }

  function bindHighlightsEvents() {
    document.querySelectorAll('[data-hl-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.hlColorFilter = btn.dataset.hlFilter;
        render();
      });
    });
    document.querySelectorAll('[data-hl-jump-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        jumpToTermCard(btn.dataset.hlJumpCard);
      });
    });
    document.querySelectorAll('[data-hl-open-lookup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLookupWithTerm(btn.dataset.hlOpenLookup);
      });
    });
    document.getElementById('hlGoCardsBtn')?.addEventListener('click', () => setView('cards'));
  }

  // =========================================================
  // メモ帳（上層部説明・学習メモ・アイデアの追加＆確認）
  // =========================================================
  function renderSimpleMarkdown(md) {
    const lines = String(md || '').split('\n');
    let out = [];
    let inList = false;
    const inlineFmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    lines.forEach((raw) => {
      const line = raw.trimEnd();
      if (line.startsWith('### ')) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h3>${inlineFmt(line.slice(4))}</h3>`);
      } else if (line.startsWith('## ')) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h2>${inlineFmt(line.slice(3))}</h2>`);
      } else if (line.startsWith('- ')) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${inlineFmt(line.slice(2))}</li>`);
      } else if (line === '') {
        if (inList) { out.push('</ul>'); inList = false; }
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<p>${inlineFmt(line)}</p>`);
      }
    });
    if (inList) out.push('</ul>');
    return out.join('');
  }

  function renderNotes() {
    const notes = window.IPAStorage.getNotes();
    if (!ui.noteSelectedId && notes.length > 0 && !ui.noteEditing) {
      ui.noteSelectedId = notes[0].id;
    }
    const current = notes.find((n) => n.id === ui.noteSelectedId) || null;

    return `
      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">📝 メモ帳（全${notes.length}件）</h2>
          <button class="btn btn-primary btn-sm" id="noteNewBtn">＋ 新しいメモを追加</button>
        </div>

        <div class="fold-split">
          <div class="fold-pane-left">
            <div class="domain-list">
              ${notes.length === 0 ? `<p class="muted">メモはまだありません。「＋ 新しいメモを追加」から作成できます。</p>` : notes.map((n) => `
                <div class="domain-row ${n.id === ui.noteSelectedId && !ui.noteEditing ? 'selected' : ''}" data-note-select="${esc(n.id)}" style="${n.id === ui.noteSelectedId && !ui.noteEditing ? 'border-color:var(--primary);background:rgba(56,189,248,0.12);' : ''}">
                  <div class="domain-row-top">
                    <span class="badge badge-b">${esc(n.tag || 'メモ')}</span>
                    <span class="muted" style="font-size:0.74rem;">${formatDateTime(n.updatedAt)}</span>
                  </div>
                  <div class="domain-name">${esc(n.title)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="fold-pane-right">
            ${ui.noteEditing ? `
              <div>
                <div style="font-weight:800;margin-bottom:8px;">${current ? 'メモを編集' : '新しいメモを作成'}</div>
                <input type="text" id="noteTitleInput" class="note-input" placeholder="タイトル（例：上層部説明、参考書メモ）" value="${esc(current ? current.title : '')}" />
                <input type="text" id="noteTagInput" class="note-input" placeholder="タグ（例：上層部説明 / 勉強メモ / 業務DX）" value="${esc(current ? current.tag : '勉強メモ')}" />
                <textarea id="noteBodyInput" class="note-textarea" placeholder="本文を入力してください（## 見出し、- 箇条書き、**太字** も使えます）">${esc(current ? current.body : '')}</textarea>
                <div class="btn-row" style="margin-top:10px;">
                  <button class="btn btn-primary" id="noteSaveBtn">💾 保存する</button>
                  <button class="btn" id="noteCancelBtn">キャンセル</button>
                </div>
              </div>
            ` : current ? `
              <div>
                <div class="panel-header" style="margin-bottom:10px;">
                  <div>
                    <span class="badge badge-b" style="margin-bottom:4px;">${esc(current.tag || 'メモ')}</span>
                    <div style="font-weight:800;font-size:1.05rem;">${esc(current.title)}</div>
                  </div>
                  <div class="btn-row">
                    <button class="btn btn-sm" id="noteCopyBtn">📋 コピー</button>
                    <button class="btn btn-sm btn-primary" id="noteEditBtn">✏️ 編集</button>
                    <button class="btn btn-sm btn-danger" id="noteDelBtn">🗑 削除</button>
                  </div>
                </div>
                <div class="note-rendered">${renderSimpleMarkdown(current.body)}</div>
              </div>
            ` : `<p class="muted">左の一覧からメモを選ぶか、「＋ 新しいメモを追加」を押してください。</p>`}
          </div>
        </div>
      </section>
    `;
  }

  function bindNotesEvents() {
    document.getElementById('noteNewBtn')?.addEventListener('click', () => {
      ui.noteSelectedId = null;
      ui.noteEditing = true;
      render();
    });
    document.querySelectorAll('[data-note-select]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.noteSelectedId = el.dataset.noteSelect;
        ui.noteEditing = false;
        render();
      });
    });
    document.getElementById('noteEditBtn')?.addEventListener('click', () => {
      ui.noteEditing = true;
      render();
    });
    document.getElementById('noteCancelBtn')?.addEventListener('click', () => {
      ui.noteEditing = false;
      render();
    });
    document.getElementById('noteSaveBtn')?.addEventListener('click', () => {
      const title = document.getElementById('noteTitleInput')?.value.trim();
      const tag = document.getElementById('noteTagInput')?.value.trim();
      const body = document.getElementById('noteBodyInput')?.value || '';
      if (!title) {
        showToast('タイトルを入力してください');
        return;
      }
      const saved = window.IPAStorage.saveNote({ id: ui.noteSelectedId, title, tag, body });
      ui.noteSelectedId = saved.id;
      ui.noteEditing = false;
      showToast('メモを保存しました！');
      render();
    });
    document.getElementById('noteCopyBtn')?.addEventListener('click', async () => {
      const notes = window.IPAStorage.getNotes();
      const cur = notes.find((n) => n.id === ui.noteSelectedId);
      if (!cur) return;
      try {
        await navigator.clipboard.writeText(`${cur.title}\n\n${cur.body}`);
        showToast('メモ全文をコピーしました');
      } catch {
        showToast('コピーに失敗しました');
      }
    });
    document.getElementById('noteDelBtn')?.addEventListener('click', () => {
      if (!ui.noteSelectedId) return;
      if (confirm('このメモを削除しますか？')) {
        window.IPAStorage.deleteNote(ui.noteSelectedId);
        ui.noteSelectedId = null;
        ui.noteEditing = false;
        showToast('メモを削除しました');
        render();
      }
    });
  }

  // =========================================================
  // データ管理・バックアップ
  // =========================================================
  function renderSettings() {
    const json = window.IPAStorage.exportJSON();
    return `
      <section class="panel">
        <h2 class="panel-title" style="margin-bottom:8px;">学習データのバックアップ・復元</h2>
        <p class="muted" style="margin-bottom:12px;">学習履歴はこの端末のブラウザ（localStorage）に自動保存されています。別端末へ移行する場合は下のJSONデータをコピーして復元できます。</p>
        <textarea class="json-box" id="backupJsonBox">${esc(json)}</textarea>
        <div class="btn-row">
          <button class="btn btn-primary" id="copyJsonBtn">📋 JSONをコピー</button>
          <button class="btn btn-success" id="importJsonBtn">📥 テキストから復元</button>
          <button class="btn btn-danger" id="resetDataBtn">🗑 学習履歴を初期化</button>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header">
          <h2 class="panel-title">アプリのバージョン・強制更新</h2>
          <span class="badge badge-b">現在 ${APP_VERSION}</span>
        </div>
        <p class="muted" style="margin-bottom:10px;">
          iPad / iPhone で最新版が反映されないときは、下のボタンを押すと学習履歴を消さずにキャッシュだけ更新できます。
        </p>
        <button class="btn btn-primary" id="forceUpdateAppBtn">🔄 最新版へ強制更新する</button>
      </section>

      <section class="panel">
        <h2 class="panel-title" style="margin-bottom:8px;">スマホでアプリのように使う（PWA）</h2>
        <p class="muted">
          iPhone（Safari）なら共有ボタン →「ホーム画面に追加」、Android（Chrome）ならメニュー →「アプリをインストール」で、ホーム画面から全画面アプリとして起動できます。
        </p>
      </section>
    `;
  }

  function bindSettingsEvents() {
    document.getElementById('copyJsonBtn')?.addEventListener('click', async () => {
      const text = document.getElementById('backupJsonBox').value;
      try {
        await navigator.clipboard.writeText(text);
        showToast('バックアップJSONをコピーしました');
      } catch {
        showToast('テキスト欄から手動でコピーしてください');
      }
    });
    document.getElementById('importJsonBtn')?.addEventListener('click', () => {
      const text = document.getElementById('backupJsonBox').value;
      try {
        window.IPAStorage.importJSON(text);
        showToast('学習データを復元しました！');
        render();
      } catch (e) {
        alert('復元に失敗しました：' + e.message);
      }
    });
    document.getElementById('forceUpdateAppBtn')?.addEventListener('click', forceUpdateApp);
    document.getElementById('resetDataBtn')?.addEventListener('click', () => {
      if (confirm('すべての学習履歴・苦手リスト・模擬試験結果を初期化しますか？')) {
        window.IPAStorage.resetAll();
        showToast('学習履歴を初期化しました');
        render();
      }
    });
  }

  // =========================================================
  // 用語辞書・検索履歴モーダル
  // =========================================================
  function formatDateTime(ts) {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function openLookupWithTerm(termId) {
    const data = getCourseData();
    const t = (data.terms || []).find((x) => x.id === termId);
    if (!t) return;
    ui.lookupOpen = true;
    ui.lookupQuery = '';
    ui.lookupSelectedTermId = t.id;
    window.IPAStorage.recordLookup(ui.course, { termId: t.id, term: t.term, query: t.term });
    const modal = document.getElementById('lookupModal');
    const input = document.getElementById('lookupInput');
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    if (input) input.value = '';
    renderLookupBody();
  }

  function openLookupModal(initialQuery = '') {
    ui.lookupOpen = true;
    ui.lookupQuery = initialQuery;
    ui.lookupSelectedTermId = null;
    const modal = document.getElementById('lookupModal');
    const input = document.getElementById('lookupInput');
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    if (input) {
      input.value = initialQuery;
      setTimeout(() => input.focus(), 50);
    }
    renderLookupBody();
  }

  function closeLookupModal() {
    ui.lookupOpen = false;
    const modal = document.getElementById('lookupModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function pushBackSnapshot(targetTermId) {
    const viewNames = {
      list: '単語帳一覧',
      highlights: 'ハイライト一覧',
      home: 'ホーム',
      qa: '科目A 4択',
      qb: '科目B ケース',
      notes: 'メモ帳',
      settings: 'データ管理'
    };
    let snap = null;
    if (ui.view === 'cards') {
      const cur = ui.cardDeck[ui.cardIndex];
      if (!cur || cur.id === targetTermId) return;
      snap = {
        view: 'cards',
        course: ui.course,
        cardId: cur.id,
        cardFlipped: ui.cardFlipped,
        cardFilter: { ...ui.cardFilter },
        cardDeckIds: ui.cardDeck.map((c) => c.id),
        scrollY: window.scrollY || 0,
        label: cur.term
      };
    } else {
      snap = {
        view: ui.view,
        course: ui.course,
        scrollY: window.scrollY || 0,
        label: viewNames[ui.view] || '前の画面'
      };
    }
    ui.navBackStack.push(snap);
    if (ui.navBackStack.length > 20) ui.navBackStack.shift();
  }

  function goBackFromJump() {
    if (ui.navBackStack.length === 0) return;
    hideTermPreview(true);
    const snap = ui.navBackStack.pop();
    if (snap.course && snap.course !== ui.course) {
      ui.course = snap.course;
      window.IPAStorage.setActiveCourse(snap.course);
    }
    if (snap.view === 'cards') {
      ui.cardFilter = { ...(snap.cardFilter || { domain: 'all', status: 'all', rank: 'all', kind: 'all' }) };
      const allTerms = getCourseData().terms || [];
      if (Array.isArray(snap.cardDeckIds) && snap.cardDeckIds.length > 0) {
        const byId = new Map(allTerms.map((t) => [t.id, t]));
        const restored = snap.cardDeckIds.map((id) => byId.get(id)).filter(Boolean);
        ui.cardDeck = restored.length > 0 ? restored : [];
      }
      if (ui.cardDeck.length === 0) rebuildCardDeck(false);
      const idx = ui.cardDeck.findIndex((t) => t.id === snap.cardId);
      ui.cardIndex = idx >= 0 ? idx : 0;
      ui.cardFlipped = !!snap.cardFlipped;
      ui.view = 'cards';
      syncNavUI();
      render();
      requestAnimationFrame(() => window.scrollTo({ top: snap.scrollY || 0, behavior: 'instant' }));
      return;
    }
    ui.view = snap.view || 'home';
    syncNavUI();
    render();
    requestAnimationFrame(() => window.scrollTo({ top: snap.scrollY || 0, behavior: 'instant' }));
  }

  function jumpToTermCard(termId, skipHistory) {
    if (!skipHistory) pushBackSnapshot(termId);
    ui.cardFilter = { domain: 'all', status: 'all', rank: 'all', kind: 'all' };
    rebuildCardDeck(false);
    const idx = ui.cardDeck.findIndex((t) => t.id === termId);
    if (idx >= 0) {
      ui.cardIndex = idx;
      ui.cardFlipped = false;
    }
    closeLookupModal();
    setView('cards');
  }

  function renderLookupBody() {
    const body = document.getElementById('lookupBody');
    if (!body) return;

    const data = getCourseData();
    const terms = data.terms || [];
    const q = ui.lookupQuery.trim();
    const qLower = q.toLowerCase();
    const history = window.IPAStorage.getLookupHistory(ui.course);

    const selectedTerm = ui.lookupSelectedTermId
      ? terms.find((t) => t.id === ui.lookupSelectedTermId)
      : null;

    let html = '';

    // 選択中の用語詳細カード
    if (selectedTerm) {
      html += `
        <div class="lookup-detail">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">
            <div>
              <span class="badge badge-${selectedTerm.rank.toLowerCase()}">重要度 ${esc(selectedTerm.rank)}</span>
              <span class="badge badge-b" style="margin-left:4px;">${esc(domainName(selectedTerm.domain))}</span>
              ${selectedTerm.isCustom ? `<span class="badge badge-safe" style="margin-left:4px;">マイカード</span>` : ''}
            </div>
            <div class="btn-row">
              <button class="btn btn-sm btn-primary" id="lookupOpenInDeckBtn" data-term-id="${esc(selectedTerm.id)}">🃏 単語帳で開く</button>
              <button class="btn btn-sm btn-danger" id="lookupMarkAgainBtn" data-term-id="${esc(selectedTerm.id)}">✕ もう一度</button>
            </div>
          </div>
          <div style="font-size:1.15rem;font-weight:800;color:var(--primary);margin-bottom:2px;">${esc(selectedTerm.term)}</div>
          <div class="muted" style="font-size:0.8rem;margin-bottom:4px;">${esc(selectedTerm.reading)}</div>
          ${renderTermRichBlocks(selectedTerm)}
        </div>
      `;
    }

    if (q) {
      const hits = terms.filter((t) => {
        const deep = t.deep || (data.termsDeep && data.termsDeep[t.id]) || null;
        const deepText = deep ? `${deep.intuition || ''} ${deep.theory || ''} ${deep.around || ''}` : '';
        return `${t.term} ${t.reading} ${t.meaning || ''} ${t.tip || ''} ${t.wish || ''} ${t.means || ''} ${t.mechanism || ''} ${t.diff || ''} ${deepText}`.toLowerCase().includes(qLower);
      }).sort((a, b) => {
        const aTerm = a.term.toLowerCase();
        const bTerm = b.term.toLowerCase();
        const aShort = stripParentheticalHint(a.term).toLowerCase();
        const bShort = stripParentheticalHint(b.term).toLowerCase();
        const score = (term, short) => {
          if (term === qLower || short === qLower) return 0;
          if (term.startsWith(qLower) || short.startsWith(qLower)) return 1;
          if (term.includes(qLower)) return 2;
          return 3;
        };
        return score(aTerm, aShort) - score(bTerm, bShort);
      });

      const hasExactMatch = hits.some((t) => {
        const tLower = t.term.toLowerCase();
        const tShort = stripParentheticalHint(t.term).toLowerCase();
        return tLower === qLower || tShort === qLower;
      });

      html += `<div class="muted" style="margin-bottom:8px;">「${esc(q)}」の検索結果：${hits.length}件</div>`;
      if (hits.length > 0) {
        html += `<div class="domain-list" style="margin-bottom:14px;">`;
        hits.slice(0, 25).forEach((t) => {
          html += `
            <div class="lookup-item" data-lookup-term="${esc(t.id)}">
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.92rem;">${esc(t.term)}</div>
                <div class="muted" style="font-size:0.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(t.meaning || t.means || t.wish || '')}</div>
              </div>
              <span class="badge badge-b">${esc(domainName(t.domain))}</span>
            </div>
          `;
        });
        html += `</div>`;
      }

      if (!hasExactMatch) {
        const webUrl = `https://www.google.com/search?q=${encodeURIComponent('情報セキュリティマネジメント ' + q)}`;
        const courseDomains = getCourseMeta().domains.filter((d) => d.id !== 'subject-b');
        const headingText = hits.length > 0
          ? `「${esc(q)}」単独の単語カードがありません（新しく追加できます）`
          : `「${esc(q)}」はまだ単語帳にありません`;
        html += `
          <div class="stat-box" style="margin-bottom:14px;">
            <div style="font-weight:700;margin-bottom:6px;">${headingText}</div>
            <div class="btn-row" style="margin-bottom:10px;">
              <button type="button" class="btn btn-primary btn-sm" id="lookupShowCreateBtn">＋ 「${esc(q)}」を単語帳に追加</button>
              <button type="button" class="btn btn-sm" id="lookupSaveFreeBtn">📝 履歴にメモ</button>
              <a class="btn btn-sm" href="${webUrl}" target="_blank" rel="noopener noreferrer" id="lookupWebBtn" style="text-decoration:none;">🌐 Google検索</a>
            </div>
            <div id="customCardFormBox" style="display:none;margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
              <input type="text" id="ccTermInput" class="note-input" placeholder="用語名" value="${esc(q)}" />
              <input type="text" id="ccReadInput" class="note-input" placeholder="読み・英語（任意）" />
              <select id="ccDomainSel" class="input-select" style="width:100%;margin-bottom:10px;">
                ${courseDomains.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}
              </select>
              <textarea id="ccMeaningInput" class="note-textarea" style="min-height:90px;margin-bottom:8px;" placeholder="意味・解説（Web検索で調べた内容や自分の理解をメモ）"></textarea>
              <input type="text" id="ccTipInput" class="note-input" placeholder="試験ポイント・違い（任意）" />
              <button type="button" class="btn btn-success btn-sm" id="ccSaveBtn">💾 単語帳へ追加する</button>
            </div>
          </div>
        `;
      }
    }

    // 調べた履歴
    html += `
      <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0 8px;">
        <div style="font-weight:700;font-size:0.9rem;">🕒 調べた履歴（${history.length}件）</div>
        ${history.length > 0 ? `<button class="btn btn-sm" id="clearLookupHistBtn">履歴を全消去</button>` : ''}
      </div>
    `;

    if (history.length === 0) {
      html += `<p class="muted">まだ調べた履歴はありません。上の検索欄から気になる用語を調べてみてください。</p>`;
    } else {
      html += `<div class="domain-list">`;
      history.forEach((h) => {
        const webUrl = `https://www.google.com/search?q=${encodeURIComponent('情報セキュリティマネジメント ' + h.term)}`;
        html += `
          <div class="lookup-item" data-hist-term="${esc(h.termId || '')}" data-hist-query="${esc(h.term)}">
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;font-size:0.9rem;">
                ${esc(h.term)}
                ${!h.termId ? `<span class="badge badge-start" style="margin-left:4px;">メモ</span>` : ''}
              </div>
              <div class="muted" style="font-size:0.75rem;">${formatDateTime(h.lastAt)} ／ ${h.count}回調べた</div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              ${!h.termId ? `<a class="btn btn-sm" href="${webUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;" onclick="event.stopPropagation();">🌐</a>` : ''}
              <button class="btn btn-sm" data-del-hist="${esc(h.key)}" title="削除">✕</button>
            </div>
          </div>
        `;
      });
      html += `</div>`;
    }

    body.innerHTML = html;

    // イベント紐付け
    body.querySelectorAll('[data-jump-term]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLookupWithTerm(btn.dataset.jumpTerm);
      });
    });

    body.querySelectorAll('[data-lookup-term]').forEach((el) => {
      el.addEventListener('click', () => {
        const tid = el.dataset.lookupTerm;
        const t = terms.find((x) => x.id === tid);
        if (!t) return;
        ui.lookupSelectedTermId = tid;
        window.IPAStorage.recordLookup(ui.course, { termId: t.id, term: t.term, query: q });
        renderLookupBody();
      });
    });

    body.querySelectorAll('[data-hist-term]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-hist]')) return;
        const tid = el.dataset.histTerm;
        const qText = el.dataset.histQuery;
        if (tid) {
          const t = terms.find((x) => x.id === tid);
          if (t) {
            ui.lookupSelectedTermId = tid;
            window.IPAStorage.recordLookup(ui.course, { termId: t.id, term: t.term, query: t.term });
            renderLookupBody();
          }
        } else {
          ui.lookupQuery = qText;
          const inp = document.getElementById('lookupInput');
          if (inp) inp.value = qText;
          renderLookupBody();
        }
      });
    });

    body.querySelectorAll('[data-del-hist]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.IPAStorage.removeLookup(ui.course, btn.dataset.delHist);
        renderLookupBody();
      });
    });

    document.getElementById('lookupOpenInDeckBtn')?.addEventListener('click', (e) => {
      jumpToTermCard(e.currentTarget.dataset.termId);
    });

    document.getElementById('lookupMarkAgainBtn')?.addEventListener('click', (e) => {
      const tid = e.currentTarget.dataset.termId;
      window.IPAStorage.recordTerm(ui.course, tid, 'again');
      showToast('単語帳の「もう一度」に登録しました！');
    });

    document.getElementById('lookupShowCreateBtn')?.addEventListener('click', () => {
      const box = document.getElementById('customCardFormBox');
      if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
    });

    document.getElementById('ccSaveBtn')?.addEventListener('click', () => {
      const term = document.getElementById('ccTermInput')?.value.trim();
      const reading = document.getElementById('ccReadInput')?.value.trim();
      const domain = document.getElementById('ccDomainSel')?.value;
      const meaning = document.getElementById('ccMeaningInput')?.value.trim();
      const tip = document.getElementById('ccTipInput')?.value.trim();
      if (!term) { showToast('用語名を入力してください'); return; }
      const created = window.IPAStorage.addCustomTerm(ui.course, { term, reading, domain, meaning, tip });
      window.IPAStorage.recordLookup(ui.course, { termId: created.id, term: created.term, query: created.term });
      ui.lookupSelectedTermId = created.id;
      ui.lookupQuery = '';
      const inp = document.getElementById('lookupInput');
      if (inp) inp.value = '';
      rebuildCardDeck(false);
      showToast(`「${created.term}」をマイ単語カードに追加しました！`);
      renderLookupBody();
    });

    document.getElementById('lookupSaveFreeBtn')?.addEventListener('click', () => {
      if (!q) return;
      window.IPAStorage.recordLookup(ui.course, { termId: null, term: q, query: q });
      showToast(`「${q}」を調べた履歴に保存しました`);
      renderLookupBody();
    });

    document.getElementById('lookupWebBtn')?.addEventListener('click', () => {
      if (!q) return;
      window.IPAStorage.recordLookup(ui.course, { termId: null, term: q, query: q });
      renderLookupBody();
    });

    document.getElementById('clearLookupHistBtn')?.addEventListener('click', () => {
      if (confirm('調べた履歴をすべて削除しますか？')) {
        window.IPAStorage.clearLookupHistory(ui.course);
        renderLookupBody();
      }
    });
  }

  // =========================================================
  // クラウド自動同期（Supabase）
  // =========================================================
  let cloudPushTimer = null;
  let isCloudSyncing = false;

  function openCloudModal() {
    const m = document.getElementById('cloudModal');
    if (m) {
      m.classList.add('open');
      m.setAttribute('aria-hidden', 'false');
    }
    updateCloudUI();
  }

  function closeCloudModal() {
    const m = document.getElementById('cloudModal');
    if (m) {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    }
  }

  function updateCloudUI(statusInfo) {
    const user = window.IPACloud?.getUser();
    const dot = document.getElementById('cloudSyncDot');
    const label = document.getElementById('cloudBtnLabel');
    const statusBox = document.getElementById('cloudStatusBox');
    const loginForm = document.getElementById('cloudLoginForm');
    const signedInBox = document.getElementById('cloudSignedInBox');

    if (dot) {
      dot.classList.toggle('on', !!user && statusInfo?.status !== 'syncing');
      dot.classList.toggle('syncing', statusInfo?.status === 'syncing');
    }
    if (label) {
      label.textContent = statusInfo?.status === 'syncing' ? '同期中' : (user ? '同期中✓' : '同期');
    }
    if (loginForm) loginForm.style.display = user ? 'none' : 'block';
    if (signedInBox) signedInBox.style.display = user ? 'block' : 'none';

    if (statusBox) {
      if (user) {
        const last = window.IPACloud.getLastSyncedAt();
        const tStr = last ? `${String(last.getHours()).padStart(2, '0')}:${String(last.getMinutes()).padStart(2, '0')}:${String(last.getSeconds()).padStart(2, '0')}` : '同期準備中';
        statusBox.innerHTML = `<strong style="color:var(--success);">● 自動同期ON</strong><br/>アカウント: ${esc(user.email || '')}<br/>最終同期: ${esc(tStr)}`;
      } else if (statusInfo?.status === 'offline') {
        statusBox.textContent = 'オフライン（オンライン復帰時に自動接続します）';
      } else {
        statusBox.textContent = '未ログイン（この端末のみ保存中）';
      }
    }
  }

  async function syncWithCloud(showFeedback = false) {
    if (!window.IPACloud || !window.IPACloud.getUser() || isCloudSyncing) return;
    isCloudSyncing = true;
    try {
      const remote = await window.IPACloud.pull();
      const merged = window.IPAStorage.mergeFromCloud(remote);
      await window.IPACloud.push(merged);
      updateStudyLiveBadge();
      render();
      if (showFeedback) showToast('クラウドと同期しました！');
    } catch (e) {
      if (showFeedback) showToast('同期エラー：' + (e.message || '接続に失敗しました'));
    } finally {
      isCloudSyncing = false;
      updateCloudUI();
    }
  }

  function scheduleCloudPush() {
    if (!window.IPACloud || !window.IPACloud.getUser()) return;
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => {
      syncWithCloud(false);
    }, 2500);
  }

  // =========================================================
  // 初期化・グローバルイベント
  // =========================================================
  function init() {
    // コース切替ドロップダウン（普段はSGのみ表示、タップで他コース展開）
    const courseBtn = document.getElementById('courseCurrentBtn');
    const courseMenu = document.getElementById('courseMenu');
    const closeCourseMenu = () => {
      courseMenu?.classList.remove('open');
      courseBtn?.setAttribute('aria-expanded', 'false');
    };
    courseBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !courseMenu?.classList.contains('open');
      courseMenu?.classList.toggle('open', willOpen);
      courseBtn.setAttribute('aria-expanded', String(willOpen));
    });
    document.querySelectorAll('.course-menu-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeCourseMenu();
        setCourse(btn.dataset.course);
      });
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#courseDropdown')) closeCourseMenu();
    });

    const navDrawer = document.getElementById('navDrawer');
    const closeNavDrawer = () => {
      navDrawer?.classList.remove('open');
      navDrawer?.setAttribute('aria-hidden', 'true');
    };
    document.getElementById('openNavDrawerBtn')?.addEventListener('click', () => {
      navDrawer?.classList.add('open');
      navDrawer?.setAttribute('aria-hidden', 'false');
    });
    document.getElementById('closeNavDrawerBtn')?.addEventListener('click', closeNavDrawer);
    navDrawer?.addEventListener('click', (e) => {
      if (e.target === navDrawer) closeNavDrawer();
    });

    document.querySelectorAll('.nav-btn, .drawer-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeNavDrawer();
        setView(btn.dataset.view);
      });
    });

    // 用語検索モーダル・メモ帳ボタン・クラウド同期ボタン
    document.getElementById('openLookupBtn')?.addEventListener('click', () => openLookupModal());
    document.getElementById('openNotesBtn')?.addEventListener('click', () => setView('notes'));
    document.getElementById('openCloudBtn')?.addEventListener('click', openCloudModal);
    document.getElementById('closeCloudBtn')?.addEventListener('click', closeCloudModal);
    document.getElementById('cloudModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'cloudModal') closeCloudModal();
    });
    document.getElementById('cloudLoginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('cloudEmailInput')?.value.trim();
      const pass = document.getElementById('cloudPassInput')?.value;
      try {
        await window.IPACloud.signIn(email, pass);
        showToast('ログインしました！データを同期します…');
        await syncWithCloud(true);
        closeCloudModal();
      } catch (err) {
        alert('ログイン失敗：' + (err.message || 'メール・パスワードを確認してください'));
      }
    });
    document.getElementById('cloudSyncNowBtn')?.addEventListener('click', () => syncWithCloud(true));
    document.getElementById('cloudLogoutBtn')?.addEventListener('click', async () => {
      if (!confirm('ログアウトしますか？（この端末のデータは残ります）')) return;
      await window.IPACloud.signOut();
      showToast('ログアウトしました');
      updateCloudUI();
    });

    // ストレージ変更時にクラウドへ自動プッシュ予約
    window.IPAStorage.setOnChange(() => scheduleCloudPush());

    // Supabase クラウド初期化
    if (window.IPACloud) {
      window.IPACloud.init((info) => {
        updateCloudUI(info);
        if (info.status === 'signed_in' && (info.event === 'INITIAL_SESSION' || info.event === 'SIGNED_IN')) {
          syncWithCloud(false);
        }
      });
    }

    // タブ復帰時に最新同期・非表示時に保存
    document.addEventListener('visibilitychange', () => {
      if (!window.IPACloud || !window.IPACloud.getUser()) return;
      if (document.hidden) {
        syncWithCloud(false);
      } else {
        syncWithCloud(false);
      }
    });
    document.getElementById('closeLookupBtn')?.addEventListener('click', closeLookupModal);
    document.getElementById('lookupModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'lookupModal') closeLookupModal();
    });
    document.getElementById('lookupInput')?.addEventListener('input', (e) => {
      ui.lookupQuery = e.target.value;
      renderLookupBody();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && ui.lookupOpen) closeLookupModal();
    });

    // 蛍光ペン（ハイライト）選択検知＆適用・解除
    document.addEventListener('selectionchange', handleSelectionChange);
    document.querySelectorAll('[data-hl-color]').forEach((btn) => {
      const applyColor = (e) => {
        e.preventDefault();
        if (!ui.pendingHighlight) return;
        const { itemId, text, segments } = ui.pendingHighlight;
        const targets = Array.isArray(segments) && segments.length > 0 ? segments : [text];
        targets.forEach((seg) => {
          window.IPAStorage.addHighlight(ui.course, itemId, seg, btn.dataset.hlColor);
        });
        window.getSelection()?.removeAllRanges();
        hideHlToolbar();
        const label = targets.length > 1
          ? `選択した${targets.length}行をハイライトしました`
          : `「${targets[0].slice(0, 14)}${targets[0].length > 14 ? '…' : ''}」をハイライトしました`;
        showToast(label);
        if (ui.lookupOpen) renderLookupBody();
        render();
      };
      btn.addEventListener('pointerdown', (e) => e.preventDefault());
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('touchend', applyColor, { passive: false });
      btn.addEventListener('click', applyColor);
    });
    document.getElementById('hlCancelBtn')?.addEventListener('click', () => {
      window.getSelection()?.removeAllRanges();
      hideHlToolbar();
    });

    // 用語プレビューポップオーバー（Macホバー＆1クリック移動／タブレット・スマホはタップ表示→ボタン移動）
    const isFineHover = () => window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const tpPop = document.getElementById('termPreviewPopover');
    document.getElementById('tpCloseBtn')?.addEventListener('click', () => hideTermPreview(true));
    document.getElementById('tpJumpBtn')?.addEventListener('click', () => {
      if (!ui.previewTermId) return;
      const targetId = ui.previewTermId;
      hideTermPreview(true);
      jumpToTermCard(targetId);
    });
    document.getElementById('tpDetailBtn')?.addEventListener('click', () => {
      if (!ui.previewTermId) return;
      const targetId = ui.previewTermId;
      hideTermPreview(true);
      openLookupWithTerm(targetId);
    });
    tpPop?.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (ui.previewHideTimer) {
        clearTimeout(ui.previewHideTimer);
        ui.previewHideTimer = null;
      }
    });
    tpPop?.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      hideTermPreview(false);
    });
    document.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target;
      if (!target || !target.matches?.('.inline-term-link, .wl-item[data-term-preview]')) return;
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      showTermPreview(target.dataset.termPreview, target, target.dataset.termAbbr || '');
    }, true);
    document.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target;
      if (!target || !target.matches?.('.inline-term-link, .wl-item[data-term-preview]')) return;
      hideTermPreview(false);
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && ui.previewTermId) hideTermPreview(true);
    });
    document.addEventListener('click', (e) => {
      const link = e.target.closest('.inline-term-link');
      if (link) {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) return; // マーカー選択中は邪魔しない
        e.stopPropagation();
        if (isFineHover()) {
          hideTermPreview(true);
          jumpToTermCard(link.dataset.termPreview);
        } else {
          showTermPreview(link.dataset.termPreview, link, link.dataset.termAbbr || '');
        }
        return;
      }
      if (ui.previewTermId && !e.target.closest('#termPreviewPopover, [data-wl-peek]')) {
        hideTermPreview(true);
      }
    });
    document.addEventListener('click', (e) => {
      // 1タップ削除チップ
      const delBtn = e.target.closest('[data-remove-hl-item]');
      if (delBtn) {
        e.stopPropagation();
        window.IPAStorage.removeHighlight(ui.course, delBtn.dataset.removeHlItem, delBtn.dataset.removeHlText);
        showToast('ハイライトを消しました');
        if (ui.lookupOpen) renderLookupBody();
        render();
        return;
      }
      // すべて消すボタン
      const clearBtn = e.target.closest('[data-clear-hl-item]');
      if (clearBtn) {
        e.stopPropagation();
        const itemId = clearBtn.dataset.clearHlItem;
        const list = [...window.IPAStorage.getHighlights(ui.course, itemId)];
        list.forEach((h) => window.IPAStorage.removeHighlight(ui.course, itemId, h.text));
        showToast('このページのハイライトをすべて消しました');
        if (ui.lookupOpen) renderLookupBody();
        render();
        return;
      }
      // ハイライト文字列自体の直接タップでも1タップ即解除
      const mark = e.target.closest('mark.user-hl');
      if (!mark) return;
      e.stopPropagation();
      window.IPAStorage.removeHighlight(ui.course, mark.dataset.hlItem, mark.dataset.hlText);
      showToast('ハイライトを消しました');
      if (ui.lookupOpen) renderLookupBody();
      render();
    });

    // Mac / PC キーボードショートカット（⌘K / Ctrl+K で調べる、単語帳・思い出す操作）
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (ui.lookupOpen) closeLookupModal();
        else openLookupModal();
        return;
      }
      if (ui.lookupOpen || getCourseMeta().status !== 'active') return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

      if (ui.view === 'cards') {
        if (e.code === 'Space') {
          e.preventDefault();
          flipCardInPlace();
        } else if (e.key === 'ArrowLeft') {
          if (ui.cardIndex > 0) {
            e.preventDefault();
            ui.cardIndex--;
            ui.cardFlipped = false;
            render();
          }
        } else if (e.key === 'ArrowRight') {
          if (ui.cardIndex < ui.cardDeck.length - 1) {
            e.preventDefault();
            ui.cardIndex++;
            ui.cardFlipped = false;
            render();
          }
        } else if (e.key === '1') {
          rateCurrentCard('again');
        } else if (e.key === '2') {
          rateCurrentCard('fuzzy');
        } else if (e.key === '3') {
          rateCurrentCard('mastered');
        }
      } else if (ui.view === 'recall') {
        if (e.code === 'Space') {
          e.preventDefault();
          ui.recallRevealed = !ui.recallRevealed;
          render();
        } else if (e.key === 'ArrowLeft') {
          if (ui.recallIndex > 0) {
            e.preventDefault();
            ui.recallIndex--;
            ui.recallRevealed = false;
            ui.recallNote = '';
            render();
          }
        } else if (e.key === 'ArrowRight') {
          if (ui.recallIndex < ui.recallDeck.length - 1) {
            e.preventDefault();
            ui.recallIndex++;
            ui.recallRevealed = false;
            ui.recallNote = '';
            render();
          }
        } else if (e.key === '1') {
          document.querySelector('[data-recall-rate="ng"]')?.click();
        } else if (e.key === '2') {
          document.querySelector('[data-recall-rate="fuzzy"]')?.click();
        } else if (e.key === '3') {
          document.querySelector('[data-recall-rate="ok"]')?.click();
        }
      }
    });

    // 操作検知で学習タイマーのアイドル判定をリセット
    ['pointerdown', 'keydown', 'scroll'].forEach((ev) => {
      window.addEventListener(ev, () => {
        ui.lastInteractionAt = Date.now();
      }, { passive: true });
    });

    // 1秒ごとに学習時間を自動計測（単語帳・科目A/B・模試の画面でアクティブな間のみ）
    setInterval(() => {
      const ctx = getActiveStudyContext();
      if (ctx) {
        window.IPAStorage.addStudySeconds(ui.course, ctx.section, ctx.domain, 1);
      }
      updateStudyLiveBadge();
    }, 1000);

    // Service Worker 登録＆更新検知
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    }

    const verEl = document.getElementById('brandVer');
    if (verEl) {
      verEl.textContent = APP_VERSION;
      verEl.title = 'クリックで最新版へ強制更新';
      verEl.addEventListener('click', (e) => {
        e.stopPropagation();
        forceUpdateApp();
      });
    }
    syncNavUI();
    updateStudyLiveBadge();
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
