/* Prototype additions: sticky search bar and back-to-top. */
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var mainSearch = document.getElementById("book-search");
  var mainForm = document.getElementById("library-search");
  var inBooks = /\/books\/[^\/]*$/.test(window.location.pathname);
  var root = inBooks ? "../" : "";

  // Top anchor that can take focus.
  var top = document.querySelector(".proto-label") || document.body;
  if (!top.id) top.id = "proto-top";
  top.setAttribute("tabindex", "-1");

  function scrollToTop() {
    var smooth = !(reduceMotion && reduceMotion.matches);
    try { window.scrollTo({ top: 0, left: 0, behavior: smooth ? "smooth" : "auto" }); }
    catch (e) { window.scrollTo(0, 0); }
    top.focus({ preventScroll: true });
  }

  // Sticky bar.
  var bar = document.createElement("div");
  bar.className = "proto-bar";
  bar.setAttribute("data-visible", "false");
  var inner = document.createElement("div");
  inner.className = "wrap proto-bar-inner";
  bar.appendChild(inner);

  var home = document.createElement("a");
  home.className = "proto-bar-title";
  home.href = root + "index.html";
  home.textContent = "Recovered Pages";
  inner.appendChild(home);

  var mirror = null;
  if (mainSearch) {
    var form = document.createElement("form");
    form.className = "proto-bar-search";
    form.setAttribute("role", "search");
    var label = document.createElement("label");
    label.className = "visually-hidden";
    label.setAttribute("for", "proto-bar-search");
    label.textContent = "Search by title or author";
    mirror = document.createElement("input");
    mirror.type = "search";
    mirror.id = "proto-bar-search";
    mirror.placeholder = mainSearch.getAttribute("placeholder") || "";
    mirror.autocomplete = "off";
    mirror.value = mainSearch.value;
    form.appendChild(label);
    form.appendChild(mirror);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); });
    mirror.addEventListener("input", function () {
      mainSearch.value = mirror.value;
      mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
    });
    mainSearch.addEventListener("input", function () {
      if (mirror.value !== mainSearch.value) mirror.value = mainSearch.value;
    });
    inner.appendChild(form);
  }

  var toTop = document.createElement("button");
  toTop.type = "button";
  toTop.className = "proto-top-btn";
  toTop.setAttribute("aria-label", "Back to top");
  toTop.innerHTML = '<span class="proto-top-arrow" aria-hidden="true"></span><span aria-hidden="true">Top</span>';
  toTop.addEventListener("click", scrollToTop);
  inner.appendChild(toTop);

  document.body.appendChild(bar);

  // The bar shows once the main search (home) or the header (other pages) has scrolled away.
  var sentinel = mainForm || document.querySelector(".site-header") || document.body;
  var visible = false;
  function setVisible(v) {
    if (v === visible) return;
    visible = v;
    if (!v && bar.contains(document.activeElement)) {
      // Don't drop focus when the bar hides under the keyboard user's caret.
      if (mainSearch) mainSearch.focus({ preventScroll: true });
      else top.focus({ preventScroll: true });
    }
    bar.setAttribute("data-visible", v ? "true" : "false");
    bar.toggleAttribute("inert", !v);
  }
  bar.setAttribute("inert", "");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      setVisible(sentinel.getBoundingClientRect().bottom <= 0);
    }, { threshold: 0 }).observe(sentinel);
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      setVisible(sentinel.getBoundingClientRect().bottom <= 0);
    });
  }, { passive: true });

  var pendingSlashFocus = false;
  document.addEventListener("keyup", function (ev) {
    if (!pendingSlashFocus || ev.key !== "/") return;
    pendingSlashFocus = false;
    if (visible && mirror) mirror.focus();
    else mainSearch.focus();
  });

  // "/" focuses search, unless the user is typing somewhere.
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "/" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = ev.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (mainSearch) {
      ev.preventDefault();
      // Focus after the key is released, so the "/" is not typed into the field.
      pendingSlashFocus = true;
    } else {
      // Book and About pages: go to the library search.
      ev.preventDefault();
      window.location.href = root + "index.html?focus=search";
    }
  });
  if (mainSearch && new URLSearchParams(window.location.search).get("focus") === "search") {
    mainSearch.focus();
  }
})();
