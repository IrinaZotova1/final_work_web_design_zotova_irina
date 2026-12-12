// === Чтение заказа ===
(function loadOrder() {
    const raw = sessionStorage.getItem('theatre_order');
    if (!raw) return;
    let order;
    try { order = JSON.parse(raw); } catch (e) { return; }

    const dateEl = document.getElementById('ticketDate');
    if (dateEl && order.dateText) dateEl.textContent = order.dateText;

    const seatsWrap = document.getElementById('ticketSeats');
    if (seatsWrap && order.seats && order.seats.length) {
        const first = order.seats[0];
        const parts = [`Ряд ${first.row}`];
        if (order.seats.length === 1) {
            parts.push('•', `Место ${first.seat}`);
        } else {
            parts.push('•', `Места ${order.seats.map(s => s.seat).join(', ')}`);
        }
        seatsWrap.innerHTML = parts.map(p => `<span>${p}</span>`).join('');
    }

    if (order.total != null) {
        const formatted = order.total.toLocaleString('ru-RU') + ' ₽';
        const tp = document.getElementById('ticketPrice');
        const ttp = document.getElementById('totalPrice');
        if (tp) tp.textContent = formatted;
        if (ttp) ttp.textContent = formatted;
    }
})();

// Переключение методов оплаты
const methodCards = document.querySelectorAll('.method-card');
const cardForm = document.getElementById('cardForm');
methodCards.forEach(card => {
    card.addEventListener('click', () => {
        methodCards.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        if (card.dataset.method === 'card') cardForm.classList.add('active');
        else cardForm.classList.remove('active');
    });
});

// Маски полей
document.getElementById('cardNumber').addEventListener('input', function () {
    let v = this.value.replace(/\D/g, '');
    v = v.replace(/(.{4})/g, '$1 ').trim();
    this.value = v;
});
document.getElementById('cardExpiry').addEventListener('input', function () {
    let v = this.value.replace(/\D/g, '');
    if (v.length >= 2) v = v.slice(0, 2) + ' / ' + v.slice(2, 4);
    this.value = v;
});

// Таймер
let timeLeft = 15 * 60 + 00;
const timerDisplay = document.getElementById('timerDisplay');
setInterval(() => {
    if (timeLeft <= 0) return;
    timeLeft--;
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    timerDisplay.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
}, 1000);

// === ПОП-АП + ПРОВЕРКА ПОЛЕЙ ===
const modal = document.getElementById('successModal');
const payBtn = document.getElementById('payBtn');
const modalEmail = document.getElementById('modalEmail');

// ---- Утилиты валидации ----
function showFieldError(input, message) {
    if (!input) return;
    input.style.borderBottomColor = '#D92D20';
    input.setAttribute('aria-invalid', 'true');
    let errorEl = input.parentElement.querySelector('.field-error');
    if (!errorEl) {
        errorEl = document.createElement('span');
        errorEl.className = 'field-error';
        errorEl.style.cssText = 'color:#D92D20;font-size:12px;margin-top:4px;display:block;';
        input.parentElement.appendChild(errorEl);
    }
    errorEl.textContent = message;
}

function clearFieldError(input) {
    if (!input) return;
    input.style.borderBottomColor = '';
    input.removeAttribute('aria-invalid');
    const errorEl = input.parentElement.querySelector('.field-error');
    if (errorEl) errorEl.remove();
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function validatePhone(phone) {
    const digits = phone.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
}

// Снимаем ошибку при вводе
['buyerName', 'buyerPhone', 'buyerEmail', 'cardNumber', 'cardExpiry', 'cardCvc'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => clearFieldError(el));
});

// ---- Основная проверка перед оформлением ----
payBtn.addEventListener('click', (e) => {
    e.preventDefault();

    const nameInput  = document.getElementById('buyerName');
    const phoneInput = document.getElementById('buyerPhone');
    const emailInput = document.getElementById('buyerEmail');
    const cardNumberInput = document.getElementById('cardNumber');
    const cardExpiryInput = document.getElementById('cardExpiry');
    const cardCvcInput    = document.getElementById('cardCvc');

    const name  = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput.value.trim();

    [nameInput, phoneInput, emailInput, cardNumberInput, cardExpiryInput, cardCvcInput]
        .forEach(clearFieldError);

    let hasError = false;

    if (!name) {
        showFieldError(nameInput, 'Укажите имя покупателя');
        hasError = true;
    }

    if (!phone) {
        showFieldError(phoneInput, 'Укажите номер телефона');
        hasError = true;
    } else if (!validatePhone(phone)) {
        showFieldError(phoneInput, 'Некорректный номер телефона');
        hasError = true;
    }

    if (!email) {
        showFieldError(emailInput, 'Укажите эл. почту');
        hasError = true;
    } else if (!validateEmail(email)) {
        showFieldError(emailInput, 'Некорректный адрес почты');
        hasError = true;
    }

    // Проверка карточных полей, если выбран способ «Банковская карта»
    const isCardMethod = document.querySelector('.method-card.active')?.dataset.method === 'card';
    if (isCardMethod) {
        const cardDigits = cardNumberInput.value.replace(/\D/g, '');
        if (cardDigits.length !== 16) {
            showFieldError(cardNumberInput, 'Введите 16 цифр номера карты');
            hasError = true;
        }

        const expiryDigits = cardExpiryInput.value.replace(/\D/g, '');
        if (expiryDigits.length !== 4) {
            showFieldError(cardExpiryInput, 'Введите срок действия');
            hasError = true;
        } else {
            const mm = parseInt(expiryDigits.slice(0, 2), 10);
            if (mm < 1 || mm > 12) {
                showFieldError(cardExpiryInput, 'Некорректный месяц');
                hasError = true;
            }
        }

        if (cardCvcInput.value.replace(/\D/g, '').length < 3) {
            showFieldError(cardCvcInput, 'Введите CVC/CVV');
            hasError = true;
        }
    }

    // Проверка согласия с правилами
    const agreeCheckbox = document.querySelector('.checkbox-label input[required]');
    if (agreeCheckbox && !agreeCheckbox.checked) {
        alert('Необходимо согласие с правилами покупки и возврата билетов.');
        hasError = true;
    }

    if (hasError) {
        const firstError = document.querySelector('.field-error');
        if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    // Всё ок — показываем попап
    modalEmail.textContent = email;
    sessionStorage.removeItem('theatre_order');
    modal.classList.add('active');
});

// === СКАЧИВАНИЕ PDF ===
document.getElementById('downloadTicketBtn').addEventListener('click', async function() {
    const btn = this;
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Генерация...';
    btn.disabled = true;

    try {
        const dateText = document.getElementById('ticketDate').textContent;
        const seatsText = document.getElementById('ticketSeats').textContent.replace(/\s+/g, ' ').trim();
        const priceText = document.getElementById('ticketPrice').textContent;
        const email = document.getElementById('modalEmail').textContent;
        const bookingCode = 'PR-' + Math.floor(100000 + Math.random() * 900000);

        document.getElementById('pdfDate').textContent = dateText;
        document.getElementById('pdfSeats').textContent = seatsText;
        document.getElementById('pdfPrice').textContent = priceText;
        document.getElementById('pdfEmail').textContent = email;
        document.getElementById('pdfBookingCode').textContent = bookingCode;

        const qrData = `TEATP-PREMIER|${dateText}|${seatsText}|${bookingCode}`;
        const qrDataUrl = await QRCode.toDataURL(qrData, { width: 300, margin: 1 });

        const qrContainer = document.getElementById('pdfQR');
        qrContainer.innerHTML = `<img src="${qrDataUrl}" style="width: 100%; height: 100%; object-fit: contain;">`;

        const template = document.getElementById('pdf-template');
        const canvas = await html2canvas(template, {
            scale: 2,
            backgroundColor: '#1A2B4C',
            useCORS: true
        });

        const imgData = canvas.toDataURL('image/png');

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: [210, 105]
        });

        pdf.addImage(imgData, 'PNG', 0, 0, 210, 105);
        pdf.save(`Билет_Алые_паруса_${bookingCode}.pdf`);

    } catch (error) {
        console.error('Ошибка генерации PDF:', error);
        alert('Не удалось скачать билет. Попробуйте еще раз.');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
});