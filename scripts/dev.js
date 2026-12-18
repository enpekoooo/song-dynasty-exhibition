import { createServer } from 'vite';
import { startServer } from '../server/index.js';

let api, vite;
try {
  api = await startServer();
  vite = await createServer();
  await vite.listen();
  vite.printUrls();
  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    await vite.close();
    await api.stop();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('啟動失敗', error);
  if (vite) await vite.close();
  if (api) await api.stop();
  process.exitCode = 1;
}
