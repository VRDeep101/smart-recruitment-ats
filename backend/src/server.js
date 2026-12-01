const app = require("./app");
const { env } = require("./config/env");

const server = app.listen(env.PORT, () => {
  console.log(`Authentication API listening on port ${env.PORT}`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());
