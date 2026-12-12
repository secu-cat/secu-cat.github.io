// Chart frames (scripts/charts.py): keeps each embedded chart in the blog's light or
// dark theme and sizes the frame to the chart's height. Served from the blog itself.
(function () {
  "use strict";

  function isDark() {
    return document.documentElement.getAttribute("saved-theme") === "dark";
  }

  function sync() {
    var want = isDark() ? "#dark" : "#light";
    document.querySelectorAll("iframe.ztd-chart-frame").forEach(function (f) {
      var src = f.getAttribute("src").split("#")[0] + want;
      if (f.getAttribute("src") !== src) f.setAttribute("src", src);
    });
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || e.data.ztdChart !== true) return;
    var h = Number(e.data.height);
    if (!(h > 50 && h < 4000)) return;
    document.querySelectorAll("iframe.ztd-chart-frame").forEach(function (f) {
      if (f.contentWindow === e.source) f.style.height = h + "px";
    });
  });

  // Scroll-driven drawing: tell each chart how far it has moved up the screen.
  // 0 when its top is at 85% of the window height, 1 when it reaches 30%.
  var ticking = false;
  function progress() {
    ticking = false;
    var h = window.innerHeight;
    document.querySelectorAll("iframe.ztd-chart-frame").forEach(function (f) {
      var top = f.getBoundingClientRect().top;
      var p = Math.max(0, Math.min(1, (h * 0.85 - top) / (h * 0.55)));
      if (f.contentWindow) f.contentWindow.postMessage({ ztdScroll: p }, location.origin);
    });
  }
  function schedule() {
    if (!ticking) { ticking = true; requestAnimationFrame(progress); }
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  document.addEventListener("load", function (e) {
    if (e.target && e.target.classList && e.target.classList.contains("ztd-chart-frame")) setTimeout(progress, 50);
  }, true);
  document.addEventListener("nav", function () { setTimeout(progress, 300); });

  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["saved-theme"] });
  document.addEventListener("nav", sync); // Quartz fires this after every page load
  if (document.readyState !== "loading") sync();
  else document.addEventListener("DOMContentLoaded", sync);
})();
