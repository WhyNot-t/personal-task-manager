import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';

const port = Number(process.argv[2] ?? 4173);
const host = '127.0.0.1';
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/src/styles/main.css', ['src/styles/main.css', 'text/css']],
  ...['app.js', 'data/task-storage.js', 'domain/tasks.js', 'ui/task-list.js'].map((file) => [
    `/src/${file}`, [`src/${file}`, 'text/javascript'],
  ]),
]);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Укажите порт от 1 до 65535.');
  process.exit(1);
}

const server = createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const file = files.get(request.url.split('?', 1)[0]);
  if (!file) {
    response.writeHead(404).end();
    return;
  }

  const [path, contentType] = file;
  const headers = { 'Content-Type': `${contentType}; charset=utf-8`, 'Cache-Control': 'no-store' };
  if (request.method === 'HEAD') {
    response.writeHead(200, headers).end();
    return;
  }

  const stream = createReadStream(new URL(`../${path}`, import.meta.url));
  stream.once('open', () => {
    response.writeHead(200, headers);
    stream.pipe(response);
  });
  stream.once('error', () => {
    if (response.headersSent) response.destroy();
    else response.writeHead(500).end();
  });
  response.once('close', () => stream.destroy());
});

server.on('error', (error) => {
  console.error(`Не удалось запустить локальный сервер: ${error.message}`);
  process.exitCode = 1;
});
server.listen(port, host, () => console.log(`Фокус доступен по адресу http://${host}:${port}/`));
