module.exports = {
  name: "sse",
  register({ app, quoteEngine, basePath }) {
    app.get(`${basePath}/stream`, (req, res) => {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      if (res.flushHeaders) res.flushHeaders();

      quoteEngine.registerSseClient(res);
      const initial = quoteEngine.getPayload();
      res.write(`event: quote\ndata: ${JSON.stringify(initial)}\n\n`);

      const onClose = () => {
        quoteEngine.unregisterSseClient(res);
        res.end();
      };
      req.on("close", onClose);
      req.on("aborted", onClose);
    });
  },
};
