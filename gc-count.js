// Page-view counter for GoatCounter, served from the blog itself (/gc-count.js)
// instead of gc.zgo.at/count.js, so no third-party code runs on the site.
// Quartz's goatcounter setting loads this file and then calls goatcounter.count()
// on every page change.
//
// Sends only: the page path, its title, the referrer and the screen width.
// The first page of a visit also sends a "visit" event: GoatCounter counts an
// event once per visitor session (8 hours), so it gives the number of people
// without counting someone twice for reading several pages.
// No cookies, no local storage except the opt-out below.
// Not counted: localhost and home networks (previews), pages opened as files,
// pages inside frames, headless browsers, and any browser that opened the site
// once with #toggle-goatcounter (open it again to count that browser again).
(function () {
  "use strict";
  var gc = (window.goatcounter = window.goatcounter || {});

  try {
    if (location.hash === "#toggle-goatcounter") {
      var lang = (document.documentElement.lang || "ko").slice(0, 2);
      var say = {
        ko: ["이 브라우저의 방문은 이제 조회수에 넣지 않습니다.\n다시 넣으려면 같은 링크를 한 번 더 누르세요.", "이 브라우저의 방문을 다시 조회수에 넣습니다."],
        en: ["Visits from this browser are no longer counted.\nPress the same link again to be counted again.", "Visits from this browser are counted again."],
        ja: ["このブラウザの訪問は、今後数えません。\nもう一度数えるようにするには、同じリンクをもう一度押してください。", "このブラウザの訪問を、また数えるようにしました。"],
      }[lang] || null;
      say = say || ["이 브라우저의 방문은 이제 조회수에 넣지 않습니다.\n다시 넣으려면 같은 링크를 한 번 더 누르세요.", "이 브라우저의 방문을 다시 조회수에 넣습니다."];
      if (localStorage.getItem("skipgc") === "t") {
        localStorage.removeItem("skipgc");
        alert(say[1]);
      } else {
        localStorage.setItem("skipgc", "t");
        alert(say[0]);
      }
      // the address keeps no #toggle-goatcounter, so a reload does not flip it back
      history.replaceState(null, "", location.pathname + location.search);
    }
  } catch (_) {}

  function skip() {
    if (location.protocol === "file:") return true;
    if (/(localhost$|^127\.|^10\.|^172\.(1[6-9]|2[0-9]|3[01])\.|^192\.168\.|^0\.0\.0\.0$)/.test(location.hostname)) return true;
    try {
      if (window.top !== window) return true;
    } catch (_) {
      return true;
    }
    try {
      if (localStorage.getItem("skipgc") === "t") return true;
    } catch (_) {}
    if (navigator.webdriver) return true;
    return false;
  }

  gc.count = function (vars) {
    if (skip() || !gc.endpoint) return;
    vars = vars || {};
    // Quartz changes pages without reloading, so document.referrer stays the
    // first page's referrer; only the first view of a visit gets it.
    // A visit starts on the first page opened from outside the site. Quartz changes
    // pages without reloading (gc._sent); Zola loads every page anew, so a referrer
    // from this site also means the visit already started.
    var ref = gc._sent ? "" : document.referrer;
    gc._sent = true;
    try {
      if (ref && new URL(ref).host === location.host) ref = ""; // moving between pages is not a referral
    } catch (_) {}
    // The "visit" event goes with every full page load (once per load on Quartz). It
    // must not depend on the referrer: the home address and short links redirect, so
    // the page a visitor lands on always has this site as its referrer. GoatCounter
    // counts an event once per visitor session, so sending it again costs nothing.
    var first = !gc._counted;
    gc._counted = true;
    send([
      ["p", vars.path || location.pathname],
      ["t", vars.title || document.title],
      ["r", ref],
      ["s", String(screen.width)],
      ["b", "0"],
    ]);
    if (first) send([["p", "visit"], ["t", "방문자"], ["e", "true"], ["r", ref], ["s", String(screen.width)], ["b", "0"]]);
  };

  function send(params) {
    var q = params
      .concat([["rnd", Math.random().toString(36).slice(2)]])
      .map(function (kv) {
        return kv[0] + "=" + encodeURIComponent(kv[1]);
      })
      .join("&");
    var url = gc.endpoint + "?" + q;
    if (!(navigator.sendBeacon && navigator.sendBeacon(url))) new Image().src = url;
  }
})();
