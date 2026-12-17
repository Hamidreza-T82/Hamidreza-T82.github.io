/**
 * Academic Portfolio Interactive Behavior
 * Pure Vanilla JavaScript (Zero dependencies, GitHub Pages static-ready)
 */
(function () {
  "use strict";

  const THEME_STORAGE_KEY = "academic-site-theme";
  const root = document.documentElement;
  const header = document.getElementById("site-header");
  const scrollProgressBar = document.getElementById("scroll-progress");
  const themeToggle = document.getElementById("theme-toggle");
  const mobileMenuToggle = document.getElementById("mobile-menu-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link[data-section]"));
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  /* ------------------------------------------------------------------------
     1. Accessible Toast Notification Helper
     ------------------------------------------------------------------------ */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     2. Clipboard Utility with Safe Fallback
     ------------------------------------------------------------------------ */
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // Fall through to execCommand fallback
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (err) {
      copied = false;
    }
    document.body.removeChild(textarea);
    return copied;
  }

  /* ------------------------------------------------------------------------
     3. Dark / Light Theme Toggle (Persisted in localStorage)
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    const normalized = theme === "light" ? "light" : "dark";
    root.setAttribute("data-theme", normalized);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", normalized === "light" ? "#FFFFFF" : "#0F172A");
    }

    if (themeToggle) {
      const isLight = normalized === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
      );
      themeToggle.setAttribute(
        "title",
        isLight ? "Switch to dark mode" : "Switch to light mode"
      );
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, normalized);
    } catch (e) {
      // Ignore storage quota / privacy mode errors
    }
  }

  if (themeToggle) {
    applyTheme(root.getAttribute("data-theme") || "dark");
    themeToggle.addEventListener("click", function () {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      showToast(next === "light" ? "Light theme enabled" : "Dark theme enabled");
    });
  }

  /* ------------------------------------------------------------------------
     4. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function setMobileMenuOpen(isOpen) {
    if (!primaryNav || !mobileMenuToggle) return;
    primaryNav.classList.toggle("is-open", isOpen);
    mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
    mobileMenuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
  }

  if (mobileMenuToggle && primaryNav) {
    mobileMenuToggle.addEventListener("click", function () {
      const isOpen = mobileMenuToggle.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!isOpen);
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        setMobileMenuOpen(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    });

    document.addEventListener("click", function (event) {
      if (
        primaryNav.classList.contains("is-open") &&
        !primaryNav.contains(event.target) &&
        !mobileMenuToggle.contains(event.target)
      ) {
        setMobileMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Sticky Header Elevation, Scroll Progress & Active Section Highlight
     ------------------------------------------------------------------------ */
  const trackedSections = navLinks
    .map(function (link) {
      return document.getElementById(link.dataset.section);
    })
    .filter(Boolean);

  function setActiveNavLink(sectionId) {
    navLinks.forEach(function (link) {
      const isMatch = link.dataset.section === sectionId;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  let scrollRafPending = false;
  function updateScrollUI() {
    scrollRafPending = false;
    const scrollTop = window.scrollY || window.pageYOffset;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

    if (scrollProgressBar) {
      scrollProgressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    }

    if (header) {
      header.classList.toggle("is-scrolled", scrollTop > 12);
    }

    // Active section tracking (reliably handles top, mid-page, and bottom contact section)
    if (trackedSections.length > 0) {
      const nearBottom = scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActiveNavLink(trackedSections[trackedSections.length - 1].id);
        return;
      }

      const offset = (header ? header.offsetHeight : 68) + 90;
      let activeId = trackedSections[0].id;
      for (let i = 0; i < trackedSections.length; i++) {
        const rect = trackedSections[i].getBoundingClientRect();
        if (rect.top <= offset) {
          activeId = trackedSections[i].id;
        }
      }
      setActiveNavLink(activeId);
    }
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!scrollRafPending) {
        scrollRafPending = true;
        window.requestAnimationFrame(updateScrollUI);
      }
    },
    { passive: true }
  );
  updateScrollUI();

  /* ------------------------------------------------------------------------
     6. Smooth Scroll-Reveal Animations via IntersectionObserver
     ------------------------------------------------------------------------ */
  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "0px 0px -48px 0px",
        threshold: 0.06
      }
    );

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     7. Interactive Filter Pills (Projects & Publications)
     ------------------------------------------------------------------------ */
  function setupFilterGroup(config) {
    const bar = document.querySelector('[data-filter-group="' + config.group + '"]');
    const container = document.getElementById(config.containerId);
    const statusEl = document.getElementById(config.statusId);
    if (!bar || !container) return;

    const buttons = Array.from(bar.querySelectorAll(".filter-pill"));
    const items = Array.from(container.querySelectorAll(config.itemSelector));
    const totalCount = items.length;

    function applyFilter(filterKey) {
      let visibleCount = 0;

      items.forEach(function (item) {
        const categories = (item.dataset.categories || "").split(/\s+/).filter(Boolean);
        const matches = filterKey === "all" || categories.includes(filterKey);
        item.classList.toggle("is-hidden", !matches);
        if (matches) {
          visibleCount += 1;
          // Ensure newly revealed filtered items are visible immediately
          item.classList.add("is-visible");
        }
      });

      buttons.forEach(function (btn) {
        const isActive = btn.dataset.filter === filterKey;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });

      if (statusEl) {
        const noun = visibleCount === 1 ? config.singular : config.plural;
        statusEl.textContent = "Showing " + visibleCount + " of " + totalCount + " " + noun;
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFilter(btn.dataset.filter || "all");
      });
    });
  }

  setupFilterGroup({
    group: "projects",
    containerId: "projects-grid",
    statusId: "projects-filter-status",
    itemSelector: ".project-card",
    singular: "project",
    plural: "projects"
  });

  setupFilterGroup({
    group: "publications",
    containerId: "publications-list",
    statusId: "publications-filter-status",
    itemSelector: ".pub-item",
    singular: "entry",
    plural: "entries"
  });

  /* ------------------------------------------------------------------------
     8. One-Click Email Copy Buttons
     ------------------------------------------------------------------------ */
  const copyEmailButtons = Array.from(document.querySelectorAll("[data-copy-email]"));
  copyEmailButtons.forEach(function (button) {
    button.addEventListener("click", async function () {
      const email = button.getAttribute("data-copy-email");
      if (!email) return;

      const ok = await copyTextToClipboard(email);
      if (ok) {
        button.classList.add("is-copied");
        const label = button.querySelector(".copy-label");
        const originalText = label ? label.textContent : null;
        if (label) label.textContent = "Copied!";

        showToast("Copied " + email);

        window.setTimeout(function () {
          button.classList.remove("is-copied");
          if (label && originalText) label.textContent = originalText;
        }, 1800);
      } else {
        showToast("Unable to access clipboard — email: " + email);
      }
    });
  });

  /* ------------------------------------------------------------------------
     9. Editable Placeholder Publication Links Handler (Zero Dead Links)
     ------------------------------------------------------------------------ */
  const placeholderLinks = Array.from(document.querySelectorAll("[data-placeholder-label]"));
  placeholderLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      const targetName = link.getAttribute("data-placeholder-label") || "URL";
      showToast("Editable placeholder — update the " + targetName + " in index.html");
    });
  });

  /* ------------------------------------------------------------------------
     10. Interactive Citation / BibTeX Modal
     ------------------------------------------------------------------------ */
  const citeModal = document.getElementById("cite-modal");
  const citeModalTitle = document.getElementById("cite-modal-title");
  const citeCodeContent = document.getElementById("cite-code-content");
  const citeModalClose = document.getElementById("cite-modal-close");
  const citeCopyBtn = document.getElementById("cite-copy-btn");
  const citeCopyLabel = document.getElementById("cite-copy-label");
  const citeDownloadBtn = document.getElementById("cite-download-btn");
  const citeTabs = Array.from(document.querySelectorAll("[data-cite-tab]"));

  let activeCitation = {
    id: "",
    title: "",
    bibtex: "",
    plain: "",
    mode: "bibtex"
  };

  function renderCitationModalContent() {
    if (!citeCodeContent) return;
    const isBibtex = activeCitation.mode === "bibtex";
    citeCodeContent.textContent = isBibtex ? activeCitation.bibtex : activeCitation.plain;

    citeTabs.forEach(function (tab) {
      const selected = tab.dataset.citeTab === activeCitation.mode;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });

    if (citeCopyLabel) {
      citeCopyLabel.textContent = isBibtex ? "Copy BibTeX" : "Copy Citation";
    }
    if (citeCopyBtn) {
      citeCopyBtn.classList.remove("is-copied");
    }
  }

  function openCitationModal(pubId) {
    if (!citeModal) return;
    const item = document.querySelector('.pub-item[data-pub-id="' + pubId + '"]');
    if (!item) return;

    const template = item.querySelector(".bibtex-template");
    activeCitation = {
      id: pubId,
      title: item.dataset.pubTitle || "Publication Citation",
      bibtex: template ? template.content.textContent.trim() : "",
      plain: item.dataset.pubCitation || "",
      mode: "bibtex"
    };

    if (citeModalTitle) {
      citeModalTitle.textContent = activeCitation.title;
    }

    renderCitationModalContent();

    if (typeof citeModal.showModal === "function") {
      citeModal.showModal();
    } else {
      citeModal.setAttribute("open", "");
    }
  }

  function closeCitationModal() {
    if (!citeModal) return;
    if (typeof citeModal.close === "function") {
      citeModal.close();
    } else {
      citeModal.removeAttribute("open");
    }
  }

  document.querySelectorAll("[data-open-bibtex]").forEach(function (button) {
    button.addEventListener("click", function () {
      openCitationModal(button.getAttribute("data-open-bibtex"));
    });
  });

  citeTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activeCitation.mode = tab.dataset.citeTab === "plain" ? "plain" : "bibtex";
      renderCitationModalContent();
    });
  });

  if (citeModalClose) {
    citeModalClose.addEventListener("click", closeCitationModal);
  }

  if (citeModal) {
    // Close when clicking the native <dialog> backdrop
    citeModal.addEventListener("click", function (event) {
      if (event.target === citeModal) {
        closeCitationModal();
      }
    });
  }

  if (citeCopyBtn) {
    citeCopyBtn.addEventListener("click", async function () {
      const payload =
        activeCitation.mode === "bibtex" ? activeCitation.bibtex : activeCitation.plain;
      const ok = await copyTextToClipboard(payload);
      if (ok) {
        citeCopyBtn.classList.add("is-copied");
        if (citeCopyLabel) {
          citeCopyLabel.textContent = "Copied!";
        }
        showToast(
          activeCitation.mode === "bibtex"
            ? "BibTeX entry copied to clipboard"
            : "Citation copied to clipboard"
        );
        window.setTimeout(function () {
          citeCopyBtn.classList.remove("is-copied");
          if (citeCopyLabel) {
            citeCopyLabel.textContent =
              activeCitation.mode === "bibtex" ? "Copy BibTeX" : "Copy Citation";
          }
        }, 1800);
      }
    });
  }

  if (citeDownloadBtn) {
    citeDownloadBtn.addEventListener("click", function () {
      if (!activeCitation.bibtex) return;
      const blob = new Blob([activeCitation.bibtex + "\n"], {
        type: "application/x-bibtex;charset=utf-8"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = (activeCitation.id || "citation") + ".bib";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Downloaded " + (activeCitation.id || "citation") + ".bib");
    });
  }
})();
