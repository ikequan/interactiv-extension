// content_script.js — InterActiv (with improved UX: loading state + open editor after server reply)

(() => {
  // ========= Settings pulled from extension storage =========
  let SETTINGS = {
    APPEAR_TIMEOUT: 8000,
    TYPE_MIN: 80,
    TYPE_MAX: 150,
    AUTO_POST: false,
    SERVER_URL: (typeof CONFIG !== 'undefined' ? CONFIG.SERVER_URL : 'http://localhost:5001'),
    SERVER_BEARER: '',
    COMMENTING_TONE: ''
  };

  function loadSettings() {
    return new Promise((resolve) => {
      chrome.storage?.local.get(
        { autoSubmit: false, commentingTone: '', serverBearer: '' },
        (data) => {
          SETTINGS.AUTO_POST = !!data.autoSubmit;
          SETTINGS.SERVER_BEARER = data.serverBearer || '';
          SETTINGS.COMMENTING_TONE = data.commentingTone || '';
          resolve();
        }
      );
    });
  }

  // ========= Utils =========
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const visible = (el) =>
    !!(
      el &&
      el.isConnected &&
      getComputedStyle(el).visibility !== 'hidden' &&
      getComputedStyle(el).display !== 'none' &&
      el.getClientRects().length
    );

  function findReplyButton(li) {
    const btns = li.querySelectorAll('[role="button"]');
    for (const el of btns) {
      if (norm(el.textContent) === 'reply' || norm(el.getAttribute('aria-label')) === 'reply') {
        return el;
      }
    }
    return null;
  }

  function copyLook(src, dst) {
    const cs = getComputedStyle(src);
    const props = [
      'font',
      'fontFamily',
      'fontSize',
      'fontWeight',
      'lineHeight',
      'letterSpacing',
      'textTransform',
      'display',
      'alignItems',
      'justifyContent',
      'gap',
      'padding',
      'margin',
      'height',
      'color',
      'backgroundColor',
      'border',
      'borderRadius',
      'textDecoration',
      'cursor'
    ];
    props.forEach((p) => (dst.style[p] = cs[p]));
    dst.style.display = 'inline-block';
    if (!dst.style.marginLeft || dst.style.marginLeft === '0px') dst.style.marginLeft = '8px';
    if (cs.backgroundColor === 'rgba(0, 0, 0, 0)') dst.style.background = 'transparent';
  }

  function addA11y(el) {
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      },
      true
    );
  }

  async function waitForNewEditor(replyBtn, preEditors, timeout = SETTINGS.APPEAR_TIMEOUT) {
    const start = performance.now();
    while (performance.now() - start < timeout) {
      const candidates = [...document.querySelectorAll('[contenteditable="true"],textarea')].filter(
        (e) => visible(e) && !preEditors.has(e)
      );
      if (candidates.length) return candidates[0];
      await sleep(50);
    }
    return null;
  }

  async function typeLikeHuman(el, text) {
    el.focus();
    for (const ch of text) {
      try {
        document.execCommand('insertText', false, ch);
      } catch {}
      await sleep(rand(SETTINGS.TYPE_MIN, SETTINGS.TYPE_MAX));
    }
  }

  async function submitEditor(editor) {
    const submitButton = editor.closest('form')?.querySelector('[aria-label="Comment"]');
    if (submitButton && !submitButton.disabled) {
      submitButton.click();
    } else {
      editor.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })
      );
    }
    await sleep(800);
  }

  // ========= Text extraction utilities =========
  function cleanText(el) {
    if (!el) return '';
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const t = n.nodeValue.replace(/\s+/g, ' ').trim();
        if (!t) return NodeFilter.FILTER_REJECT;
        let p = n.parentElement;
        while (p && p !== el) {
          const role = p.getAttribute?.('role');
          if (role === 'button' || role === 'menu' || role === 'toolbar') return NodeFilter.FILTER_REJECT;
          if (p.tagName === 'A') return NodeFilter.FILTER_REJECT;
          if (p.getAttribute?.('aria-hidden') === 'true') return NodeFilter.FILTER_REJECT;
          p = p.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const out = [];
    while (tw.nextNode()) out.push(tw.currentNode.nodeValue);
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }

  function getArticleRoot(li) {
    const dialog = document.querySelector('div[role="dialog"]');
    return li.closest('[role="article"]') || dialog?.querySelector('[role="article"]') || dialog || document;
  }

  function extractPostDescription(postRoot) {
    if (!postRoot) return '';
    const buckets = [
      '[data-ad-preview="message"]',
      '[data-ad-comet-preview="message"]',
      '[data-ad-rendering-role="story_message"]'
    ];
    for (const sel of buckets) {
      const scope = postRoot.querySelector(sel) || document.querySelector(`div[role="dialog"] ${sel}`);
      if (scope) {
        const parts = [...scope.querySelectorAll('[dir="auto"], p, div, span')]
          .filter(visible)
          .map(cleanText)
          .filter(Boolean);
        const uniq = [];
        const seen = new Set();
        for (const t of parts) {
          const k = t.replace(/\s+/g, ' ');
          if (!seen.has(k)) {
            seen.add(k);
            uniq.push(t);
          }
        }
        if (uniq.length) return uniq.join('\n');
      }
    }
    // aria-describedby fallback
    const ids = (postRoot.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter(Boolean);
    for (const id of ids) {
      const blk = document.getElementById(id);
      if (!blk) continue;
      const parts = [...blk.querySelectorAll('[dir="auto"], p, div, span')]
        .filter(visible)
        .map(cleanText)
        .filter(Boolean);
      if (parts.length) return [...new Set(parts)].join('\n');
    }
    return '';
  }

  function extractCommentBody(li) {
    const replyBtn = findReplyButton(li);
    const replyTop = replyBtn ? replyBtn.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
    const blocks = [...li.querySelectorAll('[dir="auto"], span, div, p')]
      .filter(visible)
      .filter((el) => !el.closest('[role="button"]'));
    const candidates = blocks.filter((el) => el.getBoundingClientRect().bottom <= replyTop + 6);
    const pool = candidates.length ? candidates : blocks;

    let best = '',
      bestScore = -Infinity;
    for (const el of pool) {
      const t = cleanText(el);
      if (!t || /^(like|reply|edited|comment|share)$/i.test(t) || /^\d+\s*(m|h|d)$/i.test(t)) continue;
      const dist = replyBtn ? Math.abs(replyTop - el.getBoundingClientRect().bottom) : 0;
      const score = t.length - dist * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  }

  // ========= Server call =========
  async function callServerForReply({ post_description, comment_to_reply_to }) {
    const body = {
      post_description,
      comment_to_reply_to,
      commenting_tone: SETTINGS.COMMENTING_TONE || ''
    };

    console.log("data", body)

    if (!SETTINGS.SERVER_BEARER) {
      console.warn('[InterActiv] No server bearer token saved. Open settings and add your API key.');
      return null;
    }
    try {
      const res = await fetch(SETTINGS.SERVER_URL + '/api/generate_comment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + SETTINGS.SERVER_BEARER
        },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const err = await res.text();
        console.warn('[InterActiv] Server error:', err);
        return null;
      }
      const data = await res.json();
      return data.reply || null;
    } catch (e) {
      console.warn('[InterActiv] Fetch error:', e);
      return null;
    }
  }

  // ========= New: Button loading state helper =========
  function setBtnLoading(btn, on = true) {
    if (!btn) return;
    if (on) {
      btn.dataset.prevText = btn.textContent || 'Auto reply';
      btn.textContent = 'generating comment';
      btn.style.opacity = '0.6';
      btn.style.pointerEvents = 'none';
      btn.setAttribute('aria-disabled', 'true');
    } else {
      btn.textContent = btn.dataset.prevText || 'Auto reply';
      btn.style.opacity = '';
      btn.style.pointerEvents = '';
      btn.removeAttribute('aria-disabled');
    }
  }

  // ========= Clipboard notification helper =========
  function showClipboardNotification(success = true) {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: ${success ? '#059862' : '#dc2626'};
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 14px;
      font-weight: 500;
      z-index: 999999;
      animation: slideInUp 0.3s ease-out;
    `;
    notification.textContent = success ? '✓ Reply copied to clipboard' : '✗ Failed to copy to clipboard';

    // Add animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideInUp {
        from {
          transform: translateY(100%);
          opacity: 0;
        }
        to {
          transform: translateY(0);
          opacity: 1;
        }
      }
      @keyframes fadeOut {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.animation = 'fadeOut 0.3s ease-out';
      setTimeout(() => {
        notification.remove();
        style.remove();
      }, 300);
    }, 3000);
  }

  // ========= Main flow (updated UX) =========
  async function handleAutoReply(li, uiBtn) {
    await loadSettings();

    // Collect context first
    const postRoot = getArticleRoot(li);
    const post_description = extractPostDescription(postRoot);
    const comment_to_reply_to = extractCommentBody(li);

    // Put the injected button in "generating" mode
    setBtnLoading(uiBtn, true);

    try {
      // 1) Ask the server first (do not open editor yet)
      let message = await callServerForReply({ post_description, comment_to_reply_to });

      if (!message) {
        console.warn('[InterActiv] No message from server, aborting.');
        return; // do not open the editor at all if generation failed
      }

      

      // 2) Only now open the native reply editor
      const replyBtn = findReplyButton(li);
      if (!replyBtn) {
        console.warn('[Auto-Reply] No native Reply button found');
        return;
      }
      const preEditors = new Set([...document.querySelectorAll('[contenteditable="true"],textarea')]);
      replyBtn.click();
      const editor = await waitForNewEditor(replyBtn, preEditors);
      if (!editor) {
        console.warn('[Auto-Reply] Reply editor not found');
        // Copy message to clipboard
      try {
        await navigator.clipboard.writeText(message);
        console.log('[InterActiv] Reply copied to clipboard');
        showClipboardNotification(true);
      } catch (clipboardErr) {
        console.warn('[InterActiv] Failed to copy to clipboard:', clipboardErr);
        showClipboardNotification(false);
      }
        // Show special notification that reply is in clipboard
        // const notification = document.createElement('div');
        // notification.style.cssText = `
        //   position: fixed;
        //   bottom: 20px;
        //   right: 20px;
        //   background: #ea580c;
        //   color: white;
        //   padding: 12px 20px;
        //   border-radius: 8px;
        //   box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        //   font-family: system-ui, -apple-system, sans-serif;
        //   font-size: 14px;
        //   font-weight: 500;
        //   z-index: 999999;
        //   animation: slideInUp 0.3s ease-out;
        // `;
        // notification.textContent = '⚠️ Editor not found - Reply is in clipboard, you can paste it manually';
        // document.body.appendChild(notification);
        // setTimeout(() => {
        //   notification.style.animation = 'fadeOut 0.3s ease-out';
        //   setTimeout(() => notification.remove(), 300);
        // }, 5000);
        return;
      }

      // 3) Type the generated message and (optionally) submit
      await typeLikeHuman(editor, message);
      if (SETTINGS.AUTO_POST) await submitEditor(editor);

      // 4) Increment comment counter
      chrome.storage?.local.get({ commentCount: 0 }, ({ commentCount }) => {
        chrome.storage?.local.set({ commentCount: (commentCount || 0) + 1 });
      });
    } catch (err) {
      console.warn('[InterActiv] handleAutoReply error', err);
    } finally {
      // Always restore button
      setBtnLoading(uiBtn, false);
    }
  }

  // ====== Inject Auto reply buttons ======
  const BTN_FLAG = 'arProcessed';
  const LABEL = 'Auto reply';

  function makeBtn(replyBtn, li) {
    if (li.querySelector('[data-ar-btn="1"]')) return;
    const btn = document.createElement('div');
    btn.dataset.arBtn = '1';
    btn.textContent = LABEL;
    addA11y(btn);
    copyLook(replyBtn, btn);
    btn.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        e.preventDefault();
        handleAutoReply(li, btn); // pass the injected button so we can toggle its state
      },
      true
    );
    replyBtn.insertAdjacentElement('afterend', btn);
  }

  function processLi(li) {
    if (li.dataset[BTN_FLAG] === '1') return;
    const reply = findReplyButton(li);
    if (reply) {
      makeBtn(reply, li);
      li.dataset[BTN_FLAG] = '1';
    }
  }

  function scan(root = document) {
    root.querySelectorAll('ul > li[class], div[role="article"][aria-label*="Comment by"]').forEach(processLi);
  }

  scan();
  const obs = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type !== 'childList') continue;
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.matches?.('ul > li[class], div[role="article"][aria-label*="Comment by"]')) {
          processLi(n);
        }
        n.querySelectorAll?.('ul > li[class], div[role="article"][aria-label*="Comment by"]').forEach(processLi);
      }
    }
  });
  
  obs.observe(document.body, { subtree: true, childList: true });

  // Messages from popup → trigger first visible injected button
  chrome.runtime?.onMessage.addListener((msg) => {
    if (msg?.action === 'generateOne') {
      const btn =
        [...document.querySelectorAll('[data-ar-btn="1"]')].find((el) => {
          const r = el.getBoundingClientRect();
          const vh = window.innerHeight || document.documentElement.clientHeight;
          return r.top > 0 && r.bottom < vh;
        }) || document.querySelector('[data-ar-btn="1"]');
      if (btn) btn.click();
    }
  });

  console.log('[InterActiv] content script loaded with improved UX.');
})();
