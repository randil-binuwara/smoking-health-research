/**
 * ui.js — Header scroll state, mobile drawer, scroll reveals, counters, and nav highlighting
 */

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1. Sticky header scroll state
const siteHeader = document.getElementById("siteHeader");
if (siteHeader) {
  const onScroll = () => {
    siteHeader.classList.toggle("scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

// 2. Mobile navigation drawer toggle
const navToggle = document.getElementById("navToggle");
const mobileDrawer = document.getElementById("mobileDrawer");
if (navToggle && mobileDrawer) {
  const MENU_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>';
  const CLOSE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg>';

  const setDrawerState = (open) => {
    mobileDrawer.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    navToggle.innerHTML = open ? CLOSE_SVG : MENU_SVG;
  };

  navToggle.addEventListener("click", () => {
    setDrawerState(!mobileDrawer.classList.contains("open"));
  });

  mobileDrawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setDrawerState(false));
  });
}

// 3. Scroll reveal (IntersectionObserver)
const revealEls = document.querySelectorAll(".reveal");
if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  revealEls.forEach((el) => el.classList.add("show"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  revealEls.forEach((el) => revealObserver.observe(el));
}

// 4. Number count-up animation when visible
const countEls = document.querySelectorAll("[data-count]");
if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  countEls.forEach((el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    el.textContent = target.toLocaleString();
  });
} else {
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10) || 0;
        let current = 0;
        const step = Math.max(1, Math.ceil(target / 40));
        const timer = setInterval(() => {
          current = Math.min(target, current + step);
          el.textContent = current.toLocaleString();
          if (current >= target) clearInterval(timer);
        }, 20);
        counterObserver.unobserve(el);
      });
    },
    { threshold: 0.3 }
  );
  countEls.forEach((el) => counterObserver.observe(el));
}

// 5. Active nav link highlighting on scroll
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav-links a[href^='/#']");
if (sections.length && navLinks.length && "IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navLinks.forEach((a) => {
            a.classList.toggle("active", a.getAttribute("href") === `/#${id}`);
          });
        }
      });
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );
  sections.forEach((sec) => sectionObserver.observe(sec));
}
