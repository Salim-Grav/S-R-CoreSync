
        function setFormat(fmt) {
            document.querySelectorAll('.format-btn').forEach(btn => btn.classList.remove('active'));
            event.currentTarget.classList.add('active');
            
            const board = document.getElementById('adArtboard');
            board.className = 'ad-artboard ' + fmt;
        }

        function updateArtboard() {
            document.getElementById('artboardHeadline').textContent = document.getElementById('adHeadlineInput').value || 'عنوان الإعلان';
            document.getElementById('artboardSubtitle').textContent = document.getElementById('adSubtitleInput').value || 'وصف الإعلان';
            document.getElementById('artboardCta').textContent = document.getElementById('adCtaInput').value || 'انقر هنا';
        }

        function exportAdAsset() {
            const toast = document.getElementById('toastNotification');
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 3000);
        }
    