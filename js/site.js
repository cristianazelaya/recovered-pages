(function () {
  var COUNT = "https://librecounter.org/count?url=";

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href*='releases/download/']");
    if (!a) return;
    var file = (a.getAttribute("href") || "").split("/").pop() || "file";
    var kind = /\.epub$/i.test(file) ? "epub" : "pdf";
    var page = "https://recoveredpages.github.io/downloads/" + kind + "/" + file;
    var img = new Image();
    img.src = COUNT + encodeURIComponent(page);
  }, true);
})();

/* Form confirmations: inline messages that screen readers announce. */
(function () {
  function statusFor(form) {
    var next = form.nextElementSibling;
    if (next && next.classList.contains("form-status")) return next;
    var el = document.createElement("p");
    el.className = "form-status";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    form.parentNode.insertBefore(el, form.nextSibling);
    return el;
  }

  function setStatus(el, text, isError) {
    el.classList.toggle("is-error", !!isError);
    // Clear first so the same message is announced again on a repeat submit.
    el.textContent = "";
    window.setTimeout(function () { el.textContent = text; }, 50);
  }

  // Email updates (Buttondown): the form still posts to its popup window as before.
  Array.prototype.forEach.call(document.querySelectorAll('form.updates-email[action*="buttondown.com"]'), function (form) {
    form.addEventListener("submit", function () {
      setStatus(statusFor(form), "Check your email to confirm your subscription.", false);
    });
  });

  // Feedback (Formspree): send with fetch and show the result inline.
  Array.prototype.forEach.call(document.querySelectorAll('form.feedback-form[action*="formspree.io"]'), function (form) {
    if (!window.fetch || !window.FormData) return; // fall back to a normal submit
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var status = statusFor(form);
      var button = form.querySelector('[type="submit"]');
      if (button) button.disabled = true;
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      }).then(function (res) {
        if (res.ok) {
          form.reset();
          setStatus(status, "Thank you. Your feedback has been sent.", false);
          return;
        }
        return res.json().catch(function () { return null; }).then(function (data) {
          var detail = "";
          if (data && data.errors && data.errors.length) {
            detail = " " + data.errors.map(function (e) { return (e.field ? e.field + ": " : "") + e.message; }).join(", ");
          }
          setStatus(status, "Sorry, your feedback could not be sent." + detail + " Please check the form and try again.", true);
        });
      }).catch(function () {
        setStatus(status, "Sorry, your feedback could not be sent. Please check your connection and try again.", true);
      }).then(function () {
        if (button) button.disabled = false;
      });
    });
  });
})();

/* "Back to the library": return to the filtered view and scroll position the reader left. */
(function () {
  var LIB_KEY = "rp-library-state";
  var links = document.querySelectorAll("a.back-link");
  if (!links.length) return;

  function savedState() {
    try {
      var raw = sessionStorage.getItem(LIB_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function cameFromLibrary() {
    if (!document.referrer) return false;
    try {
      var ref = new URL(document.referrer);
      if (ref.origin !== window.location.origin) return false;
      var here = window.location.pathname.replace(/books\/[^\/]*$/, "");
      return ref.pathname === here || ref.pathname === here + "index.html";
    } catch (e) { return false; }
  }

  function libraryHref(state) {
    var search = state && state.search ? state.search : "";
    return "../index.html" + search;
  }

  var state = savedState();
  if (state) {
    Array.prototype.forEach.call(links, function (a) { a.setAttribute("href", libraryHref(state)); });
  }

  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      var st = savedState();
      if (!st) return; // no remembered state: the plain link goes to index.html
      ev.preventDefault();
      if (cameFromLibrary() && window.history.length > 1) {
        window.history.back();
        return;
      }
      try { sessionStorage.setItem("rp-library-restore", String(st.y || 0)); } catch (e) {}
      window.location.href = libraryHref(st);
    });
  });
})();

/* Light/dark theme toggle. The initial theme is set by the inline script in <head>. */
(function () {
  var root = document.documentElement;
  var buttons = document.querySelectorAll(".theme-toggle");
  if (!buttons.length) return;

  function current() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function sync() {
    var dark = current() === "dark";
    var label = dark ? "Switch to light mode" : "Switch to dark mode";
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    });
  }

  function apply(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (persist) {
      try { localStorage.setItem("rp-theme", theme); } catch (e) {}
    }
    sync();
  }

  Array.prototype.forEach.call(buttons, function (btn) {
    btn.addEventListener("click", function () {
      apply(current() === "dark" ? "light" : "dark", true);
    });
  });

  // Follow the system setting while the visitor has not chosen a theme.
  var mq = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  if (mq) {
    var onChange = function (e) {
      var stored = null;
      try { stored = localStorage.getItem("rp-theme"); } catch (err) {}
      if (stored !== "dark" && stored !== "light") apply(e.matches ? "dark" : "light", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  // Keep tabs in sync.
  window.addEventListener("storage", function (e) {
    if (e.key === "rp-theme" && (e.newValue === "dark" || e.newValue === "light")) apply(e.newValue, false);
  });

  sync();
})();
