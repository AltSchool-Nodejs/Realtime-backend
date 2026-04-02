const fs = require("fs");
const path = require("path");

const ROTATE_MS = 15_000;
const LONG_POLL_MAX_MS = 28_000;
const MAX_QUOTE_LEN = 2000;
const MAX_AUTHOR_LEN = 200;

const quotesPath = path.join(__dirname, "..", "data", "quotes.json");
const raw = fs.readFileSync(quotesPath, "utf8");
const pool = JSON.parse(raw);

if (!Array.isArray(pool) || pool.length === 0) {
  throw new Error("quotes.json must be a non-empty array");
}

let version = 0;
let lastIndex = -1;
let lastRotatedAt = 0;
let current = pickInitial();

const changeListeners = new Set();
const sseClients = new Set();
const persistentListeners = new Set();

/** @type {ReturnType<typeof setTimeout> | null} */
let rotationTimer = null;

function pickInitial() {
  const i = Math.floor(Math.random() * pool.length);
  lastIndex = i;
  version = 1;
  lastRotatedAt = Date.now();
  return { text: pool[i].text, author: pool[i].author };
}

function pickNext() {
  if (pool.length === 1) {
    return { text: pool[0].text, author: pool[0].author };
  }
  let i;
  do {
    i = Math.floor(Math.random() * pool.length);
  } while (i === lastIndex);
  lastIndex = i;
  return { text: pool[i].text, author: pool[i].author };
}

function getPayload() {
  return {
    quote: { ...current },
    version,
    rotateIntervalMs: ROTATE_MS,
    rotatedAt: lastRotatedAt,
  };
}

function notifyChange() {
  const payload = getPayload();
  const listeners = [...changeListeners];
  changeListeners.clear();
  for (const fn of listeners) {
    try {
      fn(payload);
    } catch (_) {
      /* ignore */
    }
  }

  const data = `event: quote\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch (_) {
      sseClients.delete(res);
    }
  }
}

function emitPersistent(payload) {
  for (const fn of persistentListeners) {
    try {
      fn(payload);
    } catch (_) {
      /* ignore */
    }
  }
}

function rotateFromPool() {
  current = pickNext();
  version += 1;
  lastRotatedAt = Date.now();
  notifyChange();
  emitPersistent(getPayload());
}

function scheduleNextRotation(delayMs) {
  if (rotationTimer) clearTimeout(rotationTimer);
  rotationTimer = setTimeout(() => {
    rotationTimer = null;
    rotateFromPool();
    scheduleNextRotation(ROTATE_MS);
  }, delayMs);
}

function injectQuote(text, author) {
  const t = String(text ?? "").trim();
  const a = String(author ?? "").trim() || "Anonymous";
  if (!t) {
    return { ok: false, error: "quote_required" };
  }
  if (t.length > MAX_QUOTE_LEN) {
    return { ok: false, error: "quote_too_long" };
  }
  if (a.length > MAX_AUTHOR_LEN) {
    return { ok: false, error: "author_too_long" };
  }

  current = { text: t, author: a };
  version += 1;
  lastRotatedAt = Date.now();
  notifyChange();
  emitPersistent(getPayload());
  scheduleNextRotation(ROTATE_MS);

  return { ok: true, payload: getPayload() };
}

function onQuoteUpdate(fn) {
  persistentListeners.add(fn);
  return () => persistentListeners.delete(fn);
}

scheduleNextRotation(ROTATE_MS);

function waitForChange(sinceVersion, maxWaitMs = LONG_POLL_MAX_MS) {
  const sv =
    sinceVersion === undefined || sinceVersion === null || sinceVersion === ""
      ? null
      : Number(sinceVersion);

  if (sv === null || Number.isNaN(sv) || sv !== version) {
    return Promise.resolve(getPayload());
  }

  return new Promise((resolve) => {
    let settled = false;
    let timer;

    function finish() {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      changeListeners.delete(listener);
      resolve(getPayload());
    }

    function listener() {
      finish();
    }

    timer = setTimeout(finish, maxWaitMs);
    changeListeners.add(listener);
  });
}

function registerSseClient(res) {
  sseClients.add(res);
}

function unregisterSseClient(res) {
  sseClients.delete(res);
}

module.exports = {
  getPayload,
  injectQuote,
  waitForChange,
  registerSseClient,
  unregisterSseClient,
  onQuoteUpdate,
  ROTATE_MS,
  LONG_POLL_MAX_MS,
  poolSize: pool.length,
};
