
        function copyEmbedCode() {
            const code = document.getElementById('embedCodeSnippet').innerText;
            navigator.clipboard.writeText(code);
            const toast = document.getElementById('toastNotification');
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2500);
        }
    