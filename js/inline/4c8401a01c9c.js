
(function () {
  'use strict';

  var API = 'https://sr-lead-capture.sr-coresync.workers.dev';
  var T = {
    ar: {
      h1: 'حالة المنصة',
      lead: 'كل ما تراه هنا مقروء الآن من الخدمة نفسها: الواجهة البرمجية، وقاعدة البيانات، وسجلات البريد الحقيقية. لا أرقام مكتوبة يدويًا ولا شارات تجميلية.',
      waiting: 'جارٍ الفحص',
      'card.site': 'الموقع', 'card.api': 'واجهة الاستفسارات', 'card.db': 'قاعدة البيانات',
      'card.alerts': 'الإشعارات', 'card.mail': 'بريد المؤسسة', 'card.mailbox': 'صندوق الإرسال',
      dnsTitle: 'سجلات البريد العامة',
      dnsSub: 'مقروءة عبر DNS-over-HTTPS من خادمنا، لا من متصفحك — فلا تعتمد على ذاكرة مؤقتة محلية.',
      'th.record': 'السجل', 'th.value': 'القيمة المنشورة', 'th.state': 'الحالة',
      refresh: 'إعادة الفحص', never: 'لم يُفحص بعد', auto: 'تحديث تلقائي كل 60 ثانية',
      home: 'الصفحة الرئيسية', contact: 'تواصل معنا',
      allOk: 'كل الأنظمة تعمل',
      allOkSub: 'الموقع والبريد والإشعارات تعمل الآن.',
      degraded: 'بعض الخدمات تحتاج انتباهًا',
      degradedSub: 'الموقع يعمل، لكن عنصرًا واحدًا على الأقل لا يستجيب كما ينبغي. التفاصيل أدناه.',
      down: 'لا يمكن قراءة الحالة',
      downSub: 'تعذّر الوصول إلى واجهة الفحص. إن كنت تقرأ هذه الصفحة فالموقع نفسه يعمل.',
      checking: 'جارٍ الفحص…', checkingSub: 'يتم سؤال الخدمات الآن.',
      up: 'يعمل', downv: 'متوقف', on: 'مفعّل', off: 'غير مفعّل', active: 'مفعّل', inactive: 'غير مفعّل',
      siteDetail: 'الصفحة التي تقرأها الآن',
      apiDetail: 'النسخة {v} · D1 {d1}',
      dbDetail: 'سجلات الاستفسارات محفوظة',
      alertsDetail: 'تيليجرام {t} · بريد {e}',
      mailDetail: 'أساسي: {mx}',
      mailboxDetail: 'SMTP smtp.purelymail.com:587',
      verified: 'تم التحقق', unverified: 'غير مُتحقَّق', verifiedRecently: 'مفعّل ومُتحقَّق حديثًا',
      stampNow: 'آخر فحص: {t}',
      localOk: 'الفحص يجري من هذه الصفحة عبر HTTPS، وليس من جهازك.',
      pass: 'سليم', missing: 'مفقود', partial: 'جزئي',
      hintOk: 'السجلات الأربعة منشورة ومتطابقة: الرسائل تُوقَّع وتُتحقَّق.',
      hintBad: 'سجل واحد على الأقل ناقص أو غير مطابق. راجع MAIL-MIGRATION-STATE.md قبل أي تعديل على DNS.'
    },
    en: {
      h1: 'Platform status',
      lead: 'Everything here is read live from the services themselves: the API, the database and the real mail records. No hand-written numbers, no decorative badges.',
      waiting: 'Checking',
      'card.site': 'Website', 'card.api': 'Lead API', 'card.db': 'Database',
      'card.alerts': 'Alerts', 'card.mail': 'Corporate mail', 'card.mailbox': 'Sending mailbox',
      dnsTitle: 'Public mail records',
      dnsSub: 'Resolved over DNS-over-HTTPS by our server, not your browser — so no local cache is involved.',
      'th.record': 'Record', 'th.value': 'Published value', 'th.state': 'State',
      refresh: 'Check again', never: 'Not checked yet', auto: 'Refreshes every 60 seconds',
      home: 'Home', contact: 'Contact us',
      allOk: 'All systems operational',
      allOkSub: 'Website, mail and alerts are working right now.',
      degraded: 'Some services need attention',
      degradedSub: 'The site is up, but at least one component is not answering as it should. Details below.',
      down: 'Status cannot be read',
      downSub: 'The status API is unreachable. If you can read this, the website itself is fine.',
      checking: 'Checking…', checkingSub: 'Asking the services now.',
      up: 'Operational', downv: 'Down', on: 'on', off: 'off', active: 'Active', inactive: 'Not configured',
      siteDetail: 'The page you are reading',
      apiDetail: 'version {v} · D1 {d1}',
      dbDetail: 'Enquiry records are stored',
      alertsDetail: 'Telegram {t} · email {e}',
      mailDetail: 'primary: {mx}',
      mailboxDetail: 'SMTP smtp.purelymail.com:587',
      verified: 'Verified', unverified: 'Not verified', verifiedRecently: 'Alive, checked recently',
      stampNow: 'Last check: {t}',
      localOk: 'This check runs from the page over HTTPS, not from your device.',
      pass: 'Authenticated', missing: 'Missing', partial: 'Partial',
      hintOk: 'All four records are published and aligned: mail is signed and authenticated.',
      hintBad: 'At least one record is missing or misaligned. Read MAIL-MIGRATION-STATE.md before touching DNS.'
    }
  };

  var lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ar';

  function t(key, vars) {
    var value = (T[lang] && T[lang][key]) || (T.ar[key]) || key;
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        value = value.replace('{' + name + '}', vars[name]);
      });
    }
    return value;
  }

  function applyLang(next) {
    lang = next === 'en' ? 'en' : 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (T[lang] && T[lang][key]) node.textContent = T[lang][key];
    });
    document.querySelectorAll('.langbtns button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === lang));
    });
    document.title = (lang === 'ar' ? 'حالة المنصة' : 'Platform status') + ' | S&R CoreSync';
    var description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute('content', lang === 'ar'
        ? 'حالة مباشرة لمنصة S&R CoreSync: الموقع، واجهة الاستفسارات، قاعدة البيانات، البريد (SPF · DKIM · DMARC) وصندوق المؤسسة.'
        : 'Live status of the S&R CoreSync platform: website, lead API, database, mail authentication (SPF · DKIM · DMARC) and the corporate mailbox.');
    }
    var url = new URL(location.href);
    if (lang === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    history.replaceState(null, '', url);
    if (lastState) render(lastState);
  }

  function setCard(key, state, value, detail) {
    var card = document.querySelector('.card[data-key="' + key + '"]');
    if (!card) return;
    card.setAttribute('data-state', state);
    var valueNode = card.querySelector('.value');
    valueNode.classList.remove('skeleton');
    valueNode.textContent = value;
    if (detail) card.querySelector('.detail').textContent = detail;
  }

  function tag(id, state, label) {
    var node = document.getElementById(id);
    if (!node) return;
    node.className = 'tag ' + (state === 'ok' ? 'ok' : state === 'warn' ? 'warn' : state === 'bad' ? 'bad' : 'idle');
    node.textContent = label;
  }

  var lastState = null;

  function render(state) {
    lastState = state;
    var banner = document.getElementById('banner');
    banner.setAttribute('data-state', state.level);
    document.getElementById('bannerTitle').textContent = t(state.level === 'ok' ? 'allOk' : state.level === 'bad' ? 'down' : 'degraded');
    document.getElementById('bannerSub').textContent = t(state.level === 'ok' ? 'allOkSub' : state.level === 'bad' ? 'downSub' : 'degradedSub');

    setCard('site', state.site.ok ? 'ok' : 'bad', state.site.ok ? t('up') : t('downv'), t('siteDetail'));
    setCard('api', state.api.ok ? 'ok' : 'bad', state.api.value, state.api.detail);
    setCard('db', state.db.ok ? 'ok' : 'bad', state.db.ok ? t('up') : t('downv'), t('dbDetail'));
    setCard('alerts', state.alerts.ok ? 'ok' : 'warn', state.alerts.value, state.alerts.detail);
    setCard('mail', state.mail.ok ? 'ok' : 'bad', state.mail.ok ? t('pass') : t('missing'), t('mailDetail', { mx: state.mail.primary || '—' }));
    setCard('mailbox', state.mailbox.state, state.mailbox.value, t('mailboxDetail'));

    var dns = state.dns || {};
    document.getElementById('rowMx').textContent = dns.mx || '—';
    document.getElementById('rowSpf').textContent = dns.spf || '—';
    document.getElementById('rowDkim').textContent = dns.dkim || '—';
    document.getElementById('rowDmarc').textContent = dns.dmarc || '—';
    tag('tagMx', dns.mxOk ? 'ok' : 'bad', dns.mxOk ? t('pass') : t('missing'));
    tag('tagSpf', dns.spfOk ? 'ok' : 'bad', dns.spfOk ? t('pass') : t('missing'));
    tag('tagDkim', dns.dkimOk ? 'ok' : 'bad', dns.dkimOk ? t('pass') : t('missing'));
    tag('tagDmarc', dns.dmarcOk ? 'ok' : 'bad', dns.dmarcOk ? t('pass') : t('missing'));

    var hint = document.getElementById('dnsHint');
    if (state.dns) {
      hint.hidden = false;
      hint.setAttribute('data-tone', state.mail.ok ? 'ok' : 'bad');
      hint.textContent = t(state.mail.ok ? 'hintOk' : 'hintBad');
    }

    var stamp = new Date(state.at);
    document.getElementById('stamp').textContent = t('stampNow', {
      t: stamp.toLocaleTimeString(lang === 'ar' ? 'ar-NL' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });
  }

  async function getJSON(url) {
    var res = await fetch(url, { cache: 'no-store', mode: 'cors' });
    // 503 still carries a JSON body (ok:false + whatever resolved), and showing
    // that is better than blanking the whole panel on one slow lookup.
    var type = res.headers.get('content-type') || '';
    if (type.indexOf('json') === -1) throw new Error('http-' + res.status);
    return res.json();
  }

  async function checkSite() {
    try {
      // HEAD on our own origin: proves the Pages deployment is serving HTML.
      var res = await fetch('./?status-probe=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
      return { ok: res.ok };
    } catch (err) {
      return { ok: false };
    }
  }

  async function run() {
    var button = document.getElementById('refresh');
    button.disabled = true;

    var health = null;
    var dns = null;
    var mailbox = null;
    var site = await checkSite();

    try { health = await getJSON(API + '/health'); } catch (err) { health = null; }
    try { dns = await getJSON(API + '/mail/dns?domain=sr-coresync.com'); } catch (err) { dns = null; }
    try { mailbox = await getJSON(API + '/mail/check?deep=1'); } catch (err) { mailbox = null; }

    var apiOk = !!(health && health.status === 'ok');
    var dbOk = !!(health && health.d1);
    var alertsOk = !!(health && health.telegram === 'on');
    var dnsData = dns ? {
      mx: (dns.mx || []).map(function (row) { return row.priority + ' ' + row.host; }).join(' · ') || null,
      spf: dns.spf, dkim: dns.dkim, dmarc: dns.dmarc,
      mxOk: !!dns.primaryMx && dns.primaryMx.indexOf('purelymail') !== -1,
      spfOk: !!dns.spf && dns.spf.indexOf('_spf.purelymail.com') !== -1,
      dkimOk: !!dns.dkim,
      dmarcOk: !!dns.dmarc && dns.dmarc.indexOf('v=DMARC1') === 0
    } : {};
    var mailOk = !!(dns && dns.ok);

    var mailboxState = 'warn';
    var mailboxValue = t('unverified');
    if (mailbox && mailbox.configured && mailbox.verified) {
      mailboxState = 'ok';
      mailboxValue = t('verified');
    } else if (mailbox && mailbox.configured && mailbox.reason === 'throttled') {
      // Someone authenticated within the last five minutes: alive, not re-proven now.
      mailboxState = 'ok';
      mailboxValue = t('verifiedRecently');
    } else if (mailbox && mailbox.configured) {
      mailboxState = 'bad';
      mailboxValue = t('unverified');
    } else {
      mailboxState = 'warn';
      mailboxValue = t('inactive');
    }

    var level = 'ok';
    if (!site.ok || !apiOk) level = 'bad';
    else if (!dbOk || !mailOk) level = 'degraded';

    render({
      at: Date.now(),
      level: level,
      site: site,
      api: {
        ok: apiOk,
        value: apiOk ? t('up') : t('downv'),
        detail: apiOk ? t('apiDetail', { v: health.version, d1: health.d1 ? t('active') : t('inactive') }) : '—'
      },
      db: { ok: dbOk },
      alerts: {
        ok: alertsOk,
        value: alertsOk ? t('active') : t('inactive'),
        detail: health ? t('alertsDetail', {
          t: health.telegram === 'on' ? t('active') : t('inactive'),
          e: health.emailChannel && health.emailChannel !== 'none' ? health.emailChannel : t('inactive')
        }) : '—'
      },
      mail: { ok: mailOk, primary: dns && dns.primaryMx },
      mailbox: { state: mailboxState, value: mailboxValue },
      dns: dnsData
    });

    document.getElementById('localNote').textContent = t('localOk');    button.disabled = false;
  }

  document.querySelectorAll('.langbtns button').forEach(function (button) {
    button.addEventListener('click', function () { applyLang(button.getAttribute('data-lang')); });
  });
  document.getElementById('refresh').addEventListener('click', run);

  applyLang(lang);
  run();
  setInterval(run, 60000);
})();
