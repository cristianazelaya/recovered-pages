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
  var labels = slides.map(function (img, i) {
    var l = img.getAttribute("data-preview-label") || ["Title page", "Opening page"][i] || "";
    return "Page " + (i + 1) + " of " + slides.length + (l ? " — " + l : "");
  });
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

/* === MOBILE FLOATING SEARCH + BACK TO TOP (2026-12-18) ===
   Phones (<= 768px): the top sticky bar is hidden by CSS and replaced by a
   bottom-right floating cluster: a Search button (library page only) and,
   once scrolled past the header, a Back-to-top button. Search opens a
   full-screen overlay that follows window.visualViewport, so it stays inside
   the visible area while the iOS Safari keyboard opens and closes.
   Desktop (> 768px) is untouched. */
(function () {
  var mq = window.matchMedia ? window.matchMedia("(max-width: 768px)") : null;
  function isMobile() { return mq ? mq.matches : window.innerWidth <= 768; }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var mainSearch = document.getElementById("book-search");
  var mainForm = document.getElementById("library-search");
  var isLibrary = !!mainSearch;

  var SVG_SEARCH = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 20.5 20.5"/></svg>';
  var SVG_UP = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5.5"/><path d="M5.5 12 12 5.5 18.5 12"/></svg>';
  var SVG_CLOSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function make(tag, cls, attrs) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (attrs) for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  // ---- Floating cluster ----
  var fabs = make("div", "rp-fabs");
  fabs.setAttribute("data-scrolled", "false");
  var topBtn = make("button", "rp-fab rp-fab-top", { type: "button", "aria-label": "Back to top", tabindex: "-1" });
  topBtn.innerHTML = SVG_UP;
  topBtn.setAttribute("aria-hidden", "true");
  fabs.appendChild(topBtn);
  var searchBtn = null;
  if (isLibrary) {
    searchBtn = make("button", "rp-fab rp-fab-search", { type: "button", "aria-label": "Search library", "aria-haspopup": "dialog" });
    searchBtn.innerHTML = SVG_SEARCH;
    fabs.appendChild(searchBtn);
  }
  document.body.appendChild(fabs);

  var topAnchor = document.getElementById("proto-top") || document.body;
  function scrollToTop() {
    var smooth = !(reduceMotion && reduceMotion.matches);
    try { window.scrollTo({ top: 0, left: 0, behavior: smooth ? "smooth" : "auto" }); }
    catch (e) { window.scrollTo(0, 0); }
    if (topAnchor.focus) topAnchor.focus({ preventScroll: true });
  }
  topBtn.addEventListener("click", scrollToTop);

  // Same trigger as the desktop bar: the main search (library) or the header has scrolled away.
  var sentinel = mainForm || document.querySelector(".site-header") || document.body;
  var scrolled = false;
  function setScrolled(v) {
    if (v === scrolled) return;
    scrolled = v;
    if (!v && document.activeElement === topBtn) {
      if (searchBtn && isMobile()) searchBtn.focus({ preventScroll: true });
      else if (topAnchor.focus) topAnchor.focus({ preventScroll: true });
    }
    fabs.setAttribute("data-scrolled", v ? "true" : "false");
    topBtn.tabIndex = v ? 0 : -1;
    if (v) topBtn.removeAttribute("aria-hidden"); else topBtn.setAttribute("aria-hidden", "true");
  }
  var tick = false;
  function checkScroll() {
    if (tick) return;
    tick = true;
    requestAnimationFrame(function () {
      tick = false;
      setScrolled(sentinel.getBoundingClientRect().bottom <= 0);
    });
  }
  window.addEventListener("scroll", checkScroll, { passive: true });
  window.addEventListener("resize", checkScroll, { passive: true });
  checkScroll();

  if (!isLibrary) return;

  // ---- Search overlay ----
  var overlay = make("div", "rp-msearch", { id: "rp-msearch", role: "dialog", "aria-modal": "true", "aria-label": "Search library" });
  overlay.hidden = true;
  var head = make("div", "rp-msearch-head");
  var form = make("form", "rp-msearch-form", { role: "search" });
  var label = make("label", "visually-hidden", { for: "rp-msearch-input" });
  label.textContent = "Search by title, author, or topic";
  var input = make("input", "rp-msearch-input", {
    type: "search", id: "rp-msearch-input", autocomplete: "off", autocorrect: "off",
    autocapitalize: "off", spellcheck: "false", enterkeyhint: "search"
  });
  input.placeholder = mainSearch.getAttribute("placeholder") || "Search";
  var clearBtn = make("button", "rp-msearch-clear", { type: "button", "aria-label": "Clear search" });
  clearBtn.innerHTML = SVG_CLOSE.replace('width="22" height="22"', 'width="18" height="18"');
  clearBtn.hidden = true;
  form.appendChild(label);
  form.appendChild(input);
  form.appendChild(clearBtn);
  var closeBtn = make("button", "rp-msearch-close", { type: "button", "aria-label": "Close search" });
  closeBtn.innerHTML = SVG_CLOSE;
  head.appendChild(form);
  head.appendChild(closeBtn);
  var body = make("div", "rp-msearch-body");
  var summary = make("p", "rp-msearch-summary", { role: "status", "aria-live": "polite" });
  var list = make("ul", "rp-msearch-results");
  var showAll = make("button", "rp-msearch-all", { type: "button" });
  body.appendChild(summary);
  body.appendChild(list);
  body.appendChild(showAll);
  overlay.appendChild(head);
  overlay.appendChild(body);
  document.body.appendChild(overlay);

  function fold(t) {
    t = String(t || "").toLowerCase();
    if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return t.replace(/[\u2018\u2019\u02bc]/g, "'");
  }

  var index = null;
  function buildIndex() {
    if (index) return index;
    index = [];
    var cards = document.querySelectorAll(".book-grid .card");
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var link = c.querySelector(".card-title a");
      var img = c.querySelector(".cover-link img");
      var a = c.querySelector(".card-author");
      var d = c.querySelector(".card-desc");
      var m = c.querySelector(".card-meta");
      if (!link) continue;
      var title = link.textContent.trim();
      var author = a ? a.textContent.trim() : "";
      // Same fields the library search uses.
      var text = fold(title + " " + author + " " + (c.getAttribute("data-author") || "") + " " +
        (c.getAttribute("data-work") || "") + " " + (m ? m.textContent : "") + " " +
        (d ? d.textContent : "") + " " + (c.getAttribute("data-topics") || ""));
      index.push({
        href: link.getAttribute("href"), title: title, author: author,
        year: c.getAttribute("data-year") || "", cover: img ? img.getAttribute("src") : "", text: text
      });
    }
    return index;
  }

  function findMatches(q) {
    var words = fold(q).trim().split(/\s+/).filter(Boolean);
    var all = buildIndex();
    if (!words.length) return [];
    return all.filter(function (b) {
      for (var i = 0; i < words.length; i++) if (b.text.indexOf(words[i]) === -1) return false;
      return true;
    });
  }

  var MAX_RESULTS = 40;
  function render() {
    var q = input.value.trim();
    clearBtn.hidden = !input.value;
    list.textContent = "";
    if (!q) {
      summary.textContent = "Type a title, author, or topic.";
      showAll.hidden = true;
      return;
    }
    var hits = findMatches(q);
    var n = hits.length;
    if (!n) {
      summary.textContent = "No books match \u201c" + q + "\u201d.";
      showAll.hidden = true;
      return;
    }
    summary.textContent = n + (n === 1 ? " book matches \u201c" : " books match \u201c") + q + "\u201d";
    var frag = document.createDocumentFragment();
    hits.slice(0, MAX_RESULTS).forEach(function (b) {
      var li = make("li", "rp-msearch-item");
      var a = make("a", "rp-msearch-link", { href: b.href });
      if (b.cover) {
        var im = make("img", "rp-msearch-cover", { src: b.cover, alt: "", width: "40", height: "64", loading: "lazy", decoding: "async" });
        a.appendChild(im);
      }
      var txt = make("span", "rp-msearch-text");
      var t = make("span", "rp-msearch-title"); t.textContent = b.title;
      var meta = make("span", "rp-msearch-meta");
      meta.textContent = b.author + (b.year ? " \u00b7 " + b.year : "");
      txt.appendChild(t); txt.appendChild(meta);
      a.appendChild(txt);
      li.appendChild(a);
      frag.appendChild(li);
    });
    list.appendChild(frag);
    showAll.hidden = false;
    showAll.textContent = "Show " + (n === 1 ? "1 result" : "all " + n + " results") + " in library";
  }

  // ---- visualViewport tracking ----
  var vv = window.visualViewport;
  var vpTick = false;
  function syncViewport() {
    vpTick = false;
    if (overlay.hidden) return;
    if (vv) {
      overlay.style.top = vv.offsetTop + "px";
      overlay.style.left = vv.offsetLeft + "px";
      overlay.style.width = vv.width + "px";
      overlay.style.height = vv.height + "px";
    } else {
      overlay.style.top = "0px";
      overlay.style.left = "0px";
      overlay.style.width = "";
      overlay.style.height = window.innerHeight + "px";
    }
  }
  function queueViewport() {
    if (vpTick || overlay.hidden) return;
    vpTick = true;
    requestAnimationFrame(syncViewport);
  }

  // ---- Background scroll lock (keeps the page position) ----
  var lockedY = 0;
  var locked = false;
  function lockScroll() {
    if (locked) return;
    locked = true;
    lockedY = window.scrollY || window.pageYOffset || 0;
    var sb = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.top = -lockedY + "px";
    if (sb > 0) document.body.style.paddingRight = sb + "px";
    document.documentElement.classList.add("rp-msearch-open");
  }
  function unlockScroll() {
    if (!locked) return;
    locked = false;
    document.documentElement.classList.remove("rp-msearch-open");
    document.body.style.top = "";
    document.body.style.paddingRight = "";
    window.scrollTo(0, lockedY);
  }

  var isOpen = false;
  var opener = null;
  function inertOthers(on) {
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el === overlay || el.tagName === "SCRIPT") return;
      if (on) el.setAttribute("inert", "");
      else if (el !== document.querySelector(".proto-bar") || el.getAttribute("data-visible") === "true") el.removeAttribute("inert");
    });
  }

  function openOverlay() {
    if (isOpen) return;
    isOpen = true;
    opener = document.activeElement;
    input.value = mainSearch.value || "";
    render();
    lockScroll();
    overlay.hidden = false;
    inertOthers(true);
    fabs.setAttribute("data-hidden", "true");
    syncViewport();
    if (vv) {
      vv.addEventListener("resize", queueViewport);
      vv.addEventListener("scroll", queueViewport);
    } else {
      window.addEventListener("resize", queueViewport);
    }
    // Focus inside the tap gesture so iOS opens the keyboard.
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
    try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
  }

  function closeOverlay(opts) {
    opts = opts || {};
    if (!isOpen) return;
    isOpen = false;
    if (vv) {
      vv.removeEventListener("resize", queueViewport);
      vv.removeEventListener("scroll", queueViewport);
    } else {
      window.removeEventListener("resize", queueViewport);
    }
    overlay.hidden = true;
    overlay.style.top = overlay.style.left = overlay.style.width = overlay.style.height = "";
    inertOthers(false);
    fabs.removeAttribute("data-hidden");
    unlockScroll();
    if (opts.focus === false) return;
    var target = (opener && opener !== document.body && document.contains(opener)) ? opener : searchBtn;
    if (target && typeof target.focus === "function") {
      try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
    }
  }

  function applyToLibrary() {
    var q = input.value.trim();
    closeOverlay({ focus: false });
    mainSearch.value = q;
    mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
    var dest = document.getElementById("collection-status") || document.getElementById("main");
    if (dest) {
      var smooth = !(reduceMotion && reduceMotion.matches);
      try { dest.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" }); }
      catch (e) { dest.scrollIntoView(); }
    }
    var focusTarget = document.getElementById("main");
    if (focusTarget) { try { focusTarget.focus({ preventScroll: true }); } catch (e) {} }
  }

  searchBtn.addEventListener("click", openOverlay);
  closeBtn.addEventListener("click", function () { closeOverlay(); });
  clearBtn.addEventListener("click", function () {
    input.value = "";
    render();
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
  });
  input.addEventListener("input", render);
  form.addEventListener("submit", function (ev) { ev.preventDefault(); applyToLibrary(); });
  showAll.addEventListener("click", applyToLibrary);
  // Tapping a result goes to the book page; save nothing special, the library state script handles it.
  overlay.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") { ev.preventDefault(); closeOverlay(); return; }
    if (ev.key !== "Tab") return;
    var items = Array.prototype.filter.call(
      overlay.querySelectorAll('button:not([hidden]), input, a[href]'),
      function (el) { return el.offsetParent !== null && !el.disabled; }
    );
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });

  function onBreakpoint() {
    if (isOpen && !isMobile()) closeOverlay({ focus: false });
    checkScroll();
  }
  if (mq) {
    if (mq.addEventListener) mq.addEventListener("change", onBreakpoint);
    else if (mq.addListener) mq.addListener(onBreakpoint);
  }
  // Restored from the back/forward cache: never come back with a stuck overlay.
  window.addEventListener("pageshow", function (ev) {
    if (ev.persisted && isOpen) closeOverlay({ focus: false });
  });
})();

/* === SEARCH FROM THE STICKY BAR: BRING RESULTS INTO VIEW (2026-12-18) ===
   Desktop sticky bar (.proto-bar): when the visitor types a non-empty query (or
   presses Enter) while scrolled below the top of the results, scroll so the match
   count and the first row of cards sit just under the bar. Focus stays in the
   sticky input, and nothing moves again while the results top is already in view.
   Clearing the search or choosing a filter while scrolled down behaves the same. */
(function () {
  var mainSearch = document.getElementById("book-search");
  var grid = document.querySelector(".book-grid");
  if (!mainSearch || !grid) return;
  var status = document.getElementById("collection-status");
  // The status line is display:none while empty, so fall back to the grid itself.
  function resultsEl() {
    if (status && status.getClientRects().length && status.textContent.trim()) return status;
    return grid;
  }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  function barHeight() {
    var bar = document.querySelector(".proto-bar");
    if (!bar || getComputedStyle(bar).display === "none") return 0;
    return bar.getBoundingClientRect().height || 0;
  }

  function docTop(el) {
    return el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0);
  }

  // Scroll to the results only if their top is above the visible area (under the bar).
  function revealResults() {
    var offset = barHeight() + 12;
    var top = docTop(resultsEl());
    var y = window.scrollY || window.pageYOffset || 0;
    if (top - offset >= y - 1) return; // already in view: don't jump
    var target = Math.max(0, top - offset);
    var smooth = !(reduceMotion && reduceMotion.matches);
    try { window.scrollTo({ top: target, left: 0, behavior: smooth ? "smooth" : "auto" }); }
    catch (e) { window.scrollTo(0, target); }
  }

  document.addEventListener("input", function (ev) {
    if (!ev.target || ev.target.id !== "proto-bar-search") return;
    // Non-empty query, or clearing the box: either way show the top of the (new) results.
    revealResults();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" || !ev.target || ev.target.id !== "proto-bar-search") return;
    if (!ev.target.value.trim()) return;
    revealResults();
  });

  // Filters / collections / clear: if the visitor is below the results, bring them back up.
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(".filters .filter-btn, .collection-chip, #clear-filters") : null;
    if (!t) return;
    setTimeout(revealResults, 0);
  });
  var sel = document.getElementById("collection-select");
  if (sel) sel.addEventListener("change", function () { setTimeout(revealResults, 0); });
})();

/* === SURPRISE ME (2026-12-18) ===
   Opens a random book from the results currently shown (all books if nothing is filtered). */
(function () {
  var btn = document.getElementById("surprise-me");
  var grid = document.querySelector(".book-grid");
  if (!btn || !grid) return;
  btn.addEventListener("click", function () {
    var links = Array.prototype.filter.call(grid.querySelectorAll("article.card"), function (card) {
      return card.style.display !== "none" && !card.hidden;
    }).map(function (card) {
      var a = card.querySelector("a[href*='books/']");
      return a ? a.getAttribute("href") : null;
    }).filter(Boolean);
    if (!links.length) return;
    var pick = links[Math.floor(Math.random() * links.length)];
    window.location.href = pick;
  });
})();
