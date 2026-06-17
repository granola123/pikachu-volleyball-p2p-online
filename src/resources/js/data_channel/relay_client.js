'use strict';
import { relayServerURL } from './relay_server_url.js';
import {
  connectFirestoreRelay,
  closeFirestoreRelay,
} from './firestore_relay_client.js';

/** @type {WebSocket | null} */
let relaySocket = null;

/**
 * @returns {boolean}
 */
export function useFirestoreRelay() {
  return relayServerURL === 'firebase';
}

/**
 * @returns {boolean}
 */
export function isRelayServerConfigured() {
  if (useFirestoreRelay()) {
    return true;
  }
  return (
    typeof relayServerURL === 'string' &&
    (relayServerURL.startsWith('ws://') || relayServerURL.startsWith('wss://'))
  );
}

/**
 * @param {string} roomId
 * @param {'host' | 'guest'} role
 */
export function connectRelay(roomId, role) {
  if (useFirestoreRelay()) {
    console.log(`Using Firestore relay (${role})`);
    return connectFirestoreRelay(roomId, role);
  }
  if (!isRelayServerConfigured()) {
    return Promise.reject(new Error('relay server URL not configured'));
  }
  return connectWebSocketRelay(roomId, role);
}

/**
 * @param {string} roomId
 * @param {'host' | 'guest'} role
 */
function connectWebSocketRelay(roomId, role) {
  return new Promise((resolve, reject) => {
    if (relaySocket) {
      relaySocket.close();
      relaySocket = null;
    }

    console.log(`Connecting WebSocket relay (${role})...`);
    const socket = new WebSocket(relayServerURL);
    socket.binaryType = 'arraybuffer';
    relaySocket = socket;

    const openListeners = [];
    const messageListeners = [];
    const closeListeners = [];
    let settled = false;
    let paired = false;
    let openEventFired = false;

    const adapter = {
      ordered: false,
      binaryType: 'arraybuffer',
      send(data) {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(data);
        }
      },
      close() {
        socket.close();
      },
      addEventListener(type, listener) {
        if (type === 'open') {
          openListeners.push(listener);
          maybeFireOpen();
        } else if (type === 'message') {
          messageListeners.push(listener);
        } else if (type === 'close') {
          closeListeners.push(listener);
        }
      },
    };

    const maybeFireOpen = () => {
      if (openEventFired || openListeners.length === 0 || !paired) {
        return;
      }
      openEventFired = true;
      openListeners.forEach((listener) => {
        window.setTimeout(() => listener(), 0);
      });
    };

    const finishHost = () => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(adapter);
    };

    const finishGuest = () => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(adapter);
      maybeFireOpen();
    };

    socket.addEventListener('open', () => {
      socket.send(JSON.stringify({ type: 'join', roomId, role }));
      console.log('Relay socket open, waiting for peer...');
      if (role === 'host') {
        finishHost();
      }
    });

    socket.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (msg.type === 'paired' && !paired) {
          paired = true;
          console.log('Relay peer paired');
          if (role === 'guest') {
            finishGuest();
          } else {
            maybeFireOpen();
          }
          return;
        }
        if (msg.type === 'error') {
          if (!settled) {
            settled = true;
            reject(new Error(msg.message || 'relay error'));
          }
          console.log(`Relay error: ${msg.message}`);
        }
        return;
      }

      const messageEvent = { data: event.data };
      messageListeners.forEach((listener) => listener(messageEvent));
    });

    socket.addEventListener('close', () => {
      closeListeners.forEach((listener) => listener());
      if (!settled) {
        settled = true;
        reject(new Error('relay closed before pairing'));
      }
    });

    socket.addEventListener('error', () => {
      if (!settled) {
        settled = true;
        reject(new Error('relay socket error'));
      }
    });

    window.setTimeout(() => {
      if (!settled) {
        settled = true;
        socket.close();
        reject(new Error('relay connection timeout'));
      }
    }, 60000);
  });
}

export function closeRelay() {
  closeFirestoreRelay();
  if (relaySocket) {
    relaySocket.close();
    relaySocket = null;
  }
}
