# InterActiv Chrome Extension

A Manifest v3 extension that injects an **Auto‑Reply** button near each Facebook comment **Reply** action,
then calls your local API to generate, type, and optionally auto‑submit a response.

---

## Install (Load Unpacked)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select the `interactiv-extension/` folder
4. Click the extension icon → the popup shows a large **count** of total comments generated
5. Click the **gear** to open **Settings**:
   - **Auto submit** (toggle)
   - **Commenting tone / language / personal style** (textarea)
   - **API Key** (paste the *Bearer token* created by your server)

> The toolbar badge mirrors the total comment count.

---

## Configuration

- `config.js`: change `SERVER_URL` if your Flask server isn’t on `http://localhost:5000`
- `manifest.json` includes host permissions for `*.facebook.com` and localhost server

---

## How It Works

1. `content_script.js` runs on Facebook pages.
2. It injects **Auto‑Reply** buttons by cloning the look of the native **Reply** UI to blend in.
3. On click, it extracts:
   - **Post description** (story text) using robust selectors and fallbacks,
   - The specific **comment** you are replying to.
4. Sends JSON to the server: `{ post_description, comment_to_reply_to, commenting_tone }`
5. Receives the AI‑generated reply, **types it like a human** (per‑char delays), and **submits** if enabled.
6. Increments `commentCount` in `chrome.storage.local` (shown in the popup and toolbar badge).

---

## Shortcuts & Controls

- **Popup → Generate comment**: triggers Auto‑Reply on the first visible button on the page.
- **Settings page**:
  - **Auto submit**: stored as `autoSubmit`
  - **Tone**: stored as `commentingTone` and appended to the system prompt
  - **API Key**: stored as `serverBearer` and sent as `Authorization: Bearer <token>` to the server

---

## Troubleshooting

- **No editor appears**: Increase `APPEAR_TIMEOUT` (ms) in `content_script.js`.
- **Nothing typed**: Some editors intercept `Enter`; we also attempt to click an aria‑labeled "Comment" button.
- **Server not reachable**: Check `SERVER_URL` in `config.js` and that your Flask server is running.
- **Language mismatch**: The system prompt instructs replying in the **same language** as the user’s comment; ensure your tone doesn’t force English.

---

## Known Limitations

- Facebook updates DOM often; the selectors prioritize resilience, but occasional tweaks may be required.
- Media thumbnails are not sent—only text context is used to build the reply (privacy‑friendly).
