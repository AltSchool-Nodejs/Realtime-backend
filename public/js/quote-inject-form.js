(function () {
  const form = document.getElementById("quote-inject-form");
  if (!form) return;

  const msg = document.getElementById("quote-inject-msg");
  const app = document.getElementById("app");

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!app) return;

    const fd = new FormData(form);
    const text = String(fd.get("text") ?? "").trim();
    const author = String(fd.get("author") ?? "").trim();

    if (!text) {
      if (msg) msg.textContent = "Please enter a quote.";
      return;
    }

    if (msg) msg.textContent = "Sending…";

    try {
      const r = await fetch("/api/quote/inject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, author }),
      });
      let data = null;
      try {
        data = await r.json();
      } catch {
        data = {};
      }
      if (!r.ok) {
        if (msg) {
          msg.textContent =
            data.error === "quote_required"
              ? "Please enter a quote."
              : data.error === "quote_too_long"
                ? "Quote is too long."
                : data.error === "author_too_long"
                  ? "Author is too long."
                  : "Could not apply quote.";
        }
        return;
      }
      applyQuotePayload(app, data);
      if (msg) {
        msg.textContent =
          "Your quote is live for 15 seconds (not saved), then random quotes resume.";
      }
      form.reset();
    } catch {
      if (msg) msg.textContent = "Network error — try again.";
    }
  });
})();
