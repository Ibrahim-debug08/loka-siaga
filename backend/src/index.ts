import { buildApp } from "./app.js";
import { loadConfig } from "./env.js";

const config = loadConfig();
const { app, close } = await buildApp({ config });

async function shutdown(signal: string) {
  app.log.info({ signal }, "Mematikan server");
  await close();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

try {
  await app.listen({ host: config.HOST, port: config.PORT });
  app.log.info(
    { url: `http://${config.HOST}:${config.PORT}`, provider: config.MAGMA_PROVIDER, cacheTtl: config.CACHE_TTL_SECONDS },
    "LOKA-SIAGA backend siap",
  );
} catch (error) {
  app.log.error({ err: error }, "Gagal start");
  await close();
  process.exit(1);
}
