
        function sendReq() {
            const ep = document.getElementById('ep').value;
            const resp = document.getElementById('resp');
            resp.innerText = '// جاري الاستدعاء...';
            setTimeout(() => {
                resp.innerText = JSON.stringify({
                    status: "success",
                    code: 200,
                    endpoint: `/api/v1/${ep}`,
                    timestamp: new Date().toISOString(),
                    result: {
                        acknowledged: true,
                        latency_ms: 14.5
                    }
                }, null, 2);
            }, 250);
        }
    