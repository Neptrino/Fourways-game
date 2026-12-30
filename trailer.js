// The home and press pages share a local poster. Only load YouTube when someone presses Play.
(function () {
  "use strict";

  document.querySelectorAll("a[data-youtube]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var id = new URL(link.href).searchParams.get("v");
      if (!id || !/^[-\w]{11}$/.test(id)) return;
      event.preventDefault();

      var player = document.createElement("iframe");
      player.title = link.getAttribute("aria-label");
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.allowFullscreen = true;
      player.referrerPolicy = "strict-origin-when-cross-origin";
      player.src = "https://www.youtube-nocookie.com/embed/" + id +
        "?autoplay=1&playsinline=1&rel=0&hl=" + encodeURIComponent(document.documentElement.lang);
      link.replaceWith(player);
      player.focus();

      // The poster starts inline playback, so Umami shouldn't navigate to its fallback link.
      if (window.umami && typeof window.umami.track === "function") {
        var tracked = window.umami.track("watch-trailer");
        if (tracked && tracked.catch) tracked.catch(function () {});
      }
    });
  });
})();
