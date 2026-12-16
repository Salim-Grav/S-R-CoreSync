
        // CoreSync System Controller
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

            // CoreSync System Controller
            document.querySelectorAll('video').forEach(v => {
                v.setAttribute('playsinline', '');
                v.setAttribute('webkit-playsinline', '');
            });

            // CoreSync System Controller
            if (!document.querySelector('meta[name="theme-color"]')) {
                const metaTheme = document.createElement('meta');
                metaTheme.name = 'theme-color';
                metaTheme.content = '#010907';
                document.head.appendChild(metaTheme);
            }
        });

        // CoreSync System Controller
        const projectsDB = {
            identity: [
                {
                    id: "sarlor",
                    name: "SARLOR",
                    subtitle: "Visual Identity for Syrian Artisan Eatery & Bakery in the Netherlands",
                    heroImg: "../assets/work-3.webp",
                    tags: ["Visual Identity", "Logo Architecture", "Packaging Design"],
                    year: "2024",
                    client: "SARLOR",
                    type: "Visual Brand Identity",
                    loc: "The Netherlands",
                    preview: null,
                    desc: "Crafted a sophisticated visual identity for Sarlor, an artisan eatery in the Netherlands specializing in Middle Eastern pastries, manakish, and stone-baked pizza. The logo integrates the letter 'O' as a pizza slice with aerodynamic curves symbolizing rapid delivery, complemented by warm crimson, amber gold, and cream tones tailored for the European gastronomic landscape.",
                    quote: "A masterfully balanced visual system with strong culinary rhythm and lasting commercial impact.",
                    kpiConversion: '+165%', kpiSpeed: '—', kpiSales: '+3.2x brand value',
                    techs: ['Illustrator', 'Figma', 'Vector Identity', 'Brand Guidelines'],
                    gallery: [
                        "../assets/work-3.webp",
                        "../assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "oasis",
                    name: "Oasis",
                    subtitle: "Luxury Brand Identity & Comprehensive Guidelines Architecture",
                    heroImg: "../assets/work-2.webp",
                    tags: ["Luxury Identity", "Brand Guidelines", "Bespoke Packaging"],
                    year: "2024",
                    client: "Oasis Studio",
                    type: "Integrated Brand Identity",
                    loc: "Amsterdam, Netherlands",
                    preview: null,
                    desc: "Engineered an upscale visual identity system channeling serene luxury and organic symmetry. Includes full design guidelines, digital UI kits, and sustainable packaging applications created for the discerning European premium market.",
                    quote: "An identity that cements prestige through quiet elegance and unforgettable craftsmanship.",
                    kpiConversion: '+180%', kpiSpeed: '—', kpiSales: '+2.9x recognition',
                    techs: ['Brand Architecture', 'Figma', 'Typography System', 'Eco Packaging'],
                    gallery: [
                        "../assets/work-2.webp",
                        "../assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "toneh",
                    name: "Toneh",
                    subtitle: "Digital-First Branding & Cross-Platform Media Design",
                    heroImg: "../assets/work-1.webp",
                    tags: ["Digital Branding", "Bilingual Typography", "Media Identity"],
                    year: "2023",
                    client: "Toneh Media",
                    type: "Visual Brand Ecosystem",
                    loc: "Dubai, UAE",
                    preview: null,
                    desc: "Developed a dynamic branding system balancing bold simplicity with harmonic Latin-Arabic typography, designed specifically for rapid visual recognition across modern streaming platforms and mobile applications.",
                    quote: "A bold visual rhythm pulsating with modern energy across every digital surface.",
                    kpiConversion: '+210%', kpiSpeed: '—', kpiSales: '+4.1x engagement',
                    techs: ['Bilingual Typography', '3D Metallic Wall', 'Social Design System'],
                    gallery: [
                        "../assets/work-1.webp",
                        "../assets/service-identity-3d.jpg"
                    ]
                },
                {
                    id: "lumina",
                    name: "Lumina Café",
                    subtitle: "Artisan Coffee Roastery Visual Identity & Sustainable Packaging",
                    heroImg: "../assets/service-identity-3d.jpg",
                    tags: ["Specialty Coffee", "Eco Packaging", "Retail Identity"],
                    year: "2025",
                    client: "Lumina Coffee BV",
                    type: "Commercial Brand Ecosystem",
                    loc: "Amsterdam, Netherlands",
                    preview: null,
                    desc: "Conceived an artisanal brand environment marrying Dutch minimalism with the warmth of single-origin coffee origins. Features tactile packaging, earthy color palettes, and typographic precision engineered for European retail shelves.",
                    quote: "Artistic distinction that bridges specialty roasting heritage with contemporary European allure.",
                    kpiConversion: '+195%', kpiSpeed: '—', kpiSales: '+3.5x customer loyalty',
                    techs: ['Packaging Design', 'Gold Foil & Emboss', 'Retail Guidelines'],
                    gallery: [
                        "../assets/service-identity-3d.jpg",
                        "../assets/work-2.webp"
                    ]
                }
            ],
            websites: [
                {
                    id: "hintham",
                    name: "Shoarma Hintham",
                    subtitle: "Full-Stack Food Commerce Platform with iDEAL & Instant Logistics",
                    heroImg: "../assets/work-web-hintham.jpg",
                    tags: ["E-Commerce", "iDEAL Integration", "Real-Time Kitchen Display"],
                    year: "2024",
                    client: "Shoarma Hintham Restaurant",
                    type: "Web Application & Ordering Engine",
                    loc: "'s-Hertogenbosch, Netherlands",
                    preview: "https://shoarma-hintham.com",
                    previewLabel: "shoarma-hintham.com",
                    desc: "Engineered an independent direct-ordering web platform featuring sub-second checkout, automated kitchen ticket dispatch, and native iDEAL/card processing, liberating the business from third-party marketplace commissions.",
                    quote: "Increased direct online orders by 45% while providing an effortless, instant customer checkout experience.",
                    gallery: [
                        "../assets/work-web-hintham.jpg",
                        "../assets/service-website-3d.jpg",
                        "../assets/service-ecommerce-3d.jpg"
                    ]
                },
                {
                    id: "reinigung",
                    name: "NA Reinigung",
                    subtitle: "Automated Facility Services Booking & Scheduling Engine",
                    heroImg: "../assets/work-web-cleaning.jpg",
                    tags: ["Booking Platform", "Multilingual UX", "Enterprise UI"],
                    year: "2025",
                    client: "NA Reinigung GmbH",
                    type: "Commercial Service Portal",
                    loc: "Frankfurt, Germany",
                    preview: "https://na-reinigung.de",
                    previewLabel: "na-reinigung.de",
                    desc: "Developed an intelligent quote estimation and scheduling platform for commercial and residential cleaning operations, complete with automated calendar syncing, invoice generation, and German tax compliance.",
                    quote: "A sleek, confidence-inspiring booking portal that immediately establishes enterprise credibility.",
                    gallery: [
                        "../assets/work-web-cleaning.jpg",
                        "../assets/service-website-3d.jpg"
                    ]
                },
                {
                    id: "aurora",
                    name: "AURORA Wealth",
                    subtitle: "High-Performance Corporate Website & Interactive Client Dashboard",
                    heroImg: "../assets/service-website-3d.jpg",
                    tags: ["High-Performance Portal", "SEO 98/100", "Live Telemetry Dashboard"],
                    year: "2026",
                    client: "Aurora Wealth Management",
                    type: "Websiteontwerp en -optimalisatie",
                    loc: "Zurich, Switzerland",
                    preview: "https://aurora-wealth.example.com",
                    previewLabel: "aurora-wealth.com",
                    desc: "A fully responsive corporate website with a client dashboard showing live financial KPIs, plus technical optimization that lifted the performance score to 98/100 with full search-engine readiness.",
                    quote: "A website that inspires trust and doubled the visitor-to-client conversion rate.",
                    kpiConversion: '+210%', kpiSpeed: '0.32s', kpiSales: '+2.8x',
                    techs: ['Next.js 15', 'Tailwind', 'Interactive Charts', 'Edge Network'],
                    gallery: [
                        "../assets/service-website-3d.jpg",
                        "../assets/service-ecommerce-3d.jpg"
                    ]
                },
                {
                    id: "aurum",
                    name: "AURUM E-Commerce",
                    subtitle: "Luxury European Digital Boutique with Instant iDEAL / SEPA Rails",
                    heroImg: "../assets/service-ecommerce-3d.jpg",
                    tags: ["E-Commerce", "iDEAL & Stripe", "Dark Gold UI"],
                    year: "2026",
                    client: "Aurum Luxury BV",
                    type: "Global E-Commerce Platform",
                    loc: "Amsterdam, Netherlands",
                    preview: "https://aurum-store.example.com",
                    previewLabel: "aurum-store.nl",
                    desc: "Engineered a luxury direct-to-consumer store with frictionless mobile checkout, native European payment rails (iDEAL, Stripe, Mollie, Apple Pay), and automated BTW tax compliance.",
                    quote: "Checkout completion jumped by 38% in the first quarter thanks to frictionless checkout and clean design.",
                    kpiConversion: '+195%', kpiSpeed: '0.36s', kpiSales: '+3.8x',
                    techs: ['Next.js 15', 'iDEAL & Stripe', 'Mollie', 'Apple Pay', 'PSD2 / SCA'],
                    gallery: [
                        "../assets/service-ecommerce-3d.jpg",
                        "../assets/service-website-3d.jpg"
                    ]
                }
            ],
            erp: [
                {
                    id: "coresync",
                    name: "CoreSync Cloud ERP",
                    subtitle: "Next-Gen Multi-Branch Resource Planning & Supply Chain Suite",
                    heroImg: "../assets/work-1.webp",
                    tags: ["Cloud ERP", "Supply Chain Architecture", "Process Automation"],
                    year: "2026",
                    client: "Pan-European Logistics Group",
                    type: "Cloud ERP System",
                    loc: "Amsterdam, Netherlands",
                    preview: null,
                    desc: "An integrated cloud enterprise suite synchronizing accounting ledgers, multi-warehouse inventory, and automated billing. Fully compliant with Dutch Belastingdienst standards and European VAT protocols.",
                    quote: "True digital transformation: cut invoice processing cycles by 70% with zero human calculation errors.",
                    gallery: [
                        "../assets/work-1.webp",
                        "../assets/work-3.webp",
                        "../assets/work-2.webp"
                    ]
                },
                {
                    id: "finflow",
                    name: "FinFlow Analytics",
                    subtitle: "High-Precision Financial Auditing & Forecasting Engine",
                    heroImg: "../assets/work-2.webp",
                    tags: ["Business Intelligence", "Automated Auditing", "Directiedashboards"],
                    year: "2025",
                    client: "European Venture Holdings",
                    type: "Financial Analytics Platform",
                    loc: "Rotterdam, Netherlands",
                    preview: null,
                    desc: "Real-time web application for automated cash-flow telemetry, multi-bank reconciliation, and predictive fiscal forecasting conforming to Dutch and international accounting standards.",
                    quote: "Crystal-clear financial visibility that drives rapid, data-backed strategic decisions every single day.",
                    gallery: [
                        "../assets/work-2.webp",
                        "../assets/work-1.webp",
                        "../assets/work-3.webp"
                    ]
                },
                {
                    id: "omnilogix",
                    name: "OmniLogix WMS",
                    subtitle: "Enterprise Warehouse Telemetry & Barcode / RFID Logistics Hub",
                    heroImg: "../assets/work-3.webp",
                    tags: ["Supply Chain", "Warehouse Management", "RFID & Barcode"],
                    year: "2025",
                    client: "EuroLogistics Distribution",
                    type: "Cloud Logistics Architecture",
                    loc: "Rotterdam, Netherlands",
                    preview: null,
                    desc: "Cloud-native warehouse management software supporting RFID scanning, instant pallet routing, driver telemetry, and port-to-warehouse manifest synchronization with 100% data integrity.",
                    quote: "Eliminated dispatch errors completely and tripled order processing throughput within 60 days.",
                    gallery: [
                        "../assets/work-3.webp",
                        "../assets/work-1.webp",
                        "../assets/work-1.webp"
                    ]
                },
                {
                    id: "medcare",
                    name: "MedCare Sync",
                    subtitle: "GDPR-Certified Healthcare Cloud & Clinic Operations Platform",
                    heroImg: "../assets/work-1.webp",
                    tags: ["Healthcare Cloud", "Smart Appointments", "Automated Billing"],
                    year: "2024",
                    client: "Al-Shifa Healthcare Network",
                    type: "Medical ERP System",
                    loc: "Riyadh, Saudi Arabia",
                    preview: null,
                    desc: "A secure cloud platform orchestrating electronic health records (EHR), automated patient scheduling, insurance claim processing, and digital e-invoicing compliant with health privacy regulations.",
                    quote: "Saved hundreds of administrative hours monthly while boosting patient satisfaction above 95%.",
                    gallery: [
                        "../assets/work-1.webp",
                        "../assets/work-2.webp",
                        "../assets/work-1.webp"
                    ]
                }
            ],
            apps: [
                {
                    id: "omnipay",
                    name: "OmniPay Mobile",
                    subtitle: "Digital Wallet & Instant Multi-Currency Financial Rail",
                    heroImg: "../assets/work-2.webp",
                    tags: ["Mobile App", "FinTech", "Instant Payment Rails"],
                    year: "2025",
                    client: "PayGlobal Financial",
                    type: "iOS & Android Mobile Platform",
                    loc: "Dubai, UAE",
                    preview: null,
                    desc: "High-security mobile application offering zero-latency peer-to-peer transfers, contactless NFC payments, and automated expense splitting with biometric security and PCI-DSS Tier 1 encryption.",
                    quote: "An extraordinary mobile banking experience rating 4.9 across stores with over 200,000 active users.",
                    gallery: [
                        "../assets/work-3.webp",
                        "../assets/work-1.webp",
                        "../assets/work-1.webp"
                    ]
                },
                {
                    id: "visionai",
                    name: "VisionAI Inspector",
                    subtitle: "Industrial Computer Vision & Automated Quality Control System",
                    heroImg: "../assets/work-1.webp",
                    tags: ["Computer Vision", "Industrial Automation", "Deep Learning"],
                    year: "2026",
                    client: "TechManufacture BV",
                    type: "Industrial AI Software",
                    loc: "Eindhoven, Netherlands",
                    preview: null,
                    desc: "High-speed industrial vision platform utilizing deep learning neural networks to detect micro-defects on manufacturing lines in under 20 milliseconds at 99.8% precision.",
                    quote: "A quantum leap in quality assurance that reduced defective part rates by 85% on automated assembly lines.",
                    gallery: [
                        "../assets/work-1.webp",
                        "../assets/work-2.webp",
                        "../assets/work-3.webp"
                    ]
                },
                {
                    id: "healthtrack",
                    name: "HealthTrack Pro",
                    subtitle: "Connected Wearable Health Telemetry & AI Nutrition Coach",
                    heroImg: "../assets/work-2.webp",
                    tags: ["Health App", "Wearables Sync", "AI Coaching"],
                    year: "2025",
                    client: "FitLife Global",
                    type: "Mobile App & AI Telemetry",
                    loc: "Amsterdam, Netherlands",
                    preview: null,
                    desc: "Comprehensive health and athletic performance app synchronizing real-time telemetry from Apple Watch and Garmin sensors with personalized generative AI workout and nutrition recommendations.",
                    quote: "A compelling digital lifestyle engine that seamlessly integrates telemetry into daily wellness routines.",
                    gallery: [
                        "../assets/work-2.webp",
                        "../assets/work-2.webp",
                        "../assets/work-1.webp"
                    ]
                }
            ],
            commerce: [
                {
                    id: "aurum", name: "AURUM Boutique",
                    subtitle: "Luxury e-commerce store for leather goods & fine watches",
                    heroImg: "../assets/service-ecommerce-3d.jpg",
                    tags: ["E-Commerce Store", "iDEAL · Stripe · Apple Pay", "Smart Inventory"],
                    year: "2026", client: "AURUM Luxury Goods BV", type: "Full E-Commerce Store", loc: "Amsterdam, Netherlands", preview: null,
                    desc: "Design and development of a luxury online store with a seamless mobile checkout, full integration of European payment gateways (iDEAL, Stripe, Mollie, Apple Pay), real-time inventory management and Dutch-compliant tax invoicing.",
                    quote: "Checkout completion rose by 38% in the first three months thanks to fast payments and a clear design.",
                    gallery: ["../assets/service-ecommerce-3d.jpg", "../assets/service-website-3d.jpg", "../assets/service-identity-3d.jpg"]
                },
                {
                    id: "aurelia", name: "AURELIA London",
                    subtitle: "Premium visual identity & complete brand guidelines",
                    heroImg: "../assets/service-identity-3d.jpg",
                    tags: ["Logo & Identity", "Brand Book", "Luxury Stationery"],
                    year: "2026", client: "Aurelia Atelier Ltd", type: "Complete Visual Identity", loc: "London, United Kingdom", preview: null,
                    desc: "A refined black-and-gold identity covering the logo, typography system and colour palette, with a comprehensive brand book plus business cards, stationery and packaging finished with embossing and gold foil.",
                    quote: "A consistent identity that gave the brand a premium presence from day one.",
                    gallery: ["../assets/service-identity-3d.jpg", "../assets/service-ecommerce-3d.jpg", "../assets/service-website-3d.jpg"]
                },
                {
                    id: "aurora", name: "AURORA Wealth",
                    subtitle: "High-performance corporate website & interactive client dashboard",
                    heroImg: "../assets/service-website-3d.jpg",
                    tags: ["High-Performance Website", "SEO & Speed", "Client Dashboard"],
                    year: "2025", client: "Aurora Wealth Management", type: "Websiteontwerp en -optimalisatie", loc: "Zurich, Switzerland", preview: null,
                    desc: "A fully responsive corporate website with a client dashboard showing live financial KPIs, plus technical optimization that lifted the performance score to 98/100 with full search-engine readiness.",
                    quote: "A website that inspires trust and doubled the visitor-to-client conversion rate.",
                    gallery: ["../assets/service-website-3d.jpg", "../assets/service-identity-3d.jpg", "../assets/service-ecommerce-3d.jpg"]
                }
            ]
        ,
            // S&R Universal White-Label Platforms
            platforms: [
                {
                    id: "civicsync",
                    name: "S&R CivicSync™",
                    subtitle: "Universal management platform for communities, federations, and civic orgs — web & mobile under each entity's brand",
                    heroImg: "./assets/work-civicsync-hero.jpg",
                    tags: ["Civic Tech", "White-Label", "Web + iOS / Android", "Legal AI Assistant"],
                    year: "2026",
                    client: "Flagship Model: Syrian Community in NL (SGN)",
                    type: "Licensable Community & Org Platform",
                    loc: "Netherlands • Deployable Worldwide",
                    preview: null,
                    desc: "Unified digital infrastructure allowing any community, association, or federation to launch its own branded portal: Next.js web application, Expo React Native mobile app, digital membership cards with instant QR verification, secure document vault, interactive service directory, and RAG-powered AI assistant for legal and administrative inquiries. The Syrian Community in NL platform serves as the premier flagship implementation.",
                    quote: "A single unified platform licensed to any community or organization, launched with full custom branding in weeks, not months.",
                    kpiLabels: { speed: "Platforms", conv: "UI Languages", sales: "AI Assistant" },
                    kpiSpeed: 'Web + App', kpiConversion: 'AR / NL / EN', kpiSales: 'RAG',
                    techs: ['Next.js 16', 'Expo React Native', 'Prisma', 'Ollama RAG', 'QR Membership', 'i18n AR/NL/EN'],
                    gallery: ["./assets/work-civicsync-hero.jpg", "./assets/work-sgn-logo.png"]
                },
                {
                    id: "healthbridge",
                    name: "S&R HealthBridge™",
                    subtitle: "Universal cloud ecosystem for clinics, medical centers, and telehealth with full GDPR compliance",
                    heroImg: "./assets/work-healthbridge-hero.jpg",
                    tags: ["HealthTech SaaS", "WebRTC Video Consults", "GDPR + MFA", "iDEAL / SEPA"],
                    year: "2026",
                    client: "Flagship Model: HealthBridge Europe",
                    type: "Licensable Healthcare Platform",
                    loc: "Netherlands • European Union",
                    preview: null,
                    desc: "Digital healthcare ecosystem ready for licensing to any clinic, doctor network, or medical center: 16 specialized medical departments, live WebRTC video consultations, AI health copilot, e-pharmacy with medication reminders and drug interaction checker, clinic directory, patient/doctor/admin portals, and iDEAL/SEPA payments. Built with MFA, audit logs, and GDPR consent management.",
                    quote: "Trilingual digital healthcare respecting European patient privacy from architecture to production.",
                    kpiLabels: { speed: "Medical Depts", conv: "UI Languages", sales: "Compliance" },
                    kpiSpeed: '16', kpiConversion: 'AR / NL / EN', kpiSales: 'GDPR',
                    techs: ['Next.js', 'TypeScript', 'shadcn/ui', 'Prisma + PostgreSQL', 'NextAuth + MFA', 'WebRTC', 'PWA'],
                    gallery: ["./assets/work-healthbridge-hero.jpg"]
                },
                {
                    id: "omnibakery",
                    name: "S&R OmniBakery™",
                    subtitle: "Universal bakery ERP: cloud POS, production, inventory, and fleet distribution",
                    heroImg: "./assets/work-omnibakery-hero.jpg",
                    tags: ["Bakery ERP", "Cloud POS", "Driver Web App", "HACCP + BTW"],
                    year: "2026",
                    client: "Flagship Model: Queen Bakery — NL",
                    type: "Licensable Bakery ERP Platform",
                    loc: "Netherlands • Europe",
                    preview: null,
                    desc: "Complete operating system ready for licensing to any bakery, chain, or confectionery workshop, featuring three operating profiles: Oriental bakeries & B2B distribution, Turkish bakeries & sweets (weight/piece pricing), and European artisan bakeries (pre-order shop). Includes cloud POS, driver web app with Google Maps routes and proof of delivery, oven scheduling, raw material tracking, HACCP allergen labeling, and BTW 9%/21% tax invoicing.",
                    quote: "From oven to customer doorstep: one system managing production, sales, logistics, and corporate taxation.",
                    kpiLabels: { speed: "Profiles", conv: "BTW Tax", sales: "Food Safety" },
                    kpiSpeed: '3', kpiConversion: '9% / 21%', kpiSales: 'HACCP',
                    techs: ['Next.js', 'Prisma', 'Cloud POS', 'Driver Web App', 'Google Maps', 'Caddy'],
                    gallery: ["./assets/work-omnibakery-hero.jpg", "./assets/work-bakery-hero.jpg", "./assets/work-bakery-pos.jpg"]
                }
            ]
        };

        
        const DEFAULT_KPI_LABELS = {
            strip: { speed: 'Load Speed', conv: 'Conversion Rate', sales: 'Sales Growth' },
            modal: { speed: 'Response Time', conv: 'Conversion Rate', sales: 'Sales Growth' }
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

        // CoreSync System Controller
        function switchWorkTab(category, btn) {
            currentWorkCategory = category;
            currentWorkProjectIdx = 0;

            // CoreSync System Controller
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

        // CoreSync System Controller
        function renderActiveWork() {
            const list = projectsDB[currentWorkCategory] || [];
            if (!list.length) return;

            if (currentWorkProjectIdx >= list.length) currentWorkProjectIdx = 0;
            if (currentWorkProjectIdx < 0) currentWorkProjectIdx = list.length - 1;

            const activeProject = list[currentWorkProjectIdx];
            applyKpiLabels(activeProject);

            // CoreSync System Controller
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

            // CoreSync System Controller
            const subLabel = document.getElementById('project-subtitle-label');
            if (subLabel) subLabel.textContent = activeProject.subtitle;

            // KPIs
            const kpiSpeed = document.getElementById('work-kpi-speed');
            if (kpiSpeed) kpiSpeed.textContent = activeProject.kpiSpeed || '0.34s';
            const kpiConv = document.getElementById('work-kpi-conv');
            if (kpiConv) kpiConv.textContent = activeProject.kpiConversion || '+185%';
            const kpiSales = document.getElementById('work-kpi-sales');
            if (kpiSales) kpiSales.textContent = activeProject.kpiSales || '+4.2x';

            // Browser URL & Preview Buttons
            const browserUrl = document.getElementById('work-browser-url-text');
            const liveBtn = document.getElementById('work-live-preview-btn');
            const liveBadge = document.getElementById('work-live-badge');
            const displayUrl = activeProject.preview ? (activeProject.previewLabel || activeProject.preview.replace(/^https?:\/\//, '')) : `coresync-solutions.com/portfolio/${activeProject.id}`;
            if (browserUrl) browserUrl.textContent = displayUrl;

            if (liveBadge) {
                if (activeProject.preview) {
                    liveBadge.innerHTML = '<span class="live-dot"></span> Live / Online';
                    liveBadge.style.color = '#10b981';
                    liveBadge.style.borderColor = 'rgba(16, 185, 129, 0.45)';
                    liveBadge.style.background = 'rgba(16, 185, 129, 0.15)';
                } else if (currentWorkCategory === 'identity') {
                    liveBadge.innerHTML = '<span class="live-dot dot-gold"></span> Brand & Emblem';
                    liveBadge.style.color = '#d4af37';
                    liveBadge.style.borderColor = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.45)';
                    liveBadge.style.background = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.15)';
                } else {
                    liveBadge.innerHTML = '<span class="live-dot dot-cyan"></span> Certified Architecture';
                    liveBadge.style.color = '#38bdf8';
                    liveBadge.style.borderColor = 'rgba(56, 189, 248, 0.45)';
                    liveBadge.style.background = 'rgba(6, 182, 212, 0.12)';
                }
            }

            if (liveBtn) {
                if (activeProject.preview) {
                    liveBtn.href = activeProject.preview;
                    liveBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg><span>Live Demo ↗</span>';
                    liveBtn.onclick = null;
                    liveBtn.style.display = 'inline-flex';
                    liveBtn.target = '_blank';
                } else if (currentWorkCategory === 'identity') {
                    liveBtn.href = '#!';
                    liveBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg><span>View Logo & Identity 🔍</span>';
                    liveBtn.onclick = (e) => { e.preventDefault(); openCurrentProjectModal(); };
                    liveBtn.style.display = 'inline-flex';
                    liveBtn.target = '_self';
                } else {
                    liveBtn.href = '#!';
                    liveBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg><span>Explore System ⚡</span>';
                    liveBtn.onclick = (e) => { e.preventDefault(); openCurrentProjectModal(); };
                    liveBtn.style.display = 'inline-flex';
                    liveBtn.target = '_self';
                }
            }

            // CoreSync System Controller
            const mainImg = document.getElementById('work-main-image');
            if (mainImg) {
                mainImg.src = activeProject.heroImg;
                mainImg.alt = activeProject.name;
            }

            // CoreSync System Controller
            const tagsContainer = document.getElementById('work-project-tags');
            if (tagsContainer) {
                tagsContainer.innerHTML = '';
                activeProject.tags.forEach(t => {
                    const tagEl = document.createElement('span');
                    tagEl.className = 'tf-btn style-2';
                    tagEl.textContent = t;
                    tagsContainer.appendChild(tagEl);
                });
            }

            // Counter
            const counterEl = document.getElementById('work-project-counter');
            if (counterEl) {
                const cur = String(currentWorkProjectIdx + 1).padStart(2, '0');
                const tot = String(list.length).padStart(2, '0');
                counterEl.textContent = `${cur} / ${tot}`;
            }

            // CoreSync System Controller
            const yearEl = document.getElementById('work-project-year');
            if (yearEl && activeProject.year) {
                const y = String(activeProject.year);
                if (y.length === 4) {
                    yearEl.innerHTML = `${y.substring(0, 2)}<span class="gold-accent">${y.substring(2)}</span>`;
                } else {
                    yearEl.textContent = y;
                }
            }
        }

        // CoreSync System Controller
        function cycleProject(step) {
            const list = projectsDB[currentWorkCategory] || [];
            if (!list.length) return;
            currentWorkProjectIdx = (currentWorkProjectIdx + step + list.length) % list.length;
            renderActiveWork();
        }

        // CoreSync System Controller
        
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

        // CoreSync System Controller
        function openProjectModalWithData(p) {
            if (!p) return;

            // CoreSync System Controller
            document.getElementById('projectModalTitle').textContent = p.name;
            document.getElementById('projectModalDescription').textContent = p.desc;
            document.getElementById('projectModalClient').textContent = p.client;
            document.getElementById('projectModalType').textContent = p.type;
            document.getElementById('projectModalYear').textContent = p.year;
            document.getElementById('projectModalLoc').textContent = p.loc;
            document.getElementById('projectModalQuote').textContent = `"${p.quote}"`;

            // CoreSync System Controller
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

            // CoreSync System Controller
            const galleryContainer = document.getElementById('projectModalGallery');
            if (galleryContainer) {
                galleryContainer.innerHTML = '';
                const imgs = p.gallery && p.gallery.length ? p.gallery : [p.heroImg];
                imgs.forEach((imgUrl, i) => {
                    const item = document.createElement('div');
                    item.className = 'project-gallery-item';
                    item.title = 'Click to zoom and inspect in 4K resolution';
                    item.innerHTML = `
                        <img class="project-gallery-img" loading="lazy" decoding="async" src="${imgUrl}" alt="${p.name} - Gallery Slide ${i + 1}" />
                        <div class="project-gallery-zoom-trigger">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                            <span>4K Zoom &amp; Pan</span>
                        </div>
                    `;
                    item.onclick = function() {
                        if (window.openImageZoom) {
                            window.openImageZoom(imgUrl, `${p.name} • 4K Detail Inspection`);
                        }
                    };
                    galleryContainer.appendChild(item);
                });
                // CoreSync System Controller
                const mediaPanel = document.querySelector('.project-modal__media');
                if (mediaPanel) mediaPanel.scrollTop = 0;
            }

            // Add dynamic KPIs with counter-up animation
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
                    const suffix = strValue.replace(numMatch[1], '');
                    animateValue(el, 0, num, 1200, suffix);
                } else {
                    el.textContent = strValue;
                }
            };

            parseAndAnimate(kpiConv, p.kpiConversion || '+142%');
            parseAndAnimate(kpiSpeed, p.kpiSpeed || '0.38s');
            parseAndAnimate(kpiSales, p.kpiSales || '+3.4x');

            // Add tech pills
            const techPills = document.getElementById('projectModalTechPills');
            if (techPills) {
                const techs = p.techs || ['Next.js 15', 'iDEAL & Stripe', 'TailwindCSS'];
                techPills.innerHTML = techs.map(t => `<span class="project-tech-pill">${t}</span>`).join('');
            }

            // Active Brand Kit State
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

        // CoreSync System Controller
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

        // CoreSync System Controller
        function closeProjectModal() {
            const modal = document.getElementById('projectModal');
            if (modal) {
                modal.classList.remove('active');
                modal.classList.remove('is-open');
                modal.classList.remove('is-wide');
                document.body.style.overflow = '';
                const expandText = document.getElementById('projectModalExpandText');
                if (expandText) expandText.textContent = 'Wide View';
            }
        }

        // CoreSync System Controller
        function toggleWideView() {
            const modal = document.getElementById('projectModal');
            const expandText = document.getElementById('projectModalExpandText');
            if (!modal) return;

            const isWide = modal.classList.toggle('is-wide');
            if (expandText) {
                expandText.textContent = isWide ? 'Show Details' : 'Wide View';
            }
        }

        // CoreSync System Controller
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                closeProjectModal();
                if (typeof closeDirectCallModal === 'function') closeDirectCallModal();
            }
        });

        // CoreSync System Controller
        document.addEventListener('DOMContentLoaded', function() {
            switchWorkTab('websites');
        });

        // CoreSync System Controller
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

        // CoreSync System Controller
        // Luxury mobile side drawer open/close controller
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

        // CoreSync System Controller
        function toggleFaq(btn) {
            const body = btn.nextElementSibling;
            const isVisible = body.classList.contains('is-open');

            // CoreSync System Controller
            document.querySelectorAll('.accordion-collapse-body').forEach(b => b.classList.remove('is-open'));
            document.querySelectorAll('.accordion-action').forEach(a => a.classList.add('collapsed'));

            if (!isVisible) {
                body.classList.add('is-open');
                btn.classList.remove('collapsed');
            }
        }

        // CoreSync System Controller
        function openDirectCallModal() {
            document.getElementById('directCallModal').classList.add('active');
        }

        function closeDirectCallModal() {
            document.getElementById('directCallModal').classList.remove('active');
        }

        // High-Performance Cursor Trail Engine (Auto-sleeps when idle to save 100% CPU/GPU on scroll)
        const canvas = document.getElementById('trail');
        if (canvas && window.innerWidth >= 1200) {
            const ctx = canvas.getContext('2d');
            let points = [];
            let isRunning = false;
            
            function resizeCanvas() {
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
            }
            window.addEventListener('resize', resizeCanvas, { passive: true });
            resizeCanvas();

            window.addEventListener('mousemove', function (e) {
                points.push({ x: e.clientX, y: e.clientY, life: 1 });
                if (!isRunning) {
                    isRunning = true;
                    requestAnimationFrame(renderTrail);
                }
            }, { passive: true });

            function renderTrail() {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                for (let i = 0; i < points.length; i++) {
                    const p = points[i];
                    p.life -= 0.05;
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
                if (points.length > 0) {
                    requestAnimationFrame(renderTrail);
                } else {
                    isRunning = false;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                }
            }
        }
    