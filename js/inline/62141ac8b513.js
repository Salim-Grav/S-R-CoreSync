
        (function() {
            var currentMode = 'nominal';
            var currentNodeKey = 'ams';

            var nodeDetails = {
                ams: {
                    code: 'AMS-01-MASTER',
                    name: 'المركز الأوروبي السيادي — أمستردام (AMS-01)',
                    load: '34.2% (Optimal Thermal Envelope)',
                    temp: '21.4 °C • Direct Liquid Cooling',
                    compliance: '✔ معزول 100% ضد Cloud Act • GDPR & eIDAS QTSP',
                    mtbf: '99.999% • 0 أعطال متوقعة خلال 180 يوماً',
                    hash: '0x94F8A20C...E21B8C04'
                },
                ruh: {
                    code: 'RUH-01-GCC',
                    name: 'مركز الخليج السيادي — الرياض (RUH-01)',
                    load: '41.8% (High-Throughput ZATCA & SARIE)',
                    temp: '22.1 °C • Adiabatic Chilled Loop',
                    compliance: '✔ متوافق 100% مع NCA ECC-1 و PDPL و ZATCA Phase 2',
                    mtbf: '99.998% • كفاءة مثالية لوحدات HSM العتادية',
                    hash: '0x7B21D90A...44C19F88'
                },
                dam: {
                    code: 'DAM-01-LEVANT',
                    name: 'مركز بلاد الشام الوطني — دمشق (DAM-01)',
                    load: '29.5% (Air-Gapped Sovereign Shield)',
                    temp: '20.8 °C • Closed-Loop Sovereign Cooling',
                    compliance: '✔ متوافق مع قانون التوقيع الإلكتروني السوري رقم 4 لعام 2009',
                    mtbf: '99.999% • حصانة كاملة واستقلالية عتادية 100%',
                    hash: '0x3E89C11F...99A02D71'
                },
                dxb: {
                    code: 'DXB-01-FINHUB',
                    name: 'مركز المقاصة والتسويات — دبي (DXB-01)',
                    load: '38.6% (Multi-Currency FX & FTA Engine)',
                    temp: '21.9 °C • Immersion Cooling Array',
                    compliance: '✔ متوافق مع إطار TDRA و CBUAE وضرائب FTA',
                    mtbf: '99.999% • جاهزية فورية على مدار الساعة 24/7',
                    hash: '0x5C10E84B...18F43A92'
                },
                sin: {
                    code: 'SIN-01-APAC',
                    name: 'مركز آسيا والمحيط الهادئ — سنغافورة (SIN-01)',
                    load: '36.0% (Peppol PINT & MAS Clearing)',
                    temp: '21.6 °C • Tropical Green Data Center PUE 1.07',
                    compliance: '✔ متوافق مع توجيهات MAS TRM Notice 644 و APPI',
                    mtbf: '99.999% • ارتباط ضوئي مباشر مع أوروبا والخليج',
                    hash: '0x8A42F77D...63B90E15'
                }
            };

            var modeConfigs = {
                nominal: {
                    badge: 'MODE: NOMINAL SOVEREIGN MESH',
                    sync: '99.9998%',
                    throughput: '148.4 Gbps',
                    tps: '64,200 معاملة سيادية / ثانية (TPS)',
                    pue: '1.06 PUE',
                    latency: '0.88 ms',
                    speed: 1.2,
                    color: '#10b981',
                    logLine: '[MODE-SWITCH] Nominal Sovereign Mesh Active — Balanced load across all 5 hubs.'
                },
                surge: {
                    badge: 'MODE: HIGH-FREQUENCY SURGE (250K TPS)',
                    sync: '99.9995%',
                    throughput: '412.8 Gbps',
                    tps: '250,000 معاملة سيادية / ثانية (Auto-Scaled 32 Clusters)',
                    pue: '1.08 PUE',
                    latency: '1.04 ms',
                    speed: 2.8,
                    color: '#38bdf8',
                    logLine: '[SURGE-SCALING] 250,000 TPS Settlement Surge simulated — 32 Ephemeral Workers online.'
                },
                lockdown: {
                    badge: 'MODE: AIR-GAPPED SOVEREIGN LOCKDOWN',
                    sync: '100.000%',
                    throughput: '92.0 Gbps (Internal Ring)',
                    tps: '48,500 معاملة داخلية معزولة بـ Post-Quantum ML-KEM',
                    pue: '1.05 PUE',
                    latency: '0.62 ms',
                    speed: 0.9,
                    color: '#d4af37',
                    logLine: '[AIR-GAP-SHIELD] External BGP Ingress severed. Quantum-resistant internal mesh locked.'
                },
                failover: {
                    badge: 'MODE: ZERO-RPO ACTIVE FAILOVER DRILL',
                    sync: '99.9999%',
                    throughput: '186.2 Gbps',
                    tps: '78,900 معاملة مع توجيه تلقائي فوري في 142ms',
                    pue: '1.07 PUE',
                    latency: '0.94 ms',
                    speed: 2.0,
                    color: '#f59e0b',
                    logLine: '[FAILOVER-DRILL] Simulated link cut rerouted via AMS <-> RUH <-> DAM with Zero RPO loss.'
                }
            };

            function appendLog(msg) {
                var logEl = document.getElementById('twin-telemetry-log');
                if (!logEl) return;
                var ts = new Date().toISOString().substring(11, 19) + 'Z';
                logEl.innerHTML = '[' + ts + '] ' + msg + '<br>' + logEl.innerHTML;
            }

            function selectNode(key) {
                currentNodeKey = key;
                var d = nodeDetails[key];
                if (!d) return;
                document.getElementById('selected-node-code').textContent = d.code;
                document.getElementById('insp-name').textContent = d.name;
                document.getElementById('insp-load').textContent = d.load;
                document.getElementById('insp-temp').textContent = d.temp;
                document.getElementById('insp-compliance').textContent = d.compliance;
                document.getElementById('insp-mtbf').textContent = d.mtbf;
                document.getElementById('insp-hash').textContent = d.hash;

                ['ams', 'ruh', 'dam', 'dxb', 'sin'].forEach(function(k) {
                    var btn = document.getElementById('node-btn-' + k);
                    if (btn) {
                        if (k === key) btn.classList.add('selected');
                        else btn.classList.remove('selected');
                    }
                });
                appendLog('[NODE-INSPECT] Focused telemetry on ' + d.code + ' (' + d.hash + ')');
            }

            ['ams', 'ruh', 'dam', 'dxb', 'sin'].forEach(function(k) {
                var btn = document.getElementById('node-btn-' + k);
                if (btn) {
                    btn.addEventListener('click', function() {
                        selectNode(k);
                    });
                }
            });

            function setMode(modeKey) {
                currentMode = modeKey;
                var cfg = modeConfigs[modeKey];
                if (!cfg) return;
                document.getElementById('sim-status-badge').textContent = cfg.badge;
                document.getElementById('metric-sync-rate').textContent = cfg.sync;
                document.getElementById('metric-throughput').textContent = cfg.throughput;
                document.getElementById('metric-tps-sub').textContent = cfg.tps;
                document.getElementById('metric-pue').textContent = cfg.pue;
                document.getElementById('metric-latency').textContent = cfg.latency;

                ['nominal', 'surge', 'lockdown', 'failover'].forEach(function(m) {
                    var b = document.getElementById('mode-' + m);
                    if (b) {
                        if (m === modeKey) b.classList.add('active');
                        else b.classList.remove('active');
                    }
                });
                appendLog(cfg.logLine);
            }

            ['nominal', 'surge', 'lockdown', 'failover'].forEach(function(m) {
                var b = document.getElementById('mode-' + m);
                if (b) {
                    b.addEventListener('click', function() {
                        setMode(m);
                    });
                }
            });

            var canvas = document.getElementById('digital-twin-canvas');
            if (canvas && canvas.getContext) {
                var ctx = canvas.getContext('2d');
                var tick = 0;
                var nodes = [
                    { key: 'ams', label: 'AMS-01 (Amsterdam)', x: 480, y: 88, r: 24 },
                    { key: 'dam', label: 'DAM-01 (Damascus)', x: 250, y: 185, r: 22 },
                    { key: 'ruh', label: 'RUH-01 (Riyadh)', x: 480, y: 225, r: 24 },
                    { key: 'dxb', label: 'DXB-01 (Dubai)', x: 700, y: 190, r: 22 },
                    { key: 'sin', label: 'SIN-01 (Singapore)', x: 810, y: 325, r: 21 },
                    { key: 'core', label: 'SOVEREIGN HSM & ERP CORE', x: 480, y: 340, r: 26 }
                ];

                var links = [
                    [0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]
                ];

                function renderTwin() {
                    var cfg = modeConfigs[currentMode] || modeConfigs.nominal;
                    tick += 0.018 * cfg.speed;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);

                    ctx.strokeStyle = 'rgba(24, 51, 39, 0.55)';
                    ctx.lineWidth = 1;
                    for (var gx = 40; gx < canvas.width; gx += 60) {
                        ctx.beginPath();
                        ctx.moveTo(gx, 0);
                        ctx.lineTo(gx, canvas.height);
                        ctx.stroke();
                    }
                    for (var gy = 35; gy < canvas.height; gy += 55) {
                        ctx.beginPath();
                        ctx.moveTo(0, gy);
                        ctx.lineTo(canvas.width, gy);
                        ctx.stroke();
                    }

                    links.forEach(function(pair, idx) {
                        var a = nodes[pair[0]];
                        var b = nodes[pair[1]];
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.strokeStyle = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.28)';
                        ctx.lineWidth = 2;
                        ctx.stroke();

                        var t = (tick + idx * 0.17) % 1;
                        var px = a.x + (b.x - a.x) * t;
                        var py = a.y + (b.y - a.y) * t;
                        ctx.beginPath();
                        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
                        ctx.fillStyle = cfg.color;
                        ctx.fill();
                    });

                    nodes.forEach(function(n) {
                        var isSelected = (n.key === currentNodeKey);
                        ctx.beginPath();
                        ctx.arc(n.x, n.y, n.r + (isSelected ? 6 : 0), 0, Math.PI * 2);
                        ctx.fillStyle = isSelected ? 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.22)' : 'rgba(16, 185, 129, 0.12)';
                        ctx.fill();

                        ctx.beginPath();
                        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                        ctx.fillStyle = '#071510';
                        ctx.fill();
                        ctx.lineWidth = isSelected ? 3 : 2;
                        ctx.strokeStyle = isSelected ? '#f3dfba' : cfg.color;
                        ctx.stroke();

                        ctx.fillStyle = '#ffffff';
                        ctx.font = '700 12px "JetBrains Mono", monospace';
                        ctx.textAlign = 'center';
                        ctx.fillText(n.label, n.x, n.y + n.r + 18);
                    });

                    requestAnimationFrame(renderTwin);
                }
                renderTwin();
            }

            var btnExport = document.getElementById('btn-export-twin-snapshot');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var payload = {
                        artifact: 'S&R CoreSync Sovereign Enterprise Digital Twin Snapshot',
                        standard: 'ISO/IEC 30173 & FIPS 140-3 Level 4 HSM',
                        timestamp: new Date().toISOString(),
                        simulationMode: currentMode,
                        activeNodeFocus: nodeDetails[currentNodeKey],
                        globalTelemetry: {
                            syncIntegrity: document.getElementById('metric-sync-rate').textContent,
                            throughput: document.getElementById('metric-throughput').textContent,
                            pueEfficiency: document.getElementById('metric-pue').textContent,
                            meshLatency: document.getElementById('metric-latency').textContent
                        },
                        executiveSigners: [
                            'Eng. Mohammad Salim Aziza (Chairman & Founder - Amsterdam)',
                            'Mr. Mohammad Raed Kaakeh (CEO & Co-Founder - Middle East)'
                        ]
                    };
                    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'sovereign_digital_twin_snapshot_2026.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    