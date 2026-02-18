const DEFAULT_ENABLED = true;

async function getEnabled() {
  const { keepAliveEnabled } = await chrome.storage.sync.get("keepAliveEnabled");
  return keepAliveEnabled ?? DEFAULT_ENABLED;
}

async function setBadge(enabled) {
  await chrome.action.setBadgeText({ text: enabled ? "ON" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({ color: enabled ? "#0a7f2e" : "#8a1f1f" });
}

async function broadcastState(enabled) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.id) {
      continue;
    }
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "KEEPALIVE_STATE", enabled });
    } catch {
      // Ignore tabs without an active content script context.
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const { keepAliveEnabled } = await chrome.storage.sync.get("keepAliveEnabled");
  if (keepAliveEnabled === undefined) {
    await chrome.storage.sync.set({ keepAliveEnabled: DEFAULT_ENABLED });
  }
  await setBadge((keepAliveEnabled ?? DEFAULT_ENABLED));
});

chrome.runtime.onStartup.addListener(async () => {
  await setBadge(await getEnabled());
});

chrome.action.onClicked.addListener(async () => {
  const enabled = !(await getEnabled());
  await chrome.storage.sync.set({ keepAliveEnabled: enabled });
  await setBadge(enabled);
  await broadcastState(enabled);
});