/**
 * ============================================================================
 * HAMIDREZA SABER — OPTICAL 4-CHAPTER CHOREOGRAPHER & LIQUID GLASS UI (main.js)
 * ============================================================================
 * Rebuilt cleanly from scratch — zero external dependencies.
 * Hydrates all 3-Tier Liquid Glass (.lg-shell / .lg-card / .lg-pill) sections
 * from window.SITE_DATA, drives spring-damped scroll scrubbing into WebGL2,
 * updates sliding navbar glass glider, live exploded-view HUD telemetry,
 * cursor caustic sheen + 3D perspective tilt, filters, BibTeX modal, and
 * 600ms dual-theme shader synchronization.
 * ============================================================================
 */
(function () {
  "use strict";

  const DATA = window.SITE_DATA || null;
  const THEME_KEY = "hs-academic-theme";
  const root = document.documentElement;
  const scrollProgressEl = document.getElementById("scroll-progress");
  const chapterRailFill = document.getElementById("chapter-rail-fill");
  const navGlider = document.getElementById("nav-active-glider");
  const themeToggle = document.getElementById("theme-toggle");
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link[data-section]"));
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  let activeBeatIndex = 0;
  let countersStarted = false;

  /* --------------------------------------------------------------------------
     1. Core Helpers
     -------------------------------------------------------------------------- */
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isPlaceholder(val) {
    if (!val || typeof val !== "string") return true;
    const t = val.trim();
    return t === "" || t.startsWith("[");
  }

  function formatAuthors(list) {
    if (!Array.isArray(list)) return "";
    return list
      .map(function (a) {
        const s = String(a);
        if (s.startsWith("**") && s.endsWith("**")) {
          return '<strong class="author-self">' + escapeHtml(s.slice(2, -2)) + "</strong>";
        }
        return escapeHtml(s);
      })
      .join(", ");
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2600);
  }

  async function copyText(text) {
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
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* --------------------------------------------------------------------------
     2. Inline Scientific & UI SVG Icons
     -------------------------------------------------------------------------- */
  const RESEARCH_ICONS = {
    capsid:
      '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="16,4 26.5,10 26.5,22 16,28 5.5,22 5.5,10"/><polygon points="16,9.5 21.8,13 21.8,19 16,22.5 10.2,19 10.2,13"/><path d="M16,4v5.5M26.5,10l-4.7,3M26.5,22l-4.7-3M16,28v-5.5M5.5,22l4.7-3M5.5,10l4.7,3"/></svg>',
    helix:
      '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4.5 C9.5 12, 22.5 12, 22.5 16 C22.5 20, 9.5 20, 9.5 27.5"/><path d="M22.5 4.5 C22.5 12, 9.5 12, 9.5 16 C9.5 20, 22.5 20, 22.5 27.5"/><line x1="11.5" y1="8.5" x2="20.5" y2="8.5"/><line x1="13" y1="12" x2="19" y2="12"/><line x1="13" y1="20" x2="19" y2="20"/><line x1="11.5" y1="23.5" x2="20.5" y2="23.5"/></svg>',
    receptor:
      '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27V15"/><path d="M16 15L9.5 8.5M16 15L22.5 8.5"/><circle cx="8" cy="7" r="2.5"/><circle cx="24" cy="7" r="2.5"/><path d="M5 19c3.5-1.5 7.5-1.5 11 0s7.5 1.5 11 0" stroke-dasharray="2.5 2.5"/></svg>',
    integration:
      '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h7.5l2.5-6 4 12 2.5-6H28"/><circle cx="16" cy="16" r="10.5" stroke-dasharray="3 3"/></svg>',
    network:
      '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="9" r="2.2"/><circle cx="6.5" cy="23" r="2.2"/><circle cx="16" cy="6.5" r="2.2"/><circle cx="16" cy="16" r="2.4"/><circle cx="16" cy="25.5" r="2.2"/><circle cx="25.5" cy="11.5" r="2.2"/><circle cx="25.5" cy="20.5" r="2.2"/><path d="M8.6 8.5L13.9 7M8.6 10.2L13.9 14.8M8.6 21.8L13.9 17.2M8.6 23.5L13.9 25M18.1 7.4L23.5 10.6M18.3 15.2L23.5 12.4M18.3 16.8L23.5 19.6M18.1 24.6L23.5 21.4"/></svg>',
    oncology:
      '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="10.5"/><circle cx="16" cy="16" r="4.5"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5"/></svg>'
  };

  const UI_ICONS = {
    cv: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/></svg>',
    github: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
    scholar: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/></svg>',
    orcid: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="8.5" cy="8.2" r="0.9" fill="currentColor" stroke="none"/><line x1="8.5" y1="10.8" x2="8.5" y2="16.2" stroke-linecap="round"/><path d="M12 16.2V10.8h2.2a2.7 2.7 0 0 1 0 5.4H12z" stroke-linejoin="round"/></svg>',
    copy: '<svg class="icon-copy" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><svg class="icon-check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    ext: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    cite: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>'
  };

  function pillToneClass(accent) {
    if (accent === "crimson" || accent === "ruby") return "lg-pill--ruby";
    if (accent === "teal") return "lg-pill--teal";
    if (accent === "cyan") return "lg-pill--cyan";
    if (accent === "gold") return "lg-pill--gold";
    return "";
  }

  function buildPillLink(label, url, iconSvg, extraCls, placeholderKey) {
    if (isPlaceholder(url)) {
      return (
        '<button type="button" class="lg-pill ' + extraCls + ' lg-pill--placeholder" data-placeholder-edit="' +
        escapeHtml(placeholderKey) + '">' + iconSvg + "<span>" + escapeHtml(label) + "</span></button>"
      );
    }
    return (
      '<a href="' + escapeHtml(url) + '" class="lg-pill ' + extraCls + '" target="_blank" rel="noopener noreferrer">' +
      iconSvg + "<span>" + escapeHtml(label) + "</span></a>"
    );
  }

  /* --------------------------------------------------------------------------
     3. Hydrate Unified 3-Tier Liquid Glass DOM From window.SITE_DATA
     -------------------------------------------------------------------------- */
  function hydrateSite() {
    if (!DATA) return;
    const p = DATA.profile;
    const cin = DATA.cinematic || {};

    if (DATA.meta && DATA.meta.siteTitle) document.title = DATA.meta.siteTitle;

    const brandName = document.getElementById("brand-name");
    if (brandName) brandName.textContent = p.fullName;

    const navCv = document.getElementById("nav-cv-link");
    if (navCv && p.links.cv) navCv.setAttribute("href", p.links.cv);

    const cueText = document.getElementById("scroll-cue-text");
    if (cueText && cin.scrollPrompt) cueText.textContent = cin.scrollPrompt;

    // Right Chapter Rail
    const railList = document.getElementById("chapter-rail-list");
    if (railList && Array.isArray(cin.chapters)) {
      railList.innerHTML = cin.chapters
        .map(function (c, i) {
          return (
            '<li><a href="#' + escapeHtml(c.id) + '" class="chapter-link' + (i === 0 ? " is-active" : "") +
            '" data-chapter="' + escapeHtml(c.id) + '"><span class="chapter-dot"></span><span class="chapter-code">' +
            escapeHtml(c.code) + "</span><span>" + escapeHtml(c.label) + "</span></a></li>"
          );
        })
        .join("");
    }

    // Chapter 01 Hero
    const statusBadge = document.getElementById("hero-status-badge");
    if (statusBadge) {
      statusBadge.innerHTML =
        '<span class="status-dot" aria-hidden="true"></span><span>' + escapeHtml(p.statusBadge) + "</span>";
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
      heroBio.innerHTML = p.bio.map(function (s) { return "<p>" + escapeHtml(s) + "</p>"; }).join("");
    }

    const portrait = document.getElementById("hero-portrait");
    if (portrait && p.photo) {
      portrait.setAttribute("src", p.photo.src);
      portrait.setAttribute("alt", p.photo.alt || p.fullName);
      portrait.addEventListener("error", function () {
        if (portrait.getAttribute("src") !== p.photo.fallback) portrait.setAttribute("src", p.photo.fallback);
      });
    }

    const metrics = document.getElementById("hero-metrics");
    if (metrics && Array.isArray(p.highlights)) {
      metrics.innerHTML = p.highlights
        .map(function (h) {
          return (
            '<div class="metric-tile lg-pill"><span class="metric-val">' + escapeHtml(h.value) +
            '</span><span class="metric-lbl">' + escapeHtml(h.label) + "</span></div>"
          );
        })
        .join("");
    }

    const orcidChip = document.getElementById("hero-orcid-chip");
    if (orcidChip) {
      if (isPlaceholder(p.links.orcid)) {
        orcidChip.textContent = "[ADD ORCID]";
        orcidChip.setAttribute("href", "#contact");
      } else {
        orcidChip.textContent = p.links.orcidId || "ORCID";
        orcidChip.setAttribute("href", p.links.orcid);
      }
    }

    const heroActions = document.getElementById("hero-actions");
    if (heroActions) {
      heroActions.innerHTML =
        buildPillLink("Download CV", p.links.cv, UI_ICONS.cv, "lg-pill--ruby", "profile.links.cv") +
        buildPillLink("GitHub", p.links.github, UI_ICONS.github, "", "profile.links.github") +
        buildPillLink("LinkedIn", p.links.linkedin, UI_ICONS.linkedin, "", "profile.links.linkedin") +
        buildPillLink("Google Scholar", p.links.scholar, UI_ICONS.scholar, "", "profile.links.scholar") +
        buildPillLink("ORCID", p.links.orcid, UI_ICONS.orcid, "", "profile.links.orcid") +
        '<button type="button" class="lg-pill" data-copy-email="' + escapeHtml(p.email) + '">' +
        UI_ICONS.copy + '<span class="copy-label">Copy Email</span></button>';
    }

    // Chapter 02 Exploded-View Beat Deck & 6 Research Cards
    const byId = Object.create(null);
    (DATA.researchInterests || []).forEach(function (r) { byId[r.id] = r; });

    const beatDeck = document.getElementById("act2-beat-deck");
    if (beatDeck && Array.isArray(cin.act2Beats)) {
      beatDeck.innerHTML = cin.act2Beats
        .map(function (b, idx) {
          const minis = (b.interestIds || [])
            .map(function (id) {
              const ri = byId[id];
              if (!ri) return "";
              return (
                '<div class="beat-mini-track lg-card"><h4>' + escapeHtml(ri.title) +
                "</h4><p>" + escapeHtml(ri.description) + "</p></div>"
              );
            })
            .join("");
          return (
            '<article class="beat-card lg-shell' + (idx === 0 ? " is-active" : "") + '" data-beat-index="' + idx + '">' +
            '<span class="beat-tag">' + escapeHtml(b.step) + " &bull; " + escapeHtml(b.eyebrow) + "</span>" +
            '<h3 class="beat-title">' + escapeHtml(b.title) + "</h3>" +
            '<p class="beat-summary">' + escapeHtml(b.summary) + "</p>" +
            '<div class="beat-tracks-list">' + minis + "</div></article>"
          );
        })
        .join("");
    }

    const rGrid = document.getElementById("research-grid");
    if (rGrid && Array.isArray(DATA.researchInterests)) {
      rGrid.innerHTML = DATA.researchInterests
        .map(function (item) {
          const iconSvg = RESEARCH_ICONS[item.icon] || RESEARCH_ICONS.helix;
          const tags = (item.tags || [])
            .map(function (t) { return '<li class="lg-pill lg-pill--xs lg-pill--mono">' + escapeHtml(t) + "</li>"; })
            .join("");
          return (
            '<article class="lg-card lg-tilt research-card reveal">' +
            '<div class="research-card-top"><div class="research-icon lg-pill ' + pillToneClass(item.accent) +
            '" aria-hidden="true">' + iconSvg + '</div><span class="research-num">' + escapeHtml(item.index || "") + "</span></div>" +
            '<h4 class="card-title">' + escapeHtml(item.title) + "</h4>" +
            '<p class="card-text">' + escapeHtml(item.description) + "</p>" +
            '<ul class="mini-tags">' + tags + "</ul></article>"
          );
        })
        .join("");
    }

    // Chapter 03 Flagship Multi-Omics Showcase + Project Archive
    const flagship = (DATA.projects || []).find(function (pr) { return pr.featured; });
    if (flagship) {
      const ft = document.getElementById("projects-heading");
      if (ft) ft.textContent = flagship.title;
      const fd = document.getElementById("flagship-desc");
      if (fd) fd.textContent = flagship.description;
      const ftags = document.getElementById("flagship-tags");
      if (ftags && Array.isArray(flagship.tags)) {
        ftags.innerHTML = flagship.tags
          .map(function (t, i) {
            const tone = i === 0 ? "lg-pill--ruby" : t.indexOf("SHA") !== -1 ? "lg-pill--teal" : "";
            return '<li class="lg-pill ' + tone + ' lg-pill--xs lg-pill--mono">' + escapeHtml(t) + "</li>";
          })
          .join("");
      }
    }

    const countersEl = document.getElementById("flagship-counters");
    if (countersEl && Array.isArray(cin.flagshipCounters)) {
      countersEl.innerHTML = cin.flagshipCounters
        .map(function (c) {
          if (c.format === "static") {
            return (
              '<div class="counter-tile lg-pill"><span class="counter-val">' + escapeHtml(c.text) +
              '</span><span class="counter-lbl">' + escapeHtml(c.label) + "</span></div>"
            );
          }
          const init = c.format === "comma" ? Number(c.target).toLocaleString("en-US") : String(c.target);
          return (
            '<div class="counter-tile lg-pill"><span class="counter-val" data-counter-target="' + escapeHtml(c.target) +
            '" data-counter-suffix="' + escapeHtml(c.suffix || "") +
            '" data-counter-format="' + escapeHtml(c.format || "int") + '">' +
            escapeHtml(init + (c.suffix || "")) + '</span><span class="counter-lbl">' + escapeHtml(c.label) + "</span></div>"
          );
        })
        .join("");
    }

    const pFilters = document.getElementById("project-filters");
    if (pFilters && Array.isArray(DATA.projectFilters)) {
      pFilters.innerHTML = DATA.projectFilters
        .map(function (f, i) {
          return (
            '<button type="button" class="filter-pill lg-pill lg-pill--sm' + (i === 0 ? " is-active" : "") +
            '" data-filter="' + escapeHtml(f.key) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' +
            escapeHtml(f.label) + "</button>"
          );
        })
        .join("");
    }

    const pGrid = document.getElementById("projects-grid");
    if (pGrid && Array.isArray(DATA.projects)) {
      pGrid.innerHTML = DATA.projects
        .map(function (proj) {
          const isFeat = Boolean(proj.featured);
          const isPh = Boolean(proj.editablePlaceholder);
          const live = !isPlaceholder(proj.repoUrl);
          const cats = (proj.categories || []).join(" ");

          const badges = isFeat
            ? '<span class="lg-pill lg-pill--ruby lg-pill--xs">' + escapeHtml(proj.badge) +
              '</span><span class="lg-pill lg-pill--teal lg-pill--xs lg-pill--mono">' + escapeHtml(proj.secondaryBadge || "") + "</span>"
            : '<span class="lg-pill lg-pill--xs">' + escapeHtml(proj.badge || "Project") + "</span>";

          const tags = (proj.tags || [])
            .map(function (t, i) {
              const tone = isFeat && i === 0 ? "lg-pill--ruby" : isFeat && t.indexOf("SHA") !== -1 ? "lg-pill--teal" : "";
              return '<li class="lg-pill ' + tone + ' lg-pill--xs lg-pill--mono">' + escapeHtml(t) + "</li>";
            })
            .join("");

          const titleInner = live
            ? '<a href="' + escapeHtml(proj.repoUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(proj.title) + "</a>"
            : escapeHtml(proj.title);

          const extBtn = live
            ? '<a href="' + escapeHtml(proj.repoUrl) + '" class="lg-pill lg-pill--icon" target="_blank" rel="noopener noreferrer" aria-label="Open ' + escapeHtml(proj.title) + '">' + UI_ICONS.ext + "</a>"
            : '<button type="button" class="lg-pill lg-pill--icon lg-pill--placeholder" data-placeholder-edit="projects (' + escapeHtml(proj.id) + ')" aria-label="Edit project URL">' + UI_ICONS.ext + "</button>";

          let links = "";
          if (live) {
            links += '<a href="' + escapeHtml(proj.repoUrl) + '" class="lg-pill lg-pill--teal lg-pill--sm" target="_blank" rel="noopener noreferrer"><span>GitHub Repository</span><span aria-hidden="true">&rarr;</span></a>';
            if (proj.docsUrl && !isPlaceholder(proj.docsUrl)) {
              links += '<a href="' + escapeHtml(proj.docsUrl) + '" class="lg-pill lg-pill--sm" target="_blank" rel="noopener noreferrer"><span>Reproducibility README</span></a>';
            }
          } else {
            links += '<button type="button" class="lg-pill lg-pill--sm lg-pill--placeholder" data-placeholder-edit="projects (' + escapeHtml(proj.id) + ')"><span>Edit in assets/js/site-data.js</span><span aria-hidden="true">&rarr;</span></button>';
          }

          return (
            '<article class="lg-card lg-tilt project-card' +
            (isFeat ? " project-card--featured" : "") +
            (isPh ? " project-card--placeholder" : "") +
            ' reveal" data-categories="' + escapeHtml(cats) + '">' +
            '<div class="project-card-top"><div class="project-badges">' + badges + "</div>" + extBtn + "</div>" +
            '<h4 class="project-title">' + titleInner + "</h4>" +
            '<p class="project-desc">' + escapeHtml(proj.description) + "</p>" +
            '<ul class="tag-list">' + tags + "</ul>" +
            '<div class="project-links">' + links + "</div></article>"
          );
        })
        .join("");
    }

    // Chapter 04.1 Publications & Presentations
    const pubScholar = document.getElementById("pub-scholar-link");
    if (pubScholar) {
      if (isPlaceholder(p.links.scholar)) {
        pubScholar.setAttribute("href", "#publications");
        pubScholar.setAttribute("data-placeholder-edit", "profile.links.scholar");
        pubScholar.removeAttribute("target");
      } else {
        pubScholar.setAttribute("href", p.links.scholar);
      }
    }

    const pubFilters = document.getElementById("publication-filters");
    if (pubFilters && Array.isArray(DATA.publicationFilters)) {
      pubFilters.innerHTML = DATA.publicationFilters
        .map(function (f, i) {
          return (
            '<button type="button" class="filter-pill lg-pill lg-pill--sm' + (i === 0 ? " is-active" : "") +
            '" data-filter="' + escapeHtml(f.key) + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' +
            escapeHtml(f.label) + "</button>"
          );
        })
        .join("");
    }

    const pubList = document.getElementById("publications-list");
    if (pubList && Array.isArray(DATA.publications)) {
      pubList.innerHTML = DATA.publications
        .map(function (pub) {
          const doiBtn = isPlaceholder(pub.doiUrl)
            ? '<button type="button" class="lg-pill lg-pill--xs lg-pill--placeholder" data-placeholder-edit="publications.' + escapeHtml(pub.id) + '.doiUrl"><span>DOI: ' + escapeHtml(pub.doiLabel || "[ADD DOI]") + "</span></button>"
            : '<a href="' + escapeHtml(pub.doiUrl) + '" class="lg-pill lg-pill--xs" target="_blank" rel="noopener noreferrer"><span>DOI: ' + escapeHtml(pub.doiLabel || "Link") + "</span></a>";
          const paperBtn = isPlaceholder(pub.paperUrl)
            ? '<button type="button" class="lg-pill lg-pill--xs lg-pill--placeholder" data-placeholder-edit="publications.' + escapeHtml(pub.id) + '.paperUrl"><span>Paper / Preprint</span></button>'
            : '<a href="' + escapeHtml(pub.paperUrl) + '" class="lg-pill lg-pill--xs" target="_blank" rel="noopener noreferrer"><span>Paper</span></a>';
          const codeBtn = pub.codeUrl && !isPlaceholder(pub.codeUrl)
            ? '<a href="' + escapeHtml(pub.codeUrl) + '" class="lg-pill lg-pill--xs" target="_blank" rel="noopener noreferrer"><span>Code</span></a>'
            : "";

          return (
            '<li class="pub-item" data-group="publications" data-cite-id="' + escapeHtml(pub.id) + '">' +
            '<div class="pub-year">' + escapeHtml(pub.year) + "</div>" +
            '<div class="pub-body"><div class="pub-meta-top">' +
            '<span class="lg-pill ' + pillToneClass(pub.statusTone || "teal") + ' lg-pill--xs">' + escapeHtml(pub.status) + "</span>" +
            '<span class="pub-venue">' + escapeHtml(pub.venue) + "</span></div>" +
            '<h4 class="pub-title">' + escapeHtml(pub.title) + "</h4>" +
            '<p class="pub-authors">' + formatAuthors(pub.authors) + "</p>" +
            '<div class="pub-actions">' + paperBtn + codeBtn + doiBtn +
            '<button type="button" class="lg-pill lg-pill--teal lg-pill--xs" data-open-cite="' + escapeHtml(pub.id) + '">' +
            UI_ICONS.cite + "<span>Copy BibTeX</span></button></div></div></li>"
          );
        })
        .join("");
    }

    const presList = document.getElementById("presentations-list");
    if (presList && Array.isArray(DATA.presentations)) {
      presList.innerHTML = DATA.presentations
        .map(function (pr) {
          const slidesBtn = isPlaceholder(pr.slidesUrl)
            ? '<button type="button" class="lg-pill lg-pill--xs lg-pill--placeholder" data-placeholder-edit="presentations.' + escapeHtml(pr.id) + '.slidesUrl"><span>Poster / Slides</span></button>'
            : '<a href="' + escapeHtml(pr.slidesUrl) + '" class="lg-pill lg-pill--xs" target="_blank" rel="noopener noreferrer"><span>Poster / Slides</span></a>';
          return (
            '<li class="pub-item" data-group="presentations" data-cite-id="' + escapeHtml(pr.id) + '">' +
            '<div class="pub-year">' + escapeHtml(pr.year) + "</div>" +
            '<div class="pub-body"><div class="pub-meta-top">' +
            '<span class="lg-pill lg-pill--cyan lg-pill--xs">' + escapeHtml(pr.status) + "</span>" +
            '<span class="pub-venue">' + escapeHtml(pr.venue) + "</span></div>" +
            '<h4 class="pub-title">' + escapeHtml(pr.title) + "</h4>" +
            '<p class="pub-authors">' + formatAuthors(pr.authors) + "</p>" +
            '<div class="pub-actions">' + slidesBtn +
            '<button type="button" class="lg-pill lg-pill--teal lg-pill--xs" data-open-cite="' + escapeHtml(pr.id) + '">' +
            UI_ICONS.cite + "<span>Copy BibTeX</span></button></div></div></li>"
          );
        })
        .join("");
    }

    // Chapter 04.2 Education, Work Experience & Honors
    const eduList = document.getElementById("education-list");
    if (eduList && Array.isArray(DATA.education)) {
      eduList.innerHTML = DATA.education
        .map(function (ed) {
          return (
            '<li class="timeline-item"><span class="timeline-node timeline-node--ruby" aria-hidden="true"></span>' +
            '<div class="timeline-date">' + escapeHtml(ed.period) + "</div>" +
            '<h4 class="timeline-role">' + escapeHtml(ed.degree) + "</h4>" +
            '<p class="timeline-org">' + escapeHtml(ed.institution) + (ed.location ? " &middot; " + escapeHtml(ed.location) : "") + "</p>" +
            (ed.metric ? '<span class="lg-pill lg-pill--ruby lg-pill--xs lg-pill--mono">' + escapeHtml(ed.metric) + "</span>" : "") +
            (ed.details ? '<p class="timeline-detail">' + escapeHtml(ed.details) + "</p>" : "") + "</li>"
          );
        })
        .join("");
    }

    const expList = document.getElementById("experience-list");
    if (expList && Array.isArray(DATA.experience)) {
      expList.innerHTML = DATA.experience
        .map(function (ex) {
          return (
            '<li class="timeline-item"><span class="timeline-node timeline-node--teal" aria-hidden="true"></span>' +
            '<div class="timeline-date">' + escapeHtml(ex.period) + "</div>" +
            '<h4 class="timeline-role">' + escapeHtml(ex.role) + "</h4>" +
            '<p class="timeline-org">' + escapeHtml(ex.organization) + (ex.location ? " &middot; " + escapeHtml(ex.location) : "") + "</p>" +
            '<p class="timeline-detail">' + escapeHtml(ex.highlights) + "</p></li>"
          );
        })
        .join("");
    }

    const hGrid = document.getElementById("honors-grid");
    if (hGrid && Array.isArray(DATA.honorsAndCertificates)) {
      hGrid.innerHTML = DATA.honorsAndCertificates
        .map(function (hc, i) {
          const isPh = Boolean(hc.editablePlaceholder);
          const hasUrl = !isPlaceholder(hc.url);
          const tone = hc.type.indexOf("Honor") !== -1 ? "lg-pill--gold" : "lg-pill--cyan";
          const linkHtml = hasUrl
            ? '<a href="' + escapeHtml(hc.url) + '" class="lg-pill lg-pill--teal lg-pill--xs" target="_blank" rel="noopener noreferrer"><span>Verify Credential</span><span aria-hidden="true">&nearr;</span></a>'
            : '<button type="button" class="lg-pill lg-pill--xs lg-pill--placeholder" data-placeholder-edit="honorsAndCertificates[' + i + ']"><span>Add Link in site-data.js</span><span aria-hidden="true">&rarr;</span></button>';
          return (
            '<article class="lg-card lg-tilt honor-card' + (isPh ? " honor-card--placeholder" : "") + '">' +
            '<div class="honor-top"><span class="lg-pill ' + tone + ' lg-pill--xs">' + escapeHtml(hc.type) +
            '</span><span class="honor-year">' + escapeHtml(hc.year) + "</span></div>" +
            '<h4 class="honor-title">' + escapeHtml(hc.title) + "</h4>" +
            '<p class="honor-issuer">' + escapeHtml(hc.issuer) + "</p><div>" + linkHtml + "</div></article>"
          );
        })
        .join("");
    }

    // Chapter 04.3 Skills & Languages
    const techList = document.getElementById("technical-skills-list");
    if (techList && DATA.skills && Array.isArray(DATA.skills.technical)) {
      techList.innerHTML = DATA.skills.technical
        .map(function (sk) {
          return (
            '<li class="lg-pill lg-pill--sm' + (sk.editablePlaceholder ? " lg-pill--placeholder lg-pill--mono" : "") + '">' +
            escapeHtml(sk.label) + "</li>"
          );
        })
        .join("");
    }

    const langList = document.getElementById("languages-list");
    if (langList && DATA.skills && Array.isArray(DATA.skills.languages)) {
      langList.innerHTML = DATA.skills.languages
        .map(function (lg) {
          const pct = clamp(Number(lg.percent) || 100, 0, 100);
          return (
            '<li class="language-item"><div class="language-row"><span class="language-name">' + escapeHtml(lg.name) +
            '</span><span class="language-level">' + escapeHtml(lg.level) + "</span></div>" +
            '<div class="lang-track lg-pill" role="progressbar" aria-label="' + escapeHtml(lg.name) +
            ' proficiency" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
            '<span class="lang-fill" style="--fill:' + pct + '%"></span></div></li>'
          );
        })
        .join("");
    }

    const softList = document.getElementById("soft-skills-list");
    if (softList && DATA.skills && Array.isArray(DATA.skills.softSkills)) {
      softList.innerHTML = DATA.skills.softSkills
        .map(function (ss) {
          return '<div class="soft-skill-item lg-card"><h4>' + escapeHtml(ss.title) + "</h4><p>" + escapeHtml(ss.detail) + "</p></div>";
        })
        .join("");
    }

    // Chapter 04.4 References, Contact & Footer
    const refS = document.getElementById("references-statement");
    if (refS && DATA.references) refS.textContent = DATA.references.statement;
    const refP = document.getElementById("references-privacy-note");
    if (refP && DATA.references) refP.textContent = DATA.references.privacyNote;
    const cHead = document.getElementById("contact-heading");
    if (cHead && DATA.contact) cHead.textContent = DATA.contact.heading;
    const cSum = document.getElementById("contact-summary");
    if (cSum && DATA.contact) cSum.textContent = DATA.contact.summary;

    const emailText = document.getElementById("contact-email-text");
    if (emailText) emailText.textContent = p.email;
    const copyBtn = document.getElementById("contact-copy-email-btn");
    if (copyBtn) copyBtn.setAttribute("data-copy-email", p.email);
    const mailtoLink = document.getElementById("contact-mailto-link");
    if (mailtoLink) mailtoLink.setAttribute("href", "mailto:" + p.email);

    const contactLinks = document.getElementById("contact-links");
    if (contactLinks) {
      contactLinks.innerHTML =
        buildPillLink("GitHub", p.links.github, UI_ICONS.github, "lg-pill--sm", "profile.links.github") +
        buildPillLink("LinkedIn", p.links.linkedin, UI_ICONS.linkedin, "lg-pill--sm", "profile.links.linkedin") +
        buildPillLink("Google Scholar", p.links.scholar, UI_ICONS.scholar, "lg-pill--sm", "profile.links.scholar") +
        buildPillLink("ORCID", p.links.orcid, UI_ICONS.orcid, "lg-pill--sm", "profile.links.orcid") +
        buildPillLink("CV (PDF)", p.links.cv, UI_ICONS.cv, "lg-pill--sm", "profile.links.cv");
    }

    const fCopy = document.getElementById("footer-copy");
    if (fCopy && DATA.meta) {
      fCopy.innerHTML = "&copy; " + escapeHtml(DATA.meta.copyrightYear) + " " + escapeHtml(DATA.meta.copyrightName) + " &bull; Hosted on GitHub Pages";
    }
  }

  /* --------------------------------------------------------------------------
     4. Sliding Liquid-Glass Active Nav Capsule + Dual-Theme Sync
     -------------------------------------------------------------------------- */
  function positionNavGlider(activeLink) {
    if (!navGlider || !activeLink || window.innerWidth <= 860) return;
    navGlider.style.width = activeLink.offsetWidth + "px";
    navGlider.style.transform = "translate3d(" + activeLink.offsetLeft + "px, 0, 0)";
    navGlider.style.opacity = "1";
  }

  function applyTheme(themeName) {
    const theme = themeName === "light" ? "light" : "dark";
    root.setAttribute("data-theme", theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#EDF2F8" : "#03050B");

    if (themeToggle) {
      const isDay = theme === "light";
      themeToggle.setAttribute("aria-pressed", String(isDay));
      themeToggle.setAttribute(
        "aria-label",
        isDay ? "Switch to Cryo-EM Obsidian Night theme" : "Switch to Alabaster Optical Glass Day theme"
      );
    }

    if (window.Scene3D && typeof window.Scene3D.setTheme === "function") {
      window.Scene3D.setTheme(theme);
    }

    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
  }

  /* --------------------------------------------------------------------------
     5. Chapter 02 Exploded-View Beat Switcher & Rolling Counters
     -------------------------------------------------------------------------- */
  function setAct2Beat(beatIdx) {
    const idx = clamp(Number(beatIdx) || 0, 0, 2);
    activeBeatIndex = idx;

    document.querySelectorAll("#act2-beat-deck .beat-card").forEach(function (c) {
      c.classList.toggle("is-active", Number(c.dataset.beatIndex) === idx);
    });
    document.querySelectorAll(".beat-step[data-jump-beat]").forEach(function (b) {
      b.classList.toggle("is-active", Number(b.dataset.jumpBeat) === idx);
    });

    const hudEl = document.getElementById("act2-hud-callouts");
    const beats = DATA && DATA.cinematic && DATA.cinematic.act2Beats;
    if (hudEl && Array.isArray(beats) && beats[idx]) {
      hudEl.innerHTML = (beats[idx].callouts || [])
        .map(function (co) {
          return (
            '<div class="hud-callout lg-pill"><span class="hud-code">' +
            escapeHtml(co.code) + "</span><span>" + escapeHtml(co.label) + "</span></div>"
          );
        })
        .join("");
    }
  }

  function triggerRollingCounters() {
    if (countersStarted) return;
    countersStarted = true;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const els = Array.from(document.querySelectorAll("[data-counter-target]"));
    if (reduced || els.length === 0) return;

    const t0 = performance.now();
    const dur = 1250;
    function step(now) {
      const t = clamp((now - t0) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      els.forEach(function (el) {
        const target = Number(el.dataset.counterTarget) || 0;
        const suffix = el.dataset.counterSuffix || "";
        const fmt = el.dataset.counterFormat || "int";
        const v = Math.round(target * eased);
        el.textContent = (fmt === "comma" ? v.toLocaleString("en-US") : String(v)) + suffix;
      });
      if (t < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  /* --------------------------------------------------------------------------
     6. Spring-Damped 4-Chapter Scroll Choreographer (Zero Scroll-Hijacking)
     -------------------------------------------------------------------------- */
  function startChoreographer() {
    const ch1Track = document.getElementById("about");
    const heroKinetic = document.getElementById("hero-kinetic-wrap");
    const scrollCue = document.getElementById("scroll-cue");
    const ch2Track = document.getElementById("act2-track");
    const explodeFill = document.getElementById("act2-explode-fill");
    const explodePct = document.getElementById("act2-explode-pct");
    const ch3Track = document.getElementById("act3-track");
    const spineWrap = document.getElementById("spine-timeline-wrap");
    const spineFill = document.getElementById("timeline-spine-fill");
    const chapterLinks = Array.from(document.querySelectorAll(".chapter-link[data-chapter]"));

    const navSections = navLinks.map(function (l) { return document.getElementById(l.dataset.section); }).filter(Boolean);
    const chSections = chapterLinks.map(function (l) { return document.getElementById(l.dataset.chapter); }).filter(Boolean);

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scrollTarget = window.scrollY || window.pageYOffset || 0;
    let scrollCurrent = scrollTarget;
    let lastActiveNavId = "";

    function setActiveNav(id) {
      if (id === lastActiveNavId) return;
      lastActiveNavId = id;
      let activeEl = null;
      navLinks.forEach(function (l) {
        const match = l.dataset.section === id;
        l.classList.toggle("is-active", match);
        if (match) {
          l.setAttribute("aria-current", "location");
          activeEl = l;
        } else {
          l.removeAttribute("aria-current");
        }
      });
      if (activeEl) positionNavGlider(activeEl);
    }

    function setActiveChapter(id) {
      chapterLinks.forEach(function (l) {
        l.classList.toggle("is-active", l.dataset.chapter === id);
      });
    }

    function measureTrack(el, y) {
      if (!el) return { p: 0, raw: 0 };
      const top = el.offsetTop;
      const travel = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = (y - top) / travel;
      return { p: clamp(raw, 0, 1), raw: raw };
    }

    window.addEventListener("scroll", function () {
      scrollTarget = window.scrollY || window.pageYOffset || 0;
    }, { passive: true });

    window.addEventListener("resize", function () {
      const curr = navLinks.find(function (l) { return l.classList.contains("is-active"); });
      if (curr) positionNavGlider(curr);
    }, { passive: true });

    document.querySelectorAll(".beat-step[data-jump-beat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = Number(btn.dataset.jumpBeat) || 0;
        if (window.innerWidth < 768 || reducedMotion || !ch2Track) {
          setAct2Beat(idx);
          return;
        }
        const travel = Math.max(1, ch2Track.offsetHeight - window.innerHeight);
        const frac = idx === 0 ? 0.14 : idx === 1 ? 0.48 : 0.82;
        window.scrollTo({ top: ch2Track.offsetTop + travel * frac, behavior: "smooth" });
      });
    });

    function frame() {
      if (reducedMotion) {
        scrollCurrent = scrollTarget;
      } else {
        scrollCurrent += (scrollTarget - scrollCurrent) * 0.08;
        if (Math.abs(scrollTarget - scrollCurrent) < 0.25) scrollCurrent = scrollTarget;
      }

      const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const globalP = clamp(scrollCurrent / maxDoc, 0, 1);

      if (scrollProgressEl) scrollProgressEl.style.transform = "scaleX(" + globalP.toFixed(4) + ")";
      if (chapterRailFill) chapterRailFill.style.transform = "scaleY(" + globalP.toFixed(4) + ")";
      if (scrollCue) scrollCue.classList.toggle("is-hidden-cue", scrollCurrent > 40);

      const desktopScrub = window.innerWidth >= 768 && !reducedMotion;
      const a1 = measureTrack(ch1Track, scrollCurrent);
      const a2 = measureTrack(ch2Track, scrollCurrent);
      const a3 = measureTrack(ch3Track, scrollCurrent);

      // Chapter 01 Hero fly-through fade & lift
      if (heroKinetic) {
        if (desktopScrub) {
          const fade = smoothstep(0.45, 0.96, a1.p);
          heroKinetic.style.opacity = (1 - fade).toFixed(3);
          heroKinetic.style.transform =
            "translate3d(0," + (-fade * 44).toFixed(1) + "px,0) scale(" + (1 - fade * 0.05).toFixed(4) + ")";
        } else {
          heroKinetic.style.opacity = "1";
          heroKinetic.style.transform = "none";
        }
      }

      // Chapter 02 Exploded-View Beats & Telemetry Readout
      if (ch2Track && desktopScrub) {
        const desired = a2.p < 0.33 ? 0 : a2.p < 0.66 ? 1 : 2;
        if (desired !== activeBeatIndex && a2.raw > -0.25 && a2.raw < 1.25) setAct2Beat(desired);
        const expVal = smoothstep(0.22, 0.56, a2.p);
        if (explodeFill) explodeFill.style.transform = "scaleX(" + expVal.toFixed(4) + ")";
        if (explodePct) explodePct.textContent = String(Math.round(expVal * 100)).padStart(2, "0") + "%";
      } else {
        const expFb = activeBeatIndex === 1 ? 0.92 : activeBeatIndex === 2 ? 1.0 : 0.16;
        if (explodeFill) explodeFill.style.transform = "scaleX(" + expFb + ")";
        if (explodePct) explodePct.textContent = String(Math.round(expFb * 100)).padStart(2, "0") + "%";
      }

      // Chapter 03 Rolling Counters
      if (ch3Track && !countersStarted) {
        if (ch3Track.getBoundingClientRect().top < window.innerHeight * 0.72) triggerRollingCounters();
      }

      // Chapter 04 Glowing Vertical Timeline Spine
      if (spineWrap && spineFill) {
        const sr = spineWrap.getBoundingClientRect();
        const sp = clamp((window.innerHeight * 0.72 - sr.top) / Math.max(1, sr.height), 0, 1);
        spineFill.style.transform = "scaleY(" + sp.toFixed(4) + ")";
      }

      // Continuous blended chapter weights into WebGL2 GPU Engine
      const midY = scrollCurrent + window.innerHeight * 0.5;
      const pubEl = document.getElementById("publications");
      const pubTop = pubEl ? pubEl.offsetTop : maxDoc;

      const t01 = ch2Track ? smoothstep(ch2Track.offsetTop - window.innerHeight * 0.55, ch2Track.offsetTop + window.innerHeight * 0.15, midY) : 0;
      const t12 = ch3Track ? smoothstep(ch3Track.offsetTop - window.innerHeight * 0.55, ch3Track.offsetTop + window.innerHeight * 0.15, midY) : 0;
      const t23 = smoothstep(pubTop - window.innerHeight * 0.55, pubTop + window.innerHeight * 0.15, midY);

      if (window.Scene3D && typeof window.Scene3D.setTimeline === "function") {
        window.Scene3D.setTimeline([1 - t01, t01 * (1 - t12), t12 * (1 - t23), t23], [a1.p, a2.p, a3.p, globalP]);
      }

      // Scroll-Spy for Floating Nav Glider & Right Chapter Rail
      const nearBottom = scrollTarget + window.innerHeight >= document.documentElement.scrollHeight - 40;
      if (navSections.length > 0) {
        if (nearBottom) {
          setActiveNav(navSections[navSections.length - 1].id);
        } else {
          let activeId = navSections[0].id;
          for (let i = 0; i < navSections.length; i++) {
            if (navSections[i].getBoundingClientRect().top <= 160) activeId = navSections[i].id;
          }
          setActiveNav(activeId);
        }
      }

      if (chSections.length > 0) {
        if (nearBottom) {
          setActiveChapter(chSections[chSections.length - 1].id);
        } else {
          let activeCh = chSections[0].id;
          for (let i = 0; i < chSections.length; i++) {
            if (chSections[i].getBoundingClientRect().top <= window.innerHeight * 0.42) activeCh = chSections[i].id;
          }
          setActiveChapter(activeCh);
        }
      }

      window.requestAnimationFrame(frame);
    }

    setAct2Beat(0);
    if (navLinks[0]) positionNavGlider(navLinks[0]);
    window.requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------------------
     7. Cursor Caustic Sheen (--mx, --my) & GPU 3D Perspective Tilt
     -------------------------------------------------------------------------- */
  function bindOpticalTilt() {
    const fine =
      window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine) return;

    document.querySelectorAll(".lg-tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        const r = card.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");

        if (window.Scene3D && window.Scene3D.isPaused()) return;
        const rotY = (px - 0.5) * 6.2;
        const rotX = (0.5 - py) * 4.8;
        card.style.transform =
          "perspective(980px) rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg) translateY(-3px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }

  /* --------------------------------------------------------------------------
     8. Filters, Research Grid Toggle, BibTeX Modal, HUD & Drawer Controls
     -------------------------------------------------------------------------- */
  function bindFilters() {
    // Projects
    const pBar = document.getElementById("project-filters");
    const pGrid = document.getElementById("projects-grid");
    const pStat = document.getElementById("projects-filter-status");
    if (pBar && pGrid) {
      const pills = Array.from(pBar.querySelectorAll(".filter-pill"));
      const cards = Array.from(pGrid.querySelectorAll(".project-card"));
      if (pStat) pStat.textContent = "Showing " + cards.length + " of " + cards.length + " projects";

      pills.forEach(function (pill) {
        pill.addEventListener("click", function () {
          const key = pill.dataset.filter || "all";
          let n = 0;
          cards.forEach(function (c) {
            const cats = (c.dataset.categories || "").split(/\s+/).filter(Boolean);
            const show = key === "all" || cats.includes(key);
            c.classList.toggle("is-hidden", !show);
            if (show) { n += 1; c.classList.add("is-visible"); }
          });
          pills.forEach(function (b) {
            const on = b === pill;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-pressed", String(on));
          });
          if (pStat) pStat.textContent = "Showing " + n + " of " + cards.length + (n === 1 ? " project" : " projects");
        });
      });
    }

    // Publications & Presentations
    const pubBar = document.getElementById("publication-filters");
    const pubBlock = document.getElementById("publications-block");
    const presBlock = document.getElementById("presentations-block");
    const pubStat = document.getElementById("publications-filter-status");
    if (pubBar) {
      const pills = Array.from(pubBar.querySelectorAll(".filter-pill"));
      const items = Array.from(document.querySelectorAll("#publications-list .pub-item, #presentations-list .pub-item"));
      if (pubStat) pubStat.textContent = "Showing " + items.length + " of " + items.length + " entries";

      pills.forEach(function (pill) {
        pill.addEventListener("click", function () {
          const key = pill.dataset.filter || "all";
          let vis = 0, pV = 0, prV = 0;
          items.forEach(function (it) {
            const grp = it.dataset.group || "";
            const show = key === "all" || grp === key;
            it.classList.toggle("is-hidden", !show);
            if (show) {
              vis += 1;
              if (grp === "publications") pV += 1;
              if (grp === "presentations") prV += 1;
            }
          });
          if (pubBlock) pubBlock.classList.toggle("is-hidden", pV === 0);
          if (presBlock) presBlock.classList.toggle("is-hidden", prV === 0);
          pills.forEach(function (b) {
            const on = b === pill;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-pressed", String(on));
          });
          if (pubStat) pubStat.textContent = "Showing " + vis + " of " + items.length + (vis === 1 ? " entry" : " entries");
        });
      });
    }

    // Compact / Expand 6-Track Research Grid
    const rToggle = document.getElementById("toggle-research-grid");
    const rLabel = document.getElementById("toggle-research-grid-label");
    const rGrid = document.getElementById("research-grid");
    if (rToggle && rGrid) {
      rToggle.addEventListener("click", function () {
        const compact = rGrid.classList.toggle("is-compact");
        rToggle.setAttribute("aria-expanded", String(!compact));
        if (rLabel) rLabel.textContent = compact ? "Expand Descriptions" : "Compact View";
      });
    }
  }

  function bindCitationModal() {
    const modal = document.getElementById("cite-modal");
    const titleEl = document.getElementById("cite-modal-title");
    const codeEl = document.getElementById("cite-code-content");
    const closeBtn = document.getElementById("cite-modal-close");
    const copyBtn = document.getElementById("cite-copy-btn");
    const copyLabel = document.getElementById("cite-copy-label");
    const dlBtn = document.getElementById("cite-download-btn");
    const tabs = Array.from(document.querySelectorAll("[data-cite-tab]"));
    if (!modal || !DATA) return;

    const map = Object.create(null);
    (DATA.publications || []).concat(DATA.presentations || []).forEach(function (e) { map[e.id] = e; });

    let active = { id: "", title: "", bibtex: "", plain: "", mode: "bibtex" };

    function render() {
      const isBib = active.mode === "bibtex";
      if (codeEl) codeEl.textContent = isBib ? active.bibtex : active.plain;
      tabs.forEach(function (t) {
        const on = t.dataset.citeTab === active.mode;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
      });
      if (copyLabel) copyLabel.textContent = isBib ? "Copy BibTeX" : "Copy Citation";
      if (copyBtn) copyBtn.classList.remove("is-copied");
    }

    function open(id) {
      const entry = map[id];
      if (!entry) return;
      active = { id: entry.id, title: entry.title, bibtex: (entry.bibtex || "").trim(), plain: (entry.citationPlain || "").trim(), mode: "bibtex" };
      if (titleEl) titleEl.textContent = active.title;
      render();
      if (typeof modal.showModal === "function") modal.showModal();
      else modal.setAttribute("open", "");
    }

    function close() {
      if (typeof modal.close === "function") modal.close();
      else modal.removeAttribute("open");
    }

    document.addEventListener("click", function (e) {
      const t = e.target.closest("[data-open-cite]");
      if (t) open(t.getAttribute("data-open-cite"));
    });
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        active.mode = t.dataset.citeTab === "plain" ? "plain" : "bibtex";
        render();
      });
    });
    if (closeBtn) closeBtn.addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });

    if (copyBtn) {
      copyBtn.addEventListener("click", async function () {
        const payload = active.mode === "bibtex" ? active.bibtex : active.plain;
        const ok = await copyText(payload);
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

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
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

  function bindSceneHUDAndDrawer() {
    // Bottom-Right 3D Optical HUD Controls
    const opts = Array.from(document.querySelectorAll("[data-scene-mode]"));
    const motionBtn = document.getElementById("scene-motion-toggle");
    const labels = { auto: "Auto Scroll-Scrubbed", "0": "Optical DNA Helix", "1": "Exploded Lentiviral Vector", "2": "3D Multi-Omics Manifold" };

    opts.forEach(function (opt) {
      opt.addEventListener("click", function () {
        const mode = opt.getAttribute("data-scene-mode") || "auto";
        opts.forEach(function (b) {
          const on = b === opt;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        if (window.Scene3D && typeof window.Scene3D.setManualChapter === "function") {
          window.Scene3D.setManualChapter(mode === "auto" ? -1 : Number(mode));
        }
        showToast("3D Optics: " + (labels[mode] || "Active"));
      });
    });

    if (motionBtn && window.Scene3D) {
      function syncMotion() {
        const p = window.Scene3D.isPaused();
        motionBtn.setAttribute("aria-pressed", String(p));
        motionBtn.setAttribute("aria-label", p ? "Resume 3D motion" : "Pause 3D motion");
      }
      syncMotion();
      motionBtn.addEventListener("click", function () {
        const next = !window.Scene3D.isPaused();
        window.Scene3D.setPaused(next);
        syncMotion();
        showToast(next ? "3D GPU motion paused" : "3D GPU motion resumed");
      });
    }

    // Mobile Liquid Glass Drawer
    if (mobileMenuToggle && primaryNav) {
      function setOpen(open) {
        primaryNav.classList.toggle("is-open", open);
        mobileMenuToggle.setAttribute("aria-expanded", String(open));
      }
      mobileMenuToggle.addEventListener("click", function () {
        setOpen(mobileMenuToggle.getAttribute("aria-expanded") !== "true");
      });
      navLinks.forEach(function (l) { l.addEventListener("click", function () { setOpen(false); }); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
      document.addEventListener("click", function (e) {
        if (primaryNav.classList.contains("is-open") && !primaryNav.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
          setOpen(false);
        }
      });
    }

    // Global Email Copy & Placeholder Hints
    document.addEventListener("click", async function (e) {
      const emailBtn = e.target.closest("[data-copy-email]");
      if (emailBtn) {
        const email = emailBtn.getAttribute("data-copy-email");
        if (!email) return;
        const ok = await copyText(email);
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
        showToast("Editable placeholder — update " + (phBtn.getAttribute("data-placeholder-edit") || "site-data.js") + " in assets/js/site-data.js");
      }
    });
  }

  function bindReveals() {
    const els = Array.from(document.querySelectorAll(".reveal"));
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      els.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    const obs = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            observer.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -36px 0px", threshold: 0.05 }
    );
    els.forEach(function (el) { obs.observe(el); });
  }

  /* --------------------------------------------------------------------------
     9. Bootstrap Everything Cleanly
     -------------------------------------------------------------------------- */
  hydrateSite();

  const canvasEl = document.getElementById("scene-3d-canvas");
  if (canvasEl && window.Scene3D && typeof window.Scene3D.init === "function") {
    window.Scene3D.init(canvasEl);
    const gpuBadge = document.getElementById("gpu-badge");
    if (gpuBadge && typeof window.Scene3D.getBackend === "function") {
      gpuBadge.textContent = window.Scene3D.getBackend() === "webgl2" ? "WebGL2 Optics" : "3D Optics";
    }
  }

  applyTheme(root.getAttribute("data-theme") || "dark");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      showToast(next === "light" ? "Alabaster Optical Glass Studio (Day)" : "Cryo-EM Obsidian Optics (Night)");
    });
  }

  bindSceneHUDAndDrawer();
  bindFilters();
  bindCitationModal();
  bindOpticalTilt();
  bindReveals();
  startChoreographer();
})();
