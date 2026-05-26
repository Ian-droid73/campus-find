// ══════════════════════════════════════════════════════
//  nav.js
//  Handles: mobile hamburger toggle, navbar scroll class,
//  and active link highlighting.
// ══════════════════════════════════════════════════════

const hamburger = document.getElementById("hamburger");
const navLinks  = document.getElementById("navLinks");
const navbar    = document.getElementById("navbar");

// ── Toggle mobile menu ────────────────────────────────
if (hamburger) {
  hamburger.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    hamburger.classList.toggle("open", isOpen);
    hamburger.setAttribute("aria-expanded", isOpen);
  });
}

// Close mobile menu when a link is clicked
navLinks?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    hamburger?.classList.remove("open");
  });
});

// ── Navbar background on scroll ───────────────────────
window.addEventListener("scroll", () => {
  navbar?.classList.toggle("scrolled", window.scrollY > 20);
}, { passive: true });

// ── Mark the correct nav link as active ───────────────
const currentPath = window.location.pathname.split("/").pop() || "index.html";
navLinks?.querySelectorAll("a").forEach(link => {
  const linkPath = link.getAttribute("href").split("/").pop();
  if (linkPath === currentPath) {
    link.classList.add("active");
  } else {
    link.classList.remove("active");
  }
});
