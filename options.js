document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get({ autoSubmit:false, commentingTone:"", serverBearer:"" }, (d) => {
    document.getElementById("autoSubmit").checked = !!d.autoSubmit;
    document.getElementById("tone").value = d.commentingTone || "";
    document.getElementById("apiKey").value = d.serverBearer || "";
  });
  document.getElementById("saveBtn").addEventListener("click", () => {
    const autoSubmit = document.getElementById("autoSubmit").checked;
    const commentingTone = document.getElementById("tone").value.trim();
    const serverBearer = document.getElementById("apiKey").value.trim();
    chrome.storage.local.set({ autoSubmit, commentingTone, serverBearer }, () => {
      const s = document.getElementById("status"); s.textContent = "Saved."; setTimeout(()=> s.textContent="", 1200);
    });
  });
});
