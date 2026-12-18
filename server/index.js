import { createApp } from './app.js';
import { pathToFileURL } from 'node:url';

export function startServer({ port = 3001, production = false } = {}) {
  const { app, close } = createApp({ production });
  return new Promise((resolve, reject) => {
    const server = app.listen(port, production && process.env.PORT ? '0.0.0.0' : production ? 'localhost' : '127.0.0.1');
    server.once('listening', () => resolve({
      server,
      stop: () => new Promise(done => server.close(() => { close(); done(); }))
    }));
    server.once('error', error => { close(); reject(error); });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const production = process.argv.includes('--production');
  startServer({ port: production ? Number(process.env.PORT || 5173) : 3001, production }).then(({ stop }) => {
    console.log(production ? '展廳服務已啟動' : 'API http://127.0.0.1:3001/');
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop().then(() => process.exit(0)));
  }).catch(error => { console.error(error); process.exitCode = 1; });
}
