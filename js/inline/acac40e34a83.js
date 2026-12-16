
        // إعداد Swiper لآراء العملاء
        let testimonialSwiper;
        document.addEventListener('DOMContentLoaded', function () {
            if (typeof Swiper !== 'undefined') {
                testimonialSwiper = new Swiper('.swiper-testimonial', {
                    slidesPerView: 1,
                    spaceBetween: 30,
                    loop: true,
                    autoplay: {
                        delay: 4500,
                        disableOnInteraction: false,
                    },
                    pagination: {
                        el: '.tf-sw-pagination',
                        clickable: true,
                    },
                    breakpoints: {
                        768: {
                            slidesPerView: 2,
                            spaceBetween: 30
                        },
                        1200: {
                            slidesPerView: 3,
                            spaceBetween: 30
                        }
                    }
                });
            }

            // تفعيل خصائص الفيديو على الهواتف والأجهزة الذكية برمجياً
            document.querySelectorAll('video').forEach(v => {
                v.setAttribute('playsinline', '');
                v.setAttribute('webkit-playsinline', '');
            });

            // ضبط لون شريط المتصفح ديناميكياً
            if (!document.querySelector('meta[name="theme-color"]')) {
                const metaTheme = document.createElement('meta');
                metaTheme.name = 'theme-color';
                metaTheme.content = '#010907';
                document.head.appendChild(metaTheme);
            }
        });

        // قاعدة بيانات کارەکان والمشاريع المختارة (Selected Work Database - عروض ومشاريع نموذجية)
        const projectsDB = {
            identity: [
                {
                    id: "omnichannel-8k",
                    name: "Omnichannel 8K Social Authority",
                    subtitle: "باقة التأسيس السيادي لقنوات السوشيال ميديا وحزمة الهوية البصرية 8K (23 أصلاً ملكياً)",
                    heroImg: "./assets/social-8k-branding/linkedin-8k/linkedin-company-cover-8k.webp",
                    tags: ["9 منصات عالمية", "دقة فائقة 8K", "قوالب فيديو 9:16", "استوديو رقمي خاص"],
                    year: "2026",
                    client: "S&R CoreSync Enterprise Service",
                    type: "خدمة تأسيس وهوية رقمية مأجورة",
                    loc: "أوروبا والشرق الأوسط",
                    preview: "social-8k-studio.html",
                    desc: "خدمة مؤسسية شاملة لتأسيس وتوثيق 9 منصات تواصل اجتماعي رسمية بالمعرف الموحد، وتصميم حزمة هوية بصرية فائقة 8K تشمل 23 أصلاً معتمداً (أغلفة، أفاتار، بطاقات إعلانية، أغلفة قصص وهايلايتس، وطبقات فيديو Master شفافة للريلز والشورتس 9:16 مع قالب مناطق الأمان)، مع تزويد العميل ببوابة استوديو رقمية خاصة لمعاينة وتحميل الأصول بضغطة زر واحدة.",
                    quote: "حضور رقمي استثنائي يمنح شركتك هيبة ومصداقية فورية ويضاعف تفاعل وثقة العملاء والشركاء من اللحظة الأولى.",
                    kpiConversion: '+280%', kpiSpeed: '48 ساعة تسليم', kpiSales: '+5.4x مصداقية وتفاعل',
                    techs: ['8K UHD Assets', '9 Unified Platforms', 'Video Shorts 9:16 Overlays', 'Interactive Studio Portal'],
                    gallery: [
                        "./assets/social-8k-branding/linkedin-8k/linkedin-company-cover-8k.webp",
                        "./assets/social-8k-branding/youtube-8k/youtube-channel-banner-8k.webp",
                        "./assets/social-8k-branding/universal-8k/sr-coresync-profile-avatar-8k.webp"
                    ]
                },
                {
                    id: "sarlor",
                    name: "SARLOR",
                    subtitle: "هوية بصرية لمطعم وفطائر سورية في هولندا",
                    heroImg: "./assets/work-3.webp",
                    tags: ["الهوية البصرية", "تصميم الشعار", "تصميم العبوات والتغليف"],
                    year: "2024",
                    client: "SARLOR",
                    type: "هوية بصرية",
                    loc: "هولندا",
                    preview: null,
                    desc: "صممت الهوية البصرية لمطعم Sarlor السوري في هولندا والمتخصص في الفطائر والمناقيش والبيتزا الشرق أوسطية. يتضمن الشعار حرف O مصمماً على هيئة شريحة بيتزا مع خطوط منحنية ترمز إلى السرعة والحركة لتعكس خدمة التوصيل السريع، وتمنح ألوان الأحمر والأصفر والكريمي إحساساً بالدفء والشهية وهوية عصرية وأصيلة تناسب السوق الأوروبية.",
                    quote: "نظام بصري متقن بإيقاع قوي وصور معبرة وتجربة لا تُنسى.",
                    kpiConversion: '+165%', kpiSpeed: '—', kpiSales: '+3.2x قيمة العلامة',
                    techs: ['Illustrator', 'Figma', 'Vector Identity', 'Brand Guidelines'],
                    gallery: [
                        "./assets/work-3.webp",
                        "./assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "oasis",
                    name: "Oasis",
                    subtitle: "تصميم هوية بصرية فاخرة وأدلة العلامة التجارية",
                    heroImg: "./assets/work-2.webp",
                    tags: ["هوية فاخرة", "شعار", "تغليف مخصص"],
                    year: "2024",
                    client: "Oasis Studio",
                    type: "هوية بصرية متكاملة",
                    loc: "أمستردام، هولندا",
                    preview: null,
                    desc: "بناء وتطوير هوية بصرية عصرية راقية تعكس الهدوء والفخامة والتوازن الطبيعي، مع أدلة متكاملة للعلامة التجارية وتطبيقات التغليف الرقمية والورقية الموجهة للسوق الأوروبي الممتاز.",
                    quote: "هوية بصرية ترسخ مكانة العلامة بأناقة استثنائية وانطباع فخم يدوم طويلاً.",
                    kpiConversion: '+180%', kpiSpeed: '—', kpiSales: '+2.9x انتشار وثقة',
                    techs: ['Brand Architecture', 'Figma', 'Typography System', 'Eco Packaging'],
                    gallery: [
                        "./assets/work-2.webp",
                        "./assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "toneh",
                    name: "Toneh",
                    subtitle: "هوية رقمية وتصميم علامة تجارية متعددة الوسائط",
                    heroImg: "./assets/work-1.webp",
                    tags: ["هوية رقمية", "تايبوغرافي عربي ولاتيني", "براندنج"],
                    year: "2023",
                    client: "Toneh Media",
                    type: "هوية بصرية وعلامة تجارية",
                    loc: "دبي، الإمارات",
                    preview: null,
                    desc: "تطوير هوية ديناميكية تجمع بين البساطة والجرأة، مع خطوط عربية ولاتينية متناغمة تلائم وسائط التواصل الرقمية والتطبيقات الحديثة بأعلى معايير الإخراج الجمالي.",
                    quote: "إيقاع بصري فريد ينبض بالعصرية والتجدد والتميز في الفضاء الرقمي.",
                    kpiConversion: '+210%', kpiSpeed: '—', kpiSales: '+4.1x تفاعل المنصات',
                    techs: ['Bilingual Typography', '3D Metallic Wall', 'Social Design System'],
                    gallery: [
                        "./assets/work-1.webp",
                        "./assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "lumina",
                    name: "Lumina Café",
                    subtitle: "هوية بصرية فاخرة لمحمصة وقهوة مختصة في أمستردام",
                    heroImg: "./assets/service-identity-3d.jpg",
                    tags: ["قهوة مختصة", "تغليف صديق للبيئة", "هوية تجارية"],
                    year: "2025",
                    client: "Lumina Coffee BV",
                    type: "هوية بصرية وعلامة تجارية",
                    loc: "أمستردام، هولندا",
                    preview: null,
                    desc: "ابتكار هوية بصرية دافئة تجمع بين الحداثة الأوروبية وأصالة تحميص البن الأثيوبي والكولومبي، مع خطوط طباعية نقية، وألوان ترابية مستوحاة من الطبيعة، وتصاميم أكياس تغليف مبتكرة تدعم الاستدامة.",
                    quote: "تصميم فني استثنائي يربط أصالة القهوة بالطابع الأوروبي الحديث ويعزز ولاء العملاء منذ اللحظة الأولى.",
                    kpiConversion: '+195%', kpiSpeed: '—', kpiSales: '+3.5x ولاء العملاء',
                    techs: ['Packaging Design', 'Gold Foil & Emboss', 'Retail Guidelines'],
                    gallery: [
                        "./assets/service-identity-3d.jpg",
                        "./assets/work-2.webp"
                    ]
                }
            ],
            websites: [
                {
                    id: "hintham",
                    name: "Shoarma Hintham",
                    subtitle: "متجر وتطبيق ويب للطلبات السريعة وبوابة دفع iDEAL بهولندا",
                    heroImg: "./assets/work-web-hintham.jpg",
                    tags: ["موقع وتطبيق ويب", "سلة طلبات فورية", "بوابة دفع iDEAL", "Next.js 15"],
                    year: "2025",
                    client: "Shoarma Hintham Restaurant",
                    type: "موقع وتطبيق ويب للتوصيل",
                    loc: "سيرتوخيمبوس، هولندا",
                    preview: "https://shoarma-hintham.com",
                    previewLabel: "shoarma-hintham.com",
                    desc: "تصميم وتطوير موقع إلكتروني ومنظومة طلبات طعام سريعة مع تكامل الدفع عبر iDEAL وبطاقات الائتمان، ونظام إدارة مطبخ ذكي ولوحة تحكم فورية للطلبات بدون عمولات المنصات الخارجية.",
                    quote: "رفع نسبة الطلبات المباشرة بنسبة 45% وحقق تجربة مستخدم فورية وسلسة للعملاء.",
                    kpiConversion: '+185%', kpiSpeed: '0.34s', kpiSales: '+4.2x',
                    techs: ['Next.js 15', 'iDEAL & Stripe', 'TailwindCSS', 'Kitchen WMS', 'Apple Pay'],
                    gallery: [
                        "./assets/work-web-hintham.jpg",
                        "./assets/service-website-3d.jpg",
                        "./assets/service-ecommerce-3d.jpg"
                    ]
                },
                {
                    id: "reinigung",
                    name: "NA Reinigung",
                    subtitle: "منصة حجز خدمات تنظيف احترافية وحاسبة تكلفة ذكية بألمانيا",
                    heroImg: "./assets/work-web-cleaning.jpg",
                    tags: ["منصة حجز إلكتروني", "موقع متعدد اللغات", "UI/UX فاخر", "حاسبة تكلفة"],
                    year: "2025",
                    client: "NA Reinigung GmbH",
                    type: "منصة حجز وجدولة مواعيد",
                    loc: "فرانكفورت، ألمانيا",
                    preview: "https://na-reinigung.de",
                    previewLabel: "na-reinigung.de",
                    desc: "موقع تعريفي ونظام حجز وجدولة ذكي لخدمات التنظيف السكنية والتجارية، يتيح حساب التكلفة فوراً وحجز المواعيد وأتمتة تأكيدات الحجز عبر البريد والواتساب مع واجهة أنيقة باللغة الألمانية.",
                    quote: "منصة سلسة وتصميم عصري يبعث على الثقة والاحترافية المطلقة لدى العملاء الأوروبيين.",
                    kpiConversion: '+160%', kpiSpeed: '0.29s', kpiSales: '+3.1x',
                    techs: ['React', 'Next.js', 'Booking Engine', 'WhatsApp API', 'Multilingual DE/EN/AR'],
                    gallery: [
                        "./assets/work-web-cleaning.jpg",
                        "./assets/service-website-3d.jpg"
                    ]
                },
                {
                    id: "aurora",
                    name: "AURORA Wealth",
                    subtitle: "موقع مؤسسي فائق السرعة ولوحة مؤشرات مالية تفاعلية",
                    heroImg: "./assets/service-website-3d.jpg",
                    tags: ["موقع مؤسسي فاخر", "SEO 98/100", "لوحة تحكم تفاعلية"],
                    year: "2026",
                    client: "Aurora Wealth Management",
                    type: "موقع ويب وتحسين أداء",
                    loc: "زيورخ، سويسرا",
                    preview: "https://aurora-wealth.example.com",
                    previewLabel: "aurora-wealth.com",
                    desc: "تصميم موقع مؤسسي متجاوب بالكامل مع لوحة عملاء تعرض المؤشرات المالية لحظياً، وتحسين تقني رفع تقييم الأداء إلى 98/100 مع تهيئة شاملة لمحركات البحث.",
                    quote: "موقع يبعث على الثقة ويحوّل الزوار إلى عملاء بمعدل تحويل تضاعف مرتين.",
                    kpiConversion: '+210%', kpiSpeed: '0.32s', kpiSales: '+2.8x',
                    techs: ['Next.js 15', 'Tailwind', 'Interactive Charts', 'Edge Network'],
                    gallery: [
                        "./assets/service-website-3d.jpg",
                        "./assets/service-ecommerce-3d.jpg"
                    ]
                },
                {
                    id: "aurum",
                    name: "AURUM E-Commerce",
                    subtitle: "متجر إلكتروني فاخر مع بوابات دفع أوروبية وسداد بنكي فوري",
                    heroImg: "./assets/service-ecommerce-3d.jpg",
                    tags: ["متجر إلكتروني", "بوابات دفع iDEAL / Stripe", "تصميم Dark Gold"],
                    year: "2026",
                    client: "Aurum Luxury BV",
                    type: "متجر إلكتروني عالمي",
                    loc: "أمستردام، هولندا",
                    preview: "https://aurum-store.example.com",
                    previewLabel: "aurum-store.nl",
                    desc: "تصميم وتطوير متجر إلكتروني فاخر بتجربة شراء سلسة على الجوال، مع تكامل كامل لبوابات الدفع الأوروبية (iDEAL وStripe وMollie وApple Pay)، وإدارة مخزون لحظية، وفوترة ضريبية متوافقة مع المعايير الهولندية.",
                    quote: "ارتفع معدل إتمام الشراء بنسبة 38% في الأشهر الثلاثة الأولى بفضل الدفع السريع والتصميم الواضح.",
                    kpiConversion: '+195%', kpiSpeed: '0.36s', kpiSales: '+3.8x',
                    techs: ['Next.js 15', 'iDEAL & Stripe', 'Mollie', 'Apple Pay', 'PSD2 / SCA'],
                    gallery: [
                        "./assets/service-ecommerce-3d.jpg",
                        "./assets/service-website-3d.jpg"
                    ]
                }
            ],
            erp: [
                {
                    id: "coresync",
                    name: "CoreSync Cloud ERP",
                    subtitle: "نظام إدارة الموارد وتتبع العمليات وسلاسل الإمداد السحابي",
                    heroImg: "./assets/work-1.webp",
                    tags: ["نظام ERP سحابي", "إدارة سلاسل التوريد", "أتمتة کارەکان"],
                    year: "2026",
                    client: "مجموعة تجارية لوجستية",
                    type: "نظام سحابي وERP",
                    loc: "أمستردام، هولندا",
                    preview: null,
                    desc: "منظومة سحابية متكاملة للربط المالي والمحاسبي، وإدارة المخزون ونقاط البيع المتعددة، مع لوحات تحكم فورية لتحليل هوامش الربح والأداء اليومي متوافقة مع المتطلبات الضريبية الأوروبية.",
                    quote: "تحول رقمي حقيقي خفّض زمن معالجة الفواتير بنسبة 70% وحقق دقة مالية مطلقة بدون أخطاء بشرية.",
                    gallery: [
                        "./assets/work-1.webp",
                        "./assets/work-3.webp",
                        "./assets/work-2.webp"
                    ]
                },
                {
                    id: "finflow",
                    name: "FinFlow Analytics",
                    subtitle: "منصة التدقيق والتحليل المالي المتقدم للشركات الناشئة",
                    heroImg: "./assets/work-2.webp",
                    tags: ["ذكاء أعمال", "تدقيق مالي مؤتمت", "لوحات تحكم Dashboard"],
                    year: "2025",
                    client: "شركات استثمارية أوروبية",
                    type: "لوحة تحليلات مالية",
                    loc: "روتردام، هولندا",
                    preview: null,
                    desc: "تطبيق ويب تفاعلي لتحليل التدفقات النقدية والتنبؤ المالي وربط الحسابات المصرفية مع معايير الضرائب واللوائح الهولندية مع لوحات بيانية لحظية بالغة الدقة.",
                    quote: "رؤية مالية واضحة وقرارات استراتيجية مبنية على بيانات دقيقة وموثوقة لحظة بلحظة.",
                    gallery: [
                        "./assets/work-2.webp",
                        "./assets/work-1.webp",
                        "./assets/work-3.webp"
                    ]
                },
                {
                    id: "omnilogix",
                    name: "OmniLogix WMS",
                    subtitle: "نظام إدارة المستودعات وسلاسل التوريد والباركود الذكي",
                    heroImg: "./assets/work-3.webp",
                    tags: ["سلاسل إمداد", "إدارة مستودعات", "باركود وتتبع RFID"],
                    year: "2025",
                    client: "يورو لوجستيكس للتوزيع",
                    type: "نظام سحابي ولوجستي",
                    loc: "روتردام، هولندا",
                    preview: null,
                    desc: "نظام إدارة مستودعات سحابي متطور يدعم مسح الباركود وRFID وإدارة حركة البضائع لحظة بلحظة، مع لوحات تحكم لتتبع أداء السائقين وتوزيع الشحنات بدقة 100% بين الموانئ والمستودعات.",
                    quote: "تقليص أخطاء الشحن إلى الصفر وتسريع وتيرة تجهيز وتوزيع الطلبيات بمقدار 3 أضعاف.",
                    gallery: [
                        "./assets/work-3.webp",
                        "./assets/work-1.webp",
                        "./assets/work-1.webp"
                    ]
                },
                {
                    id: "medcare",
                    name: "MedCare Sync",
                    subtitle: "منظومة سحابية متكاملة للمراكز الطبية والعيادات التخصصية",
                    heroImg: "./assets/work-1.webp",
                    tags: ["أنظمة طبية", "إدارة مواعيد", "فوترة وتأمين صحي"],
                    year: "2024",
                    client: "شبكة مراكز الشفاء الطبية",
                    type: "نظام ERP طبي وسحابي",
                    loc: "الرياض، السعودية",
                    preview: null,
                    desc: "منظومة سحابية شاملة لإدارة سجلات المرضى الإلكترونية، وحجز المواعيد الآلي، والتكامل مع شركات التأمين الصحي والفوترة الإلكترونية المتوافقة مع هيئة الزكاة والضريبة والجمارك.",
                    quote: "نظام متكامل وفّر مئات ساعات العمل الإداري ورفع مؤشر رضا المرضى إلى أكثر من 95%.",
                    gallery: [
                        "./assets/work-1.webp",
                        "./assets/work-2.webp",
                        "./assets/work-1.webp"
                    ]
                }
            ],
            apps: [
                {
                    id: "omnipay",
                    name: "OmniPay Mobile",
                    subtitle: "تطبيق المحفظة الرقمية وحلول الدفع الفوري متعدد العملات",
                    heroImg: "./assets/work-2.webp",
                    tags: ["تطبيق جوال", "تقنية مالية FinTech", "بوابات دفع سريعة"],
                    year: "2025",
                    client: "PayGlobal Financial",
                    type: "تطبيق iOS & Android",
                    loc: "دبي، الإمارات",
                    preview: null,
                    desc: "تطبيق هاتف ذكي فائق الأمان يدعم التحويل المالي الفوري، والمدفوعات اللاتلامسية، وتقسيم الفواتير مع حماية بايومترية وتشفير بنكي عالي المستوى متوافق مع معايير PCI-DSS الدولية.",
                    quote: "تجربة مصرفية رقمية استثنائية حصدت تقييم 4.9 في متاجر التطبيقات وأكثر من 200 ألف مستخدم نشط.",
                    gallery: [
                        "./assets/work-3.webp",
                        "./assets/work-1.webp",
                        "./assets/work-1.webp"
                    ]
                },
                {
                    id: "visionai",
                    name: "VisionAI Inspector",
                    subtitle: "نظام الرؤية الحاسوبية وفحص جودة خطوط الإنتاج بالذكاء الاصطناعي",
                    heroImg: "./assets/work-1.webp",
                    tags: ["ذكاء اصطناعي", "رؤية حاسوبية", "أتمتة صناعية"],
                    year: "2026",
                    client: "TechManufacture BV",
                    type: "برمجيات الذكاء الاصطناعي الصناعي",
                    loc: "آيندهوفن، هولندا",
                    preview: null,
                    desc: "منظومة ذكاء اصطناعي تعتمد على كاميرات عالية السرعة وخوارزميات التعلم العميق لاكتشاف العيوب التصنيعية في أجزاء من الثانية بدقة 99.8%، مع لوحات تحليل بياني لحظية وتنبيهات فورية لمديري الخطوط.",
                    quote: "قفزة نوعية في كفاءة مراقبة الجودة خفّضت نسبة المنتجات المعيبة بنسبة 85% وضمنت أعلى معايير الجودة الأوروبية.",
                    gallery: [
                        "./assets/work-1.webp",
                        "./assets/work-2.webp",
                        "./assets/work-3.webp"
                    ]
                },
                {
                    id: "healthtrack",
                    name: "HealthTrack Pro",
                    subtitle: "تطبيق الرعاية الصحية الرياضية ومتابعة اللياقة البدنية الذكي",
                    heroImg: "./assets/work-2.webp",
                    tags: ["تطبيق صحي", "أجهزة ذكية Wearables", "تغذية وتمارين"],
                    year: "2025",
                    client: "FitLife Global",
                    type: "تطبيق جوال وذكاء اصطناعي",
                    loc: "أمستردام، هولندا",
                    preview: null,
                    desc: "تطبيق متكامل لمتابعة الأنشطة البدنية والمؤشرات الحيوية عبر الساعات الذكية (Apple Watch وGarmin)، مع خطط غذائية وتدريبية مخصصة مدعومة بنماذج الذكاء الاصطناعي التوليدي.",
                    quote: "منظومة رياضية محفزة دمجت التكنولوجيا المتقدمة في الروتين الصحي اليومي للآلاف من المستخدمين.",
                    gallery: [
                        "./assets/work-2.webp",
                        "./assets/work-2.webp",
                        "./assets/work-1.webp"
                    ]
                }
            ],
            commerce: [
                {
                    id: "aurum",
                    name: "AURUM Boutique",
                    subtitle: "متجر إلكتروني فاخر للمنتجات الجلدية والساعات الراقية",
                    heroImg: "./assets/service-ecommerce-3d.jpg",
                    tags: ["متجر إلكتروني", "iDEAL · Stripe · Apple Pay", "إدارة مخزون ذكية"],
                    year: "2026",
                    client: "AURUM Luxury Goods BV",
                    type: "متجر إلكتروني متكامل",
                    loc: "أمستردام، هولندا",
                    preview: null,
                    desc: "تصميم وتطوير متجر إلكتروني فاخر بتجربة شراء سلسة على الجوال، مع تكامل كامل لبوابات الدفع الأوروبية (iDEAL وStripe وMollie وApple Pay)، وإدارة مخزون لحظية، وفوترة ضريبية متوافقة مع المعايير الهولندية.",
                    quote: "ارتفع معدل إتمام الشراء بنسبة 38% في الأشهر الثلاثة الأولى بفضل الدفع السريع والتصميم الواضح.",
                    kpiConversion: '+180%', kpiSpeed: '0.41s', kpiSales: '+3.8x',
                    techs: ['Next.js 15', 'iDEAL & Stripe', 'Mollie', 'Apple Pay', 'PSD2 / SCA'],
                    gallery: [
                        "./assets/service-ecommerce-3d.jpg",
                        "./assets/service-website-3d.jpg",
                        "./assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "aurelia",
                    name: "AURELIA London",
                    subtitle: "هوية بصرية فاخرة ودليل علامة تجارية متكامل",
                    heroImg: "./assets/service-identity-3d.jpg",
                    tags: ["شعار وهوية", "دليل العلامة Brand Book", "قرطاسية فاخرة"],
                    year: "2026",
                    client: "Aurelia Atelier Ltd",
                    type: "هوية بصرية متكاملة",
                    loc: "لندن، المملكة المتحدة",
                    preview: null,
                    desc: "بناء هوية بصرية راقية بالأسود والذهبي تشمل الشعار والنظام الطباعي ولوحة الألوان، مع دليل علامة تجارية شامل وتصاميم بطاقات العمل والقرطاسية والتغليف بالطباعة النافرة والرقائق الذهبية.",
                    quote: "هوية متسقة منحت العلامة حضوراً فاخراً منذ اللحظة الأولى.",
                    kpiConversion: '+142%', kpiSpeed: '—', kpiSales: '+2.5x ثقة',
                    techs: ['Adobe Illustrator', 'Brand Guidelines', 'Foil Print', 'Motion Identity'],
                    gallery: [
                        "./assets/service-identity-3d.jpg",
                        "./assets/service-ecommerce-3d.jpg",
                        "./assets/service-website-3d.jpg"
                    ]
                },
                {
                    id: "aurora",
                    name: "AURORA Wealth",
                    subtitle: "موقع مؤسسي عالي الأداء ولوحة عملاء تفاعلية",
                    heroImg: "./assets/service-website-3d.jpg",
                    tags: ["موقع عالي الأداء", "SEO وسرعة فائقة", "لوحة عملاء"],
                    year: "2025",
                    client: "Aurora Wealth Management",
                    type: "موقع ويب وتحسين أداء",
                    loc: "زيورخ، سويسرا",
                    preview: null,
                    desc: "تصميم موقع مؤسسي متجاوب بالكامل مع لوحة عملاء تعرض المؤشرات المالية لحظياً، وتحسين تقني رفع تقييم الأداء إلى 98/100 مع تهيئة شاملة لمحركات البحث.",
                    quote: "موقع يبعث على الثقة ويحوّل الزوار إلى عملاء بمعدل تحويل تضاعف مرتين.",
                    kpiConversion: '+210%', kpiSpeed: '0.32s', kpiSales: '+2.1x',
                    techs: ['Next.js 15', 'Vercel Edge', 'SEO 98/100', 'Live Dashboard'],
                    gallery: [
                        "./assets/service-website-3d.jpg",
                        "./assets/service-identity-3d.jpg",
                        "./assets/service-ecommerce-3d.jpg"
                    ]
                }
            ]
,
            // منصات S&R العامة القابلة للترخيص (White-Label Platforms)
            platforms: [
                {
                    id: "civicsync",
                    name: "S&R CivicSync™",
                    subtitle: "منظومة عامة لإدارة الجاليات والاتحادات والمنظمات المدنية — ويب وموبايل بهوية كل جهة",
                    heroImg: "./assets/work-civicsync-hero.jpg",
                    tags: ["Civic Tech", "White-Label", "ويب + iOS / Android", "مساعد AI قانوني"],
                    year: "2026",
                    client: "Pilot: Syrian Community in Netherlands (SGN)",
                    type: "منصة جاليات ومنظمات قابلة للترخيص",
                    loc: "هولندا • قابلة للتشغيل في أي دولة",
                    preview: null,
                    desc: "بنية تحتية رقمية موحدة تتيح لأي جالية أو جمعية أو اتحاد إطلاق بوابته الخاصة بهويته ولغته: تطبيق ويب Next.js وتطبيق موبايل Expo React Native، بطاقات عضوية رقمية مع رمز QR للتحقق الفوري، خزانة مستندات آمنة، دليل خدمات تفاعلي، ومساعد ذكاء اصطناعي قائم على تقنية RAG للإجابة عن الأسئلة القانونية والإدارية. منصة الجالية السورية في هولندا هي النموذج التطبيقي الأول المبني على هذا المحرك.",
                    quote: "منصة واحدة تُرخَّص لأي جالية أو منظمة، وتُطلق بهويتها الكاملة خلال أسابيع لا أشهر.",
                    kpiLabels: { speed: "المنصات", conv: "لغات الواجهة", sales: "مساعد AI" },
                    kpiSpeed: 'Web + App', kpiConversion: 'AR / NL / EN', kpiSales: 'RAG',
                    techs: ['Next.js 16', 'Expo React Native', 'Prisma', 'Ollama RAG', 'QR Membership', 'i18n AR/NL/EN'],
                    gallery: ["./assets/work-civicsync-hero.jpg", "./assets/work-sgn-logo.png"]
                },
                {
                    id: "healthbridge",
                    name: "S&R HealthBridge™",
                    subtitle: "منظومة سحابية عامة للعيادات والمراكز الطبية والطب عن بُعد متوافقة مع GDPR",
                    heroImg: "./assets/work-healthbridge-hero.jpg",
                    tags: ["HealthTech SaaS", "استشارات فيديو WebRTC", "GDPR + MFA", "iDEAL / SEPA"],
                    year: "2026",
                    client: "النموذج الرائد: HealthBridge Europe",
                    type: "منصة رعاية صحية قابلة للترخيص",
                    loc: "هولندا • الاتحاد الأوروبي",
                    preview: null,
                    desc: "منظومة رعاية صحية رقمية يمكن ترخيصها لأي عيادة أو شبكة أطباء أو مركز طبي: 16 قسماً طبياً متخصصاً، استشارات فيديو مباشرة عبر WebRTC، مساعد صحي بالذكاء الاصطناعي، صيدلية إلكترونية مع تذكير بالأدوية وفحص التداخلات الدوائية، خريطة عيادات، لوحات تحكم للمريض والطبيب والإدارة، ومدفوعات iDEAL و SEPA. مبنية على مصادقة متعددة العوامل وسجل تدقيق وأدوات موافقة وتصدير وحذف بيانات وفق GDPR.",
                    quote: "رعاية صحية رقمية بثلاث لغات، تحترم خصوصية المريض الأوروبي من التصميم وحتى التشغيل.",
                    kpiLabels: { speed: "أقسام طبية", conv: "لغات الواجهة", sales: "الامتثال" },
                    kpiSpeed: '16', kpiConversion: 'AR / NL / EN', kpiSales: 'GDPR',
                    techs: ['Next.js', 'TypeScript', 'shadcn/ui', 'Prisma + PostgreSQL', 'NextAuth + MFA', 'WebRTC', 'PWA'],
                    gallery: ["./assets/work-healthbridge-hero.jpg"]
                },
                {
                    id: "omnibakery",
                    name: "S&R OmniBakery™",
                    subtitle: "منظومة ERP عامة للمخابز: نقاط البيع، الإنتاج، المخزون وأساطيل التوزيع",
                    heroImg: "./assets/work-omnibakery-hero.jpg",
                    tags: ["Bakery ERP", "Cloud POS", "تطبيق السائقين", "HACCP + BTW"],
                    year: "2026",
                    client: "النموذج الرائد: مخبز الملكة — هولندا",
                    type: "منصة ERP للمخابز قابلة للترخيص",
                    loc: "هولندا • أوروبا",
                    preview: null,
                    desc: "نظام تشغيل متكامل يمكن ترخيصه لأي مخبز أو سلسلة مخابز أو معمل حلويات، بثلاثة ملفات تشغيل جاهزة: المخابز الشرقية وخبز التوزيع B2B، المخابز التركية والحلويات (تسعير بالوزن والقطعة)، والمخابز الأوروبية الحرفية (متجر طلبات مسبقة). يشمل كاشير سحابي، تطبيق ويب للسائقين مع مسارات Google Maps وإثبات التسليم، جدولة الإنتاج والأفران، إدارة المواد الخام، ملصقات المواد المسببة للحساسية وفق HACCP، وفوترة ضريبية BTW 9% / 21% مع بيانات KvK.",
                    quote: "من الفرن إلى باب العميل: نظام واحد يدير الإنتاج والبيع والتوزيع والضرائب.",
                    kpiLabels: { speed: "ملفات تشغيل", conv: "ضريبة BTW", sales: "سلامة الغذاء" },
                    kpiSpeed: '3', kpiConversion: '9% / 21%', kpiSales: 'HACCP',
                    techs: ['Next.js', 'Prisma', 'Cloud POS', 'Driver Web App', 'Google Maps', 'Caddy'],
                    gallery: ["./assets/work-omnibakery-hero.jpg", "./assets/work-bakery-hero.jpg", "./assets/work-bakery-pos.jpg"]
                }
            ]
        };

        // تسميات مؤشرات الأداء الافتراضية (تُستبدل عند وجود kpiLabels في المشروع)
        const DEFAULT_KPI_LABELS = {
            strip: { speed: 'سرعة التحميل', conv: 'معدل التحويل', sales: 'نمو المبيعات' },
            modal: { speed: 'سرعة الاستجابة', conv: 'معدل التحويل', sales: 'نمو المبيعات' }
        };

        function applyKpiLabels(p) {
            const custom = p && p.kpiLabels;
            const strip = document.querySelectorAll('.work-kpis-strip .work-kpi-lbl');
            const stripKeys = ['speed', 'conv', 'sales'];
            strip.forEach((el, i) => {
                const k = stripKeys[i];
                el.textContent = (custom && custom[k]) || DEFAULT_KPI_LABELS.strip[k];
            });
            const modal = document.querySelectorAll('.project-modal-kpis .project-kpi-lbl');
            const modalKeys = ['conv', 'speed', 'sales'];
            modal.forEach((el, i) => {
                const k = modalKeys[i];
                el.textContent = (custom && custom[k]) || DEFAULT_KPI_LABELS.modal[k];
            });
        }
        
        let currentWorkCategory = 'websites';
        let currentWorkProjectIdx = 0;

        // تبديل تبويب کارەکان وتحديث البيانات
        function switchWorkTab(category, btn) {
            currentWorkCategory = category;
            currentWorkProjectIdx = 0;

            // تحديث حالة الأزرار
            document.querySelectorAll('.work-tab_btn .tf-btn-tab').forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });

            if (btn) {
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
            } else {
                const targetBtn = document.getElementById('tab-btn-' + category);
                if (targetBtn) {
                    targetBtn.classList.add('active');
                    targetBtn.setAttribute('aria-selected', 'true');
                }
            }

            renderActiveWork();
        }

        // عرض تفاصيل المشروع النشط في الواجهة الرئيسية لقسم کارەکان
        function renderActiveWork() {
            const list = projectsDB[currentWorkCategory] || [];
            if (!list.length) return;

            if (currentWorkProjectIdx >= list.length) currentWorkProjectIdx = 0;
            if (currentWorkProjectIdx < 0) currentWorkProjectIdx = list.length - 1;

            const activeProject = list[currentWorkProjectIdx];
            applyKpiLabels(activeProject);

            // تأثير التحريك والانسيابية عند التبديل
            const workWrapper = document.getElementById('work-dynamic-pane') || document.querySelector('.work-pane');
            if (workWrapper) {
                workWrapper.style.transition = 'opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)';
                workWrapper.style.opacity = '0.3';
                workWrapper.style.transform = 'translateY(8px)';
            }

            setTimeout(() => {
                // 1. تحديث قائمة أسماء المشاريع في الجانب
                const navContainer = document.getElementById('work-project-names-nav');
                if (navContainer) {
                    navContainer.innerHTML = '';
                    list.forEach((p, idx) => {
                        const itemBtn = document.createElement('div');
                        itemBtn.className = 'work-project-nav-item' + (idx === currentWorkProjectIdx ? ' active' : '');
                        itemBtn.innerHTML = `<span class="work-nav-num">0${idx + 1}</span> <span class="work-nav-title">${p.name}</span>`;
                        itemBtn.onclick = function() {
                            currentWorkProjectIdx = idx;
                            renderActiveWork();
                        };
                        navContainer.appendChild(itemBtn);
                    });
                }

                // 2. تحديث العنوان والوصف الفرعي
                const titleEl = document.getElementById('work-project-title');
                if (titleEl) titleEl.textContent = activeProject.name;

                const subLabel = document.getElementById('project-subtitle-label');
                if (subLabel) subLabel.textContent = activeProject.subtitle;

                // 3. تحديث مؤشرات الأداء اللحظية (KPIs)
                const kpiSpeed = document.getElementById('work-kpi-speed');
                if (kpiSpeed) kpiSpeed.textContent = activeProject.kpiSpeed || '0.34s';

                const kpiConv = document.getElementById('work-kpi-conv');
                if (kpiConv) kpiConv.textContent = activeProject.kpiConversion || '+185%';

                const kpiSales = document.getElementById('work-kpi-sales');
                if (kpiSales) kpiSales.textContent = activeProject.kpiSales || '+4.2x';

                // 4. تحديث شريط المتصفح ورابط المعاينة الحية
                const browserUrl = document.getElementById('work-browser-url-text');
                const liveBtn = document.getElementById('work-live-preview-btn');
                const liveBadge = document.getElementById('work-live-badge');
                const displayUrl = activeProject.preview ? (activeProject.previewLabel || activeProject.preview.replace(/^https?:\/\//, '')) : `coresync-solutions.com/portfolio/${activeProject.id}`;
                if (browserUrl) browserUrl.textContent = displayUrl;
                if (liveBadge) {
                    if (activeProject.preview) {
                        liveBadge.innerHTML = '<span class="live-dot"></span> مباشر / Live';
                        liveBadge.style.color = '#10b981';
                        liveBadge.style.borderColor = 'rgba(16, 185, 129, 0.45)';
                        liveBadge.style.background = 'rgba(16, 185, 129, 0.15)';
                    } else if (currentWorkCategory === 'identity') {
                        liveBadge.innerHTML = '<span class="live-dot dot-gold"></span> هوية وشعار موثّق / Verified';
                        liveBadge.style.color = '#d4af37';
                        liveBadge.style.borderColor = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.45)';
                        liveBadge.style.background = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.15)';
                    } else {
                        liveBadge.innerHTML = '<span class="live-dot dot-cyan"></span> نظام موثّق / Verified';
                        liveBadge.style.color = '#38bdf8';
                        liveBadge.style.borderColor = 'rgba(56, 189, 248, 0.45)';
                        liveBadge.style.background = 'rgba(6, 182, 212, 0.12)';
                    }
                }
                if (liveBtn) {
                    if (activeProject.preview) {
                        liveBtn.href = activeProject.preview;
                        liveBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg><span>معاينة حية ↗</span>';
                        liveBtn.onclick = null;
                        liveBtn.style.display = 'inline-flex';
                        liveBtn.target = '_blank';
                    } else if (currentWorkCategory === 'identity') {
                        liveBtn.href = '#!';
                        liveBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><span>معاينة الشعار والهوية 🔍</span>';
                        liveBtn.onclick = (e) => { e.preventDefault(); openCurrentProjectModal(); };
                        liveBtn.style.display = 'inline-flex';
                        liveBtn.target = '_self';
                    } else {
                        liveBtn.href = '#!';
                        liveBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg><span>استعراض النظام ⚡</span>';
                        liveBtn.onclick = (e) => { e.preventDefault(); openCurrentProjectModal(); };
                        liveBtn.style.display = 'inline-flex';
                        liveBtn.target = '_self';
                    }
                }

                // 5. تحديث صورة الكرت الرئيسي
                const mainImg = document.getElementById('work-main-image');
                if (mainImg) {
                    mainImg.src = activeProject.heroImg;
                    mainImg.alt = activeProject.name;
                }

                // 6. تحديث التاجات
                const tagsContainer = document.getElementById('work-project-tags');
                if (tagsContainer) {
                    tagsContainer.innerHTML = '';
                    (activeProject.tags || []).forEach(t => {
                        const tagEl = document.createElement('span');
                        tagEl.className = 'tf-btn style-2';
                        tagEl.textContent = t;
                        tagsContainer.appendChild(tagEl);
                    });
                }

                // 7. تحديث عداد المشاريع (01 / 04)
                const counterEl = document.getElementById('work-project-counter');
                if (counterEl) {
                    const cur = String(currentWorkProjectIdx + 1).padStart(2, '0');
                    const tot = String(list.length).padStart(2, '0');
                    counterEl.textContent = `${cur} / ${tot}`;
                }

                // 8. تحديث السنة
                const yearEl = document.getElementById('work-project-year');
                if (yearEl && activeProject.year) {
                    const y = String(activeProject.year);
                    if (y.length === 4) {
                        yearEl.innerHTML = `${y.substring(0, 2)}<span class="gold-accent">${y.substring(2)}</span>`;
                    } else {
                        yearEl.textContent = y;
                    }
                }

                if (workWrapper) {
                    workWrapper.style.opacity = '1';
                    workWrapper.style.transform = 'translateY(0)';
                }
            }, 180);
        }

        // تشغيل القسم تلقائياً فور تحميل الصفحة
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                switchWorkTab('websites');
            });
        } else {
            switchWorkTab('websites');
        }

        // التنقل بين المشاريع داخل نفس التبويب (السابق / التالي)
        function cycleProject(step) {
            const list = projectsDB[currentWorkCategory] || [];
            if (!list.length) return;
            currentWorkProjectIdx = (currentWorkProjectIdx + step + list.length) % list.length;
            renderActiveWork();
        }

        // فتح نافذة دراسة الحالة للمشروع النشط حالياً
        
        function navigateToPlatformWork(platformId) {
            const platBtn = document.getElementById('tab-btn-platforms');
            if (platBtn) {
                switchWorkTab('platforms', platBtn);
            }
            const workSec = document.getElementById('work');
            if (workSec) {
                workSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            if (projectsDB && projectsDB.platforms) {
                const idx = projectsDB.platforms.findIndex(p => p.id === platformId);
                if (idx !== -1) {
                    selectWorkProject(idx);
                    setTimeout(() => {
                        openCurrentProjectModal();
                    }, 400);
                }
            }
        }
    
        function openCurrentProjectModal() {
            const list = projectsDB[currentWorkCategory] || [];
            const p = list[currentWorkProjectIdx] || list[0];
            if (p) openProjectModalWithData(p);
        }

        // فتح نافذة المشروع وتعبئة كافة البيانات ومعرض الصور العمودي
        function openProjectModalWithData(p) {
            if (!p) return;

            // تعبئة النصوص والمعلومات
            document.getElementById('projectModalTitle').textContent = p.name;
            document.getElementById('projectModalDescription').textContent = p.desc;
            document.getElementById('projectModalClient').textContent = p.client;
            document.getElementById('projectModalType').textContent = p.type;
            document.getElementById('projectModalYear').textContent = p.year;
            document.getElementById('projectModalLoc').textContent = p.loc;
            document.getElementById('projectModalQuote').textContent = `"${p.quote}"`;

            // المعاينة ورابط الموقع الحي إن وُجد
            const previewRow = document.getElementById('projectModalPreviewRow');
            const previewLink = document.getElementById('projectModalPreview');
            if (previewRow && previewLink) {
                if (p.preview) {
                    previewRow.style.display = 'flex';
                    previewLink.href = p.preview;
                    previewLink.textContent = p.previewLabel || p.preview;
                } else {
                    previewRow.style.display = 'none';
                }
            }

            // تعبئة معرض الصور العمودي المتدفق (Presentation Gallery)
            const galleryContainer = document.getElementById('projectModalGallery');
            if (galleryContainer) {
                galleryContainer.innerHTML = '';
                const imgs = p.gallery && p.gallery.length ? p.gallery : [p.heroImg];
                imgs.forEach((imgUrl, i) => {
                    const item = document.createElement('div');
                    item.className = 'project-gallery-item';
                    item.title = 'انقر للتكبير والفحص بدقة 4K';
                    item.innerHTML = `
                        <img class="project-gallery-img" loading="lazy" decoding="async" src="${imgUrl}" alt="${p.name} - لقطة المعرض ${i + 1}" />
                        <div class="project-gallery-zoom-trigger">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                            <span>فحص وتكبير 4K</span>
                        </div>
                    `;
                    item.onclick = function() {
                        if (window.openImageZoom) {
                            window.openImageZoom(imgUrl, `${p.name} • تفاصيل الشعار والعرض بدقة 4K`);
                        }
                    };
                    galleryContainer.appendChild(item);
                });
                // إعادة التمرير للأعلى في المعرض
                const mediaPanel = document.querySelector('.project-modal__media');
                if (mediaPanel) mediaPanel.scrollTop = 0;
            }

            // تعبئة مؤشرات الأداء (KPIs) الديناميكية مع تأثير تصاعدي
            const kpiConv = document.getElementById('projectModalKpiConversion');
            const kpiSpeed = document.getElementById('projectModalKpiSpeed');
            const kpiSales = document.getElementById('projectModalKpiSales');
            
            const animateValue = (obj, start, end, duration, suffix = '') => {
                if (!obj) return;
                let startTimestamp = null;
                const step = (timestamp) => {
                    if (!startTimestamp) startTimestamp = timestamp;
                    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                    obj.textContent = Math.floor(progress * (end - start) + start) + suffix;
                    if (progress < 1) {
                        window.requestAnimationFrame(step);
                    } else {
                        obj.textContent = (end % 1 === 0 ? end : end.toFixed(1)) + suffix;
                    }
                };
                window.requestAnimationFrame(step);
            };

            const parseAndAnimate = (el, strValue) => {
                if(!el) return;
                if(!strValue) {
                    el.textContent = '—';
                    return;
                }
                const numMatch = strValue.match(/([\d\.]+)/);
                if (numMatch) {
                    const num = parseFloat(numMatch[1]);
                    const isInt = num % 1 === 0;
                    const suffix = strValue.replace(numMatch[1], '');
                    animateValue(el, 0, num, 1200, suffix);
                } else {
                    el.textContent = strValue;
                }
            };

            parseAndAnimate(kpiConv, p.kpiConversion || '+142%');
            parseAndAnimate(kpiSpeed, p.kpiSpeed || '0.38s');
            parseAndAnimate(kpiSales, p.kpiSales || '+3.4x');

            // تعبئة شرائح تەکنەلۆژیاکان المستخدمة
            const techPills = document.getElementById('projectModalTechPills');
            if (techPills) {
                const techs = p.techs || ['Next.js 15', 'iDEAL & Stripe', 'TailwindCSS'];
                techPills.innerHTML = techs.map(t => `<span class="project-tech-pill">${t}</span>`).join('');
            }

            // ضبط وتحديث باقة الشعار القابلة للتنزيل
            if (window.setActiveBrandProject) {
                window.setActiveBrandProject(p);
            }

            const modal = document.getElementById('projectModal');
            if (modal) {
                modal.classList.add('active');
                modal.classList.add('is-open');
                document.body.style.overflow = 'hidden';
            }
        }

        // دعم الاستدعاء القديم للمشروع بالاسم
        function openProjectModal(key) {
            for (const cat in projectsDB) {
                const found = projectsDB[cat].find(x => x.id === key || x.name.toLowerCase() === (key || '').toLowerCase());
                if (found) {
                    openProjectModalWithData(found);
                    return;
                }
            }
            openCurrentProjectModal();
        }

        // داخستن النافذة المنبثقة
        function closeProjectModal() {
            const modal = document.getElementById('projectModal');
            if (modal) {
                modal.classList.remove('active');
                modal.classList.remove('is-open');
                modal.classList.remove('is-wide');
                document.body.style.overflow = '';
                const expandText = document.getElementById('projectModalExpandText');
                if (expandText) expandText.textContent = 'عرض أوسع';
            }
        }

        // طلب مشروع مماثل - فتح نافذة حجز أو التمرير لقسم الاتصال
        function orderSimilarProject() {
            closeProjectModal();
            setTimeout(() => {
                const vipModal = document.getElementById('executiveBookingModal');
                if (vipModal) {
                    vipModal.style.display = 'flex';
                    document.body.style.overflow = 'hidden';
                } else {
                    const contact = document.getElementById('contact');
                    if (contact) contact.scrollIntoView({ behavior: 'smooth' });
                }
            }, 350);
        }

        // -----------------------------------------------------===
        // حاسبة الميزانية التفاعلية - منطق JS الكامل
        // -----------------------------------------------------===
        const _estimatorState = {
            type: { val: 'identity', price: 590, days: '5 - 7 أيام عمل', title: 'هوية بصرية متكاملة' },
            pages: { val: 'basic',    price: 0,   title: 'أساسي (1 - 5 صفحات)' },
            lang:  { val: 'single',   price: 0,   title: 'لغة واحدة أساسية' },
            pay:   { val: 'none',     price: 0,   title: 'بدون دفع إلكتروني' },
            speed: { val: 'standard', price: 0,   title: 'تسليم قياسي' }
        };

        function updateEstimatorOption(btn) {
            const group = btn.dataset.group;
            if (!group || !_estimatorState[group]) return;

            // إلغاء تفعيل الأزرار الأخرى في نفس المجموعة
            const siblings = btn.closest('.estimator-options').querySelectorAll('.estimator-option');
            siblings.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // تحديث الحالة
            _estimatorState[group].val   = btn.dataset.val;
            _estimatorState[group].price = parseInt(btn.dataset.price) || 0;
            _estimatorState[group].title = btn.dataset.title || btn.querySelector('.option-title')?.textContent || '';
            if (btn.dataset.days) _estimatorState[group].days = btn.dataset.days;

            // Tracking for Analytics (GA / Hotjar)
            if (typeof gtag !== 'undefined') {
                gtag('event', 'estimator_option_selected', {
                    'event_category': 'Estimator',
                    'event_label': group + ': ' + _estimatorState[group].title,
                    'value': _estimatorState[group].price
                });
            }
            if (typeof hj !== 'undefined') {
                hj('event', 'estimator_option_selected_' + group);
            }

            // حفظ الجلسة في localStorage
            try {
                localStorage.setItem('sr_estimator_state', JSON.stringify(_estimatorState));
            } catch(e) {}

            _recalcEstimator();
        }

        function _recalcEstimator() {
            const total = Object.values(_estimatorState).reduce((sum, g) => sum + (g.price || 0), 0);
            const timeline = _estimatorState.type.days || '5 - 7 أيام عمل';

            // تحديث السعر مع تأثير انتقالي
            const amountEl = document.getElementById('estimatorTotalAmount');
            if (amountEl) {
                amountEl.style.opacity = '0.4';
                amountEl.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    amountEl.textContent = total.toLocaleString('en');
                    amountEl.style.opacity = '1';
                    amountEl.style.transform = 'scale(1)';
                }, 180);
            }

            // تحديث المدة
            const tlEl = document.getElementById('estimatorTimelineText');
            if (tlEl) tlEl.textContent = timeline;

            // تحديث المواصفات
            const map = { type: 'summarySpecType', pages: 'summarySpecPages', lang: 'summarySpecLang', pay: 'summarySpecPay', speed: 'summarySpecSpeed' };
            Object.entries(map).forEach(([key, id]) => {
                const el = document.getElementById(id);
                if (el) el.textContent = _estimatorState[key].title;
            });
        }

        function bookEstimatorViaWhatsApp() {
            const total = Object.values(_estimatorState).reduce((sum, g) => sum + (g.price || 0), 0);
            const lines = [
                `*طلب تقدير مشروع جديد – S&R CoreSync*`,
                `📦 *النوع:* ${_estimatorState.type.title}`,
                `📄 *النطاق:* ${_estimatorState.pages.title}`,
                `🌐 *اللغات:* ${_estimatorState.lang.title}`,
                `💳 *الدفع:* ${_estimatorState.pay.title}`,
                `⚡ *التسليم:* ${_estimatorState.speed.title}`,
                `💰 *التقدير الإجمالي: €${total.toLocaleString('en')}*`,
                `⏱ *المدة المتوقعة: ${_estimatorState.type.days}*`
            ].join('%0A');
            window.open(`https://wa.me/31618111116?text=${encodeURIComponent(lines.replace(/%0A/g, '\n'))}`, '_blank');
        }

        function transferEstimatorToVipBooking() {
            const vipModal = document.getElementById('executiveBookingModal');
            if (!vipModal) return;
            // تحديد نوع الاستشارة كـ creative وإظهار حقل الباقة
            const sessionTypeEl = document.getElementById('bookingSessionType');
            if (sessionTypeEl) {
                sessionTypeEl.value = 'creative';
                if (typeof togglePackageField === 'function') togglePackageField(sessionTypeEl);
            }
            // ملء حقل الملاحظات بالتقدير المختار
            const notesEl = document.getElementById('bookingNotes') || document.getElementById('executiveNotes');
            if (notesEl) {
                const total = Object.values(_estimatorState).reduce((sum, g) => sum + (g.price || 0), 0);
                notesEl.value = `تقدير الحاسبة التفاعلية:\n- النوع: ${_estimatorState.type.title}\n- النطاق: ${_estimatorState.pages.title}\n- اللغات: ${_estimatorState.lang.title}\n- الدفع: ${_estimatorState.pay.title}\n- التسليم: ${_estimatorState.speed.title}\n- إجمالي التقدير: €${total.toLocaleString('en')}`;
            }
            vipModal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }

        // تبديل وضع العرض الأوسع (Wide View)
        function toggleWideView() {
            const modal = document.getElementById('projectModal');
            const expandText = document.getElementById('projectModalExpandText');
            if (!modal) return;

            const isWide = modal.classList.toggle('is-wide');
            if (expandText) {
                expandText.textContent = isWide ? 'إظهار التفاصيل' : 'عرض أوسع';
            }
        }

        // داخستن النافذة بزر الهروب Escape
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeProjectModal();
                if (typeof closeDirectCallModal === 'function') closeDirectCallModal();
            }
        });

        // تهيئة ميزات الواجهة المتقدمة عند التحميل
        document.addEventListener('DOMContentLoaded', function() {
            // 1. شريط تقدم القراءة (Scroll Progress Bar)
            window.addEventListener('scroll', () => {
                const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
                const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
                const scrolled = (winScroll / height) * 100;
                const pb = document.getElementById('scroll-progress');
                if(pb) pb.style.width = scrolled + '%';
            });

            // 2. استرجاع حالة حاسبة الميزانية من الجلسة السابقة (Persistent Estimator)
            try {
                const savedState = localStorage.getItem('sr_estimator_state');
                if (savedState) {
                    const parsed = JSON.parse(savedState);
                    Object.keys(parsed).forEach(key => {
                        if (_estimatorState[key]) {
                            _estimatorState[key] = parsed[key];
                            // تحديث الزر المرئي
                            const groupWrapper = document.querySelector(`.estimator-options[data-group-parent="${key}"]`);
                            if (groupWrapper) {
                                const btn = groupWrapper.querySelector(`[data-val="${parsed[key].val}"]`);
                                if (btn) {
                                    groupWrapper.querySelectorAll('.estimator-option').forEach(b => b.classList.remove('active'));
                                    btn.classList.add('active');
                                }
                            }
                        }
                    });
                    _recalcEstimator();
                }
            } catch (e) {}
        });

        // تبديل تبويبات الأسعار
        function switchPricingTab(category, btn) {
            document.querySelectorAll('.pricing-tab_btn .tf-btn-tab').forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');

            const panes = {
                dev: document.getElementById('pricing-pane-dev'),
                erp: document.getElementById('pricing-pane-erp'),
                care: document.getElementById('pricing-pane-care'),
                creative: document.getElementById('pricing-pane-creative')
            };

            for (const key in panes) {
                const pane = panes[key];
                if (!pane) continue;
                if (key === category) {
                    pane.classList.remove('pane-hidden');
                    pane.classList.add('active', 'show');
                    pane.style.display = 'block';
                } else {
                    pane.classList.add('pane-hidden');
                    pane.classList.remove('active', 'show');
                    pane.style.display = 'none';
                }
            }
        }

        // القائمة الجانبية للهاتف
        // إدارة فتح وداخستن القائمة الجانبية الفاخرة للهواتف والشاشات الصغيرة
        function openMobileMenu() {
            const m = document.getElementById('mobileMenu');
            if (m) {
                m.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        }
        function closeMobileMenu() {
            const m = document.getElementById('mobileMenu');
            if (m) {
                m.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        // أكورديون الأسئلة الشائعة
        function toggleFaq(btn) {
            const body = btn.nextElementSibling;
            const isVisible = body.classList.contains('is-open');

            // داخستن جميع الأسئلة
            document.querySelectorAll('.accordion-collapse-body').forEach(b => b.classList.remove('is-open'));
            document.querySelectorAll('.accordion-action').forEach(a => a.classList.add('collapsed'));

            if (!isVisible) {
                body.classList.add('is-open');
                btn.classList.remove('collapsed');
            }
        }

        // نافذة الاتصال المباشر
        function openDirectCallModal() {
            document.getElementById('directCallModal').classList.add('active');
        }

        function closeDirectCallModal() {
            document.getElementById('directCallModal').classList.remove('active');
        }

        if (window.location.hash === '#direct-call') {
            setTimeout(openDirectCallModal, 250);
        }

        // أثر مؤشر الماوس (Cursor Trail Canvas)
        const canvas = document.getElementById('trail');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            let points = [];
            
            function resizeCanvas() {
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
            }
            window.addEventListener('resize', resizeCanvas);
            resizeCanvas();

            window.addEventListener('mousemove', function (e) {
                points.push({ x: e.clientX, y: e.clientY, life: 1 });
            });

            function renderTrail() {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                for (let i = 0; i < points.length; i++) {
                    const p = points[i];
                    p.life -= 0.04;
                    if (p.life <= 0) {
                        points.splice(i, 1);
                        i--;
                        continue;
                    }
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.life * 4.5, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(var(--sr-gold-rgb, 212, 175, 55), ${p.life * 0.4})`;
                    ctx.fill();
                }
                requestAnimationFrame(renderTrail);
            }
            renderTrail();
        }
    