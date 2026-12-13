// Servidor local da interface.
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, 'ui'), PORTA = 5500;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    let arq;
    try { arq = path.join(RAIZ, decodeURIComponent(url === '/' ? '/index.html' : url)); } catch { arq = ''; }
    if (!arq.startsWith(RAIZ + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(arq, (erro, dados) => {
        if (erro) { res.writeHead(404); return res.end('Arquivo não encontrado'); }
        res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq).toLowerCase()] || 'application/octet-stream' });
        res.end(dados);
    });
}).listen(PORTA, '127.0.0.1', () => console.log(`SimulaRest em http://localhost:${PORTA}  (Ctrl+C para parar)`));
