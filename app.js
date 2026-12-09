/* ==========================================================================
   VISUAL THEME MANAGEMENT: DARK / LIGHT / SYSTEM DEFAULT
   ========================================================================== */
const THEME_STORAGE_KEY = 'lanz_hub_theme_pref';
const systemDarkMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function resolveTheme(pref) {
    if (pref === 'system') {
        return (systemDarkMedia && systemDarkMedia.matches) ? 'dark' : 'light';
    }
    return pref === 'light' ? 'light' : 'dark';
}

function updateThemeButtonsUI(pref, resolved) {
    document.querySelectorAll('.theme-btn').forEach(btn => {
        const mode = btn.getAttribute('data-theme-btn');
        const isActive = mode === pref;
        if (isActive) {
            if (resolved === 'light') {
                btn.className = 'theme-btn px-2 sm:px-2.5 py-1 rounded-lg flex items-center gap-1 transition bg-gradient-to-r from-sky-500/25 via-purple-500/20 to-rose-500/25 text-slate-900 border border-sky-500/70 font-bold shadow-sm';
            } else {
                btn.className = 'theme-btn px-2 sm:px-2.5 py-1 rounded-lg flex items-center gap-1 transition bg-gradient-to-r from-cyan-500/25 via-purple-500/25 to-pink-500/25 text-white border border-cyan-400/60 font-bold shadow-sm';
            }
        } else {
            btn.className = 'theme-btn px-2 sm:px-2.5 py-1 rounded-lg flex items-center gap-1 transition hud-text-muted text-slate-400 hover:text-cyan-500 border border-transparent';
        }
    });
}

function applyTheme(pref, announce = false) {
    const resolved = resolveTheme(pref);
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-pref', pref);
    localStorage.setItem(THEME_STORAGE_KEY, pref);
    updateThemeButtonsUI(pref, resolved);

    if (announce) {
        const labels = {
            dark: 'Dark Theme enabled',
            light: 'Light Cyber-Contrast Theme enabled',
            system: `System Theme (${resolved === 'dark' ? 'Dark' : 'Light'})`
        };
        showToast(labels[pref] || 'Theme updated');
    }
}

function setThemePreference(pref) {
    applyTheme(pref, true);
}

if (systemDarkMedia) {
    const onSystemThemeChange = () => {
        const currentPref = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
        if (currentPref === 'system') {
            applyTheme('system', false);
        }
    };
    if (systemDarkMedia.addEventListener) {
        systemDarkMedia.addEventListener('change', onSystemThemeChange);
    } else if (systemDarkMedia.addListener) {
        systemDarkMedia.addListener(onSystemThemeChange);
    }
}

/* ==========================================================================
   0. PERMANENT NEON SCROLLBAR CONTROLLER (MOUSE + TOUCH + AUTO-SYNC)
   ========================================================================== */
(function initPermanentNeonScrollbar() {
    const rail = document.getElementById('neon-scroll-rail');
    const thumb = document.getElementById('neon-scroll-thumb');
    let isDragging = false;
    let dragStartY = 0;
    let dragStartScrollTop = 0;

    function updateThumb() {
        const docEl = document.documentElement;
        const scrollTop = window.scrollY || docEl.scrollTop || 0;
        const scrollHeight = Math.max(docEl.scrollHeight, document.body.scrollHeight);
        const clientHeight = window.innerHeight || docEl.clientHeight;
        const railHeight = rail.clientHeight;

        const maxScroll = Math.max(0, scrollHeight - clientHeight);
        const ratio = clientHeight / Math.max(scrollHeight, 1);
        const thumbHeight = Math.min(railHeight, Math.max(44, Math.round(railHeight * ratio)));
        const maxThumbTravel = Math.max(0, railHeight - thumbHeight);
        const scrollProgress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
        const thumbTop = scrollProgress * maxThumbTravel;

        thumb.style.height = `${thumbHeight}px`;
        thumb.style.transform = `translateY(${thumbTop}px)`;
        rail.setAttribute('aria-valuenow', Math.round(scrollProgress * 100));
    }

    function scrollToRailPosition(clientY) {
        const rect = rail.getBoundingClientRect();
        const thumbHeight = thumb.offsetHeight;
        const maxThumbTravel = Math.max(1, rect.height - thumbHeight);
        const clickOffset = clientY - rect.top - thumbHeight / 2;
        const progress = Math.min(1, Math.max(0, clickOffset / maxThumbTravel));

        const docEl = document.documentElement;
        const maxScroll = Math.max(0, Math.max(docEl.scrollHeight, document.body.scrollHeight) - window.innerHeight);
        window.scrollTo({
            top: progress * maxScroll,
            behavior: 'smooth'
        });
    }

    rail.addEventListener('pointerdown', (e) => {
        if (e.target === thumb) {
            isDragging = true;
            dragStartY = e.clientY;
            dragStartScrollTop = window.scrollY || document.documentElement.scrollTop || 0;
            rail.classList.add('dragging');
            thumb.setPointerCapture(e.pointerId);
        } else {
            scrollToRailPosition(e.clientY);
        }
    });

    thumb.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const railHeight = rail.clientHeight;
        const thumbHeight = thumb.offsetHeight;
        const maxThumbTravel = Math.max(1, railHeight - thumbHeight);
        const deltaY = e.clientY - dragStartY;

        const docEl = document.documentElement;
        const maxScroll = Math.max(0, Math.max(docEl.scrollHeight, document.body.scrollHeight) - window.innerHeight);
        const scrollDelta = (deltaY / maxThumbTravel) * maxScroll;

        window.scrollTo(0, dragStartScrollTop + scrollDelta);
    });

    function stopDragging(e) {
        if (!isDragging) return;
        isDragging = false;
        rail.classList.remove('dragging');
        if (e && e.pointerId !== undefined && thumb.hasPointerCapture(e.pointerId)) {
            thumb.releasePointerCapture(e.pointerId);
        }
    }

    thumb.addEventListener('pointerup', stopDragging);
    thumb.addEventListener('pointercancel', stopDragging);

    window.addEventListener('scroll', updateThumb, { passive: true });
    window.addEventListener('resize', updateThumb, { passive: true });

    if (window.ResizeObserver) {
        const ro = new ResizeObserver(updateThumb);
        ro.observe(document.body);
    }

    window._syncNeonScrollbar = updateThumb;
    updateThumb();
})();

/* ==========================================================================
   1. INTERACTIVE QUANTUM MESH CANVAS (ADAPTIVE DARK / LIGHT PALETTE)
   ========================================================================== */
(function initQuantumCanvas() {
    const canvas = document.getElementById('quantumCanvas');
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let particles = [];
    let ripples = [];
    const darkColors = ['#00F5D4', '#3B82F6', '#9B5DE5', '#FF2A5F', '#FF1E56'];
    const lightColors = ['#0284c7', '#2563eb', '#7c3aed', '#e11d48', '#db2777'];
    const pointer = { x: -9999, y: -9999, active: false };

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        buildParticles();
    }

    function buildParticles() {
        particles = [];
        const total = Math.min(60, Math.max(24, Math.floor((width * height) / 21000)));
        for (let i = 0; i < total; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.45,
                vy: (Math.random() - 0.5) * 0.45,
                size: 1.6 + Math.random() * 1.8,
                colorIdx: i % 5
            });
        }
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
    });
    window.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) {
            pointer.x = e.touches[0].clientX;
            pointer.y = e.touches[0].clientY;
            pointer.active = true;
            ripples.push({
                x: pointer.x,
                y: pointer.y,
                radius: 6,
                alpha: 0.6,
                colorIdx: Math.floor(Math.random() * 5)
            });
        }
    }, { passive: true });
    window.addEventListener('click', (e) => {
        ripples.push({
            x: e.clientX,
            y: e.clientY,
            radius: 6,
            alpha: 0.55,
            colorIdx: Math.floor(Math.random() * 5)
        });
    });

    resize();

    function render() {
        ctx.clearRect(0, 0, width, height);
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const palette = isLight ? lightColors : darkColors;
        const lineAlphaFactor = isLight ? 0.36 : 0.24;
        const dotAlpha = isLight ? 0.92 : 0.78;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const pColor = palette[p.colorIdx];
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0 || p.x > width) p.vx *= -1;
            if (p.y < 0 || p.y > height) p.vy *= -1;

            if (pointer.active) {
                const dx = pointer.x - p.x;
                const dy = pointer.y - p.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 150 && dist > 1) {
                    p.x -= (dx / dist) * 0.35;
                    p.y -= (dy / dist) * 0.35;
                }
            }

            for (let j = i + 1; j < particles.length; j++) {
                const q = particles[j];
                const dist = Math.hypot(p.x - q.x, p.y - q.y);
                if (dist < 135) {
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(q.x, q.y);
                    ctx.strokeStyle = pColor;
                    ctx.globalAlpha = (1 - dist / 135) * lineAlphaFactor;
                    ctx.lineWidth = isLight ? 1.05 : 0.9;
                    ctx.stroke();
                }
            }

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = pColor;
            ctx.globalAlpha = dotAlpha;
            ctx.fill();
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.radius += 2.6;
            rp.alpha -= 0.012;
            if (rp.alpha <= 0) {
                ripples.splice(i, 1);
                continue;
            }
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
            ctx.strokeStyle = palette[rp.colorIdx];
            ctx.globalAlpha = rp.alpha;
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }

        ctx.globalAlpha = 1;
        requestAnimationFrame(render);
    }
    render();
})();

/* ==========================================================================
   2. ALL 10 OFFICIAL LINKS IN EXACT SPECIFIED ORDER (ENGLISH ONLY)
   ========================================================================== */
const neuralLinks = [
    {
        id: 'web',
        title: 'Portfolio & CertVault',
        badge: 'OFFICIAL WEB',
        categories: ['pro'],
        featured: true,
        subtitle: 'alancopilot.github.io/MyProfileWebProfessional-AlanCastroCarpio',
        url: 'https://alancopilot.github.io/MyProfileWebProfessional-AlanCastroCarpio/',
        copyText: 'https://alancopilot.github.io/MyProfileWebProfessional-AlanCastroCarpio/',
        copyMessage: 'Official Website URL copied',
        hoverBorder: 'hover:border-cyan-400',
        iconStyle: 'icon-web bg-cyan-500/20 text-cyan-400 border-cyan-400/40',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`
    },
    {
        id: 'whatsapp',
        title: 'WhatsApp',
        badge: 'DIRECT',
        categories: ['pro', 'direct'],
        featured: false,
        subtitle: '56 4002 8880',
        url: 'https://wa.me/525640028880?text=Hi%20Alan%2C%20I%20checked%20your%20profile%20and%20would%20like%20to%20get%20in%20touch.',
        copyText: '5640028880',
        copyMessage: 'WhatsApp number 56 4002 8880 copied',
        hoverBorder: 'hover:border-emerald-400/70 hover:shadow-[0_0_24px_rgba(16,185,129,0.22)]',
        iconStyle: 'icon-wa bg-emerald-500/15 text-emerald-400 border-emerald-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.459 3.473 1.332 4.986L2 22l5.184-1.359a9.923 9.923 0 0 0 4.847 1.26h.004c5.515 0 9.969-4.454 9.969-9.969A9.93 9.93 0 0 0 19.08 4.92 9.903 9.903 0 0 0 12.031 2zm5.815 14.236c-.246.691-1.434 1.322-1.992 1.404-.51.076-1.156.108-1.865-.117-.43-.137-.982-.32-1.69-.626-2.974-1.284-4.916-4.277-5.064-4.474-.148-.197-1.209-1.609-1.209-3.069 0-1.46.765-2.178 1.037-2.474.272-.296.593-.37.791-.37.197 0 .395.002.568.01.182.009.426-.069.667.509.247.593.84 2.049.914 2.197.074.148.123.321.025.518-.099.198-.148.321-.296.494-.149.173-.312.386-.445.518-.148.148-.303.309-.13.605.173.296.768 1.267 1.649 2.052 1.133 1.01 2.088 1.323 2.384 1.471.296.148.469.124.642-.074.173-.197.741-.864.938-1.16.198-.296.395-.247.667-.148.272.099 1.728.815 2.025.963.296.148.494.222.568.346.074.123.074.716-.173 1.407z"/></svg>`
    },
    {
        id: 'instagram',
        title: 'Instagram',
        badge: null,
        categories: ['social'],
        featured: false,
        subtitle: '@carpio_lanz',
        url: 'https://www.instagram.com/carpio_lanz/',
        copyText: '@carpio_lanz',
        copyMessage: 'Instagram handle @carpio_lanz copied',
        hoverBorder: 'hover:border-pink-500/70 hover:shadow-[0_0_24px_rgba(255,42,95,0.22)]',
        iconStyle: 'icon-ig bg-pink-500/15 text-pink-400 border-pink-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`
    },
    {
        id: 'linkedin',
        title: 'LinkedIn',
        badge: 'PRO PROFILE',
        categories: ['pro'],
        featured: false,
        subtitle: 'Alan Castro Carpio',
        url: 'https://www.linkedin.com/in/alan-castro-carpio-15a11a27b',
        copyText: 'https://www.linkedin.com/in/alan-castro-carpio-15a11a27b',
        copyMessage: 'LinkedIn profile link copied',
        hoverBorder: 'hover:border-blue-400/70 hover:shadow-[0_0_24px_rgba(59,130,246,0.22)]',
        iconStyle: 'icon-li bg-blue-500/15 text-blue-400 border-blue-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`
    },
    {
        id: 'x',
        title: 'X (Twitter)',
        badge: null,
        categories: ['social'],
        featured: false,
        subtitle: '@Carpio_LanZ1604',
        url: 'https://x.com/Carpio_LanZ1604',
        copyText: '@Carpio_LanZ1604',
        copyMessage: 'X handle @Carpio_LanZ1604 copied',
        hoverBorder: 'hover:border-cyan-400/70 hover:shadow-[0_0_24px_rgba(0,245,212,0.18)]',
        iconStyle: 'x-icon-box bg-slate-500/20 text-white border-white/25',
        iconSvg: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`
    },
    {
        id: 'tiktok',
        title: 'TikTok',
        badge: null,
        categories: ['social'],
        featured: false,
        subtitle: '@lanz1604',
        url: 'https://www.tiktok.com/@lanz1604',
        copyText: '@lanz1604',
        copyMessage: 'TikTok handle @lanz1604 copied',
        hoverBorder: 'hover:border-rose-500/70 hover:shadow-[0_0_24px_rgba(255,42,95,0.22)]',
        iconStyle: 'icon-tt bg-rose-500/15 text-rose-400 border-rose-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`
    },
    {
        id: 'discord',
        title: 'Discord',
        badge: 'COPY ID',
        categories: ['social', 'direct'],
        featured: false,
        isDiscord: true,
        subtitle: 'lanz_1604',
        url: 'https://discord.com/app',
        copyText: 'lanz_1604',
        copyMessage: 'Discord username copied: lanz_1604',
        hoverBorder: 'hover:border-purple-400/70 hover:shadow-[0_0_24px_rgba(155,93,229,0.24)]',
        iconStyle: 'icon-dc bg-purple-500/15 text-purple-400 border-purple-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>`
    },
    {
        id: 'youtube',
        title: 'YouTube',
        badge: null,
        categories: ['social'],
        featured: false,
        subtitle: '@lanz9691',
        url: 'https://www.youtube.com/@lanz9691',
        copyText: '@lanz9691',
        copyMessage: 'YouTube channel @lanz9691 copied',
        hoverBorder: 'hover:border-red-500/70 hover:shadow-[0_0_24px_rgba(239,68,68,0.24)]',
        iconStyle: 'icon-yt bg-red-500/15 text-red-400 border-red-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>`
    },
    {
        id: 'facebook',
        title: 'Facebook',
        badge: null,
        categories: ['social'],
        featured: false,
        subtitle: 'Carpio Lanz',
        url: 'https://www.facebook.com/search/top?q=Carpio%20Lanz',
        copyText: 'Carpio Lanz',
        copyMessage: 'Facebook profile "Carpio Lanz" copied',
        hoverBorder: 'hover:border-blue-500/70 hover:shadow-[0_0_24px_rgba(59,130,246,0.22)]',
        iconStyle: 'icon-fb bg-blue-600/20 text-blue-400 border-blue-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>`
    },
    {
        id: 'email',
        title: 'Email Address',
        badge: 'GMAIL',
        categories: ['pro', 'direct'],
        featured: false,
        subtitle: 'alancarpio496@gmail.com',
        url: 'mailto:alancarpio496@gmail.com',
        copyText: 'alancarpio496@gmail.com',
        copyMessage: 'Email alancarpio496@gmail.com copied',
        hoverBorder: 'hover:border-rose-400/70 hover:shadow-[0_0_24px_rgba(255,42,95,0.22)]',
        iconStyle: 'icon-mail bg-rose-500/15 text-rose-400 border-rose-400/35',
        iconSvg: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`
    }
];

let activeFilter = 'all';

function setFilter(category) {
    activeFilter = category;
    document.querySelectorAll('.filter-pill').forEach(btn => {
        if (btn.dataset.filter === category) {
            btn.className = 'filter-pill px-2.5 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-500 border border-cyan-500/60 font-bold transition';
        } else {
            btn.className = 'filter-pill hud-btn px-2.5 py-1.5 rounded-xl bg-white/[0.04] text-slate-300 border border-white/10 hover:border-white/30 transition';
        }
    });
    renderLinks();
}

function renderLinks() {
    const grid = document.getElementById('linksGrid');
    const query = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();

    const filtered = neuralLinks.filter(item => {
        const matchesCat = activeFilter === 'all' || item.categories.includes(activeFilter);
        const matchesQuery = !query ||
            item.title.toLowerCase().includes(query) ||
            item.subtitle.toLowerCase().includes(query) ||
            (item.badge && item.badge.toLowerCase().includes(query));
        return matchesCat && matchesQuery;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="md:col-span-2 rounded-2xl p-8 bg-white/[0.02] border border-white/10 text-center space-y-1.5">
                <p class="text-sm font-semibold hud-text-main text-slate-200">No results for "${query}"</p>
                <p class="font-mono text-xs text-slate-400 hud-text-muted">Try another keyword or select "All (10)".</p>
            </div>
        `;
        if (window._syncNeonScrollbar) window._syncNeonScrollbar();
        return;
    }

    grid.innerHTML = filtered.map(item => {
        const wrapperClass = item.featured
            ? 'md:col-span-2 featured-card link-card rounded-2xl p-4 sm:p-4.5 flex items-center justify-between gap-3 group'
            : `link-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 group ${item.hoverBorder}`;

        const clickAttr = item.isDiscord
            ? `onclick="handleDiscordClick(event, '${item.url}')"`
            : '';

        return `
            <div class="${wrapperClass}" onmousemove="applyCardTilt(event, this)" onmouseleave="resetCardTilt(this)">
                <a href="${item.url}"
                   target="_blank"
                   rel="noopener noreferrer"
                   ${clickAttr}
                   class="flex items-center gap-3.5 flex-1 min-w-0">
                    <div class="w-11 h-11 rounded-xl border ${item.iconStyle} flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                        ${item.iconSvg}
                    </div>

                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2">
                            <span class="font-bold text-sm sm:text-[15px] hud-text-main text-white group-hover:text-cyan-500 transition truncate">
                                ${item.title}
                            </span>
                            ${item.badge ? `
                                <span class="hud-badge px-2 py-0.5 rounded-md font-mono text-[9px] font-bold tracking-wider bg-white/10 text-cyan-300 border border-cyan-400/30 shrink-0">
                                    ${item.badge}
                                </span>
                            ` : ''}
                        </div>
                        <p class="font-mono text-xs text-slate-400 hud-text-muted group-hover:text-cyan-500 transition truncate mt-0.5">
                            ${item.subtitle}
                        </p>
                    </div>
                </a>

                <div class="flex items-center gap-1.5 shrink-0">
                    <button onclick="copyValue('${item.copyText}', '${item.copyMessage}')"
                            class="hud-btn w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/15 border border-white/10 text-slate-400 hover:text-cyan-500 flex items-center justify-center transition"
                            title="Copy ${item.title}">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                    </button>

                    <a href="${item.url}"
                       target="_blank"
                       rel="noopener noreferrer"
                       ${clickAttr}
                       class="hud-btn w-8 h-8 rounded-lg bg-white/[0.04] group-hover:bg-cyan-500/20 border border-white/10 group-hover:border-cyan-400/40 text-slate-300 group-hover:text-cyan-500 flex items-center justify-center transition"
                       aria-label="Open ${item.title}">
                        <svg class="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>
                        </svg>
                    </a>
                </div>
            </div>
        `;
    }).join('');

    if (window._syncNeonScrollbar) {
        requestAnimationFrame(window._syncNeonScrollbar);
    }
}

/* ==========================================================================
   3. RADIAL SPOTLIGHT + 3D CARD TILT EFFECT
   ========================================================================== */
function applyCardTilt(e, card) {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);

    if (window.innerWidth >= 1024) {
        const rotX = ((y / rect.height) - 0.5) * -4;
        const rotY = ((x / rect.width) - 0.5) * 4;
        card.style.transform = `perspective(750px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-2px)`;
    }
}

function resetCardTilt(card) {
    card.style.transform = '';
}

/* ==========================================================================
   4. DISCORD, CLIPBOARD, SHARE & OFFLINE CANVAS QR GENERATOR
   ========================================================================== */
function handleDiscordClick(e, url) {
    e.preventDefault();
    copyValue('lanz_1604', 'Discord username copied: lanz_1604');
    setTimeout(() => {
        window.open(url, '_blank', 'noopener,noreferrer');
    }, 450);
}

function copyValue(text, toastMessage) {
    const tempInput = document.createElement('input');
    tempInput.value = text;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
    showToast(toastMessage);
}

function copyCurrentUrl() {
    copyValue(getActiveQrUrl(), 'URL copied to clipboard');
}

function copyCurrentQrUrl() {
    copyValue(getActiveQrUrl(), 'QR code URL copied');
}

function shareHub() {
    const url = getHubCanonicalUrl();
    if (navigator.share) {
        navigator.share({
            title: 'Alan Castro Carpio | LanZ — Neural Link Hub',
            text: 'Connect with Alan Castro Carpio | LanZ across all official networks and portfolio.',
            url: url
        }).catch(() => {});
    } else {
        copyCurrentUrl();
    }
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    document.getElementById('toastText').textContent = msg;
    toast.classList.remove('translate-y-24', 'opacity-0');
    clearTimeout(window._toastTimeout);
    window._toastTimeout = setTimeout(() => {
        toast.classList.add('translate-y-24', 'opacity-0');
    }, 3000);
}

/* ==========================================================================
   ISO/IEC 18004 STANDARD QR CODE GENERATOR (100% SCANNABLE)
   ========================================================================== */
let currentQrMode = 'hub';

function getHubCanonicalUrl() {
    return 'https://alancopilot.github.io/LinkHub-AlanCastroCarpio/';
}

function getActiveQrUrl() {
    return currentQrMode === 'portfolio'
        ? 'https://alancopilot.github.io/MyProfileWebProfessional-AlanCastroCarpio/'
        : 'https://alancopilot.github.io/LinkHub-AlanCastroCarpio/';
}

const InlineQrEncoder = (function () {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
        EXP[i] = x;
        LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    function gfMul(a, b) {
        return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];
    }

    function rsGeneratorPoly(ecLen) {
        let poly = new Uint8Array([1]);
        for (let i = 0; i < ecLen; i++) {
            const next = new Uint8Array(poly.length + 1);
            const factor = EXP[i];
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function rsComputeEc(data, ecLen) {
        const gen = rsGeneratorPoly(ecLen);
        const rem = new Uint8Array(ecLen);
        for (let i = 0; i < data.length; i++) {
            const coef = data[i] ^ rem[0];
            rem.copyWithin(0, 1);
            rem[ecLen - 1] = 0;
            if (coef !== 0) {
                for (let j = 0; j < ecLen; j++) {
                    rem[j] ^= gfMul(gen[j + 1], coef);
                }
            }
        }
        return rem;
    }

    const VERSIONS = [
        null,
        [1, 26, 7, 1, []],
        [2, 44, 10, 1, [6, 18]],
        [3, 70, 15, 1, [6, 22]],
        [4, 100, 20, 1, [6, 26]],
        [5, 134, 26, 1, [6, 30]],
        [6, 172, 18, 2, [6, 34]],
        [7, 196, 20, 2, [6, 22, 38]],
        [8, 242, 24, 2, [6, 24, 42]],
        [9, 292, 30, 2, [6, 26, 46]],
        [10, 346, 18, 4, [6, 28, 50]]
    ];

    function encode(text) {
        const bytes = new TextEncoder().encode(text);
        let cfg = null;
        for (let v = 1; v <= 10; v++) {
            const [, totalCw, ecCw, blocks] = VERSIONS[v];
            const dataCap = totalCw - ecCw * blocks;
            const headerBits = v <= 9 ? 12 : 20;
            if (Math.ceil((headerBits + bytes.length * 8) / 8) <= dataCap) {
                cfg = VERSIONS[v];
                break;
            }
        }
        if (!cfg) cfg = VERSIONS[10];
        const [ver, totalCw, ecCw, blocks, alignPos] = cfg;
        const dataCap = totalCw - ecCw * blocks;
        const size = ver * 4 + 17;

        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
        };
        pushBits(0b0100, 4);
        pushBits(bytes.length, ver <= 9 ? 8 : 16);
        for (const b of bytes) pushBits(b, 8);
        const maxBits = dataCap * 8;
        pushBits(0, Math.min(4, maxBits - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);
        const padBytes = [0xec, 0x11];
        let padIdx = 0;
        while (bits.length < maxBits) {
            pushBits(padBytes[padIdx % 2], 8);
            padIdx++;
        }

        const dataCw = new Uint8Array(dataCap);
        for (let i = 0; i < dataCap; i++) {
            let val = 0;
            for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
            dataCw[i] = val;
        }

        const shortBlocks = blocks - (dataCap % blocks);
        const shortLen = Math.floor(dataCap / blocks);
        const dataBlocks = [];
        const ecBlocks = [];
        let offset = 0;
        for (let b = 0; b < blocks; b++) {
            const len = shortLen + (b >= shortBlocks ? 1 : 0);
            const slice = dataCw.slice(offset, offset + len);
            offset += len;
            dataBlocks.push(slice);
            ecBlocks.push(rsComputeEc(slice, ecCw));
        }

        const finalCw = [];
        const maxDataLen = shortLen + (shortBlocks < blocks ? 1 : 0);
        for (let i = 0; i < maxDataLen; i++) {
            for (let b = 0; b < blocks; b++) {
                if (i < dataBlocks[b].length) finalCw.push(dataBlocks[b][i]);
            }
        }
        for (let i = 0; i < ecCw; i++) {
            for (let b = 0; b < blocks; b++) {
                finalCw.push(ecBlocks[b][i]);
            }
        }

        const modules = Array.from({ length: size }, () => Array(size).fill(false));
        const isFunc = Array.from({ length: size }, () => Array(size).fill(false));

        const setFunc = (r, c, dark) => {
            if (r >= 0 && r < size && c >= 0 && c < size) {
                modules[r][c] = dark;
                isFunc[r][c] = true;
            }
        };

        const drawFinder = (r0, c0) => {
            for (let r = -1; r <= 7; r++) {
                for (let c = -1; c <= 7; c++) {
                    const dark = r >= 0 && r <= 6 && c >= 0 && c <= 6 &&
                        (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
                    setFunc(r0 + r, c0 + c, dark);
                }
            }
        };

        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        for (let i = 0; i < alignPos.length; i++) {
            for (let j = 0; j < alignPos.length; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === alignPos.length - 1) || (i === alignPos.length - 1 && j === 0)) continue;
                const r0 = alignPos[i], c0 = alignPos[j];
                for (let r = -2; r <= 2; r++) {
                    for (let c = -2; c <= 2; c++) {
                        setFunc(r0 + r, c0 + c, Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0));
                    }
                }
            }
        }

        for (let i = 8; i < size - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }
        setFunc(size - 8, 8, true);

        for (let i = 0; i < 9; i++) {
            if (i !== 6) {
                setFunc(8, i, false);
                setFunc(i, 8, false);
            }
        }
        for (let i = 0; i < 8; i++) {
            setFunc(8, size - 1 - i, false);
            setFunc(size - 1 - i, 8, false);
        }
        if (ver >= 7) {
            for (let i = 0; i < 6; i++) {
                for (let j = 0; j < 3; j++) {
                    setFunc(size - 11 + j, i, false);
                    setFunc(i, size - 11 + j, false);
                }
            }
        }

        let bitIdx = 0;
        const totalBits = finalCw.length * 8;
        let upward = true;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let vert = 0; vert < size; vert++) {
                const r = upward ? (size - 1 - vert) : vert;
                for (let j = 0; j < 2; j++) {
                    const c = right - j;
                    if (!isFunc[r][c]) {
                        let dark = false;
                        if (bitIdx < totalBits) {
                            dark = ((finalCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
                            bitIdx++;
                        }
                        if ((r + c) % 2 === 0) dark = !dark;
                        modules[r][c] = dark;
                    }
                }
            }
            upward = !upward;
        }

        const fmtBits = 0x77c4;
        for (let i = 0; i <= 5; i++) setFunc(8, i, ((fmtBits >>> i) & 1) === 1);
        setFunc(8, 7, ((fmtBits >>> 6) & 1) === 1);
        setFunc(8, 8, ((fmtBits >>> 7) & 1) === 1);
        setFunc(7, 8, ((fmtBits >>> 8) & 1) === 1);
        for (let i = 9; i < 15; i++) setFunc(14 - i, 8, ((fmtBits >>> i) & 1) === 1);
        for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, ((fmtBits >>> i) & 1) === 1);
        for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, ((fmtBits >>> i) & 1) === 1);

        const VER_BITS = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };
        if (ver >= 7 && VER_BITS[ver]) {
            const vb = VER_BITS[ver];
            for (let i = 0; i < 18; i++) {
                const bit = ((vb >>> i) & 1) === 1;
                const a = Math.floor(i / 3), b = i % 3;
                setFunc(size - 11 + b, a, bit);
                setFunc(a, size - 11 + b, bit);
            }
        }

        return {
            getModuleCount: () => size,
            isDark: (r, c) => modules[r][c]
        };
    }

    return { encode };
})();

function drawScannableQrMatrix(canvas, text) {
    const ctx = canvas.getContext('2d');
    let qrModel = null;

    if (typeof window.qrcode === 'function') {
        try {
            const qr = window.qrcode(0, 'M');
            qr.addData(text);
            qr.make();
            qrModel = {
                getModuleCount: () => qr.getModuleCount(),
                isDark: (r, c) => qr.isDark(r, c)
            };
        } catch (e) {
            qrModel = null;
        }
    }

    if (!qrModel) {
        qrModel = InlineQrEncoder.encode(text);
    }

    const count = qrModel.getModuleCount();
    const quietModules = 3;
    const totalModules = count + quietModules * 2;
    const pixelSize = 220;
    const scale = Math.max(4, Math.floor(pixelSize / totalModules));
    const finalCanvasSize = totalModules * scale;

    canvas.width = finalCanvasSize;
    canvas.height = finalCanvasSize;
    canvas.style.width = '204px';
    canvas.style.height = '204px';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, finalCanvasSize, finalCanvasSize);

    ctx.fillStyle = '#070D19';
    for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
            if (qrModel.isDark(r, c)) {
                ctx.fillRect(
                    (c + quietModules) * scale,
                    (r + quietModules) * scale,
                    scale,
                    scale
                );
            }
        }
    }
}

function setQrTarget(mode) {
    currentQrMode = mode;
    const hubBtn = document.getElementById('qrModeHub');
    const portBtn = document.getElementById('qrModePortfolio');
    if (mode === 'hub') {
        hubBtn.className = 'py-1.5 px-2 rounded-lg bg-cyan-500/20 text-cyan-500 border border-cyan-500/60 font-bold transition';
        portBtn.className = 'py-1.5 px-2 rounded-lg hud-text-muted text-slate-300 hover:text-cyan-500 border border-transparent transition';
    } else {
        portBtn.className = 'py-1.5 px-2 rounded-lg bg-purple-500/20 text-purple-500 border border-purple-500/60 font-bold transition';
        hubBtn.className = 'py-1.5 px-2 rounded-lg hud-text-muted text-slate-300 hover:text-cyan-500 border border-transparent transition';
    }
    const targetUrl = getActiveQrUrl();
    document.getElementById('qrUrlText').textContent = targetUrl;
    drawScannableQrMatrix(document.getElementById('qrCanvas'), targetUrl);
}

function downloadQrPng() {
    const canvas = document.getElementById('qrCanvas');
    const link = document.createElement('a');
    link.download = currentQrMode === 'portfolio'
        ? 'QR-Portfolio-AlanCastroCarpio.png'
        : 'QR-LinkHub-AlanCastroCarpio.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('QR image downloaded as PNG');
}

function openQrModal() {
    setQrTarget(currentQrMode);
    const modal = document.getElementById('qrModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function closeQrModal() {
    const modal = document.getElementById('qrModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

document.getElementById('qrModal').addEventListener('click', (e) => {
    if (e.target.id === 'qrModal') closeQrModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeQrModal();
    }
});

window.addEventListener('DOMContentLoaded', () => {
    const savedPref = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    applyTheme(savedPref, false);
    renderLinks();
    if (window.lucide) {
        window.lucide.createIcons();
    }
    if (window._syncNeonScrollbar) {
        window._syncNeonScrollbar();
    }
});