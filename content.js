let enabled = true;
let pollTimer = null;
let observer = null;

const mediaState = new WeakMap();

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
    // Ignore autoplay and permission errors.
  });
}

function attachMediaGuard(media) {
  if (!media || media.dataset.keepaliveBound === "1") {
    return;
  }

  media.dataset.keepaliveBound = "1";
  const state = getState(media);

  media.addEventListener("play", () => {
    state.wantsPlayback = true;
  });

  media.addEventListener("ended", () => {
    state.wantsPlayback = false;
  });

  media.addEventListener("pause", () => {
    if (!enabled) {
      return;
    }

    if (isBackgroundContext() && state.wantsPlayback) {
      safePlay(media);
      return;
    }

    state.wantsPlayback = false;
  });

  media.addEventListener("stalled", () => {
    if (enabled && isBackgroundContext() && state.wantsPlayback) {
      safePlay(media);
    }
  });

  media.addEventListener("waiting", () => {
    if (enabled && isBackgroundContext() && state.wantsPlayback) {
      safePlay(media);
    }
  });
}

function watchMedia() {
  const mediaNodes = document.querySelectorAll("video, audio");
  for (const media of mediaNodes) {
    attachMediaGuard(media);
    const state = getState(media);
    if (enabled && isBackgroundContext() && state.wantsPlayback) {
      safePlay(media);
    }
  }
}

function enableKeepAlive() {
  watchMedia();

  if (!observer) {
    observer = new MutationObserver(() => watchMedia());
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (!pollTimer) {
    pollTimer = setInterval(watchMedia, 1000);
  }
}

function disableKeepAlive() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

function setEnabled(next) {
  enabled = Boolean(next);
  if (enabled) {
    enableKeepAlive();
  } else {
    disableKeepAlive();
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "KEEPALIVE_STATE") {
    setEnabled(message.enabled);
  }
});

chrome.storage.sync.get("keepAliveEnabled", ({ keepAliveEnabled }) => {
  setEnabled(keepAliveEnabled ?? true);
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }
  if (Object.prototype.hasOwnProperty.call(changes, "keepAliveEnabled")) {
    setEnabled(changes.keepAliveEnabled.newValue);
  }
});
