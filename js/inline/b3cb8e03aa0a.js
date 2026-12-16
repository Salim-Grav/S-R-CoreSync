
(function () {
  var SERVICE_NAMES = {
    'cloud-software': 'البرمجيات السحابية المخصصة',
    'mobile-web': 'تطبيقات الجوال والويب',
    'enterprise': 'أنظمة المؤسسات والربط المالي',
    'automation-ai': 'أتمتة العمليات والذكاء الاصطناعي',
    'finance-governance': 'استشارات مالية وحوكمة رقمية',
    'cloud-security': 'البنية السحابية والأمن السيبراني',
    'identity': 'الهوية البصرية',
    'web-design': 'تصميم المواقع وتحسينها',
    'ecommerce': 'متجر إلكتروني'
  };
  var WA = '31618111116';
  var picked = [];
  var state = { projectId: null, sessionId: null, draftId: null, master: [], excluded: {}, summary: '',
    uploaded: {}, hasText: false, locked: false };

  var drop = document.getElementById('drop');
  var input = document.getElementById('file');
  var go = document.getElementById('go');
  var steps = document.getElementById('steps');
  var result = document.getElementById('result');

  // A copy opened from disk has no server behind it. Rather than let the button
  // fail with "Failed to fetch", say what this file is and where the real page is.
  var PAGE_URL = 'https://sr-lead-capture.sr-coresync.workers.dev/admin/drop';
  var onDisk = location.protocol !== 'http:' && location.protocol !== 'https:';
  if (onDisk) {
    var notice = document.createElement('div');
    notice.style.cssText = 'background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.4);'
      + 'border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:.85rem;line-height:1.9';
    notice.innerHTML = '<b>هذه نسخة معاينة من القرص، لا تتصل بالخادم.</b><br>'
      + 'الصفحة الحقيقية: <span dir="ltr" style="color:#fce0ad">' + PAGE_URL + '</span>';
    document.querySelector('.container').insertBefore(notice, document.querySelector('.container').firstChild);
    go.disabled = true;
  }

  function el(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }  function money(cents) {
    return '€ ' + (Number(cents || 0) / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function say(html) { steps.innerHTML = html; }
  function kb(bytes) { return Math.max(1, Math.round(bytes / 1024)) + ' كيلوبايت'; }

  function paintFiles() {
    var box = el('files');
    box.innerHTML = '';
    picked.forEach(function (item, index) {
      var row = document.createElement('div');
      row.className = 'file';
      row.innerHTML = '<b>' + esc(item.name) + '</b><span class="size">' + kb(item.size) + '</span>';
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.title = 'إزالة';
      remove.addEventListener('click', function () {
        picked.splice(index, 1);
        paintFiles();
      });
      row.appendChild(remove);
      box.appendChild(row);
    });
  }

  function addFiles(list) {
    for (var i = 0; i < list.length; i++) {
      var file = list[i];
      var duplicate = picked.some(function (item) {
        return item.name === file.name && item.size === file.size;
      });
      if (!duplicate) picked.push(file);
    }
    paintFiles();
    if (!el('client').value && picked.length) {
      var base = picked[0].name;
      var dot = base.lastIndexOf('.');
      if (dot > 0) base = base.slice(0, dot);
      el('client').value = base.replace(/[_-]+/g, ' ').slice(0, 60);
    }
  }

  drop.addEventListener('click', function () { input.click(); });
  drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
  drop.addEventListener('drop', function (e) {
    e.preventDefault(); drop.classList.remove('over');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });
  input.addEventListener('change', function () {
    if (input.files && input.files.length) addFiles(input.files);
    input.value = '';
  });

  function post(url, body) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          var detail = (data && (data.detail || data.error)) || ('HTTP ' + res.status);
          throw new Error(detail);
        }
        return data;
      });
    });
  }

  function spreadOf(list) {
    var tally = {};
    list.forEach(function (item) {
      if (!SERVICE_NAMES[item.serviceKey]) return;
      tally[item.serviceKey] = (tally[item.serviceKey] || 0) + 1;
    });
    return Object.keys(tally).map(function (key) {
      return SERVICE_NAMES[key] + ' (' + tally[key] + ')';
    }).join(' · ');
  }

  function selectedRequirements() {
    return state.master.filter(function (item) { return !state.excluded[item.need]; })
      .map(function (item) {
        return { quote: item.quote, need: item.need, serviceKey: item.serviceKey,
          code: item.code, qty: item.qty, note: item.note };
      });
  }

  function renderPoints() {
    var box = el('points');
    box.innerHTML = '';
    state.master.forEach(function (item) {
      var row = document.createElement('label');
      row.className = 'point';
      var box2 = document.createElement('input');
      box2.type = 'checkbox';
      box2.checked = !state.excluded[item.need];
      box2.addEventListener('change', function () {
        if (state.locked) {
          box2.checked = !box2.checked;
          say('الخطة معتمدة — أعد التحليل لتصدر نسخة جديدة قابلة للتعديل.');
          return;
        }
        if (box2.checked) delete state.excluded[item.need];
        else state.excluded[item.need] = true;
        savePlan();
      });
      var text = document.createElement('div');
      text.innerHTML = esc(item.need)
        + (item.serviceKey && SERVICE_NAMES[item.serviceKey] ? '<span class="tag">' + esc(SERVICE_NAMES[item.serviceKey]) + '</span>' : '')
        + (item.auto ? '<span class="muted"> — من نص الملف</span>' : '')
        + (item.carried ? '<span class="muted"> — من ملف سابق</span>' : '')
        + (item.estimated ? '<span class="tag" style="background:#f87171;color:#1a0505">تقديري</span>' : '')
        + (item.quote ? '<span class="quote">«' + esc(item.quote) + '»</span>' : '');
      row.appendChild(box2);
      row.appendChild(text);
      box.appendChild(row);
    });
  }

  var BOOK = null;
  function loadBook() {
    if (BOOK) return Promise.resolve(BOOK);
    return fetch('/api/app/pricebook', { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        BOOK = (data && data.items) || [];
        var sel = el('addCode');
        var groups = {};
        BOOK.forEach(function (item) {
          var name = SERVICE_NAMES[item.service_key] || item.service_key || 'أخرى';
          if (!groups[name]) {
            groups[name] = document.createElement('optgroup');
            groups[name].label = name;
            sel.appendChild(groups[name]);
          }
          var option = document.createElement('option');
          option.value = item.code;
          option.textContent = item.label_ar + ' — ' + money(item.amount_cents);
          groups[name].appendChild(option);
        });
        return BOOK;
      })
      .catch(function () { return []; });
  }

  function addFromBook() {
    if (state.locked) { say('الخطة معتمدة — أعد التحليل لتصدر نسخة جديدة قابلة للتعديل.'); return; }
    var code = el('addCode').value;
    if (!code) { say('<span class="err">اختر بنداً أولاً.</span>'); return; }
    var item = (BOOK || []).filter(function (row) { return row.code === code; })[0];
    if (!item) return;
    var qty = Math.max(1, Math.min(12, Number(el('addQty').value) || 1));
    state.master.push({
      quote: 'أُضيف يدوياً من قائمة الأسعار',
      need: item.label_ar,
      serviceKey: item.service_key,
      code: item.code,
      qty: qty,
      manual: true
    });
    el('addQty').value = '1';
    el('addCode').value = '';
    renderPoints();
    savePlan();
  }

  function renderPlan(data, fresh) {
    if (fresh) {
      state.master = data.requirements || [];
      state.excluded = {};
    }
    state.summary = data.summary || state.summary;
    el('summary').textContent = state.summary || '—';
    var tbody = el('lines');
    tbody.innerHTML = '';
    (data.lines || []).forEach(function (line) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + esc(line.labelAr || line.labelEn || line.code)
          + (line.estimated ? ' <span class="muted">(تقديري)</span>' : '')
          + (line.marketLowCents && line.marketHighCents
            ? '<div class="muted" style="font-size:12px;margin-top:3px">السوق: '
              + money(line.marketLowCents) + ' – ' + money(line.marketHighCents) + '</div>'
            : '') + '</td>'
        + '<td>' + esc(line.qty) + (line.unit ? ' <span class="muted">' + esc(line.unit) + '</span>' : '') + '</td>'
        + '<td>' + (line.needsPrice ? '<span class="muted">بحاجة لتسعير</span>' : money(line.amountCents)) + '</td>'
        + '<td>' + (line.needsPrice ? '—' : money(line.lineTotalCents)) + '</td>';
      tbody.appendChild(tr);
    });
    if (!(data.lines || []).length) {
      tbody.innerHTML = '<tr><td colspan="4" class="muted">لا بنود مسعّرة بعد — راجع النقاط أدناه.</td></tr>';
    }
    var market = data.market;
    var bandLine = '';
    if (market && market.lineCount) {
      bandLine = '<div class="muted" style="margin-top:8px">نطاق السوق لهذه البنود: '
        + money(market.lowCents) + ' – ' + money(market.highCents)
        + ' · سعرنا تحت وسيط السوق في ' + market.belowMedian + ' من ' + market.lineCount + ' بنداً'
        + (market.savingCents
          ? ' · أقل من سقف السوق بـ ' + money(market.savingCents)
          : '') + '</div>';
    }
    el('totals').innerHTML =
      '<div><span>المجموع قبل الضريبة</span><span>' + money(data.subtotalCents) + '</span></div>'
      + '<div><span>ضريبة القيمة المضافة (' + (data.vatRateBp / 100).toFixed(0) + '%)</span><span>'
      + money(data.vatCents) + '</span></div>'
      + '<div class="big"><span>الإجمالي</span><span>' + money(data.totalCents) + '</span></div>'
      + bandLine;
    var gaps = el('gaps');
    gaps.innerHTML = '';
    var list = (data.gaps || []);
    list.forEach(function (gap) {
      var li = document.createElement('li'); li.textContent = gap; gaps.appendChild(li);
    });
    el('notesTitle').classList.toggle('hidden', !list.length);
    if (data.cached) {
      say('<span class="ok">نفس الملف ونفس الأسعار — هذه خطتك السابقة كما هي. '
        + 'لتغييرها اضغط «أعد التحليل».</span>');
    }
    el('spread').textContent = spreadOf(selectedRequirements()) || '';
    renderPoints();
    result.classList.remove('hidden');
  }

  var saveTimer = null;
  function savePlan() {
    if (!state.draftId) return;
    if (saveTimer) clearTimeout(saveTimer);
    say('<b>يُحسب</b> من قائمة الأسعار…');
    saveTimer = setTimeout(function () {
      post('/api/app/proformas/' + encodeURIComponent(state.draftId) + '/revise',
        { requirements: selectedRequirements(), summary: state.summary })
        .then(function (data) {
          renderPlan(data, false);
          say('<span class="ok">حُدّثت الخطة.</span>');
        })
        .catch(function (error) {
          say('<span class="err">تعذر تحديث الخطة: ' + esc(error.message) + '</span>');
        });
    }, 250);
  }

  async function run() {
    if (!picked.length) { say('<span class="err">أضف ملفاً أولاً.</span>'); return; }
    var client = (el('client').value || '').trim();
    if (!client) { say('<span class="err">اكتب اسم العميل أولاً.</span>'); return; }
    var tooBig = picked.filter(function (item) { return item.size > 8 * 1024 * 1024; });
    if (tooBig.length) {
      say('<span class="err">هذه الملفات أكبر من 8 ميغابايت: ' + esc(tooBig.map(function (i) { return i.name; }).join('، ')) + '</span>');
      return;
    }
    go.disabled = true;
    result.classList.add('hidden');
    el('shareBox').classList.add('hidden');
    var started = Date.now();
    try {
      say('<b>١/٤</b> ملف العميل…');
      var project = await post('/api/app/projects', { clientName: client, serviceKey: 'cloud-software' });
      state.projectId = project.projectId;
      say('<b>١/٤</b> ملف العميل… <span class="ok">' + (project.reused ? 'موجود، تُضاف إليه' : 'أُنشئ') + '</span>');
      if (!state.sessionId) {
        var session = await post('/api/app/projects/' + encodeURIComponent(state.projectId) + '/sessions', {
          title: client, provider: 'in-person', scheduledAt: new Date().toISOString()
        });
        state.sessionId = session.sessionId;
      }
      for (var i = 0; i < picked.length; i++) {
        var file = picked[i];
        var key = file.name + ':' + file.size;
        if (state.uploaded[key]) continue;
        say('<b>٢/٤</b> قراءة الملفات… (' + (i + 1) + '/' + picked.length + ') ' + esc(file.name));
        var url = '/api/app/projects/' + encodeURIComponent(state.projectId)
          + '/sessions/' + encodeURIComponent(state.sessionId) + '/document'
          + (state.hasText ? '?append=1' : '');
        var up = await fetch(url, {
          method: 'POST', credentials: 'same-origin',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
            'X-File-Name': encodeURIComponent(file.name)
          },
          body: file
        });
        var upData = await up.json().catch(function () { return null; });
        if (!up.ok) throw new Error((upData && (upData.detail || upData.error)) || ('HTTP ' + up.status) + ' — ' + file.name);
        state.uploaded[key] = true;
        state.hasText = true;
      }
      say('<b>٣/٤</b> قراءة الملفات… <span class="ok">تم</span><br><b>٤/٤</b> التحليل على كل الخدمات… قد يستغرق دقيقة.');
      var analysis = await post('/api/app/projects/' + encodeURIComponent(state.projectId)
        + '/sessions/' + encodeURIComponent(state.sessionId) + '/analyze', {});
      state.draftId = analysis.draftId;
      renderPlan(analysis, true);
      picked = [];
      paintFiles();
      var seconds = Math.round((Date.now() - started) / 1000);
      say('<span class="ok">الخطة جاهزة</span> في ' + seconds + ' ثانية'
        + (analysis.cached ? ' — نفس الملف ونفس الأسعار، فهذه خطتك السابقة كما هي' : '')
        + (analysis.carried ? ' — أُضيفت ' + analysis.carried + ' نقطة من ملف سابق' : '')
        + '. أزل ما لا تريده ثم اعتمدها.');
      el('resultTitle').textContent = '٣. خطة ' + client;
      el('foot').textContent = 'مسودة ' + analysis.draftId + ' · ' + (analysis.analyzedChars || 0)
        + ' حرفاً من ' + (analysis.sourceChars || 0) + ' · النموذج ' + (analysis.model || '');
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      var message = error && error.message ? error.message : 'خطأ غير معروف';
      if (message === 'Failed to fetch' || message === 'Load failed' || message === 'NetworkError when attempting to fetch resource.') {
        message = 'تعذّر الوصول إلى الخادم. افتح الصفحة من رابطها الرسمي لا من نسخة على القرص، ثم أعد المحاولة.';
      }
      say('<span class="err">توقف: ' + esc(message) + '</span>'
        + '<br><span class="muted">الملفات محفوظة عند الخادم؛ اضغط «حلّل واعطني الخطة» مرة أخرى، '
        + 'أو «أعد التحليل» لقراءة النص من جديد.</span>');
    }
    go.disabled = false;
  }

  async function approveAndShare() {
    if (!state.draftId) return;
    var button = el('approve');
    button.disabled = true;
    try {
      say('<b>الاعتماد…</b>');
      await post('/api/app/proformas/' + encodeURIComponent(state.draftId) + '/review', {});
      await post('/api/app/proformas/' + encodeURIComponent(state.draftId) + '/approve', { ackCoverage: true });
      var shared = await post('/api/app/proformas/' + encodeURIComponent(state.draftId) + '/share', {});
      var lang = el('quoteLang') ? el('quoteLang').value : '';
      var link = location.origin + shared.url + (lang ? '?lang=' + encodeURIComponent(lang) : '');
      el('shareUrl').value = link;
      el('shareBox').classList.remove('hidden');
      el('waBtn').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('خطة ' + (el('client').value || '') + ': ' + link);
      el('steps').innerHTML = '<span class="ok">اعتُمدت الخطة. الرابط صالح 14 يوماً ويمكن إلغاؤه.</span>';
      state.locked = true;
    } catch (error) {
      say('<span class="err">تعذر الاعتماد: ' + esc(error.message) + '</span>');
    }
    button.disabled = false;
  }

  el('copyBtn').addEventListener('click', function () {
    var field = el('shareUrl');
    field.select();
    try { document.execCommand('copy'); } catch (error) { /* the field is selectable anyway */ }
    el('copyBtn').textContent = 'نُسخ';
  });

  el('again').addEventListener('click', async function () {
    if (!state.projectId || !state.sessionId) return;
    var button = el('again');
    button.disabled = true;
    say('<b>إعادة التحليل…</b>');
    try {
      var analysis = await post('/api/app/projects/' + encodeURIComponent(state.projectId)
        + '/sessions/' + encodeURIComponent(state.sessionId) + '/analyze?fresh=1', {});
      state.draftId = analysis.draftId;
      state.locked = false;
      el('shareBox').classList.add('hidden');
      renderPlan(analysis, true);
      say('<span class="ok">خطة جديدة جاهزة</span> على الأسعار الحالية.');
    } catch (error) {
      say('<span class="err">تعذر التحليل: ' + esc(error.message) + '</span>');
    }
    button.disabled = false;
  });
  go.addEventListener('click', run);
  el('approve').addEventListener('click', approveAndShare);
  el('addBtn').addEventListener('click', addFromBook);
  loadBook();
})();
