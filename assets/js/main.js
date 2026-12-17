/**
 * ============================================================================
 * HAMIDREZA SABER — INTERACTIVE CONTROLLER & SITE-DATA HYDRATION (main.js)
 * ============================================================================
 * Hydrates all sections from window.SITE_DATA (assets/js/site-data.js),
 * synchronizes Dark/Light themes with the 3D Canvas engine, drives scroll-
 * linked 3D scene morphing, 3D perspective card tilt + specular sheen,
 * project/publication/timeline filters, BibTeX export modal, and email copy.
 * ============================================================================
 */
(function () {
  "use strict";

  const DATA = window.SITE_DATA || null;
  const THEME_KEY = "hs-academic-theme";
  const root = document.documentElement;
  const header = document.getElementById("site-header");
  const scrollProgress = document.getElementById("scroll-progress");
  const themeToggle = document.getElementById("theme-toggle");
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link[data-section]"));
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  let manualSceneLockUntil = 0;
  let activeSceneIndex = 0;

  /* --------------------------------------------------------------------------
     1. Utilities (Escaping, Placeholder Detection, Toast, Clipboard)
     -------------------------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isPlaceholderValue(val) {
    if (!val || typeof val !== "string") return true;
    const trimmed = val.trim();
    return trimmed === "" || trimmed.startsWith("[");
  }

  function formatAuthors(authors) {
    if (!Array.isArray(authors)) return "";
    return authors
      .map(function (author) {
        const str = String(author);
        if (str.startsWith("**") && str.endsWith("**")) {
          return '<strong class="author-self">' + escapeHtml(str.slice(2, -2)) + "</strong>";
        }
        return escapeHtml(str);
      })
      .join(", ");
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2700);
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // Fallback below
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  /* --------------------------------------------------------------------------
     2. Scientific Inline SVG Icon Library (Zero External Icon Fonts)
     -------------------------------------------------------------------------- */
  const RESEARCH_ICONS = {
    capsid:
      '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="16,4 26.5,10 26.5,22 16,28 5.5,22 5.5,10"/><polygon points="16,9.5 21.8,13 21.8,19 16,22.5 10.2,19 10.2,13"/><path d="M16,4v5.5M26.5,10l-4.7,3M26.5,22l-4.7-3M16,28v-5.5M5.5,22l4.7-3M5.5,10l4.7,3"/></svg>',
    helix:
      '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4.5 C9.5 12, 22.5 12, 22.5 16 C22.5 20, 9.5 20, 9.5 27.5"/><path d="M22.5 4.5 C22.5 12, 9.5 12, 9.5 16 C9.5 20, 22.5 20, 22.5 27.5"/><line x1="11.5" y1="8.5" x2="20.5" y2="8.5"/><line x1="13" y1="12" x2="19" y2="12"/><line x1="13" y1="20" x2="19" y2="20"/><line x1="11.5" y1="23.5" x2="20.5" y2="23.5"/></svg>',
    receptor:
      '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27V15"/><path d="M16 15L9.5 8.5M16 15L22.5 8.5"/><circle cx="8" cy="7" r="2.5"/><circle cx="24" cy="7" r="2.5"/><path d="M5 19c3.5-1.5 7.5-1.5 11 0s7.5 1.5 11 0" stroke-dasharray="2.5 2.5"/></svg>',
    integration:
      '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h7.5l2.5-6 4 12 2.5-6H28"/><circle cx="16" cy="16" r="10.5" stroke-dasharray="3 3"/></svg>',
    network:
      '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="9" r="2.2"/><circle cx="6.5" cy="23" r="2.2"/><circle cx="16" cy="6.5" r="2.2"/><circle cx="16" cy="16" r="2.4"/><circle cx="16" cy="25.5" r="2.2"/><circle cx="25.5" cy="11.5" r="2.2"/><circle cx="25.5" cy="20.5" r="2.2"/><path d="M8.6 8.5L13.9 7M8.6 10.2L13.9 14.8M8.6 21.8L13.9 17.2M8.6 23.5L13.9 25M18.1 7.4L23.5 10.6M18.3 15.2L23.5 12.4M18.3 16.8L23.5 19.6M18.1 24.6L23.5 21.4"/></svg>',
    oncology:
      '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="10.5"/><circle cx="16" cy="16" r="4.5"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5"/></svg>'
  };

  const UI_ICONS = {
    cv: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/></svg>',
    github: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
    scholar: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/></svg>',
    orcid: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="8.5" cy="8.2" r="0.9" fill="currentColor" stroke="none"/><line x1="8.5" y1="10.8" x2="8.5" y2="16.2" stroke-linecap="round"/><path d="M12 16.2V10.8h2.2a2.7 2.7 0 0 1 0 5.4H12z" stroke-linejoin="round"/></svg>',
    copy: '<svg class="icon-copy" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><svg class="icon-check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    ext: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    cite: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>'
  };

  /* --------------------------------------------------------------------------
     3. Hydrate All Sections From window.SITE_DATA
     -------------------------------------------------------------------------- */
  function buildActionLink(label, url, iconSvg, extraClass, placeholderKey) {
    if (isPlaceholderValue(url)) {
      return (
        '<button type="button" class="btn ' +
        extraClass +
        ' btn--placeholder" data-placeholder-edit="' +
        escapeHtml(placeholderKey) +
        '">' +
        iconSvg +
        "<span>" +
        escapeHtml(label) +
        "</span></button>"
      );
    }
    return (
      '<a href="' +
      escapeHtml(url) +
      '" class="btn ' +
      extraClass +
      '" target="_blank" rel="noopener noreferrer">' +
      iconSvg +
      "<span>" +
      escapeHtml(label) +
      "</span></a>"
    );
  }

  function hydrateFromSiteData() {
    if (!DATA) return;

    const p = DATA.profile;
    if (DATA.meta && DATA.meta.siteTitle) {
      document.title = DATA.meta.siteTitle;
    }

    // Header & Hero
    const brandName = document.getElementById("brand-name");
    if (brandName) brandName.textContent = p.fullName;

    const navCv = document.getElementById("nav-cv-link");
    if (navCv && p.links.cv) navCv.setAttribute("href", p.links.cv);

    const statusBadge = document.getElementById("hero-status-badge");
    if (statusBadge) {
      statusBadge.innerHTML =
        '<span class="status-dot" aria-hidden="true"></span><span>' +
        escapeHtml(p.statusBadge) +
        "</span>";
    }

    const heroName = document.getElementById("hero-name");
    if (heroName) heroName.textContent = p.fullName;

    const heroSub = document.getElementById("hero-subtitle");
    if (heroSub) heroSub.textContent = p.subtitle;

    const heroLoc = document.getElementById("hero-location");
    if (heroLoc) heroLoc.textContent = p.location;

    const heroAff = document.getElementById("hero-affiliation");
    if (heroAff) heroAff.textContent = p.affiliation;

    const heroBio = document.getElementById("hero-bio");
    if (heroBio && Array.isArray(p.bio)) {
      heroBio.innerHTML = p.bio
        .map(function (sentence) {
          return "<p>" + escapeHtml(sentence) + "</p>";
        })
        .join("");
    }

    const heroPortrait = document.getElementById("hero-portrait");
    if (heroPortrait && p.photo) {
      heroPortrait.setAttribute("src", p.photo.src);
      heroPortrait.setAttribute("alt", p.photo.alt || p.fullName);
      heroPortrait.addEventListener("error", function () {
        if (heroPortrait.getAttribute("src") !== p.photo.fallback) {
          heroPortrait.setAttribute("src", p.photo.fallback);
        }
      });
    }

    const heroMetrics = document.getElementById("hero-metrics");
    if (heroMetrics && Array.isArray(p.highlights)) {
      heroMetrics.innerHTML = p.highlights
        .map(function (h) {
          return (
            '<div class="metric-tile"><span class="metric-val">' +
            escapeHtml(h.value) +
            '</span><span class="metric-lbl">' +
            escapeHtml(h.label) +
            "</span></div>"
          );
        })
        .join("");
    }

    const orcidChip = document.getElementById("hero-orcid-chip");
    if (orcidChip) {
      if (isPlaceholderValue(p.links.orcid)) {
        orcidChip.textContent = "[ADD ORCID]";
        orcidChip.setAttribute("href", "#contact");
      } else {
        orcidChip.textContent = p.links.orcidId || "ORCID Profile";
        orcidChip.setAttribute("href", p.links.orcid);
      }
    }

    const heroActions = document.getElementById("hero-actions");
    if (heroActions) {
      heroActions.innerHTML =
        buildActionLink("Download CV", p.links.cv, UI_ICONS.cv, "btn-primary", "profile.links.cv") +
        buildActionLink("GitHub", p.links.github, UI_ICONS.github, "btn-glass", "profile.links.github") +
        buildActionLink("LinkedIn", p.links.linkedin, UI_ICONS.linkedin, "btn-glass", "profile.links.linkedin") +
        buildActionLink("Google Scholar", p.links.scholar, UI_ICONS.scholar, "btn-glass", "profile.links.scholar") +
        buildActionLink("ORCID", p.links.orcid, UI_ICONS.orcid, "btn-glass", "profile.links.orcid") +
        '<button type="button" class="btn btn-glass" data-copy-email="' +
        escapeHtml(p.email) +
        '">' +
        UI_ICONS.copy +
        '<span class="copy-label">Copy Email</span></button>';
    }

    // Section 2: 6 Research Interests Bento Grid
    const researchGrid = document.getElementById("research-grid");
    if (researchGrid && Array.isArray(DATA.researchInterests)) {
      researchGrid.innerHTML = DATA.researchInterests
        .map(function (item) {
          const iconSvg = RESEARCH_ICONS[item.icon] || RESEARCH_ICONS.helix;
          const tagsHtml = (item.tags || [])
            .map(function (t) {
              return "<li>" + escapeHtml(t) + "</li>";
            })
            .join("");
          return (
            '<article class="glass-card tilt-card research-card reveal">' +
            '<div class="research-card-top">' +
            '<div class="research-icon research-icon--' +
            escapeHtml(item.accent || "teal") +
            '" aria-hidden="true">' +
            iconSvg +
            "</div>" +
            '<span class="research-num">' +
            escapeHtml(item.index || "") +
            "</span></div>" +
            '<h3 class="card-title">' +
            escapeHtml(item.title) +
            "</h3>" +
            '<p class="card-text">' +
            escapeHtml(item.description) +
            "</p>" +
            '<ul class="mini-tags">' +
            tagsHtml +
            "</ul></article>"
          );
        })
        .join("");
    }

    // Section 3: Projects Filters & Cards
    const projFilterBar = document.getElementById("project-filters");
    if (projFilterBar && Array.isArray(DATA.projectFilters)) {
      projFilterBar.innerHTML = DATA.projectFilters
        .map(function (f, idx) {
          return (
            '<button type="button" class="filter-pill' +
            (idx === 0 ? " is-active" : "") +
            '" data-filter="' +
            escapeHtml(f.key) +
            '" aria-pressed="' +
            (idx === 0 ? "true" : "false") +
            '">' +
            escapeHtml(f.label) +
            "</button>"
          );
        })
        .join("");
    }

    const projectsGrid = document.getElementById("projects-grid");
    if (projectsGrid && Array.isArray(DATA.projects)) {
      projectsGrid.innerHTML = DATA.projects
        .map(function (proj) {
          const isFeatured = Boolean(proj.featured);
          const isPlaceholder = Boolean(proj.editablePlaceholder);
          const cats = (proj.categories || []).join(" ");
          const hasLiveUrl = !isPlaceholderValue(proj.repoUrl);

          const badgesHtml = isFeatured
            ? '<span class="badge badge--crimson">' +
              escapeHtml(proj.badge) +
              '</span><span class="badge badge--teal badge--mono">' +
              escapeHtml(proj.secondaryBadge || "") +
              "</span>"
            : '<span class="badge badge--subtle">' + escapeHtml(proj.badge || "Project") + "</span>";

          const metricsHtml = Array.isArray(proj.metrics)
            ? '<div class="project-metrics-strip">' +
              proj.metrics
                .map(function (m) {
                  return '<span class="project-metric-chip">' + escapeHtml(m) + "</span>";
                })
                .join("") +
              "</div>"
            : "";

          const tagsHtml = (proj.tags || [])
            .map(function (t, i) {
              const cls = isFeatured && i === 0 ? "tag tag--crimson" : isFeatured && t.indexOf("SHA") !== -1 ? "tag tag--teal" : "tag";
              return '<li class="' + cls + '">' + escapeHtml(t) + "</li>";
            })
            .join("");

          const titleInner = hasLiveUrl
            ? '<a href="' + escapeHtml(proj.repoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(proj.title) + "</a>"
            : escapeHtml(proj.title);

          const extIcon = hasLiveUrl
            ? '<a href="' + escapeHtml(proj.repoUrl) + '" class="project-ext-icon" target="_blank" rel="noopener noreferrer" aria-label="Open ' + escapeHtml(proj.title) + ' on GitHub">' + UI_ICONS.ext + "</a>"
            : '<button type="button" class="project-ext-icon" data-placeholder-edit="projects (' + escapeHtml(proj.id) + ')" aria-label="Edit project URL in site-data.js">' + UI_ICONS.ext + "</button>";

          let linksHtml = "";
          if (hasLiveUrl) {
            linksHtml +=
              '<a href="' + escapeHtml(proj.repoUrl) + '" class="text-link" target="_blank" rel="noopener noreferrer"><span>GitHub Repository</span><span aria-hidden="true">&rarr;</span></a>';
            if (proj.docsUrl && !isPlaceholderValue(proj.docsUrl)) {
              linksHtml +=
                '<a href="' + escapeHtml(proj.docsUrl) + '" class="text-link text-link--muted" target="_blank" rel="noopener noreferrer"><span>Reproducibility README</span></a>';
            }
          } else {
            linksHtml +=
              '<button type="button" class="text-link text-link--muted" data-placeholder-edit="projects (' +
              escapeHtml(proj.id) +
              ')" style="background:none;border:none;padding:0;"><span>Edit in assets/js/site-data.js</span><span aria-hidden="true">&rarr;</span></button>';
          }

          return (
            '<article class="glass-card tilt-card project-card' +
            (isFeatured ? " project-card--featured" : "") +
            (isPlaceholder ? " project-card--placeholder" : "") +
            ' reveal" data-categories="' +
            escapeHtml(cats) +
            '">' +
            '<div class="project-card-top"><div class="project-badges">' +
            badgesHtml +
            "</div>" +
            extIcon +
            "</div>" +
            '<h3 class="project-title">' +
            titleInner +
            "</h3>" +
            '<p class="project-desc">' +
            escapeHtml(proj.description) +
            "</p>" +
            metricsHtml +
            '<ul class="tag-list">' +
            tagsHtml +
            "</ul>" +
            '<div class="project-links">' +
            linksHtml +
            "</div></article>"
          );
        })
        .join("");
    }

    // Section 4: Publications & Presentations
    const pubScholarLink = document.getElementById("pub-scholar-link");
    if (pubScholarLink) {
      if (isPlaceholderValue(p.links.scholar)) {
        pubScholarLink.setAttribute("href", "#publications");
        pubScholarLink.setAttribute("data-placeholder-edit", "profile.links.scholar");
        pubScholarLink.removeAttribute("target");
      } else {
        pubScholarLink.setAttribute("href", p.links.scholar);
      }
    }

    const pubFilterBar = document.getElementById("publication-filters");
    if (pubFilterBar && Array.isArray(DATA.publicationFilters)) {
      pubFilterBar.innerHTML = DATA.publicationFilters
        .map(function (f, idx) {
          return (
            '<button type="button" class="filter-pill' +
            (idx === 0 ? " is-active" : "") +
            '" data-filter="' +
            escapeHtml(f.key) +
            '" aria-pressed="' +
            (idx === 0 ? "true" : "false") +
            '">' +
            escapeHtml(f.label) +
            "</button>"
          );
        })
        .join("");
    }

    const pubListEl = document.getElementById("publications-list");
    if (pubListEl && Array.isArray(DATA.publications)) {
      pubListEl.innerHTML = DATA.publications
        .map(function (pub) {
          const tone = pub.statusTone || "teal";
          const doiBtn = isPlaceholderValue(pub.doiUrl)
            ? '<button type="button" class="pub-btn pub-btn--placeholder" data-placeholder-edit="publications.' + escapeHtml(pub.id) + '.doiUrl"><span>DOI: ' + escapeHtml(pub.doiLabel || "[ADD DOI]") + "</span></button>"
            : '<a href="' + escapeHtml(pub.doiUrl) + '" class="pub-btn" target="_blank" rel="noopener noreferrer"><span>DOI: ' + escapeHtml(pub.doiLabel || "Link") + "</span></a>";

          const paperBtn = isPlaceholderValue(pub.paperUrl)
            ? '<button type="button" class="pub-btn pub-btn--placeholder" data-placeholder-edit="publications.' + escapeHtml(pub.id) + '.paperUrl"><span>Paper / Preprint</span></button>'
            : '<a href="' + escapeHtml(pub.paperUrl) + '" class="pub-btn" target="_blank" rel="noopener noreferrer"><span>Paper</span></a>';

          const codeBtn =
            pub.codeUrl && !isPlaceholderValue(pub.codeUrl)
              ? '<a href="' + escapeHtml(pub.codeUrl) + '" class="pub-btn" target="_blank" rel="noopener noreferrer"><span>Code</span></a>'
              : "";

          return (
            '<li class="pub-item reveal" data-categories="' +
            escapeHtml(pub.category) +
            '" data-cite-id="' +
            escapeHtml(pub.id) +
            '">' +
            '<div class="pub-year">' +
            escapeHtml(pub.year) +
            "</div>" +
            '<div class="pub-body">' +
            '<div class="pub-meta-top">' +
            '<span class="badge badge--' +
            escapeHtml(tone) +
            '">' +
            escapeHtml(pub.status) +
            "</span>" +
            '<span class="pub-venue">' +
            escapeHtml(pub.venue) +
            "</span></div>" +
            '<h4 class="pub-title">' +
            escapeHtml(pub.title) +
            "</h4>" +
            '<p class="pub-authors">' +
            formatAuthors(pub.authors) +
            "</p>" +
            '<div class="pub-actions">' +
            paperBtn +
            codeBtn +
            doiBtn +
            '<button type="button" class="pub-btn pub-btn--cite" data-open-cite="' +
            escapeHtml(pub.id) +
            '">' +
            UI_ICONS.cite +
            "<span>Copy BibTeX</span></button>" +
            "</div></div></li>"
          );
        })
        .join("");
    }

    const presListEl = document.getElementById("presentations-list");
    if (presListEl && Array.isArray(DATA.presentations)) {
      presListEl.innerHTML = DATA.presentations
        .map(function (pres) {
          const slidesBtn = isPlaceholderValue(pres.slidesUrl)
            ? '<button type="button" class="pub-btn pub-btn--placeholder" data-placeholder-edit="presentations.' + escapeHtml(pres.id) + '.slidesUrl"><span>Poster / Slides</span></button>'
            : '<a href="' + escapeHtml(pres.slidesUrl) + '" class="pub-btn" target="_blank" rel="noopener noreferrer"><span>Poster / Slides</span></a>';

          return (
            '<li class="pub-item reveal" data-categories="' +
            escapeHtml(pres.category) +
            '" data-cite-id="' +
            escapeHtml(pres.id) +
            '">' +
            '<div class="pub-year">' +
            escapeHtml(pres.year) +
            "</div>" +
            '<div class="pub-body">' +
            '<div class="pub-meta-top">' +
            '<span class="badge badge--cyan">' +
            escapeHtml(pres.status) +
            "</span>" +
            '<span class="pub-venue">' +
            escapeHtml(pres.venue) +
            "</span></div>" +
            '<h4 class="pub-title">' +
            escapeHtml(pres.title) +
            "</h4>" +
            '<p class="pub-authors">' +
            formatAuthors(pres.authors) +
            "</p>" +
            '<div class="pub-actions">' +
            slidesBtn +
            '<button type="button" class="pub-btn pub-btn--cite" data-open-cite="' +
            escapeHtml(pres.id) +
            '">' +
            UI_ICONS.cite +
            "<span>Copy BibTeX</span></button>" +
            "</div></div></li>"
          );
        })
        .join("");
    }

    // Section 5: Education, Experience, Honors & Certificates
    const eduList = document.getElementById("education-list");
    if (eduList && Array.isArray(DATA.education)) {
      eduList.innerHTML = DATA.education
        .map(function (ed) {
          return (
            '<li class="timeline-item">' +
            '<span class="timeline-node timeline-node--crimson" aria-hidden="true"></span>' +
            '<div class="timeline-date">' +
            escapeHtml(ed.period) +
            "</div>" +
            '<h4 class="timeline-role">' +
            escapeHtml(ed.degree) +
            "</h4>" +
            '<p class="timeline-org">' +
            escapeHtml(ed.institution) +
            (ed.location ? " &middot; " + escapeHtml(ed.location) : "") +
            "</p>" +
            (ed.metric ? '<p class="timeline-metric">' + escapeHtml(ed.metric) + "</p>" : "") +
            (ed.details ? '<p class="timeline-detail">' + escapeHtml(ed.details) + "</p>" : "") +
            "</li>"
          );
        })
        .join("");
    }

    const expList = document.getElementById("experience-list");
    if (expList && Array.isArray(DATA.experience)) {
      expList.innerHTML = DATA.experience
        .map(function (ex) {
          return (
            '<li class="timeline-item">' +
            '<span class="timeline-node timeline-node--teal" aria-hidden="true"></span>' +
            '<div class="timeline-date">' +
            escapeHtml(ex.period) +
            "</div>" +
            '<h4 class="timeline-role">' +
            escapeHtml(ex.role) +
            "</h4>" +
            '<p class="timeline-org">' +
            escapeHtml(ex.organization) +
            (ex.location ? " &middot; " + escapeHtml(ex.location) : "") +
            "</p>" +
            '<p class="timeline-detail">' +
            escapeHtml(ex.highlights) +
            "</p></li>"
          );
        })
        .join("");
    }

    const honorsGrid = document.getElementById("honors-grid");
    if (honorsGrid && Array.isArray(DATA.honorsAndCertificates)) {
      honorsGrid.innerHTML = DATA.honorsAndCertificates
        .map(function (hc, idx) {
          const isPh = Boolean(hc.editablePlaceholder);
          const hasUrl = !isPlaceholderValue(hc.url);
          const linkHtml = hasUrl
            ? '<a href="' + escapeHtml(hc.url) + '" class="text-link" target="_blank" rel="noopener noreferrer"><span>Verify Credential</span><span aria-hidden="true">&nearr;</span></a>'
            : '<button type="button" class="text-link text-link--muted" data-placeholder-edit="honorsAndCertificates[' +
              idx +
              ']" style="background:none;border:none;padding:0;"><span>Add Link in site-data.js</span><span aria-hidden="true">&rarr;</span></button>';

          return (
            '<article class="glass-card honor-card' +
            (isPh ? " honor-card--placeholder" : "") +
            '">' +
            '<div class="honor-top"><span class="badge ' +
            (hc.type.indexOf("Honor") !== -1 ? "badge--gold" : "badge--cyan") +
            '">' +
            escapeHtml(hc.type) +
            '</span><span class="honor-year">' +
            escapeHtml(hc.year) +
            "</span></div>" +
            '<h4 class="honor-title">' +
            escapeHtml(hc.title) +
            "</h4>" +
            '<p class="honor-issuer">' +
            escapeHtml(hc.issuer) +
            "</p>" +
            linkHtml +
            "</article>"
          );
        })
        .join("");
    }

    // Section 6: Skills & Languages
    const techList = document.getElementById("technical-skills-list");
    if (techList && DATA.skills && Array.isArray(DATA.skills.technical)) {
      techList.innerHTML = DATA.skills.technical
        .map(function (sk) {
          return (
            '<li class="' +
            (sk.editablePlaceholder ? "chip--placeholder" : "") +
            '">' +
            escapeHtml(sk.label) +
            "</li>"
          );
        })
        .join("");
    }

    const langList = document.getElementById("languages-list");
    if (langList && DATA.skills && Array.isArray(DATA.skills.languages)) {
      langList.innerHTML = DATA.skills.languages
        .map(function (lg) {
          const pct = Math.max(0, Math.min(100, Number(lg.percent) || 100));
          return (
            '<li class="language-item">' +
            '<div class="language-row"><span class="language-name">' +
            escapeHtml(lg.name) +
            '</span><span class="language-level">' +
            escapeHtml(lg.level) +
            "</span></div>" +
            '<div class="lang-track" role="progressbar" aria-label="' +
            escapeHtml(lg.name) +
            ' proficiency" aria-valuenow="' +
            pct +
            '" aria-valuemin="0" aria-valuemax="100"><span class="lang-fill" style="--fill:' +
            pct +
            '%"></span></div></li>'
          );
        })
        .join("");
    }

    const softList = document.getElementById("soft-skills-list");
    if (softList && DATA.skills && Array.isArray(DATA.skills.softSkills)) {
      softList.innerHTML = DATA.skills.softSkills
        .map(function (ss) {
          return (
            '<div class="soft-skill-item"><h4>' +
            escapeHtml(ss.title) +
            "</h4><p>" +
            escapeHtml(ss.detail) +
            "</p></div>"
          );
        })
        .join("");
    }

    // Section 7: References, Contact & Footer
    const refStmt = document.getElementById("references-statement");
    if (refStmt && DATA.references) refStmt.textContent = DATA.references.statement;

    const refPriv = document.getElementById("references-privacy-note");
    if (refPriv && DATA.references) refPriv.textContent = DATA.references.privacyNote;

    const contactHeading = document.getElementById("contact-heading");
    if (contactHeading && DATA.contact) contactHeading.textContent = DATA.contact.heading;

    const contactSummary = document.getElementById("contact-summary");
    if (contactSummary && DATA.contact) contactSummary.textContent = DATA.contact.summary;

    const emailText = document.getElementById("contact-email-text");
    if (emailText) emailText.textContent = p.email;

    const copyBtn = document.getElementById("contact-copy-email-btn");
    if (copyBtn) copyBtn.setAttribute("data-copy-email", p.email);

    const mailtoLink = document.getElementById("contact-mailto-link");
    if (mailtoLink) mailtoLink.setAttribute("href", "mailto:" + p.email);

    const contactLinks = document.getElementById("contact-links");
    if (contactLinks) {
      contactLinks.innerHTML =
        buildActionLink("GitHub", p.links.github, UI_ICONS.github, "btn-glass btn-sm", "profile.links.github") +
        buildActionLink("LinkedIn", p.links.linkedin, UI_ICONS.linkedin, "btn-glass btn-sm", "profile.links.linkedin") +
        buildActionLink("Google Scholar", p.links.scholar, UI_ICONS.scholar, "btn-glass btn-sm", "profile.links.scholar") +
        buildActionLink("ORCID", p.links.orcid, UI_ICONS.orcid, "btn-glass btn-sm", "profile.links.orcid") +
        buildActionLink("CV (PDF)", p.links.cv, UI_ICONS.cv, "btn-glass btn-sm", "profile.links.cv");
    }

    const footerCopy = document.getElementById("footer-copy");
    if (footerCopy && DATA.meta) {
      footerCopy.innerHTML =
        "&copy; " +
        escapeHtml(DATA.meta.copyrightYear) +
        " " +
        escapeHtml(DATA.meta.copyrightName) +
        " &bull; Hosted on GitHub Pages";
    }
  }

  /* --------------------------------------------------------------------------
     4. Theme Synchronization (DOM CSS Tokens + Live 3D Canvas Palette)
     -------------------------------------------------------------------------- */
  function applyTheme(themeName) {
    const theme = themeName === "light" ? "light" : "dark";
    root.setAttribute("data-theme", theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "light" ? "#F8FAFC" : "#060913");
    }

    if (themeToggle) {
      const isLight = theme === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute(
        "aria-label",
        isLight ? "Switch to Obsidian Night dark mode" : "Switch to Nature Editorial light mode"
      );
    }

    if (window.Scene3D && typeof window.Scene3D.setTheme === "function") {
      window.Scene3D.setTheme(theme);
    }

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // Ignore storage restriction
    }
  }

  /* --------------------------------------------------------------------------
     5. 3D Scene Dock & Scroll-Linked Morph Controller
     -------------------------------------------------------------------------- */
  const sceneButtons = Array.from(document.querySelectorAll("[data-scene-select]"));
  const motionToggle = document.getElementById("scene-motion-toggle");
  const sceneSections = Array.from(document.querySelectorAll("section[data-scene-target]"));

  function setActiveScene(sceneIndex, fromUserClick) {
    const idx = Math.max(0, Math.min(3, Number(sceneIndex) || 0));
    activeSceneIndex = idx;

    if (fromUserClick) {
      // Hold user-selected scene briefly so scroll jitter doesn't immediately override
      manualSceneLockUntil = Date.now() + 4500;
    }

    sceneButtons.forEach(function (btn) {
      const isMatch = Number(btn.getAttribute("data-scene-select")) === idx;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    if (window.Scene3D && typeof window.Scene3D.setScene === "function") {
      window.Scene3D.setScene(idx);
    }
  }

  function syncMotionButtonUI() {
    if (!motionToggle || !window.Scene3D) return;
    const isPaused = window.Scene3D.isPaused();
    motionToggle.setAttribute("aria-pressed", String(isPaused));
    motionToggle.setAttribute("aria-label", isPaused ? "Resume 3D animation" : "Pause 3D animation");
    motionToggle.setAttribute("title", isPaused ? "Resume 3D Motion" : "Pause 3D Motion");
  }

  /* --------------------------------------------------------------------------
     6. 3D Perspective Card Tilt + Cursor Specular Sheen
     -------------------------------------------------------------------------- */
  function bindTiltCards() {
    const canHover =
      window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canHover) return;

    const cards = Array.from(document.querySelectorAll(".tilt-card"));
    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        if (window.Scene3D && window.Scene3D.isPaused()) return;
        const rect = card.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * 7.5;
        const rotX = (0.5 - py) * 6.0;

        card.style.setProperty("--mouse-x", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--mouse-y", (py * 100).toFixed(1) + "%");
        card.style.transform =
          "perspective(960px) rotateX(" +
          rotX.toFixed(2) +
          "deg) rotateY(" +
          rotY.toFixed(2) +
          "deg) translateY(-3px)";
      });

      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  /* --------------------------------------------------------------------------
     7. Filter Controllers (Projects, Publications/Presentations, Timeline Tabs)
     -------------------------------------------------------------------------- */
  function bindProjectFilters() {
    const bar = document.getElementById("project-filters");
    const grid = document.getElementById("projects-grid");
    const status = document.getElementById("projects-filter-status");
    if (!bar || !grid) return;

    const pills = Array.from(bar.querySelectorAll(".filter-pill"));
    const cards = Array.from(grid.querySelectorAll(".project-card"));

    function updateStatus(visible) {
      if (status) {
        status.textContent =
          "Showing " + visible + " of " + cards.length + (visible === 1 ? " project" : " projects");
      }
    }
    updateStatus(cards.length);

    pills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        const key = pill.dataset.filter || "all";
        let visible = 0;

        cards.forEach(function (card) {
          const cats = (card.dataset.categories || "").split(/\s+/).filter(Boolean);
          const show = key === "all" || cats.includes(key);
          card.classList.toggle("is-hidden", !show);
          if (show) {
            visible += 1;
            card.classList.add("is-visible");
          }
        });

        pills.forEach(function (btn) {
          const active = btn === pill;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        updateStatus(visible);
      });
    });
  }

  function bindPublicationFilters() {
    const bar = document.getElementById("publication-filters");
    const pubBlock = document.getElementById("publications-block");
    const presBlock = document.getElementById("presentations-block");
    const status = document.getElementById("publications-filter-status");
    if (!bar) return;

    const pills = Array.from(bar.querySelectorAll(".filter-pill"));
    const allItems = Array.from(document.querySelectorAll("#publications-list .pub-item, #presentations-list .pub-item"));

    function updateStatus(visible) {
      if (status) {
        status.textContent =
          "Showing " + visible + " of " + allItems.length + (visible === 1 ? " entry" : " entries");
      }
    }
    updateStatus(allItems.length);

    pills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        const key = pill.dataset.filter || "all";
        let visible = 0;
        let pubVisible = 0;
        let presVisible = 0;

        allItems.forEach(function (item) {
          const cats = (item.dataset.categories || "").split(/\s+/).filter(Boolean);
          const show = key === "all" || cats.includes(key);
          item.classList.toggle("is-hidden", !show);
          if (show) {
            visible += 1;
            item.classList.add("is-visible");
            if (item.closest("#publications-list")) pubVisible += 1;
            if (item.closest("#presentations-list")) presVisible += 1;
          }
        });

        if (pubBlock) pubBlock.classList.toggle("is-hidden", pubVisible === 0);
        if (presBlock) presBlock.classList.toggle("is-hidden", presVisible === 0);

        pills.forEach(function (btn) {
          const active = btn === pill;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        updateStatus(visible);
      });
    });
  }

  function bindTimelineTabs() {
    const tabBar = document.getElementById("timeline-tabs");
    const eduWork = document.getElementById("timeline-edu-work");
    const honors = document.getElementById("timeline-honors");
    if (!tabBar || !eduWork || !honors) return;

    const tabs = Array.from(tabBar.querySelectorAll("[data-timeline-view]"));
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const view = tab.dataset.timelineView || "all";
        eduWork.classList.toggle("is-hidden", view === "honors");
        honors.classList.toggle("is-hidden", view === "education-work");

        tabs.forEach(function (t) {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
      });
    });
  }

  /* --------------------------------------------------------------------------
     8. Citation / BibTeX Modal Controller
     -------------------------------------------------------------------------- */
  function bindCitationModal() {
    const modal = document.getElementById("cite-modal");
    const titleEl = document.getElementById("cite-modal-title");
    const codeEl = document.getElementById("cite-code-content");
    const closeBtn = document.getElementById("cite-modal-close");
    const copyBtn = document.getElementById("cite-copy-btn");
    const copyLabel = document.getElementById("cite-copy-label");
    const downloadBtn = document.getElementById("cite-download-btn");
    const tabs = Array.from(document.querySelectorAll("[data-cite-tab]"));
    if (!modal || !DATA) return;

    const lookup = Object.create(null);
    (DATA.publications || []).concat(DATA.presentations || []).forEach(function (entry) {
      lookup[entry.id] = entry;
    });

    let active = { id: "", title: "", bibtex: "", plain: "", mode: "bibtex" };

    function renderModal() {
      const isBib = active.mode === "bibtex";
      if (codeEl) codeEl.textContent = isBib ? active.bibtex : active.plain;
      tabs.forEach(function (tab) {
        const sel = tab.dataset.citeTab === active.mode;
        tab.classList.toggle("is-active", sel);
        tab.setAttribute("aria-selected", String(sel));
      });
      if (copyLabel) copyLabel.textContent = isBib ? "Copy BibTeX" : "Copy Citation";
      if (copyBtn) copyBtn.classList.remove("is-copied");
    }

    function openFor(id) {
      const entry = lookup[id];
      if (!entry) return;
      active = {
        id: entry.id,
        title: entry.title,
        bibtex: (entry.bibtex || "").trim(),
        plain: (entry.citationPlain || "").trim(),
        mode: "bibtex"
      };
      if (titleEl) titleEl.textContent = active.title;
      renderModal();
      if (typeof modal.showModal === "function") {
        modal.showModal();
      } else {
        modal.setAttribute("open", "");
      }
    }

    function closeModal() {
      if (typeof modal.close === "function") {
        modal.close();
      } else {
        modal.removeAttribute("open");
      }
    }

    document.addEventListener("click", function (e) {
      const trigger = e.target.closest("[data-open-cite]");
      if (trigger) {
        openFor(trigger.getAttribute("data-open-cite"));
      }
    });

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        active.mode = tab.dataset.citeTab === "plain" ? "plain" : "bibtex";
        renderModal();
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", async function () {
        const text = active.mode === "bibtex" ? active.bibtex : active.plain;
        const ok = await copyToClipboard(text);
        if (ok) {
          copyBtn.classList.add("is-copied");
          if (copyLabel) copyLabel.textContent = "Copied!";
          showToast(active.mode === "bibtex" ? "BibTeX copied to clipboard" : "Citation copied to clipboard");
          window.setTimeout(function () {
            copyBtn.classList.remove("is-copied");
            if (copyLabel) copyLabel.textContent = active.mode === "bibtex" ? "Copy BibTeX" : "Copy Citation";
          }, 1800);
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", function () {
        if (!active.bibtex) return;
        const blob = new Blob([active.bibtex + "\n"], { type: "application/x-bibtex;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = (active.id || "citation") + ".bib";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("Downloaded " + (active.id || "citation") + ".bib");
      });
    }
  }

  /* --------------------------------------------------------------------------
     9. Global Delegated Clicks (Copy Email & Placeholder Edit Hints)
     -------------------------------------------------------------------------- */
  function bindDelegatedActions() {
    document.addEventListener("click", async function (e) {
      const emailBtn = e.target.closest("[data-copy-email]");
      if (emailBtn) {
        const email = emailBtn.getAttribute("data-copy-email");
        if (!email) return;
        const ok = await copyToClipboard(email);
        if (ok) {
          emailBtn.classList.add("is-copied");
          const lbl = emailBtn.querySelector(".copy-label");
          const prev = lbl ? lbl.textContent : null;
          if (lbl) lbl.textContent = "Copied!";
          showToast("Copied " + email);
          window.setTimeout(function () {
            emailBtn.classList.remove("is-copied");
            if (lbl && prev) lbl.textContent = prev;
          }, 1800);
        } else {
          showToast("Email: " + email);
        }
        return;
      }

      const phBtn = e.target.closest("[data-placeholder-edit]");
      if (phBtn) {
        e.preventDefault();
        const keyPath = phBtn.getAttribute("data-placeholder-edit") || "site-data.js";
        showToast("Editable placeholder — update " + keyPath + " in assets/js/site-data.js");
      }
    });
  }

  /* --------------------------------------------------------------------------
     10. Scroll Progress, Active Nav Highlight, Scroll-Linked 3D Scene & Reveals
     -------------------------------------------------------------------------- */
  function bindScrollAndNav() {
    const tracked = navLinks
      .map(function (l) {
        return document.getElementById(l.dataset.section);
      })
      .filter(Boolean);

    function setActiveNav(id) {
      navLinks.forEach(function (l) {
        const match = l.dataset.section === id;
        l.classList.toggle("is-active", match);
        if (match) l.setAttribute("aria-current", "location");
        else l.removeAttribute("aria-current");
      });
    }

    let rafPending = false;
    function onScrollFrame() {
      rafPending = false;
      const y = window.scrollY || window.pageYOffset;
      const maxH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      if (scrollProgress) {
        scrollProgress.style.transform = "scaleX(" + Math.min(1, Math.max(0, y / maxH)).toFixed(4) + ")";
      }
      if (header) {
        header.classList.toggle("is-scrolled", y > 10);
      }

      // Active navigation section
      if (tracked.length > 0) {
        if (y + window.innerHeight >= document.documentElement.scrollHeight - 40) {
          setActiveNav(tracked[tracked.length - 1].id);
        } else {
          const offset = (header ? header.offsetHeight : 68) + 96;
          let current = tracked[0].id;
          for (let i = 0; i < tracked.length; i++) {
            if (tracked[i].getBoundingClientRect().top <= offset) {
              current = tracked[i].id;
            }
          }
          setActiveNav(current);
        }
      }

      // Automatic scroll-linked 3D scene morphing (unless user manually picked a scene recently)
      if (Date.now() > manualSceneLockUntil && sceneSections.length > 0) {
        const midViewport = window.innerHeight * 0.42;
        let desiredScene = 0;
        for (let i = 0; i < sceneSections.length; i++) {
          if (sceneSections[i].getBoundingClientRect().top <= midViewport) {
            desiredScene = Number(sceneSections[i].getAttribute("data-scene-target")) || 0;
          }
        }
        if (desiredScene !== activeSceneIndex) {
          setActiveScene(desiredScene, false);
        }
      }
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(onScrollFrame);
        }
      },
      { passive: true }
    );
    onScrollFrame();

    // Mobile drawer menu
    if (mobileMenuToggle && primaryNav) {
      function setOpen(open) {
        primaryNav.classList.toggle("is-open", open);
        mobileMenuToggle.setAttribute("aria-expanded", String(open));
        mobileMenuToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      }

      mobileMenuToggle.addEventListener("click", function () {
        setOpen(mobileMenuToggle.getAttribute("aria-expanded") !== "true");
      });

      navLinks.forEach(function (link) {
        link.addEventListener("click", function () {
          setOpen(false);
        });
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setOpen(false);
      });

      document.addEventListener("click", function (e) {
        if (
          primaryNav.classList.contains("is-open") &&
          !primaryNav.contains(e.target) &&
          !mobileMenuToggle.contains(e.target)
        ) {
          setOpen(false);
        }
      });
    }
  }

  function bindScrollReveals() {
    const els = Array.from(document.querySelectorAll(".reveal"));
    const reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || typeof IntersectionObserver === "undefined") {
      els.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    const obs = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
    );

    els.forEach(function (el) {
      obs.observe(el);
    });
  }

  /* --------------------------------------------------------------------------
     11. Bootstrap Everything Cleanly
     -------------------------------------------------------------------------- */
  hydrateFromSiteData();

  // Initialize 3D Scientific Canvas Engine
  const canvasEl = document.getElementById("scene-3d-canvas");
  if (canvasEl && window.Scene3D && typeof window.Scene3D.init === "function") {
    window.Scene3D.init(canvasEl);
  }

  // Theme Toggle Binding
  applyTheme(root.getAttribute("data-theme") || "dark");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      showToast(next === "light" ? "Nature Print Editorial (Light)" : "Obsidian Molecular Lab (Dark)");
    });
  }

  // 3D Scene Dock Controls
  sceneButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const idx = Number(btn.getAttribute("data-scene-select")) || 0;
      setActiveScene(idx, true);
      const names = [
        "DNA / RNA Double Helix",
        "Lentiviral Vector Capsid",
        "Statistical Manifold & BINN",
        "Molecular Lattice"
      ];
      showToast("3D Scene: " + (names[idx] || "Active"));
    });
  });

  if (motionToggle && window.Scene3D) {
    syncMotionButtonUI();
    motionToggle.addEventListener("click", function () {
      const nextPaused = !window.Scene3D.isPaused();
      window.Scene3D.setPaused(nextPaused);
      syncMotionButtonUI();
      showToast(nextPaused ? "3D motion paused" : "3D motion resumed");
    });
  }

  bindProjectFilters();
  bindPublicationFilters();
  bindTimelineTabs();
  bindCitationModal();
  bindDelegatedActions();
  bindTiltCards();
  bindScrollAndNav();
  bindScrollReveals();
})();
