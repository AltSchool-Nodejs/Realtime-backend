(function () {
  function reflow(el) {
    void el.offsetWidth;
  }

  window.applyQuotePayload = function applyQuotePayload(root, payload) {
    if (!root || !payload || !payload.quote) return;

    const card = root.querySelector(".quote-card");
    const textEl = root.querySelector(".quote-text");
    const authorEl = root.querySelector(".quote-author");

    if (card) {
      if (card._quoteProgressRaf) {
        cancelAnimationFrame(card._quoteProgressRaf);
        card._quoteProgressRaf = null;
      }
      const fill = card.querySelector(".quote-progress-fill");
      if (fill) {
        const intervalMs = payload.rotateIntervalMs || 15000;
        const rotatedAt = payload.rotatedAt ?? Date.now();
        function tick() {
          const elapsed = Date.now() - rotatedAt;
          const p = Math.min(1, Math.max(0, elapsed / intervalMs));
          fill.style.transform = "scaleX(" + p + ")";
          if (p < 1) {
            card._quoteProgressRaf = requestAnimationFrame(tick);
          } else {
            card._quoteProgressRaf = null;
          }
        }
        tick();
      }

      card.classList.remove("quote-animate-in");
      reflow(card);
      card.classList.add("quote-animate-in");
    }
    if (textEl) {
      textEl.classList.remove("quote-line-animate");
      reflow(textEl);
      textEl.textContent = payload.quote.text;
      textEl.classList.add("quote-line-animate");
    }
    if (authorEl) {
      authorEl.classList.remove("quote-line-animate");
      reflow(authorEl);
      authorEl.textContent = "— " + payload.quote.author;
      authorEl.classList.add("quote-line-animate");
    }
  };

  window.setStatus = function setStatus(el, message) {
    if (el) el.textContent = message;
  };
})();
