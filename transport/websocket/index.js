module.exports = {
  name: "websocket",
  register({ io, quoteEngine, basePath }) {
    const nsp = io.of(basePath);

    quoteEngine.onQuoteUpdate((payload) => {
      nsp.emit("quote", payload);
    });

    nsp.on("connection", (socket) => {
      socket.emit("quote", quoteEngine.getPayload());
    });
  },
};
