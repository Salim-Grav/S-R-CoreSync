
        (function() {
            var activeMode = 'nominal';
            var activeStation = 'ams';

            var stations = {
                ams: {
                    code: 'AMS-OPT-MASTER',
                    name: 'محطة أمستردام البصرية الكمية (AMS-OPT-1)',
                    sat: 'SRX-SAT-04 (Altitude 540 km LEO)',
                    fidelity: '99.64% Entanglement Fidelity',
                    cable: '✔ نشطة ومحمية بمسار فضائي رديف فوري',
                    hash: 'QKD-SHA3: 0x8F41C90E...77A23B19'
                },
                ruh: {
                    code: 'RUH-OPT-GCC',
                    name: 'محطة الرياض الفضائية السيادية (RUH-OPT-1)',
                    sat: 'SRX-SAT-07 (Altitude 550 km LEO)',
                    fidelity: '99.82% Clear-Sky Desert Fidelity',
                    cable: '✔ تزامن مباشر مع مقاصة SARIE و ZATCA',
                    hash: 'QKD-SHA3: 0x3A92E11B...64D80C42'
                },
                dam: {
                    code: 'DAM-OPT-LEVANT',
                    name: 'محطة دمشق البصرية الوطنية (DAM-OPT-1)',
                    sat: 'SRX-SAT-02 (Altitude 535 km LEO)',
                    fidelity: '99.71% Sovereign Autonomous Link',
                    cable: '✔ استقلال فضائي كامل عن الكابلات الخارجية',
                    hash: 'QKD-SHA3: 0x7C15D84A...91E05F33'
                },
                dxb: {
                    code: 'DXB-OPT-FINHUB',
                    name: 'محطة دبي للاتصالات الكمية المالية (DXB-OPT-1)',
                    sat: 'SRX-SAT-09 (Altitude 545 km LEO)',
                    fidelity: '99.68% Free-Space Laser Lock',
                    cable: '✔ حماية كاملة لمعاملات FTA والمقاصة الخليجية',
                    hash: 'QKD-SHA3: 0x5E20B73C...12F94A88'
                },
                sin: {
                    code: 'SIN-OPT-APAC',
                    name: 'محطة سنغافورة البصرية التكيفية (SIN-OPT-1)',
                    sat: 'SRX-SAT-11 (Altitude 560 km LEO)',
                    fidelity: '99.59% Adaptive Optics Compensated',
                    cable: '✔ مسار ليزري مباشر مع أوروبا والشرق الأوسط',
                    hash: 'QKD-SHA3: 0x9D64A30F...48C17E20'
                }
            };

            var modes = {
                nominal: {
                    btnId: 'btn-qkd-nominal',
                    badge: 'ORBITAL STATUS: HYBRID FIBER + LEO QKD',
                    sats: '12 / 12 SATS',
                    qber: '0.26% QBER',
                    keyrate: '1.42 Mbps',
                    failover: '12.4 ms',
                    beamColor: '#38bdf8',
                    log: '[MODE-NOMINAL] Hybrid Terrestrial Fiber + LEO Laser QKD synchronized across all 5 ground stations.'
                },
                seacut: {
                    btnId: 'btn-qkd-seacut',
                    badge: 'ALERT DRILL: SUBMARINE CABLE CUT -> 100% SATELLITE BACKHAUL',
                    sats: '12 / 12 ACTIVE',
                    qber: '0.31% QBER',
                    keyrate: '2.18 Mbps (Boost)',
                    failover: '11.2 ms (Rerouted)',
                    beamColor: '#10b981',
                    log: '[FAILOVER-ACTIVE] Simulated Red Sea & Med fiber cut! 100% financial traffic routed via LEO Laser ISL in 11.2ms.'
                },
                eavesdrop: {
                    btnId: 'btn-qkd-eavesdrop',
                    badge: 'SECURITY DRILL: QUANTUM PHOTON INTERCEPT NEUTRALIZED',
                    sats: '12 / 12 LOCKED',
                    qber: '0.19% (Re-Keyed)',
                    keyrate: '1.85 Mbps',
                    failover: '4.8 ms Hop',
                    beamColor: '#f59e0b',
                    log: '[BB84-DEFENSE] Simulated eavesdropper caused wave-function collapse -> Compromised photons discarded & wavelength hopped in 4.8ms.'
                },
                emp: {
                    btnId: 'btn-qkd-emp',
                    badge: 'SHIELD ACTIVE: EMP & GEOMAGNETIC STORM HARDENED',
                    sats: '12 / 12 HARDENED',
                    qber: '0.29% QBER',
                    keyrate: '1.50 Mbps',
                    failover: '9.6 ms',
                    beamColor: '#d4af37',
                    log: '[EMP-SHIELD] Faraday & Optical Isolation active — Zero packet loss during simulated G5 solar storm.'
                }
            };

            function logMsg(txt) {
                var box = document.getElementById('qkd-telemetry-log');
                if (!box) return;
                var ts = new Date().toISOString().substring(11, 19) + 'Z';
                box.innerHTML = '[' + ts + '] ' + txt + '<br>' + box.innerHTML;
            }

            function selectStation(k) {
                activeStation = k;
                var st = stations[k];
                if (!st) return;
                document.getElementById('st-code-badge').textContent = st.code;
                document.getElementById('st-name-val').textContent = st.name;
                document.getElementById('st-sat-val').textContent = st.sat;
                document.getElementById('st-fidelity-val').textContent = st.fidelity;
                document.getElementById('st-cable-val').textContent = st.cable;
                document.getElementById('st-key-hash').textContent = st.hash;

                ['ams', 'ruh', 'dam', 'dxb', 'sin'].forEach(function(id) {
                    var b = document.getElementById('st-' + id);
                    if (b) {
                        if (id === k) b.classList.add('selected');
                        else b.classList.remove('selected');
                    }
                });
                logMsg('[STATION-LOCK] Quantum telescope aligned on ' + st.code + ' -> ' + st.sat);
            }

            ['ams', 'ruh', 'dam', 'dxb', 'sin'].forEach(function(id) {
                var b = document.getElementById('st-' + id);
                if (b) {
                    b.addEventListener('click', function() { selectStation(id); });
                }
            });

            function setMode(mKey) {
                activeMode = mKey;
                var m = modes[mKey];
                if (!m) return;
                document.getElementById('qkd-mode-badge').textContent = m.badge;
                document.getElementById('qkd-sat-count').textContent = m.sats;
                document.getElementById('qkd-qber-val').textContent = m.qber;
                document.getElementById('qkd-keyrate-val').textContent = m.keyrate;
                document.getElementById('qkd-failover-val').textContent = m.failover;

                Object.keys(modes).forEach(function(k) {
                    var btn = document.getElementById(modes[k].btnId);
                    if (btn) {
                        if (k === mKey) btn.classList.add('active');
                        else btn.classList.remove('active');
                    }
                });
                logMsg(m.log);
            }

            document.getElementById('btn-qkd-nominal').addEventListener('click', function() { setMode('nominal'); });
            document.getElementById('btn-qkd-seacut').addEventListener('click', function() { setMode('seacut'); });
            document.getElementById('btn-qkd-eavesdrop').addEventListener('click', function() { setMode('eavesdrop'); });
            document.getElementById('btn-qkd-emp').addEventListener('click', function() { setMode('emp'); });

            var canvas = document.getElementById('qkd-orbital-canvas');
            if (canvas && canvas.getContext) {
                var ctx = canvas.getContext('2d');
                var phase = 0;
                var groundNodes = [
                    { key: 'ams', label: 'AMS-OPT (Amsterdam)', x: 170, y: 330 },
                    { key: 'dam', label: 'DAM-OPT (Damascus)', x: 340, y: 330 },
                    { key: 'ruh', label: 'RUH-OPT (Riyadh)', x: 500, y: 330 },
                    { key: 'dxb', label: 'DXB-OPT (Dubai)', x: 660, y: 330 },
                    { key: 'sin', label: 'SIN-OPT (Singapore)', x: 820, y: 330 }
                ];
                var satNodes = [
                    { label: 'SRX-SAT-02', x: 220, y: 95 },
                    { label: 'SRX-SAT-04', x: 400, y: 75 },
                    { label: 'SRX-SAT-07', x: 580, y: 75 },
                    { label: 'SRX-SAT-09', x: 760, y: 95 }
                ];

                function drawOrbital() {
                    var cfg = modes[activeMode] || modes.nominal;
                    phase += 0.022;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);

                    ctx.beginPath();
                    ctx.arc(480, 620, 540, Math.PI * 1.15, Math.PI * 1.85);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    for (var i = 0; i < satNodes.length - 1; i++) {
                        ctx.beginPath();
                        ctx.moveTo(satNodes[i].x, satNodes[i].y);
                        ctx.lineTo(satNodes[i + 1].x, satNodes[i + 1].y);
                        ctx.strokeStyle = cfg.beamColor;
                        ctx.lineWidth = 2;
                        ctx.stroke();
                    }

                    groundNodes.forEach(function(g, gi) {
                        var sat = satNodes[gi % satNodes.length];
                        ctx.beginPath();
                        ctx.moveTo(sat.x, sat.y);
                        ctx.lineTo(g.x, g.y);
                        ctx.strokeStyle = (g.key === activeStation) ? '#f3dfba' : 'rgba(56, 189, 248, 0.35)';
                        ctx.lineWidth = (g.key === activeStation) ? 2.5 : 1.5;
                        ctx.stroke();

                        var p = (phase + gi * 0.21) % 1;
                        var px = sat.x + (g.x - sat.x) * p;
                        var py = sat.y + (g.y - sat.y) * p;
                        ctx.beginPath();
                        ctx.arc(px, py, 4, 0, Math.PI * 2);
                        ctx.fillStyle = cfg.beamColor;
                        ctx.fill();

                        ctx.beginPath();
                        ctx.arc(g.x, g.y, 14, 0, Math.PI * 2);
                        ctx.fillStyle = (g.key === activeStation) ? '#d4af37' : '#071510';
                        ctx.fill();
                        ctx.strokeStyle = '#f3dfba';
                        ctx.lineWidth = 2;
                        ctx.stroke();

                        ctx.fillStyle = '#ffffff';
                        ctx.font = '700 11px "JetBrains Mono", monospace';
                        ctx.textAlign = 'center';
                        ctx.fillText(g.label, g.x, g.y + 30);
                    });

                    satNodes.forEach(function(s) {
                        ctx.beginPath();
                        ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
                        ctx.fillStyle = '#071f29';
                        ctx.fill();
                        ctx.strokeStyle = cfg.beamColor;
                        ctx.lineWidth = 2.5;
                        ctx.stroke();

                        ctx.fillStyle = '#38bdf8';
                        ctx.font = '700 11px "JetBrains Mono", monospace';
                        ctx.textAlign = 'center';
                        ctx.fillText(s.label, s.x, s.y - 24);
                    });

                    requestAnimationFrame(drawOrbital);
                }
                drawOrbital();
            }

            var btnExport = document.getElementById('btn-export-qkd-cert');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var cert = {
                        certificateType: 'S&R CoreSync Sovereign Satellite Backhaul & QKD Certificate',
                        protocol: 'BB84 / E91 Quantum Key Distribution + NIST FIPS 203 ML-KEM-1024',
                        timestamp: new Date().toISOString(),
                        operationalMode: activeMode,
                        groundStation: stations[activeStation],
                        quantumTelemetry: {
                            activeSatellites: document.getElementById('qkd-sat-count').textContent,
                            qberRate: document.getElementById('qkd-qber-val').textContent,
                            siftedKeyRate: document.getElementById('qkd-keyrate-val').textContent,
                            failoverLatency: document.getElementById('qkd-failover-val').textContent
                        },
                        foundersSignOff: [
                            'Eng. Mohammad Salim Aziza (Chairman & Founder - Amsterdam Hub)',
                            'Mr. Mohammad Raed Kaakeh (CEO & Co-Founder - Middle East & Levant Hub)'
                        ]
                    };
                    var blob = new Blob([JSON.stringify(cert, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'sovereign_satellite_qkd_certificate_2026.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    