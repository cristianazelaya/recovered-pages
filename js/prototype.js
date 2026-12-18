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
    label.textContent = "Search by title, author, or topic";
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

/* === LOOK INSIDE MODAL 2026-12-18 === */
(function () {
  var modal = document.getElementById("preview-modal");
  if (!modal) return;
  var openers = document.querySelectorAll("[data-open-preview]");
  var closeBtn = modal.querySelector("[data-preview-close]");
  var prevBtn = modal.querySelector("[data-preview-prev]");
  var nextBtn = modal.querySelector("[data-preview-next]");
  var caption = modal.querySelector("[data-preview-caption]");
  var slides = Array.prototype.slice.call(modal.querySelectorAll("[data-preview-slide]"));
  var labels = ["Page 1 of 2 — Title page", "Page 2 of 2 — Opening page"];
  var idx = 0;
  var lastTrigger = null;

  function showSlide(n) {
    idx = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (img, i) {
      img.hidden = i !== idx;
    });
    if (caption) caption.textContent = labels[idx] || ("Page " + (idx + 1) + " of " + slides.length);
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === slides.length - 1;
  }

  function focusables() {
    return Array.prototype.slice.call(
      modal.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
    );
  }

  function openModal(trigger, startIdx) {
    lastTrigger = trigger || document.activeElement;
    showSlide(startIdx || 0);
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== modal && el.tagName !== "SCRIPT") el.setAttribute("inert", "");
    });
    modal.hidden = false;
    document.body.classList.add("modal-open");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    Array.prototype.forEach.call(document.body.children, function (el) {
      el.removeAttribute("inert");
    });
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  }

  openers.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var start = parseInt(btn.getAttribute("data-open-preview") || "0", 10) || 0;
      openModal(btn, start);
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (prevBtn) prevBtn.addEventListener("click", function () { showSlide(idx - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { showSlide(idx + 1); });

  modal.addEventListener("click", function (ev) {
    if (ev.target === modal) closeModal();
  });

  document.addEventListener("keydown", function (ev) {
    if (modal.hidden) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      closeModal();
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      showSlide(idx - 1);
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      showSlide(idx + 1);
    } else if (ev.key === "Tab") {
      var items = focusables();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (ev.shiftKey && document.activeElement === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && document.activeElement === last) {
        ev.preventDefault();
        first.focus();
      }
    }
  });
})();
