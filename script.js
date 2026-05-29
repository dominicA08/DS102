/**
 * SETS — DS 102 Educational Web Application
 * Handles: loader, landing, themes, navigation, scroll animations, interactivity
 */

(function () {
  "use strict";

  const STORAGE_KEY = "ds102-sets-theme";
  const LANDING_KEY = "ds102-sets-landing-seen";

  /* --------------------------------------------------------------------------
     Utility helpers
     -------------------------------------------------------------------------- */
  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  function $$(selector, root = document) {
    return Array.from(root.querySelectorAll(selector));
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* --------------------------------------------------------------------------
     Page loader
     -------------------------------------------------------------------------- */
  function initLoader() {
    const loader = $("#page-loader");
    if (!loader) return;

    window.addEventListener("load", () => {
      setTimeout(() => loader.classList.add("is-hidden"), 400);
    });
  }

  /* --------------------------------------------------------------------------
     Theme system (default / dark / light) + localStorage
     -------------------------------------------------------------------------- */
  function applyTheme(theme) {
    const valid = ["default", "dark", "light"];
    const chosen = valid.includes(theme) ? theme : "default";

    document.documentElement.setAttribute("data-theme", chosen);

    $$(".theme-btn").forEach((btn) => {
      const isActive = btn.dataset.theme === chosen;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    try {
      localStorage.setItem(STORAGE_KEY, chosen);
    } catch (_) {
      /* private browsing */
    }
  }

  function initTheme() {
    let saved = "default";
    try {
      saved = localStorage.getItem(STORAGE_KEY) || "default";
    } catch (_) {}

    applyTheme(saved);

    const panel = $("#theme-panel");
    const fab = $("#theme-fab");

    fab?.addEventListener("click", (e) => {
      e.stopPropagation();
      panel?.classList.toggle("is-open");
      fab.setAttribute("aria-expanded", panel?.classList.contains("is-open") ? "true" : "false");
    });

    $$(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.theme);
      });
    });

    document.addEventListener("click", (e) => {
      if (!panel?.contains(e.target)) {
        panel?.classList.remove("is-open");
        fab?.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* --------------------------------------------------------------------------
     Landing overlay — blur background, fade on click / key
     -------------------------------------------------------------------------- */
  function dismissLanding(landing) {
    if (!landing || landing.classList.contains("is-exiting")) return;

    landing.classList.add("is-exiting");
    document.body.classList.remove("landing-active");
    document.body.classList.add("landing-revealed");

    try {
      sessionStorage.setItem(LANDING_KEY, "1");
    } catch (_) {}

    setTimeout(() => {
      landing.remove();
      stopParticles();
    }, 750);
  }

  function initLanding() {
    const landing = $("#landing");
    if (!landing) return;

    document.body.classList.add("landing-active");

    /* Skip landing if user already continued this session */
    try {
      if (sessionStorage.getItem(LANDING_KEY) === "1") {
        document.body.classList.remove("landing-active");
        document.body.classList.add("landing-revealed");
        landing.remove();
        return;
      }
    } catch (_) {}

    initParticles();

    const continueBtn = $("#landing-continue");

    const handleContinue = () => dismissLanding(landing);

    landing.addEventListener("click", handleContinue);
    continueBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      handleContinue();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        if (!landing.classList.contains("is-exiting")) {
          e.preventDefault();
          handleContinue();
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     Floating particles on landing canvas
     -------------------------------------------------------------------------- */
  let particleFrame = null;
  let particles = [];

  function initParticles() {
    const canvas = $("#particle-canvas");
    if (!canvas || prefersReducedMotion()) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    const count = Math.min(60, Math.floor((canvas.width * canvas.height) / 18000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      alpha: Math.random() * 0.5 + 0.2,
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#3dffc8";

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      particleFrame = requestAnimationFrame(draw);
    }

    draw();
  }

  function stopParticles() {
    if (particleFrame) cancelAnimationFrame(particleFrame);
    particleFrame = null;
  }

  /* --------------------------------------------------------------------------
     Header scroll state + mobile navigation
     -------------------------------------------------------------------------- */
  function initNavigation() {
    const header = $("#site-header");
    const nav = $("#main-nav");
    const toggle = $("#nav-toggle");
    const links = $$(".nav-link");

    /* Sticky header shadow */
    function onScroll() {
      header?.classList.toggle("is-scrolled", window.scrollY > 12);
      updateActiveNav(links);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* Hamburger menu */
    toggle?.addEventListener("click", () => {
      const open = nav?.classList.toggle("is-open");
      toggle.classList.toggle("is-active", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });

    links.forEach((link) => {
      link.addEventListener("click", () => {
        nav?.classList.remove("is-open");
        toggle?.classList.remove("is-active");
        toggle?.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });

    /* Smooth scroll for in-page anchors */
    links.forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (!href?.startsWith("#")) return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 72;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      });
    });
  }

  function updateActiveNav(links) {
    const offset = (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 72) + 80;
    const scrollPos = window.scrollY + offset;

    let current = links[0];
    links.forEach((link) => {
      const id = link.getAttribute("href");
      if (!id?.startsWith("#")) return;
      const section = document.querySelector(id);
      if (section && section.offsetTop <= scrollPos) {
        current = link;
      }
    });

    links.forEach((l) => l.classList.toggle("is-active", l === current));
  }

  /* --------------------------------------------------------------------------
     Scroll reveal animations (Intersection Observer)
     -------------------------------------------------------------------------- */
  function initScrollReveal() {
    const items = $$(".reveal");
    if (!items.length) return;

    if (prefersReducedMotion()) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* --------------------------------------------------------------------------
     Interactive educational cards (expand on click / keyboard)
     -------------------------------------------------------------------------- */
  function initInteractiveCards() {
    $$(".interactive-card").forEach((card) => {
      const detail = $(".card-detail", card);

      function toggle() {
        const expanded = card.classList.toggle("is-expanded");
        if (detail) detail.hidden = !expanded;
        card.setAttribute("aria-expanded", expanded ? "true" : "false");
      }

      card.addEventListener("click", () => {
        if (detail) toggle();
        else {
          card.style.transform = "scale(0.98)";
          setTimeout(() => {
            card.style.transform = "";
          }, 150);
        }
      });

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     Venn diagram interactive legend
     -------------------------------------------------------------------------- */
  function initVennDiagram() {
    const diagram = $(".venn-diagram");
    const caption = $("#venn-caption");
    const buttons = $$(".venn-btn");

    const captions = {
      union: "Union highlights everything in A or B (or both).",
      intersection: "Intersection is the overlapping region — elements in A and B.",
      difference: "Difference A − B emphasizes elements in A but not in B.",
      complement: "Complement A′ is everything in U that is not in A.",
    };

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.venn;
        buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
        diagram?.setAttribute("data-highlight", mode);
        if (caption && captions[mode]) caption.textContent = captions[mode];
      });
    });

    diagram?.setAttribute("data-highlight", "union");
  }

  /* --------------------------------------------------------------------------
     Footer year
     -------------------------------------------------------------------------- */
  function initFooter() {
    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  function init() {
    initLoader();
    initTheme();
    initLanding();
    initNavigation();
    initScrollReveal();
    initInteractiveCards();
    initVennDiagram();
    initFooter();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
