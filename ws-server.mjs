import https from 'node:https';
import fs from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';

const server = https.createServer({
    key: fs.readFileSync('./certs/local-key.pem'),
    cert: fs.readFileSync('./certs/local.pem'),
});

const wss = new WebSocketServer({ server });

const gameClients = new Set();
const controlClients = new Set();

function sendStatus() {
    const message = JSON.stringify({
        type: 'status',
        gameConnected: gameClients.size > 0,
    });

    for (const client of controlClients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

wss.on('connection', (ws, request) => {
    const url = new URL(request.url, 'https://localhost');
    const role = url.searchParams.get('role');

    console.log(`Conectado: ${role}`);

    if (role === 'game') {
        gameClients.add(ws);
        sendStatus();
    } else if (role === 'control') {
        controlClients.add(ws);
        sendStatus();
    } else {
        ws.close();
        return;
    }

    ws.on('message', (raw) => {
        if (role !== 'control') return;

        for (const game of gameClients) {
            if (game.readyState === WebSocket.OPEN) {
                game.send(raw.toString());
            }
        }
    });

    ws.on('close', () => {
        gameClients.delete(ws);
        controlClients.delete(ws);

        console.log(`Desconectado: ${role}`);
        sendStatus();
    });

    ws.on('error', console.error);
});

server.listen(3001, '0.0.0.0', () => {
    console.log('Servidor WebSocket HTTPS iniciado');
    console.log('Porta: 3001');
});
