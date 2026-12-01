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
