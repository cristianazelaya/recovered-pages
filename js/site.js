(function () {
  var FEED = "https://cristianazelaya.github.io/recovered-pages/feed.xml";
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

  document.querySelectorAll("[data-copy-feed]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var box = btn.closest(".updates-box");
      var note = box && box.querySelector(".feed-copied");
      function done() {
        if (note) {
          note.hidden = false;
          window.setTimeout(function () { note.hidden = true; }, 2500);
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(FEED).then(done).catch(function () {
          window.prompt("Copy the feed address:", FEED);
        });
      } else {
        window.prompt("Copy the feed address:", FEED);
      }
    });
  });
})();
