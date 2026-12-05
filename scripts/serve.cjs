const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

http.createServer(async (request, response) => {
  if (request.method !== 'GET' || !['/', '/index.html'].includes(request.url.split('?')[0])) {
    response.writeHead(404).end();
    return;
  }
  try {
    const page = await fs.readFile(path.join(__dirname, '../index.html'));
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(page);
  } catch {
    response.writeHead(500).end('Run npm run build first.');
  }
}).listen(3000, 'localhost', () => console.log('Hapag is running at http://localhost:3000/'));
