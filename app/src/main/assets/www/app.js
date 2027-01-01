(function () {
  'use strict';

  const STORAGE_KEY = 'quizmaster_state_v1';
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const CUSTOM_COLORS = ['#EC4899', '#0D9488', '#EA580C', '#2563EB', '#9333EA', '#16A34A', '#E11D48'];
  const CUSTOM_ICONS = ['📚', '📝', '🎯', '🧠', '🎓', '⚡', '🌟', '🧪'];

  // ==================== Native Android Bridge Adapter ====================
  const hasAndroid = () => typeof window.AndroidBridge !== 'undefined' && window.AndroidBridge !== null;

  const Bridge = {
    load() {
      try {
        if (hasAndroid() && typeof window.AndroidBridge.loadData === 'function') {
          const raw = window.AndroidBridge.loadData(STORAGE_KEY);
          if (raw && raw.trim()) return JSON.parse(raw);
        }
      } catch (e) {
        console.warn('AndroidBridge.loadData failed:', e);
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {
        console.warn('localStorage load failed:', e);
      }
      return null;
    },
    save(data) {
      const str = JSON.stringify(data);
      try {
        localStorage.setItem(STORAGE_KEY, str);
      } catch (e) {}
      try {
        if (hasAndroid() && typeof window.AndroidBridge.saveData === 'function') {
          window.AndroidBridge.saveData(STORAGE_KEY, str);
        }
      } catch (e) {
        console.warn('AndroidBridge.saveData failed:', e);
      }
    },
    haptic() {
      try {
        if (hasAndroid() && typeof window.AndroidBridge.haptic === 'function') {
          window.AndroidBridge.haptic();
        }
      } catch (e) {}
    },
    setTheme(isDark) {
      try {
        if (hasAndroid() && typeof window.AndroidBridge.setTheme === 'function') {
          window.AndroidBridge.setTheme(!!isDark);
        }
      } catch (e) {}
    },
    pickFile() {
      if (hasAndroid() && typeof window.AndroidBridge.pickFile === 'function') {
        window.AndroidBridge.pickFile();
      } else {
        const input = document.getElementById('browser-file-input');
        input.value = '';
        input.click();
      }
    },
    exportFile(filename, content) {
      if (hasAndroid() && typeof window.AndroidBridge.exportFile === 'function') {
        window.AndroidBridge.exportFile(filename, content);
      } else {
        const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已开始下载题库文件：' + filename);
      }
    },
    shareFile(filename, content, title) {
      if (hasAndroid() && typeof window.AndroidBridge.shareFile === 'function') {
        window.AndroidBridge.shareFile(filename, content, title);
      } else {
        this.exportFile(filename, content);
      }
    }
  };

  // ==================== Default State & Persistence ====================
  function createDefaultState() {
    return {
      customSubjects: [],
      customQuestions: [],
      records: {}, // qId -> { attempts, correct, wrong, lastCorrect, lastTime }
      wrongMap: {}, // qId -> wrongCount
      favorites: [], // array of qId
      notes: {}, // qId -> note text
      seqProgress: {}, // subjectId -> index
      dailyStats: {}, // 'YYYY-MM-DD' -> { total, correct }
      examHistory: [], // [{ id, subjectName, score, correct, total, durationSec, dateStr, items: [{ qId, userAns, isCorrect }] }]
      settings: {
        dark: false,
        autoNext: false,
        autoRemoveWrong: true,
        largeFont: false,
        dailyGoal: 20
      }
    };
  }

  let state = createDefaultState();
  function initState() {
    const loaded = Bridge.load();
    if (loaded && typeof loaded === 'object') {
      state = Object.assign(createDefaultState(), loaded);
      state.settings = Object.assign(createDefaultState().settings, loaded.settings || {});
    }
  }

  function saveState() {
    Bridge.save(state);
  }

  // ==================== Helpers ====================
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderStem(text) {
    return escHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function todayKey(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function arraysEqualSorted(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    const sa = a.slice().sort((x, y) => x - y);
    const sb = b.slice().sort((x, y) => x - y);
    return sa.every((v, i) => v === sb[i]);
  }

  function formatAnswerLetters(q, ansIdxArr) {
    if (!ansIdxArr || !ansIdxArr.length) return '未作答';
    if (q.type === 'judge') {
      return ansIdxArr.map(i => (i === 0 ? '正确' : '错误')).join('、');
    }
    return ansIdxArr.slice().sort((a, b) => a - b).map(i => LETTERS[i] || String(i + 1)).join('');
  }

  function typeLabel(type) {
    if (type === 'multiple') return '多选题';
    if (type === 'judge') return '判断题';
    return '单选题';
  }

  function diffStars(d) {
    const n = Math.min(3, Math.max(1, Number(d) || 1));
    return '★'.repeat(n) + '☆'.repeat(3 - n);
  }

  function getAllSubjects() {
    return [...(window.DEFAULT_SUBJECTS || []), ...(state.customSubjects || [])];
  }

  function getAllQuestions() {
    return [...(window.DEFAULT_QUESTIONS || []), ...(state.customQuestions || [])];
  }

  function getQuestionById(id) {
    return getAllQuestions().find(q => q.id === id);
  }

  function getSubjectById(id) {
    return getAllSubjects().find(s => s.id === id);
  }

  function getQuestionsForSubject(subjectId) {
    const all = getAllQuestions();
    if (!subjectId || subjectId === 'all') return all;
    return all.filter(q => q.subjectId === subjectId);
  }

  function calcStreak() {
    let streak = 0;
    let offset = 0;
    if (!state.dailyStats[todayKey(0)] || state.dailyStats[todayKey(0)].total <= 0) {
      offset = -1;
    }
    while (true) {
      const key = todayKey(offset);
      const stat = state.dailyStats[key];
      if (stat && stat.total > 0) {
        streak++;
        offset--;
      } else {
        break;
      }
    }
    return streak;
  }

  function calcTotals() {
    let total = 0;
    let correct = 0;
    Object.values(state.dailyStats).forEach(d => {
      total += d.total || 0;
      correct += d.correct || 0;
    });
    return {
      total,
      correct,
      acc: total > 0 ? Math.round((correct / total) * 100) : 0
    };
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  let confirmCallback = null;
  function showConfirm(title, msg, onOk, okText) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-msg').textContent = msg;
    document.getElementById('btn-confirm-ok').textContent = okText || '确认';
    confirmCallback = onOk;
    openModal('modal-confirm');
  }

  function openModal(id) {
    document.getElementById(id).classList.add('open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  function closeAllModals() {
    let closed = false;
    document.querySelectorAll('.modal-backdrop.open').forEach(el => {
      el.classList.remove('open');
      closed = true;
    });
    return closed;
  }

  // ==================== Navigation & UI State ====================
  let currentTab = 'home';
  let activeScreen = 'screen-home';
  let selectedHomeSubject = 'all';
  let reviewTab = 'wrong'; // 'wrong' | 'fav'
  let reviewSubjectFilter = 'all';
  let reviewSearch = '';

  // Exam config state
  let examCfg = { subjectId: 'all', count: 15, minutes: 15, type: 'all' };

  // Practice runtime state
  let practice = null;
  let autoNextTimer = null;

  // Exam runtime state
  let examRun = null;
  let examTimerInterval = null;
  let currentResultData = null;
  let resultFilter = 'all'; // 'all' | 'wrong'

  function switchTab(tab) {
    currentTab = tab;
    showScreen('screen-' + tab, true);
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (tab === 'home') renderHome();
    if (tab === 'exam-hub') renderExamHub();
    if (tab === 'review') renderReview();
    if (tab === 'stats') renderStats();
  }

  function showScreen(screenId, showNav) {
    activeScreen = screenId;
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === screenId));
    document.getElementById('bottom-nav').classList.toggle('hidden', !showNav);
    updateNavBadges();
  }

  function updateNavBadges() {
    const wrongCount = Object.keys(state.wrongMap).filter(id => getQuestionById(id)).length;
    const badge = document.getElementById('nav-wrong-badge');
    if (wrongCount > 0) {
      badge.style.display = 'inline-block';
      badge.textContent = wrongCount > 99 ? '99+' : String(wrongCount);
    } else {
      badge.style.display = 'none';
    }
  }

  function applySettings() {
    const dark = !!state.settings.dark;
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-font', state.settings.largeFont ? 'large' : 'standard');
    Bridge.setTheme(dark);

    const icon = document.getElementById('icon-theme');
    if (dark) {
      icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
    } else {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }

    const setToggle = (id, on) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('on', !!on);
    };
    setToggle('set-dark', state.settings.dark);
    setToggle('set-autonext', state.settings.autoNext);
    setToggle('set-autoremove', state.settings.autoRemoveWrong);
    setToggle('set-largefont', state.settings.largeFont);
    const goalSel = document.getElementById('set-dailygoal');
    if (goalSel) goalSel.value = String(state.settings.dailyGoal || 20);
  }

  // ==================== 1. Home Screen ====================
  function renderHome() {
    const now = new Date();
    const weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    document.getElementById('home-date-sub').textContent =
      `${now.getMonth() + 1}月${now.getDate()}日 ${weekNames[now.getDay()]} · 多学科离线题库`;

    const today = state.dailyStats[todayKey(0)] || { total: 0, correct: 0 };
    const goal = Number(state.settings.dailyGoal) || 20;
    const pct = Math.min(1, today.total / goal);
    const circumference = 2 * Math.PI * 27;
    document.getElementById('hero-ring-arc').style.strokeDashoffset = String(circumference * (1 - pct));
    document.getElementById('hero-ring-num').textContent = `${today.total}/${goal}`;

    const hour = now.getHours();
    const greet = hour < 12 ? '上午好，开始今天刷题吧' : hour < 18 ? '下午好，保持专注节奏' : '晚上好，睡前巩固一波';
    document.getElementById('hero-greeting').textContent = today.total >= goal ? '🎉 今日刷题目标已达成！' : greet;
    document.getElementById('hero-sub').textContent =
      today.total > 0 ? `今日已完成 ${today.total} 题，正确率 ${Math.round((today.correct / today.total) * 100)}%` : '每天坚持 20 题，薄弱点逐个击破';

    const totals = calcTotals();
    document.getElementById('hero-streak').textContent = `${calcStreak()} 天`;
    document.getElementById('hero-total').textContent = `${totals.total} 题`;
    document.getElementById('hero-acc').textContent = `${totals.acc}%`;

    const subjects = getAllSubjects();
    if (selectedHomeSubject !== 'all' && !subjects.some(s => s.id === selectedHomeSubject)) {
      selectedHomeSubject = 'all';
    }

    const activeQs = getQuestionsForSubject(selectedHomeSubject);
    const activeSubObj = selectedHomeSubject === 'all' ? null : getSubjectById(selectedHomeSubject);
    document.getElementById('home-active-subject-name').textContent = activeSubObj ? activeSubObj.name : '全部学科';
    document.getElementById('home-active-count').textContent = `${activeQs.length} 题`;

    const savedPos = state.seqProgress[selectedHomeSubject] || 0;
    document.getElementById('mode-seq-desc').textContent =
      savedPos > 0 && savedPos < activeQs.length ? `续刷第 ${savedPos + 1}/${activeQs.length} 题` : '断点续刷，稳扎稳打';

    // Render subject cards (including "全部学科" card first)
    const allQs = getAllQuestions();
    const allDone = allQs.filter(q => state.records[q.id] && state.records[q.id].attempts > 0).length;
    let html = `
      <div class="subject-card ${selectedHomeSubject === 'all' ? 'selected' : ''}" data-select-subject="all">
        <div class="subject-avatar" style="background:var(--primary-light);">🌟</div>
        <div class="subject-info">
          <div class="subject-top">
            <div class="subject-name">全部学科综合</div>
            <div class="subject-count">${allDone}/${allQs.length} 已练</div>
          </div>
          <div class="subject-desc">汇集所有内置与自定义学科题目（共 ${subjects.length} 个学科）</div>
          <div class="progress-track"><div class="progress-fill" style="width:${allQs.length ? Math.round((allDone / allQs.length) * 100) : 0}%"></div></div>
        </div>
      </div>
    `;

    subjects.forEach(sub => {
      const qs = getQuestionsForSubject(sub.id);
      const done = qs.filter(q => state.records[q.id] && state.records[q.id].attempts > 0).length;
      const pctSub = qs.length ? Math.round((done / qs.length) * 100) : 0;
      html += `
        <div class="subject-card ${selectedHomeSubject === sub.id ? 'selected' : ''}" data-select-subject="${escHtml(sub.id)}">
          <div class="subject-avatar" style="background:${escHtml(sub.color)}20;">${escHtml(sub.icon || '📚')}</div>
          <div class="subject-info">
            <div class="subject-top">
              <div class="subject-name">${escHtml(sub.name)} ${sub.builtin ? '' : '<span class="badge badge-type" style="font-size:10px;padding:1px 6px;">自定义</span>'}</div>
              <div class="subject-count">${done}/${qs.length} 已练</div>
            </div>
            <div class="subject-desc">${escHtml(sub.desc || '自定义学科题库')}</div>
            <div class="progress-track"><div class="progress-fill" style="width:${pctSub}%;background:${escHtml(sub.color || 'var(--primary)')}"></div></div>
          </div>
        </div>
      `;
    });

    const listEl = document.getElementById('home-subject-list');
    listEl.innerHTML = html;
    listEl.querySelectorAll('[data-select-subject]').forEach(card => {
      card.addEventListener('click', () => {
        selectedHomeSubject = card.dataset.selectSubject;
        Bridge.haptic();
        renderHome();
      });
    });

    updateNavBadges();
  }

  // ==================== 2. Practice Mode ====================
  function startPractice(opts) {
    // opts: { mode: 'seq'|'random'|'mem'|'wrong'|'fav', subjectId, questions, startIndex, title, subTitle }
    clearTimeout(autoNextTimer);
    let list = opts.questions ? opts.questions.slice() : getQuestionsForSubject(opts.subjectId);
    if (!list.length) {
      showToast('当前分类暂无题目，请先添加或导入题库');
      return;
    }
    if (opts.mode === 'random') {
      list = shuffle(list);
    }
    const startIdx = Math.min(list.length - 1, Math.max(0, opts.startIndex || 0));

    practice = {
      mode: opts.mode,
      subjectId: opts.subjectId || 'all',
      title: opts.title || '顺序刷题',
      subTitle: opts.subTitle || '全部学科',
      questions: list,
      index: startIdx,
      memorize: opts.mode === 'mem',
      sessionAnswers: {}, // qId -> { selected: [], submitted: bool, isCorrect: bool }
      pendingMulti: [] // temp selections before submit
    };

    showScreen('screen-practice', false);
    renderPracticeQuestion();
  }

  function recordAnswer(q, userAns, isCorrect, isWrongBookPractice) {
    const now = Date.now();
    const rec = state.records[q.id] || { attempts: 0, correct: 0, wrong: 0 };
    rec.attempts += 1;
    if (isCorrect) rec.correct += 1;
    else rec.wrong += 1;
    rec.lastCorrect = isCorrect;
    rec.lastTime = now;
    state.records[q.id] = rec;

    const tk = todayKey(0);
    const ds = state.dailyStats[tk] || { total: 0, correct: 0 };
    ds.total += 1;
    if (isCorrect) ds.correct += 1;
    state.dailyStats[tk] = ds;

    if (!isCorrect) {
      state.wrongMap[q.id] = (state.wrongMap[q.id] || 0) + 1;
    } else if (isWrongBookPractice && state.settings.autoRemoveWrong && state.wrongMap[q.id]) {
      delete state.wrongMap[q.id];
    }
    saveState();
  }

  function renderPracticeQuestion() {
    if (!practice || !practice.questions.length) return;
    const q = practice.questions[practice.index];
    const total = practice.questions.length;
    const sub = getSubjectById(q.subjectId);

    if (practice.mode === 'seq') {
      state.seqProgress[practice.subjectId] = practice.index;
      saveState();
    }

    document.getElementById('practice-title').textContent = practice.title;
    document.getElementById('practice-sub').textContent = sub ? sub.name : practice.subTitle;
    document.getElementById('btn-toggle-mem').classList.toggle('active', practice.memorize);

    const isFav = state.favorites.includes(q.id);
    const favBtn = document.getElementById('btn-practice-fav');
    favBtn.classList.toggle('starred', isFav);
    favBtn.querySelector('svg').setAttribute('fill', isFav ? 'currentColor' : 'none');

    document.getElementById('practice-progress-bar').style.width = `${((practice.index + 1) / total) * 100}%`;
    document.getElementById('btn-p-counter').textContent = `${practice.index + 1} / ${total}`;
    document.getElementById('btn-p-prev').disabled = practice.index === 0;
    document.getElementById('btn-p-next').textContent = practice.index === total - 1 ? '完成' : '下一题';

    const sess = practice.sessionAnswers[q.id];
    const isSubmitted = !!(sess && sess.submitted);
    const showExplain = isSubmitted || practice.memorize;
    const wrongTimes = state.wrongMap[q.id] || 0;

    let optionsHtml = '';
    q.options.forEach((optText, idx) => {
      const keyChar = q.type === 'judge' ? (idx === 0 ? '对' : '错') : (LETTERS[idx] || String(idx + 1));
      let cls = 'option-item';
      const inAnswer = q.answer.includes(idx);

      if (practice.memorize && !isSubmitted) {
        if (inAnswer) cls += ' correct';
      } else if (isSubmitted) {
        const picked = sess.selected.includes(idx);
        if (picked && inAnswer) cls += ' correct';
        else if (picked && !inAnswer) cls += ' wrong';
        else if (!picked && inAnswer) cls += q.type === 'multiple' ? ' missed' : ' correct';
      } else if (q.type === 'multiple' && practice.pendingMulti.includes(idx)) {
        cls += ' selected';
      }

      optionsHtml += `
        <button class="${cls}" data-opt-idx="${idx}" ${isSubmitted || practice.memorize ? 'disabled' : ''}>
          <span class="option-key">${keyChar}</span>
          <span class="option-text">${renderStem(optText)}</span>
        </button>
      `;
    });

    let multiSubmitHtml = '';
    if (q.type === 'multiple' && !isSubmitted && !practice.memorize) {
      multiSubmitHtml = `
        <button class="btn-primary" id="btn-submit-multi" style="margin-top:14px;" ${practice.pendingMulti.length ? '' : 'disabled'}>
          确认提交（已选 ${practice.pendingMulti.length} 项）
        </button>
      `;
    }

    let explainHtml = '';
    if (showExplain) {
      let bannerCls = 'info';
      let bannerLeft = '💡 背题模式 · 正确答案：' + formatAnswerLetters(q, q.answer);
      let bannerRight = '';
      if (isSubmitted) {
        if (sess.isCorrect) {
          bannerCls = 'ok';
          bannerLeft = '✅ 回答正确！';
          bannerRight = '答案：' + formatAnswerLetters(q, q.answer);
        } else {
          bannerCls = 'bad';
          bannerLeft = '❌ 回答错误（已加入错题本）';
          bannerRight = `正确：${formatAnswerLetters(q, q.answer)} / 你的：${formatAnswerLetters(q, sess.selected)}`;
        }
      }
      const stillInWrong = !!state.wrongMap[q.id];
      const noteVal = state.notes[q.id] || '';
      explainHtml = `
        <div class="explain-box">
          <div class="result-banner ${bannerCls}">
            <span>${bannerLeft}</span>
            <span style="font-size:12.5px;">${bannerRight}</span>
          </div>
          <div class="explain-title">📖 题目解析</div>
          <div class="explain-text">${renderStem(q.explanation || '暂无解析')}</div>
          ${stillInWrong ? `<div style="margin-top:12px;"><button class="pill-btn" id="btn-remove-wrong-inline">✓ 已掌握，移出错题本</button></div>` : ''}
          <div class="note-box">
            <div class="explain-title">📝 我的专属笔记（自动保存）</div>
            <textarea class="note-input" id="practice-note-input" placeholder="记下口诀、易错点或理解思路...">${escHtml(noteVal)}</textarea>
          </div>
        </div>
      `;
    }

    const bodyEl = document.getElementById('practice-body');
    bodyEl.scrollTop = 0;
    bodyEl.innerHTML = `
      <div class="q-meta">
        <span class="badge badge-type">${typeLabel(q.type)}</span>
        ${q.tag ? `<span class="badge badge-tag"># ${escHtml(q.tag)}</span>` : ''}
        <span class="badge badge-diff">${diffStars(q.difficulty)}</span>
        ${wrongTimes > 0 ? `<span class="badge badge-wrong">错 ${wrongTimes} 次</span>` : ''}
      </div>
      <div class="q-stem">${practice.index + 1}. ${renderStem(q.stem)}</div>
      <div class="options-list">${optionsHtml}</div>
      ${multiSubmitHtml}
      ${explainHtml}
    `;

    bodyEl.querySelectorAll('[data-opt-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isSubmitted || practice.memorize) return;
        const idx = Number(btn.dataset.optIdx);
        Bridge.haptic();
        if (q.type === 'multiple') {
          const pos = practice.pendingMulti.indexOf(idx);
          if (pos >= 0) practice.pendingMulti.splice(pos, 1);
          else practice.pendingMulti.push(idx);
          renderPracticeQuestion();
        } else {
          submitPracticeAnswer(q, [idx]);
        }
      });
    });

    const multiBtn = document.getElementById('btn-submit-multi');
    if (multiBtn) {
      multiBtn.addEventListener('click', () => {
        if (!practice.pendingMulti.length) return;
        Bridge.haptic();
        submitPracticeAnswer(q, practice.pendingMulti.slice().sort((a, b) => a - b));
      });
    }

    const rmWrongBtn = document.getElementById('btn-remove-wrong-inline');
    if (rmWrongBtn) {
      rmWrongBtn.addEventListener('click', () => {
        delete state.wrongMap[q.id];
        saveState();
        showToast('已移出错题本');
        renderPracticeQuestion();
      });
    }

    const noteInput = document.getElementById('practice-note-input');
    if (noteInput) {
      noteInput.addEventListener('input', () => {
        const val = noteInput.value.trim();
        if (val) state.notes[q.id] = val;
        else delete state.notes[q.id];
        saveState();
      });
    }
  }

  function submitPracticeAnswer(q, selectedArr) {
    const isCorrect = arraysEqualSorted(selectedArr, q.answer);
    practice.sessionAnswers[q.id] = {
      selected: selectedArr,
      submitted: true,
      isCorrect
    };
    practice.pendingMulti = [];
    recordAnswer(q, selectedArr, isCorrect, practice.mode === 'wrong');
    renderPracticeQuestion();

    if (isCorrect && state.settings.autoNext && q.type !== 'multiple' && practice.index < practice.questions.length - 1) {
      clearTimeout(autoNextTimer);
      autoNextTimer = setTimeout(() => {
        if (activeScreen === 'screen-practice' && practice && practice.index < practice.questions.length - 1) {
          practice.index++;
          practice.pendingMulti = [];
          renderPracticeQuestion();
        }
      }, 650);
    }
  }

  function openPracticeAnswerSheet() {
    if (!practice) return;
    document.getElementById('sheet-modal-title').textContent = `答题卡 (${practice.questions.length} 题)`;
    document.getElementById('sheet-legend').innerHTML = `
      <span><i class="legend-dot" style="background:var(--success)"></i>答对</span>
      <span><i class="legend-dot" style="background:var(--danger)"></i>答错</span>
      <span><i class="legend-dot" style="background:var(--surface-2);border:1px solid var(--border)"></i>未答</span>
    `;
    const grid = document.getElementById('sheet-grid');
    grid.innerHTML = practice.questions.map((q, i) => {
      const s = practice.sessionAnswers[q.id];
      let cls = 'sheet-cell';
      if (i === practice.index) cls += ' current';
      if (s && s.submitted) cls += s.isCorrect ? ' correct' : ' wrong';
      return `<button class="${cls}" data-jump="${i}">${i + 1}</button>`;
    }).join('');
    grid.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        clearTimeout(autoNextTimer);
        practice.index = Number(btn.dataset.jump);
        practice.pendingMulti = [];
        closeModal('modal-sheet');
        renderPracticeQuestion();
      });
    });
    openModal('modal-sheet');
  }

  // ==================== 3. Mock Exam Hub & Execution ====================
  function getExamPool() {
    let qs = getQuestionsForSubject(examCfg.subjectId);
    if (examCfg.type === 'single') qs = qs.filter(q => q.type === 'single');
    else if (examCfg.type === 'multi_judge') qs = qs.filter(q => q.type === 'multiple' || q.type === 'judge');
    return qs;
  }

  function renderExamHub() {
    const sel = document.getElementById('exam-subject-select');
    const subjects = getAllSubjects();
    let optsHtml = `<option value="all">全部学科综合（${getAllQuestions().length} 题）</option>`;
    subjects.forEach(s => {
      const c = getQuestionsForSubject(s.id).length;
      optsHtml += `<option value="${escHtml(s.id)}">${escHtml(s.icon || '📚')} ${escHtml(s.name)}（${c} 题）</option>`;
    });
    sel.innerHTML = optsHtml;
    if (examCfg.subjectId !== 'all' && !subjects.some(s => s.id === examCfg.subjectId)) {
      examCfg.subjectId = 'all';
    }
    sel.value = examCfg.subjectId;

    const pool = getExamPool();
    document.getElementById('exam-available-hint').textContent =
      `当前条件下可用题目：${pool.length} 道（实际抽题 ${Math.min(pool.length, examCfg.count)} 道）`;
    document.getElementById('btn-start-exam').disabled = pool.length === 0;

    document.getElementById('exam-history-count').textContent = `${state.examHistory.length} 次`;
    const histEl = document.getElementById('exam-history-list');
    if (!state.examHistory.length) {
      histEl.innerHTML = `<div class="empty-state" style="padding:20px 10px;"><div class="empty-emoji">📝</div><div>还没有模考记录，点击上方按钮开始第一次模拟考试吧</div></div>`;
    } else {
      histEl.innerHTML = state.examHistory.map((h, idx) => `
        <div class="history-item" data-view-hist="${idx}" style="cursor:pointer;">
          <div class="score-circle-sm ${h.score >= 60 ? 'pass' : 'fail'}">
            ${h.score}<span style="font-size:10px;font-weight:600;">分</span>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(h.subjectName)}</div>
            <div style="font-size:12px;color:var(--text-2);margin-top:2px;">
              答对 ${h.correct}/${h.total} 题 · 用时 ${formatDuration(h.durationSec)} · ${escHtml(h.dateStr)}
            </div>
          </div>
          <span style="color:var(--primary);font-size:13px;font-weight:700;">详情 ›</span>
        </div>
      `).join('');
      histEl.querySelectorAll('[data-view-hist]').forEach(row => {
        row.addEventListener('click', () => {
          const record = state.examHistory[Number(row.dataset.viewHist)];
          if (record) openExamResultScreen(record);
        });
      });
    }
  }

  function startMockExam() {
    const pool = getExamPool();
    if (!pool.length) {
      showToast('当前条件下没有可用题目');
      return;
    }
    const qs = shuffle(pool).slice(0, Math.min(pool.length, examCfg.count));
    const sub = examCfg.subjectId === 'all' ? null : getSubjectById(examCfg.subjectId);
    examRun = {
      subjectName: sub ? sub.name : '全科综合模拟',
      questions: qs,
      index: 0,
      answers: {}, // qId -> array of selected indices
      flags: {}, // qId -> true
      totalSec: examCfg.minutes * 60,
      remainSec: examCfg.minutes * 60,
      startTime: Date.now()
    };

    clearInterval(examTimerInterval);
    examTimerInterval = setInterval(() => {
      if (!examRun) return;
      examRun.remainSec--;
      updateExamTimerUI();
      if (examRun.remainSec <= 0) {
        clearInterval(examTimerInterval);
        showToast('考试时间到，已自动交卷');
        finishMockExam();
      }
    }, 1000);

    showScreen('screen-exam-run', false);
    updateExamTimerUI();
    renderExamQuestion();
  }

  function updateExamTimerUI() {
    if (!examRun) return;
    const pill = document.getElementById('exam-timer');
    pill.textContent = '⏱ ' + formatDuration(Math.max(0, examRun.remainSec));
    pill.classList.toggle('urgent', examRun.remainSec <= 120);
  }

  function renderExamQuestion() {
    if (!examRun) return;
    const q = examRun.questions[examRun.index];
    const total = examRun.questions.length;
    const picked = examRun.answers[q.id] || [];
    const flagged = !!examRun.flags[q.id];

    document.getElementById('exam-progress-bar').style.width = `${((examRun.index + 1) / total) * 100}%`;
    document.getElementById('btn-e-counter').textContent = `${examRun.index + 1} / ${total}`;
    document.getElementById('btn-e-prev').disabled = examRun.index === 0;
    document.getElementById('btn-e-next').textContent = examRun.index === total - 1 ? '去交卷' : '下一题';

    const flagBtn = document.getElementById('btn-exam-flag');
    flagBtn.classList.toggle('active', flagged);
    flagBtn.textContent = flagged ? '🚩 已标记' : '🚩 标记';

    const optionsHtml = q.options.map((optText, idx) => {
      const keyChar = q.type === 'judge' ? (idx === 0 ? '对' : '错') : (LETTERS[idx] || String(idx + 1));
      const isSelected = picked.includes(idx);
      return `
        <button class="option-item ${isSelected ? 'selected' : ''}" data-e-opt="${idx}">
          <span class="option-key">${keyChar}</span>
          <span class="option-text">${renderStem(optText)}</span>
        </button>
      `;
    }).join('');

    const bodyEl = document.getElementById('exam-body');
    bodyEl.scrollTop = 0;
    bodyEl.innerHTML = `
      <div class="q-meta">
        <span class="badge badge-type">${typeLabel(q.type)}</span>
        ${q.tag ? `<span class="badge badge-tag"># ${escHtml(q.tag)}</span>` : ''}
        ${flagged ? `<span class="badge badge-diff">已标记复查</span>` : ''}
      </div>
      <div class="q-stem">${examRun.index + 1}. ${renderStem(q.stem)}</div>
      <div class="options-list">${optionsHtml}</div>
      ${q.type === 'multiple' ? `<p style="font-size:12.5px;color:var(--text-2);margin-top:12px;">提示：本题为多选题，可点击选择多个选项。</p>` : ''}
    `;

    bodyEl.querySelectorAll('[data-e-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.eOpt);
        Bridge.haptic();
        if (q.type === 'multiple') {
          const arr = (examRun.answers[q.id] || []).slice();
          const pos = arr.indexOf(idx);
          if (pos >= 0) arr.splice(pos, 1);
          else arr.push(idx);
          arr.sort((a, b) => a - b);
          if (arr.length) examRun.answers[q.id] = arr;
          else delete examRun.answers[q.id];
        } else {
          examRun.answers[q.id] = [idx];
        }
        renderExamQuestion();
      });
    });
  }

  function openExamAnswerSheet() {
    if (!examRun) return;
    document.getElementById('sheet-modal-title').textContent = `考试答题卡 (${Object.keys(examRun.answers).length}/${examRun.questions.length} 已答)`;
    document.getElementById('sheet-legend').innerHTML = `
      <span><i class="legend-dot" style="background:var(--primary)"></i>已答</span>
      <span><i class="legend-dot" style="background:var(--warning)"></i>已标记</span>
      <span><i class="legend-dot" style="background:var(--surface-2);border:1px solid var(--border)"></i>未答</span>
    `;
    const grid = document.getElementById('sheet-grid');
    grid.innerHTML = examRun.questions.map((q, i) => {
      let cls = 'sheet-cell';
      if (i === examRun.index) cls += ' current';
      if (examRun.answers[q.id] && examRun.answers[q.id].length) cls += ' answered';
      if (examRun.flags[q.id]) cls += ' flagged';
      return `<button class="${cls}" data-ejump="${i}">${i + 1}</button>`;
    }).join('');
    grid.querySelectorAll('[data-ejump]').forEach(btn => {
      btn.addEventListener('click', () => {
        examRun.index = Number(btn.dataset.ejump);
        closeModal('modal-sheet');
        renderExamQuestion();
      });
    });
    openModal('modal-sheet');
  }

  function promptSubmitExam() {
    if (!examRun) return;
    const answered = Object.keys(examRun.answers).length;
    const unanswered = examRun.questions.length - answered;
    const msg = unanswered > 0
      ? `你还有 ${unanswered} 道题尚未作答，未作答题目将按错题处理。确定现在交卷吗？`
      : '所有题目均已作答完毕，确定交卷查看成绩与解析吗？';
    showConfirm('确认交卷', msg, () => finishMockExam(), '立即交卷');
  }

  function finishMockExam() {
    clearInterval(examTimerInterval);
    if (!examRun) return;

    const durationSec = Math.max(1, Math.min(examRun.totalSec, Math.round((Date.now() - examRun.startTime) / 1000)));
    let correctCount = 0;
    const items = [];

    examRun.questions.forEach(q => {
      const userAns = examRun.answers[q.id] || [];
      const isCorrect = arraysEqualSorted(userAns, q.answer);
      if (isCorrect) correctCount++;
      recordAnswer(q, userAns, isCorrect, false);
      items.push({ qId: q.id, userAns, isCorrect });
    });

    const total = examRun.questions.length;
    const score = Math.round((correctCount / total) * 100);
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const record = {
      id: 'ex_' + Date.now(),
      subjectName: examRun.subjectName,
      score,
      correct: correctCount,
      total,
      durationSec,
      dateStr,
      items
    };

    state.examHistory.unshift(record);
    if (state.examHistory.length > 50) state.examHistory = state.examHistory.slice(0, 50);
    saveState();

    examRun = null;
    resultFilter = 'all';
    openExamResultScreen(record);
  }

  function openExamResultScreen(record) {
    currentResultData = record;
    showScreen('screen-exam-result', false);
    renderExamResult();
  }

  function renderExamResult() {
    const r = currentResultData;
    if (!r) return;
    const wrongCount = r.total - r.correct;
    const gradeText = r.score >= 90 ? '🏆 成绩优异！稳稳过关' : r.score >= 60 ? '🎉 恭喜及格！继续保持' : '💪 尚未及格，重点复盘错题';
    const ringColor = r.score >= 60 ? 'var(--success)' : 'var(--danger)';
    const circ = 2 * Math.PI * 58;
    const dashOffset = circ * (1 - r.score / 100);

    const filteredItems = r.items
      .map((it, idx) => ({ ...it, num: idx + 1, q: getQuestionById(it.qId) }))
      .filter(it => it.q && (resultFilter === 'all' || !it.isCorrect));

    const reviewHtml = filteredItems.length
      ? filteredItems.map(it => `
        <div class="result-review-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="badge badge-type">第 ${it.num} 题 · ${typeLabel(it.q.type)}</span>
            <span class="badge ${it.isCorrect ? '' : 'badge-wrong'}" style="${it.isCorrect ? 'background:var(--success-bg);color:var(--success);' : ''}">
              ${it.isCorrect ? '✓ 正确' : '✕ 错误'}
            </span>
          </div>
          <div style="font-size:14px;font-weight:600;margin-bottom:8px;line-height:1.55;">${renderStem(it.q.stem)}</div>
          <div style="font-size:13px;margin-bottom:6px;">
            <span style="color:var(--success);font-weight:700;">正确答案：${formatAnswerLetters(it.q, it.q.answer)}</span>
            <span style="margin-left:12px;color:${it.isCorrect ? 'var(--text-2)' : 'var(--danger)'};font-weight:600;">
              你的答案：${formatAnswerLetters(it.q, it.userAns)}
            </span>
          </div>
          <div style="font-size:13px;color:var(--text-2);background:var(--surface-2);padding:9px 11px;border-radius:10px;line-height:1.55;">
            <b>解析：</b>${renderStem(it.q.explanation || '暂无解析')}
          </div>
        </div>
      `).join('')
      : `<div class="empty-state" style="padding:24px;"><div class="empty-emoji">🌟</div><div>本次考试全对，没有错题！</div></div>`;

    const bodyEl = document.getElementById('exam-result-body');
    bodyEl.innerHTML = `
      <div class="card score-hero">
        <div style="font-size:13px;color:var(--text-2);margin-bottom:8px;">${escHtml(r.subjectName)} · ${escHtml(r.dateStr)}</div>
        <div class="score-gauge">
          <svg viewBox="0 0 136 136">
            <circle cx="68" cy="68" r="58" fill="none" stroke="var(--surface-2)" stroke-width="11"></circle>
            <circle cx="68" cy="68" r="58" fill="none" stroke="${ringColor}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"></circle>
          </svg>
          <div class="score-gauge-val">
            <div class="score-big" style="color:${ringColor};">${r.score}</div>
            <div class="score-unit">满分 100 分</div>
          </div>
        </div>
        <div style="font-size:15px;font-weight:800;margin-bottom:14px;">${gradeText}</div>
        <div class="hero-stats" style="border-top:1px solid var(--border);color:var(--text);">
          <div>
            <div class="hero-stat-val" style="color:var(--success);">${r.correct}/${r.total}</div>
            <div class="hero-stat-lbl" style="color:var(--text-2);">答对题数</div>
          </div>
          <div>
            <div class="hero-stat-val" style="color:var(--danger);">${wrongCount}</div>
            <div class="hero-stat-lbl" style="color:var(--text-2);">错题数</div>
          </div>
          <div>
            <div class="hero-stat-val">${formatDuration(r.durationSec)}</div>
            <div class="hero-stat-lbl" style="color:var(--text-2);">用时</div>
          </div>
        </div>
        ${wrongCount > 0 ? `<div style="margin-top:12px;font-size:12.5px;color:var(--danger);background:var(--danger-bg);padding:8px 10px;border-radius:10px;">已自动将本次 ${wrongCount} 道错题收入「错题本」</div>` : ''}
        <div class="btn-row" style="margin-top:14px;">
          ${wrongCount > 0 ? `<button class="btn-primary" id="btn-retry-exam-wrong">重练本次错题</button>` : ''}
          <button class="btn-secondary" id="btn-result-home">返回模考页</button>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 2px 10px;">
        <div class="section-title">逐题解析</div>
        <div style="display:flex;gap:6px;">
          <button class="pill-btn ${resultFilter === 'all' ? 'active' : ''}" data-rf="all">全部 (${r.total})</button>
          <button class="pill-btn ${resultFilter === 'wrong' ? 'active' : ''}" data-rf="wrong">只看错题 (${wrongCount})</button>
        </div>
      </div>
      ${reviewHtml}
    `;

    bodyEl.querySelectorAll('[data-rf]').forEach(btn => {
      btn.addEventListener('click', () => {
        resultFilter = btn.dataset.rf;
        renderExamResult();
      });
    });

    const retryBtn = document.getElementById('btn-retry-exam-wrong');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        const wrongQs = r.items.filter(i => !i.isCorrect).map(i => getQuestionById(i.qId)).filter(Boolean);
        startPractice({
          mode: 'wrong',
          subjectId: 'all',
          questions: wrongQs,
          title: '模考错题重练',
          subTitle: r.subjectName
        });
      });
    }

    document.getElementById('btn-result-home').addEventListener('click', () => switchTab('exam-hub'));
  }

  // ==================== 4. Wrong Book & Favorites ====================
  function getFilteredReviewQuestions() {
    const all = getAllQuestions();
    let list = reviewTab === 'wrong'
      ? all.filter(q => state.wrongMap[q.id] > 0)
      : all.filter(q => state.favorites.includes(q.id));

    if (reviewSubjectFilter !== 'all') {
      list = list.filter(q => q.subjectId === reviewSubjectFilter);
    }
    const kw = reviewSearch.trim().toLowerCase();
    if (kw) {
      list = list.filter(q =>
        q.stem.toLowerCase().includes(kw) ||
        (q.explanation || '').toLowerCase().includes(kw) ||
        (q.tag || '').toLowerCase().includes(kw)
      );
    }
    if (reviewTab === 'wrong') {
      list.sort((a, b) => (state.wrongMap[b.id] || 0) - (state.wrongMap[a.id] || 0));
    }
    return list;
  }

  function renderReview() {
    const wrongTotal = getAllQuestions().filter(q => state.wrongMap[q.id] > 0).length;
    const favTotal = getAllQuestions().filter(q => state.favorites.includes(q.id)).length;

    document.getElementById('tab-wrong-btn').textContent = `错题本 (${wrongTotal})`;
    document.getElementById('tab-fav-btn').textContent = `收藏夹 (${favTotal})`;
    document.getElementById('tab-wrong-btn').classList.toggle('active', reviewTab === 'wrong');
    document.getElementById('tab-fav-btn').classList.toggle('active', reviewTab === 'fav');
    document.getElementById('btn-clear-wrong').style.display = reviewTab === 'wrong' && wrongTotal > 0 ? 'inline-flex' : 'none';

    const subjects = getAllSubjects();
    let chipsHtml = `<button class="chip ${reviewSubjectFilter === 'all' ? 'active' : ''}" data-rsub="all">全部学科</button>`;
    subjects.forEach(s => {
      chipsHtml += `<button class="chip ${reviewSubjectFilter === s.id ? 'active' : ''}" data-rsub="${escHtml(s.id)}">${escHtml(s.icon || '')} ${escHtml(s.name)}</button>`;
    });
    const chipsEl = document.getElementById('review-subject-chips');
    chipsEl.innerHTML = chipsHtml;
    chipsEl.querySelectorAll('[data-rsub]').forEach(btn => {
      btn.addEventListener('click', () => {
        reviewSubjectFilter = btn.dataset.rsub;
        renderReview();
      });
    });

    const list = getFilteredReviewQuestions();
    document.getElementById('review-count-label').textContent = `共 ${list.length} 道题`;

    const listEl = document.getElementById('review-list');
    if (!list.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">${reviewTab === 'wrong' ? '🎯' : '⭐'}</div>
          <div>${reviewTab === 'wrong' ? '太棒了，当前没有待消灭的错题！' : '还没有收藏题目，刷题时点击右上角星星即可收藏'}</div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = list.map((q, idx) => {
      const sub = getSubjectById(q.subjectId);
      const wc = state.wrongMap[q.id] || 0;
      return `
        <div class="q-list-item">
          <div class="q-meta" style="margin-bottom:4px;">
            <span class="badge badge-type">${typeLabel(q.type)}</span>
            ${sub ? `<span class="badge badge-tag">${escHtml(sub.name)}</span>` : ''}
            ${reviewTab === 'wrong' ? `<span class="badge badge-wrong">错 ${wc} 次</span>` : ''}
          </div>
          <div class="q-list-stem">${renderStem(q.stem)}</div>
          <div class="q-list-actions">
            <button class="pill-btn primary" data-review-go="${idx}" style="font-size:12.5px;">去重练</button>
            <button class="pill-btn" data-review-rm="${escHtml(q.id)}" style="font-size:12.5px;">
              ${reviewTab === 'wrong' ? '✓ 已掌握移除' : '取消收藏'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-review-go]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.reviewGo);
        startPractice({
          mode: reviewTab === 'wrong' ? 'wrong' : 'fav',
          subjectId: reviewSubjectFilter,
          questions: list,
          startIndex: idx,
          title: reviewTab === 'wrong' ? '错题专项重练' : '收藏夹练习',
          subTitle: reviewSubjectFilter === 'all' ? '全部学科' : (getSubjectById(reviewSubjectFilter)?.name || '')
        });
      });
    });

    listEl.querySelectorAll('[data-review-rm]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qId = btn.dataset.reviewRm;
        if (reviewTab === 'wrong') {
          delete state.wrongMap[qId];
          showToast('已移出错题本');
        } else {
          state.favorites = state.favorites.filter(id => id !== qId);
          showToast('已取消收藏');
        }
        saveState();
        updateNavBadges();
        renderReview();
      });
    });
  }

  // ==================== 5. Stats & Bank Management ====================
  function renderStats() {
    const totals = calcTotals();
    document.getElementById('st-total').textContent = String(totals.total);
    document.getElementById('st-acc').textContent = `${totals.acc}%`;
    document.getElementById('st-streak').textContent = `${calcStreak()} 天`;
    document.getElementById('st-exams').textContent = `${state.examHistory.length} 次`;

    // 7-day bar chart
    const days = [];
    let maxVal = 1;
    let sum7 = 0;
    for (let i = -6; i <= 0; i++) {
      const k = todayKey(i);
      const val = (state.dailyStats[k] && state.dailyStats[k].total) || 0;
      sum7 += val;
      if (val > maxVal) maxVal = val;
      const d = new Date();
      d.setDate(d.getDate() + i);
      days.push({
        label: i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`,
        val
      });
    }
    document.getElementById('st-7day-sum').textContent = `近7天共 ${sum7} 题`;
    document.getElementById('st-bar-chart').innerHTML = days.map(d => {
      const h = d.val > 0 ? Math.max(8, Math.round((d.val / maxVal) * 100)) : 0;
      return `
        <div class="bar-col">
          <div class="bar-num">${d.val > 0 ? d.val : ''}</div>
          <div class="bar-track"><div class="bar-fill" style="height:${h}%"></div></div>
          <div class="bar-day">${d.label}</div>
        </div>
      `;
    }).join('');

    // Subject mastery bars
    const subjects = getAllSubjects();
    document.getElementById('st-subject-bars').innerHTML = subjects.map(sub => {
      const qs = getQuestionsForSubject(sub.id);
      let practiced = 0;
      let attempts = 0;
      let correct = 0;
      qs.forEach(q => {
        const r = state.records[q.id];
        if (r && r.attempts > 0) {
          practiced++;
          attempts += r.attempts;
          correct += r.correct;
        }
      });
      const pct = qs.length ? Math.round((practiced / qs.length) * 100) : 0;
      const acc = attempts ? Math.round((correct / attempts) * 100) : 0;
      return `
        <div style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:600;">
            <span>${escHtml(sub.icon || '📚')} ${escHtml(sub.name)}</span>
            <span style="color:var(--text-2);font-size:12px;">进度 ${practiced}/${qs.length} · 正确率 ${acc}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;background:${escHtml(sub.color || 'var(--primary)')}"></div>
          </div>
        </div>
      `;
    }).join('');

    // Monthly study calendar
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayDate = now.getDate();

    document.getElementById('st-cal-title').textContent = `${year}年${month + 1}月打卡日历`;
    let calHtml = ['日', '一', '二', '三', '四', '五', '六'].map(w => `<div class="cal-head">${w}</div>`).join('');
    for (let i = 0; i < firstDay; i++) calHtml += `<div class="cal-cell empty"></div>`;
    let studiedDays = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const studied = state.dailyStats[k] && state.dailyStats[k].total > 0;
      if (studied) studiedDays++;
      calHtml += `<div class="cal-cell ${studied ? 'studied' : ''} ${day === todayDate ? 'today' : ''}">${day}</div>`;
    }
    document.getElementById('st-cal-days').textContent = `本月已打卡 ${studiedDays} 天`;
    document.getElementById('st-calendar').innerHTML = calHtml;

    // Custom subjects management
    const customSubs = state.customSubjects || [];
    const customQs = state.customQuestions || [];
    const manageEl = document.getElementById('custom-subjects-manage');
    if (!customSubs.length && !customQs.length) {
      const biSubs = (window.DEFAULT_SUBJECTS || []).length;
      const biQs = (window.DEFAULT_QUESTIONS || []).length;
      manageEl.innerHTML = `<div style="font-size:12.5px;color:var(--text-2);text-align:center;padding-top:4px;">当前已内置 ${biSubs} 大学科共 ${biQs} 题，可随时导入 JSON/CSV 扩展你的专属题库</div>`;
    } else {
      let mHtml = `<div style="font-size:13px;font-weight:700;color:var(--text-2);margin-bottom:8px;">已导入/自建题目：共 ${customQs.length} 道</div>`;
      customSubs.forEach(s => {
        const cnt = customQs.filter(q => q.subjectId === s.id).length;
        mHtml += `
          <div class="setting-row" style="padding:8px 0;">
            <div>
              <div class="setting-title">${escHtml(s.icon)} ${escHtml(s.name)}</div>
              <div class="setting-sub">共 ${cnt} 道自定义题</div>
            </div>
            <button class="pill-btn danger" data-del-sub="${escHtml(s.id)}" style="font-size:12px;">删除学科</button>
          </div>
        `;
      });
      manageEl.innerHTML = mHtml;
      manageEl.querySelectorAll('[data-del-sub]').forEach(btn => {
        btn.addEventListener('click', () => {
          const sid = btn.dataset.delSub;
          const subObj = getSubjectById(sid);
          showConfirm('删除自定义学科', `确定删除「${subObj ? subObj.name : sid}」及其所有自定义题目吗？`, () => {
            state.customSubjects = state.customSubjects.filter(s => s.id !== sid);
            state.customQuestions = state.customQuestions.filter(q => q.subjectId !== sid);
            saveState();
            showToast('已删除自定义学科');
            renderStats();
            renderHome();
          }, '删除');
        });
      });
    }

    applySettings();
  }

  // ==================== 6. Import / Export / Add Question ====================
  function ensureSubjectByName(name) {
    const clean = (name || '').trim() || '自定义题库';
    const existing = getAllSubjects().find(s => s.name === clean || s.id === clean);
    if (existing) return existing.id;

    const id = 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const idx = state.customSubjects.length;
    state.customSubjects.push({
      id,
      name: clean,
      icon: CUSTOM_ICONS[idx % CUSTOM_ICONS.length],
      color: CUSTOM_COLORS[idx % CUSTOM_COLORS.length],
      desc: '用户导入 / 自建专属题库',
      builtin: false
    });
    return id;
  }

  function parseAnswerValue(ansRaw, type, optCount) {
    if (Array.isArray(ansRaw)) {
      return ansRaw.map(v => {
        if (typeof v === 'number') return v;
        const s = String(v).trim().toUpperCase();
        const li = LETTERS.indexOf(s);
        return li >= 0 ? li : Number(s);
      }).filter(n => !Number.isNaN(n) && n >= 0 && n < optCount).sort((a, b) => a - b);
    }
    const str = String(ansRaw == null ? '' : ansRaw).trim();
    if (!str) return [];
    if (type === 'judge') {
      const lower = str.toLowerCase();
      if (['对', '正确', 'true', 't', 'yes', 'y', '1', 'a', '√'].includes(lower)) return [0];
      if (['错', '错误', 'false', 'f', 'no', 'n', '0', 'b', '×'].includes(lower)) return [1];
    }
    const upper = str.toUpperCase();
    const indices = [];
    for (const ch of upper) {
      const li = LETTERS.indexOf(ch);
      if (li >= 0 && li < optCount && !indices.includes(li)) indices.push(li);
    }
    if (indices.length) return indices.sort((a, b) => a - b);
    const num = Number(str);
    if (!Number.isNaN(num) && num >= 0 && num < optCount) return [num];
    return [];
  }

  function parseCSVRows(text) {
    const clean = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell.trim());
          cell = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(cell.trim());
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(cell.trim());
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      rows.push(row);
    }
    return rows.filter(r => r.some(c => c.length > 0));
  }

  function normalizeType(rawType, ansLen) {
    const s = String(rawType || '').trim().toLowerCase();
    if (['judge', '判断', '判断题', 'tf', 'bool'].includes(s)) return 'judge';
    if (['multiple', 'multi', '多选', '多选题'].includes(s)) return 'multiple';
    if (['single', '单选', '单选题'].includes(s)) return 'single';
    return ansLen > 1 ? 'multiple' : 'single';
  }

  function importRawText(rawText) {
    const text = (rawText || '').replace(/^\uFEFF/, '').trim();
    if (!text) {
      showToast('内容为空，请先选择文件或粘贴题库');
      return;
    }

    let rawQuestions = [];
    let importedSubjectsMeta = [];

    if (text.startsWith('{') || text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          rawQuestions = parsed;
        } else if (parsed && Array.isArray(parsed.questions)) {
          rawQuestions = parsed.questions;
          if (Array.isArray(parsed.subjects)) importedSubjectsMeta = parsed.subjects;
        } else if (parsed && parsed.stem) {
          rawQuestions = [parsed];
        } else {
          throw new Error('JSON 需包含 questions 数组或为题目数组');
        }
      } catch (e) {
        showToast('JSON 解析失败：' + e.message);
        return;
      }
    } else {
      // Parse as CSV
      const rows = parseCSVRows(text);
      if (rows.length < 2) {
        showToast('CSV 至少需要包含表头行和 1 行题目');
        return;
      }
      const header = rows[0].map(h => h.toLowerCase());
      const findCol = (names, fallback) => {
        const idx = header.findIndex(h => names.some(n => h.includes(n)));
        return idx >= 0 ? idx : fallback;
      };
      const cSub = findCol(['学科', '科目', 'subject'], 0);
      const cType = findCol(['题型', 'type'], 1);
      const cStem = findCol(['题干', '题目', 'stem', 'question'], 2);
      const cA = findCol(['选项a', 'optiona', 'a'], 3);
      const cB = findCol(['选项b', 'optionb', 'b'], 4);
      const cC = findCol(['选项c', 'optionc', 'c'], 5);
      const cD = findCol(['选项d', 'optiond', 'd'], 6);
      const cAns = findCol(['答案', 'answer'], 7);
      const cExp = findCol(['解析', 'explain', 'explanation'], 8);
      const cTag = findCol(['标签', 'tag'], 9);

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const stem = r[cStem];
        if (!stem) continue;
        const opts = [r[cA], r[cB], r[cC], r[cD]].filter(x => x && x.length > 0);
        rawQuestions.push({
          subject: r[cSub] || '导入题库',
          type: r[cType] || 'single',
          stem,
          options: opts,
          answer: r[cAns] || '',
          explanation: r[cExp] || '',
          tag: r[cTag] || ''
        });
      }
    }

    // Create subjects from metadata first
    const subIdMap = {};
    importedSubjectsMeta.forEach(sm => {
      if (sm && sm.name) {
        const newId = ensureSubjectByName(sm.name);
        if (sm.id) subIdMap[sm.id] = newId;
      }
    });

    const existingKeys = new Set(getAllQuestions().map(q => q.subjectId + '::' + q.stem.trim()));
    let added = 0;
    let skipped = 0;

    rawQuestions.forEach((rq, idx) => {
      const stem = String(rq.stem || rq.question || '').trim();
      if (!stem) { skipped++; return; }

      let subId = rq.subjectId && subIdMap[rq.subjectId] ? subIdMap[rq.subjectId] : null;
      if (!subId && rq.subjectId && getSubjectById(rq.subjectId)) subId = rq.subjectId;
      if (!subId) subId = ensureSubjectByName(rq.subject || rq.subjectName || rq.subjectId || '导入题库');

      let type = normalizeType(rq.type, 1);
      let options = Array.isArray(rq.options) ? rq.options.map(o => String(o).trim()).filter(Boolean) : [];
      if (type === 'judge' && options.length < 2) {
        options = ['正确', '错误'];
      }
      if (options.length < 2) { skipped++; return; }

      const ans = parseAnswerValue(rq.answer, type, options.length);
      if (!ans.length) { skipped++; return; }
      type = normalizeType(rq.type, ans.length);

      const dedupeKey = subId + '::' + stem;
      if (existingKeys.has(dedupeKey)) { skipped++; return; }
      existingKeys.add(dedupeKey);

      state.customQuestions.push({
        id: 'cq_' + Date.now().toString(36) + '_' + idx + '_' + Math.random().toString(36).slice(2, 5),
        subjectId: subId,
        type,
        stem,
        options,
        answer: ans,
        explanation: String(rq.explanation || rq.explain || '').trim(),
        tag: String(rq.tag || '').trim(),
        difficulty: Number(rq.difficulty) || 2
      });
      added++;
    });

    saveState();
    closeModal('modal-import');
    document.getElementById('import-textarea').value = '';
    showToast(`成功导入 ${added} 道题${skipped > 0 ? `（跳过重复/无效 ${skipped} 道）` : ''}`);
    renderHome();
    if (currentTab === 'stats') renderStats();
  }

  function buildExportPayload() {
    const useCustomOnly = state.customQuestions.length > 0;
    const subjects = useCustomOnly ? state.customSubjects : getAllSubjects();
    const questions = useCustomOnly ? state.customQuestions : getAllQuestions();
    return JSON.stringify({
      app: '刷题宝 MultiQuiz',
      version: 1,
      exportedAt: new Date().toISOString(),
      subjects,
      questions
    }, null, 2);
  }

  function openAddQuestionModal() {
    const dl = document.getElementById('subject-datalist');
    dl.innerHTML = getAllSubjects().map(s => `<option value="${escHtml(s.name)}"></option>`).join('');
    if (selectedHomeSubject !== 'all') {
      const sub = getSubjectById(selectedHomeSubject);
      if (sub) document.getElementById('add-q-subject').value = sub.name;
    }
    openModal('modal-add-q');
  }

  // ==================== Native Android Callbacks ====================
  window.__onFilePicked = function (filename, content) {
    document.getElementById('import-textarea').value = content || '';
    showToast('已读取文件：' + filename);
    openModal('modal-import');
  };

  window.__onExportDone = function (msg) {
    showToast(msg || '文件保存成功');
  };

  window.__setSafeInsets = function (topPx, bottomPx) {
    document.documentElement.style.setProperty('--sat', `${Math.max(0, Number(topPx) || 0)}px`);
    document.documentElement.style.setProperty('--sab', `${Math.max(0, Number(bottomPx) || 0)}px`);
  };

  window.__onAndroidBack = function () {
    if (closeAllModals()) return 'handled';
    if (activeScreen === 'screen-exam-run') {
      showConfirm('退出模拟考试', '退出后本次未交卷的考试进度将不会保存，确定退出吗？', () => {
        clearInterval(examTimerInterval);
        examRun = null;
        switchTab('exam-hub');
      }, '退出考试');
      return 'handled';
    }
    if (activeScreen === 'screen-practice' || activeScreen === 'screen-exam-result') {
      clearTimeout(autoNextTimer);
      switchTab(currentTab);
      return 'handled';
    }
    if (currentTab !== 'home') {
      switchTab('home');
      return 'handled';
    }
    return 'exit';
  };

  // ==================== Event Wiring ====================
  function bindEvents() {
    // Bottom nav
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        Bridge.haptic();
        switchTab(btn.dataset.tab);
      });
    });

    // Home top buttons
    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      state.settings.dark = !state.settings.dark;
      saveState();
      applySettings();
    });
    document.getElementById('btn-quick-import').addEventListener('click', () => openModal('modal-import'));
    document.getElementById('btn-home-add-q').addEventListener('click', () => openAddQuestionModal());

    // Home modes
    document.getElementById('btn-mode-seq').addEventListener('click', () => {
      const sub = getSubjectById(selectedHomeSubject);
      startPractice({
        mode: 'seq',
        subjectId: selectedHomeSubject,
        startIndex: state.seqProgress[selectedHomeSubject] || 0,
        title: '顺序刷题',
        subTitle: sub ? sub.name : '全部学科'
      });
    });
    document.getElementById('btn-mode-random').addEventListener('click', () => {
      const sub = getSubjectById(selectedHomeSubject);
      startPractice({
        mode: 'random',
        subjectId: selectedHomeSubject,
        title: '随机刷题',
        subTitle: sub ? sub.name : '全部学科'
      });
    });
    document.getElementById('btn-mode-mem').addEventListener('click', () => {
      const sub = getSubjectById(selectedHomeSubject);
      startPractice({
        mode: 'mem',
        subjectId: selectedHomeSubject,
        title: '背题模式',
        subTitle: sub ? sub.name : '全部学科'
      });
    });
    document.getElementById('btn-mode-exam').addEventListener('click', () => {
      examCfg.subjectId = selectedHomeSubject;
      switchTab('exam-hub');
    });

    // Practice controls
    document.getElementById('btn-practice-back').addEventListener('click', () => {
      clearTimeout(autoNextTimer);
      switchTab(currentTab);
    });
    document.getElementById('btn-toggle-mem').addEventListener('click', () => {
      if (!practice) return;
      practice.memorize = !practice.memorize;
      renderPracticeQuestion();
    });
    document.getElementById('btn-practice-fav').addEventListener('click', () => {
      if (!practice) return;
      const q = practice.questions[practice.index];
      const idx = state.favorites.indexOf(q.id);
      if (idx >= 0) {
        state.favorites.splice(idx, 1);
        showToast('已取消收藏');
      } else {
        state.favorites.push(q.id);
        showToast('已加入收藏夹 ⭐');
      }
      saveState();
      renderPracticeQuestion();
    });
    document.getElementById('btn-practice-sheet').addEventListener('click', openPracticeAnswerSheet);
    document.getElementById('btn-p-counter').addEventListener('click', openPracticeAnswerSheet);
    document.getElementById('btn-p-prev').addEventListener('click', () => {
      if (!practice || practice.index <= 0) return;
      clearTimeout(autoNextTimer);
      practice.index--;
      practice.pendingMulti = [];
      renderPracticeQuestion();
    });
    document.getElementById('btn-p-next').addEventListener('click', () => {
      if (!practice) return;
      clearTimeout(autoNextTimer);
      if (practice.index < practice.questions.length - 1) {
        practice.index++;
        practice.pendingMulti = [];
        renderPracticeQuestion();
      } else {
        const answered = Object.values(practice.sessionAnswers).filter(s => s.submitted);
        const ok = answered.filter(s => s.isCorrect).length;
        showToast(answered.length ? `本轮完成！答对 ${ok}/${answered.length} 题` : '本轮浏览完成！');
        switchTab(currentTab);
      }
    });

    // Swipe gestures in Practice
    let touchX = 0, touchY = 0;
    const pBody = document.getElementById('practice-body');
    pBody.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
      }
    }, { passive: true });
    pBody.addEventListener('touchend', e => {
      if (!practice || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx < 0 && practice.index < practice.questions.length - 1) {
          practice.index++;
          practice.pendingMulti = [];
          renderPracticeQuestion();
        } else if (dx > 0 && practice.index > 0) {
          practice.index--;
          practice.pendingMulti = [];
          renderPracticeQuestion();
        }
      }
    }, { passive: true });

    // Exam hub controls
    document.getElementById('exam-subject-select').addEventListener('change', e => {
      examCfg.subjectId = e.target.value;
      renderExamHub();
    });
    const wireSeg = (containerId, key, castNum) => {
      document.getElementById(containerId).querySelectorAll('.seg-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          document.getElementById(containerId).querySelectorAll('.seg-opt').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          examCfg[key] = castNum ? Number(btn.dataset.val) : btn.dataset.val;
          renderExamHub();
        });
      });
    };
    wireSeg('exam-count-opts', 'count', true);
    wireSeg('exam-time-opts', 'minutes', true);
    wireSeg('exam-type-opts', 'type', false);
    document.getElementById('btn-start-exam').addEventListener('click', startMockExam);

    // Exam run controls
    document.getElementById('btn-exam-exit').addEventListener('click', () => {
      showConfirm('退出模拟考试', '退出后本次未交卷的考试进度将不会保存，确定退出吗？', () => {
        clearInterval(examTimerInterval);
        examRun = null;
        switchTab('exam-hub');
      }, '退出考试');
    });
    document.getElementById('btn-exam-flag').addEventListener('click', () => {
      if (!examRun) return;
      const q = examRun.questions[examRun.index];
      if (examRun.flags[q.id]) delete examRun.flags[q.id];
      else examRun.flags[q.id] = true;
      renderExamQuestion();
    });
    document.getElementById('btn-exam-submit').addEventListener('click', promptSubmitExam);
    document.getElementById('btn-e-counter').addEventListener('click', openExamAnswerSheet);
    document.getElementById('btn-e-prev').addEventListener('click', () => {
      if (!examRun || examRun.index <= 0) return;
      examRun.index--;
      renderExamQuestion();
    });
    document.getElementById('btn-e-next').addEventListener('click', () => {
      if (!examRun) return;
      if (examRun.index < examRun.questions.length - 1) {
        examRun.index++;
        renderExamQuestion();
      } else {
        promptSubmitExam();
      }
    });
    document.getElementById('btn-result-back').addEventListener('click', () => switchTab('exam-hub'));

    // Review controls
    document.querySelectorAll('[data-review-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        reviewTab = btn.dataset.reviewTab;
        renderReview();
      });
    });
    document.getElementById('review-search-input').addEventListener('input', e => {
      reviewSearch = e.target.value;
      renderReview();
    });
    document.getElementById('btn-review-practice-all').addEventListener('click', () => {
      const list = getFilteredReviewQuestions();
      if (!list.length) {
        showToast(reviewTab === 'wrong' ? '当前没有错题可练习' : '当前没有收藏题可练习');
        return;
      }
      startPractice({
        mode: reviewTab === 'wrong' ? 'wrong' : 'fav',
        subjectId: reviewSubjectFilter,
        questions: list,
        title: reviewTab === 'wrong' ? '错题专项重练' : '收藏夹专项练',
        subTitle: reviewSubjectFilter === 'all' ? '全部学科' : (getSubjectById(reviewSubjectFilter)?.name || '')
      });
    });
    document.getElementById('btn-clear-wrong').addEventListener('click', () => {
      showConfirm('清空错题本', '确定清空全部错题记录吗？此操作不可撤销。', () => {
        state.wrongMap = {};
        saveState();
        updateNavBadges();
        renderReview();
        showToast('已清空错题本');
      }, '清空');
    });

    // Stats & bank management
    document.getElementById('btn-open-import').addEventListener('click', () => openModal('modal-import'));
    document.getElementById('btn-open-add-q').addEventListener('click', openAddQuestionModal);
    document.getElementById('btn-share-bank').addEventListener('click', () => {
      const fname = `刷题宝题库_${todayKey(0)}.json`;
      Bridge.shareFile(fname, buildExportPayload(), '分享刷题宝题库给朋友');
    });
    document.getElementById('btn-export-bank').addEventListener('click', () => {
      const fname = `刷题宝备份_${todayKey(0)}.json`;
      Bridge.exportFile(fname, buildExportPayload());
    });

    // Settings toggles
    const wireToggle = (id, key) => {
      document.getElementById(id).addEventListener('click', () => {
        state.settings[key] = !state.settings[key];
        saveState();
        applySettings();
      });
    };
    wireToggle('set-dark', 'dark');
    wireToggle('set-autonext', 'autoNext');
    wireToggle('set-autoremove', 'autoRemoveWrong');
    wireToggle('set-largefont', 'largeFont');
    document.getElementById('set-dailygoal').addEventListener('change', e => {
      state.settings.dailyGoal = Number(e.target.value) || 20;
      saveState();
      showToast(`每日目标已设为 ${state.settings.dailyGoal} 题`);
    });
    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      showConfirm('重置学习进度', '将清空所有刷题记录、错题本、打卡数据和模考历史（不会删除你导入的自定义题库）。确定继续吗？', () => {
        state.records = {};
        state.wrongMap = {};
        state.seqProgress = {};
        state.dailyStats = {};
        state.examHistory = [];
        saveState();
        updateNavBadges();
        renderStats();
        showToast('已重置刷题进度与统计');
      }, '确认重置');
    });

    // Import modal
    document.getElementById('btn-pick-file').addEventListener('click', () => Bridge.pickFile());
    document.getElementById('browser-file-input').addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => window.__onFilePicked(file.name, String(reader.result || ''));
      reader.readAsText(file, 'utf-8');
    });
    document.getElementById('btn-fill-sample').addEventListener('click', () => {
      document.getElementById('import-textarea').value =
`学科,题型,题干,选项A,选项B,选项C,选项D,答案,解析,标签
线性代数,single,若 n 阶方阵 A 可逆，则其行列式 |A| 满足？,|A| = 0,|A| ≠ 0,|A| = 1,|A| > 0,B,n 阶矩阵可逆的充分必要条件是行列式 |A| ≠ 0（满秩）。,矩阵与行列式
线性代数,multiple,以下哪些条件与“n 阶方阵 A 可逆”等价？,A 的秩 r(A) = n,齐次方程组 Ax = 0 只有零解,A 的特征值全不为 0,A 是对称矩阵,ABC,可逆 ⇔ 满秩 ⇔ |A|≠0 ⇔ Ax=0仅有零解 ⇔ 特征值全非零；对称矩阵不一定可逆。,可逆等价条件
线性代数,judge,两个同阶可逆矩阵 A 和 B 的乘积满足 (AB)⁻¹ = B⁻¹A⁻¹。,正确,错误,,,A,矩阵乘积的逆等于各矩阵逆的反序乘积。,矩阵运算`;
      showToast('已填入线性代数 CSV 示例，点击下方按钮即可导入');
    });
    document.getElementById('btn-parse-import').addEventListener('click', () => {
      importRawText(document.getElementById('import-textarea').value);
    });

    // Add Question modal
    let addQType = 'single';
    document.getElementById('add-q-type-opts').querySelectorAll('.seg-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('add-q-type-opts').querySelectorAll('.seg-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        addQType = btn.dataset.val;
        const isJudge = addQType === 'judge';
        document.getElementById('add-q-options-wrap').style.display = isJudge ? 'none' : 'block';
        document.getElementById('add-q-ans-label').textContent = isJudge
          ? '正确答案（填 正确 或 错误）'
          : addQType === 'multiple'
            ? '正确答案（多选直接连写字母，如 ABC）'
            : '正确答案（填字母，如 A）';
      });
    });
    document.getElementById('btn-save-add-q').addEventListener('click', () => {
      const subName = document.getElementById('add-q-subject').value.trim() || '自定义题库';
      const stem = document.getElementById('add-q-stem').value.trim();
      const ansRaw = document.getElementById('add-q-answer').value.trim();
      const explain = document.getElementById('add-q-explain').value.trim();
      const tag = document.getElementById('add-q-tag').value.trim();

      if (!stem) { showToast('请输入题干内容'); return; }
      const options = addQType === 'judge'
        ? ['正确', '错误']
        : [0, 1, 2, 3].map(i => document.getElementById('add-q-opt' + i).value.trim()).filter(Boolean);
      if (options.length < 2) { showToast('请至少填写 2 个选项'); return; }

      const ans = parseAnswerValue(ansRaw, addQType, options.length);
      if (!ans.length) { showToast('答案格式不正确，请检查'); return; }

      const subId = ensureSubjectByName(subName);
      state.customQuestions.push({
        id: 'mq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
        subjectId: subId,
        type: addQType,
        stem,
        options,
        answer: ans,
        explanation: explain,
        tag,
        difficulty: 2
      });
      saveState();

      // Clear form
      document.getElementById('add-q-stem').value = '';
      [0, 1, 2, 3].forEach(i => document.getElementById('add-q-opt' + i).value = '');
      document.getElementById('add-q-answer').value = '';
      document.getElementById('add-q-explain').value = '';
      document.getElementById('add-q-tag').value = '';

      closeModal('modal-add-q');
      showToast(`已添加到「${subName}」题库！`);
      renderHome();
      if (currentTab === 'stats') renderStats();
    });

    // Modals close & confirm
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(bg => {
      bg.addEventListener('click', e => {
        if (e.target === bg) bg.classList.remove('open');
      });
    });
    document.getElementById('btn-confirm-cancel').addEventListener('click', () => closeModal('modal-confirm'));
    document.getElementById('btn-confirm-ok').addEventListener('click', () => {
      closeModal('modal-confirm');
      if (typeof confirmCallback === 'function') {
        const cb = confirmCallback;
        confirmCallback = null;
        cb();
      }
    });
  }

  // ==================== Boot ====================
  initState();
  applySettings();
  bindEvents();
  renderHome();
})();
