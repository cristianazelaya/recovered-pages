(function () {
  var COUNT = "https://librecounter.org/count?url=";

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href*='releases/download/']");
    if (!a) return;
    var file = (a.getAttribute("href") || "").split("/").pop() || "file";
    var kind = /\.epub$/i.test(file) ? "epub" : "pdf";
    var page = "https://cristianazelaya.github.io/recovered-pages/downloads/" + kind + "/" + file;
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
