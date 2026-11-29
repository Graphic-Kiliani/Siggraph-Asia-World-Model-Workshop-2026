(() => {
  const hero = document.querySelector(".hero");
  const film = hero?.querySelector(".city-film");
  const controls = hero?.querySelector(".scene-controls");
  if (!film || !controls || !film.canPlayType("video/mp4")) return;

  const playButton = controls.querySelector(".scene-play");
  const views = [...controls.querySelectorAll("[data-view]")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const stops = [0, 5.8, 10.6];
  let wantsPlayback = !reducedMotion.matches && !navigator.connection?.saveData;
  let onScreen = hero.getBoundingClientRect().bottom > 0 && hero.getBoundingClientRect().top < innerHeight;
  let playbackAttempt = 0;
  let pendingTime = null;
  let seekableCopy = null;

  const setPlayButton = playing => {
    const label = playing ? "Pause animation" : "Play animation";
    playButton.dataset.playing = String(playing);
    playButton.setAttribute("aria-label", label);
    playButton.title = label;
  };

  const markView = active => {
    views.forEach((view, index) => view.setAttribute("aria-pressed", String(index === active)));
  };

  const showFilm = () => {
    if (film.readyState >= 2 && !film.seeking) film.classList.add("is-ready");
  };

  const syncPlayback = () => {
    const attempt = ++playbackAttempt;
    if (!wantsPlayback || !onScreen || document.hidden) {
      film.pause();
      setPlayButton(false);
      return;
    }
    setPlayButton(true);
    const pending = film.play();
    if (pending) pending.catch(() => {
      if (attempt !== playbackAttempt) return;
      wantsPlayback = false;
      setPlayButton(false);
    });
  };

  // Static hosts can stream an MP4 without supporting byte-range requests.
  // Use a locally buffered copy on those hosts so a view button can seek accurately.
  const seekToView = () => {
    if (pendingTime === null || film.readyState < 1) return;
    const target = pendingTime;
    const ranges = film.seekable;
    if (target > 0 && /^https?:/i.test(film.currentSrc) &&
        (!ranges.length || ranges.end(ranges.length - 1) < target)) {
      if (!seekableCopy) {
        seekableCopy = fetch(film.currentSrc).then(response => {
          if (!response.ok) throw new Error("Video could not be buffered");
          return response.blob();
        }).then(blob => {
          film.src = URL.createObjectURL(blob);
          film.load();
          syncPlayback();
        }).catch(() => {
          seekableCopy = null;
          if (pendingTime !== null) {
            film.currentTime = pendingTime;
            pendingTime = null;
          }
        });
      }
      return;
    }
    film.currentTime = target;
    pendingTime = null;
  };
  film.addEventListener("loadedmetadata", seekToView);
  ["loadeddata", "seeked", "playing"].forEach(event => film.addEventListener(event, showFilm));
  film.addEventListener("timeupdate", () => {
    if (film.seeking || pendingTime !== null) return;
    const t = film.currentTime;
    markView(t < 3.65 || t >= 13.9 ? 0 : t < 8.25 ? 1 : 2);
  });
  const showStill = () => {
    wantsPlayback = false;
    playbackAttempt++;
    film.classList.remove("is-ready");
    controls.hidden = true;
  };
  film.addEventListener("error", showStill);
  film.querySelector("source:last-child")?.addEventListener("error", showStill);

  playButton.addEventListener("click", () => {
    wantsPlayback = !wantsPlayback;
    syncPlayback();
  });
  views.forEach((button, index) => button.addEventListener("click", () => {
    wantsPlayback = false;
    syncPlayback();
    markView(index);
    pendingTime = stops[index];
    if (film.readyState >= 1) {
      seekToView();
    } else {
      film.preload = "auto";
      film.load();
    }
  }));

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries[0].isIntersecting;
      if (visible !== onScreen) {
        onScreen = visible;
        syncPlayback();
      }
    });
    observer.observe(hero);
  }
  document.addEventListener("visibilitychange", syncPlayback);
  reducedMotion.addEventListener("change", () => {
    wantsPlayback = !reducedMotion.matches && !navigator.connection?.saveData;
    syncPlayback();
  });
  film.muted = true;
  controls.hidden = false;
  syncPlayback();
})();
