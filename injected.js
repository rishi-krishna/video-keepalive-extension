(() => {
  if (window.__videoKeepAlivePatched) {
    return;
  }
  window.__videoKeepAlivePatched = true;

  const blockedEvents = new Set([
    "visibilitychange",
    "webkitvisibilitychange",
    "mozvisibilitychange",
    "msvisibilitychange",
    "pagehide",
    "freeze",
    "blur"
  ]);

  function redefineGetter(target, key, value) {
    try {
      Object.defineProperty(target, key, {
        configurable: true,
        enumerable: true,
        get: () => value
      });
    } catch {
      // Ignore descriptor failures on locked targets.
    }
  }

  function patchVisibilityState() {
    redefineGetter(Document.prototype, "hidden", false);
    redefineGetter(Document.prototype, "webkitHidden", false);
    redefineGetter(Document.prototype, "mozHidden", false);
    redefineGetter(Document.prototype, "msHidden", false);
    redefineGetter(Document.prototype, "visibilityState", "visible");

    redefineGetter(document, "hidden", false);
    redefineGetter(document, "webkitHidden", false);
    redefineGetter(document, "mozHidden", false);
    redefineGetter(document, "msHidden", false);
    redefineGetter(document, "visibilityState", "visible");
  }

  function patchFocusState() {
    try {
      Document.prototype.hasFocus = () => true;
    } catch {
      // Ignore if protected by page.
    }

    try {
      document.hasFocus = () => true;
    } catch {
      // Ignore if protected by page.
    }
  }

  function patchListeners() {
    const originalAdd = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      const normalized = String(type || "").toLowerCase();
      if ((this === document || this === window) && blockedEvents.has(normalized)) {
        return;
      }
      return originalAdd.call(this, type, listener, options);
    };

    const originalDispatch = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (event) {
      const eventType = event && event.type ? String(event.type).toLowerCase() : "";
      if ((this === document || this === window) && blockedEvents.has(eventType)) {
        return true;
      }
      return originalDispatch.call(this, event);
    };
  }

  patchVisibilityState();
  patchFocusState();
  patchListeners();
})();
