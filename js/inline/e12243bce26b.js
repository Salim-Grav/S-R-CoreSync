
        async function getKey(pass, salt) {
            const enc = new TextEncoder();
            const mat = await crypto.subtle.importKey('raw', enc.encode(pass), { name: 'PBKDF2' }, false, ['deriveKey']);
            return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, mat, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        }

        async function encrypt() {
            const text = document.getElementById('plain').value;
            const pass = document.getElementById('pass').value;
            const salt = crypto.getRandomValues(new Uint8Array(16));
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const key = await getKey(pass, salt);
            const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
            const res = { salt: btoa(String.fromCharCode(...salt)), iv: btoa(String.fromCharCode(...iv)), data: btoa(String.fromCharCode(...new Uint8Array(cipher))) };
            document.getElementById('cipherDisp').innerText = 'SRVLT-AES256:' + btoa(JSON.stringify(res));
        }

        async function decrypt() {
            try {
                const armored = document.getElementById('cipherDisp').innerText.replace('SRVLT-AES256:', '');
                const pass = document.getElementById('pass').value;
                const p = JSON.parse(atob(armored));
                const salt = Uint8Array.from(atob(p.salt), c => c.charCodeAt(0));
                const iv = Uint8Array.from(atob(p.iv), c => c.charCodeAt(0));
                const data = Uint8Array.from(atob(p.data), c => c.charCodeAt(0));
                const key = await getKey(pass, salt);
                const dec = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
                document.getElementById('decrypted').value = new TextDecoder().decode(dec);
            } catch(e) {
                alert('فشل فك التشفير: تأكد من صحة المفتاح!');
            }
        }
    