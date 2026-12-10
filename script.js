/* El Portal. Los textos llegan en window.SITE desde src/xx.json. */
(() => {
    'use strict';
    const T = window.SITE, LANG = document.documentElement.lang;
    const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const $id = (s) => document.getElementById(s);
    const TEL = { main: '50240917878', alt: '50253196848' };
    const wa = (text, tel = TEL.main) => `https://wa.me/${tel}?text=${encodeURIComponent(text)}`;
    // Prefijo de rutas: "" en español, "../" en inglés
    const base = $('.cuarto .gr').getAttribute('src').replace(/assets\/.*$/, '');

    $$('[data-whatsapp]').forEach((a) => {
        const k = a.dataset.whatsapp, alt = k.endsWith('-alt');
        a.href = wa(T.wa[k.replace('-alt', '')], alt ? TEL.alt : TEL.main);
        a.target = '_blank';
        a.rel = 'noopener';
    });

    /* Menú móvil */
    const menu = $('.menu');
    document.addEventListener('click', (e) => { if (menu.open && (e.target.closest('.menu a') || !e.target.closest('.menu'))) menu.open = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });

    /* Reserva: arma el mensaje de WhatsApp */
    const form = $('[data-booking]'), { arrival, departure, guests, room } = form.elements, msg = $('[data-feedback]', form);
    const date = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const plus1 = (s) => { const d = date(s); d.setDate(d.getDate() + 1); return iso(d); };
    const pretty = (s) => date(s).toLocaleDateString(LANG, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const today = iso(new Date());
    arrival.min = today;
    departure.min = plus1(today);
    arrival.addEventListener('change', () => {
        msg.textContent = '';
        if (!arrival.value) return;
        departure.min = plus1(arrival.value);
        if (departure.value <= arrival.value) departure.value = plus1(arrival.value);
    });
    const fail = (el, text) => { msg.textContent = text; el.focus(); };
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        msg.textContent = '';
        if (!arrival.value || arrival.value < today) return fail(arrival, T.errArrival);
        if (!departure.value || departure.value <= arrival.value) return fail(departure, T.errDeparture);
        const n = Math.round((date(departure.value) - date(arrival.value)) / 864e5);
        const url = wa([T.wa.intro,
            `• ${T.wa.room}: ${room.value === 'any' ? T.wa.any : T.rooms[room.value]}`,
            `• ${T.wa.arrival}: ${pretty(arrival.value)}`,
            `• ${T.wa.departure}: ${pretty(departure.value)} (${n === 1 ? T.nights1 : T.nightsN.replace('{n}', n)})`,
            `• ${T.wa.guests}: ${guests.value}`].join('\n'));
        // Sin 'noopener' en window.open: con él siempre devuelve null y no se sabe si se bloqueó
        const w = window.open(url, '_blank');
        if (w) w.opener = null; else location.href = url;
    });
    $$('[data-book-room]').forEach((a) => a.addEventListener('click', () => { room.value = a.dataset.bookRoom; }));

    /* Habitaciones: pestañas */
    const tabs = $$('[role="tab"]');
    const pick = (tab) => tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        $(`.cab[data-tab="${t.id}"]`).classList.toggle('on', on);
    });
    tabs.forEach((t, i) => {
        t.addEventListener('click', () => pick(t));
        t.addEventListener('keydown', (e) => {
            const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!d) return;
            e.preventDefault();
            const n = tabs[(i + d + tabs.length) % tabs.length];
            pick(n);
            n.focus();
        });
    });
    $$('.cab').forEach((c) => c.addEventListener('click', () => pick($id(c.dataset.tab))));
    pick(tabs[0]);
    $$('.cuarto').forEach((c) => $$('.minis button', c).forEach((b) => b.addEventListener('click', () => {
        const img = $('.gr', c);
        img.srcset = `${base}assets/${b.dataset.full}-sm.webp 800w, ${base}assets/${b.dataset.full}.webp 1200w`;
        img.src = `${base}assets/${b.dataset.full}.webp`;
        $$('.minis button', c).forEach((x) => x.setAttribute('aria-pressed', x === b));
    })));

    /* Visor */
    const dlg = $('[data-dialog]'), items = $$('[data-lightbox]');
    let cur = 0;
    const show = (i) => {
        cur = (i + items.length) % items.length;
        const im = $('img', items[cur]), big = $('[data-img]', dlg);
        big.src = im.getAttribute('src');
        big.alt = im.alt;
        $('[data-cap]', dlg).textContent = im.alt;
    };
    items.forEach((b, i) => b.addEventListener('click', () => { show(i); dlg.showModal(); }));
    $('[data-close]', dlg).onclick = () => dlg.close();
    $('[data-prev]', dlg).onclick = () => show(cur - 1);
    $('[data-next]', dlg).onclick = () => show(cur + 1);
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.tagName === 'FIGURE') dlg.close(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
    let x0 = 0;
    dlg.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); });

    /* Opiniones */
    const qs = $$('[data-quotes] figure');
    let q = 0;
    const quote = (i) => { q = (i + qs.length) % qs.length; qs.forEach((f, j) => { f.hidden = j !== q; }); };
    $$('[data-q]').forEach((b) => b.addEventListener('click', () => quote(q + Number(b.dataset.q))));
    quote(0);

    /* Mapa ilustrado */
    let s = 11;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const sample = (id, n) => { const p = $id(id), L = p.getTotalLength(); return Array.from({ length: n + 1 }, (_, i) => p.getPointAtLength(L * i / n)); };
    const river = sample('rio', 120), road = sample('cam', 40), L = $id('rio').getTotalLength();
    const water = ['#4fcdb8', '#25b3ab', '#8fe0cc', '#1598a0'];
    let pools = '';
    for (let i = 0; i < 9; i++) {
        const a = $id('rio').getPointAtLength(L * (.19 + i * .021)), b = $id('rio').getPointAtLength(L * (.2 + i * .021));
        pools += `<ellipse transform="translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 57.3 + 90}) translate(${(i % 2 ? 1 : -1) * 6} 0)" rx="${54 + r() * 9}" ry="21" fill="${water[i % 4]}" stroke="#f6f1d2" stroke-width="4"/>`;
    }
    $id('pozas').innerHTML = pools;
    const spots = [[1000, 510, 'PoolFull'], [690, 615, 'portal3'], [760, 262, ''], [1085, 352, 'marie4'], [870, 790, 'portal3']];
    const avoid = [[800, 350, 80], [870, 760, 115], [1000, 610, 150], ...spots.map(([x, y]) => [x, y, 95])], trees = [];
    const near = (a, x, y, m) => a.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < m * m);
    for (let i = 0; i < 1900; i++) {
        const x = r() * 1540, y = r() * 920;
        if (near(river, x, y, 64) || near(river.slice(18, 52), x, y, 112) || near(road, x, y, 34)
            || avoid.some((a) => (a[0] - x) ** 2 / a[2] ** 2 + (a[1] - y) ** 2 / (a[2] * .65) ** 2 < 1)
            || trees.some((t) => (t[0] - x) ** 2 + (t[1] - y) ** 2 < 520)) continue;
        trees.push([x, y]);
    }
    const greens = ['#3a9742', '#057743', '#72b02f', '#015c41'];
    const dot = (x, y, k, c) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k.toFixed(1)}" fill="${c}"/>`;
    $id('arboles').innerHTML = trees.sort((a, b) => a[1] - b[1]).map(([x, y]) => {
        const k = 15 + r() * 11, c = greens[r() * 4 | 0];
        return `<ellipse cx="${x + 4}" cy="${y + k * .75}" rx="${k}" ry="${k * .5}" fill="#004936"/>`
            + [[-.6, .25, .62], [.6, .25, .62], [0, -.35, .75], [0, .35, .7]].map(([a, b, e]) => dot(x + a * k, y + b * k, e * k, c)).join('')
            + (r() < .06 ? [[-.5, .1], [.45, .2], [0, -.5]].map(([a, b]) => dot(x + a * k, y + b * k, 4, '#ffb52b')).join('') : '');
    }).join('');
    const cabin = $id('cs');
    [[930, 600], [985, 590], [1070, 610], [960, 655]].forEach(([x, y], i) => {
        const c = cabin.cloneNode(true);
        c.removeAttribute('id');
        c.setAttribute('transform', `translate(${x} ${y}) scale(${i ? .8 : .95})`);
        $id('casas').append(c);
    });
    cabin.remove();
    const pins = $id('pins');
    pins.innerHTML = spots.map(([x, y], i) => {
        const w = T.map[i][0].length * 13.5 + 30;
        return `<g class="pin" role="button" tabindex="0" transform="translate(${x} ${y})"><path d="M-10 18L0 32L10 18Z" fill="#fff"/><rect x="${-w / 2}" y="-23" width="${w}" height="46" rx="23"/><text y="8">${T.map[i][0]}</text></g>`;
    }).join('');
    const place = (i) => {
        const [name, text] = T.map[i], f = spots[i][2];
        $id('ficha').innerHTML = `${f ? `<img src="${base}assets/front/${f}-sm.webp" alt="">` : ''}<div><h3>${name}</h3><p>${text}</p><small>${T.scale}</small></div>`;
        [...pins.children].forEach((g, j) => { g.classList.toggle('on', i === j); g.setAttribute('aria-pressed', i === j); });
    };
    [...pins.children].forEach((g, i) => {
        g.addEventListener('click', () => place(i));
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(i); } });
    });
    place(1);
    const small = window.matchMedia('(max-width: 820px)');
    const view = () => $id('mapa').setAttribute('viewBox', small.matches ? '570 210 720 700' : '70 0 1440 900');
    small.addEventListener('change', view);
    view();

    /* El día avanza con el scroll: atardecer y noche en "Duerme", sol naciente en "Amanece" */
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (n) => Math.min(1, Math.max(0, n));
    const sky = $('[data-cielo]'), dawn = $('.dia');
    if (!calm) {
        sky.classList.add('viva');
        // .bichos-b está fuera del cielo: siempre encendidas
        const step = () => {
            const vh = window.innerHeight, a = sky.getBoundingClientRect();
            const t = clamp((vh * .25 - a.top) / (a.height - vh * .75));
            const set = (k, v) => sky.style.setProperty(k, v.toFixed(3));
            const moon = clamp((t - .5) / .32);
            set('--ocaso', clamp((t - .05) / .25));
            set('--noche-op', clamp((t - .4) / .12));
            set('--estrellas', clamp((t - .52) / .2));
            set('--sol-y', 280 + clamp(t / .46) * 560);
            set('--luna-y', 1000 - (1 - (1 - moon) ** 2) * (window.innerWidth > 820 ? 750 : 560));
            sky.classList.toggle('oscuro', t > .43);
            [.6, .68, .76].forEach((m, i) => sky.classList.toggle(`v${i + 1}`, t > m));
            const b = dawn.getBoundingClientRect();
            dawn.style.setProperty('--alba', clamp((vh * .95 - b.top) / (vh * .95)).toFixed(3));
        };
        window.addEventListener('scroll', step, { passive: true });
        window.addEventListener('resize', step);
        step();
    }

    /* Luciérnagas */
    $$('[data-bichos]').forEach((box) => {
        const low = box.classList.contains('bichos-b') ? 5 : 48;
        for (let i = 0; i < box.dataset.bichos; i++) {
            const f = document.createElement('i');
            f.style.cssText = `scale:${(.6 + Math.random() * .8).toFixed(2)};left:${(2 + Math.random() * 94).toFixed(1)}%;top:${(low + Math.random() * (92 - low)).toFixed(1)}%;animation-duration:${(7 + Math.random() * 6).toFixed(1)}s,${(2.4 + Math.random() * 2.6).toFixed(1)}s;animation-delay:-${(Math.random() * 9).toFixed(1)}s`;
            box.append(f);
        }
    });

    /* El mono se columpia al tocarlo */
    $$('[data-mono]').forEach((m) => {
        const swing = () => { m.classList.remove('columpio'); void m.getBoundingClientRect(); m.classList.add('columpio'); };
        m.addEventListener('click', swing);
        m.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); swing(); } });
        m.addEventListener('animationend', (e) => { if (e.animationName === 'columpio') m.classList.remove('columpio'); });
    });

    /* Botón fijo en móvil: se oculta con portada, formulario o pie a la vista */
    const fixed = $('[data-sticky]'), seen = new Set();
    const io = new IntersectionObserver((es) => {
        es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
        fixed.classList.toggle('ver', !seen.size);
    });
    $$('.hero, .reserva, .pie').forEach((el) => io.observe(el));
})();
