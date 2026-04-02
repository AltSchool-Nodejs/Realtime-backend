const fs = require("fs");
const path = require("path");
const express = require("express");

const ROOT = __dirname;

function listTransportDirs() {
  return fs
    .readdirSync(ROOT)
    .filter((name) => {
      if (name === "index.js" || name.startsWith(".")) return false;
      return fs.statSync(path.join(ROOT, name)).isDirectory();
    })
    .sort();
}

/**
 * @param {{ app: import('express').Express; io: import('socket.io').Server; quoteEngine: object }} ctx
 * @returns {string[]} transport names (folder names)
 */
function registerTransports(ctx) {
  const names = listTransportDirs();
  for (const name of names) {
    const mod = require(path.join(ROOT, name));
    if (mod.name !== name) {
      throw new Error(
        `Transport folder "${name}" must export name: "${name}" (got "${mod.name}")`
      );
    }
    const basePath = `/transport/${name}`;
    mod.register({ ...ctx, basePath });
    const publicDir = path.join(ROOT, name, "public");
    if (fs.existsSync(publicDir)) {
      ctx.app.use(basePath, express.static(publicDir, { index: "index.html" }));
    }
  }
  return names;
}

module.exports = { registerTransports, listTransportDirs };
