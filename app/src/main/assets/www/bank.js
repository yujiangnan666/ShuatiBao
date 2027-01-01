(function () {
  'use strict';

  const Core = window.QuizCore;
  if (!Core) return;

  const {
    LETTERS,
    Bridge,
    getState,
    saveState,
    escHtml,
    renderStem,
    todayKey,
    formatAnswerLetters,
    typeLabel,
    getAllSubjects,
    getAllQuestions,
    getQuestionById,
    getSubjectById,
    getQuestionsForSubject,
    ensureSubjectByName,
    parseAnswerValue,
    parseCSVRows,
    normalizeType,
    buildExportPayload,
    showToast,
    showConfirm,
    openModal,
    closeModal,
    renderHome,
    renderReview,
    renderStats,
    updateNavBadges,
    startPractice
  } = Core;

  const MATH_GROUPS = {
    calc: ['lim', '∫', '∑', '∞', '→', '∂', '√', 'π', '±', '≤', '≥', '≠', '≈', '·', 'eˣ', 'ln', 'sin', 'cos', 'dx'],
    dm: ['¬', '∧', '∨', '→', '↔', '⇔', '⇒', '∀', '∃', '∈', '∉', '⊆', '∪', '∩', '∅', '≡', '⌊⌋', '⌈⌉', '×'],
    common: ['²', '³', 'ⁿ', '⁻¹', '₀', '₁', '₂', 'α', 'β', 'γ', 'θ', 'λ', 'ξ', 'Δ', 'Ω', '（  ）', '°']
  };

  const SUBJECT_EMOJIS = ['∫', '🔢', '📐', '📊', '💻', '📘', '⚗️', '⚛️', '🧬', '📚', '📝', '🎯', '🧠', '⚡', '🎓', '🌟'];
  const SUBJECT_COLORS = ['#4F46E5', '#7C3AED', '#0284C7', '#059669', '#D97706', '#EC4899', '#EA580C', '#0D9488'];

  // ==================== Bank Manager State ====================
  let bankTab = 'questions'; // 'questions' | 'subjects'
  let bankSubjectFilter = 'all';
  let bankTypeFilter = 'all'; // 'all' | 'single' | 'multiple' | 'judge' | 'custom'
  let bankSearch = '';

  // ==================== Editor State ====================
  let editorMode = 'create'; // 'create' | 'edit'
  let editingQuestionId = null;
  let editingIsBuiltin = false;
  let editorType = 'single';
  let editorOptions = ['', '', '', ''];
  let editorAnswers = []; // array of 0-based indices
  let editorSessionCount = 0;
  let activeMathCat = 'calc';
  let lastFocusedEl = null;

  // ==================== Import Preview State ====================
  let importPreviewItems = []; // [{ subjectName, type, stem, options, answer, explanation, tag, difficulty, selected }]
  let importWarnings = [];

  // ==================== Subject Modal State ====================
  let editingSubjectId = null;
  let pickedSubEmoji = '📚';
  let pickedSubColor = '#4F46E5';

  // ==================== AI Prompt State ====================
  let aiPromptScene = 'photo';

  // ==================== 1. Smart Plain-Text / JSON / CSV Parser ====================
  function stripMarkdownWrapper(text) {
    let s = String(text || '').replace(/^\uFEFF/, '').trim();
    // Unwrap single fenced code block if AI wrapped output in ```...```
    const fenceMatch = s.match(/^```[a-zA-Z]*\s*\n([\s\S]*?)\n```\s*$/);
    if (fenceMatch) s = fenceMatch[1].trim();
    return s;
  }

  function cleanLinePrefix(line) {
    return line
      .replace(/^\s*#{1,6}\s*/, '')
      .replace(/^\s*>\s*/, '')
      .replace(/\*\*/g, '')
      .trim();
  }

  function extractInlineOptions(line) {
    // Supports "A. xxx  B. xxx  C. xxx  D. xxx" or "(A) xxx (B) xxx" on one line
    const normalized = line.replace(/（([A-Fa-f])）/g, '($1)');
    const regex = /(?:^|\s+)(?:\(([A-Fa-f])\)|([A-Fa-f])[\.\、\):：])\s*/g;
    const matches = [];
    let m;
    while ((m = regex.exec(normalized)) !== null) {
      const letter = (m[1] || m[2]).toUpperCase();
      matches.push({ letter, index: m.index, end: regex.lastIndex });
    }
    if (!matches.length) return null;
    // Must start at index 0 (after trim) to be treated as an option line
    if (matches[0].index !== 0) return null;

    const results = [];
    for (let i = 0; i < matches.length; i++) {
      const start = matches[i].end;
      const end = i + 1 < matches.length ? matches[i + 1].index : normalized.length;
      const content = normalized.slice(start, end).trim();
      results.push({ letter: matches[i].letter, text: content });
    }
    return results;
  }

  function extractInlineTypeFromStem(stem) {
    let typeHint = '';
    let cleaned = stem;
    const m = cleaned.match(/^[[\[【\(（]\s*(单选题?|多选题?|判断题?)\s*[\]】\)）]\s*/);
    if (m) {
      typeHint = m[1];
      cleaned = cleaned.slice(m[0].length).trim();
    } else {
      const m2 = cleaned.match(/\s*[[\[【\(（]\s*(单选题?|多选题?|判断题?)\s*[\]】\)）]$/);
      if (m2) {
        typeHint = m2[1];
        cleaned = cleaned.slice(0, m2.index).trim();
      }
    }
    return { stem: cleaned, typeHint };
  }

  function extractInlineAnswerFromStem(stem) {
    // Matches e.g. （ B ）, (AC), （正确）, (√), （×）
    const m = stem.match(/[（(]\s*([A-Fa-f]{1,6}|正确|错误|对|错|√|×|T|F)\s*[）)]/);
    if (!m) return { stem, inlineAns: '' };
    const replaced = stem.slice(0, m.index) + '（  ）' + stem.slice(m.index + m[0].length);
    return { stem: replaced.trim(), inlineAns: m[1].trim() };
  }

  function parseSmartPlainText(rawText, defaultSubjectName) {
    const text = stripMarkdownWrapper(rawText);
    const lines = text.split(/\r?\n/);
    const blocks = [];
    let currentSubject = (defaultSubjectName || '').trim() || '自定义题库';
    let cur = null;
    let mode = 'idle'; // 'stem' | 'opt' | 'explain'
    let sawBlank = false;

    function flushCurrent() {
      if (cur && cur.stem.trim()) {
        blocks.push(cur);
      }
      cur = null;
      mode = 'idle';
    }

    function startNewQuestion(stemText, typeHint) {
      flushCurrent();
      const tInfo = extractInlineTypeFromStem(stemText);
      cur = {
        subjectName: currentSubject,
        typeHint: typeHint || tInfo.typeHint || '',
        stem: tInfo.stem,
        options: [],
        answerRaw: '',
        explanation: '',
        tag: ''
      };
      mode = 'stem';
      sawBlank = false;
    }

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const line = cleanLinePrefix(rawLine);

      if (!line) {
        sawBlank = true;
        continue;
      }

      // Subject directive line
      const subMatch = line.match(/^(?:学科|科目|分类)\s*[:：]\s*(.+)$/);
      if (subMatch) {
        currentSubject = subMatch[1].trim();
        sawBlank = true;
        continue;
      }

      // Answer line (possibly with inline explanation: "答案：B 解析：...")
      const ansMatch = line.match(/^(?:【\s*(?:参考答案|正确答案|标准答案|答案)\s*】|(?:参考答案|正确答案|标准答案|答案|Answer|Ans)\s*[:：])\s*(.*)$/i);
      if (ansMatch && cur) {
        let rest = ansMatch[1].trim();
        const inlineExp = rest.match(/\s+(?:【\s*(?:答案解析|详细解析|解析|详解)\s*】|(?:答案解析|详细解析|解析|详解)\s*[:：])\s*(.+)$/);
        if (inlineExp) {
          cur.explanation = (cur.explanation ? cur.explanation + '\n' : '') + inlineExp[1].trim();
          rest = rest.slice(0, inlineExp.index).trim();
        }
        cur.answerRaw = rest;
        mode = 'explain';
        sawBlank = false;
        continue;
      }

      // Explanation line
      const expMatch = line.match(/^(?:【\s*(?:答案解析|试题解析|详细解析|解析|详解|分析|提示)\s*】|(?:答案解析|试题解析|详细解析|解析|详解|分析|提示|Explanation)\s*[:：])\s*(.*)$/i);
      if (expMatch && cur) {
        const expText = expMatch[1].trim();
        if (expText) {
          cur.explanation = cur.explanation ? cur.explanation + '\n' + expText : expText;
        }
        mode = 'explain';
        sawBlank = false;
        continue;
      }

      // Tag line
      const tagMatch = line.match(/^(?:【\s*(?:标签|考点|知识点)\s*】|(?:标签|考点|知识点|Tag)\s*[:：])\s*(.+)$/i);
      if (tagMatch && cur) {
        cur.tag = tagMatch[1].trim();
        sawBlank = false;
        continue;
      }

      // Option line(s)
      const optParsed = extractInlineOptions(line);
      if (optParsed && cur) {
        optParsed.forEach(op => {
          const targetIdx = LETTERS.indexOf(op.letter);
          if (targetIdx >= 0) {
            while (cur.options.length < targetIdx) cur.options.push('');
            cur.options[targetIdx] = op.text;
          } else {
            cur.options.push(op.text);
          }
        });
        mode = 'opt';
        sawBlank = false;
        continue;
      }

      // Explicit question header (e.g. "1. ...", "1、...", "（1）...", "第1题...", "[单选]...")
      const qStartMatch = line.match(/^(?:第\s*\d+\s*题\s*[\.\、:：]?\s*|Q\d+\s*[\.\、\):：]\s*|\d+\s*[\.\、\)]\s*|[（(]\d+[）)]\s*)/i);
      const typeOnlyStart = line.match(/^[[\[【\(（]\s*(单选题?|多选题?|判断题?)\s*[\]】\)）]\s*(.+)$/);

      if (qStartMatch) {
        const body = line.slice(qStartMatch[0].length).trim();
        if (!cur || cur.options.length > 0 || cur.answerRaw || sawBlank) {
          startNewQuestion(body, '');
          continue;
        }
      } else if (typeOnlyStart) {
        if (!cur || cur.options.length > 0 || cur.answerRaw || sawBlank) {
          startNewQuestion(typeOnlyStart[2].trim(), typeOnlyStart[1]);
          continue;
        }
      }

      // Blank line after answer/explanation starts a new question even without numbering
      if (!cur || (sawBlank && (cur.answerRaw || cur.explanation))) {
        startNewQuestion(line, '');
        continue;
      }

      // Continuation of current section
      if (mode === 'explain') {
        cur.explanation = cur.explanation ? cur.explanation + '\n' + line : line;
      } else if (mode === 'opt' && cur.options.length > 0 && !cur.answerRaw) {
        cur.options[cur.options.length - 1] += ' ' + line;
      } else {
        cur.stem = cur.stem ? cur.stem + '\n' + line : line;
      }
      sawBlank = false;
    }

    flushCurrent();

    // Finalize and validate blocks
    const parsed = [];
    const warnings = [];

    blocks.forEach((b, idx) => {
      let stem = b.stem.trim();
      let ansRaw = b.answerRaw.trim();

      if (!ansRaw) {
        const inlineRes = extractInlineAnswerFromStem(stem);
        if (inlineRes.inlineAns) {
          stem = inlineRes.stem;
          ansRaw = inlineRes.inlineAns;
        }
      }

      let options = b.options.map(o => String(o || '').trim()).filter(Boolean);
      const ansLower = ansRaw.toLowerCase();
      const looksLikeJudgeAns = ['对', '正确', '错', '错误', 'true', 'false', '√', '×', '✓', '✕', 't', 'f'].includes(ansLower);
      let type = normalizeType(b.typeHint, 1);
      if (looksLikeJudgeAns && options.length === 0) {
        type = 'judge';
        options = ['正确', '错误'];
      } else if (type === 'judge' && options.length < 2) {
        options = ['正确', '错误'];
      }

      if (options.length < 2) {
        warnings.push(`第 ${idx + 1} 段「${stem.slice(0, 18)}…」缺少选项（需至少 2 个选项或标注判断题答案）`);
        return;
      }

      const ans = parseAnswerValue(ansRaw, type, options.length);
      if (!ans.length) {
        warnings.push(`第 ${idx + 1} 题「${stem.slice(0, 18)}…」未识别到有效答案（请写“答案：B”或“答案：正确”）`);
        return;
      }

      type = normalizeType(b.typeHint || (type === 'judge' ? 'judge' : ''), ans.length);

      parsed.push({
        subjectName: b.subjectName,
        type,
        stem,
        options,
        answer: ans,
        explanation: b.explanation.trim(),
        tag: b.tag.trim(),
        difficulty: 2,
        selected: true
      });
    });

    return { parsed, warnings };
  }

  function parseAnyBatchInput(rawText, defaultSubjectName) {
    const text = stripMarkdownWrapper(rawText);
    const defSub = (defaultSubjectName || '').trim() || '自定义题库';
    if (!text) return { parsed: [], warnings: ['输入内容为空'] };

    // 1. JSON detection
    if (text.startsWith('{') || text.startsWith('[')) {
      try {
        const obj = JSON.parse(text);
        let rawQs = [];
        const subNameById = {};
        if (Array.isArray(obj)) {
          rawQs = obj;
        } else if (obj && Array.isArray(obj.questions)) {
          rawQs = obj.questions;
          if (Array.isArray(obj.subjects)) {
            obj.subjects.forEach(s => { if (s && s.id && s.name) subNameById[s.id] = s.name; });
          }
        } else if (obj && obj.stem) {
          rawQs = [obj];
        } else {
          return { parsed: [], warnings: ['JSON 格式需为题目数组或包含 questions 字段'] };
        }

        const parsed = [];
        const warnings = [];
        rawQs.forEach((rq, idx) => {
          const stem = String(rq.stem || rq.question || '').trim();
          if (!stem) { warnings.push(`JSON 第 ${idx + 1} 项缺少题干`); return; }
          let type = normalizeType(rq.type, 1);
          let options = Array.isArray(rq.options) ? rq.options.map(o => String(o).trim()).filter(Boolean) : [];
          if (type === 'judge' && options.length < 2) options = ['正确', '错误'];
          if (options.length < 2) { warnings.push(`JSON 第 ${idx + 1} 题缺少有效选项`); return; }
          const ans = parseAnswerValue(rq.answer, type, options.length);
          if (!ans.length) { warnings.push(`JSON 第 ${idx + 1} 题缺少有效答案`); return; }
          type = normalizeType(rq.type, ans.length);

          let subName = rq.subject || rq.subjectName || (rq.subjectId && subNameById[rq.subjectId]) || '';
          if (!subName && rq.subjectId) {
            const existSub = getSubjectById(rq.subjectId);
            if (existSub) subName = existSub.name;
          }
          parsed.push({
            subjectName: subName || defSub,
            type,
            stem,
            options,
            answer: ans,
            explanation: String(rq.explanation || rq.explain || '').trim(),
            tag: String(rq.tag || '').trim(),
            difficulty: Number(rq.difficulty) || 2,
            selected: true
          });
        });
        return { parsed, warnings };
      } catch (e) {
        return { parsed: [], warnings: ['JSON 语法有误：' + e.message] };
      }
    }

    // 2. CSV detection (first line has >= 4 commas and looks like header)
    const firstLine = text.split(/\r?\n/)[0] || '';
    const commaCount = (firstLine.match(/,/g) || []).length;
    if (commaCount >= 4 && /(题干|题目|选项|答案|stem|question|answer)/i.test(firstLine)) {
      const rows = parseCSVRows(text);
      if (rows.length < 2) return { parsed: [], warnings: ['CSV 至少需要表头行和 1 行题目'] };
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

      const parsed = [];
      const warnings = [];
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const stem = (r[cStem] || '').trim();
        if (!stem) continue;
        let type = normalizeType(r[cType], 1);
        let opts = [r[cA], r[cB], r[cC], r[cD]].filter(x => x && x.trim().length > 0).map(x => x.trim());
        if (type === 'judge' && opts.length < 2) opts = ['正确', '错误'];
        if (opts.length < 2) { warnings.push(`CSV 第 ${i + 1} 行缺少选项`); continue; }
        const ans = parseAnswerValue(r[cAns], type, opts.length);
        if (!ans.length) { warnings.push(`CSV 第 ${i + 1} 行答案无法识别`); continue; }
        type = normalizeType(r[cType], ans.length);
        parsed.push({
          subjectName: (r[cSub] || '').trim() || defSub,
          type,
          stem,
          options: opts,
          answer: ans,
          explanation: (r[cExp] || '').trim(),
          tag: (r[cTag] || '').trim(),
          difficulty: 2,
          selected: true
        });
      }
      return { parsed, warnings };
    }

    // 3. Smart Plain Text Parser
    return parseSmartPlainText(text, defSub);
  }

  // ==================== 2. Render Bank Manager Screen ====================
  function renderBank() {
    const subjects = getAllSubjects();
    const allQs = getAllQuestions();
    const customCount = (getState().customQuestions || []).length;
    document.getElementById('bank-summary-sub').textContent =
      `共 ${subjects.length} 学科 · ${allQs.length} 道题（自建/导入 ${customCount} 题）`;

    document.getElementById('tab-bank-qs').classList.toggle('active', bankTab === 'questions');
    document.getElementById('tab-bank-subs').classList.toggle('active', bankTab === 'subjects');
    document.getElementById('bank-view-questions').style.display = bankTab === 'questions' ? 'block' : 'none';
    document.getElementById('bank-view-subjects').style.display = bankTab === 'subjects' ? 'block' : 'none';

    if (bankTab === 'questions') renderBankQuestions();
    else renderBankSubjects();
  }

  function renderBankQuestions() {
    const subjects = getAllSubjects();
    if (bankSubjectFilter !== 'all' && !subjects.some(s => s.id === bankSubjectFilter)) {
      bankSubjectFilter = 'all';
    }

    let chipsHtml = `<button class="chip ${bankSubjectFilter === 'all' ? 'active' : ''}" data-bsub="all">全部学科</button>`;
    subjects.forEach(s => {
      chipsHtml += `<button class="chip ${bankSubjectFilter === s.id ? 'active' : ''}" data-bsub="${escHtml(s.id)}">${escHtml(s.icon || '')} ${escHtml(s.name)}</button>`;
    });
    const chipsEl = document.getElementById('bank-subject-chips');
    chipsEl.innerHTML = chipsHtml;
    chipsEl.querySelectorAll('[data-bsub]').forEach(btn => {
      btn.addEventListener('click', () => {
        bankSubjectFilter = btn.dataset.bsub;
        renderBankQuestions();
      });
    });

    document.querySelectorAll('#bank-type-pills [data-btype]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.btype === bankTypeFilter);
    });

    let list = getAllQuestions();
    if (bankSubjectFilter !== 'all') list = list.filter(q => q.subjectId === bankSubjectFilter);
    if (bankTypeFilter === 'custom') list = list.filter(q => !q.builtin);
    else if (bankTypeFilter !== 'all') list = list.filter(q => q.type === bankTypeFilter);

    const kw = bankSearch.trim().toLowerCase();
    if (kw) {
      list = list.filter(q =>
        q.stem.toLowerCase().includes(kw) ||
        (q.explanation || '').toLowerCase().includes(kw) ||
        (q.tag || '').toLowerCase().includes(kw) ||
        q.options.some(o => o.toLowerCase().includes(kw))
      );
    }

    // Show newly added custom questions at the top for immediate feedback
    list = list.slice().reverse();
    document.getElementById('bank-q-count').textContent = `共 ${list.length} 题`;

    const listEl = document.getElementById('bank-question-list');
    if (!list.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">📭</div>
          <div>没有匹配的题目，点击上方「批量粘贴」或「手动录题」快速添加</div>
        </div>
      `;
      return;
    }

    const editedBuiltins = getState().editedBuiltins || {};
    listEl.innerHTML = list.map((q, idx) => {
      const sub = getSubjectById(q.subjectId);
      const isEditedBuiltin = q.builtin && !!editedBuiltins[q.id];
      return `
        <div class="q-list-item">
          <div class="q-meta" style="margin-bottom:4px;">
            <span class="badge badge-type">${typeLabel(q.type)}</span>
            ${sub ? `<span class="badge badge-tag">${escHtml(sub.icon || '')} ${escHtml(sub.name)}</span>` : ''}
            ${q.tag ? `<span class="badge badge-tag"># ${escHtml(q.tag)}</span>` : ''}
            ${!q.builtin ? `<span class="badge" style="background:var(--success-bg);color:var(--success);">自建</span>` : (isEditedBuiltin ? `<span class="badge badge-diff">已编辑</span>` : '')}
          </div>
          <div class="q-list-stem">${renderStem(q.stem)}</div>
          <div style="font-size:12.5px;color:var(--success);font-weight:700;margin-bottom:8px;">
            答案：${formatAnswerLetters(q, q.answer)}
          </div>
          <div class="q-list-actions" style="flex-wrap:wrap;gap:6px;">
            <div style="display:flex;gap:6px;">
              <button class="pill-btn primary" data-edit-q="${escHtml(q.id)}" style="font-size:12px;">✏️ 编辑</button>
              <button class="pill-btn" data-clone-q="${escHtml(q.id)}" style="font-size:12px;">复制改题</button>
              <button class="pill-btn" data-try-q="${idx}" style="font-size:12px;">试刷</button>
            </div>
            <button class="pill-btn danger" data-del-q="${escHtml(q.id)}" style="font-size:12px;">删除</button>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-edit-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = getQuestionById(btn.dataset.editQ);
        if (q) openEditorModal({ mode: 'edit', question: q });
      });
    });

    listEl.querySelectorAll('[data-clone-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = getQuestionById(btn.dataset.cloneQ);
        if (q) openEditorModal({ mode: 'clone', question: q });
      });
    });

    listEl.querySelectorAll('[data-try-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.tryQ);
        startPractice({
          mode: 'seq',
          subjectId: bankSubjectFilter,
          questions: list,
          startIndex: idx,
          title: '题库预览刷题',
          subTitle: bankSubjectFilter === 'all' ? '全部学科' : (getSubjectById(bankSubjectFilter)?.name || '')
        });
      });
    });

    listEl.querySelectorAll('[data-del-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = getQuestionById(btn.dataset.delQ);
        if (!q) return;
        showConfirm('删除题目', `确定删除这道题目吗？\n“${q.stem.slice(0, 42)}${q.stem.length > 42 ? '…' : ''}”`, () => {
          const st = getState();
          if (q.builtin) {
            if (!st.deletedBuiltinIds.includes(q.id)) st.deletedBuiltinIds.push(q.id);
            delete st.editedBuiltins[q.id];
          } else {
            st.customQuestions = st.customQuestions.filter(item => item.id !== q.id);
          }
          delete st.wrongMap[q.id];
          st.favorites = st.favorites.filter(id => id !== q.id);
          saveState();
          updateNavBadges();
          renderBank();
          renderHome();
          showToast('已删除题目');
        }, '删除');
      });
    });
  }

  function renderBankSubjects() {
    const subjects = getAllSubjects();
    const listEl = document.getElementById('bank-subject-manage-list');

    listEl.innerHTML = subjects.map(sub => {
      const cnt = getQuestionsForSubject(sub.id).length;
      return `
        <div class="card" style="padding:14px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
            <div class="subject-avatar" style="background:${escHtml(sub.color)}20;">${escHtml(sub.icon || '📚')}</div>
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:15px;">
                ${escHtml(sub.name)}
                ${sub.builtin ? '<span class="badge badge-tag" style="font-size:10px;margin-left:4px;">内置</span>' : '<span class="badge badge-type" style="font-size:10px;margin-left:4px;">自建</span>'}
              </div>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">共 ${cnt} 题 · ${escHtml(sub.desc || '自定义学科')}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="pill-btn primary" data-sub-add="${escHtml(sub.id)}" style="font-size:12px;">+ 录题</button>
            <button class="pill-btn" data-sub-edit="${escHtml(sub.id)}" style="font-size:12px;">✏️ 编辑</button>
            <button class="pill-btn" data-sub-share="${escHtml(sub.id)}" style="font-size:12px;">📤 分享本学科</button>
            <button class="pill-btn" data-sub-export="${escHtml(sub.id)}" style="font-size:12px;">💾 导出</button>
            ${!sub.builtin ? `<button class="pill-btn danger" data-sub-del="${escHtml(sub.id)}" style="font-size:12px;">删除</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-sub-add]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = getSubjectById(btn.dataset.subAdd);
        openEditorModal({ mode: 'create', defaultSubjectName: sub ? sub.name : '' });
      });
    });

    listEl.querySelectorAll('[data-sub-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = getSubjectById(btn.dataset.subEdit);
        if (sub) openSubjectModal(sub);
      });
    });

    listEl.querySelectorAll('[data-sub-share]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = getSubjectById(btn.dataset.subShare);
        if (!sub) return;
        const fname = `刷题宝_${sub.name}_${todayKey(0)}.json`;
        Bridge.shareFile(fname, buildExportPayload(sub.id), `分享「${sub.name}」题库`);
      });
    });

    listEl.querySelectorAll('[data-sub-export]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = getSubjectById(btn.dataset.subExport);
        if (!sub) return;
        const fname = `刷题宝_${sub.name}_${todayKey(0)}.json`;
        Bridge.exportFile(fname, buildExportPayload(sub.id));
      });
    });

    listEl.querySelectorAll('[data-sub-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.subDel;
        const sub = getSubjectById(sid);
        showConfirm('删除自建学科', `确定删除「${sub ? sub.name : sid}」以及该学科下的所有题目吗？`, () => {
          const st = getState();
          st.customSubjects = st.customSubjects.filter(s => s.id !== sid);
          st.customQuestions = st.customQuestions.filter(q => q.subjectId !== sid);
          saveState();
          renderBank();
          renderHome();
          showToast('已删除学科');
        }, '删除');
      });
    });

    const st = getState();
    const hasBuiltinChanges =
      (st.deletedBuiltinIds && st.deletedBuiltinIds.length > 0) ||
      (st.editedBuiltins && Object.keys(st.editedBuiltins).length > 0) ||
      (st.editedBuiltinSubjects && Object.keys(st.editedBuiltinSubjects).length > 0);
    const restoreWrap = document.getElementById('bank-restore-builtin-wrap');
    if (hasBuiltinChanges) {
      restoreWrap.innerHTML = `<button class="pill-btn" id="btn-restore-builtins">↺ 恢复被修改/删除的默认内置题库</button>`;
      document.getElementById('btn-restore-builtins').addEventListener('click', () => {
        showConfirm('恢复内置题库', '将恢复所有被删除或修改的默认内置题目与学科名称（不会影响你的自建/导入题目）。确定继续？', () => {
          st.deletedBuiltinIds = [];
          st.editedBuiltins = {};
          st.editedBuiltinSubjects = {};
          saveState();
          renderBank();
          renderHome();
          showToast('已恢复默认内置题库');
        }, '恢复');
      });
    } else {
      restoreWrap.innerHTML = '';
    }
  }

  // ==================== 3. Smart Import Modal & Preview ====================
  function renderImportSubChips() {
    const subs = getAllSubjects();
    const inputEl = document.getElementById('import-default-subject');
    const curVal = inputEl.value.trim();
    const wrap = document.getElementById('import-sub-chips');
    wrap.innerHTML = subs.map(s => `
      <button class="sub-quick-chip ${curVal === s.name ? 'active' : ''}" data-imp-sub="${escHtml(s.name)}">
        ${escHtml(s.icon || '')} ${escHtml(s.name)}
      </button>
    `).join('');
    wrap.querySelectorAll('[data-imp-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        inputEl.value = btn.dataset.impSub;
        renderImportSubChips();
      });
    });
  }

  function openImportModal(defaultSubName) {
    document.getElementById('import-step-input').style.display = 'block';
    document.getElementById('import-step-preview').style.display = 'none';
    document.getElementById('import-modal-title').textContent = '智能批量导入题库';

    const inputEl = document.getElementById('import-default-subject');
    if (defaultSubName) {
      inputEl.value = defaultSubName;
    } else if (!inputEl.value.trim()) {
      const selSubId = bankSubjectFilter !== 'all' ? bankSubjectFilter : Core.getSelectedHomeSubject();
      const subObj = selSubId && selSubId !== 'all' ? getSubjectById(selSubId) : getAllSubjects()[0];
      inputEl.value = subObj ? subObj.name : '微积分（高等数学）';
    }
    renderImportSubChips();
    openModal('modal-import');
  }

  function renderImportPreview() {
    const selectedCount = importPreviewItems.filter(it => it.selected).length;
    document.getElementById('import-preview-summary').textContent =
      `识别成功 ${importPreviewItems.length} 题（已勾选 ${selectedCount} 题）`;
    const confirmBtn = document.getElementById('btn-confirm-import');
    confirmBtn.textContent = `✓ 确认导入 (${selectedCount} 题)`;
    confirmBtn.disabled = selectedCount === 0;

    const warnEl = document.getElementById('import-preview-warnings');
    if (importWarnings.length) {
      warnEl.innerHTML = `
        <div class="warn-box">
          <div style="font-weight:700;margin-bottom:4px;">⚠️ 有 ${importWarnings.length} 条内容未识别，可点「返回修改」调整格式：</div>
          ${importWarnings.slice(0, 5).map(w => `<div>• ${escHtml(w)}</div>`).join('')}
          ${importWarnings.length > 5 ? `<div>…还有 ${importWarnings.length - 5} 条</div>` : ''}
        </div>
      `;
    } else {
      warnEl.innerHTML = '';
    }

    const listEl = document.getElementById('import-preview-list');
    if (!importPreviewItems.length) {
      listEl.innerHTML = `<div class="empty-state" style="padding:24px 10px;"><div class="empty-emoji">🤔</div><div>暂未识别出有效题目，请返回检查格式或点「填入示例」参考</div></div>`;
      return;
    }

    listEl.innerHTML = importPreviewItems.map((it, idx) => `
      <div class="preview-card ${it.selected ? 'selected' : 'deselected'}" data-prev-idx="${idx}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:6px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge badge-type">${idx + 1}. ${typeLabel(it.type)}</span>
            <span class="badge badge-tag">${escHtml(it.subjectName)}</span>
            ${it.tag ? `<span class="badge badge-tag">#${escHtml(it.tag)}</span>` : ''}
          </div>
          <span style="font-size:12px;font-weight:700;color:${it.selected ? 'var(--primary)' : 'var(--text-3)'};">
            ${it.selected ? '☑ 导入' : '☐ 跳过'}
          </span>
        </div>
        <div style="font-size:13.5px;font-weight:600;line-height:1.5;margin-bottom:6px;">${renderStem(it.stem)}</div>
        <div>
          ${it.options.map((op, oi) => {
            const isAns = it.answer.includes(oi);
            const lbl = it.type === 'judge' ? (oi === 0 ? '对' : '错') : (LETTERS[oi] || String(oi + 1));
            return `<div class="preview-opt-line ${isAns ? 'is-ans' : ''}">${lbl}. ${renderStem(op)}${isAns ? ' ✓' : ''}</div>`;
          }).join('')}
        </div>
        ${it.explanation ? `<div style="font-size:12px;color:var(--text-2);margin-top:6px;">解析：${renderStem(it.explanation)}</div>` : ''}
      </div>
    `).join('');

    listEl.querySelectorAll('[data-prev-idx]').forEach(card => {
      card.addEventListener('click', () => {
        const i = Number(card.dataset.prevIdx);
        importPreviewItems[i].selected = !importPreviewItems[i].selected;
        renderImportPreview();
      });
    });
  }

  function commitImportPreview() {
    const chosen = importPreviewItems.filter(it => it.selected);
    if (!chosen.length) return;
    const st = getState();
    const existingKeys = new Set(getAllQuestions().map(q => q.subjectId + '::' + q.stem.trim()));
    let added = 0;
    let dup = 0;

    chosen.forEach((it, idx) => {
      const subId = ensureSubjectByName(it.subjectName);
      const key = subId + '::' + it.stem.trim();
      if (existingKeys.has(key)) { dup++; return; }
      existingKeys.add(key);

      st.customQuestions.push({
        id: 'cq_' + Date.now().toString(36) + '_' + idx + '_' + Math.random().toString(36).slice(2, 5),
        subjectId: subId,
        type: it.type,
        stem: it.stem,
        options: it.options,
        answer: it.answer,
        explanation: it.explanation || '',
        tag: it.tag || '',
        difficulty: it.difficulty || 2
      });
      added++;
    });

    saveState();
    closeModal('modal-import');
    document.getElementById('import-textarea').value = '';
    importPreviewItems = [];
    importWarnings = [];
    showToast(`成功入库 ${added} 道题${dup > 0 ? `（自动跳过 ${dup} 道重复题）` : ''}`);
    renderHome();
    renderBank();
    if (Core.getCurrentTab() === 'stats') renderStats();
  }

  // ==================== 4. Visual Mobile Question Editor + Math Symbol Bar ====================
  function renderMathToolbar() {
    document.querySelectorAll('#math-cat-pills [data-mcat]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mcat === activeMathCat);
    });
    const keys = MATH_GROUPS[activeMathCat] || MATH_GROUPS.calc;
    const row = document.getElementById('math-keys-row');
    row.innerHTML = keys.map(k => `<button type="button" class="math-key" data-mkey="${escHtml(k)}">${escHtml(k)}</button>`).join('');
    row.querySelectorAll('[data-mkey]').forEach(btn => {
      btn.addEventListener('mousedown', e => e.preventDefault());
      btn.addEventListener('click', () => {
        insertMathSymbol(btn.dataset.mkey);
      });
    });
  }

  function insertMathSymbol(sym) {
    let target = lastFocusedEl;
    if (!target || !document.body.contains(target) || target.offsetParent === null) {
      target = document.getElementById('add-q-stem');
    }
    if (!target) return;
    Bridge.haptic();
    const start = typeof target.selectionStart === 'number' ? target.selectionStart : target.value.length;
    const end = typeof target.selectionEnd === 'number' ? target.selectionEnd : target.value.length;
    const val = target.value;
    target.value = val.slice(0, start) + sym + val.slice(end);
    const caret = sym === '⌊⌋' || sym === '⌈⌉' ? start + 1 : (sym === '（  ）' ? start + 2 : start + sym.length);
    target.focus();
    try { target.setSelectionRange(caret, caret); } catch (e) {}
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function renderEditorSubChips() {
    const subs = getAllSubjects();
    const inputEl = document.getElementById('add-q-subject');
    const curVal = inputEl.value.trim();
    const wrap = document.getElementById('editor-sub-chips');
    wrap.innerHTML = subs.map(s => `
      <button type="button" class="sub-quick-chip ${curVal === s.name ? 'active' : ''}" data-ed-sub="${escHtml(s.name)}">
        ${escHtml(s.icon || '')} ${escHtml(s.name)}
      </button>
    `).join('');
    wrap.querySelectorAll('[data-ed-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        inputEl.value = btn.dataset.edSub;
        renderEditorSubChips();
      });
    });
  }

  function renderEditorOptions() {
    const isJudge = editorType === 'judge';
    document.getElementById('add-q-options-wrap').style.display = isJudge ? 'none' : 'block';
    document.getElementById('add-q-judge-wrap').style.display = isJudge ? 'block' : 'none';

    document.querySelectorAll('#add-q-type-opts .seg-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === editorType);
    });

    if (isJudge) {
      const isTrue = !editorAnswers.length || editorAnswers[0] === 0;
      editorAnswers = [isTrue ? 0 : 1];
      document.getElementById('btn-judge-true').className = 'judge-ans-card ' + (isTrue ? 'active-ok' : '');
      document.getElementById('btn-judge-false').className = 'judge-ans-card ' + (!isTrue ? 'active-bad' : '');
      return;
    }

    document.getElementById('opt-ans-hint').textContent = editorType === 'multiple'
      ? '选项列表（点击左侧字母圈可多选正确答案）'
      : '选项列表（点击左侧字母圈设为正确答案）';
    document.getElementById('btn-add-opt-row').style.display = editorOptions.length < 6 ? 'inline-flex' : 'none';

    const container = document.getElementById('editor-options-container');
    container.innerHTML = editorOptions.map((val, idx) => {
      const isAns = editorAnswers.includes(idx);
      const letter = LETTERS[idx] || String(idx + 1);
      return `
        <div class="opt-editor-row">
          <button type="button" class="opt-ans-toggle ${isAns ? 'correct' : ''}" data-toggle-ans="${idx}" title="设为正确答案">
            ${isAns ? '✓' : letter}
          </button>
          <input type="text" class="form-input" data-opt-input="${idx}" value="${escHtml(val)}" placeholder="选项 ${letter} 内容..." />
          ${editorOptions.length > 2 ? `<button type="button" class="opt-del-btn" data-del-opt="${idx}" title="删除此选项">×</button>` : ''}
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-toggle-ans]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.toggleAns);
        Bridge.haptic();
        if (editorType === 'multiple') {
          const pos = editorAnswers.indexOf(idx);
          if (pos >= 0) editorAnswers.splice(pos, 1);
          else editorAnswers.push(idx);
          editorAnswers.sort((a, b) => a - b);
        } else {
          editorAnswers = [idx];
        }
        renderEditorOptions();
      });
    });

    container.querySelectorAll('[data-opt-input]').forEach(inp => {
      inp.addEventListener('focus', () => { lastFocusedEl = inp; });
      inp.addEventListener('input', () => {
        editorOptions[Number(inp.dataset.optInput)] = inp.value;
      });
    });

    container.querySelectorAll('[data-del-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delOpt);
        editorOptions.splice(idx, 1);
        editorAnswers = editorAnswers
          .filter(a => a !== idx)
          .map(a => (a > idx ? a - 1 : a));
        renderEditorOptions();
      });
    });
  }

  function openEditorModal(opts) {
    const o = opts || {};
    editorMode = o.mode === 'edit' ? 'edit' : 'create';
    editorSessionCount = 0;
    editingQuestionId = null;
    editingIsBuiltin = false;

    const titleEl = document.getElementById('editor-modal-title');
    const badgeEl = document.getElementById('editor-session-badge');
    const createActions = document.getElementById('editor-create-actions');
    const editBtn = document.getElementById('btn-save-edit-q');

    if (o.mode === 'edit' && o.question) {
      const q = o.question;
      editingQuestionId = q.id;
      editingIsBuiltin = !!q.builtin;
      const sub = getSubjectById(q.subjectId);
      titleEl.textContent = q.builtin ? '编辑内置题目' : '编辑题目';
      badgeEl.textContent = '';
      createActions.style.display = 'none';
      editBtn.style.display = 'flex';

      document.getElementById('add-q-subject').value = sub ? sub.name : '';
      editorType = q.type || 'single';
      editorOptions = q.type === 'judge' ? ['', '', '', ''] : q.options.slice();
      editorAnswers = q.answer.slice();
      document.getElementById('add-q-stem').value = q.stem || '';
      document.getElementById('add-q-explain').value = q.explanation || '';
      document.getElementById('add-q-tag').value = q.tag || '';
      document.getElementById('add-q-diff').value = String(q.difficulty || 2);
    } else if (o.mode === 'clone' && o.question) {
      const q = o.question;
      const sub = getSubjectById(q.subjectId);
      titleEl.textContent = '复制并新建题目';
      badgeEl.textContent = '已载入原题模板，修改后保存为新题';
      createActions.style.display = 'flex';
      editBtn.style.display = 'none';

      document.getElementById('add-q-subject').value = sub ? sub.name : '';
      editorType = q.type || 'single';
      editorOptions = q.type === 'judge' ? ['', '', '', ''] : q.options.slice();
      editorAnswers = q.answer.slice();
      document.getElementById('add-q-stem').value = q.stem || '';
      document.getElementById('add-q-explain').value = q.explanation || '';
      document.getElementById('add-q-tag').value = q.tag || '';
      document.getElementById('add-q-diff').value = String(q.difficulty || 2);
    } else {
      titleEl.textContent = '手动录入题目';
      badgeEl.textContent = '';
      createActions.style.display = 'flex';
      editBtn.style.display = 'none';

      const subName = o.defaultSubjectName ||
        (bankSubjectFilter !== 'all' ? (getSubjectById(bankSubjectFilter)?.name || '') : '') ||
        (Core.getSelectedHomeSubject() !== 'all' ? (getSubjectById(Core.getSelectedHomeSubject())?.name || '') : '') ||
        (getAllSubjects()[0]?.name || '微积分（高等数学）');
      document.getElementById('add-q-subject').value = subName;
      editorType = 'single';
      editorOptions = ['', '', '', ''];
      editorAnswers = [];
      document.getElementById('add-q-stem').value = '';
      document.getElementById('add-q-explain').value = '';
      document.getElementById('add-q-tag').value = '';
      document.getElementById('add-q-diff').value = '2';
    }

    lastFocusedEl = document.getElementById('add-q-stem');
    renderMathToolbar();
    renderEditorSubChips();
    renderEditorOptions();
    openModal('modal-add-q');
  }

  function saveEditorQuestion(continueNext) {
    const subName = document.getElementById('add-q-subject').value.trim() || '自定义题库';
    const stem = document.getElementById('add-q-stem').value.trim();
    const explain = document.getElementById('add-q-explain').value.trim();
    const tag = document.getElementById('add-q-tag').value.trim();
    const difficulty = Number(document.getElementById('add-q-diff').value) || 2;

    if (!stem) { showToast('请输入题干内容'); return; }

    let finalOptions = [];
    let finalAnswer = [];
    if (editorType === 'judge') {
      finalOptions = ['正确', '错误'];
      finalAnswer = editorAnswers.length ? [editorAnswers[0]] : [0];
    } else {
      // Compact non-empty options while remapping answer indices cleanly
      const idxMap = {};
      editorOptions.forEach((txt, oldIdx) => {
        const clean = String(txt || '').trim();
        if (clean) {
          idxMap[oldIdx] = finalOptions.length;
          finalOptions.push(clean);
        }
      });
      if (finalOptions.length < 2) { showToast('请至少填写 2 个非空选项'); return; }
      finalAnswer = editorAnswers
        .filter(oldIdx => typeof idxMap[oldIdx] === 'number')
        .map(oldIdx => idxMap[oldIdx])
        .sort((a, b) => a - b);
      if (!finalAnswer.length) { showToast('请点击选项左侧字母圈选择正确答案'); return; }
      if (editorType === 'multiple' && finalAnswer.length < 2) {
        showToast('多选题请至少勾选 2 个正确答案（或切换为单选题）');
        return;
      }
    }

    const subId = ensureSubjectByName(subName);
    const st = getState();

    if (editorMode === 'edit' && editingQuestionId) {
      const payload = {
        subjectId: subId,
        type: editorType,
        stem,
        options: finalOptions,
        answer: finalAnswer,
        explanation: explain,
        tag,
        difficulty
      };
      if (editingIsBuiltin) {
        st.editedBuiltins[editingQuestionId] = Object.assign({ id: editingQuestionId }, payload);
      } else {
        const idx = st.customQuestions.findIndex(q => q.id === editingQuestionId);
        if (idx >= 0) {
          st.customQuestions[idx] = Object.assign({}, st.customQuestions[idx], payload);
        }
      }
      saveState();
      closeModal('modal-add-q');
      showToast('已保存题目修改');
      renderBank();
      renderHome();
      return;
    }

    // Create new question
    st.customQuestions.push({
      id: 'mq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      subjectId: subId,
      type: editorType,
      stem,
      options: finalOptions,
      answer: finalAnswer,
      explanation: explain,
      tag,
      difficulty
    });
    saveState();
    renderBank();
    renderHome();

    if (continueNext) {
      editorSessionCount++;
      document.getElementById('editor-session-badge').textContent = `✓ 本次已连录 ${editorSessionCount} 题`;
      document.getElementById('add-q-stem').value = '';
      document.getElementById('add-q-explain').value = '';
      document.getElementById('add-q-tag').value = '';
      editorOptions = ['', '', '', ''];
      editorAnswers = editorType === 'judge' ? [0] : [];
      renderEditorOptions();
      renderEditorSubChips();
      const stemEl = document.getElementById('add-q-stem');
      lastFocusedEl = stemEl;
      stemEl.focus();
      showToast(`已保存第 ${editorSessionCount} 题，继续录下一题吧！`);
    } else {
      closeModal('modal-add-q');
      showToast(`已保存到「${subName}」题库！`);
    }
  }

  // ==================== 5. AI Prompt Helper ====================
  function buildAiPromptText() {
    const topic = document.getElementById('ai-prompt-topic').value.trim() || '微积分（高等数学）';
    const count = document.getElementById('ai-prompt-count').value || '20';

    const formatSpec =
`请严格按以下纯文本格式输出，不要使用 Markdown 粗体、不要用 LaTeX 反斜杠公式（数学符号请直接用直观 Unicode 符号，如 lim、∫、∑、∞、→、≤、≥、≠、²、³、ⁿ、√、π、∂、¬、∧、∨、∀、∃、∈、⊆、∪、∩、∅）：

学科：${topic}

1. [单选] 题干内容
A. 选项A内容
B. 选项B内容
C. 选项C内容
D. 选项D内容
答案：B
解析：简明清晰的解题步骤或原理说明。
标签：对应知识点

2. [多选] 题干内容
A. 选项A
B. 选项B
C. 选项C
D. 选项D
答案：ABC
解析：逐项说明正确与错误原因。
标签：对应知识点

3. [判断] 判断题题干描述。
答案：正确
解析：说明原因或举出反例。
标签：对应知识点`;

    if (aiPromptScene === 'photo') {
      return `请将我上传的图片 / 试卷 / 课件中的题目全部整理成刷题题库（如果有空白答案请帮我解答并附详细解析）。\n\n${formatSpec}`;
    }
    if (aiPromptScene === 'notes') {
      return `下面是我整理的课堂笔记 / 错题要点，请围绕核心考点将其改编为 ${count} 道高质量刷题题（包含单选、多选、判断三种题型），重点覆盖易错点和辨析点：\n\n${formatSpec}\n\n【请在这里粘贴你的笔记内容】`;
    }
    return `请你担任大学专业课出题老师，围绕「${topic}」精选 ${count} 道高质量练习题（建议约 60% 单选题、20% 多选题、20% 判断题），题目须严谨准确、覆盖高频考点与易错点。\n\n${formatSpec}`;
  }

  function renderAiPromptModal() {
    document.querySelectorAll('#ai-prompt-scene .seg-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.scene === aiPromptScene);
    });
    document.getElementById('ai-prompt-preview').textContent = buildAiPromptText();
  }

  function openAiPromptModal() {
    const selSubId = bankSubjectFilter !== 'all' ? bankSubjectFilter : Core.getSelectedHomeSubject();
    if (selSubId && selSubId !== 'all') {
      const sub = getSubjectById(selSubId);
      if (sub) document.getElementById('ai-prompt-topic').value = sub.name;
    }
    renderAiPromptModal();
    openModal('modal-ai-prompt');
  }

  // ==================== 6. Subject Create / Edit Modal ====================
  function renderSubjectPickers() {
    const eGrid = document.getElementById('sub-emoji-grid');
    eGrid.innerHTML = SUBJECT_EMOJIS.map(em => `
      <button type="button" class="emoji-opt ${pickedSubEmoji === em ? 'active' : ''}" data-sem="${escHtml(em)}">${em}</button>
    `).join('');
    eGrid.querySelectorAll('[data-sem]').forEach(btn => {
      btn.addEventListener('click', () => {
        pickedSubEmoji = btn.dataset.sem;
        renderSubjectPickers();
      });
    });

    const cRow = document.getElementById('sub-color-row');
    cRow.innerHTML = SUBJECT_COLORS.map(col => `
      <button type="button" class="color-dot ${pickedSubColor === col ? 'active' : ''}" data-scol="${col}" style="background:${col};"></button>
    `).join('');
    cRow.querySelectorAll('[data-scol]').forEach(btn => {
      btn.addEventListener('click', () => {
        pickedSubColor = btn.dataset.scol;
        renderSubjectPickers();
      });
    });
  }

  function openSubjectModal(existingSub) {
    if (existingSub) {
      editingSubjectId = existingSub.id;
      document.getElementById('subject-modal-title').textContent = '编辑学科信息';
      document.getElementById('sub-edit-name').value = existingSub.name || '';
      document.getElementById('sub-edit-desc').value = existingSub.desc || '';
      pickedSubEmoji = existingSub.icon || '📚';
      pickedSubColor = existingSub.color || '#4F46E5';
    } else {
      editingSubjectId = null;
      document.getElementById('subject-modal-title').textContent = '新建学科';
      document.getElementById('sub-edit-name').value = '';
      document.getElementById('sub-edit-desc').value = '';
      pickedSubEmoji = '📐';
      pickedSubColor = '#4F46E5';
    }
    renderSubjectPickers();
    openModal('modal-subject');
  }

  function saveSubjectModal() {
    const name = document.getElementById('sub-edit-name').value.trim();
    const desc = document.getElementById('sub-edit-desc').value.trim();
    if (!name) { showToast('请输入学科名称'); return; }

    const st = getState();
    if (editingSubjectId) {
      const existing = getSubjectById(editingSubjectId);
      if (existing && existing.builtin) {
        st.editedBuiltinSubjects[editingSubjectId] = {
          name,
          desc: desc || existing.desc,
          icon: pickedSubEmoji,
          color: pickedSubColor
        };
      } else {
        const idx = st.customSubjects.findIndex(s => s.id === editingSubjectId);
        if (idx >= 0) {
          st.customSubjects[idx].name = name;
          st.customSubjects[idx].desc = desc || '自定义学科题库';
          st.customSubjects[idx].icon = pickedSubEmoji;
          st.customSubjects[idx].color = pickedSubColor;
        }
      }
      showToast('已更新学科信息');
    } else {
      if (getAllSubjects().some(s => s.name === name)) {
        showToast('已存在同名学科，请换个名称');
        return;
      }
      st.customSubjects.push({
        id: 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
        name,
        icon: pickedSubEmoji,
        color: pickedSubColor,
        desc: desc || '用户自建专属题库',
        builtin: false
      });
      showToast(`已新建学科「${name}」`);
    }

    saveState();
    closeModal('modal-subject');
    renderBank();
    renderHome();
  }

  // ==================== 7. Bind Events ====================
  function bindBankEvents() {
    // Bank screen top & 4-tile actions
    document.getElementById('btn-bank-new-sub').addEventListener('click', () => openSubjectModal(null));
    document.getElementById('btn-bank-smart-paste').addEventListener('click', () => openImportModal());
    document.getElementById('btn-bank-manual-add').addEventListener('click', () => openEditorModal({ mode: 'create' }));
    document.getElementById('btn-bank-ai-prompt').addEventListener('click', openAiPromptModal);
    document.getElementById('btn-bank-file-import').addEventListener('click', () => {
      openImportModal();
      Bridge.pickFile();
    });

    // Bank sub-tabs
    document.querySelectorAll('[data-bank-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        bankTab = btn.dataset.bankTab;
        renderBank();
      });
    });

    document.getElementById('bank-search-input').addEventListener('input', e => {
      bankSearch = e.target.value;
      renderBankQuestions();
    });

    document.querySelectorAll('#bank-type-pills [data-btype]').forEach(btn => {
      btn.addEventListener('click', () => {
        bankTypeFilter = btn.dataset.btype;
        renderBankQuestions();
      });
    });

    // Import modal events
    document.getElementById('import-default-subject').addEventListener('input', renderImportSubChips);
    document.getElementById('btn-paste-clipboard').addEventListener('click', async () => {
      const txt = await Bridge.readClipboard();
      if (!txt || !txt.trim()) {
        showToast('剪贴板为空，可直接在下方输入框长按粘贴');
        return;
      }
      document.getElementById('import-textarea').value = txt;
      showToast('已粘贴剪贴板内容，点下方按钮立即识别');
    });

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
`学科：线性代数

1. [单选] 若 n 阶方阵 A 可逆，则其行列式 |A| 满足？
A. |A| = 0
B. |A| ≠ 0
C. |A| = 1
D. |A| > 0
答案：B
解析：n 阶矩阵可逆的充分必要条件是行列式 |A| ≠ 0（满秩）。
标签：行列式与可逆

2. [多选] 以下哪些条件与“n 阶方阵 A 可逆”等价？
A. A 的秩 r(A) = n
B. 齐次方程组 Ax = 0 只有零解
C. A 的特征值全不为 0
D. A 是对称矩阵
答案：ABC
解析：可逆 ⇔ 满秩 ⇔ |A|≠0 ⇔ Ax=0 仅有零解 ⇔ 特征值全非零；对称矩阵不一定可逆。
标签：可逆等价条件

3. [判断] 两个同阶可逆矩阵 A 和 B 的乘积满足 (AB)⁻¹ = B⁻¹A⁻¹。
答案：正确
解析：矩阵乘积的逆等于各矩阵逆的反序乘积。
标签：矩阵运算`;
      showToast('已填入纯文本批量题库示例，点击下方「智能识别并预览」体验！');
    });

    document.getElementById('btn-preview-import').addEventListener('click', () => {
      const raw = document.getElementById('import-textarea').value;
      const defSub = document.getElementById('import-default-subject').value.trim();
      const res = parseAnyBatchInput(raw, defSub);
      importPreviewItems = res.parsed;
      importWarnings = res.warnings;
      document.getElementById('import-step-input').style.display = 'none';
      document.getElementById('import-step-preview').style.display = 'block';
      document.getElementById('import-modal-title').textContent = '导入预览与核对';
      renderImportPreview();
    });

    document.getElementById('btn-jump-ai-from-import').addEventListener('click', () => {
      closeModal('modal-import');
      openAiPromptModal();
    });

    document.getElementById('btn-preview-back').addEventListener('click', () => {
      document.getElementById('import-step-preview').style.display = 'none';
      document.getElementById('import-step-input').style.display = 'block';
      document.getElementById('import-modal-title').textContent = '智能批量导入题库';
    });

    document.getElementById('btn-preview-toggle-all').addEventListener('click', () => {
      const allSel = importPreviewItems.every(it => it.selected);
      importPreviewItems.forEach(it => { it.selected = !allSel; });
      renderImportPreview();
    });

    document.getElementById('btn-confirm-import').addEventListener('click', commitImportPreview);

    // Editor modal events
    document.querySelectorAll('#math-cat-pills [data-mcat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMathCat = btn.dataset.mcat;
        renderMathToolbar();
      });
    });

    ['add-q-stem', 'add-q-explain', 'add-q-tag', 'add-q-subject'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('focus', () => { lastFocusedEl = el; });
    });
    document.getElementById('add-q-subject').addEventListener('input', renderEditorSubChips);

    document.querySelectorAll('#add-q-type-opts .seg-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        editorType = btn.dataset.val;
        if (editorType === 'single' && editorAnswers.length > 1) {
          editorAnswers = [editorAnswers[0]];
        }
        renderEditorOptions();
      });
    });

    document.getElementById('btn-add-opt-row').addEventListener('click', () => {
      if (editorOptions.length >= 6) return;
      editorOptions.push('');
      renderEditorOptions();
    });

    document.getElementById('btn-judge-true').addEventListener('click', () => {
      Bridge.haptic();
      editorAnswers = [0];
      renderEditorOptions();
    });
    document.getElementById('btn-judge-false').addEventListener('click', () => {
      Bridge.haptic();
      editorAnswers = [1];
      renderEditorOptions();
    });

    document.getElementById('btn-save-close-q').addEventListener('click', () => saveEditorQuestion(false));
    document.getElementById('btn-save-next-q').addEventListener('click', () => saveEditorQuestion(true));
    document.getElementById('btn-save-edit-q').addEventListener('click', () => saveEditorQuestion(false));

    // AI Prompt modal events
    document.querySelectorAll('#ai-prompt-scene .seg-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        aiPromptScene = btn.dataset.scene;
        renderAiPromptModal();
      });
    });
    document.getElementById('ai-prompt-topic').addEventListener('input', renderAiPromptModal);
    document.getElementById('ai-prompt-count').addEventListener('change', renderAiPromptModal);
    document.getElementById('btn-copy-ai-prompt').addEventListener('click', async () => {
      const ok = await Bridge.copyText(buildAiPromptText());
      showToast(ok ? '已复制提示词！去发给 AI 即可生成题库' : '复制失败，请长按上方文字手动复制');
    });
    document.getElementById('btn-ai-go-paste').addEventListener('click', () => {
      const topic = document.getElementById('ai-prompt-topic').value.trim();
      closeModal('modal-ai-prompt');
      openImportModal(topic);
    });

    // Subject modal
    document.getElementById('btn-save-subject').addEventListener('click', saveSubjectModal);
  }

  // ==================== Export BankModule ====================
  window.BankModule = {
    renderBank,
    openImportModal,
    openEditorModal,
    openAiPromptModal,
    openSubjectModal,
    parseAnyBatchInput,
    onFilePicked(filename, content) {
      openImportModal();
      document.getElementById('import-textarea').value = content || '';
      showToast('已读取文件：' + filename + '，请点「智能识别并预览」');
    }
  };

  bindBankEvents();
})();
