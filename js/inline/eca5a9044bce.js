
        const endpointsData = {
            invoices: {
                method: 'POST',
                url: 'https://api.sr-coresync.com/v1/invoices/create',
                payload: {
                    buyer_name: 'شركة الأطلس الدولية',
                    vat_number: 'NL853123456B01',
                    amount: 6800.00,
                    currency: 'EUR',
                    tax_rate: 0.15
                },
                response: {
                    status: 'success',
                    invoice_id: 'INV-2026-9841',
                    qr_code_hash: 'b4a108c9f...',
                    zatca_compliance: 'PHASE_2_CERTIFIED',
                    total_with_tax: 7820.00,
                    issued_at: '2026-11-07T11:14:02Z'
                }
            },
            payments: {
                method: 'POST',
                url: 'https://api.sr-coresync.com/v1/payments/charge',
                payload: {
                    amount: 14500.00,
                    currency: 'EUR',
                    gateway: 'stripe',
                    payment_method: 'pm_card_visa'
                },
                response: {
                    status: 'succeeded',
                    charge_id: 'ch_3N8faL92...',
                    receipt_url: 'https://sr-coresync.com/receipt/9842',
                    settlement: 'INSTANT_SETTLED',
                    paid_at: '2026-11-07T11:14:02Z'
                }
            },
            contracts: {
                method: 'POST',
                url: 'https://api.sr-coresync.com/v1/contracts/sign',
                payload: {
                    contract_ref: 'CTRCT-2026-0084',
                    signer_name: 'محمد السالم',
                    e_signature_hash: 'sig_sha256_88b1...'
                },
                response: {
                    status: 'signed_and_locked',
                    contract_status: 'LEGALLY_BINDING',
                    timestamp_seal: '2026-11-07T11:14:02Z',
                    tamper_proof_id: 'vault_block_99410'
                }
            },
            health: {
                method: 'GET',
                url: 'https://api.sr-coresync.com/v1/system/health',
                payload: null,
                response: {
                    status: 'healthy',
                    uptime: '99.998%',
                    nodes: 28,
                    active_sessions: 1420,
                    region: 'eu-west-amsterdam'
                }
            }
        };

        let currentKey = 'invoices';
        let currentLang = 'js';

        function selectEndpoint(key) {
            currentKey = key;
            document.querySelectorAll('.endpoint-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');

            const ep = endpointsData[key];
            document.getElementById('currentMethodBadge').textContent = ep.method;
            document.getElementById('currentMethodBadge').className = 'method-badge ' + ep.method.toLowerCase();
            document.getElementById('apiUrlInput').value = ep.url;

            updateCodeSnippet();
            executeMockRequest();
        }

        function switchCodeTab(lang) {
            currentLang = lang;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');
            updateCodeSnippet();
        }

        function updateCodeSnippet() {
            const ep = endpointsData[currentKey];
            let code = '';

            if (currentLang === 'js') {
                code = `const response = await fetch('${ep.url}', {\n  method: '${ep.method}',\n  headers: {\n    'Authorization': 'Bearer sk_live_...',\n    'Content-Type': 'application/json'\n  }${ep.payload ? `,\n  body: JSON.stringify(${JSON.stringify(ep.payload, null, 2).replace(/\n/g, '\n  ')})` : ''}\n});\nconst data = await response.json();`;
            } else if (currentLang === 'python') {
                code = `import requests\n\nheaders = {'Authorization': 'Bearer sk_live_...'}\nresponse = requests.${ep.method.toLowerCase()}('${ep.url}'${ep.payload ? `, json=${JSON.stringify(ep.payload, null, 2)}` : ''}, headers=headers)\nprint(response.json())`;
            } else {
                code = `curl -X ${ep.method} "${ep.url}" \\\n  -H "Authorization: Bearer sk_live_..." \\\n  -H "Content-Type: application/json"${ep.payload ? ` \\\n  -d '${JSON.stringify(ep.payload)}'` : ''}`;
            }

            document.getElementById('codeSnippetDisplay').textContent = code;
        }

        function executeMockRequest() {
            const ep = endpointsData[currentKey];
            document.getElementById('responseLatency').textContent = Math.floor(Math.random() * 40 + 35) + 'ms';
            document.getElementById('responseDisplay').textContent = JSON.stringify(ep.response, null, 2);
        }

        updateCodeSnippet();
        executeMockRequest();
    