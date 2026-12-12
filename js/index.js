// 1. ПРЕЛОАДЕР
        const preloader = document.getElementById('preloader');
        const loaderProgress = document.getElementById('loaderProgress');
        const loaderStar = document.getElementById('loaderStar');
        const CIRCUMFERENCE = 465;
        let progress = 0;
        const center = { x: 80, y: 80 };
        const radius = 74;
        const interval = setInterval(() => {
            progress += Math.floor(Math.random() * 8) + 2;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
                preloader.classList.add('star-visible');
                setTimeout(() => {
                    preloader.classList.add('opening');
                    setTimeout(() => { document.body.classList.add('loaded'); }, 400);
                    setTimeout(() => { preloader.style.display = 'none'; }, 1500);
                }, 500);
            }
            const offset = CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE;
            loaderProgress.style.strokeDashoffset = offset;
            const angle = (progress / 100) * 360 - 90;
            const rad = (angle * Math.PI) / 180;
            const x = center.x + radius * Math.cos(rad);
            const y = center.y + radius * Math.sin(rad);
            loaderStar.setAttribute('transform', `translate(${x}, ${y}) rotate(${angle + 90})`);
        }, 120);

        // 2. УПРАВЛЕНИЕ ВИДЕО
        const video = document.getElementById('bgVideo');
        const toggleBtn = document.getElementById('videoToggle');
        const heroSection = document.querySelector('.hero-section');
        toggleBtn.addEventListener('click', () => {
            if (video.paused) { video.play(); heroSection.classList.remove('video-paused'); } 
            else { video.pause(); heroSection.classList.add('video-paused'); }
        });

        // 3. ПАРАЛЛАКС
        const title = document.getElementById('mainTitle');
        const hero = document.getElementById('heroSection');
        hero.addEventListener('mousemove', (e) => {
            if (!document.body.classList.contains('loaded') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const x = (e.clientX / window.innerWidth - 0.5) * 2;
            const y = (e.clientY / window.innerHeight - 0.5) * 2;
            title.style.transform = `translate(${-x * 10}px, ${-y * 10}px)`;
            video.style.transform = `translate(${x * 15}px, ${y * 15}px) scale(1.02)`;
        });
        hero.addEventListener('mouseleave', () => {
            title.style.transform = 'translate(0, 0)';
            video.style.transform = 'translate(0, 0) scale(1)';
        });

        // 4. СЛАЙДЕР
        const track = document.getElementById('sliderTrack');
        const btnPrev = document.getElementById('sliderPrev');
        const btnNext = document.getElementById('sliderNext');
        if (track && btnPrev && btnNext) {
            const scrollAmount = () => track.firstElementChild.offsetWidth + parseFloat(getComputedStyle(track).columnGap);
            btnNext.addEventListener('click', () => { track.scrollBy({ left: scrollAmount(), behavior: 'smooth' }); });
            btnPrev.addEventListener('click', () => { track.scrollBy({ left: -scrollAmount(), behavior: 'smooth' }); });
            const updateButtons = () => {
                const maxScroll = track.scrollWidth - track.clientWidth;
                btnPrev.style.opacity = track.scrollLeft > 5 ? '1' : '0';
                btnPrev.style.pointerEvents = track.scrollLeft > 5 ? 'auto' : 'none';
                btnNext.style.opacity = track.scrollLeft < maxScroll - 5 ? '1' : '0';
                btnNext.style.pointerEvents = track.scrollLeft < maxScroll - 5 ? 'auto' : 'none';
            };
            track.addEventListener('scroll', updateButtons);
            new ResizeObserver(updateButtons).observe(track);
            updateButtons();
        }

        // 5. КУРСОР-ПОДСКАЗКА
        const follower = document.getElementById('cursorFollower');
        const cursorTargets = document.querySelectorAll('[data-cursor="true"]');
        let mouseX = 0, mouseY = 0, followerX = 0, followerY = 0;
        document.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });
        cursorTargets.forEach(target => {
            target.addEventListener('mouseenter', () => { follower.classList.add('active'); });
            target.addEventListener('mouseleave', () => { follower.classList.remove('active'); });
        });
        function animateFollower() {
            const ease = 0.18;
            followerX += (mouseX - followerX) * ease;
            followerY += (mouseY - followerY) * ease;
            follower.style.left = followerX + 'px';
            follower.style.top = followerY + 'px';
            requestAnimationFrame(animateFollower);
        }
        animateFollower();
        document.addEventListener('mouseleave', () => { follower.classList.remove('active'); });

// 6. ПОПАП «СООБЩЕНИЕ ОТПРАВЛЕНО»
(function initContactModal() {
    const contactForm = document.querySelector('.contact-form');
    const modal = document.getElementById('contactModal');
    const closeBtn = document.getElementById('contactModalClose');
    const okBtn = document.getElementById('contactModalOk');
    const modalName = document.getElementById('contactModalName');

    if (!contactForm || !modal) return;

    function openModal() {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        // фокус на кнопку для доступности
        if (okBtn) okBtn.focus();
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // Проверка обязательных полей (на случай отключённой нативной валидации)
        const nameInput = document.getElementById('name');
        const emailInput = document.getElementById('email');
        const messageInput = document.getElementById('message');

        if (!nameInput.value.trim() || !emailInput.value.trim() || !messageInput.value.trim()) {
            alert('Пожалуйста, заполните все обязательные поля.');
            return;
        }

        // Подставляем имя в текст попапа
        if (modalName) {
            modalName.textContent = nameInput.value.trim();
        }

        // Сбрасываем форму
        contactForm.reset();

        openModal();
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (okBtn) okBtn.addEventListener('click', closeModal);

    // Закрытие по клику на фон
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Закрытие по Esc
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
    });
})();