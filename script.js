document.body.classList.add("js-ready");

const topNav = document.querySelector(".top-nav");
const navLinksEl = document.querySelector(".nav-links");
const navIndicator = document.querySelector(".nav-indicator");
const mobileToggle = document.querySelector(".nav-mobile-toggle");
const statusLabel = document.querySelector(".status-label");
const sections = [...document.querySelectorAll("main .section")];
const navLinks = [...document.querySelectorAll(".nav-links a")];
const navTargets = navLinks
  .map((link) => {
    const id = (link.getAttribute("href") || "").replace(/^#/, "");
    return { link, id, el: document.getElementById(id) };
  })
  .filter((item) => item.el);
const mobileMq = window.matchMedia("(max-width: 760px)");

let activeLink = navLinks[0] || null;
let hoveredLink = null;
let syncRafId = 0;

const setMobileMenu = (open) => {
  if (!topNav) return;
  topNav.classList.toggle("is-menu-open", open);
  if (mobileToggle) {
    mobileToggle.setAttribute("aria-expanded", String(open));
  }
};

const moveIndicator = (targetLink, { hovering = false } = {}) => {
  if (!navIndicator || !navLinksEl || !targetLink || mobileMq.matches) return;
  const left = targetLink.offsetLeft;
  const width = targetLink.offsetWidth;
  if (!width) return;

  navIndicator.style.width = `${width}px`;
  navIndicator.style.transform = `translate3d(${left}px, 0, 0)`;
  navIndicator.classList.add("is-ready");
  navIndicator.classList.toggle("is-hovering", hovering);
};

// Re-sync indicator smoothly while nav gap transitions between expanded & floated states
const trackIndicatorDuringTransition = () => {
  cancelAnimationFrame(syncRafId);
  if (navIndicator) navIndicator.classList.add("is-tracking");
  const start = performance.now();
  const step = (now) => {
    moveIndicator(hoveredLink || activeLink, { hovering: Boolean(hoveredLink) });
    if (now - start < 600) {
      syncRafId = requestAnimationFrame(step);
    } else if (navIndicator) {
      navIndicator.classList.remove("is-tracking");
    }
  };
  syncRafId = requestAnimationFrame(step);
};

const updateNavState = () => {
  const isScrolled = window.scrollY > 20;

  if (topNav) {
    const prev = topNav.getAttribute("data-scrolled") === "true";
    if (prev !== isScrolled) {
      topNav.setAttribute("data-scrolled", String(isScrolled));
      trackIndicatorDuringTransition();
    }
  }

  const nearBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
  const activeOffset = topNav ? topNav.offsetHeight + 48 : 112;

  const activeTarget = nearBottom
    ? navTargets[navTargets.length - 1]
    : navTargets
        .filter((item) => item.el.getBoundingClientRect().top + window.scrollY <= window.scrollY + activeOffset)
        .pop() || navTargets[0];

  if (!activeTarget) return;

  let nextActive = activeLink;
  navLinks.forEach((link) => {
    const isMatch = link === activeTarget.link;
    link.classList.toggle("is-active", isMatch);
    if (isMatch) nextActive = link;
  });

  if (nextActive) {
    activeLink = nextActive;
    if (statusLabel) {
      statusLabel.textContent = nextActive.textContent.trim();
    }
    if (!hoveredLink) {
      moveIndicator(activeLink);
    }
  }
};

if (navLinksEl) {
  navLinksEl.addEventListener("mouseleave", () => {
    hoveredLink = null;
    moveIndicator(activeLink);
  });
}

navLinks.forEach((link) => {
  link.addEventListener("mouseenter", () => {
    if (mobileMq.matches) return;
    hoveredLink = link;
    moveIndicator(link, { hovering: true });
  });

  link.addEventListener("click", () => {
    activeLink = link;
    hoveredLink = null;
    moveIndicator(link);
    if (mobileMq.matches) {
      setMobileMenu(false);
    }
  });
});

if (mobileToggle) {
  mobileToggle.addEventListener("click", (event) => {
    event.stopPropagation();
    const isOpen = topNav && topNav.classList.contains("is-menu-open");
    setMobileMenu(!isOpen);
  });
}

document.addEventListener("click", (event) => {
  if (!topNav || !topNav.classList.contains("is-menu-open")) return;
  if (!topNav.contains(event.target)) {
    setMobileMenu(false);
  }
});

updateNavState();
requestAnimationFrame(() => moveIndicator(activeLink));

window.addEventListener("scroll", updateNavState, { passive: true });
window.addEventListener(
  "resize",
  () => {
    if (!mobileMq.matches) setMobileMenu(false);
    updateNavState();
    moveIndicator(hoveredLink || activeLink, { hovering: Boolean(hoveredLink) });
  },
  { passive: true }
);

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  sections.forEach((section) => revealObserver.observe(section));
} else {
  sections.forEach((section) => section.classList.add("is-visible"));
}
