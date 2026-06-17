/**
 * WebSocket relay server for corporate WiFi / firewall bypass.
 * Forwards game packets between host and guest when WebRTC P2P is blocked.
 */
import { createServer } from 'http';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || process.env.RELAY_PORT || 3002);

/** @type {Map<string, { host: import('ws').WebSocket | null, guest: import('ws').WebSocket | null }>} */
const rooms = new Map();

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { host: null, guest: null });
  }
  return rooms.get(roomId);
}

function removeFromRoom(roomId, role) {
  const room = rooms.get(roomId);
  if (!room) {
    return;
  }
  room[role] = null;
  if (!room.host && !room.guest) {
    rooms.delete(roomId);
  }
}

function tryPair(roomId) {
  const room = rooms.get(roomId);
  if (!room?.host || !room?.guest) {
    return;
  }
  if (
    room.host.readyState === room.host.OPEN &&
    room.guest.readyState === room.guest.OPEN
  ) {
    room.host.send(JSON.stringify({ type: 'paired' }));
    room.guest.send(JSON.stringify({ type: 'paired' }));
    console.log(`paired room ${roomId}`);
  }
}

function sendError(ws, message) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify({ type: 'error', message }));
  }
}

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('pikachu-volleyball relay server\n');
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  let roomId = null;
  let role = null;
  let joined = false;

  ws.on('message', (data, isBinary) => {
    if (!joined) {
      if (isBinary) {
        sendError(ws, 'Send join message first');
        return;
      }
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        sendError(ws, 'Invalid join message');
        return;
      }
      if (msg.type !== 'join' || !msg.roomId || !msg.role) {
        sendError(ws, 'Invalid join payload');
        return;
      }
      if (msg.role !== 'host' && msg.role !== 'guest') {
        sendError(ws, 'role must be host or guest');
        return;
      }
      if (typeof msg.roomId !== 'string' || msg.roomId.length !== 20) {
        sendError(ws, 'Invalid roomId');
        return;
      }

      roomId = msg.roomId;
      role = msg.role;
      const room = getOrCreateRoom(roomId);

      if (room[role]) {
        sendError(ws, `${role} already connected`);
        ws.close();
        return;
      }

      room[role] = ws;
      joined = true;
      console.log(`${role} joined room ${roomId}`);
      tryPair(roomId);
      return;
    }

    const room = rooms.get(roomId);
    if (!room) {
      return;
    }
    const peer = role === 'host' ? room.guest : room.host;
    if (peer && peer.readyState === peer.OPEN) {
      peer.send(data, { binary: isBinary });
    }
  });

  ws.on('close', () => {
    if (roomId && role) {
      removeFromRoom(roomId, role);
      const room = rooms.get(roomId);
      const peer = role === 'host' ? room?.guest : room?.host;
      if (peer && peer.readyState === peer.OPEN) {
        peer.close();
      }
      console.log(`${role} left room ${roomId}`);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Relay server listening on ws://localhost:${PORT}`);
});
