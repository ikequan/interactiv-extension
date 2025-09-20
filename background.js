chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get({ commentCount: 0 }, ({ commentCount }) => {
    chrome.action.setBadgeText({ text: String(commentCount || 0) });
    chrome.action.setBadgeBackgroundColor({ color: "#6C63FF" });
  });
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.commentCount) {
    chrome.action.setBadgeText({ text: String(changes.commentCount.newValue || 0) });
  }
});
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "getCount") {
    chrome.storage.local.get({ commentCount: 0 }, ({ commentCount }) => sendResponse({ count: commentCount || 0 }));
    return true;
  }
});
