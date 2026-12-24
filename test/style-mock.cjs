module.exports = new Proxy(
  {},
  {
    get: (_, className) => (className === '__esModule' ? false : className),
  },
);
