let projectData = [];

const projectReaderState = {
  activeId: null,
  isOpen: false,
  isClosing: false,
  lastFocus: null,
  panelTween: null,
  overscrollDistance: 0,
  touchStartY: null,
  wheelReleaseTimer: null
};

const PROJECT_READER_CLOSE_PULL_THRESHOLD = 240;
const PROJECT_READER_MAX_PULL_DISTANCE = 360;
const PROJECT_READER_WHEEL_RELEASE_DELAY = 120;

function initProjects(data) {
  projectData = data || [];
  const editorialContainer = document.getElementById("editorial-container");
  const reader = document.getElementById("project-reader");

  if (!editorialContainer || !reader) {
    return;
  }

  if (reader.parentElement !== document.body) {
    document.body.appendChild(reader);
  }

  renderEditorialMagazine(editorialContainer);
  bindProjectTriggers();
  bindProjectReaderControls();
  initProjectsScroll(editorialContainer);
}

function renderEditorialMagazine(editorialContainer) {
  let editorialHTML = `
    <div class="ed-block intro-block">
      <span class="ed-intro-label ed-reveal">Reading Room</span>
      <p class="ed-intro-text ed-reveal">
        Each image opens into a full reading spread: part case study, part editor's note, part atmosphere board. Tap a cover and let it lift from the bottom like a printed issue sliding onto the table.
      </p>
    </div>
  `;

  editorialHTML += projectData
    .map((project, index) => {
      const isReversed = index % 2 !== 0;
      const fullTitle = `${project.title} ${project.strongTitle}`;

      const stackBlock = `
        <div class="ed-block stack-block" style="--stack-soft: ${project.color}18;">
          <div class="stack-item">
            <span class="ed-chapter-label ed-reveal">${project.reader.issue}</span>
            <div class="ed-chapter-num ed-reveal">${String(index + 1).padStart(2, "0")}</div>
          </div>
          <div class="stack-item stack-item--soft">
            <span class="ed-type ed-reveal">${project.type}</span>
            <p class="ed-desc ed-reveal">${project.subtitle}</p>
            <div class="ed-tag-row ed-reveal">
              ${project.tags.map((tag) => `<span class="ed-tag">${tag}</span>`).join("")}
            </div>
          </div>
          <div class="stack-item">
            <h2 class="ed-title ed-reveal">${project.title}<em>${project.strongTitle}</em></h2>
            <p class="ed-open-copy ed-reveal">Click the image to open the reading spread.</p>
          </div>
        </div>
      `;

      const imageBlock = `
        <div class="ed-block image-block">
          <button
            type="button"
            class="ed-project-trigger link-hover"
            data-project-id="${project.id}"
            aria-haspopup="dialog"
            aria-controls="project-reader"
            aria-label="Open reading spread for ${fullTitle}"
          >
            <div class="ed-image-frame" style="--project-tint: ${project.color};">
              <img src="${project.img}" class="ed-image-main ed-image-reveal" alt="${fullTitle}" loading="lazy">
              <div class="ed-image-overlay">
                <span class="ed-open-hint">${project.reader.issue}</span>
                <span class="ed-open-title">Open reading spread</span>
              </div>
            </div>
          </button>
        </div>
      `;

      return isReversed ? imageBlock + stackBlock : stackBlock + imageBlock;
    })
    .join("");

  editorialContainer.innerHTML = editorialHTML;
}

function bindProjectTriggers() {
  document.querySelectorAll(".ed-project-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      openProjectReader(trigger.dataset.projectId);
    });
  });
}

function bindProjectReaderControls() {
  const reader = document.getElementById("project-reader");
  const body = document.getElementById("project-reader-body");
  const closeButton = document.getElementById("project-reader-close");

  if (!reader || !body || !closeButton || reader.dataset.bound === "true") {
    return;
  }

  closeButton.addEventListener("click", closeProjectReader);
  document.addEventListener("keydown", handleProjectReaderKeydown);
  body.addEventListener("scroll", handleProjectReaderBodyScroll, { passive: true });
  body.addEventListener("wheel", handleProjectReaderWheel, { passive: true });
  body.addEventListener("touchstart", handleProjectReaderTouchStart, { passive: true });
  body.addEventListener("touchmove", handleProjectReaderTouchMove, { passive: true });
  body.addEventListener("touchend", handleProjectReaderTouchEnd, { passive: true });
  body.addEventListener("touchcancel", handleProjectReaderTouchEnd, { passive: true });
  reader.dataset.bound = "true";
}

function handleProjectReaderKeydown(event) {
  if (event.key === "Escape" && projectReaderState.isOpen) {
    event.preventDefault();
    closeProjectReader();
  }
}

function isProjectReaderTransitioning() {
  return Boolean(projectReaderState.panelTween && projectReaderState.panelTween.isActive());
}

function clearProjectReaderWheelReleaseTimer() {
  if (!projectReaderState.wheelReleaseTimer) {
    return;
  }

  clearTimeout(projectReaderState.wheelReleaseTimer);
  projectReaderState.wheelReleaseTimer = null;
}

function setProjectReaderPull(distance) {
  const panel = document.getElementById("project-reader-panel");

  if (!panel || !projectReaderState.isOpen || projectReaderState.isClosing) {
    return;
  }

  projectReaderState.overscrollDistance = Math.max(
    0,
    Math.min(distance, PROJECT_READER_MAX_PULL_DISTANCE)
  );
  gsap.set(panel, {
    y: Math.min(projectReaderState.overscrollDistance * 0.24, 72)
  });
}

function releaseProjectReaderPull() {
  const panel = document.getElementById("project-reader-panel");

  clearProjectReaderWheelReleaseTimer();
  projectReaderState.overscrollDistance = 0;
  projectReaderState.touchStartY = null;

  if (!panel || !projectReaderState.isOpen || projectReaderState.isClosing) {
    return;
  }

  gsap.to(panel, {
    y: 0,
    duration: 0.35,
    ease: "power3.out",
    overwrite: true
  });
}

function updateProjectReaderPull(distance) {
  setProjectReaderPull(distance);
  return projectReaderState.overscrollDistance >= PROJECT_READER_CLOSE_PULL_THRESHOLD;
}

function scheduleProjectReaderWheelRelease() {
  clearProjectReaderWheelReleaseTimer();
  projectReaderState.wheelReleaseTimer = setTimeout(() => {
    projectReaderState.wheelReleaseTimer = null;

    if (!projectReaderState.isOpen || projectReaderState.isClosing || isProjectReaderTransitioning()) {
      return;
    }

    if (projectReaderState.overscrollDistance >= PROJECT_READER_CLOSE_PULL_THRESHOLD) {
      closeProjectReader();
      return;
    }

    releaseProjectReaderPull();
  }, PROJECT_READER_WHEEL_RELEASE_DELAY);
}

function handleProjectReaderBodyScroll(event) {
  if (!projectReaderState.isOpen || projectReaderState.isClosing || isProjectReaderTransitioning()) {
    return;
  }

  if (event.currentTarget.scrollTop > 0 && projectReaderState.overscrollDistance > 0) {
    releaseProjectReaderPull();
  }
}

function handleProjectReaderWheel(event) {
  const body = event.currentTarget;

  if (
    !projectReaderState.isOpen ||
    projectReaderState.isClosing ||
    isProjectReaderTransitioning()
  ) {
    return;
  }

  if (body.scrollTop > 0) {
    if (projectReaderState.overscrollDistance > 0) {
      releaseProjectReaderPull();
    }

    return;
  }

  if (event.deltaY < -2) {
    updateProjectReaderPull(projectReaderState.overscrollDistance + Math.abs(event.deltaY));
    scheduleProjectReaderWheelRelease();
    return;
  }

  if (event.deltaY > 0 && projectReaderState.overscrollDistance > 0) {
    releaseProjectReaderPull();
  }
}

function handleProjectReaderTouchStart(event) {
  if (!projectReaderState.isOpen || projectReaderState.isClosing || isProjectReaderTransitioning()) {
    return;
  }

  projectReaderState.touchStartY = event.touches[0]?.clientY ?? null;
}

function handleProjectReaderTouchMove(event) {
  const body = event.currentTarget;

  if (
    !projectReaderState.isOpen ||
    projectReaderState.isClosing ||
    isProjectReaderTransitioning() ||
    body.scrollTop > 0 ||
    projectReaderState.touchStartY === null
  ) {
    return;
  }

  const currentY = event.touches[0]?.clientY ?? projectReaderState.touchStartY;
  const pullDistance = currentY - projectReaderState.touchStartY;

  if (pullDistance > 0) {
    updateProjectReaderPull(pullDistance);
    return;
  }

  if (projectReaderState.overscrollDistance > 0) {
    releaseProjectReaderPull();
  }
}

function handleProjectReaderTouchEnd() {
  if (projectReaderState.isClosing || isProjectReaderTransitioning()) {
    return;
  }

  if (projectReaderState.overscrollDistance >= PROJECT_READER_CLOSE_PULL_THRESHOLD) {
    closeProjectReader();
    return;
  }

  if (projectReaderState.overscrollDistance > 0) {
    releaseProjectReaderPull();
    return;
  }

  projectReaderState.touchStartY = null;
}

function openProjectReader(projectId) {
  const projectIndex = projectData.findIndex((project) => project.id === projectId);
  const project = projectData[projectIndex];
  const reader = document.getElementById("project-reader");
  const panel = document.getElementById("project-reader-panel");
  const body = document.getElementById("project-reader-body");
  const meta = document.getElementById("project-reader-meta");
  const closeButton = document.getElementById("project-reader-close");

  if (!project || !reader || !panel || !body || !meta || !closeButton) {
    return;
  }

  projectReaderState.lastFocus = document.activeElement;
  projectReaderState.activeId = projectId;
  projectReaderState.isOpen = true;
  projectReaderState.isClosing = false;
  projectReaderState.overscrollDistance = 0;
  projectReaderState.touchStartY = null;
  clearProjectReaderWheelReleaseTimer();

  meta.innerHTML = `
    <span>${project.reader.issue}</span>
    <span>${project.type}</span>
    <span>${project.tags.join(" / ")}</span>
  `;

  reader.style.setProperty("--reader-bg", project.reader.theme.bg);
  reader.style.setProperty("--reader-ink", project.reader.theme.ink);
  reader.style.setProperty("--reader-accent", project.reader.theme.accent);
  reader.style.setProperty("--reader-border", project.reader.theme.border);
  reader.style.setProperty("--reader-surface", project.reader.theme.surface);

  body.innerHTML = buildProjectReaderMarkup(project, projectIndex);
  body.scrollTop = 0;

  document.documentElement.classList.add("project-reader-open");
  document.body.classList.add("project-reader-open");

  if (projectReaderState.panelTween) {
    projectReaderState.panelTween.kill();
  }

  gsap.set(panel, { yPercent: 102, y: 0 });
  gsap.set(body.querySelectorAll(".reader-reveal"), { y: 40, opacity: 0 });
  gsap.set(body.querySelectorAll(".reader-wall-word"), { y: 70, opacity: 0 });

  reader.classList.add("is-visible");
  reader.setAttribute("aria-hidden", "false");

  projectReaderState.panelTween = gsap.timeline();
  projectReaderState.panelTween
    .to(panel, {
      yPercent: 0,
      y: 0,
      duration: 1,
      ease: "expo.inOut"
    })
    .to(
      body.querySelectorAll(".reader-wall-word"),
      {
        y: 0,
        opacity: 0.18,
        duration: 1.2,
        stagger: 0.06,
        ease: "power3.out"
      },
      "-=0.65"
    )
    .to(
      body.querySelectorAll(".reader-reveal"),
      {
        y: 0,
        opacity: 1,
        duration: 0.95,
        stagger: 0.08,
        ease: "power3.out"
      },
      "-=0.95"
    );

  closeButton.focus({ preventScroll: true });
}

function closeProjectReader() {
  const reader = document.getElementById("project-reader");
  const panel = document.getElementById("project-reader-panel");
  const body = document.getElementById("project-reader-body");

  if (!projectReaderState.isOpen || projectReaderState.isClosing || !reader || !panel || !body) {
    return;
  }

  projectReaderState.isClosing = true;
  projectReaderState.overscrollDistance = 0;
  projectReaderState.touchStartY = null;
  clearProjectReaderWheelReleaseTimer();

  if (projectReaderState.panelTween) {
    projectReaderState.panelTween.kill();
  }

  gsap.killTweensOf(panel);
  projectReaderState.panelTween = gsap.to(panel, {
    yPercent: 102,
    y: 0,
    duration: 0.85,
    ease: "expo.inOut",
    overwrite: true,
    onComplete: () => {
      gsap.set(panel, { y: 0 });
      reader.classList.remove("is-visible");
      reader.setAttribute("aria-hidden", "true");
      body.innerHTML = "";

      document.documentElement.classList.remove("project-reader-open");
      document.body.classList.remove("project-reader-open");

      if (projectReaderState.lastFocus && typeof projectReaderState.lastFocus.focus === "function") {
        projectReaderState.lastFocus.focus({ preventScroll: true });
      }

      projectReaderState.activeId = null;
      projectReaderState.isOpen = false;
      projectReaderState.isClosing = false;
      projectReaderState.panelTween = null;
      projectReaderState.touchStartY = null;
    }
  });
}

function buildProjectReaderMarkup(project, index) {
  const featureImage = project.featureImage || "";
  const galleryImages = (project.gallery || []).filter(uniqueValue).slice(0, 3);
  const storySections = (project.reader.storySections || []).filter(Boolean);
  const fullTitle = `${project.title} ${project.strongTitle}`;
  const featureCaption = project.reader.featureCaption || project.subtitle;
  const hasFeature = Boolean(featureImage);
  const hasGallery = galleryImages.length > 0;
  const galleryLabel = project.reader.galleryLabel || "Selected Screens";
  const galleryNote = project.reader.galleryNote || "";
  const wallWords = (project.reader.wallWords || []).filter(Boolean);
  const isMagazine = project.reader.layout === "magazine";
  const issueClass = project.reader.layout === "magazine" ? "reader-issue reader-issue--magazine" : "reader-issue";
  const heroGridClass = isMagazine
    ? `reader-hero-grid reader-hero-grid--magazine${hasFeature ? " reader-hero-grid--magazine-feature" : ""}`
    : hasFeature
      ? "reader-hero-grid"
      : "reader-hero-grid reader-hero-grid--text-only";
  const supportCardsMarkup = `
    ${
      project.website
        ? `
          <a
            class="reader-note-card reader-note-card--link reader-reveal"
            href="https://${project.website}"
            target="_blank"
            rel="noreferrer"
          >
            <span class="reader-card-label">Live Site</span>
            <p>${project.website}</p>
          </a>
        `
        : ""
    }

    <div class="reader-note-card reader-reveal">
      <span class="reader-card-label">Custom message</span>
      <p>${project.reader.customMessage}</p>
    </div>

    <div class="reader-note-card reader-reveal">
      <span class="reader-card-label">Build notes</span>
      <ul class="reader-bullet-list">
        ${project.reader.buildNotes.map((note) => `<li>${note}</li>`).join("")}
      </ul>
    </div>
  `;
  const statsMarkup = project.reader.stats
    .map(
      (stat) => `
        <div class="reader-stat reader-reveal">
          <span>${stat.label}</span>
          <strong>${stat.value}</strong>
        </div>
      `
    )
    .join("");
  const storyMarkup = storySections.length
    ? storySections
        .map((section) => {
          const paragraphs = Array.isArray(section.paragraphs)
            ? section.paragraphs.filter(Boolean)
            : [section.text].filter(Boolean);

          return `
            <section class="reader-story-section">
              ${section.label ? `<span class="reader-story-label">${section.label}</span>` : ""}
              ${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join("")}
            </section>
          `;
        })
        .join("")
    : project.reader.story.map((paragraph) => `<p>${paragraph}</p>`).join("");

  return `
    <article class="${issueClass}" data-project-id="${project.id}">
      <section class="reader-hero">
        ${
          wallWords.length
            ? `
              <div class="reader-wall" aria-hidden="true">
                ${wallWords
                  .map(
                    (word, wordIndex) =>
                      `<span class="reader-wall-word reader-wall-word--${wordIndex + 1}">${word}</span>`
                  )
                  .join("")}
              </div>
            `
            : ""
        }

        <div class="${heroGridClass}">
          <div class="reader-headline reader-reveal">
            <div class="reader-kicker-block">
              <span class="reader-issue-code">${project.reader.issue}</span>
              <span class="reader-kicker">${project.reader.kicker}</span>
            </div>

            <span class="reader-eyebrow">${project.type}</span>
            <h1 class="reader-title" id="project-reader-title">${project.title}<em>${project.strongTitle}</em></h1>
            <p class="reader-message">${project.reader.message}</p>
          </div>

          ${
            hasFeature && isMagazine
              ? `
                <figure class="reader-feature reader-reveal">
                  <img src="${featureImage}" alt="${fullTitle}" loading="lazy">
                  <figcaption>${featureCaption}</figcaption>
                </figure>
                <aside class="reader-hero-aside reader-reveal">
                  <div class="reader-hero-note-card">
                    <span class="reader-card-label">What This Is</span>
                    <p class="reader-hero-note">${project.subtitle}</p>
                  </div>
                  <blockquote class="reader-hero-quote">${project.reader.quote}</blockquote>
                </aside>
              `
              : hasFeature
              ? `
                <figure class="reader-feature reader-reveal">
                  <img src="${featureImage}" alt="${fullTitle}" loading="lazy">
                  <figcaption>${featureCaption}</figcaption>
                </figure>
              `
              : isMagazine
                ? `
                  <aside class="reader-hero-aside reader-reveal">
                    <div class="reader-hero-note-card">
                      <span class="reader-card-label">What This Is</span>
                      <p class="reader-hero-note">${project.subtitle}</p>
                    </div>
                    <blockquote class="reader-hero-quote">${project.reader.quote}</blockquote>
                  </aside>
                `
                : ""
          }
        </div>
      </section>

      <section class="reader-spread${isMagazine ? " reader-spread--magazine" : ""}">
        <div class="reader-column--narrative reader-reveal">
          <p class="reader-intro">${project.reader.intro}</p>
          <div class="reader-story-flow">
            ${storyMarkup}
          </div>
        </div>

        ${
          isMagazine
            ? `
              <aside class="reader-column--support">
                ${supportCardsMarkup}
              </aside>
            `
            : ""
        }
      </section>

      ${
        isMagazine
          ? ""
          : `
            <section class="reader-support-grid">
              ${supportCardsMarkup}
              <blockquote class="reader-quote reader-reveal">${project.reader.quote}</blockquote>
            </section>
          `
      }

      <section class="reader-lower${isMagazine ? " reader-lower--magazine" : ""}">
        <div class="reader-stats">
          ${statsMarkup}
        </div>

        ${
          hasGallery
            ? `
              <section class="reader-media-section reader-reveal">
                <div class="reader-section-header">
                  <span class="reader-card-label">${galleryLabel}</span>
                  ${galleryNote ? `<p class="reader-section-note">${galleryNote}</p>` : ""}
                </div>
                <div class="reader-gallery">
                  ${galleryImages
                    .map((image, imageIndex) => {
                      const caption = project.galleryCaptions[imageIndex] || `Plate ${String(imageIndex + 1).padStart(2, "0")}`;

                      return `
                        <figure class="reader-gallery-card">
                          <img src="${image}" alt="${fullTitle} detail ${imageIndex + 1}" loading="lazy">
                          <span>${caption}</span>
                        </figure>
                      `;
                    })
                    .join("")}
                </div>
              </section>
            `
            : ""
        }

        <p class="reader-outro reader-reveal">${project.reader.outro}</p>
      </section>
    </article>
  `;
}

function initProjectsScroll(editorialContainer) {
  const wrapper = document.getElementById("editorial-wrapper");

  if (!wrapper) {
    return;
  }

  // On mobile: skip the GSAP pin entirely, use simple scroll reveals
  if (window.innerWidth < 768) {
    wrapper.querySelectorAll(".ed-reveal").forEach((element) => {
      gsap.fromTo(element,
        { opacity: 0, y: 24 },
        {
          opacity: 1, y: 0, duration: 0.7, ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 88%", toggleActions: "play none none reverse" }
        }
      );
    });
    wrapper.querySelectorAll(".ed-image-reveal").forEach((element) => {
      gsap.fromTo(element,
        { opacity: 0, scale: 0.97 },
        {
          opacity: 1, scale: 1, duration: 0.9, ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 88%", toggleActions: "play none none reverse" }
        }
      );
    });
    return;
  }

  setTimeout(() => {
    const containerWidth = editorialContainer.scrollWidth;
    const viewportWidth = window.innerWidth;

    if (containerWidth > viewportWidth) {
      const scrollTween = gsap.to(editorialContainer, {
        x: () => -(containerWidth - viewportWidth),
        ease: "none",
        scrollTrigger: {
          id: "projects-horizontal-scroll",
          trigger: wrapper,
          start: "top top",
          end: () => `+=${containerWidth - viewportWidth}`,
          pin: true,
          scrub: true,
          invalidateOnRefresh: true
        }
      });

      wrapper.querySelectorAll(".ed-reveal").forEach((element) => {
        const initial = element.getBoundingClientRect().left < window.innerWidth;

        gsap.fromTo(
          element,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: initial
              ? {
                  trigger: wrapper,
                  start: "top 75%",
                  toggleActions: "play none none reverse"
                }
              : {
                  trigger: element,
                  containerAnimation: scrollTween,
                  start: "left 82%",
                  toggleActions: "play none none reverse"
                }
          }
        );
      });

      wrapper.querySelectorAll(".ed-image-reveal").forEach((element) => {
        const initial = element.getBoundingClientRect().left < window.innerWidth;

        gsap.fromTo(
          element,
          { opacity: 0, scale: 0.95 },
          {
            opacity: 1,
            scale: 1,
            duration: 1.15,
            ease: "power2.out",
            scrollTrigger: initial
              ? {
                  trigger: wrapper,
                  start: "top 75%",
                  toggleActions: "play none none reverse"
                }
              : {
                  trigger: element,
                  containerAnimation: scrollTween,
                  start: "left 85%",
                  toggleActions: "play none none reverse"
                }
          }
        );
      });

      ScrollTrigger.refresh();
      return;
    }

    gsap.to(wrapper.querySelectorAll(".ed-reveal, .ed-image-reveal"), {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.8,
      stagger: 0.05,
      ease: "power2.out"
    });
  }, 200);
}

function uniqueValue(value, index, array) {
  return array.indexOf(value) === index;
}
