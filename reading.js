// Reading aids (served from the blog itself, loaded on every page by scripts/build.py):
//  1. a thin bar at the top of the window that fills as the post is read;
//  2. callouts and tables rise in once, the first time they scroll into view.
// Nothing moves for people who asked their system for reduced motion, and without
// JavaScript everything is simply shown.
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. reading progress bar
  var bar = null;
  var ticking = false;
  function ensureBar() {
    if (bar && document.body.contains(bar)) return bar;
    bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    return bar;
  }
  function update() {
    ticking = false;
    var b = ensureBar();
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    b.style.transform = "scaleX(" + p + ")";
  }
  function schedule() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  // 2. callouts and tables appear once
  var observer =
    !reduce && "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (e) {
              if (!e.isIntersecting) return;
              e.target.classList.add("reveal-in");
              e.target.classList.remove("reveal-pending");
              observer.unobserve(e.target);
            });
          },
          { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
        )
      : null;

  function scan() {
    if (!observer) return;
    var h = window.innerHeight;
    document
      .querySelectorAll("article .callout, article .table-container, article > table, article blockquote:not(.callout)")
      .forEach(function (el) {
        if (el.dataset.reveal) return;
        el.dataset.reveal = "1";
        // already on screen when the page opens: leave it alone
        if (el.getBoundingClientRect().top < h * 0.92) return;
        el.classList.add("reveal-pending");
        observer.observe(el);
      });
  }

  function init() {
    scan();
    schedule();
  }
  document.addEventListener("nav", function () {
    setTimeout(init, 50);
  }); // Quartz fires this after every page load
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
