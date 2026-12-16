
        const designs = {
            1: {
                src: './assets/branding/hero-constellation-network.webp',
                title: 'قمرة قيادة المنظومات الرقمية المتكاملة',
                sub: 'تكامل فوري يربط أنظمة الـ ERP، الهواتف الذكية، والبنى السحابية في مدار كوني موحد.'
            },
            2: {
                src: './assets/branding/hero-emblem-metallic-rings.webp',
                title: 'النواة السيادية للحوسبة السحابية الفائقة',
                sub: 'حضور معدني ثلاثي الأبعاد يعكس استقلالية وصلابة الأنظمة الذكية المؤسسية.'
            },
            3: {
                src: './assets/branding/hero-emblem-orbital-cloud-ecosystem.webp',
                title: 'منظومة S&R CoreSync السحابية الشاملة',
                sub: 'مدار متصل يربط المتاجر الإلكترونية، حماية البيانات، والذكاء الاصطناعي بنواة المنظومة.'
            },
            4: {
                src: './assets/branding/hero-emblem-full-logo-typography.webp',
                title: 'S&R CoreSync',
                sub: 'الهوية السيادية الكاملة: الشعار المعدني الذهبي والمسمى التأسيسي بدقة متناهية.'
            },
            5: {
                src: './assets/branding/hero-emblem-galaxy-icons-full-name.webp',
                title: 'قمرة قيادة المنظومات الرقمية المتكاملة',
                sub: 'الشعار السيادي ثلاثي الأبعاد بالاسم الكامل والمسمى، متصلاً بأيقونات شبكة المنظومة الذكية.'
            }
        };

        function selectDesign(num) {
            document.querySelectorAll('.switcher-btn').forEach(b => b.classList.remove('active'));
            if (event && event.target) {
                event.target.classList.add('active');
            }

            const item = designs[num];
            const img = document.getElementById('heroDisplayImg');
            img.style.opacity = '0';
            img.style.transform = 'scale(0.96)';

            setTimeout(() => {
                img.src = item.src;
                document.getElementById('heroTitleText').innerText = item.title;
                document.getElementById('heroSubText').innerText = item.sub;
                img.style.opacity = '1';
                img.style.transform = 'scale(1)';
            }, 200);
        }
    