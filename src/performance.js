// Lightweight presentation tweaks for phones that struggle with the decorative UI.
// This file is appended after the bundled application so it does not alter app logic.
(() => {
  const root = document.documentElement;
  const lowMemory = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4;
  const fewCores = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;
  const isSmallTouchDevice = matchMedia("(max-width: 700px) and (pointer: coarse)").matches;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const style = document.createElement("style");
  style.textContent = `
    /* Keep off-screen photo cards from consuming layout/paint work until needed. */
    .pol { content-visibility: auto; contain-intrinsic-size: 220px 300px; }
    @media (max-width: 700px) {
      .pol, .card, .note { transition: none !important; }
      .pol:hover, .card:hover, .note:hover { transform: none !important; }
    }
    body.auto-lite { background-attachment: scroll !important; }
    body.auto-lite *, body.auto-lite *::before, body.auto-lite *::after {
      animation: none !important;
      transition-duration: .01ms !important;
      scroll-behavior: auto !important;
    }
    body.auto-lite #hearts, body.auto-lite #bgi { display: none !important; }
    body.auto-lite .card, body.auto-lite .pol, body.auto-lite .dmb,
    body.auto-lite #pl, body.auto-lite #dm { box-shadow: none !important; }
    body.auto-lite .hero:before { display: none !important; }
    body.app-paused *, body.app-paused *::before, body.app-paused *::after {
      animation-play-state: paused !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
    }
  `;
  document.head.appendChild(style);

  if ((lowMemory || fewCores) && isSmallTouchDevice) {
    document.body.classList.add("auto-lite");
  }

  const syncVisibility = () => document.body.classList.toggle("app-paused", document.hidden);
  document.addEventListener("visibilitychange", syncVisibility, { passive: true });
  syncVisibility();

  // Honor system setting changes while the app remains open.
  const applyMotionPreference = () => {
    document.body.classList.toggle("system-reduced-motion", reducedMotion.matches);
  };
  applyMotionPreference();
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", applyMotionPreference);
})();
