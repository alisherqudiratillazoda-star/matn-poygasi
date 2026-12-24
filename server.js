// Matn poygasi serveri. Ishga tushirish: node server.js
// Shu papkada matn-poygasi.html bo'lishi kerak. Qo'shimcha paket kerak emas.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const PORT = process.env.PORT || 3000;
const players = new Map(); // id -> { res, presence }

function broadcast() {
  for (const [id, me] of players) {
    const code = me.presence.c;
    const list = [...players]
      .filter(([other, p]) => other === id || (code && p.presence.c === code))
      .map(([other, p]) => ({ peer: other, sameTab: other === id, kind: 'viewer', presence: p.presence }));
    me.res.write(`data: ${JSON.stringify(list)}\n\n`);
  }
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(path.join(__dirname, 'matn-poygasi.html')).pipe(res);
  }
  if (url.pathname === '/ping') return res.end('poyga');
  if (url.pathname === '/events') {
    const id = url.searchParams.get('id');
    if (!id) { res.writeHead(400); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    players.set(id, { res, presence: {} });
    broadcast();
    req.on('close', () => {
      if (players.get(id)?.res === res) { players.delete(id); broadcast(); }
    });
    return;
  }
  if (url.pathname === '/presence' && req.method === 'POST') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      try {
        const { id, data } = JSON.parse(body);
        const p = players.get(id);
        if (p && data && typeof data === 'object') { p.presence = data; broadcast(); }
        res.writeHead(204);
      } catch { res.writeHead(400); }
      res.end();
    });
    return;
  }
  res.writeHead(404); res.end();
}).listen(PORT, () => {
  console.log(`Shu kompyuterda: http://localhost:${PORT}`);
  for (const n of Object.values(os.networkInterfaces()).flat())
    if (n.family === 'IPv4' && !n.internal) console.log(`Bir xil Wi-Fi dagi qurilmada: http://${n.address}:${PORT}`);
});
