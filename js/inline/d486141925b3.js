
    // الحالة الافتراضية: التصميم الأول المعتمد
    let currentVariant = 0;
    let color1 = "#0ea5e9";
    let color2 = "#0284c7";

    // دوال التهيئة الأولية
    window.onload = function() {
      lucide.createIcons();
      updateLogo();
    };

    
    // ==========================================
    // محرك التحكم بشدة التوهج والنبض (Glow Controls)
    // ==========================================
    let currentGlow = 12;
    let isPulseActive = true;

    function changeGlowIntensity(val) {
      currentGlow = parseInt(val);
      document.getElementById('glow-val-label').textContent = val + 'px';
      updateLogo();
    }

    function togglePulseGlow(checked) {
      isPulseActive = checked;
      updateLogo();
    }

    // ==========================================
    // تفاعل بطاقة الأعمال ثلاثية الأبعاد (3D Card Tilt)
    // ==========================================
    function handleCard3dMove(e, card) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -16;
      const rotateY = ((x - centerX) / centerX) * 16;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.04, 1.04, 1.04)`;

      const sheen = document.getElementById('card-sheen');
      if (sheen) {
        sheen.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255,255,255,0.4) 0%, transparent 65%)`;
      }
    }

    function resetCard3d(card) {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      const sheen = document.getElementById('card-sheen');
      if (sheen) {
        sheen.style.background = 'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.6) 50%, transparent 60%)';
      }
    }

    function copyColorCode(hex) {
      copyToClipboard(hex);
      showToast(`تم نسخ كود اللون: ${hex}`);
    }

    function exportBrandBookPdf() {
      window.print();
    }

    function selectVariant(id) {
      currentVariant = id;
      const btn0 = document.getElementById('var-btn-0');
      const btn4 = document.getElementById('var-btn-4');

      if (id === 0) {
        if (btn0) btn0.className = "p-3 rounded-xl border border-cyan-500 bg-cyan-500/20 text-cyan-300 text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition ring-1 ring-cyan-400 shadow-md shadow-cyan-500/10";
        if (btn4) btn4.className = "p-3 rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:text-white text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition";
        if (color1 === '#facc15' || color1 === '#d4af37') {
          setColorTheme('#0ea5e9', '#0284c7');
        }
      } else if (id === 4) {
        if (btn0) btn0.className = "p-3 rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:text-white text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition";
        if (btn4) btn4.className = "p-3 rounded-xl border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition ring-1 ring-amber-400 shadow-md shadow-amber-500/10";
        if (color1 !== '#facc15' && color1 !== '#d4af37') {
          setColorTheme('#d4af37', '#e6ca9f');
        }
      }
      updateLogo();
    }

    function setColorTheme(c1, c2) {
      color1 = c1;
      color2 = c2;
      document.getElementById('color-picker-1').value = c1;
      document.getElementById('color-picker-2').value = c2;
      document.getElementById('color-hex-1').textContent = c1;
      document.getElementById('color-hex-2').textContent = c2;
      updateLogo();
    }

    function manualColorChange() {
      color1 = document.getElementById('color-picker-1').value;
      color2 = document.getElementById('color-picker-2').value;
      document.getElementById('color-hex-1').textContent = color1;
      document.getElementById('color-hex-2').textContent = color2;
      updateLogo();
    }

    // توليد كود SVG حسب الإعدادات
    function generateSvgString(showText = true, size = 180) {
      const brand = document.getElementById('input-brand-name').value || "S&R";
      const sub = document.getElementById('input-sub-name').value || "CoreSync";
      const tag = document.getElementById('input-tagline').value || "Solutions";

      let iconSvg = '';

      if (currentVariant === 0) {
        // The Official Quantum Orbital & Sync Orb (التصميم الأول المعتمد)
        iconSvg = `
          <g>
            <defs>
              <radialGradient id="officialOrbGrad" cx="45%" cy="38%" r="62%">
                <stop offset="0%" stop-color="${color1}" stop-opacity="0.95" />
                <stop offset="40%" stop-color="${color2}" stop-opacity="0.9" />
                <stop offset="75%" stop-color="#033054" stop-opacity="0.98" />
                <stop offset="100%" stop-color="#021a30" stop-opacity="1" />
              </radialGradient>
              <linearGradient id="officialBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${color1}" stop-opacity="0.9" />
                <stop offset="100%" stop-color="${color2}" stop-opacity="0.5" />
              </linearGradient>
            </defs>
            <!-- الحلقة المدارية الخارجية الدقيقة -->
            <circle cx="50" cy="50" r="44" fill="none" stroke="${color1}" stroke-opacity="0.45" stroke-width="0.75" />
            
            <!-- عقدتان متزامنتان على المحيط -->
            <g transform="rotate(-35 50 50) translate(94, 50)">
              <circle cx="0" cy="0" r="2.4" fill="${color1}" stroke="#ffffff" stroke-width="0.4" />
            </g>
            <g transform="rotate(145 50 50) translate(94, 50)">
              <circle cx="0" cy="0" r="2.4" fill="${color1}" stroke="#ffffff" stroke-width="0.4" />
            </g>

            <!-- مدارات التزامن الثنائية المائلة -->
            <ellipse cx="50" cy="50" rx="43" ry="18" transform="rotate(35 50 50)" fill="none" stroke="${color1}" stroke-opacity="0.35" stroke-width="0.8" />
            <ellipse cx="50" cy="50" rx="43" ry="18" transform="rotate(-35 50 50)" fill="none" stroke="${color1}" stroke-opacity="0.35" stroke-width="0.8" />

            <!-- الكرة المركزية الزرقاء المضيئة -->
            <circle cx="50" cy="50" r="33.5" fill="url(#officialOrbGrad)" stroke="url(#officialBorderGrad)" stroke-width="1.25" />

            <!-- النجمة الملكية ثلاثية الأبعاد (3D Faceted Star) -->
            <g transform="translate(50, 28) scale(0.22)" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.7))">
              <polygon points="0,0 0,-30 -7.8,-9.5" fill="#ffffff" />
              <polygon points="0,0 0,-30 7.8,-9.5" fill="${color2}" />
              <polygon points="0,0 28.5,-9.3 7.8,-9.5" fill="#ffffff" />
              <polygon points="0,0 28.5,-9.3 17.6,5.8" fill="${color2}" />
              <polygon points="0,0 17.6,24.3 17.6,5.8" fill="${color1}" />
              <polygon points="0,0 17.6,24.3 0,11.5" fill="${color2}" />
              <polygon points="0,0 -17.6,24.3 0,11.5" fill="${color2}" />
              <polygon points="0,0 -17.6,24.3 -17.6,5.8" fill="${color1}" />
              <polygon points="0,0 -28.5,-9.3 -17.6,5.8" fill="${color1}" />
              <polygon points="0,0 -28.5,-9.3 -7.8,-9.5" fill="#ffffff" />
            </g>

            <!-- المونوغرام S&R بالخط الكلاسيكي الفاخر المتناسق بتباعد متوازن -->
            <text x="35" y="56" font-family="'Playfair Display', 'Times New Roman', serif" font-size="27" font-weight="800" fill="#ffffff" text-anchor="middle">S</text>
            <text x="49.5" y="51.5" font-family="'Playfair Display', 'Times New Roman', serif" font-style="italic" font-size="16" font-weight="700" fill="${color1}" text-anchor="middle">&amp;</text>
            <text x="64.5" y="56" font-family="'Playfair Display', 'Times New Roman', serif" font-size="27" font-weight="800" fill="#ffffff" text-anchor="middle">R</text>

            <!-- عبارة CORESYNC الرسمية أسفل الأحرف -->
            <text x="50" y="68.5" font-family="'Playfair Display', 'Cinzel', serif" font-size="4.2" font-weight="700" letter-spacing="1.2px" fill="${color1}" text-anchor="middle">CORESYNC</text>
          </g>
        `;
      } else if (currentVariant === 4) {
        // Royal Neon Gold & Kinetic Star (النسخة النيونية الملكية للتصميم الأول)
        iconSvg = `
          <g>
            <defs>
              <style>
                @keyframes orbitSlow4 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                @keyframes counterOrbit4 { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
                @keyframes neonPulse4 {
                  0%, 100% { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 4px ${color1}) drop-shadow(0 0 10px ${color2}); opacity: 1; }
                  50% { filter: drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px ${color1}) drop-shadow(0 0 16px ${color2}); opacity: 0.92; }
                }
                @keyframes starGlint4 {
                  0%, 100% { transform: scale(1) rotate(0deg); opacity: 1; }
                  50% { transform: scale(1.3) rotate(45deg); opacity: 0.8; }
                }
                .orb-rot-4 { transform-origin: 50px 50px; animation: orbitSlow4 24s linear infinite; }
                .orb-rot-sat-4 { transform-origin: 50px 50px; animation: orbitSlow4 14s linear infinite; }
                .orb-rot-c-4 { transform-origin: 50px 50px; animation: counterOrbit4 30s linear infinite; }
                .neon-pulse-4 { animation: neonPulse4 3s ease-in-out infinite; }
                .star-glint-4 { transform-origin: 50px 25px; animation: starGlint4 2.2s ease-in-out infinite; }
              
    /* تنسيقات الطباعة الدقيقة لبطاقات الأعمال */
    @media print {
      body * {
        visibility: hidden !important;
      }
      #print-area, #print-area * {
        visibility: visible !important;
      }
      #print-area {
        position: fixed !important;
        left: 0 !important;
        top: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: #ffffff !important;
        padding: 20mm !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 15mm !important;
        z-index: 999999 !important;
      }
      .no-print {
        display: none !important;
      }
    }

  </style>
              <radialGradient id="neonOrbGrad4" cx="45%" cy="38%" r="65%">
                <stop offset="0%" stop-color="#2a1a00" stop-opacity="0.95" />
                <stop offset="60%" stop-color="#120b00" stop-opacity="0.98" />
                <stop offset="100%" stop-color="#000000" stop-opacity="1" />
              </radialGradient>
              <filter id="bloom4" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.5" result="b1"/>
                <feGaussianBlur stdDeviation="6" result="b2"/>
                <feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>
            <circle cx="50" cy="50" r="44" fill="none" stroke="${color1}" stroke-opacity="0.8" stroke-width="0.9" filter="url(#bloom4)" />
            <circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="0.3" />

            <g class="orb-rot-sat-4">
              <g transform="rotate(0 50 50) translate(94 50)"><circle cx="0" cy="0" r="2.8" fill="${color1}" filter="url(#bloom4)"/><circle cx="0" cy="0" r="1.5" fill="#ffffff"/></g>
              <g transform="rotate(180 50 50) translate(94 50)"><circle cx="0" cy="0" r="2.8" fill="${color1}" filter="url(#bloom4)"/><circle cx="0" cy="0" r="1.5" fill="#ffffff"/></g>
            </g>

            <g class="orb-rot-4">
              <ellipse cx="50" cy="50" rx="43" ry="18" fill="none" stroke="${color1}" stroke-opacity="0.45" stroke-width="0.7" />
              <ellipse cx="50" cy="50" rx="43" ry="18" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.3" stroke-dasharray="4 40" />
            </g>
            <g class="orb-rot-c-4">
              <ellipse cx="50" cy="50" rx="18" ry="43" fill="none" stroke="${color2}" stroke-opacity="0.45" stroke-width="0.7" />
              <ellipse cx="50" cy="50" rx="18" ry="43" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.3" stroke-dasharray="4 40" />
            </g>

            <g class="neon-pulse-4">
              <circle cx="50" cy="50" r="33.5" fill="url(#neonOrbGrad4)" stroke="${color1}" stroke-width="1.2" filter="url(#bloom4)" />
              <circle cx="50" cy="50" r="33" fill="none" stroke="#ffffff" stroke-width="0.4" stroke-opacity="0.8" />
            </g>

            <g class="neon-pulse-4">
              <g filter="url(#bloom4)">
                <text x="35" y="56" font-family="'Playfair Display', serif" font-size="27" font-weight="800" fill="#ffffff" stroke="${color1}" stroke-width="1.2" text-anchor="middle">S</text>
                <text x="49.5" y="51.5" font-family="'Playfair Display', serif" font-style="italic" font-size="16" font-weight="700" fill="${color1}" stroke="${color2}" stroke-width="0.8" text-anchor="middle">&amp;</text>
                <text x="64.5" y="56" font-family="'Playfair Display', serif" font-size="27" font-weight="800" fill="#ffffff" stroke="${color1}" stroke-width="1.2" text-anchor="middle">R</text>
              </g>
              <text x="35" y="56" font-family="'Playfair Display', serif" font-size="27" font-weight="800" fill="#ffffff" text-anchor="middle">S</text>
              <text x="49.5" y="51.5" font-family="'Playfair Display', serif" font-style="italic" font-size="16" font-weight="700" fill="${color1}" text-anchor="middle">&amp;</text>
              <text x="64.5" y="56" font-family="'Playfair Display', serif" font-size="27" font-weight="800" fill="#ffffff" text-anchor="middle">R</text>
            </g>

            <!-- عبارة CORESYNC الرسمية أسفل الأحرف -->
            <text x="50" y="68.5" font-family="'Playfair Display', 'Cinzel', serif" font-size="4.2" font-weight="700" letter-spacing="1.2px" fill="${color1}" text-anchor="middle">CORESYNC</text>

            <g class="star-glint-4">
              <g transform="translate(50, 27) scale(0.22)" filter="url(#bloom4)">
                <polygon points="0,0 0,-30 -7.8,-9.5" fill="#ffffff" />
                <polygon points="0,0 0,-30 7.8,-9.5" fill="${color2}" />
                <polygon points="0,0 28.5,-9.3 7.8,-9.5" fill="#ffffff" />
                <polygon points="0,0 28.5,-9.3 17.6,5.8" fill="${color2}" />
                <polygon points="0,0 17.6,24.3 17.6,5.8" fill="${color1}" />
                <polygon points="0,0 17.6,24.3 0,11.5" fill="${color2}" />
                <polygon points="0,0 -17.6,24.3 0,11.5" fill="${color2}" />
                <polygon points="0,0 -17.6,24.3 -17.6,5.8" fill="${color1}" />
                <polygon points="0,0 -28.5,-9.3 -17.6,5.8" fill="${color1}" />
                <polygon points="0,0 -28.5,-9.3 -7.8,-9.5" fill="#ffffff" />
              </g>
            </g>
          </g>
        `;
      }

      if (!showText) {
        return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" fill="none" xmlns="http://www.w3.org/2000/svg">${iconSvg}</svg>`;
      }

      if (currentVariant === 4) {
        return `
          <svg viewBox="0 0 100 145" width="${size}" height="${size * 1.45}" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <style>
                @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@800&amp;family=Plus+Jakarta+Sans:wght@700;800&amp;display=swap');
                @keyframes textGlow4 {
                  0%, 100% { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 5px ${color1}) drop-shadow(0 0 12px ${color2}); }
                  50% { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 3px ${color1}) drop-shadow(0 0 8px ${color2}); }
                }
                .neon-txt-4 { animation: textGlow4 3s ease-in-out infinite; }
              
    /* تنسيقات الطباعة الدقيقة لبطاقات الأعمال */
    @media print {
      body * {
        visibility: hidden !important;
      }
      #print-area, #print-area * {
        visibility: visible !important;
      }
      #print-area {
        position: fixed !important;
        left: 0 !important;
        top: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: #ffffff !important;
        padding: 20mm !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 15mm !important;
        z-index: 999999 !important;
      }
      .no-print {
        display: none !important;
      }
    }

  </style>
            </defs>
            ${iconSvg}
            <g class="neon-txt-4">
              <text x="50" y="118" font-family="'Figtree', sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="-0.3">
                ${brand} <tspan fill="${color1}">${sub}</tspan>
              </text>
              <text x="50" y="132" font-family="'Figtree', sans-serif" font-size="7" font-weight="700" fill="${color1}" text-anchor="middle" letter-spacing="3.5">
                ${tag.toUpperCase()}
              </text>
            </g>
          </svg>
        `;
      }

      // النمط الافتراضي للتصميم الأول
      return `
        <svg viewBox="0 0 100 138" width="${size}" height="${size * 1.38}" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&amp;family=Plus+Jakarta+Sans:wght@700;800&amp;display=swap');
            
    /* تنسيقات الطباعة الدقيقة لبطاقات الأعمال */
    @media print {
      body * {
        visibility: hidden !important;
      }
      #print-area, #print-area * {
        visibility: visible !important;
      }
      #print-area {
        position: fixed !important;
        left: 0 !important;
        top: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: #ffffff !important;
        padding: 20mm !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 15mm !important;
        z-index: 999999 !important;
      }
      .no-print {
        display: none !important;
      }
    }

  </style>
          </defs>
          ${iconSvg}
          <text x="50" y="118" font-family="'Figtree', sans-serif" font-size="10.2" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="-0.2">
            ${brand} <tspan fill="${color1}">${sub}</tspan>
          </text>
          <text x="50" y="130" font-family="'Figtree', sans-serif" font-size="6.8" font-weight="700" fill="#94a3b8" text-anchor="middle" letter-spacing="3">
            ${tag.toUpperCase()}
          </text>
        </svg>
      `;
    }

    // تحديث الشعار في كل الأماكن الحية
    function updateLogo() {
      const container = document.getElementById('svg-render-container');
      const fullSvg = generateSvgString(true, 200);
      container.innerHTML = fullSvg;

      // تحديث المصغر في Navbar
      const brand = document.getElementById('input-brand-name').value || "S&R";
      const sub = document.getElementById('input-sub-name').value || "CoreSync";
      const miniNav = document.getElementById('mini-logo-nav');
      miniNav.innerHTML = `
        <div class="w-6 h-6 flex items-center justify-center">${generateSvgString(false, 24)}</div>
        <div class="text-xs font-tech font-bold text-white tracking-tight leading-none">${brand} <span style="color:${color1}">${sub}</span></div>
      `;

      // تحديث أيقونة التطبيق
      document.getElementById('mini-app-icon').innerHTML = generateSvgString(false, 34);

      // تحديث هالة الضوء
      document.getElementById('ambient-glow').style.background = `radial-gradient(circle at center, ${color1}25 0%, transparent 65%)`;

      // تحديث كود المعاينة النصي
      document.getElementById('code-display').textContent = fullSvg.trim();
    }

    // تغيير خلفية المسرح
    function setThemeBg(type) {
      const stage = document.getElementById('canvas-stage');
      const b1 = document.getElementById('bg-btn-dark');
      const b2 = document.getElementById('bg-btn-light');
      const b3 = document.getElementById('bg-btn-navy');

      [b1, b2, b3].forEach(b => {
        b.className = "px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white flex items-center gap-1.5 transition";
      });

      if (type === 'dark') {
        stage.style.backgroundColor = '#09090b';
        b1.className = "px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-white flex items-center gap-1.5 transition";
      } else if (type === 'light') {
        stage.style.backgroundColor = '#ffffff';
        b2.className = "px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-white flex items-center gap-1.5 transition";
      } else if (type === 'navy') {
        stage.style.backgroundColor = '#0b1329';
        b3.className = "px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-white flex items-center gap-1.5 transition";
      }
    }

    // تحميل ملف SVG
    function downloadSvg() {
      const svgData = generateSvgString(true, 400);
      const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sr-coresync-official-logo.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("تم تنزيل ملف SVG للتصميم الأول بدقة لا نهائية!");
    }

    // نسخ الكود
    function copyCurrentSvgCode() {
      const svgData = generateSvgString(true, 240);
      copyToClipboard(svgData);
      showToast("تم نسخ كود الـ SVG إلى الحافظة!");
    }

    function copyRawCode() {
      const code = document.getElementById('code-display').textContent;
      copyToClipboard(code);
      showToast("تم نسخ كود SVG للاستخدام البرمجي!");
    }

    function copyToClipboard(text) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      const txt = document.getElementById('toast-text');
      txt.textContent = msg;
      toast.classList.remove('translate-y-20', 'opacity-0');
      setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
      }, 3000);
    }

    
    // ==========================================
    // 6. مودال وطباعة بطاقات الأعمال المعتمدة (Business Card Print & Export)
    // ==========================================
    function openCardPrintModal() {
      const modal = document.getElementById('card-print-modal');
      if (modal) {
        modal.classList.remove('hidden');
        lucide.createIcons();
      }
    }

    function closeCardPrintModal() {
      const modal = document.getElementById('card-print-modal');
      if (modal) modal.classList.add('hidden');
    }

    function toggleBleedGuide(show) {
      const front = document.getElementById('print-card-front');
      const back = document.getElementById('print-card-back');
      if (show) {
        front.style.outline = '2px dashed rgba(245, 158, 11, 0.4)';
        back.style.outline = '2px dashed rgba(6, 182, 212, 0.4)';
      } else {
        front.style.outline = 'none';
        back.style.outline = 'none';
      }
    }

    function triggerCardPrint() {
      // نسخ المحتوى إلى منطقة الطباعة المخصصة
      const frontSrc = document.getElementById('print-card-front').innerHTML;
      const backSrc = document.getElementById('print-card-back').innerHTML;
      const sheetFront = document.getElementById('print-sheet-front');
      const sheetBack = document.getElementById('print-sheet-back');
      
      if (sheetFront && sheetBack) {
        sheetFront.innerHTML = frontSrc;
        sheetBack.innerHTML = backSrc;
      }
      
      const printArea = document.getElementById('print-area');
      printArea.classList.remove('hidden');
      window.print();
      printArea.classList.add('hidden');
    }

    function downloadCardsAsSvg() {
      const frontSvg = generateBusinessCardSvg('front');
      const blob = new Blob([frontSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SR-CoreSync-Business-Card-85x55mm.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('تم تنزيل بطاقة الأعمال بدقة متجهة SVG عالية النقاء!');
    }

    function generateBusinessCardSvg(face = 'front') {
      if (face === 'front') {
        return `<svg viewBox="0 0 850 550" width="850" height="550" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="cardGrad" cx="85%" cy="15%" r="75%">
              <stop offset="0%" stop-color="#2a241b"/>
              <stop offset="75%" stop-color="#0d0d12"/>
            </radialGradient>
          </defs>
          <rect width="850" height="550" rx="30" fill="url(#cardGrad)" stroke="#d4af37" stroke-width="4"/>
          <text x="60" y="80" font-family="'Figtree', sans-serif" font-size="28" font-weight="800" fill="#ffffff">S&amp;R CORESYNC</text>
          <text x="60" y="110" font-family="'JetBrains Mono', monospace" font-size="16" fill="#d4af37" letter-spacing="4">SOLUTIONS B.V.</text>
          
          <text x="60" y="270" font-family="'Figtree', sans-serif" font-size="34" font-weight="800" fill="#ffffff">Eng. Mohammad Salim Aziza</text>
          <text x="60" y="305" font-family="'JetBrains Mono', monospace" font-size="18" fill="#f59e0b">Co-Founder &amp; CTO // Cloud Architect</text>
          
          <text x="60" y="380" font-family="'Figtree', sans-serif" font-size="30" font-weight="800" fill="#e4e4e7">Mr. Mohammad Raed Kaakeh</text>
          <text x="60" y="415" font-family="'JetBrains Mono', monospace" font-size="18" fill="#d97706">Co-Founder &amp; CFO // Financial ERP</text>
          
          <line x1="60" y1="465" x2="790" y2="465" stroke="#333" stroke-width="2"/>
          <text x="60" y="505" font-family="'JetBrains Mono', monospace" font-size="16" fill="#a1a1aa">Keizersgracht 482, Amsterdam</text>
        </svg>`;
      }
      return '';
    }

    // ==========================================
    // 7. محرك توليد وتنزيل حزمة أصول الهوية بالكامل (Instant ZIP Pack Generator)
    // ==========================================
    async function downloadAssetsZipPack() {
      const btn = document.getElementById('btn-zip-pack');
      const btnText = document.getElementById('zip-btn-text');
      
      if (typeof JSZip === 'undefined') {
        showToast('جاري تجهيز محرك الضغط... يرجى الانتظار ثانية.');
        return;
      }

      if (btnText) btnText.textContent = 'جاري تجميع الملفات (ZIP)...';
      if (btn) btn.disabled = true;

      try {
        const zip = new JSZip();

        // 1. الشعار الأول المعتمد (SVG)
        const svgQuantum = generateSvgString(true, 300);
        zip.file("01-Logo-Official-Quantum-Orb.svg", svgQuantum);

        // 2. الشعار النيوني الذهبي الملكي (SVG)
        const currentTmp = currentVariant;
        currentVariant = 4;
        const colorTmp1 = color1;
        const colorTmp2 = color2;
        color1 = '#d4af37';
        color2 = '#e6ca9f';
        const svgRoyalGold = generateSvgString(true, 300);
        zip.file("02-Logo-Royal-Neon-Gold.svg", svgRoyalGold);
        
        // استعادة الحالة
        currentVariant = currentTmp;
        color1 = colorTmp1;
        color2 = colorTmp2;

        // 3. رمز الشعار المستقل (Icon Only Vector)
        const svgIconOnly = generateSvgString(false, 180);
        zip.file("03-Logo-Emblem-Icon-Only.svg", svgIconOnly);

        // 4. بطاقة الأعمال الفاخرة (SVG Vector 85x55mm)
        zip.file("04-Founders-Business-Card-85x55mm.svg", generateBusinessCardSvg('front'));
        zip.file("05-Eng-Mohammad-Salim-Aziza.vcf", generateVCardContent('salim'));
        zip.file("06-Mr-Mohammad-Raed-Kaakeh.vcf", generateVCardContent('raed'));

        // 5. ملف أكواد الألوان والتوكنز الرسمية (JSON)
        const tokensJson = {
          brand: "S&R CoreSync",
          headquarters: "Keizersgracht 482, Amsterdam, The Netherlands",
          kvk: "",
          btw: "",
          colors: {
            royalGold: { hex: "#d4af37", rgb: "rgb(197, 168, 128)", usage: "Primary Luxury Brand & High-Tier Assets" },
            cyberCyan: { hex: "#38bdf8", rgb: "rgb(56, 189, 248)", usage: "Cloud Architecture & Tech Interfaces" },
            fintechEmerald: { hex: "#10b981", rgb: "rgb(16, 185, 129)", usage: "Financial Metrics & Positive Trends" },
            obsidianBlack: { hex: "#010907", rgb: "rgb(1, 9, 7)", usage: "Deep Background Canvas" }
          },
          typography: {
            arabic: "Alexandria, IBM Plex Sans Arabic",
            latin: "Figtree, Space Grotesk",
            monogram: "Playfair Display"
          }
        };
        zip.file("05-Brand-Design-Tokens.json", JSON.stringify(tokensJson, null, 2));

        // 6. ملف متغيرات التصميم للمطورين (CSS Variables)
        const cssVariables = `/* S&R CoreSync - Official Brand Tokens */
:root {
  --sr-royal-gold: #d4af37;
  --sr-royal-gold-hover: #e0c59e;
  --sr-cyber-cyan: #38bdf8;
  --sr-fintech-emerald: #10b981;
  --sr-obsidian-black: #010907;
  --sr-font-brand: 'Figtree', -apple-system, sans-serif;
  --sr-font-arabic: 'Alexandria', 'IBM Plex Sans Arabic', sans-serif;
  --sr-border-glow: 0 0 25px rgba(var(--sr-gold-rgb, 212, 175, 55), 0.25);
}
`;
        zip.file("06-Brand-Design-Tokens.css", cssVariables);

        // 7. دليل إرشادات الاستخدام المعتمد (README)
        const readmeContent = `-----------------------------------------------------
S&R CORESYNC — OFFICIAL BRAND KIT
-----------------------------------------------------
Company: S&R CoreSync
Address: Keizersgracht 482, 1016 EG Amsterdam, The Netherlands

Founders & Executive Team:
- Eng. Mohammad Salim Aziza (CTO & Co-Founder // Cloud Architect)
- Mr. Mohammad Raed Kaakeh (CEO & Co-Founder // Financial ERP Director)

FILES INCLUDED IN THIS PACKAGE:
1. 01-Logo-Official-Quantum-Orb.svg  -> The Primary Adopted Logo (Orbital Quantum)
2. 02-Logo-Royal-Neon-Gold.svg       -> The Luxury Royal Neon & Star Edition
3. 03-Logo-Emblem-Icon-Only.svg      -> Pure 100x100 Vector Emblem Icon
4. 04-Founders-Business-Card-85x55mm.svg -> Print-ready 85x55mm European Card
5. 05-Brand-Design-Tokens.json       -> Structured Design Tokens for Web & Apps
6. 06-Brand-Design-Tokens.css        -> CSS Custom Properties for Developers
7. README.txt                         -> Official Brand Licensing & Usage Rules

USAGE RULES:
- Minimum clear space around the emblem must be at least 25% of the emblem width.
- Do not alter the monogram ligature proportions (S&R).
- For financial and enterprise portals, use Royal Gold (#d4af37) or Titanium Cyan (#38bdf8).

(c) 2026 S&R CoreSync All rights reserved.
`;
        zip.file("README-Brand-Kit.txt", readmeContent);

        // توليد ملف الـ ZIP وتنزيله
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const downloadUrl = URL.createObjectURL(zipBlob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = "SR-CoreSync-Official-Brand-Kit.zip";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(downloadUrl);

        showToast("🎉 تم توليد وتنزيل حزمة الهوية الكاملة (ZIP) بنجاح!");
      } catch (err) {
        console.error("ZIP Generation error:", err);
        showToast("حدث خطأ أثناء تجميع ملف ZIP، يرجى إعادة المحاولة.");
      } finally {
        if (btnText) btnText.textContent = "تنزيل حزمة الهوية الكاملة (Instant ZIP Pack)";
        if (btn) btn.disabled = false;
      }
    }

    
    // ==========================================
    // 8. محرك توليد بطاقات الاتصال الذكية للمؤسسين (vCard 3.0 Engine)
    // ==========================================
    function generateVCardContent(founder) {
      if (founder === 'salim') {
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          'N:Aziza;Mohammad Salim;;Eng.;',
          'FN:Eng. Mohammad Salim Aziza',
          'ORG:S&R CoreSync',
          'TITLE:Co-Founder & CTO // Cloud Architect',
          'TEL;TYPE=CELL,VOICE;VALUE=uri:tel:+31208943000',
          'EMAIL;TYPE=WORK,INTERNET:salim@coresync.cloud',
          'URL:https://coresync.cloud',
          'ADR;TYPE=WORK:;;Keizersgracht 482;Amsterdam;North Holland;1016 EG;Netherlands',
          'NOTE:S&R CoreSync - Enterprise Cloud ERP & Financial Intelligence.',
          'END:VCARD'
        ].join('\r\n');
      } else {
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          'N:Kaakeh;Mohammad Raed;;Mr.;',
          'FN:Mr. Mohammad Raed Kaakeh',
          'ORG:S&R CoreSync',
          'TITLE:Co-Founder & CFO // Financial ERP Director',
          'TEL;TYPE=CELL,VOICE;VALUE=uri:tel:+31208943000',
          'EMAIL;TYPE=WORK,INTERNET:raed@coresync.cloud',
          'URL:https://coresync.cloud',
          'ADR;TYPE=WORK:;;Keizersgracht 482;Amsterdam;North Holland;1016 EG;Netherlands',
          'NOTE:S&R CoreSync - Enterprise Cloud ERP & Financial Intelligence.',
          'END:VCARD'
        ].join('\r\n');
      }
    }

    function downloadFounderVCard(founder) {
      const vcardData = generateVCardContent(founder);
      const filename = founder === 'salim' ? 'Eng_Mohammad_Salim_Aziza_CTO.vcf' : 'Mr_Mohammad_Raed_Kaakeh_CFO.vcf';
      const blob = new Blob([vcardData], { type: 'text/vcard;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      const name = founder === 'salim' ? 'Eng. Mohammad Salim Aziza' : 'Mr. Mohammad Raed Kaakeh';
      showToast(`📱 تم تنزيل بطاقة الاتصال الذكية لـ (${name})! جاهزة للحفظ في جهات اتصال الهاتف.`);
    }

    function scrollToEditor() {
      document.getElementById('interactive-editor').scrollIntoView({ behavior: 'smooth' });
    }
  