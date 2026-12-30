// Fourways website: the hero clip, the time-and-weather switcher, scroll effects, the picture viewer,
// and download links that point straight at the files of the latest release. Without JavaScript (or if
// GitHub can't be reached) every download link still goes to the latest release's page.
(function () {
  "use strict";

  var RELEASE_REPO = "Neptrino/Fourways-game";
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  // Pages in other languages live a folder down (es/, fr/...) and say so in <html data-root="../">.
  var ROOT = document.documentElement.getAttribute("data-root") || "";
  var T = {};
  try { T = JSON.parse(document.getElementById("i18n").textContent); } catch (e) { /* English defaults below */ }
  function t(key, fallback, arg) { return String(T[key] || fallback).replace("%s", arg); }

  // The static page links straight to every picture and clip. Upgrade links to controls only
  // when the script is available. The translated link already has the correct asset path.
  function mediaButton(link) {
    var btn = document.createElement("button");
    btn.type = "button";
    each(link.attributes, function (a) {
      btn.setAttribute(a.name === "href" ? "data-src" : a.name, a.value);
    });
    while (link.firstChild) btn.appendChild(link.firstChild);
    link.parentNode.replaceChild(btn, link);
    return btn;
  }
  function mediaTabs(selector) {
    var list = document.querySelector(selector);
    if (!list) return [];
    list.setAttribute("role", "tablist");
    return Array.prototype.map.call(list.querySelectorAll("a"), function (a, i) {
      var b = mediaButton(a);
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      return b;
    });
  }

  // --- Language: the English page sends a first-time visitor on to their own language; picking
  // one from the menu sticks. -----------------------------------------------------------------------
  var LANGS = ["en", "es", "ca", "fr", "de", "it", "pt"];
  var store = null;
  try { store = window.localStorage; } catch (e) { /* private mode: no memory */ }
  each(document.querySelectorAll(".lang a[data-lang]"), function (a) {
    a.addEventListener("click", function () { try { store.setItem("fw-lang", a.getAttribute("data-lang")); } catch (e) {} });
  });
  var menu = document.querySelector("details.lang");
  if (menu) {
    document.addEventListener("click", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });
  }
  if (!ROOT) {
    var chosen = null;
    try { chosen = store.getItem("fw-lang"); } catch (e) {}
    if (!chosen) {
      var wanted = (navigator.languages || [navigator.language || ""]).map(function (l) { return String(l).slice(0, 2).toLowerCase(); });
      for (var w = 0; w < wanted.length; w++) {
        if (wanted[w] === "en") break;
        if (LANGS.indexOf(wanted[w]) > 0) { location.replace(wanted[w] + "/" + location.search + location.hash); return; }
      }
    }
  }

  // --- Navigation turns solid once the hero is scrolled past ------------------------------------
  var nav = document.getElementById("nav");
  var onScroll = function () { nav.classList.toggle("solid", window.scrollY > 40); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // --- Hero depth: the picture lags behind the scroll and leans away from the mouse, the words
  // drift up and fade as they leave. -------------------------------------------------------------
  var heroMedia = document.getElementById("hero-media");
  var heroIn = document.querySelector(".hero-in");
  if (heroMedia && !calm) {
    var ticking = false;
    var paint = function () {
      ticking = false;
      var y = window.scrollY, h = window.innerHeight;
      if (y > h * 1.2) return;
      heroMedia.style.setProperty("--sy", (y * 0.35).toFixed(1) + "px");
      if (heroIn) {
        heroIn.style.transform = "translate3d(0," + (-y * 0.12).toFixed(1) + "px,0)";
        heroIn.style.opacity = Math.max(0, 1 - y / (h * 0.75)).toFixed(3);
      }
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    if (window.matchMedia("(pointer: fine)").matches) {
      document.querySelector(".hero").addEventListener("pointermove", function (e) {
        var dx = e.clientX / window.innerWidth - 0.5, dy = e.clientY / window.innerHeight - 0.5;
        heroMedia.style.setProperty("--mx", (-dx * 18).toFixed(1) + "px");
        heroMedia.style.setProperty("--my", (-dy * 12).toFixed(1) + "px");
      });
    }
  }

  // The silent camera reel stays local. The full trailer uses the shared player in trailer.js.
  each(document.querySelectorAll("a[data-reel]"), function (trailer) {
    trailer.addEventListener("click", function (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      var video = document.createElement("video");
      video.setAttribute("aria-label", trailer.getAttribute("aria-label"));
      video.src = trailer.href;
      var cover = trailer.querySelector("img");
      video.poster = cover.currentSrc || cover.src;
      video.controls = true;
      video.playsInline = true;
      video.preload = "none";
      video.tabIndex = 0;
      video.muted = true;
      video.addEventListener("error", function () {
        // Restore the poster and the original link so a retry makes a fresh request.
        if (!video.parentNode) return;
        var focused = video === document.activeElement;
        var retry = t("retryVideo", "Retry video");
        trailer.querySelector(".trailer-caption").textContent = retry;
        trailer.setAttribute("aria-label", retry);
        video.parentNode.replaceChild(trailer, video);
        if (focused) trailer.focus();
      });
      trailer.parentNode.replaceChild(video, trailer);
      video.focus();
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function () {});
    });
  });

  // --- Clips ----------------------------------------------------------------------------------
  // A visitor who requests reduced motion or less data opts into each clip separately.
  var saveData = navigator.connection && navigator.connection.saveData;
  var autoplay = !calm && !saveData;
  function playClip(video) {
    if (!video.src) video.src = video.getAttribute("data-src");
    else if (video.error) video.load();
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }
  function syncClip(video) {
    if (!video.inView || document.hidden) video.pause();
    else if (autoplay && !video.userPaused) playClip(video);
  }
  var lazy = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      e.target.inView = e.isIntersecting;
      syncClip(e.target);
    });
  }, { threshold: 0.25 }) : null;

  function toggleFor(video, btn) {
    if (!btn) return;
    btn.hidden = false;
    var sync = function () {
      btn.classList.toggle("paused", video.paused || !!video.error);
      btn.classList.toggle("retry", !!video.error);
      var label = video.paused ? t("play", "Play the video") : t("pause", "Pause the video");
      btn.setAttribute("aria-label", video.error ? t("retryVideo", "Retry video") : label);
    };
    video.addEventListener("error", function () { video.userPaused = true; sync(); });
    video.addEventListener("loadstart", sync);
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    btn.addEventListener("click", function () {
      video.userPaused = !video.paused && !video.error;
      if (video.userPaused) video.pause(); else playClip(video);
    });
    sync();
  }

  var clips = document.querySelectorAll("video.clip, #howto-video");
  each(clips, function (v) {
    if (v.classList.contains("clip")) v.loop = autoplay;
    // Both the town clip and the full-screen tutorial can be paused with native controls.
    v.addEventListener("pause", function () {
      if (v.controls && !v.ended && v.inView && !document.hidden) v.userPaused = true;
    });
    v.addEventListener("play", function () { v.userPaused = false; });
    if (lazy) lazy.observe(v);
  });
  if (lazy) document.addEventListener("visibilitychange", function () { each(clips, syncClip); });

  // --- How it plays: four clips, one after the other ---------------------------------------------
  var how = document.getElementById("howto-video");
  var howLabel = document.getElementById("howto-label");
  var steps = mediaTabs(".player-steps");
  var stepAt = 0;
  var stepNotes = [];
  function playStep(i, go) {
    stepAt = i;
    steps.forEach(function (b, k) {
      b.setAttribute("aria-selected", k === i ? "true" : "false");
      b.tabIndex = k === i ? 0 : -1;
      b.style.setProperty("--p", 0);
      stepNotes[k].classList.toggle("current", k === i);
    });
    var clip = steps[i].getAttribute("data-clip");
    how.parentNode.setAttribute("aria-labelledby", steps[i].id);
    if (howLabel && T[clip]) howLabel.textContent = T[clip];
    // The poster lives alongside the other images and uses its clip's cache version.
    var src = steps[i].getAttribute("data-src");
    how.poster = src.replace("video/play-", "img/play-").replace(".mp4", ".webp");
    how.src = src;
    if (go) playClip(how);
  }
  function showStep(i, go) {
    // Keep the clip visible on short screens, only on an explicit selection.
    var bounds = how.getBoundingClientRect();
    if (bounds.top < nav.getBoundingClientRect().bottom || bounds.bottom > window.innerHeight) {
      how.parentNode.scrollIntoView({ block: "start", behavior: "instant" });
    }
    playStep(i, go);
  }
  if (how && steps.length) {
    how.controls = false;
    var notes = document.createElement("div");
    notes.className = "step-notes";
    var screen = how.parentNode;
    screen.id = "step-player";
    screen.setAttribute("role", "tabpanel");
    screen.parentNode.appendChild(notes);
    steps.forEach(function (b, i) {
      b.id = "step-" + b.getAttribute("data-clip");
      b.setAttribute("aria-controls", screen.id);
      var title = b.querySelector("strong");
      var note = document.createElement("span");
      note.id = b.id + "-note";
      note.classList.toggle("current", i === stepAt);
      while (title.nextSibling) note.appendChild(title.nextSibling);
      stepNotes.push(note);
      b.addEventListener("click", function () { how.userPaused = false; showStep(i, true); });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = (i + d + steps.length) % steps.length;
        steps[n].focus({ preventScroll: true });
        showStep(n, !how.paused);
      });
    });
    screen.setAttribute("aria-labelledby", steps[stepAt].id);
    // Below 980px the four titles stay beside the clip and share one area for instructions.
    var compact = window.matchMedia("(max-width: 980px)");
    function arrangeSteps() {
      steps.forEach(function (b, i) {
        var note = stepNotes[i];
        if (compact.matches) {
          notes.appendChild(note);
          b.setAttribute("aria-describedby", note.id);
        } else {
          b.querySelector(".step-t").appendChild(note);
          b.removeAttribute("aria-describedby");
        }
      });
    }
    arrangeSteps();
    if (compact.addEventListener) compact.addEventListener("change", arrangeSteps);
    else compact.addListener(arrangeSteps);
    how.addEventListener("timeupdate", function () {
      if (how.duration) steps[stepAt].style.setProperty("--p", how.currentTime / how.duration);
    });
    how.addEventListener("ended", function () {
      if (autoplay && how.inView !== false) playStep((stepAt + 1) % steps.length, true);
    });
    toggleFor(how, document.getElementById("howto-toggle"));
    // Let visitors inspect the map and scrub the recording with native video controls.
    var expand = screen.querySelector(".player-full");
    var standard = document.fullscreenEnabled && how.requestFullscreen;
    if (expand && (standard || how.webkitEnterFullscreen)) {
      expand.hidden = false;
      var exitPlayer = function () {
        if (document.fullscreenElement === how || !how.controls) return;
        if (how.paused && !how.ended) how.userPaused = true;
        how.controls = false;
        expand.focus({ preventScroll: true });
      };
      how.addEventListener("fullscreenchange", exitPlayer);
      how.addEventListener("webkitendfullscreen", exitPlayer);
      expand.addEventListener("click", function () {
        how.controls = true;
        try {
          if (standard) how.requestFullscreen().catch(exitPlayer);
          else how.webkitEnterFullscreen();
        } catch (e) { exitPlayer(); }
      });
    }
  }

  // --- Scroll reveal ----------------------------------------------------------------------------
  var reveal = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !calm) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    each(reveal, function (el) { io.observe(el); });
  } else {
    each(reveal, function (el) { el.classList.add("in"); });
  }

  // --- Time and weather switcher: plays through by itself until someone picks a moment ---------
  var switcher = document.querySelector(".switcher");
  var stage = document.getElementById("stage");
  var label = document.getElementById("switch-label");
  var tabs = mediaTabs(".switch-tabs");
  var shown = {};
  var AUTO_MS = 4500;
  var timer = null;
  var current = 0;
  var retryImage = document.createElement("button");
  retryImage.type = "button";
  retryImage.className = "retry-image";
  retryImage.textContent = t("retryImage", "Retry image");
  retryImage.hidden = true;
  retryImage.addEventListener("click", function () { pick(current, true); });
  if (stage) stage.appendChild(retryImage);

  function pick(i, focus) {
    current = i;
    var btn = tabs[i];
    var key = btn.getAttribute("data-key");
    tabs.forEach(function (b) {
      var on = b === btn;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    if (focus) btn.focus();
    var img = shown[key];
    if (!img) {
      img = stage.querySelector('img[data-key="' + key + '"]');
      if (!img) {
        var src = btn.getAttribute("data-src");
        if (isMovie(btn)) {
          img = document.createElement("video");
          img.muted = true;
          img.playsInline = true;
          img.setAttribute("aria-label", btn.getAttribute("data-alt"));
          img.poster = ROOT + "img/world-" + key + ".webp";
          img.preload = "none";
          img.loop = autoplay;
          img.setAttribute("data-src", src);
          var control = document.createElement("button");
          control.type = "button";
          control.className = "player-toggle";
          control.appendChild(document.createElement("span"));
          control.addEventListener("click", stopAuto);
          toggleFor(img, control);
          img.toggle = control;
          stage.appendChild(control);
        } else {
          img = new Image();
          img.width = 1600;
          img.height = 900;
          img.alt = btn.getAttribute("data-alt");
          img.src = src;
        }
        img.setAttribute("data-key", key);
        stage.insertBefore(img, label);
      }
      shown[key] = img;
    }
    var show = function (failed) {
      if (failed) {
        delete shown[key];
        img.remove();
      }
      if (i !== current) return;
      if (failed) stopAuto();
      retryImage.hidden = !failed;
      activeVideo = img.tagName === "VIDEO" ? img : null;
      each(stage.querySelectorAll("img, video"), function (item) {
        item.classList.toggle("on", item === img);
        item.setAttribute("aria-hidden", item === img ? "false" : "true");
        if (item.tagName !== "VIDEO") return;
        item.toggle.hidden = item !== img;
        if (item !== img) item.pause();
      });
      syncWeather();
      label.textContent = btn.textContent;
      label.classList.remove("pop");
      void label.offsetWidth;
      label.classList.add("pop");
    };
    if (img.tagName === "VIDEO") show(false);
    else if (img.complete) show(!img.naturalWidth);
    else {
      img.onload = function () { show(false); };
      img.onerror = function () { show(true); };
    }
  }

  // A moment that's a clip stays up longer than a picture.
  function isMovie(btn) { return /\.mp4($|\?)/.test(btn.getAttribute("data-src")); }
  function holdFor(i) { return isMovie(tabs[i]) ? 6500 : AUTO_MS; }

  // Stop timers and video decoding off screen. A manual selection ends the slideshow.
  var automatic = autoplay;
  var stageVisible = !("IntersectionObserver" in window);
  var activeVideo = null;
  function syncWeather() {
    clearTimeout(timer);
    var visible = stageVisible && !document.hidden;
    if (activeVideo) {
      if (!visible) activeVideo.pause();
      else if (autoplay && !activeVideo.userPaused) playClip(activeVideo);
    }
    switcher.classList.toggle("auto", automatic && visible);
    if (!automatic || !visible) return;
    var hold = holdFor(current);
    switcher.style.setProperty("--auto", hold + "ms");
    timer = setTimeout(function () { pick((current + 1) % tabs.length, false); }, hold);
  }

  function stopAuto() {
    automatic = false;
    clearTimeout(timer);
    switcher.classList.remove("auto");
  }

  tabs.forEach(function (btn, i) {
    btn.tabIndex = i === 0 ? 0 : -1;
    btn.addEventListener("click", function () { stopAuto(); pick(i, false); });
    btn.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      stopAuto();
      pick((i + d + tabs.length) % tabs.length, true);
    });
  });

  if (stage && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      stageVisible = entries[0].isIntersecting;
      syncWeather();
    }).observe(stage);
    document.addEventListener("visibilitychange", syncWeather);
  }

  // --- Fleet: one strip of vehicles per kind --------------------------------------------------
  var fleetTabs = Array.prototype.slice.call(document.querySelectorAll(".fleet-tabs button"));
  var fleetYear = document.getElementById("fleet-year");
  function filterFleet() {
    if (!fleetYear) return;
    var year = Number(fleetYear.value);
    each(document.querySelectorAll(".fleet-strip"), function (list) {
      var shown = 0;
      each(list.querySelectorAll(".fleet-card"), function (card) {
        var last = Number(card.dataset.until);
        card.hidden = !!year && (year < Number(card.dataset.from) || (!!last && year > last));
        if (!card.hidden) shown++;
      });
      if (!list.hidden) {
        list.scrollLeft = 0;
        document.getElementById("fleet-count").textContent = shown + " / " + list.children.length;
      }
    });
  }
  if (fleetYear) {
    var years = [];
    each(document.querySelectorAll(".fleet-card"), function (card) {
      years.push(Number(card.dataset.from));
      if (card.dataset.until) years.push(Number(card.dataset.until) + 1);
    });
    for (var y = Math.min.apply(null, years); y <= Math.max.apply(null, years); y++) {
      fleetYear.add(new Option(String(y), String(y)));
    }
    fleetYear.parentNode.hidden = false;
    fleetYear.addEventListener("change", filterFleet);
    filterFleet();
  }
  function openFleet(btn, focus) {
    fleetTabs.forEach(function (b) {
      var on = b === btn;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(b.getAttribute("aria-controls"));
      if (panel) { panel.hidden = !on; if (on) panel.scrollLeft = 0; }
    });
    filterFleet();
    if (focus) btn.focus();
  }
  fleetTabs.forEach(function (btn, i) {
    btn.tabIndex = btn.getAttribute("aria-selected") === "true" ? 0 : -1;
    btn.addEventListener("click", function () { openFleet(btn, false); });
    btn.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      openFleet(fleetTabs[(i + d + fleetTabs.length) % fleetTabs.length], true);
    });
  });

  // --- Fleet turntable. Fetch one sheet of Godot renders only when a model is opened. ------------
  function initShowroom(dialog) {
    if (!dialog || typeof dialog.showModal !== "function") return;
    var display = dialog.querySelector(".model-stage");
    var canvas = display.querySelector("canvas");
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var poster = display.querySelector("img");
    var hint = dialog.querySelector("#model-hint");
    var instructions = hint.textContent;
    var buttons = dialog.querySelectorAll(".model-controls button");
    var sheet, drag, frame;
    // tools/website_vehicles.gd renders a 6 × 6 sheet. Start on the front three-quarter view.
    var grid = 6, count = grid * grid, front = count / 2;

    function turn(index) {
      if (canvas.hidden) return;
      frame = (index % count + count) % count;
      var w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(sheet, frame % grid * w, Math.floor(frame / grid) * h, w, h, 0, 0, w, h);
    }
    function ready(show, message) {
      canvas.hidden = !show;
      poster.hidden = show;
      display.classList.toggle("ready", show);
      each(buttons, function (b) { b.disabled = !show; });
      hint.textContent = message;
    }
    function view(card) {
      var photo = card.querySelector("img");
      dialog.querySelector("#model-name").textContent = card.querySelector(".fleet-name").textContent;
      dialog.querySelector("#model-meta").textContent = card.querySelector(".fleet-meta").textContent;
      var next = dialog.querySelector("#model-next");
      if (next) {
        next.hidden = !card.dataset.successor;
        next.querySelector("strong").textContent = card.dataset.successor || "";
      }
      poster.src = photo.currentSrc || photo.src;
      ready(false, t("loadingModel", "Loading views…"));
      dialog.showModal();
      var image = new Image();
      sheet = image;
      image.onerror = function () {
        if (sheet === image) ready(false, t("noModel", "Only the still image is available."));
      };
      image.onload = function () {
        if (sheet !== image || !dialog.open) return;
        if (image.naturalWidth !== canvas.width * grid || image.naturalHeight !== canvas.height * grid) {
          image.onerror();
          return;
        }
        ready(true, instructions);
        turn(front);
      };
      image.src = photo.src.replace("/img/fleet/", "/img/turntable/");
    }
    each(document.querySelectorAll(".fleet-card"), function (card) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "model-open";
      btn.textContent = "360°";
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-label", t("turn", "View %s in 360°", card.querySelector(".fleet-name").textContent));
      btn.addEventListener("click", function () { view(card); });
      card.appendChild(btn);
    });
    document.querySelector(".fleet-tip").hidden = false;
    buttons[0].addEventListener("click", function () { turn(frame - 1); });
    buttons[1].addEventListener("click", function () { turn(frame + 1); });
    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") turn(frame - 1);
      else if (e.key === "ArrowRight") turn(frame + 1);
      else if (e.key === "Home") turn(front);
      else return;
      e.preventDefault();
    });
    display.addEventListener("pointerdown", function (e) {
      if (canvas.hidden || !e.isPrimary || e.button !== 0) return;
      display.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, start: frame };
    });
    display.addEventListener("pointermove", function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      turn(drag.start + Math.round((e.clientX - drag.x) * count / display.clientWidth));
    });
    display.addEventListener("lostpointercapture", function () { drag = null; });
    dialog.querySelector(".model-close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target !== dialog) return;
      var rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener("close", function () {
      sheet = drag = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
  }
  initShowroom(document.getElementById("showroom"));

  // --- Picture viewer ---------------------------------------------------------------------------
  var box = document.getElementById("lightbox");
  if (box && typeof box.showModal === "function") {
    var big = box.querySelector("img");
    each(document.querySelectorAll("a.zoom"), function (link) {
      var z = mediaButton(link);
      z.addEventListener("click", function () {
        var img = z.querySelector("img");
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        box.showModal();
      });
    });
    box.addEventListener("click", function () { box.close(); });
  }

  // --- Headquarters: each level links to the decorated office even without JavaScript ------------
  function initHeadquarters(figure) {
    if (!figure) return;
    var zoom = figure.querySelector(".zoom");
    var image = zoom.querySelector("img");
    var label = figure.querySelector('[role="status"]');
    var levels = Array.prototype.map.call(figure.querySelectorAll(".hq-levels a"), mediaButton);
    var selected = levels.find(function (b) { return b.getAttribute("data-src") === image.getAttribute("src"); });
    var retry = document.createElement("button");
    retry.className = "retry-image";
    retry.type = "button";
    retry.textContent = t("retryImage", "Retry image");
    retry.hidden = true;
    zoom.after(retry);

    function mark(btn) {
      selected = btn;
      levels.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        b.tabIndex = b === btn ? 0 : -1;
      });
      label.textContent = btn.getAttribute("aria-label");
    }

    function show(btn) {
      mark(btn);
      var src = btn.getAttribute("data-src");
      if (src === image.getAttribute("src") && image.complete && image.naturalWidth) return;
      // Let the browser cancel superseded loads. Don't enlarge a previous view while waiting.
      zoom.inert = true;
      retry.hidden = true;
      image.alt = btn.getAttribute("data-alt");
      image.src = src;
      if (zoom.tagName === "A") zoom.href = src;
    }

    function loaded() {
      if (!image.complete) return;
      retry.hidden = image.naturalWidth > 0;
      zoom.inert = !retry.hidden;
    }
    image.addEventListener("load", loaded);
    image.addEventListener("error", loaded);
    loaded();
    mark(selected);
    levels.forEach(function (btn, i) {
      btn.addEventListener("click", function () { show(btn); });
      btn.addEventListener("keydown", function (e) {
        var index = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: levels.length - 1 }[e.key];
        if (index === undefined) return;
        e.preventDefault();
        show(levels[(index + levels.length) % levels.length]);
        selected.focus();
      });
    });
    retry.addEventListener("click", function () { show(selected); selected.focus(); });
  }
  initHeadquarters(document.querySelector(".hq-preview"));

  // --- Downloads --------------------------------------------------------------------------------
  var ua = navigator.userAgent || "";
  var isMac = /Macintosh|Mac OS X/.test(ua) && !/iPhone|iPad|iPod/.test(ua) && !(navigator.maxTouchPoints > 1);
  var isWin = /Windows/.test(ua);
  var preferred = isMac ? "mac" : isWin ? "win" : null;
  if (preferred) document.getElementById("dl-" + preferred).classList.add("preferred");
  else document.getElementById("cta-main").href = "#download";

  function mb(bytes) { return Math.round(bytes / 1048576) + " MB"; }

  // Match ReleaseNotes.sections in the game. Keep GitHub text as plain text.
  function showReleaseNotes(body) {
    var container = document.getElementById("news-list");
    var heading = "", list;
    String(body || "").split("\n").forEach(function (line) {
      var point = line.trim().replace(/^[-*•]\s+/, "");
      if (!point) return;
      var title = point.match(/^#{2,3}\s+(.+)/);
      if (title) {
        heading = title[1];
        list = null;
        return;
      }
      if (!list) {
        if (heading) {
          var h = document.createElement("h5");
          h.textContent = heading;
          container.appendChild(h);
        }
        list = document.createElement("ul");
        container.appendChild(list);
      }
      var li = document.createElement("li");
      li.textContent = point;
      list.appendChild(li);
    });
    document.getElementById("news").hidden = !container.childElementCount;
  }

  fetch("https://api.github.com/repos/" + RELEASE_REPO + "/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (rel) {
      var version = String(rel.tag_name || "").replace(/^v/, "");
      var files = {};
      (rel.assets || []).forEach(function (a) {
        if (/windows-setup\.exe$/i.test(a.name)) files.win = a;
        else if (/macos\.zip$/i.test(a.name)) files.mac = a;
      });
      if (version) {
        each(document.querySelectorAll("[data-version]"), function (el) { el.textContent = version; });
        document.querySelector(".hero [data-version-line]").textContent = preferred === "mac" ? t("versionMac", "Version %s for Mac", version)
          : preferred === "win" ? t("versionWin", "Version %s for Windows", version) : t("version", "Version %s", version);
        document.querySelector(".download [data-version-line]").textContent = t("version", "Version %s", version);
      }
      if (files.win) {
        document.getElementById("dl-win").href = files.win.browser_download_url;
        document.querySelector('[data-meta="win"]').textContent = t("installer", "Installer · %s", mb(files.win.size));
      }
      if (files.mac) {
        document.getElementById("dl-mac").href = files.mac.browser_download_url;
        document.querySelector('[data-meta="mac"]').textContent = t("macApp", "Intel and Apple Silicon · %s", mb(files.mac.size));
      }
      if (preferred && files[preferred]) document.getElementById("cta-main").href = files[preferred].browser_download_url;

      showReleaseNotes(rel.body);
    })
    .catch(function () { /* keep the links to the release page */ });

  document.documentElement.classList.add("js");
})();
