module.exports = {
  name: "polling",
  register({ app, quoteEngine, basePath }) {
    app.get(`${basePath}/quote`, (req, res) => {
      res.json(quoteEngine.getPayload());
    });
  },
};
