/**
 * ============================================================================
 * HAMIDREZA SABER — LIQUID GLASS UI & THREE.JS PBR CHOREOGRAPHER (main.js)
 * ============================================================================
 * Local ES module importing Scene3D from ./scene3d.js (zero external CDNs).
 * Hydrates 100% Liquid Glass UI from window.SITE_DATA, drives smooth damped
 * scroll progress (0.07) into Three.js PBR Acts, synchronizes Night/Day HDRI
 * themes, powers cursor caustics, 3D tilt, filters, BibTeX modal & email copy.
 * ============================================================================
 */
import { Scene3D } from "./scene3d.js";

const THEME_KEY = "hs-academic-theme";
const root = document.documentElement;

let DATA = null;
let scrollProgressEl = null;
let chapterRailFill = null;
let navGlider = null;
let themeToggle = null;
let mobileMenuToggle = null;
let primaryNav = null;
let navLinks = [];
let toastEl = null;

let toastTimer = null;
let activeBeatIndex = 0;
let countersStarted = false;

/* ----------------------------------------------------------------------------
   1. Helpers
   ---------------------------------------------------------------------------- */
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
    .map((a) => {
      const s = String(a);
      if (s.startsWith("**") && s.endsWith("**")) {
        return `<strong class="author-self">${escapeHtml(s.slice(2, -2))}</strong>`;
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
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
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
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

/* ----------------------------------------------------------------------------
   2. Inline SVG Icons & Liquid Glass Pill Builders
   ---------------------------------------------------------------------------- */
const RESEARCH_ICONS = {
  capsid: '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="16,4 26.5,10 26.5,22 16,28 5.5,22 5.5,10"/><polygon points="16,9.5 21.8,13 21.8,19 16,22.5 10.2,19 10.2,13"/><path d="M16,4v5.5M26.5,10l-4.7,3M26.5,22l-4.7-3M16,28v-5.5M5.5,22l4.7-3M5.5,10l4.7,3"/></svg>',
  helix: '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4.5 C9.5 12, 22.5 12, 22.5 16 C22.5 20, 9.5 20, 9.5 27.5"/><path d="M22.5 4.5 C22.5 12, 9.5 12, 9.5 16 C9.5 20, 22.5 20, 22.5 27.5"/><line x1="11.5" y1="8.5" x2="20.5" y2="8.5"/><line x1="13" y1="12" x2="19" y2="12"/><line x1="13" y1="20" x2="19" y2="20"/><line x1="11.5" y1="23.5" x2="20.5" y2="23.5"/></svg>',
  receptor: '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27V15"/><path d="M16 15L9.5 8.5M16 15L22.5 8.5"/><circle cx="8" cy="7" r="2.5"/><circle cx="24" cy="7" r="2.5"/><path d="M5 19c3.5-1.5 7.5-1.5 11 0s7.5 1.5 11 0" stroke-dasharray="2.5 2.5"/></svg>',
  integration: '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h7.5l2.5-6 4 12 2.5-6H28"/><circle cx="16" cy="16" r="10.5" stroke-dasharray="3 3"/></svg>',
  network: '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="9" r="2.2"/><circle cx="6.5" cy="23" r="2.2"/><circle cx="16" cy="6.5" r="2.2"/><circle cx="16" cy="16" r="2.4"/><circle cx="16" cy="25.5" r="2.2"/><circle cx="25.5" cy="11.5" r="2.2"/><circle cx="25.5" cy="20.5" r="2.2"/><path d="M8.6 8.5L13.9 7M8.6 10.2L13.9 14.8M8.6 21.8L13.9 17.2M8.6 23.5L13.9 25M18.1 7.4L23.5 10.6M18.3 15.2L23.5 12.4M18.3 16.8L23.5 19.6M18.1 24.6L23.5 21.4"/></svg>',
  oncology: '<svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="10.5"/><circle cx="16" cy="16" r="4.5"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5"/></svg>'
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

function toneClass(accent) {
  if (accent === "crimson" || accent === "ruby") return "liquid-glass--ruby";
  if (accent === "teal") return "liquid-glass--teal";
  if (accent === "cyan") return "liquid-glass--cyan";
  if (accent === "gold") return "liquid-glass--gold";
  return "";
}

function buildPill(label, url, icon, extra, placeholderKey) {
  if (isPlaceholder(url)) {
    return `<button type="button" class="liquid-glass liquid-glass--pill ${extra} liquid-glass--placeholder" data-placeholder-edit="${escapeHtml(placeholderKey)}">${icon}<span>${escapeHtml(label)}</span></button>`;
  }
  return `<a href="${escapeHtml(url)}" class="liquid-glass liquid-glass--pill ${extra}" target="_blank" rel="noopener noreferrer">${icon}<span>${escapeHtml(label)}</span></a>`;
}

/* ----------------------------------------------------------------------------
   3. Hydrate 100% Liquid Glass DOM From window.SITE_DATA
   ---------------------------------------------------------------------------- */
function hydrateSite() {
  if (!DATA) return;
  const p = DATA.profile;
  const cin = DATA.cinematic || {};

  if (DATA.meta && DATA.meta.siteTitle) document.title = DATA.meta.siteTitle;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.textContent = val; };

  setTxt("brand-name", p.fullName);
  setTxt("scroll-cue-text", cin.scrollPrompt);
  setTxt("hero-name", p.fullName);
  setTxt("hero-subtitle", p.subtitle);
  setTxt("hero-location", p.location);
  setTxt("hero-affiliation", p.affiliation);

  const navCv = document.getElementById("nav-cv-link");
  if (navCv && p.links.cv) navCv.setAttribute("href", p.links.cv);

  const railList = document.getElementById("chapter-rail-list");
  if (railList && Array.isArray(cin.chapters)) {
    railList.innerHTML = cin.chapters
      .map((c, i) => `<li><a href="#${escapeHtml(c.id)}" class="chapter-link${i === 0 ? " is-active" : ""}" data-chapter="${escapeHtml(c.id)}"><span class="chapter-dot liquid-glass"></span><span class="chapter-code">${escapeHtml(c.code)}</span><span>${escapeHtml(c.label)}</span></a></li>`)
      .join("");
  }

  const badgeEl = document.getElementById("hero-status-badge");
  if (badgeEl) badgeEl.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${escapeHtml(p.statusBadge)}</span>`;

  const bioEl = document.getElementById("hero-bio");
  if (bioEl && Array.isArray(p.bio)) bioEl.innerHTML = p.bio.map((s) => `<p>${escapeHtml(s)}</p>`).join("");

  const portrait = document.getElementById("hero-portrait");
  if (portrait && p.photo) {
    portrait.setAttribute("src", p.photo.src);
    portrait.setAttribute("alt", p.photo.alt || p.fullName);
    portrait.addEventListener("error", () => {
      if (portrait.getAttribute("src") !== p.photo.fallback) portrait.setAttribute("src", p.photo.fallback);
    });
  }

  const metricsEl = document.getElementById("hero-metrics");
  if (metricsEl && Array.isArray(p.highlights)) {
    metricsEl.innerHTML = p.highlights
      .map((h) => `<div class="metric-tile liquid-glass liquid-glass--pill"><span class="metric-val">${escapeHtml(h.value)}</span><span class="metric-lbl">${escapeHtml(h.label)}</span></div>`)
      .join("");
  }

  const orcidEl = document.getElementById("hero-orcid-chip");
  if (orcidEl) {
    if (isPlaceholder(p.links.orcid)) {
      orcidEl.textContent = "[ADD ORCID]";
      orcidEl.setAttribute("href", "#contact");
    } else {
      orcidEl.textContent = p.links.orcidId || "ORCID";
      orcidEl.setAttribute("href", p.links.orcid);
    }
  }

  const heroActions = document.getElementById("hero-actions");
  if (heroActions) {
    heroActions.innerHTML =
      buildPill("Download CV", p.links.cv, UI_ICONS.cv, "liquid-glass--ruby", "profile.links.cv") +
      buildPill("GitHub", p.links.github, UI_ICONS.github, "", "profile.links.github") +
      buildPill("LinkedIn", p.links.linkedin, UI_ICONS.linkedin, "", "profile.links.linkedin") +
      buildPill("Google Scholar", p.links.scholar, UI_ICONS.scholar, "", "profile.links.scholar") +
      buildPill("ORCID", p.links.orcid, UI_ICONS.orcid, "", "profile.links.orcid") +
      `<button type="button" class="liquid-glass liquid-glass--pill" data-copy-email="${escapeHtml(p.email)}">${UI_ICONS.copy}<span class="copy-label">Copy Email</span></button>`;
  }

  // Act 2: Exploded-View Beat Deck + 6 Research Cards
  const riById = Object.create(null);
  (DATA.researchInterests || []).forEach((r) => { riById[r.id] = r; });

  const beatDeck = document.getElementById("act2-beat-deck");
  if (beatDeck && Array.isArray(cin.act2Beats)) {
    beatDeck.innerHTML = cin.act2Beats
      .map((b, idx) => {
        const minis = (b.interestIds || [])
          .map((id) => {
            const ri = riById[id];
            return ri ? `<div class="beat-mini-track liquid-glass"><h4>${escapeHtml(ri.title)}</h4><p>${escapeHtml(ri.description)}</p></div>` : "";
          })
          .join("");
        return `<article class="beat-card liquid-glass liquid-glass--shell${idx === 0 ? " is-active" : ""}" data-beat-index="${idx}"><span class="beat-tag">${escapeHtml(b.step)} &bull; ${escapeHtml(b.eyebrow)}</span><h3 class="beat-title">${escapeHtml(b.title)}</h3><p class="beat-summary">${escapeHtml(b.summary)}</p><div class="beat-tracks-list">${minis}</div></article>`;
      })
      .join("");
  }

  const rGrid = document.getElementById("research-grid");
  if (rGrid && Array.isArray(DATA.researchInterests)) {
    rGrid.innerHTML = DATA.researchInterests
      .map((item) => {
        const icon = RESEARCH_ICONS[item.icon] || RESEARCH_ICONS.helix;
        const tags = (item.tags || []).map((t) => `<li class="liquid-glass liquid-glass--pill liquid-glass--xs liquid-glass--mono">${escapeHtml(t)}</li>`).join("");
        return `<article class="liquid-glass lg-tilt research-card reveal"><div class="research-card-top"><div class="research-icon liquid-glass liquid-glass--pill ${toneClass(item.accent)}" aria-hidden="true">${icon}</div><span class="research-num">${escapeHtml(item.index || "")}</span></div><h4 class="card-title">${escapeHtml(item.title)}</h4><p class="card-text">${escapeHtml(item.description)}</p><ul class="mini-tags">${tags}</ul></article>`;
      })
      .join("");
  }

  // Act 3: Flagship Multi-Omics Showcase + Project Archive
  const flagship = (DATA.projects || []).find((pr) => pr.featured);
  if (flagship) {
    setTxt("projects-heading", flagship.title);
    setTxt("flagship-desc", flagship.description);
    const fTags = document.getElementById("flagship-tags");
    if (fTags && Array.isArray(flagship.tags)) {
      fTags.innerHTML = flagship.tags
        .map((t, i) => `<li class="liquid-glass liquid-glass--pill ${i === 0 ? "liquid-glass--ruby" : t.includes("SHA") ? "liquid-glass--teal" : ""} liquid-glass--xs liquid-glass--mono">${escapeHtml(t)}</li>`)
        .join("");
    }
  }

  const countersEl = document.getElementById("flagship-counters");
  if (countersEl && Array.isArray(cin.flagshipCounters)) {
    countersEl.innerHTML = cin.flagshipCounters
      .map((c) => {
        if (c.format === "static") {
          return `<div class="counter-tile liquid-glass liquid-glass--pill"><span class="counter-val">${escapeHtml(c.text)}</span><span class="counter-lbl">${escapeHtml(c.label)}</span></div>`;
        }
        const init = c.format === "comma" ? Number(c.target).toLocaleString("en-US") : String(c.target);
        return `<div class="counter-tile liquid-glass liquid-glass--pill"><span class="counter-val" data-counter-target="${escapeHtml(c.target)}" data-counter-suffix="${escapeHtml(c.suffix || "")}" data-counter-format="${escapeHtml(c.format || "int")}">${escapeHtml(init + (c.suffix || ""))}</span><span class="counter-lbl">${escapeHtml(c.label)}</span></div>`;
      })
      .join("");
  }

  const pFilters = document.getElementById("project-filters");
  if (pFilters && Array.isArray(DATA.projectFilters)) {
    pFilters.innerHTML = DATA.projectFilters
      .map((f, i) => `<button type="button" class="filter-pill liquid-glass liquid-glass--pill liquid-glass--sm${i === 0 ? " is-active" : ""}" data-filter="${escapeHtml(f.key)}" aria-pressed="${i === 0 ? "true" : "false"}">${escapeHtml(f.label)}</button>`)
      .join("");
  }

  const pGrid = document.getElementById("projects-grid");
  if (pGrid && Array.isArray(DATA.projects)) {
    pGrid.innerHTML = DATA.projects
      .map((proj) => {
        const isFeat = Boolean(proj.featured);
        const isPh = Boolean(proj.editablePlaceholder);
        const live = !isPlaceholder(proj.repoUrl);
        const cats = (proj.categories || []).join(" ");
        const badges = isFeat
          ? `<span class="liquid-glass liquid-glass--pill liquid-glass--ruby liquid-glass--xs">${escapeHtml(proj.badge)}</span><span class="liquid-glass liquid-glass--pill liquid-glass--teal liquid-glass--xs liquid-glass--mono">${escapeHtml(proj.secondaryBadge || "")}</span>`
          : `<span class="liquid-glass liquid-glass--pill liquid-glass--xs">${escapeHtml(proj.badge || "Project")}</span>`;
        const tags = (proj.tags || [])
          .map((t, i) => `<li class="liquid-glass liquid-glass--pill ${isFeat && i === 0 ? "liquid-glass--ruby" : isFeat && t.includes("SHA") ? "liquid-glass--teal" : ""} liquid-glass--xs liquid-glass--mono">${escapeHtml(t)}</li>`)
          .join("");
        const titleInner = live ? `<a href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(proj.title)}</a>` : escapeHtml(proj.title);
        const ext = live
          ? `<a href="${escapeHtml(proj.repoUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--icon" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(proj.title)}">${UI_ICONS.ext}</a>`
          : `<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--icon liquid-glass--placeholder" data-placeholder-edit="projects (${escapeHtml(proj.id)})" aria-label="Edit project URL">${UI_ICONS.ext}</button>`;
        let links = live
          ? `<a href="${escapeHtml(proj.repoUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--teal liquid-glass--sm" target="_blank" rel="noopener noreferrer"><span>GitHub Repository</span><span aria-hidden="true">&rarr;</span></a>`
          : `<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--sm liquid-glass--placeholder" data-placeholder-edit="projects (${escapeHtml(proj.id)})"><span>Edit in assets/js/site-data.js</span><span aria-hidden="true">&rarr;</span></button>`;
        if (live && proj.docsUrl && !isPlaceholder(proj.docsUrl)) {
          links += `<a href="${escapeHtml(proj.docsUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--sm" target="_blank" rel="noopener noreferrer"><span>Reproducibility README</span></a>`;
        }
        return `<article class="liquid-glass lg-tilt project-card${isFeat ? " project-card--featured" : ""}${isPh ? " project-card--placeholder" : ""} reveal" data-categories="${escapeHtml(cats)}"><div class="project-card-top"><div class="project-badges">${badges}</div>${ext}</div><h4 class="project-title">${titleInner}</h4><p class="project-desc">${escapeHtml(proj.description)}</p><ul class="tag-list">${tags}</ul><div class="project-links">${links}</div></article>`;
      })
      .join("");
  }

  // Act 4.1: Publications & Presentations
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
      .map((f, i) => `<button type="button" class="filter-pill liquid-glass liquid-glass--pill liquid-glass--sm${i === 0 ? " is-active" : ""}" data-filter="${escapeHtml(f.key)}" aria-pressed="${i === 0 ? "true" : "false"}">${escapeHtml(f.label)}</button>`)
      .join("");
  }

  const pubList = document.getElementById("publications-list");
  if (pubList && Array.isArray(DATA.publications)) {
    pubList.innerHTML = DATA.publications
      .map((pub) => {
        const doiBtn = isPlaceholder(pub.doiUrl)
          ? `<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--xs liquid-glass--placeholder" data-placeholder-edit="publications.${escapeHtml(pub.id)}.doiUrl"><span>DOI: ${escapeHtml(pub.doiLabel || "[ADD DOI]")}</span></button>`
          : `<a href="${escapeHtml(pub.doiUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--xs" target="_blank" rel="noopener noreferrer"><span>DOI: ${escapeHtml(pub.doiLabel || "Link")}</span></a>`;
        const paperBtn = isPlaceholder(pub.paperUrl)
          ? `<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--xs liquid-glass--placeholder" data-placeholder-edit="publications.${escapeHtml(pub.id)}.paperUrl"><span>Paper / Preprint</span></button>`
          : `<a href="${escapeHtml(pub.paperUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--xs" target="_blank" rel="noopener noreferrer"><span>Paper</span></a>`;
        const codeBtn = pub.codeUrl && !isPlaceholder(pub.codeUrl)
          ? `<a href="${escapeHtml(pub.codeUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--xs" target="_blank" rel="noopener noreferrer"><span>Code</span></a>`
          : "";
        return `<li class="pub-item" data-group="publications"><div class="pub-year">${escapeHtml(pub.year)}</div><div class="pub-body"><div class="pub-meta-top"><span class="liquid-glass liquid-glass--pill ${toneClass(pub.statusTone || "teal")} liquid-glass--xs">${escapeHtml(pub.status)}</span><span class="pub-venue">${escapeHtml(pub.venue)}</span></div><h4 class="pub-title">${escapeHtml(pub.title)}</h4><p class="pub-authors">${formatAuthors(pub.authors)}</p><div class="pub-actions">${paperBtn}${codeBtn}${doiBtn}<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--teal liquid-glass--xs" data-open-cite="${escapeHtml(pub.id)}">${UI_ICONS.cite}<span>Copy BibTeX</span></button></div></div></li>`;
      })
      .join("");
  }

  const presList = document.getElementById("presentations-list");
  if (presList && Array.isArray(DATA.presentations)) {
    presList.innerHTML = DATA.presentations
      .map((pr) => {
        const slidesBtn = isPlaceholder(pr.slidesUrl)
          ? `<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--xs liquid-glass--placeholder" data-placeholder-edit="presentations.${escapeHtml(pr.id)}.slidesUrl"><span>Poster / Slides</span></button>`
          : `<a href="${escapeHtml(pr.slidesUrl)}" class="liquid-glass liquid-glass--pill liquid-glass--xs" target="_blank" rel="noopener noreferrer"><span>Poster / Slides</span></a>`;
        return `<li class="pub-item" data-group="presentations"><div class="pub-year">${escapeHtml(pr.year)}</div><div class="pub-body"><div class="pub-meta-top"><span class="liquid-glass liquid-glass--pill liquid-glass--cyan liquid-glass--xs">${escapeHtml(pr.status)}</span><span class="pub-venue">${escapeHtml(pr.venue)}</span></div><h4 class="pub-title">${escapeHtml(pr.title)}</h4><p class="pub-authors">${formatAuthors(pr.authors)}</p><div class="pub-actions">${slidesBtn}<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--teal liquid-glass--xs" data-open-cite="${escapeHtml(pr.id)}">${UI_ICONS.cite}<span>Copy BibTeX</span></button></div></div></li>`;
      })
      .join("");
  }

  // Act 4.2: Education, Experience & Honors
  const eduList = document.getElementById("education-list");
  if (eduList && Array.isArray(DATA.education)) {
    eduList.innerHTML = DATA.education
      .map((ed) => `<li class="timeline-item"><span class="timeline-node liquid-glass liquid-glass--ruby" aria-hidden="true"></span><div class="timeline-date">${escapeHtml(ed.period)}</div><h4 class="timeline-role">${escapeHtml(ed.degree)}</h4><p class="timeline-org">${escapeHtml(ed.institution)}${ed.location ? " &middot; " + escapeHtml(ed.location) : ""}</p>${ed.metric ? `<span class="liquid-glass liquid-glass--pill liquid-glass--ruby liquid-glass--xs liquid-glass--mono">${escapeHtml(ed.metric)}</span>` : ""}${ed.details ? `<p class="timeline-detail">${escapeHtml(ed.details)}</p>` : ""}</li>`)
      .join("");
  }

  const expList = document.getElementById("experience-list");
  if (expList && Array.isArray(DATA.experience)) {
    expList.innerHTML = DATA.experience
      .map((ex) => `<li class="timeline-item"><span class="timeline-node liquid-glass liquid-glass--teal" aria-hidden="true"></span><div class="timeline-date">${escapeHtml(ex.period)}</div><h4 class="timeline-role">${escapeHtml(ex.role)}</h4><p class="timeline-org">${escapeHtml(ex.organization)}${ex.location ? " &middot; " + escapeHtml(ex.location) : ""}</p><p class="timeline-detail">${escapeHtml(ex.highlights)}</p></li>`)
      .join("");
  }

  const hGrid = document.getElementById("honors-grid");
  if (hGrid && Array.isArray(DATA.honorsAndCertificates)) {
    hGrid.innerHTML = DATA.honorsAndCertificates
      .map((hc, i) => {
        const isPh = Boolean(hc.editablePlaceholder);
        const live = !isPlaceholder(hc.url);
        const tone = hc.type.includes("Honor") ? "liquid-glass--gold" : "liquid-glass--cyan";
        const link = live
          ? `<a href="${escapeHtml(hc.url)}" class="liquid-glass liquid-glass--pill liquid-glass--teal liquid-glass--xs" target="_blank" rel="noopener noreferrer"><span>Verify Credential</span><span aria-hidden="true">&nearr;</span></a>`
          : `<button type="button" class="liquid-glass liquid-glass--pill liquid-glass--xs liquid-glass--placeholder" data-placeholder-edit="honorsAndCertificates[${i}]"><span>Add Link in site-data.js</span><span aria-hidden="true">&rarr;</span></button>`;
        return `<article class="liquid-glass lg-tilt honor-card${isPh ? " honor-card--placeholder" : ""}"><div class="honor-top"><span class="liquid-glass liquid-glass--pill ${tone} liquid-glass--xs">${escapeHtml(hc.type)}</span><span class="honor-year">${escapeHtml(hc.year)}</span></div><h4 class="honor-title">${escapeHtml(hc.title)}</h4><p class="honor-issuer">${escapeHtml(hc.issuer)}</p><div>${link}</div></article>`;
      })
      .join("");
  }

  // Act 4.3: Skills & Languages
  const techList = document.getElementById("technical-skills-list");
  if (techList && DATA.skills && Array.isArray(DATA.skills.technical)) {
    techList.innerHTML = DATA.skills.technical
      .map((sk) => `<li class="liquid-glass liquid-glass--pill liquid-glass--sm${sk.editablePlaceholder ? " liquid-glass--placeholder liquid-glass--mono" : ""}">${escapeHtml(sk.label)}</li>`)
      .join("");
  }

  const langList = document.getElementById("languages-list");
  if (langList && DATA.skills && Array.isArray(DATA.skills.languages)) {
    langList.innerHTML = DATA.skills.languages
      .map((lg) => {
        const pct = clamp(Number(lg.percent) || 100, 0, 100);
        return `<li class="language-item"><div class="language-row"><span class="language-name">${escapeHtml(lg.name)}</span><span class="language-level">${escapeHtml(lg.level)}</span></div><div class="lang-track liquid-glass liquid-glass--pill" role="progressbar" aria-label="${escapeHtml(lg.name)} proficiency" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span class="lang-fill" style="--fill:${pct}%"></span></div></li>`;
      })
      .join("");
  }

  const softList = document.getElementById("soft-skills-list");
  if (softList && DATA.skills && Array.isArray(DATA.skills.softSkills)) {
    softList.innerHTML = DATA.skills.softSkills
      .map((ss) => `<div class="soft-skill-item liquid-glass"><h4>${escapeHtml(ss.title)}</h4><p>${escapeHtml(ss.detail)}</p></div>`)
      .join("");
  }

  // Act 4.4: References, Contact & Footer
  if (DATA.references) {
    setTxt("references-statement", DATA.references.statement);
    setTxt("references-privacy-note", DATA.references.privacyNote);
  }
  if (DATA.contact) {
    setTxt("contact-heading", DATA.contact.heading);
    setTxt("contact-summary", DATA.contact.summary);
  }
  setTxt("contact-email-text", p.email);
  const copyBtn = document.getElementById("contact-copy-email-btn");
  if (copyBtn) copyBtn.setAttribute("data-copy-email", p.email);
  const mailto = document.getElementById("contact-mailto-link");
  if (mailto) mailto.setAttribute("href", "mailto:" + p.email);

  const contactLinks = document.getElementById("contact-links");
  if (contactLinks) {
    contactLinks.innerHTML =
      buildPill("GitHub", p.links.github, UI_ICONS.github, "liquid-glass--sm", "profile.links.github") +
      buildPill("LinkedIn", p.links.linkedin, UI_ICONS.linkedin, "liquid-glass--sm", "profile.links.linkedin") +
      buildPill("Google Scholar", p.links.scholar, UI_ICONS.scholar, "liquid-glass--sm", "profile.links.scholar") +
      buildPill("ORCID", p.links.orcid, UI_ICONS.orcid, "liquid-glass--sm", "profile.links.orcid") +
      buildPill("CV (PDF)", p.links.cv, UI_ICONS.cv, "liquid-glass--sm", "profile.links.cv");
  }

  const fCopy = document.getElementById("footer-copy");
  if (fCopy && DATA.meta) {
    fCopy.innerHTML = `&copy; ${escapeHtml(DATA.meta.copyrightYear)} ${escapeHtml(DATA.meta.copyrightName)} &bull; Hosted on GitHub Pages`;
  }
}

/* ----------------------------------------------------------------------------
   4. Theme Sync, Nav Glider, Act 2 Beats & Rolling Counters
   ---------------------------------------------------------------------------- */
function positionNavGlider(activeLink) {
  if (!navGlider || !activeLink || window.innerWidth <= 860) return;
  navGlider.style.width = activeLink.offsetWidth + "px";
  navGlider.style.transform = `translate3d(${activeLink.offsetLeft}px, 0, 0)`;
  navGlider.style.opacity = "1";
}

function applyTheme(themeName) {
  const theme = themeName === "light" ? "light" : "dark";
  root.setAttribute("data-theme", theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#DCE5F2" : "#050814");

  if (themeToggle) {
    const isDay = theme === "light";
    themeToggle.setAttribute("aria-pressed", String(isDay));
    themeToggle.setAttribute("aria-label", isDay ? "Switch to Night Studio theme" : "Switch to Day Studio theme");
  }
  Scene3D.setTheme(theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
}

function setAct2Beat(idx) {
  const bIdx = clamp(Number(idx) || 0, 0, 2);
  activeBeatIndex = bIdx;
  document.querySelectorAll("#act2-beat-deck .beat-card").forEach((c) => c.classList.toggle("is-active", Number(c.dataset.beatIndex) === bIdx));
  document.querySelectorAll(".beat-step[data-jump-beat]").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.jumpBeat) === bIdx));

  const hud = document.getElementById("act2-hud-callouts");
  const beats = DATA && DATA.cinematic && DATA.cinematic.act2Beats;
  if (hud && Array.isArray(beats) && beats[bIdx]) {
    hud.innerHTML = (beats[bIdx].callouts || [])
      .map((co) => `<div class="hud-callout liquid-glass liquid-glass--pill"><span class="hud-code">${escapeHtml(co.code)}</span><span>${escapeHtml(co.label)}</span></div>`)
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
    els.forEach((el) => {
      const val = Math.round((Number(el.dataset.counterTarget) || 0) * eased);
      const fmt = el.dataset.counterFormat === "comma" ? val.toLocaleString("en-US") : String(val);
      el.textContent = fmt + (el.dataset.counterSuffix || "");
    });
    if (t < 1) window.requestAnimationFrame(step);
  }
  window.requestAnimationFrame(step);
}

/* ----------------------------------------------------------------------------
   5. Smooth Damped Scroll Timeline Choreographer (Damping = 0.07)
   ---------------------------------------------------------------------------- */
function startChoreographer() {
  const ch1 = document.getElementById("about");
  const heroKinetic = document.getElementById("hero-kinetic-wrap");
  const scrollCue = document.getElementById("scroll-cue");
  const ch2 = document.getElementById("act2-track");
  const expFill = document.getElementById("act2-explode-fill");
  const expPct = document.getElementById("act2-explode-pct");
  const ch3 = document.getElementById("act3-track");
  const spineWrap = document.getElementById("spine-timeline-wrap");
  const spineFill = document.getElementById("timeline-spine-fill");
  const chLinks = Array.from(document.querySelectorAll(".chapter-link[data-chapter]"));

  const navSecs = navLinks.map((l) => document.getElementById(l.dataset.section)).filter(Boolean);
  const chSecs = chLinks.map((l) => document.getElementById(l.dataset.chapter)).filter(Boolean);
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let scrollTarget = window.scrollY || window.pageYOffset || 0;
  let scrollCurrent = scrollTarget;
  let lastNavId = "";

  function setActiveNav(id) {
    if (id === lastNavId) return;
    lastNavId = id;
    let activeEl = null;
    navLinks.forEach((l) => {
      const m = l.dataset.section === id;
      l.classList.toggle("is-active", m);
      if (m) { l.setAttribute("aria-current", "location"); activeEl = l; }
      else l.removeAttribute("aria-current");
    });
    if (activeEl) positionNavGlider(activeEl);
  }

  function getDocTop(el) {
    if (!el) return 0;
    return el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0);
  }

  function measure(el, y) {
    if (!el) return { p: 0, raw: 0 };
    const top = getDocTop(el);
    const travel = Math.max(1, el.offsetHeight - window.innerHeight);
    const raw = (y - top) / travel;
    return { p: clamp(raw, 0, 1), raw };
  }

  window.addEventListener("scroll", () => { scrollTarget = window.scrollY || window.pageYOffset || 0; }, { passive: true });
  window.addEventListener("resize", () => {
    const curr = navLinks.find((l) => l.classList.contains("is-active"));
    if (curr) positionNavGlider(curr);
  }, { passive: true });

  document.querySelectorAll(".beat-step[data-jump-beat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.jumpBeat) || 0;
      if (window.innerWidth < 768 || reduced || !ch2) { setAct2Beat(idx); return; }
      const travel = Math.max(1, ch2.offsetHeight - window.innerHeight);
      const frac = idx === 0 ? 0.14 : idx === 1 ? 0.50 : 0.84;
      window.scrollTo({ top: getDocTop(ch2) + travel * frac, behavior: "smooth" });
    });
  });

  function loop() {
    if (reduced) {
      scrollCurrent = scrollTarget;
    } else {
      scrollCurrent += (scrollTarget - scrollCurrent) * 0.07;
      if (Math.abs(scrollTarget - scrollCurrent) < 0.2) scrollCurrent = scrollTarget;
    }

    const maxDoc = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const globalP = clamp(scrollCurrent / maxDoc, 0, 1);

    if (scrollProgressEl) scrollProgressEl.style.transform = `scaleX(${globalP.toFixed(4)})`;
    if (chapterRailFill) chapterRailFill.style.transform = `scaleY(${globalP.toFixed(4)})`;
    if (scrollCue) scrollCue.classList.toggle("is-hidden-cue", scrollCurrent > 40);

    const desktopScrub = window.innerWidth >= 768 && !reduced;
    const a1 = measure(ch1, scrollCurrent);
    const a2 = measure(ch2, scrollCurrent);
    const a3 = measure(ch3, scrollCurrent);

    if (heroKinetic) {
      if (desktopScrub) {
        const fade = smoothstep(0.45, 0.96, a1.p);
        heroKinetic.style.opacity = (1 - fade).toFixed(3);
        heroKinetic.style.transform = `translate3d(0,${(-fade * 42).toFixed(1)}px,0) scale(${(1 - fade * 0.05).toFixed(4)})`;
      } else {
        heroKinetic.style.opacity = "1";
        heroKinetic.style.transform = "none";
      }
    }

    if (ch2 && desktopScrub) {
      const desired = a2.p < 0.33 ? 0 : a2.p < 0.68 ? 1 : 2;
      if (desired !== activeBeatIndex && a2.raw > -0.25 && a2.raw < 1.25) setAct2Beat(desired);
      const expVal = smoothstep(0.28, 0.56, a2.p) * (1.0 - smoothstep(0.76, 1.0, a2.p) * 0.55);
      if (expFill) expFill.style.transform = `scaleX(${expVal.toFixed(4)})`;
      if (expPct) expPct.textContent = String(Math.round(expVal * 100)).padStart(2, "0") + "%";
    } else {
      const expFb = activeBeatIndex === 1 ? 1.0 : activeBeatIndex === 2 ? 0.45 : 0.0;
      if (expFill) expFill.style.transform = `scaleX(${expFb})`;
      if (expPct) expPct.textContent = String(Math.round(expFb * 100)).padStart(2, "0") + "%";
    }

    if (ch3 && !countersStarted && ch3.getBoundingClientRect().top < window.innerHeight * 0.72) {
      triggerRollingCounters();
    }

    if (spineWrap && spineFill) {
      const sr = spineWrap.getBoundingClientRect();
      const sp = clamp((window.innerHeight * 0.72 - sr.top) / Math.max(1, sr.height), 0, 1);
      spineFill.style.transform = `scaleY(${sp.toFixed(4)})`;
    }

    // Feed smooth blended Act weights into Three.js PBR Scene3D (Act 1 guaranteed 100% on initial paint!)
    const midY = scrollCurrent + window.innerHeight * 0.5;
    const pubEl = document.getElementById("publications");
    const ch2Top = ch2 ? getDocTop(ch2) : maxDoc;
    const ch3Top = ch3 ? getDocTop(ch3) : maxDoc;
    const pubTop = pubEl ? getDocTop(pubEl) : maxDoc;

    if (scrollCurrent <= 24) {
      Scene3D.setTimeline([1, 0, 0, 0], [0, 0, 0, 0]);
    } else {
      const t01 = ch2 ? smoothstep(ch2Top - window.innerHeight * 0.45, ch2Top + window.innerHeight * 0.18, midY) : 0;
      const t12 = ch3 ? smoothstep(ch3Top - window.innerHeight * 0.45, ch3Top + window.innerHeight * 0.18, midY) : 0;
      const t23 = smoothstep(pubTop - window.innerHeight * 0.45, pubTop + window.innerHeight * 0.18, midY);
      Scene3D.setTimeline([1 - t01, t01 * (1 - t12), t12 * (1 - t23), t23], [a1.p, a2.p, a3.p, globalP]);
    }

    const nearBottom = scrollTarget + window.innerHeight >= document.documentElement.scrollHeight - 40;
    if (navSecs.length) {
      if (nearBottom) setActiveNav(navSecs[navSecs.length - 1].id);
      else {
        let id = navSecs[0].id;
        for (const s of navSecs) if (s.getBoundingClientRect().top <= 160) id = s.id;
        setActiveNav(id);
      }
    }
    if (chSecs.length) {
      let chId = nearBottom ? chSecs[chSecs.length - 1].id : chSecs[0].id;
      if (!nearBottom) for (const s of chSecs) if (s.getBoundingClientRect().top <= window.innerHeight * 0.42) chId = s.id;
      chLinks.forEach((l) => l.classList.toggle("is-active", l.dataset.chapter === chId));
    }

    window.requestAnimationFrame(loop);
  }

  setAct2Beat(0);
  if (navLinks[0]) positionNavGlider(navLinks[0]);
  window.requestAnimationFrame(loop);
}

/* ----------------------------------------------------------------------------
   6. Cursor Caustic Sheen, 3D Tilt, Filters, BibTeX Modal & Controls
   ---------------------------------------------------------------------------- */
function bindLiquidTilt() {
  const fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine) return;

  document.querySelectorAll(".lg-tilt").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      if (Scene3D.isPaused()) return;
      card.style.transform = `perspective(980px) rotateX(${((0.5 - py) * 4.8).toFixed(2)}deg) rotateY(${((px - 0.5) * 6.0).toFixed(2)}deg) translateY(-3px)`;
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });
}

function bindFilters() {
  const pBar = document.getElementById("project-filters");
  const pGrid = document.getElementById("projects-grid");
  const pStat = document.getElementById("projects-filter-status");
  if (pBar && pGrid) {
    const pills = Array.from(pBar.querySelectorAll(".filter-pill"));
    const cards = Array.from(pGrid.querySelectorAll(".project-card"));
    if (pStat) pStat.textContent = `Showing ${cards.length} of ${cards.length} projects`;
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const key = pill.dataset.filter || "all";
        let n = 0;
        cards.forEach((c) => {
          const show = key === "all" || (c.dataset.categories || "").split(/\s+/).includes(key);
          c.classList.toggle("is-hidden", !show);
          if (show) { n += 1; c.classList.add("is-visible"); }
        });
        pills.forEach((b) => { b.classList.toggle("is-active", b === pill); b.setAttribute("aria-pressed", String(b === pill)); });
        if (pStat) pStat.textContent = `Showing ${n} of ${cards.length} ${n === 1 ? "project" : "projects"}`;
      });
    });
  }

  const pubBar = document.getElementById("publication-filters");
  const pubBlock = document.getElementById("publications-block");
  const presBlock = document.getElementById("presentations-block");
  const pubStat = document.getElementById("publications-filter-status");
  if (pubBar) {
    const pills = Array.from(pubBar.querySelectorAll(".filter-pill"));
    const items = Array.from(document.querySelectorAll("#publications-list .pub-item, #presentations-list .pub-item"));
    if (pubStat) pubStat.textContent = `Showing ${items.length} of ${items.length} entries`;
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const key = pill.dataset.filter || "all";
        let vis = 0, pV = 0, prV = 0;
        items.forEach((it) => {
          const g = it.dataset.group || "";
          const show = key === "all" || g === key;
          it.classList.toggle("is-hidden", !show);
          if (show) { vis += 1; if (g === "publications") pV += 1; if (g === "presentations") prV += 1; }
        });
        if (pubBlock) pubBlock.classList.toggle("is-hidden", pV === 0);
        if (presBlock) presBlock.classList.toggle("is-hidden", prV === 0);
        pills.forEach((b) => { b.classList.toggle("is-active", b === pill); b.setAttribute("aria-pressed", String(b === pill)); });
        if (pubStat) pubStat.textContent = `Showing ${vis} of ${items.length} ${vis === 1 ? "entry" : "entries"}`;
      });
    });
  }

  const rToggle = document.getElementById("toggle-research-grid");
  const rLabel = document.getElementById("toggle-research-grid-label");
  const rGrid = document.getElementById("research-grid");
  if (rToggle && rGrid) {
    rToggle.addEventListener("click", () => {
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
  const copyLbl = document.getElementById("cite-copy-label");
  const dlBtn = document.getElementById("cite-download-btn");
  const tabs = Array.from(document.querySelectorAll("[data-cite-tab]"));
  if (!modal || !DATA) return;

  const map = Object.create(null);
  (DATA.publications || []).concat(DATA.presentations || []).forEach((e) => { map[e.id] = e; });
  let active = { id: "", title: "", bibtex: "", plain: "", mode: "bibtex" };

  function render() {
    const isBib = active.mode === "bibtex";
    if (codeEl) codeEl.textContent = isBib ? active.bibtex : active.plain;
    tabs.forEach((t) => { const on = t.dataset.citeTab === active.mode; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", String(on)); });
    if (copyLbl) copyLbl.textContent = isBib ? "Copy BibTeX" : "Copy Citation";
    if (copyBtn) copyBtn.classList.remove("is-copied");
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-cite]");
    if (!trigger) return;
    const entry = map[trigger.getAttribute("data-open-cite")];
    if (!entry) return;
    active = { id: entry.id, title: entry.title, bibtex: (entry.bibtex || "").trim(), plain: (entry.citationPlain || "").trim(), mode: "bibtex" };
    if (titleEl) titleEl.textContent = active.title;
    render();
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  });

  const close = () => (typeof modal.close === "function" ? modal.close() : modal.removeAttribute("open"));
  if (closeBtn) closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  tabs.forEach((t) => t.addEventListener("click", () => { active.mode = t.dataset.citeTab === "plain" ? "plain" : "bibtex"; render(); }));

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const ok = await copyText(active.mode === "bibtex" ? active.bibtex : active.plain);
      if (ok) {
        copyBtn.classList.add("is-copied");
        if (copyLbl) copyLbl.textContent = "Copied!";
        showToast(active.mode === "bibtex" ? "BibTeX copied to clipboard" : "Citation copied to clipboard");
        window.setTimeout(() => {
          copyBtn.classList.remove("is-copied");
          if (copyLbl) copyLbl.textContent = active.mode === "bibtex" ? "Copy BibTeX" : "Copy Citation";
        }, 1800);
      }
    });
  }

  if (dlBtn) {
    dlBtn.addEventListener("click", () => {
      if (!active.bibtex) return;
      const blob = new Blob([active.bibtex + "\n"], { type: "application/x-bibtex;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${active.id || "citation"}.bib`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${active.id || "citation"}.bib`);
    });
  }
}

function bindHUDAndGlobal() {
  const opts = Array.from(document.querySelectorAll("[data-scene-mode]"));
  const motionBtn = document.getElementById("scene-motion-toggle");
  const names = { auto: "Auto Scroll-Scrubbed", "0": "Crystal DNA Helix", "1": "Exploded Lentiviral Capsid", "2": "3D Multi-Omics Manifold" };

  opts.forEach((opt) => {
    opt.addEventListener("click", () => {
      const mode = opt.getAttribute("data-scene-mode") || "auto";
      opts.forEach((b) => { b.classList.toggle("is-active", b === opt); b.setAttribute("aria-pressed", String(b === opt)); });
      Scene3D.setManualAct(mode === "auto" ? -1 : Number(mode));
      showToast(`3D Studio: ${names[mode] || "Active"}`);
    });
  });

  if (motionBtn) {
    const syncMotion = () => {
      const p = Scene3D.isPaused();
      motionBtn.setAttribute("aria-pressed", String(p));
      motionBtn.setAttribute("aria-label", p ? "Resume 3D motion" : "Pause 3D motion");
    };
    syncMotion();
    motionBtn.addEventListener("click", () => {
      const next = !Scene3D.isPaused();
      Scene3D.setPaused(next);
      syncMotion();
      showToast(next ? "3D studio motion paused" : "3D studio motion resumed");
    });
  }

  if (mobileMenuToggle && primaryNav) {
    const setOpen = (open) => {
      primaryNav.classList.toggle("is-open", open);
      mobileMenuToggle.setAttribute("aria-expanded", String(open));
    };
    mobileMenuToggle.addEventListener("click", () => setOpen(mobileMenuToggle.getAttribute("aria-expanded") !== "true"));
    navLinks.forEach((l) => l.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
    document.addEventListener("click", (e) => {
      if (primaryNav.classList.contains("is-open") && !primaryNav.contains(e.target) && !mobileMenuToggle.contains(e.target)) setOpen(false);
    });
  }

  document.addEventListener("click", async (e) => {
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
        showToast(`Copied ${email}`);
        window.setTimeout(() => { emailBtn.classList.remove("is-copied"); if (lbl && prev) lbl.textContent = prev; }, 1800);
      } else {
        showToast(`Email: ${email}`);
      }
      return;
    }

    const ph = e.target.closest("[data-placeholder-edit]");
    if (ph) {
      e.preventDefault();
      showToast(`Editable placeholder — update ${ph.getAttribute("data-placeholder-edit") || "site-data.js"} in assets/js/site-data.js`);
    }
  });
}

function bindReveals() {
  const els = Array.from(document.querySelectorAll(".reveal"));
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || typeof IntersectionObserver === "undefined") {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const obs = new IntersectionObserver((entries, observer) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-visible"); observer.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -36px 0px", threshold: 0.05 });
  els.forEach((el) => obs.observe(el));
}

/* ----------------------------------------------------------------------------
   7. Race-Free DOM-Ready Studio Bootstrap
   ---------------------------------------------------------------------------- */
function boot() {
  DATA = window.SITE_DATA || null;
  scrollProgressEl = document.getElementById("scroll-progress");
  chapterRailFill = document.getElementById("chapter-rail-fill");
  navGlider = document.getElementById("nav-active-glider");
  themeToggle = document.getElementById("theme-toggle");
  mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  primaryNav = document.getElementById("primary-nav");
  navLinks = Array.from(document.querySelectorAll(".nav-link[data-section]"));
  toastEl = document.getElementById("toast");

  hydrateSite();

  const canvasEl = document.getElementById("scene-3d-canvas");
  Scene3D.init(canvasEl);

  const badgeEl = document.getElementById("engine-badge");
  if (badgeEl) {
    badgeEl.textContent = Scene3D.getBackend() === "three" ? "Three.js PBR" : "3D Optical Canvas";
  }

  applyTheme(root.getAttribute("data-theme") || "dark");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      showToast(next === "light" ? "Day Studio PBR & Crystal Glass" : "Night Cryo-EM Obsidian Studio");
    });
  }

  bindHUDAndGlobal();
  bindFilters();
  bindCitationModal();
  bindLiquidTilt();
  bindReveals();
  startChoreographer();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
