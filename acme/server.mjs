import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = '/var/www/certbot/.well-known/acme-challenge';
const prefix = '/.well-known/acme-challenge/';

createServer(async (req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (!pathname.startsWith(prefix)) {
        res.writeHead(404);
        return res.end();
    }

    const token = pathname.slice(prefix.length);
    // Los tokens ACME no deben contener rutas
    if (!/^[A-Za-z0-9_-]+$/.test(token)) {
        res.writeHead(400);
        return res.end();
    }
    try {
        const content = await readFile(join(root, token));
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(content);
    } catch {
        res.writeHead(404);
        res.end();
    }
}).listen(80, '0.0.0.0');