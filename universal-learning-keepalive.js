(() => {
  if (window.__universalLearningKeepAlive) {
    return;
  }
  window.__universalLearningKeepAlive = true;

  const blockedEvents = new Set([
    "visibilitychange",
    "webkitvisibilitychange",
    "mozvisibilitychange",
    "msvisibilitychange",
    "pagehide",
    "freeze",
    "blur"
  ]);

  const mediaState = new WeakMap();

  function redefineGetter(target, key, value) {
    try {
      Object.defineProperty(target, key, {
        configurable: true,
        enumerable: true,
        get: () => value
      });
    } catch {
      // Ignore.
    }
  }

  function patchDocumentSignals() {
    redefineGetter(Document.prototype, "hidden", false);
    redefineGetter(Document.prototype, "visibilityState", "visible");
    redefineGetter(document, "hidden", false);
    redefineGetter(document, "visibilityState", "visible");
    try {
      Document.prototype.hasFocus = () => true;
      document.hasFocus = () => true;
    } catch {
      // Ignore.
    }
  }

  function patchEvents() {
    const originalAdd = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      const normalized = String(type || "").toLowerCase();
      if ((this === document || this === window) && blockedEvents.has(normalized)) {
        return;
      }
      return originalAdd.call(this, type, listener, options);
    };
  }

  function isBackgroundContext() {
    return document.hidden || document.visibilityState !== "visible" || !document.hasFocus();
  }

  function getState(media) {
    let state = mediaState.get(media);
    if (!state) {
      state = { wantsPlayback: !media.paused };
      mediaState.set(media, state);
    }
    return state;
  }

  function safePlay(media) {
    if (!media || media.ended || media.readyState === 0 || !media.paused) {
      return;
    }
    media.play().catch(() => {
      // Ignore autoplay errors.
    });
  }

  function attachMediaGuard(media) {
    if (!media || media.dataset.universalKeepaliveBound === "1") {
      return;
    }

    media.dataset.universalKeepaliveBound = "1";
    const state = getState(media);

    media.addEventListener("play", () => {
      state.wantsPlayback = true;
    });

    media.addEventListener("pause", () => {
      if (isBackgroundContext() && state.wantsPlayback) {
        safePlay(media);
        return;
      }
      state.wantsPlayback = false;
    });

    media.addEventListener("ended", () => {
      state.wantsPlayback = false;
    });
  }

  function tick() {
    for (const media of document.querySelectorAll("video, audio")) {
      attachMediaGuard(media);
      const state = getState(media);
      if (state.wantsPlayback && isBackgroundContext()) {
        safePlay(media);
      }
    }
  }

  patchDocumentSignals();
  patchEvents();

  const observer = new MutationObserver(() => tick());
  observer.observe(document.documentElement, { childList: true, subtree: true });

  tick();
  setInterval(tick, 1000);
})();
