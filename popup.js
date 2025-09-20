const $ = sel => document.querySelector(sel);
function refreshCount(){ chrome.runtime.sendMessage({type:"getCount"}, res => $("#count").textContent = (res&&res.count)||0 ); }
document.addEventListener("DOMContentLoaded", () => {
  refreshCount();
  chrome.storage.local.get({ autoSubmit:false }, ({ autoSubmit }) => $("#autoSubmitToggle").checked = !!autoSubmit );
  $("#autoSubmitToggle").addEventListener("change", e => chrome.storage.local.set({ autoSubmit: e.target.checked }));
  $("#settingsBtn").addEventListener("click", () => chrome.runtime.openOptionsPage());
  $("#generateBtn").addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    if (tab?.id) chrome.tabs.sendMessage(tab.id, { action:"generateOne" });
  });
});
