var currentTimelineIndex = 0;
var lastTimelineTrigger = null;
var timelineData = [];

function normalizeTimelineIndex(index) {
    var total = timelineData.length;
    return ((index % total) + total) % total;
}

function isTimelineDrawerOpen() {
    var drawer = document.getElementById('timeline-drawer');
    return Boolean(drawer && drawer.classList.contains('open'));
}

function buildTimelinePills(items, className) {
    var html = "";
    for (var i = 0; i < items.length; i++) {
        html += '<span class="' + className + '">' + items[i] + '</span>';
    }
    return html;
}

function buildTimelineDescription(text) {
    var parts = text.split('\n');
    var html = '';
    for (var i = 0; i < parts.length; i++) {
        var paragraph = parts[i].trim();
        if (paragraph) {
            html += '<p>' + paragraph + '</p>';
        }
    }
    return html;
}

function buildTimelineInsights(insights) {
    var html = '';
    for (var i = 0; i < insights.length; i++) {
        html += '<article class="timeline-insight-card">';
        html += '  <span class="timeline-insight-label">' + insights[i].label + '</span>';
        html += '  <p>' + insights[i].text + '</p>';
        html += '</article>';
    }
    return html;
}

function buildTimelineEducation(item) {
    if (item.type !== 'academic' || !item.academics) return '';

    var html = '<section class="timeline-detail-block">';
    html += '  <span class="timeline-detail-label">Academic Foundations</span>';
    html += '  <div class="timeline-detail-edu">';

    for (var i = 0; i < item.academics.length; i++) {
        html += '      <article class="timeline-edu-card">';
        html += '          <div class="school">' + item.academics[i].school + '</div>';
        html += '          <div class="degree">' + item.academics[i].degree + '</div>';
        html += '      </article>';
    }

    html += '  </div>';
    html += '</section>';
    return html;
}

function buildTimelineNav(index) {
    var prevIndex = normalizeTimelineIndex(index - 1);
    var nextIndex = normalizeTimelineIndex(index + 1);
    var html = '<div class="timeline-modal-nav">';
    html += '  <button class="timeline-nav-btn link-hover" type="button" data-target-index="' + prevIndex + '">';
    html += '      <span class="timeline-nav-direction">Previous Chapter</span>';
    html += '      <span class="timeline-nav-title">' + timelineData[prevIndex].title + ' / ' + timelineData[prevIndex].role + '</span>';
    html += '  </button>';
    html += '  <div class="timeline-detail-position">Chapter ' + String(index + 1).padStart(2, '0') + ' / ' + String(timelineData.length).padStart(2, '0') + '</div>';
    html += '  <button class="timeline-nav-btn link-hover" type="button" data-target-index="' + nextIndex + '">';
    html += '      <span class="timeline-nav-direction">Next Chapter</span>';
    html += '      <span class="timeline-nav-title">' + timelineData[nextIndex].title + ' / ' + timelineData[nextIndex].role + '</span>';
    html += '  </button>';
    html += '</div>';
    return html;
}

function buildTimelineModal(item, index) {
    var html = '<div class="timeline-modal-layout">';
    html += '  <section class="timeline-modal-copy">';
    html += '      <div class="timeline-modal-meta">// ' + item.year + ' / ' + item.role + '</div>';
    html += '      <h3 class="timeline-modal-title" id="timeline-modal-title">' + item.title + '</h3>';
    html += '      <p class="timeline-modal-headline">' + item.headline + '</p>';
    html += '      <div class="timeline-detail-body">' + buildTimelineDescription(item.description) + '</div>';
    html += '      <div class="timeline-detail-insights">' + buildTimelineInsights(item.insights) + '</div>';
    html += buildTimelineEducation(item);
    html += buildTimelineNav(index);
    html += '  </section>';
    html += '  <aside class="timeline-modal-aside">';
    html += '      <div class="timeline-modal-image-wrap">';
    html += '          <img src="' + item.image + '" alt="' + item.title + ' image" class="timeline-modal-image" />';
    html += '      </div>';
    html += '      <section class="timeline-detail-block">';
    html += '          <span class="timeline-detail-label">Signals</span>';
    html += '          <div class="timeline-detail-chip-group">' + buildTimelinePills(item.tags, 'timeline-tag-pill') + '</div>';
    html += '      </section>';
    html += '      <section class="timeline-detail-callout">';
    html += '          <span class="timeline-detail-label">Carry Forward</span>';
    html += '          <p>' + item.carry + '</p>';
    html += '      </section>';
    html += '  </aside>';
    html += '</div>';
    return html;
}

// ==========================================
// BUILD TIMELINE CARDS
// ==========================================
function buildStaircase() {
    var container = document.getElementById('staircase-content');
    if (!container) return;

    var html = '';
    for (var i = 0; i < timelineData.length; i++) {
        var item = timelineData[i];
        var num = String(i + 1).padStart(2, '0');
        html += '<button class="timeline-card link-hover" type="button" data-idx="' + i + '" aria-label="Open ' + item.title + ' chapter" aria-pressed="false">';
        html += '  <span class="timeline-card-node" aria-hidden="true"></span>';
        html += '  <span class="timeline-card-stem" aria-hidden="true"></span>';
        html += '  <div class="timeline-card-chronology">';
        html += '      <span class="timeline-card-index">[' + num + ']</span>';
        html += '      <span class="timeline-card-year">' + item.year + '</span>';
        html += '      <span class="timeline-card-dot" aria-hidden="true"></span>';
        html += '      <span class="timeline-card-role">' + item.role + '</span>';
        html += '  </div>';
        html += '  <h3 class="timeline-card-title">' + item.title + '</h3>';
        html += '  <p class="timeline-card-kicker">' + item.headline + '</p>';
        html += '  <div class="timeline-card-footer">';
        html += '      <div class="staircase-tag-strip">' + buildTimelinePills(item.tags, 'timeline-inline-pill') + '</div>';
        html += '      <span class="timeline-card-cta">View Story</span>';
        html += '  </div>';
        html += '</button>';
    }

    container.innerHTML = html;
}

// ==========================================
// MODAL CONTENT
// ==========================================
function updateActiveTimelineCards() {
    var cards = document.querySelectorAll('.timeline-card');
    var drawerOpen = isTimelineDrawerOpen();
    for (var i = 0; i < cards.length; i++) {
        var isActive = drawerOpen && i === currentTimelineIndex;
        cards[i].classList.toggle('is-active', isActive);
        cards[i].setAttribute('aria-pressed', isActive ? 'true' : 'false');
        var cta = cards[i].querySelector('.timeline-card-cta');
        if (cta) cta.textContent = isActive ? 'Reading Now' : 'View Story';
    }
}

function renderTimelineModal(index) {
    currentTimelineIndex = normalizeTimelineIndex(index);
    var modalContent = document.getElementById('timeline-modal-content');
    if (!modalContent) return;

    modalContent.innerHTML = buildTimelineModal(timelineData[currentTimelineIndex], currentTimelineIndex);
    updateActiveTimelineCards();
}

function attachTimelineInteractions() {
    var container = document.getElementById('staircase-content');
    var modalContent = document.getElementById('timeline-modal-content');
    if (!container || !modalContent) return;

    container.addEventListener('click', function(e) {
        var card = e.target.closest('.timeline-card');
        if (!card) return;
        openTimelineDrawer(parseInt(card.getAttribute('data-idx'), 10));
    });

    modalContent.addEventListener('click', function(e) {
        var navButton = e.target.closest('[data-target-index]');
        if (!navButton) return;
        e.preventDefault();
        openTimelineDrawer(parseInt(navButton.getAttribute('data-target-index'), 10), false);
    });
}

// ==========================================
// OPEN / CLOSE MODAL
// ==========================================
function openTimelineDrawer(index, shouldScroll) {
    var drawer = document.getElementById('timeline-drawer');
    var backdrop = document.getElementById('timeline-drawer-backdrop');
    var closeButton = document.getElementById('timeline-close-drawer');

    if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('timeline-card')) {
        lastTimelineTrigger = document.activeElement;
    }

    renderTimelineModal(index);

    if (drawer) {
        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
    }

    if (backdrop) backdrop.classList.add('open');

    if (typeof window.syncOverlayDrawerState === 'function') {
        window.syncOverlayDrawerState();
    } else {
        document.body.classList.add('drawer-open');
        if (typeof lenis !== 'undefined') lenis.stop();
    }

    var modalContent = document.getElementById('timeline-modal-content');
    if (modalContent) {
        modalContent.scrollTop = 0;
    }

    updateActiveTimelineCards();

    if (closeButton) {
        closeButton.focus({ preventScroll: true });
    }
}

function closeTimelineDrawer() {
    var drawer = document.getElementById('timeline-drawer');
    var backdrop = document.getElementById('timeline-drawer-backdrop');

    if (drawer) {
        drawer.classList.remove('open');
        drawer.setAttribute('aria-hidden', 'true');
    }

    if (backdrop) backdrop.classList.remove('open');

    if (typeof window.syncOverlayDrawerState === 'function') {
        window.syncOverlayDrawerState();
    } else {
        document.body.classList.remove('drawer-open');
        if (typeof lenis !== 'undefined') lenis.start();
    }

    updateActiveTimelineCards();

    if (lastTimelineTrigger && typeof lastTimelineTrigger.focus === 'function') {
        lastTimelineTrigger.focus({ preventScroll: true });
    }
}

function initTimeline(data) {
    timelineData = data || [];
    currentTimelineIndex = 0;
    buildStaircase();
    attachTimelineInteractions();
    renderTimelineModal(currentTimelineIndex);

    var closeButton = document.getElementById('timeline-close-drawer');
    var backdrop = document.getElementById('timeline-drawer-backdrop');
    var drawer = document.getElementById('timeline-drawer');

    if (closeButton) {
        closeButton.addEventListener('click', closeTimelineDrawer);
    }

    if (backdrop) {
        backdrop.addEventListener('click', closeTimelineDrawer);
    }

    if (drawer) {
        drawer.addEventListener('click', function(e) {
            var shell = drawer.querySelector('.timeline-modal-shell');
            if (shell && !shell.contains(e.target)) {
                closeTimelineDrawer();
            }
        });
    }

    document.addEventListener('keydown', function(e) {
        var drawer = document.getElementById('timeline-drawer');
        var isOpen = drawer && drawer.classList.contains('open');

        if (e.key === 'Escape' && isOpen) {
            closeTimelineDrawer();
        }

        if (!isOpen) return;

        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            openTimelineDrawer(currentTimelineIndex - 1, false);
        }

        if (e.key === 'ArrowRight') {
            e.preventDefault();
            openTimelineDrawer(currentTimelineIndex + 1, false);
        }
    });

    gsap.utils.toArray(".timeline-card").forEach((row) => {
        gsap.fromTo(row,
            { opacity: 0, y: 50 },
            {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: "power2.out",
                scrollTrigger: {
                    trigger: row,
                    start: "top 85%",
                    end: "bottom 20%",
                    toggleActions: "play none none reverse",
                }
            }
        );
    });

    gsap.utils.toArray(".timeline-header-kicker, .timeline-section-header h2, .timeline-section-header p, .timeline-header-card").forEach((item, index) => {
        gsap.from(item, {
            opacity: 0,
            y: 28,
            duration: 0.85,
            delay: index * 0.08,
            ease: "power2.out",
            scrollTrigger: {
                trigger: ".timeline-section-header",
                start: "top 80%",
                toggleActions: "play none none reverse",
            }
        });
    });
}
