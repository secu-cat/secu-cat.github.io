// Comments under each post, from the blog's own comment server (comments/ in the repo,
// at comments.secu-cat.com). Sign-in is Kakao Login; the server keeps the login in its
// own HttpOnly cookie, so this script stores nothing in the browser.
// The comments load only when the reader scrolls near them.
(function () {
  "use strict";
  var box = document.getElementById("comments");
  if (!box) return;
  var api = (box.getAttribute("data-api") || "").replace(/\/+$/, "");
  var lang = box.getAttribute("data-lang") || "ko";
  var T = {};
  try {
    T = JSON.parse(box.querySelector(".comments-t").textContent);
  } catch (_) {}
  var page = box.getAttribute("data-page") || location.pathname; // the post's first address, kept when it moves
  var state = { user: null, comments: [], loaded: false };

  function t(k) {
    return T["c_" + k] || k;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function call(method, path, body) {
    var opt = { method: method, credentials: "include", headers: {} };
    if (body) {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(body);
    }
    return fetch(api + path, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        data._status = r.status;
        return data;
      });
    });
  }
  var when = (function () {
    try {
      var f = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
      return function (s) { return f.format(new Date(s * 1000)); };
    } catch (_) {
      return function (s) { return new Date(s * 1000).toLocaleString(); };
    }
  })();

  // ---- drawing

  var message = el("p", "comments-message");
  message.hidden = true;
  var list = el("ol", "comments-list");
  var form = el("div", "comments-form");
  box.appendChild(message);
  box.appendChild(list);
  box.appendChild(form);

  function say(text) {
    message.textContent = text || "";
    message.hidden = !text;
  }

  function drawList() {
    list.textContent = "";
    if (!state.comments.length) {
      list.appendChild(el("li", "comments-empty", t("empty")));
      return;
    }
    state.comments.forEach(function (c) {
      var li = el("li", "comment" + (c.own ? " own" : ""));
      li.id = "comment-" + c.id;
      var head = el("div", "comment-head");
      head.appendChild(el("strong", "comment-name", c.name));
      var time = el("time", "comment-time", when(c.created));
      time.setAttribute("datetime", new Date(c.created * 1000).toISOString());
      head.appendChild(time);
      if (c.canDelete) {
        var del = el("button", "comment-delete", t("delete"));
        del.type = "button";
        del.addEventListener("click", function () { remove(c, del); });
        head.appendChild(del);
      }
      li.appendChild(head);
      li.appendChild(el("p", "comment-body", c.body));
      list.appendChild(li);
    });
  }

  // the storage notice, with a link to the privacy policy
  function notice() {
    var p = el("p", "comments-note", t("notice") + " ");
    var href = box.getAttribute("data-privacy");
    if (href) {
      var a = el("a", null, T.privacy || "Privacy");
      a.href = href;
      p.appendChild(a);
    }
    return p;
  }

  function drawForm() {
    form.textContent = "";
    if (!state.user) {
      var back = location.origin + location.pathname + location.search;
      var a = el("a", "comments-login", t("login"));
      a.href = api + "/auth/kakao?return=" + encodeURIComponent(back);
      form.appendChild(a);
      form.appendChild(notice());
      return;
    }
    var who = el("p", "comments-who", t("signed_in").replace("NAME", state.user.name) + " ");
    var out = el("button", "comments-logout", t("logout"));
    out.type = "button";
    out.addEventListener("click", logout);
    who.appendChild(out);
    var area = el("textarea", "comments-input");
    area.maxLength = 1000;
    area.rows = 4;
    area.placeholder = t("placeholder");
    area.setAttribute("aria-label", t("placeholder"));
    var send = el("button", "comments-submit", t("submit"));
    send.type = "button";
    send.addEventListener("click", function () { post(area, send); });
    form.appendChild(who);
    form.appendChild(area);
    form.appendChild(send);
    form.appendChild(notice());
  }

  // ---- actions

  function load() {
    if (state.loaded) return;
    state.loaded = true;
    Promise.all([call("GET", "/me"), call("GET", "/comments?page=" + encodeURIComponent(page))])
      .then(function (r) {
        state.user = r[0].user || null;
        if (r[1]._status !== 200) throw new Error("load");
        state.comments = r[1].comments || [];
        drawList();
        drawForm();
      })
      .catch(function () {
        say(t("load_error"));
      });
  }

  function post(area, button) {
    var body = area.value.trim();
    if (!body) return;
    button.disabled = true;
    say("");
    call("POST", "/comments", { page: page, body: body })
      .then(function (r) {
        if (r._status === 201 && r.comment) {
          state.comments.push(r.comment);
          area.value = "";
          drawList();
        } else if (r._status === 401) {
          state.user = null;
          drawForm();
        } else if (r._status === 429) {
          say(t("slow"));
        } else {
          say(t("send_error"));
        }
      })
      .catch(function () { say(t("send_error")); })
      .then(function () { button.disabled = false; });
  }

  function remove(c, button) {
    if (!confirm(t("confirm_delete"))) return;
    button.disabled = true;
    call("DELETE", "/comments/" + c.id).then(function (r) {
      if (r._status === 200) {
        state.comments = state.comments.filter(function (x) { return x.id !== c.id; });
        drawList();
      } else {
        button.disabled = false;
      }
    }, function () { button.disabled = false; });
  }

  function logout() {
    call("POST", "/auth/logout").then(function () {
      state.user = null;
      state.comments.forEach(function (c) { c.own = false; c.canDelete = false; });
      drawList();
      drawForm();
    });
  }

  // back from Kakao Login: "#comments" (signed in) or "#comments-login-failed"
  if (location.hash === "#comments-login-failed") {
    say(t("login_failed"));
    history.replaceState(null, "", location.pathname + location.search + "#comments");
    load();
  }
  if (location.hash === "#comments" || !("IntersectionObserver" in window)) {
    load();
  } else {
    var seen = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        seen.disconnect();
        load();
      }
    }, { rootMargin: "600px 0px" });
    seen.observe(box);
  }
})();
