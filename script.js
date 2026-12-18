/* ── WhatsApp Centralizado ── */
const WA_CONFIG = {
    base: 'https://wa.me',
    defaultNumber: '50240917878',
    altNumber: '50253196848',
    messages: {
        general: 'Hola, quiero reservar en Hostal El Portal.',
        'info-oficina': 'Hola, quiero más información sobre Hostal El Portal.',
        'info-celular': 'Hola, quiero más información sobre Hostal El Portal.',
        suite: 'Hola, quiero reservar la Suite Privada en Hostal El Portal.',
        semi: 'Hola, quiero reservar la habitación Semi-Privada en Hostal El Portal.',
        dorm: 'Hola, quiero reservar el Dormitorio en Hostal El Portal.',
        'general-alt': 'Hola, quiero reservar en Hostal El Portal.'
    }
};

function buildWaLink(key) {
    const msg = WA_CONFIG.messages[key] || WA_CONFIG.messages.general;
    const number = (key === 'info-celular' || key === 'general-alt') ? WA_CONFIG.altNumber : WA_CONFIG.defaultNumber;
    return `${WA_CONFIG.base}/${number}?text=${encodeURIComponent(msg)}`;
}

document.querySelectorAll('[data-whatsapp]').forEach((el) => {
    el.setAttribute('href', buildWaLink(el.dataset.whatsapp));
    el.target = '_blank';
    el.rel = 'noopener';
});

/* ── Navbar compacta al hacer scroll ── */
const navbar = document.querySelector('.navbar');
if (navbar) {
    const syncNavbar = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', syncNavbar, { passive: true });
    syncNavbar();
}

/* ── Menú Móvil ── */
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
const navBackdrop = document.querySelector('.nav-backdrop');

if (menuToggle && navLinks && navBackdrop) {
    function closeMenu() {
        menuToggle.classList.remove('active');
        navLinks.classList.remove('active');
        navBackdrop.classList.remove('is-active');
        document.body.classList.remove('scroll-lock');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', 'Abrir menú');
    }

    function openMenu() {
        menuToggle.classList.add('active');
        navLinks.classList.add('active');
        navBackdrop.classList.add('is-active');
        document.body.classList.add('scroll-lock');
        menuToggle.setAttribute('aria-expanded', 'true');
        menuToggle.setAttribute('aria-label', 'Cerrar menú');
    }

    menuToggle.addEventListener('click', () => {
        const isOpen = menuToggle.classList.contains('active');
        if (isOpen) {
            closeMenu();
            return;
        }
        openMenu();
    });

    navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            closeMenu();
        });
    });

    navBackdrop.addEventListener('click', closeMenu);

    window.addEventListener('resize', () => {
        if (window.innerWidth > 992 && menuToggle.classList.contains('active')) {
            closeMenu();
        }
    });
}

/* ── Hero: carrusel de fondo ──
 * Solo la primera foto viene en el HTML; cada una de las demás se descarga
 * justo antes de mostrarse, para no cargar las 12 al abrir la página.
 */
(function () {
    const slides = Array.from(document.querySelectorAll('.hero-slide'));
    const btn = document.querySelector('.hero-autoplay-btn');
    if (slides.length < 2 || !btn) return;

    const INTERVAL_MS = 6000;
    let current = 0;
    let timer = 0;
    let isPlaying = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function load(slide) {
        if (slide.dataset.src) {
            slide.srcset = slide.dataset.srcset;
            slide.src = slide.dataset.src;
            delete slide.dataset.src;
        }
        return slide.decode();
    }

    function schedule() {
        window.clearTimeout(timer);
        if (isPlaying && !document.hidden) timer = window.setTimeout(advance, INTERVAL_MS);
    }

    async function advance() {
        const next = (current + 1) % slides.length;
        try {
            await load(slides[next]);
        } catch {
            schedule();
            return;
        }
        if (!isPlaying || document.hidden) return;
        slides[current].classList.remove('is-active');
        slides[next].classList.add('is-active');
        current = next;
        schedule();
    }

    function syncButton() {
        btn.classList.toggle('is-paused', !isPlaying);
        btn.setAttribute('aria-label', isPlaying ? 'Pausar carrusel' : 'Reproducir carrusel');
    }

    btn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        syncButton();
        schedule();
    });
    document.addEventListener('visibilitychange', schedule);

    syncButton();
    schedule();
})();

/* ── Lightbox ──
 * Trabaja sobre una lista de fotos { src, caption }: la galería completa
 * o solo las fotos de una habitación.
 */
const lightbox = document.getElementById('lightbox');
const lbImg = document.getElementById('lightbox-img');
const lbCap = document.getElementById('lightbox-caption');
const lightboxCloseBtn = document.querySelector('.lightbox-close');
const lightboxPrevBtn = document.querySelector('.lightbox-prev');
const lightboxNextBtn = document.querySelector('.lightbox-next');
let lbPhotos = [];
let lbCurrent = 0;
let lastFocusedElement = null;

function showPhoto(index) {
    const total = lbPhotos.length;
    lbCurrent = (index + total) % total;
    const { src, caption } = lbPhotos[lbCurrent];
    lbImg.src = src;
    lbImg.alt = caption;
    lbCap.textContent = total > 1 ? `${caption} · ${lbCurrent + 1} / ${total}` : caption;

    if (total > 1) {
        [lbCurrent - 1, lbCurrent + 1].forEach((i) => {
            new Image().src = lbPhotos[(i + total) % total].src;
        });
    }
}

function openLightbox(photos, index) {
    lastFocusedElement = document.activeElement;
    lbPhotos = photos;
    lightboxPrevBtn.hidden = lightboxNextBtn.hidden = photos.length < 2;
    showPhoto(index);
    lightbox.classList.add('is-open');
    document.body.classList.add('scroll-lock');
    lightboxCloseBtn.focus();
}

function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.classList.remove('scroll-lock');
    if (lastFocusedElement instanceof HTMLElement) {
        lastFocusedElement.focus({ preventScroll: true });
    }
}

function lbNavigate(dir) {
    if (lbPhotos.length > 1) showPhoto(lbCurrent + dir);
}

/* ── Galería: filtros y mosaico justificado ── */
(function () {
    const INITIAL_COUNT = 10;
    const grid = document.querySelector('.gallery-grid');
    const moreBtn = document.querySelector('.gallery-more');
    const filters = Array.from(document.querySelectorAll('.gallery-filter'));
    const items = Array.from(document.querySelectorAll('.gallery-item'));
    if (!grid || !moreBtn || items.length === 0) return;

    const ratioOf = (item) => Number(item.style.getPropertyValue('--ratio'));
    let category = 'all';
    let expanded = false;
    let layoutWidth = 0;

    const matching = () => items.filter((item) => category === 'all' || item.dataset.category === category);

    // Reparte las fotos en filas que llenan el ancho. Cada fila puede variar
    // su altura hasta un 20 % respecto a --row-height; si con eso no basta,
    // las fotos se recortan un poco. Se elige la combinación que menos recorta
    // y menos se aleja de la altura ideal
    // (programación dinámica: best[i] = mejor reparto de las i primeras).
    const HEIGHT_FLEX = 1.2;
    const MAX_CROP = 1.5;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--row-height)';
    grid.appendChild(probe);

    function layout() {
        // Ancho exacto con decimales: clientWidth redondea y puede hacer que
        // la última foto de una fila no quepa por una fracción de píxel
        const width = grid.getBoundingClientRect().width;
        if (!width) return;
        layoutWidth = width;

        const target = probe.offsetHeight;
        const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
        const visible = items.filter((item) => !item.hidden);
        const best = [{ cost: 0 }];

        for (let end = 1; end <= visible.length; end++) {
            let ratioSum = 0;
            best[end] = { cost: Infinity };
            for (let start = end - 1; start >= 0; start--) {
                ratioSum += ratioOf(visible[start]);
                const free = width - gap * (end - start - 1);
                const ideal = free / ratioSum; // altura sin recorte
                const height = Math.min(Math.max(ideal, target / HEIGHT_FLEX), target * HEIGHT_FLEX);
                const crop = ideal / height;
                const cost = best[start].cost
                    + Math.log(height / target) ** 2
                    + 3 * Math.log(crop) ** 2
                    + (crop > MAX_CROP || crop < 1 / MAX_CROP ? 50 : 0);
                if (cost < best[end].cost) best[end] = { cost, start, height, free, ratioSum };
                if (ideal < target / 3) break;
            }
        }

        for (let end = visible.length; end > 0; end = best[end].start) {
            const { start, height, free, ratioSum } = best[end];
            visible.slice(start, end).forEach((item) => {
                // Se resta una fracción para que el redondeo no salte de fila
                const itemWidth = (free * ratioOf(item)) / ratioSum - 0.05;
                item.style.setProperty('--w', `${itemWidth}px`);
                item.style.setProperty('--h', `${height}px`);
                item.querySelector('img').sizes = `${Math.ceil(Math.max(itemWidth, height * ratioOf(item)))}px`;
            });
        }
        grid.classList.add('is-justified');
    }

    function render() {
        const matches = matching();
        const collapsible = category === 'all' && matches.length > INITIAL_COUNT;
        const shown = new Set(collapsible && !expanded ? matches.slice(0, INITIAL_COUNT) : matches);

        items.forEach((item) => { item.hidden = !shown.has(item); });
        filters.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.filter === category)));
        moreBtn.hidden = !collapsible;
        moreBtn.setAttribute('aria-expanded', String(expanded));
        moreBtn.textContent = expanded ? 'Ver menos' : `Ver las ${matches.length} fotos`;
        layout();
    }

    filters.forEach((btn) => btn.addEventListener('click', () => {
        category = btn.dataset.filter;
        expanded = false;
        render();
        btn.scrollIntoView({ block: 'nearest', inline: 'center' });
    }));

    moreBtn.addEventListener('click', () => {
        expanded = !expanded;
        render();
        if (!expanded) document.getElementById('galeria').scrollIntoView();
    });

    // El visor recorre todas las fotos del filtro activo, también las plegadas
    items.forEach((item) => item.addEventListener('click', () => {
        const matches = matching();
        const photos = matches.map((el) => ({
            src: el.dataset.full,
            caption: el.querySelector('img').alt
        }));
        openLightbox(photos, matches.indexOf(item));
    }));

    // Aparición suave de cada foto al terminar de cargar
    items.forEach((item) => {
        const img = item.querySelector('img');
        if (img.complete) return;
        img.classList.add('is-loading');
        const done = () => img.classList.remove('is-loading');
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
    });

    // Quita el desvanecido de los filtros al llegar al final
    const filterBar = document.querySelector('.gallery-filters');
    if (filterBar) {
        const syncFade = () => filterBar.classList.toggle('is-end',
            filterBar.scrollLeft + filterBar.clientWidth >= filterBar.scrollWidth - 4);
        filterBar.addEventListener('scroll', syncFade, { passive: true });
        window.addEventListener('resize', syncFade);
        syncFade();
    }

    new ResizeObserver(() => {
        if (grid.getBoundingClientRect().width !== layoutWidth) layout();
    }).observe(grid);

    render();
})();

/* Fotos por habitación */
document.querySelectorAll('.room-card').forEach((card) => {
    const VISIBLE_THUMBS = 4;
    const caption = card.querySelector('h3').textContent;
    const main = card.querySelector('.room-image');
    const thumbs = Array.from(card.querySelectorAll('.room-thumb'));
    const srcs = thumbs.length ? thumbs.map((thumb) => thumb.dataset.src) : [main.dataset.full];
    const photos = srcs.map((src) => ({ src, caption }));

    main.addEventListener('click', () => openLightbox(photos, 0));
    thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => openLightbox(photos, i)));

    if (thumbs.length > VISIBLE_THUMBS) {
        thumbs[VISIBLE_THUMBS - 1].dataset.more = `+${thumbs.length - VISIBLE_THUMBS}`;
    }
});

/* Deslizar con el dedo (un solo toque; dos dedos quedan para zoom) */
let lbTouchX = null;
lightbox.addEventListener('touchstart', (event) => {
    lbTouchX = event.touches.length === 1 ? event.touches[0].clientX : null;
}, { passive: true });
lightbox.addEventListener('touchend', (event) => {
    if (lbTouchX === null) return;
    const diff = lbTouchX - event.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) lbNavigate(diff > 0 ? 1 : -1);
    lbTouchX = null;
});

if (lightboxCloseBtn) {
    lightboxCloseBtn.addEventListener('click', closeLightbox);
}
if (lightboxPrevBtn) {
    lightboxPrevBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        lbNavigate(-1);
    });
}
if (lightboxNextBtn) {
    lightboxNextBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        lbNavigate(1);
    });
}
if (lightbox) {
    lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });
}

document.addEventListener('keydown', (event) => {
    if (menuToggle && menuToggle.classList.contains('active') && event.key === 'Escape') {
        menuToggle.click();
        return;
    }

    if (!lightbox || !lightbox.classList.contains('is-open')) {
        return;
    }

    if (event.key === 'Tab') {
        const focusable = [lightboxCloseBtn, lightboxPrevBtn, lightboxNextBtn].filter((btn) => btn && !btn.hidden);
        const currentIndex = focusable.indexOf(document.activeElement);
        const nextIndex = event.shiftKey
            ? (currentIndex <= 0 ? focusable.length - 1 : currentIndex - 1)
            : (currentIndex === focusable.length - 1 ? 0 : currentIndex + 1);

        event.preventDefault();
        focusable[nextIndex].focus();
        return;
    }

    if (event.key === 'Escape') {
        closeLightbox();
    }
    if (event.key === 'ArrowLeft') {
        lbNavigate(-1);
    }
    if (event.key === 'ArrowRight') {
        lbNavigate(1);
    }
});

/* ── Reveal on Scroll ── */
const revealEls = document.querySelectorAll(
    '.service-highlight, .room-card, ' +
        '.experience-text, .experience-image, ' +
        '.contact-info, ' +
        '.section-title, .section-subtitle'
);

revealEls.forEach((el) => el.classList.add('reveal'));

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
    });
}, { threshold: 0.08, rootMargin: '0px 0px -50px 0px' });

revealEls.forEach((el) => revealObserver.observe(el));
