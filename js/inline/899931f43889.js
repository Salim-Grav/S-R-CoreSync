
        const startMicBtn = document.getElementById('startMicBtn');
        const transcriptBox = document.getElementById('transcriptBox');
        const placeholderText = document.getElementById('placeholderText');
        const statusTag = document.getElementById('statusTag');
        const copyBtn = document.getElementById('copyBtn');
        const clearBtn = document.getElementById('clearBtn');
        const dialectSelect = document.getElementById('dialectSelect');

        let recognition = null;
        let isRecording = false;
        let finalTranscript = '';

        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRec) {
            statusTag.innerHTML = '⚠️ المتصفح الحالي لا يدعم Web Speech API. يرجى فتح هذه الصفحة عبر متصفح Google Chrome أو Edge.';
            statusTag.style.color = '#ef4444';
            startMicBtn.disabled = true;
            startMicBtn.style.opacity = '0.5';
        } else {
            recognition = new SpeechRec();
            recognition.continuous = true;
            recognition.interimResults = true;

            recognition.onstart = function() {
                isRecording = true;
                startMicBtn.classList.add('recording');
                statusTag.innerHTML = '🔴 جاري الاستماع لصوتك الآن... تحدث بحرية';
                statusTag.classList.add('active');
            };

            recognition.onresult = function(event) {
                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript + ' ';
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
                const displayText = (finalTranscript + interimTranscript).trim();
                if (displayText) {
                    transcriptBox.innerText = displayText;
                }
            };

            recognition.onerror = function(event) {
                console.error('Speech error:', event.error);
                if (event.error === 'not-allowed') {
                    statusTag.innerHTML = '⚠️ يرجى السماح للمتصفح بالوصول إلى الميكروفون من أعلى شريط العنوان.';
                    statusTag.style.color = '#ef4444';
                }
            };

            recognition.onend = function() {
                isRecording = false;
                startMicBtn.classList.remove('recording');
                statusTag.innerHTML = 'تم الإيقاف. النص جاهز.';
                statusTag.classList.remove('active');

                // Auto copy to clipboard if enabled
                const autoCopyCheck = document.getElementById('autoCopyCheck');
                if (autoCopyCheck && autoCopyCheck.checked) {
                    const text = transcriptBox.innerText.replace('سيظهر كلامك المنطوق هنا مباشرة أثناء التحدث...', '').trim();
                    if (text) {
                        navigator.clipboard.writeText(text).then(() => {
                            statusTag.innerHTML = '⚡ تم النسخ التلقائي إلى الحافظة بنجاح! اضغط Ctrl + V في المحادثة فوراً.';
                            statusTag.style.color = '#34d399';
                        }).catch(() => {});
                    }
                }
            };

            startMicBtn.addEventListener('click', function() {
                if (isRecording) {
                    recognition.stop();
                } else {
                    recognition.lang = dialectSelect.value || 'ar-SY';
                    try {
                        recognition.start();
                    } catch(e) {
                        recognition.stop();
                    }
                }
            });

            dialectSelect.addEventListener('change', function() {
                if (isRecording) {
                    recognition.stop();
                    setTimeout(() => {
                        recognition.lang = dialectSelect.value;
                        recognition.start();
                    }, 300);
                }
            });
        }

        copyBtn.addEventListener('click', function() {
            const text = transcriptBox.innerText.replace('سيظهر كلامك المنطوق هنا مباشرة أثناء التحدث...', '').trim();
            if (text) {
                navigator.clipboard.writeText(text).then(() => {
                    const originalText = copyBtn.innerHTML;
                    copyBtn.innerHTML = '<span>✓ تم النسخ إلى الحافظة!</span>';
                    copyBtn.style.background = '#059669';
                    setTimeout(() => {
                        copyBtn.innerHTML = originalText;
                        copyBtn.style.background = '#10b981';
                    }, 2000);
                });
            } else {
                alert('لا يوجد نص لنسخه بعد. تحدث أولاً!');
            }
        });

        clearBtn.addEventListener('click', function() {
            finalTranscript = '';
            transcriptBox.innerHTML = '<div id="placeholderText" class="transcript-placeholder">سيظهر كلامك المنطوق هنا مباشرة أثناء التحدث...</div>';
            statusTag.innerHTML = 'تم مسح النص. اضغط على زر الميكروفون لبدء تسجيل جديد.';
        });

        const popoutBtn = document.getElementById('popoutBtn');
        if (popoutBtn) {
            popoutBtn.addEventListener('click', function() {
                const width = 420;
                const height = 580;
                const left = screen.width - width - 20;
                const top = 60;
                window.open(window.location.href, 'SR_Voice_Dictate_Window', `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`);
            });
        }
    