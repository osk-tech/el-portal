/* ── Reserva por WhatsApp ──
 * Los botones con data-booking abren el formulario; al enviarlo se abre
 * WhatsApp con las fechas, la habitación y los huéspedes. El mensaje sale en
 * español si el dispositivo está en español y en inglés en cualquier otro caso.
 * Número: WA_CONFIG.defaultNumber (script.js).
 */
(function () {
    const dialog = document.getElementById('booking');
    if (!dialog || typeof dialog.showModal !== 'function') return; // sin <dialog>: los botones siguen abriendo WhatsApp

    const form = dialog.querySelector('.booking-form');
    const arrival = form.elements.arrival;
    const checkout = form.elements.checkout;
    const room = form.elements.room;
    const guests = form.elements.guests;
    const nightsText = dialog.querySelector('.booking-nights');
    const errorText = dialog.querySelector('.booking-error');
    const defaultNightsText = nightsText.textContent;

    const lang = (navigator.languages?.[0] || navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';

    const TEXT = {
        es: {
            greeting: 'Hola, quiero consultar disponibilidad en Hostal El Portal.',
            room: 'Habitación',
            anyRoom: 'Aún no lo sé, ¿me recomiendan una?',
            arrival: 'Llegada',
            checkout: 'Salida',
            nights: 'Noches',
            guests: 'Huéspedes',
            guestsMore: '7 o más',
            locale: 'es-GT'
        },
        en: {
            greeting: "Hello, I'd like to check availability at Hostal El Portal.",
            room: 'Room',
            arrival: 'Arrival',
            checkout: 'Checkout',
            nights: 'Nights',
            guests: 'Guests',
            guestsMore: '7 or more',
            locale: 'en-US'
        }
    };

    /* Fechas en hora local: toISOString() usa UTC y en Guatemala (UTC-6)
       daría "mañana" a partir de las 6 p. m. */
    const toValue = (date) => [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
    ].join('-');

    const fromValue = (value) => {
        const [y, m, d] = value.split('-').map(Number);
        return new Date(y, m - 1, d);
    };

    const addDays = (value, days) => {
        const date = fromValue(value);
        date.setDate(date.getDate() + days);
        return toValue(date);
    };

    const nightsBetween = (from, to) => Math.round((fromValue(to) - fromValue(from)) / 86400000);

    const today = () => toValue(new Date());

    function syncLimits() {
        arrival.min = today();
        checkout.min = addDays(arrival.value && arrival.value >= arrival.min ? arrival.value : arrival.min, 1);
    }

    function showError(message, field) {
        errorText.textContent = message;
        errorText.hidden = !message;
        [arrival, checkout].forEach((input) => input.removeAttribute('aria-invalid'));
        if (field) {
            field.setAttribute('aria-invalid', 'true');
            field.focus();
        }
    }

    function updateNights() {
        const ok = arrival.value && checkout.value && checkout.value > arrival.value;
        const n = ok ? nightsBetween(arrival.value, checkout.value) : 0;
        nightsText.textContent = ok ? `${n} ${n === 1 ? 'noche' : 'noches'} · Entrada 1:00 p. m. · Salida 11:00 a. m.` : defaultNightsText;
    }

    arrival.addEventListener('change', () => {
        syncLimits();
        // Si la salida queda antes de la llegada, se mueve a la noche siguiente
        if (arrival.value && (!checkout.value || checkout.value <= arrival.value)) {
            checkout.value = addDays(arrival.value, 1);
        }
        showError('');
        updateNights();
    });

    checkout.addEventListener('change', () => {
        showError('');
        updateNights();
    });

    function validate() {
        const min = today();
        if (!arrival.value) return showError('Elige tu fecha de llegada.', arrival), false;
        if (arrival.value < min) return showError('La llegada no puede ser una fecha pasada.', arrival), false;
        if (!checkout.value) return showError('Elige tu fecha de salida.', checkout), false;
        if (checkout.value <= arrival.value) return showError('La salida debe ser al menos un día después de la llegada.', checkout), false;
        showError('');
        return true;
    }

    function formatDate(value, t) {
        const text = new Intl.DateTimeFormat(t.locale, {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        }).format(fromValue(value));
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    function buildMessage() {
        const t = TEXT[lang];
        const option = room.selectedOptions[0];
        const roomName = lang === 'es'
            ? (room.value === 'any' ? t.anyRoom : option.textContent.split(' · ')[0])
            : option.dataset.en;
        const guestCount = guests.value === '7+' ? t.guestsMore : guests.value;

        return [
            t.greeting,
            '',
            `${t.room}: ${roomName}`,
            `${t.arrival}: ${formatDate(arrival.value, t)}`,
            `${t.checkout}: ${formatDate(checkout.value, t)}`,
            `${t.nights}: ${nightsBetween(arrival.value, checkout.value)}`,
            `${t.guests}: ${guestCount}`
        ].join('\n');
    }

    function open(roomKey) {
        if (room.querySelector(`option[value="${roomKey}"]`)) room.value = roomKey;
        syncLimits();
        // Fechas guardadas de una apertura anterior que ya pasaron
        if (arrival.value && arrival.value < arrival.min) arrival.value = '';
        if (checkout.value && (!arrival.value || checkout.value <= arrival.value)) checkout.value = '';
        showError('');
        updateNights();
        dialog.showModal();
        document.body.classList.add('scroll-lock');
    }

    document.querySelectorAll('[data-booking]').forEach((button) => {
        button.addEventListener('click', (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return; // abrir en pestaña nueva sigue funcionando
            event.preventDefault();
            open(button.dataset.booking);
        });
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!validate()) return;
        const url = `${WA_CONFIG.base}/${WA_CONFIG.defaultNumber}?text=${encodeURIComponent(buildMessage())}`;
        window.open(url, '_blank', 'noopener');
        dialog.close();
    });

    dialog.querySelector('.booking-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => document.body.classList.remove('scroll-lock'));
    // Clic en el fondo oscuro: cerrar
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });
})();
