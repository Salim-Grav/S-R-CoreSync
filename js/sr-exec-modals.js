/* S&R CoreSync — shared executive modals for locale portals.
   The root index.html owns the canonical booking/cinema markup. Locale pages
   clone those two nodes at runtime, so structure and hooks stay in one place.
   sr-ui-i18n.js then translates the Arabic literals into the page language. */
(function () {
  'use strict';
  if (window.__SrExecModals) { return; }
  window.__SrExecModals = true;

  var script = document.currentScript;
  var MODAL_IDS = ['founderCinemaModal', 'executiveBookingModal', 'legacyBookingModal', 'srCheckoutModal'];
  var BLOCK_IDS = ['projectModalKpiBox', 'projectModalTechPills', 'srEuropeanComplianceRibbon', 'demo-sync-banner', 'voicePlannerStatus'];
  var INLINE_IDS = ['socialCheckoutItemTitle'];

  // Root-owned modals are cloned into locale pages. Their `./assets/...` URLs
  // resolve against the locale document (e.g. /de/assets/...), so rewrite them
  // to the root document URL before insertion.
  function rewriteAssets(node, baseUrl) {
    if (!node) { return; }
    var selector = 'img[src], source[src], video[poster], audio[src]';
    node.querySelectorAll(selector).forEach(function (el) {
      ['src', 'poster'].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (!value || /^(https?:|mailto:|tel:|#|data:|blob:|\/)/.test(value)) { return; }
        if (value.indexOf('./assets/') === 0 || value.indexOf('assets/') === 0) {
          el.setAttribute(attr, new URL(value, baseUrl).href);
        }
      });
    });
  }

  var I18N_MAP = {
    'السجل التجاري الهولندي (KVK):': { en: 'Dutch Chamber of Commerce (KVK):', nl: 'KvK-nummer:' },
    'الرقم الضريبي الأوروبي (BTW):': { en: 'EU VAT Number (BTW):', nl: 'BTW-nummer:' },
    'المقر الرئيسي للشركة:': { en: 'Headquarters:', nl: 'Hoofdkantoor:' },
    'معايير الأمان والامتثال:': { en: 'Security & Compliance Standards:', nl: 'Compliance-standaarden:' },
    'اتفاقية مستوى الخدمة:': { en: 'Service Level Agreement:', nl: 'Service Level Agreement:' },
    'تمت مزامنة بياناتك من المنصة السحابية التجريبية بنجاح!': { en: 'Your data has been synced from the trial cloud platform!', nl: 'Uw gegevens zijn gesynchroniseerd vanaf het proefcloudplatform!' },
    'تم ملء نوع الخدمة والميزانية ونبذة المشروع تلقائياً بناءً على ما اخترته في الجلسة التجريبية.': { en: 'Service type, budget, and project summary were auto-filled based on your trial session selections.', nl: 'Servicetype, budget en projectomschrijving zijn automatisch ingevuld op basis van uw keuzes in de proefsessie.' },
    'إرســـال الطلـــب الآن': { en: 'Place Order Now', nl: 'Bestelling nu plaatsen' },
    'معدل التحويل ونمو الزوار': { en: 'Conversion Rate & Visitor Growth', nl: 'Conversiepercentage & Bezoekersgroei' },
    'سرعة الاستجابة ومؤشرات الأداء الأساسية': { en: 'Response Speed & Core Performance Indicators', nl: 'Responsiviteitssnelheid & Kernprestatie-indicatoren' },
    'معدل نمو المبيعات والإيرادات': { en: 'Sales & Revenue Growth Rate', nl: 'Verkoop- en Omzetgroei' },
    'إغلاق': { en: 'Close', nl: 'Sluiten' },
    'عرض دراسة الحالة وعائد الاستثمار (ROI)': { en: 'Case Study & ROI Overview', nl: 'Case Study & ROI Overzicht' },
    'مؤشرات الأداء المالي والتقني المحققة': { en: 'Achieved Financial & Technical Performance Indicators', nl: 'Behaalde Financiële & Technische Prestatie-indicatoren' },
    'بوابة العملاء وتتبع المشاريع الحية': { en: 'Client Portal & Live Project Tracking', nl: 'Klantportal & Live Projecttracering' },
    'بوابة العميل الآمنة (Client Portal)': { en: 'Secure Client Portal (Client Portal)', nl: 'Veilige Klantportal (Klantportal)' },
    'استعلام عام سريع': { en: 'Quick Public Lookup', nl: 'Snelle publieke opzoekopdracht' },
    'أدخل رمز المشروع الخاص بك للاطلاع على تقدم الإنجاز العام': { en: 'Enter your project code to view overall progress', nl: 'Voer uw projectcode in voor algehele voortgang' },
    'بحث': { en: 'Search', nl: 'Zoeken' },
    'محسّن التكلفة السحابية': { en: 'Cloud Cost Optimizer', nl: 'Cloudkostenoptimalisator' },
    'حرّك الأشرطة لمحاكاة البنية التحتية الحالية وقارن مع الحل السحابي المُحسَّن': { en: 'Drag sliders to simulate current infrastructure and compare with optimized cloud solution', nl: 'Schuif schuiven om huidige infrastructuur te simuleren en te vergelijken met geoptimaliseerde cloudoplossing' },
    'عدد المستخدمين / المقاعد الشهرية': { en: 'Number of users / monthly seats', nl: 'Aantal gebruikers / maandelijkse zitplaatsen' },
    'تكلفة الخوادم الحالية (شهرياً)': { en: 'Current server costs (monthly)', nl: 'Huidige serverkosten (maandelijks)' },
    'التقنيات ومعايير الأمان المعتمدة:': { en: 'Technologies & Security Standards Adopted:', nl: 'Geadopteerde technologieën & beveiligingsnormen:' },
    'ساعات العمل اليدوي أسبوعياً': { en: 'Manual work hours per week', nl: 'Handmatige werkuren per week' },
    '20 ساعة': { en: '20 hours', nl: '20 uur' },
    'التكلفة الحالية': { en: 'Current cost', nl: 'Huidige kosten' },
    'شهرياً / monthly': { en: 'Monthly', nl: 'Maandelijks' },
    'مع CoreSync Cloud': { en: 'With CoreSync Cloud', nl: 'Met CoreSync Cloud' },
    'الوفر المحقق سنوياً': { en: 'Annual savings achieved', nl: 'Jaarlijkse besparing behaald' },
    'estimated annual savings · توفير تقديري سنوي': { en: 'Estimated annual savings', nl: 'Geschatte jaarlijkse besparing' },
    'احصل على عرض سعر مخصص': { en: 'Get a custom quote', nl: 'Vraag een op maat gemaakte offerte aan' },
    'مقارنة معتمدة • 2026': { en: 'Certified comparison • 2026', nl: 'Gecertificeerde vergelijking • 2026' },
    'مقارنة ميزات باقات الاستوديو والأنظمة المؤسسية': { en: 'Studio package & enterprise system feature comparison', nl: 'Studiopakket & enterprise systeem functievergelijking' },
    'المنشأة / العميل:': { en: 'Organization / Client:', nl: 'Organisatie / Klant:' },
    'تصدير جدول المقارنة PDF': { en: 'Export comparison table PDF', nl: 'Vergelijkingstabel exporteren naar PDF' },
    'الميزة والقدرة التقنية': { en: 'Feature & technical capability', nl: 'Functie & technische capaciteit' },
    'تثبيت التطبيق': { en: 'Install App', nl: 'App installeren' },
    'استعراض سينمائي عالي الدقة • دقة 4K فائقة': { en: 'Cinematic Showcase • 4K Ultra HD', nl: 'Cinematische Showcase • 4K Ultra HD' },
    'م. محمد سليم عزيزة': { en: 'Eng. Mohamed Salim Azizah', nl: 'Ing. Mohamed Salim Azizah' },
    'المسؤول التقني وهندسة الأنظمة': { en: 'Technical Lead & Systems Engineering', nl: 'Technisch Leider & Systeemengineering' },
    'م. سليم عزيزة': { en: 'Eng. Salim Azizah', nl: 'Ing. Salim Azizah' },
    'أ. رائد كعكة': { en: 'Mr. Raed Ka\'ka', nl: 'Dhr. Raed Ka\'ka' },
    'المطور المسؤول عن بناء وتحديث المنظومات والحلول البرمجية المتكاملة لكبرى الشركات والمؤسسات. نعمل على تقديم بنية رقمية سحابية متقدمة تشمل تطبيقات الهواتف الذكية، المنصات الرقمية السريعة، وأنظمة الذكاء الاصطناعي المخصصة لمساعدة عملائنا على تحقيق أقصى كفاءة تشغيلية.': { en: 'The developer responsible for building and updating integrated systems and software solutions for major companies and institutions. We deliver advanced cloud-native digital infrastructure including mobile apps, high-speed digital platforms, and custom AI systems to help our clients achieve maximum operational efficiency.', nl: 'De ontwikkelaar die verantwoordelijk is voor het bouwen en bijwerken van geïntegreerde systemen en softwareoplossingen voor grote bedrijven en instellingen. Wij leveren geavanceerde digitale cloudinfrastructuur, waaronder mobiele apps, snelle digitale platforms en op maat gemaakte AI-systemen om onze klanten te helpen maximale operationele efficiëntie te bereiken.' },
    'تواصل تنفيذي مباشر': { en: 'Direct Executive Contact', nl: 'Directe Directiecontact' },
    'حجز استشارة تنفيذية خاصة مع المؤسسين': { en: 'Book a Private Executive Consultation with the Founders', nl: 'Boek een privé-executieve consultatie met de oprichters' },
    'جلسة استراتيجية مغلقة مع الشركاء المؤسسين': { en: 'Closed Strategic Session with Founding Partners', nl: 'Gesloten strategische sessie met oprichters' },
    'حدد مستشارك التنفيذي واطرح تحديات شركتك التقنية والمالية لمناقشتها مباشرة.': { en: 'Select your executive advisor and discuss your company\'s technical and financial challenges directly.', nl: 'Selecteer uw uitvoerend adviseur en bespreek de technische en financiële uitdagingen van uw bedrijf direct.' },
    'م. محمد سليم عزيزة • استشارة تنفيذية خاصة': { en: 'Eng. Mohamed Salim Azizah • Private Executive Consultation', nl: 'Ing. Mohamed Salim Azizah • Privé-executief consult' },
    'رسالة ترحيبية وتوجيهية مباشرة من القيادة قبل حجز جلستك الاستراتيجية': { en: 'Welcome and guidance message from leadership before booking your strategic session', nl: 'Welkom- en begeleidingsbericht van het leiderschap voordat u uw strategische sessie boekt' },
    'استمع للرسالة الصوتية': { en: 'Listen to the voice message', nl: 'Luister naar het spraakbericht' },
    'اختر المستشار التنفيذي المطلوب للجلسة:': { en: 'Select the required executive advisor for the session:', nl: 'Selecteer de vereiste uitvoerend adviseur voor de sessie:' },
    'كبير مهندسي السحابة والذكاء الاصطناعي': { en: 'Senior Cloud & AI Engineer', nl: 'Senior Cloud & AI Engineer' },
    'المسؤول التنفيذي للعمليات وتطوير الأعمال': { en: 'Chief Operations & Business Development Officer', nl: 'Chief Operations & Business Development Officer' },
    'جلسة مشتركة مع كلا الشريكين المؤسسين': { en: 'Joint session with both founding partners', nl: 'Gezamenlijke sessie met beide oprichters' },
    'جلسة استراتيجية شاملة (هندسة برمجية + حوكمة مالية)': { en: 'Comprehensive Strategic Session (Software Engineering + Financial Governance)', nl: 'Uitgebreide strategische sessie (Software engineering + Financieel beheer)' },
    'اسم المسؤول / صاحب القرار *': { en: 'Executive / Decision Maker Name *', nl: 'Naam leidinggevende / beslisser *' },
    'اسم الشركة أو المؤسسة *': { en: 'Company or Organization Name *', nl: 'Bedrijfs- of organisatienaam *' },
    'رقم الواتساب / الهاتف المباشر *': { en: 'WhatsApp / Direct Phone Number *', nl: 'WhatsApp / Direct telefoonnummer *' },
    'نوع الاستشارة / الاجتماع *': { en: 'Consultation / Meeting Type *', nl: 'Type consultatie / vergadering *' },
    'طلب هوية بصرية / موقع ويب / متجر إلكتروني': { en: 'Brand Identity / Website / Online Store Request', nl: 'Aanvraag huisstijl / website / online winkel' },
    'اجتماع مرئي مباشر (Google Meet / Teams)': { en: 'Live Video Meeting (Google Meet / Teams)', nl: 'Live videovergadering (Google Meet / Teams)' },
    'اتصال هاتفي مباشر عبر الواتساب': { en: 'Direct Phone Call via WhatsApp', nl: 'Direct telefoongesprek via WhatsApp' },
    'استشارة حضورية بمقر المؤسسة (أوروبا / هولندا)': { en: 'In-person Consultation at Office (Europe / Netherlands)', nl: 'Persoonlijk consult op kantoor (Europa / Nederland)' },
    'الباقة المستهدفة (اختياري)': { en: 'Target Package (Optional)', nl: 'Doelpakket (Optioneel)' },
    'لم أحدد بعد — أرغب بالتوجيه والاستشارة': { en: 'Not decided yet — I want guidance and consultation', nl: 'Nog niet beslist — ik wil begeleiding en advies' },
    'باقة الهوية البصرية المتكاملة — €590': { en: 'Complete Brand Identity Package — €590', nl: 'Complete huisstijlpakket — €590' },
    'باقة المواقع الفاخرة عالية الأداء — €980': { en: 'High-Performance Luxury Website Package — €980', nl: 'Hoge prestaties luxe websitepakket — €980' },
    'باقة المتاجر الرقمية المتكاملة — €1,450': { en: 'Complete Digital Store Package — €1,450', nl: 'Complete digitale winkelpakket — €1.450' },
    '⭐ باقة الانطلاق الرقمي الشاملة (توفير €1,030) — €1,990': { en: '⭐ Comprehensive Digital Launch Package (Save €1,030) — €1,990', nl: '⭐ Uitgebreid digitaal lanceerpakket (bespaar €1.030) — €1.990' },
    'تحديد الباقة يُسرّع إعداد عرض السعر النهائي وبدء التنفيذ.': { en: 'Selecting a package speeds up final quote preparation and implementation start.', nl: 'Het selecteren van een pakket versnelt de voorbereiding van de definitieve offerte en de start van de implementatie.' },
    'تاريخ الجلسة المفضل (اختياري)': { en: 'Preferred Session Date (Optional)', nl: 'Voorkeursdatum sessie (Optioneel)' },
    'الفترة الزمنية المفضلة *': { en: 'Preferred Time Slot *', nl: 'Voorkeurstijdstip *' },
    'فترة صباحية (10:00 - 12:00 CET)': { en: 'Morning Slot (10:00 - 12:00 CET)', nl: 'Ochtendslot (10:00 - 12:00 CET)' },
    'فترة ظهيرة (13:00 - 15:00 CET)': { en: 'Afternoon Slot (13:00 - 15:00 CET)', nl: 'Namiddagslot (13:00 - 15:00 CET)' },
    'فترة مسائية (16:00 - 18:00 CET)': { en: 'Evening Slot (16:00 - 18:00 CET)', nl: 'Avondslot (16:00 - 18:00 CET)' },
    'مرن (أقرب موعد متاح لدى المستشار)': { en: 'Flexible (earliest available with advisor)', nl: 'Flexibel (vroegst beschikbaar bij adviseur)' },
    'محاور الاستشارة المطلوبة (اختياري)': { en: 'Required Consultation Topics (Optional)', nl: 'Benodigde consultatie-onderwerpen (Optioneel)' },
    'تأكيد وإرسال طلب جلسة الـ VIP عبر الواتساب المباشر': { en: 'Confirm & Send VIP Session Request via Direct WhatsApp', nl: 'Bevestig & stuur VIP-sessieverzoek via directe WhatsApp' },
    '📧 إرسال الطلب فوراً عبر البريد الإلكتروني (info@sr-coresync.com)': { en: '📧 Send request immediately via email (info@sr-coresync.com)', nl: '📧 Verstuur verzoek onmiddellijk via e-mail (info@sr-coresync.com)' },
    'استشارة مباشرة مع الإدارة العليا': { en: 'Direct Consultation with Senior Management', nl: 'Direct advies met het senior management' },
    'حجز جلسة استشارية تنفيذية خاصة': { en: 'Book a Private Executive Consulting Session', nl: 'Boek een privé-executief adviesgesprek' },
    'جلسة مغلقة مدتها 30 دقيقة مع الشركاء المؤسسين لمراجعة البنية التقنية لشركتك، خطط التكامل المالي، وفرص الأتمتة لخفض التكاليف ومضاعفة العوائد.': { en: 'A closed 30-minute session with the founding partners to review your company technical architecture, financial integration plans, and automation opportunities to reduce costs and multiply returns.', nl: 'Een besloten sessie van 30 minuten met de oprichtende partners om de technische architectuur van uw bedrijf, financiële integratieplannen en automatiseringskansen te bespreken om kosten te verlagen en het rendement te vermenigvuldigen.' },
    'اختر المستشار التنفيذي للجلسة:': { en: 'Select the executive advisor for the session:', nl: 'Selecteer de uitvoerend adviseur voor de sessie:' },
    'جلسة مشتركة (S & R)': { en: 'Joint Session (S & R)', nl: 'Gezamenlijke sessie (S & R)' },
    'استشارة تقنية وهندسة أنظمة ومالية': { en: 'Technical, Systems & Financial Consulting', nl: 'Technische, systeem- en financiële consultancy' },
    'م. محمد سليم': { en: 'Eng. Mohamed Salim', nl: 'Ing. Mohamed Salim' },
    'أ. محمد رائد': { en: 'Mr. Mohamed Raed', nl: 'Dhr. Mohamed Raed' },
    'المسؤول التقني // هندسة البرمجيات والذكاء الاصطناعي': { en: 'Technical Lead // Software Engineering & AI', nl: 'Technisch leider // Software engineering & AI' },
    'المسؤول المالي // أنظمة المؤسسات والاستشارات المالية': { en: 'Financial Lead // Enterprise Systems & Financial Advisory', nl: 'Financieel leider // Enterprise systemen & financieel advies' },
    'الاسم الكامل والمنصب *': { en: 'Full Name and Position *', nl: 'Volledige naam en functie *' },
    'اسم الشركة ومقرها *': { en: 'Company Name and Location *', nl: 'Bedrijfsnaam en vestigingsplaats *' },
    'رقم الواتساب أو الهاتف *': { en: 'WhatsApp or Phone Number *', nl: 'WhatsApp- of telefoonnummer *' },
    'قناة الاجتماع المفضلة *': { en: 'Preferred Meeting Channel *', nl: 'Voorkeursvergaderkanaal *' },
    'اليوم المفضل *': { en: 'Preferred Day *', nl: 'Voorkeursdag *' },
    'التوقيت المفضل *': { en: 'Preferred Time *', nl: 'Voorkeurstijd *' },
    'Google Meet (مرئي)': { en: 'Google Meet (Video)', nl: 'Google Meet (Video)' },
    'Zoom Cloud (مرئي)': { en: 'Zoom Cloud (Video)', nl: 'Zoom Cloud (Video)' },
    'مكالمة واتساب صوتية مباشرة': { en: 'Live WhatsApp Voice Call', nl: 'Live WhatsApp spraakgesprek' },
    'مكالمة هاتفية دولية': { en: 'International Phone Call', nl: 'Internationaal telefoongesprek' },
    '11:00 صباحًا (توقيت أوروبا / أمستردام)': { en: '11:00 AM (Europe / Amsterdam Time)', nl: '11:00 uur (Europese / Amsterdamse tijd)' },
    '02:00 ظهرًا (توقيت أوروبا / أمستردام)': { en: '2:00 PM (Europe / Amsterdam Time)', nl: '14:00 uur (Europese / Amsterdamse tijd)' },
    '05:00 مساءً (توقيت الرياض والخليج)': { en: '5:00 PM (Riyadh / Gulf Time)', nl: '17:00 uur (Riyadh / Golf-tijd)' },
    '08:00 مساءً (توقيت الرياض والخليج)': { en: '8:00 PM (Riyadh / Gulf Time)', nl: '20:00 uur (Riyadh / Golf-tijd)' },
    'تأكيد الموعد وإرسال الطلب فورًا 📅': { en: 'Confirm appointment and send request immediately 📅', nl: 'Afspraak bevestigen en verzoek onmiddellijk verzenden 📅' },
    'إلغاء': { en: 'Cancel', nl: 'Annuleren' },
    'بوابة الدفع والتسوية الرقمية 2026 • Live EU Payment Gateway': { en: 'Digital Payment & Settlement Gateway 2026 • Live EU Payment Gateway', nl: 'Digitale betalings- & afwikkelingsgateway 2026 • Live EU-betaalgateway' },
    'الدفع الآمن وتأكيد التعاقد المباشر': { en: 'Secure Payment & Direct Contract Confirmation', nl: 'Veilige betaling en directe contractbevestiging' },
    'امتثال مصرفي لمعايير PCI-DSS وتشفير AES-256 مع تسوية فورية عبر بنوك هولندا وبطاقات الدفع الأوروبية.': { en: 'PCI-DSS banking compliance and AES-256 encryption with instant settlement via Dutch banks and European payment cards.', nl: 'PCI-DSS-banknaleving en AES-256-encryptie met directe afwikkeling via Nederlandse banken en Europese betaalkaarten.' },
    'تأكيد الدفع والتسوية الفورية 🔒': { en: 'Confirm Payment & Instant Settlement 🔒', nl: 'Betaling bevestigen en direct afwikkelen 🔒' },
    'الباقة المختارة:': { en: 'Selected Package:', nl: 'Geselecteerd pakket:' },
    'رسمية معتمدة 2026': { en: 'Certified Official 2026', nl: 'Gecertificeerd officieel 2026' },
    'باقة التأسيس السيادي للسوشيال ميديا وهوية الـ 8K الملكية': { en: 'Sovereign Social Media Setup & 8K Brand Identity Package', nl: 'Soevereine socialmedia-setup & 8K merkidentiteitspakket' },
    'المبلغ الإجمالي (صافي الفاتورة):': { en: 'Total Amount (Net Invoice):', nl: 'Totaalbedrag (Netto factuur):' },
    'اختر وسيلة الدفع المفضلة:': { en: 'Choose your preferred payment method:', nl: 'Kies uw favoriete betaalmethode:' },
    'iDEAL (هولندا)': { en: 'iDEAL (Netherlands)', nl: 'iDEAL (Nederland)' },
    'بطاقة ائتمان / Stripe': { en: 'Credit Card / Stripe', nl: 'Creditcard / Stripe' },
    'فاتورة BTW رسمية': { en: 'Official BTW Invoice', nl: 'Officiële BTW-factuur' }
  };

  function getPageLang() {
    const docLang = (document.documentElement.lang || document.documentElement.getAttribute('data-page-language') || '').toLowerCase();
    if (docLang.startsWith('nl') || window.location.pathname.includes('/nl/')) return 'nl';
    if (docLang.startsWith('en') || window.location.pathname.includes('/en/')) return 'en';
    return 'ar';
  }

  function translateNode(node, lang) {
  if (!node || lang === 'ar') return;
  (function traverse(el) {
    if (el.nodeType === 3) {
      var text = el.nodeValue;
      if (!text) return;
      var trimmed = text.replace(/\s+/g, ' ').trim();
      if (!trimmed) return;
      var entry = I18N_MAP[trimmed];
      if (entry && entry[lang]) {
        el.nodeValue = entry[lang];
      }
    } else if (el.nodeType === 1) {
      if (el.getAttribute('aria-label')) {
        var al = el.getAttribute('aria-label').replace(/\s+/g, ' ').trim();
        var entry = I18N_MAP[al];
        if (entry && entry[lang]) el.setAttribute('aria-label', entry[lang]);
      }
      if (el.getAttribute('title')) {
        var t = el.getAttribute('title').replace(/\s+/g, ' ').trim();
        var entry = I18N_MAP[t];
          if (entry && entry[lang]) el.setAttribute('title', entry[lang]);
        }
        var child = el.firstChild;
        while (child) { traverse(child); child = child.nextSibling; }
      }
    })(node);
  }

  function inject() {
    if (!script) { return; }
    var rootUrl = new URL('../../index.html', script.src).href;
    fetch(rootUrl, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) { throw new Error('root unavailable'); }
        return response.text();
      })
      .then(function (html) {
        var rootDoc = new DOMParser().parseFromString(html, 'text/html');
        MODAL_IDS.forEach(function (id) {
          if (document.getElementById(id)) { return; }
          var source = rootDoc.getElementById(id);
          if (!source) { return; }
          var node = source.cloneNode(true);
          rewriteAssets(node, rootUrl);
          translateNode(node, getPageLang());
          document.body.appendChild(node);
        });

        function placeBlock(id, node) {
          if (id === 'projectModalKpiBox' || id === 'projectModalTechPills') {
            var host = document.getElementById('projectModal');
            if (!host) { document.body.appendChild(node); return; }
            var anchor = document.getElementById('projectModalQuote');
            if (anchor && anchor.parentNode) { anchor.parentNode.insertBefore(node, anchor.nextSibling); }
            else { host.appendChild(node); }
            return;
          }
          if (id === 'voicePlannerStatus') {
            var vm = document.getElementById('aiVoicePlannerModal');
            if (vm) { vm.appendChild(node); return; }
          }
          if (id === 'srEuropeanComplianceRibbon') {
            var about = document.getElementById('about');
            if (about) { about.appendChild(node); return; }
          }
          if (id === 'demo-sync-banner') {
            var contact = document.getElementById('contact');
            if (contact) { contact.insertBefore(node, contact.firstChild); return; }
          }
          document.body.appendChild(node);
        }

        BLOCK_IDS.forEach(function (id) {
          if (document.getElementById(id)) { return; }
          var source = rootDoc.getElementById(id);
          if (!source) { return; }
          var node = source.cloneNode(true);
          if (id === 'projectModalTechPills') {
            var box = source.closest('.project-tech-box');
            if (box) { node = box.cloneNode(true); }
          }
          rewriteAssets(node, rootUrl);
          translateNode(node, getPageLang());
          placeBlock(id, node);
        });

        INLINE_IDS.forEach(function (id) {
          if (document.getElementById(id)) { return; }
          var modal = document.getElementById('srCheckoutModal');
          var source = rootDoc.getElementById(id);
          if (modal && source) { var clone = source.cloneNode(true); translateNode(clone, getPageLang()); modal.appendChild(clone); }
        });

        window.dispatchEvent(new CustomEvent('sr-exec-modals-ready'));
        translatePage();
      })
      .catch(function () { /* keep the locale static shell; no false failure */ });
  }

  // Full-page translation pass: catches Arabic content injected by other scripts
  // (e.g. enterprise-suite.min.js) that runs after sr-exec-modals.js.
  function translatePage() {
    var lang = getPageLang();
    if (lang === 'ar') return;
    var traverse = function(el) {
      if (el.nodeType === 3) {
        var text = el.nodeValue;
        if (!text) return;
        var trimmed = text.replace(/\s+/g, ' ').trim();
        if (!trimmed) return;
        var entry = I18N_MAP[trimmed];
        if (entry && entry[lang]) {
          el.nodeValue = entry[lang];
        }
      } else if (el.nodeType === 1) {
        if (el.getAttribute('aria-label')) {
          var al = el.getAttribute('aria-label').replace(/\s+/g, ' ').trim();
          var entry = I18N_MAP[al];
          if (entry && entry[lang]) el.setAttribute('aria-label', entry[lang]);
        }
        if (el.getAttribute('title')) {
          var t = el.getAttribute('title').replace(/\s+/g, ' ').trim();
          var entry = I18N_MAP[t];
          if (entry && entry[lang]) el.setAttribute('title', entry[lang]);
        }
        var child = el.firstChild;
        while (child) { traverse(child); child = child.nextSibling; }
      }
    };
    traverse(document.body);

    // ID-based full-text match: catches text split across multiple text nodes (e.g. cinemaBioText)
    document.querySelectorAll('[id]').forEach(function (el) {
      var tc = el.textContent;
      if (!tc) return;
      var trimmed = tc.replace(/\s+/g, ' ').trim();
      if (!trimmed) return;
      var entry = I18N_MAP[trimmed];
      if (entry && entry[lang]) {
        el.textContent = entry[lang];
      }
    });
  }

  // Delayed full-page pass to catch late-injected Arabic (e.g. enterprise-suite.min.js)
  setTimeout(translatePage, 1500);

  // MutationObserver: re-translate any new Arabic content injected dynamically
  if (window.MutationObserver) {
    new MutationObserver(function (mutations) {
      var shouldTranslate = false;
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.querySelectorAll) {
            shouldTranslate = true;
          }
          if (n.nodeType === 3 && /[\u0600-\u06FF]/.test(n.nodeValue || '')) {
            shouldTranslate = true;
          }
        });
      });
      if (shouldTranslate) { setTimeout(translatePage, 50); }
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
