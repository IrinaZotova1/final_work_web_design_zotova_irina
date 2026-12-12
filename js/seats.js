document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'theatre_premier_bookings';

    let bookings = {};
    let takenSeats = new Set();
    let selectedSeats = [];

    // === Чтение даты/времени из URL (?date=YYYY-MM-DD&time=HH:MM) ===
    const urlParams = new URLSearchParams(window.location.search);
    const urlDate = urlParams.get('date');
    const urlTime = urlParams.get('time');

    // Значение по умолчанию
    let currentDateKey = '2026-03-21';

    // Если в URL есть дата и она есть среди кнопок — активируем её
    if (urlDate) {
        const matchingBtn = Array.from(document.querySelectorAll('.date-btn'))
            .find(btn => btn.dataset.dateKey === urlDate);

        if (matchingBtn) {
            currentDateKey = urlDate;

            // Снимаем active со всех, ставим на нужную
            document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
            matchingBtn.classList.add('active');

            // Обновляем текст даты в шапке панели
            const dateTextEl = document.getElementById('selectedDateText');
            if (dateTextEl) {
                dateTextEl.textContent = `${matchingBtn.dataset.date}, ${matchingBtn.dataset.time}`;
            }
        }
    }

    let currentZoom = 1;
    let panX = 0, panY = 0;
    let activeFilters = new Set();
    let timerInterval = null;
    let timeLeft = 15 * 60;

    const parterreEl = document.getElementById('parterre');
    const balconyLeftEl = document.getElementById('balconyLeft');
    const balconyRightEl = document.getElementById('balconyRight');
    const ticketsList = document.getElementById('ticketsList');
    const selectedInfo = document.getElementById('selectedInfo');
    const footerSummaryText = document.getElementById('footerSummaryText');
    const footerTotal = document.getElementById('footerTotal');
    const payBtn = document.getElementById('payBtn');
    const bookingTimer = document.getElementById('bookingTimer');
    const hallMap = document.getElementById('hallMap');
    const zoomContainer = document.getElementById('zoomContainer');
    const seatTooltip = document.getElementById('seatTooltip');
    const tooltipTitle = document.getElementById('tooltipTitle');
    const tooltipSector = document.getElementById('tooltipSector');
    const tooltipPrice = document.getElementById('tooltipPrice');
    const tooltipStatus = document.getElementById('tooltipStatus');

    function showToast(msg) {
        const toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => toast.classList.remove('show'), 3200);
    }

    function loadBookings() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) { bookings = {}; return; }
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad');
            const cleaned = {};
            for (const [dateKey, seats] of Object.entries(parsed)) {
                if (typeof seats !== 'object' || seats === null || Array.isArray(seats)) continue;
                const validSeats = {};
                for (const [seatId, val] of Object.entries(seats)) {
                    if (val === true) validSeats[seatId] = true;
                }
                cleaned[dateKey] = validSeats;
            }
            bookings = cleaned;
        } catch (e) {
            console.warn('Ошибка чтения localStorage:', e);
            bookings = {};
        }
    }

    function saveBookings() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
            return true;
        } catch (e) {
            console.warn('Ошибка сохранения в localStorage:', e);
            showToast('Не удалось сохранить брони.');
            return false;
        }
    }

    function hashCode(str) {
        let h = 0;
        for (let i = 0; i < str.length; i++) {
            h = ((h << 5) - h) + str.charCodeAt(i);
            h |= 0;
        }
        return Math.abs(h);
    }

    function isInitiallyTaken(dateKey, seatId, price) {
        const seed = hashCode(dateKey + '|' + seatId);
        let p;
        if (price === 700) p = 0.12;
        else if (price === 500) p = 0.18;
        else p = 0.08;
        p += (hashCode(dateKey) % 3) * 0.03;
        return (seed % 1000) / 1000 < p;
    }

    function computeTakenForDate(dateKey) {
        const taken = new Set();
        const saved = bookings[dateKey] || {};
        document.querySelectorAll('.seat').forEach(seat => {
            const id = seat.dataset.id;
            const price = Number(seat.dataset.price);
            if (saved[id] === true) taken.add(id);
            else if (isInitiallyTaken(dateKey, id, price)) taken.add(id);
        });
        return taken;
    }

    function createSeat(row, seatNum, price, isLimited = false, sector = 'Партер', balconySide = null) {
        const seat = document.createElement('div');
        seat.className = 'seat';
        if (isLimited) seat.classList.add('limited');
        let seatId;
        if (sector === 'Партер') seatId = `p-${row}-${seatNum}`;
        else seatId = `b-${balconySide}-${row}-${seatNum}`;
        seat.dataset.id = seatId;
        seat.dataset.price = price;
        seat.dataset.row = row;
        seat.dataset.seat = seatNum;
        seat.dataset.sector = sector;
        if (balconySide) seat.dataset.balconySide = balconySide;
        seat.addEventListener('click', () => handleSeatClick(seat, price, row, seatNum, sector));
        seat.addEventListener('mouseenter', (e) => showTooltip(e, seat));
        seat.addEventListener('mouseleave', hideTooltip);
        seat.addEventListener('mousemove', moveTooltip);
        return seat;
    }

    for (let r = 1; r <= 10; r++) {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'row';
        const label = document.createElement('div');
        label.className = 'row-label';
        label.textContent = r;
        rowDiv.appendChild(label);
        for (let s = 1; s <= 12; s++) {
            const isLimited = (s === 1 || s === 12);
            const price = isLimited ? 350 : 700;
            rowDiv.appendChild(createSeat(r, s, price, isLimited, 'Партер'));
        }
        parterreEl.appendChild(rowDiv);
    }

    function generateBalcony(container, side) {
        for (let r = 1; r <= 4; r++) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'row';
            for (let s = 1; s <= 3; s++) {
                rowDiv.appendChild(createSeat(r, s, 500, false, 'Балкон', side));
            }
            container.appendChild(rowDiv);
        }
    }
    generateBalcony(balconyLeftEl, 'L');
    generateBalcony(balconyRightEl, 'R');

    function refreshSeatStates() {
        document.querySelectorAll('.seat').forEach(seat => seat.classList.remove('taken', 'selected'));
        takenSeats.forEach(id => {
            const el = document.querySelector(`.seat[data-id="${id}"]`);
            if (el) el.classList.add('taken');
        });
        selectedSeats.forEach(s => {
            const el = document.querySelector(`.seat[data-id="${s.id}"]`);
            if (el && !el.classList.contains('taken')) el.classList.add('selected');
        });
        applyFilters();
        updateUI();
    }

    function loadSeatsForDate(dateKey) {
        selectedSeats = [];
        takenSeats = computeTakenForDate(dateKey);
        refreshSeatStates();
    }

    function startTimer() {
        if (timerInterval) return;
        bookingTimer.classList.add('active');
        timerInterval = setInterval(() => {
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                timeLeft = 15 * 60;
                showToast('Время бронирования истекло. Выберите места заново.');
                selectedSeats = [];
                document.querySelectorAll('.seat.selected').forEach(s => s.classList.remove('selected'));
                updateUI();
                bookingTimer.classList.remove('active');
                return;
            }
            timeLeft--;
            const m = Math.floor(timeLeft / 60);
            const s = timeLeft % 60;
            document.getElementById('timerMin').textContent = m;
            document.getElementById('timerSec').textContent = s < 10 ? '0' + s : s;
        }, 1000);
    }

    function handleSeatClick(seatEl, price, row, seatNum, sector) {
        if (seatEl.classList.contains('taken')) {
            showToast('Это место уже занято. Пожалуйста, выберите другое.');
            return;
        }
        const seatId = seatEl.dataset.id;
        const idx = selectedSeats.findIndex(s => s.id === seatId);
        if (idx > -1) {
            selectedSeats.splice(idx, 1);
            seatEl.classList.remove('selected');
        } else {
            selectedSeats.push({ id: seatId, price, row, seat: seatNum, sector, dateKey: currentDateKey });
            seatEl.classList.add('selected');
            startTimer();
        }
        updateUI();
    }

    function updateUI() {
        ticketsList.innerHTML = '';
        if (selectedSeats.length === 0) {
            ticketsList.innerHTML = '<span class="empty-tickets">Места не выбраны</span>';
            bookingTimer.classList.remove('active');
            if (timerInterval) {
                clearInterval(timerInterval);
                timerInterval = null;
                timeLeft = 15 * 60;
            }
        } else {
            selectedSeats.forEach(seat => {
                const chip = document.createElement('div');
                chip.className = 'ticket-chip';
                const sectorLabel = seat.sector === 'Партер' ? `Ряд ${seat.row}` : `Ложа ${seat.id.includes('-L-') ? 'левая' : 'правая'}`;
                chip.innerHTML = `${sectorLabel}, Место ${seat.seat} <span class="price">${seat.price} ₽</span> <span class="remove" data-id="${seat.id}">×</span>`;
                ticketsList.appendChild(chip);
            });
            document.querySelectorAll('.ticket-chip .remove').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.target.dataset.id;
                    const seatEl = document.querySelector(`.seat[data-id="${id}"]`);
                    if (seatEl) {
                        seatEl.classList.remove('selected');
                        selectedSeats = selectedSeats.filter(s => s.id !== id);
                        updateUI();
                    }
                });
            });
        }

        const total = selectedSeats.reduce((sum, s) => sum + s.price, 0);
        selectedInfo.textContent = `Выбрано мест: ${selectedSeats.length} · Сумма: ${total} ₽`;

        if (selectedSeats.length > 0) {
            const first = selectedSeats[0];
            const sectorLabel = first.sector === 'Партер' ? 'Партер' : 'Ложа';
            footerSummaryText.textContent = `${sectorLabel}, Ряд ${first.row}, места ${selectedSeats.map(s => s.seat).join(', ')}`;
            footerTotal.textContent = `${total} ₽`;
        } else {
            footerSummaryText.textContent = 'Места не выбраны';
            footerTotal.textContent = '0 ₽';
        }
        payBtn.disabled = selectedSeats.length === 0;
    }

    function applyFilters() {
        document.querySelectorAll('.seat').forEach(seat => {
            if (activeFilters.size === 0) seat.classList.remove('filtered-out');
            else if (activeFilters.has(seat.dataset.price)) seat.classList.remove('filtered-out');
            else seat.classList.add('filtered-out');
        });
    }

    document.querySelectorAll('.price-filter').forEach(filter => {
        filter.addEventListener('click', () => {
            const price = filter.dataset.price;
            if (activeFilters.has(price)) {
                activeFilters.delete(price);
                filter.classList.remove('active');
            } else {
                activeFilters.add(price);
                filter.classList.add('active');
            }
            applyFilters();
        });
    });

    function showTooltip(e, seatEl) {
        const row = seatEl.dataset.row;
        const seatNum = seatEl.dataset.seat;
        const price = seatEl.dataset.price;
        const sector = seatEl.dataset.sector;
        const isTaken = seatEl.classList.contains('taken');
        const isSelected = seatEl.classList.contains('selected');
        let sectorLabel = sector;
        if (sector === 'Балкон') {
            sectorLabel = `Ложа (${seatEl.dataset.balconySide === 'L' ? 'левая' : 'правая'})`;
        }
        tooltipTitle.textContent = `Ряд ${row} · Место ${seatNum}`;
        tooltipSector.textContent = sectorLabel;
        tooltipPrice.textContent = `${price} ₽`;
        tooltipStatus.textContent = isTaken ? 'Занято' : (isSelected ? 'Выбрано' : 'Свободно');
        tooltipStatus.style.background = isTaken ? 'rgba(255,255,255,0.08)' : (isSelected ? 'rgba(217,4,41,0.25)' : 'rgba(255,255,255,0.1)');
        moveTooltip(e);
        seatTooltip.classList.add('visible');
    }

    function moveTooltip(e) {
        if (!seatTooltip.classList.contains('visible')) return;
        seatTooltip.style.left = e.clientX + 'px';
        seatTooltip.style.top = (e.clientY - 14) + 'px';
    }

    function hideTooltip() {
        seatTooltip.classList.remove('visible');
    }

    function applyTransform() {
        hallMap.style.transform = `translate(${panX}px, ${panY}px) scale(${currentZoom})`;
    }

    document.getElementById('zoomIn').addEventListener('click', () => {
        currentZoom = Math.min(currentZoom + 0.2, 2.5);
        applyTransform();
    });
    document.getElementById('zoomOut').addEventListener('click', () => {
        currentZoom = Math.max(currentZoom - 0.2, 0.5);
        applyTransform();
    });

    zoomContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = zoomContainer.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        const newZoom = Math.min(Math.max(currentZoom + delta, 0.5), 2.5);
        if (newZoom === currentZoom) return;
        const scale = newZoom / currentZoom;
        panX = mx - scale * (mx - panX);
        panY = my - scale * (my - panY);
        currentZoom = newZoom;
        applyTransform();
    }, { passive: false });

    let isDragging = false, dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0;

    zoomContainer.addEventListener('mousedown', (e) => {
        if (e.target.closest('.seat') || e.target.closest('.zoom-btn')) return;
        isDragging = true;
        zoomContainer.classList.add('dragging');
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        panStartX = panX;
        panStartY = panY;
        e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        panX = panStartX + (e.clientX - dragStartX);
        panY = panStartY + (e.clientY - dragStartY);
        applyTransform();
    });

    window.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            zoomContainer.classList.remove('dragging');
        }
    });

    let touchStartX = 0, touchStartY = 0, touchPanX = 0, touchPanY = 0, isTouchDragging = false;

    zoomContainer.addEventListener('touchstart', (e) => {
        if (e.target.closest('.seat')) return;
        if (e.touches.length === 1) {
            isTouchDragging = true;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchPanX = panX;
            touchPanY = panY;
        }
    }, { passive: true });

    zoomContainer.addEventListener('touchmove', (e) => {
        if (!isTouchDragging || e.touches.length !== 1) return;
        panX = touchPanX + (e.touches[0].clientX - touchStartX);
        panY = touchPanY + (e.touches[0].clientY - touchStartY);
        applyTransform();
        e.preventDefault();
    }, { passive: false });

    zoomContainer.addEventListener('touchend', () => { isTouchDragging = false; });

    document.querySelectorAll('.date-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const newDateKey = btn.dataset.dateKey;
            if (newDateKey === currentDateKey) return;
            if (selectedSeats.length > 0) {
                if (!confirm('При смене даты выбранные места будут сброшены. Продолжить?')) return;
            }
            document.querySelectorAll('.date-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById('selectedDateText').textContent = `${btn.dataset.date}, ${btn.dataset.time}`;
            currentDateKey = newDateKey;
            if (timerInterval) {
                clearInterval(timerInterval);
                timerInterval = null;
                timeLeft = 15 * 60;
            }
            bookingTimer.classList.remove('active');
            loadSeatsForDate(currentDateKey);
            showToast(`Загружена дата: ${btn.dataset.date}. Выберите места.`);
        });
    });

    // === ПЕРЕХОД НА ОПЛАТУ ===
    payBtn.addEventListener('click', () => {
        if (selectedSeats.length === 0) return;

        if (!bookings[currentDateKey]) bookings[currentDateKey] = {};
        selectedSeats.forEach(s => { bookings[currentDateKey][s.id] = true; });
        saveBookings();

        const order = {
            dateKey: currentDateKey,
            dateText: document.getElementById('selectedDateText').textContent,
            seats: selectedSeats.map(s => ({ id: s.id, row: s.row, seat: s.seat, sector: s.sector, price: s.price })),
            total: selectedSeats.reduce((sum, s) => sum + s.price, 0)
        };
        sessionStorage.setItem('theatre_order', JSON.stringify(order));

        window.location.href = 'checkout.html';
    });

    function init() {
        loadBookings();
        takenSeats = computeTakenForDate(currentDateKey);
        refreshSeatStates();
        applyTransform();
    }

    init();
});