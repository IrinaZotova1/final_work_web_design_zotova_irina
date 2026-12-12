(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Аккордеон ---------- */
    document.querySelectorAll('.accordion-header').forEach(header => {
        header.addEventListener('click', () => {
            header.parentElement.classList.toggle('active');
        });
    });

    /* ---------- Переключение дат ---------- */
    const dateItems = document.querySelectorAll('.date-item');
    const buyBtn = document.getElementById('buyBtn');

    dateItems.forEach(item => {
        item.addEventListener('click', () => {
            dateItems.forEach(d => d.classList.remove('active'));
            item.classList.add('active');

            const selectedDate = item.getAttribute('data-date');
            const selectedTime = item.getAttribute('data-time');
            buyBtn.href = `seats.html?date=${selectedDate}&time=${selectedTime}`;
        });
    });

    /* ---------- Медиа-слайдер ---------- */
    const stage       = document.getElementById('mediaStage');
    const video       = document.getElementById('mediaVideo');
    const slides      = Array.from(stage.querySelectorAll('.media-bg'));
    const indicators  = Array.from(document.querySelectorAll('.media-indicator'));

    const DURATIONS = [28000, 7000, 7000];

    let currentIndex = 0;
    let timerId      = null;
    let isPaused     = false;

    function setIndicatorDuration(ind, ms) {
        ind.style.setProperty('--slide-duration', (ms / 1000) + 's');
    }

    function resetIndicatorAnimation(ind) {
        ind.classList.remove('active');
        void ind.offsetWidth;
        ind.classList.add('active');
    }

    function showSlide(index, { restartTimer = true } = {}) {
        if (index === currentIndex && !restartTimer) return;

        slides.forEach(s => s.classList.remove('active'));
        indicators.forEach(i => i.classList.remove('active'));

        currentIndex = index;

        const target = slides[index];
        target.classList.add('active');

        if (target === video) {
            video.currentTime = 0;
            video.play().catch(() => {});
        } else {
            video.pause();
        }

        const ind = indicators[index];
        setIndicatorDuration(ind, DURATIONS[index]);

        if (reduceMotion) {
            ind.classList.add('active');
            return;
        }

        resetIndicatorAnimation(ind);

        if (restartTimer) startTimer();
    }

    function startTimer() {
        clearTimeout(timerId);
        if (isPaused) return;
        if (reduceMotion) return;

        timerId = setTimeout(() => {
            const next = (currentIndex + 1) % slides.length;
            showSlide(next);
        }, DURATIONS[currentIndex]);
    }

    function stopTimer() {
        clearTimeout(timerId);
    }

    indicators.forEach((ind, i) => {
        ind.addEventListener('click', () => {
            stopTimer();
            showSlide(i);
        });
    });

    if (!reduceMotion) {
        requestAnimationFrame(() => {
            setIndicatorDuration(indicators[0], DURATIONS[0]);
            resetIndicatorAnimation(indicators[0]);
            startTimer();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                isPaused = true;
                stopTimer();
                video.pause();
            } else {
                isPaused = false;
                if (currentIndex === 0 && !video.ended) video.play().catch(() => {});
                startTimer();
            }
        });

        video.addEventListener('ended', () => {
            if (currentIndex === 0) startTimer();
        });
    }
})();