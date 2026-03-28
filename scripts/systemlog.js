// ==========================================
// SYSTEM LOG — data bridge
// ==========================================

function renderSystemLogEntries(entries) {
    const drawer = document.getElementById('dev-log-drawer');
    if (!drawer) return;

    const entriesHTML = entries.map((entry, index) => {
        const contentHTML = entry.content
            ? entry.content.map(p => `<p>${p}</p>`).join('<br>')
            : '';

        let mediaHTML = '';
        if (entry.media) {
            if (entry.media.type === 'youtube') {
                mediaHTML = `
                <div class="log-media">
                    <iframe src="${entry.media.src}" title="${entry.media.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
                </div>`;
            } else if (entry.media.type === 'image') {
                mediaHTML = `
                <div class="log-media">
                    <img src="${entry.media.src}" alt="${entry.media.alt || ''}" style="width:100%;height:200px;object-fit:cover;display:block;">
                </div>`;
            } else if (entry.media.type === 'placeholder') {
                mediaHTML = `
                <div class="log-media">
                    <div style="background:#111; height:200px; display:flex; align-items:center; justify-content:center; color:#555; font-family: 'DM Mono', monospace;">${entry.media.text}</div>
                </div>`;
            }
        }

        const linkHTML = entry.link
            ? `<a href="${entry.link.href}" target="_blank" class="log-link">${entry.link.label}</a>`
            : '';

        return `
        <article class="log-entry" data-log-index="${index}">
            <div class="log-meta">
                > Entry: <span>${entry.date}</span> | Mood: <span>${entry.mood}</span>
            </div>
            <h3 class="log-title">${entry.title}</h3>
            ${mediaHTML}
            <div class="log-content">${contentHTML}</div>
            ${linkHTML}
        </article>`;
    }).join('\n');

    // Insert entries after the typewriter div, before the closing tag
    const typewriterEl = drawer.querySelector('#typewriter-text');
    if (typewriterEl) {
        typewriterEl.insertAdjacentHTML('afterend', entriesHTML);
    }
}

// ==========================================
// SYSTEM LOG RAIL
// ==========================================

function initSystemLogRail(entries) {
    const railSection = document.getElementById('system-log-feed');
    const railTrack = document.getElementById('system-log-rail-track');
    const devLogDrawer = document.getElementById('dev-log-drawer');
    if (!railSection || !railTrack || !devLogDrawer || !entries.length) return;

    const ring = document.getElementById('cursorRing');

    function extractYouTubeId(urlString) {
        if (!urlString) return null;
        try {
            const url = new URL(urlString, window.location.href);
            if (url.hostname.includes('youtu.be')) {
                return url.pathname.split('/').filter(Boolean)[0] || null;
            }
            if (url.searchParams.get('v')) return url.searchParams.get('v');
            const embedMatch = url.pathname.match(/\/embed\/([^/?]+)/);
            if (embedMatch) return embedMatch[1];
        } catch (error) {
            const rawMatch = urlString.match(/(?:embed\/|v=|youtu\.be\/)([^?&"'/]+)/);
            if (rawMatch) return rawMatch[1];
        }
        return null;
    }

    function buildMediaMarkup(entry) {
        if (!entry.media) return '';
        if (entry.media.type === 'youtube') {
            const youtubeId = extractYouTubeId(entry.media.src);
            if (youtubeId) {
                const thumbnailUrl = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
                return `
                    <div class="system-log-rail-card-media">
                        <div class="system-log-rail-card-media-thumb">
                            <img src="${thumbnailUrl}" alt="${entry.media.title}">
                            <div class="system-log-rail-card-media-overlay">
                                <span class="system-log-rail-card-media-youtube">
                                    <span class="system-log-rail-card-play"></span>
                                    YouTube
                                </span>
                                <span class="system-log-rail-card-media-youtube">Podcast</span>
                            </div>
                        </div>
                    </div>`;
            }
            return `
                <div class="system-log-rail-card-media system-log-rail-card-media-placeholder">
                    <span>[ Media Archive ]</span>
                    <strong>${entry.media.title}</strong>
                </div>`;
        }
        if (entry.media.type === 'image') {
            return `
                <div class="system-log-rail-card-media">
                    <img src="${entry.media.src}" alt="${entry.media.alt || ''}" style="width:100%;height:100%;object-fit:cover;display:block;">
                </div>`;
        }
        if (entry.media.type === 'placeholder') {
            return `
                <div class="system-log-rail-card-media system-log-rail-card-media-placeholder">
                    <span>${entry.media.text}</span>
                </div>`;
        }
        return '';
    }

    function buildCard(entry, index) {
        const metaHtml = `> Entry: <span>${entry.date}</span> | Mood: <span>${entry.mood}</span>`;
        const contentHtml = entry.content ? entry.content.map(p => `<p>${p}</p>`).join('') : '';
        const linkHtml = entry.link
            ? `<a href="${entry.link.href}" target="_blank" rel="noreferrer" class="system-log-rail-card-link">${entry.link.label}</a>`
            : '';

        const card = document.createElement('article');
        card.className = 'system-log-rail-card';
        card.dataset.logIndex = index;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Open system log entry for ${entry.title}`);
        card.innerHTML = `
            <div class="system-log-rail-card-meta">${metaHtml}</div>
            <h3 class="system-log-rail-card-heading">${entry.title}</h3>
            ${buildMediaMarkup(entry)}
            <div class="system-log-rail-card-content">${contentHtml}</div>
            <div class="system-log-rail-card-actions">
                <span class="system-log-rail-card-open">Open full entry</span>
                ${linkHtml}
            </div>
        `;

        const externalLink = card.querySelector('.system-log-rail-card-link');
        if (externalLink) {
            externalLink.addEventListener('click', (event) => event.stopPropagation());
        }

        if (ring) {
            card.addEventListener('mouseenter', () => ring.classList.add('is-link'));
            card.addEventListener('mouseleave', () => ring.classList.remove('is-link'));
        }
        card.addEventListener('click', (event) => {
            event.stopPropagation();
            openDevLogDrawer(index);
        });
        card.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openDevLogDrawer(index);
            }
        });

        return card;
    }

    function buildCycle() {
        const cycle = document.createElement('div');
        cycle.className = 'system-log-rail-cycle';
        entries.forEach((entry, index) => cycle.appendChild(buildCard(entry, index)));
        return cycle;
    }

    railTrack.innerHTML = '';
    const primaryCycle = buildCycle();
    const secondaryCycle = buildCycle();
    railTrack.append(primaryCycle, secondaryCycle);

    let cycleWidth = 0;
    let offset = 0;
    let velocityBoost = 0;

    function measureRail() {
        cycleWidth = primaryCycle.getBoundingClientRect().width;
        railTrack.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
    }

    function animateRail() {
        if (!cycleWidth) measureRail();
        const speed = 0.38 + Math.max(0, velocityBoost);
        offset += speed;
        if (offset >= cycleWidth) offset -= cycleWidth;
        railTrack.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
        velocityBoost *= 0.94;
        requestAnimationFrame(animateRail);
    }

    railSection.addEventListener('wheel', (event) => {
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && Math.abs(event.deltaX) > 2) {
            event.preventDefault();
            velocityBoost = Math.min(6, velocityBoost + Math.abs(event.deltaX) * 0.02);
        }
    }, { passive: false });

    window.addEventListener('resize', measureRail);
    requestAnimationFrame(() => {
        measureRail();
        animateRail();
    });
}

// ==========================================
// INIT — called after JSON is loaded
// ==========================================

function initSystemLog(data) {
    renderSystemLogEntries(data);
    initSystemLogRail(data);
}
