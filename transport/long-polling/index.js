module.exports = {
  name: "long-polling",
  register({ app, quoteEngine, basePath }) {
    app.get(`${basePath}/wait`, (req, res) => {
      const since = req.query.since;
      quoteEngine
        .waitForChange(since)
        .then((payload) => res.json(payload))
        .catch(() => res.status(500).json({ error: "wait_failed" }));
    });
  },
};
