'use strict';
import { getApps, getApp, initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  addDoc,
  deleteDoc,
} from 'firebase/firestore';
import { firebaseConfig } from './firebase_config.js';

/** @type {(() => void) | null} */
let unsubscribeIncoming = null;
/** @type {(() => void) | null} */
let unsubscribeRoom = null;
/** @type {import('firebase/firestore').DocumentReference[]} */
const localPacketDocRefs = [];

function getFirebaseApp() {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

/**
 * @param {string | ArrayBuffer | ArrayBufferView} data
 */
function toPayload(data) {
  if (typeof data === 'string') {
    return { kind: 'text', value: data };
  }
  const view =
    data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return { kind: 'bin', value: Array.from(view) };
}

/**
 * @param {{ kind: string, value: string | number[] }} payload
 * @returns {string | ArrayBuffer}
 */
function fromPayload(payload) {
  if (payload.kind === 'text') {
    return payload.value;
  }
  return new Uint8Array(payload.value).buffer;
}

/**
 * @param {string} roomId
 * @param {'host' | 'guest'} role
 */
export function connectFirestoreRelay(roomId, role) {
  return new Promise((resolve, reject) => {
    const db = getFirestore(getFirebaseApp());
    const myPacketsName = role === 'host' ? 'hostPackets' : 'guestPackets';
    const peerPacketsName = role === 'host' ? 'guestPackets' : 'hostPackets';
    const myPacketsRef = collection(db, 'rooms', roomId, myPacketsName);
    const peerPacketsRef = collection(db, 'rooms', roomId, peerPacketsName);

    const openListeners = [];
    const messageListeners = [];
    const closeListeners = [];
    let settled = false;
    let guestHasJoined = false;
    let peerListenerStarted = false;
    let openEventFired = false;

    const adapter = {
      ordered: false,
      binaryType: 'arraybuffer',
      send(data) {
        addDoc(myPacketsRef, toPayload(data)).then((ref) => {
          localPacketDocRefs.push(ref);
        });
      },
      close() {
        closeFirestoreRelay();
        closeListeners.forEach((listener) => listener());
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

    const startPeerListener = () => {
      if (peerListenerStarted) {
        return;
      }
      peerListenerStarted = true;
      unsubscribeIncoming = onSnapshot(peerPacketsRef, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const message = fromPayload(change.doc.data());
            messageListeners.forEach((listener) => listener({ data: message }));
            deleteDoc(change.doc.ref).catch(() => {});
          }
        });
      });
    };

    const maybeFireOpen = () => {
      if (openEventFired || openListeners.length === 0) {
        return;
      }
      if (role === 'host' && !guestHasJoined) {
        return;
      }
      openEventFired = true;
      openListeners.forEach((listener) => {
        window.setTimeout(() => listener(), 0);
      });
    };

    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      startPeerListener();
      resolve(adapter);
      maybeFireOpen();
    };

    if (role === 'host') {
      resolve(adapter);

      unsubscribeRoom = onSnapshot(doc(db, 'rooms', roomId), (snapshot) => {
        if (!snapshot.data()?.joined) {
          return;
        }
        guestHasJoined = true;
        startPeerListener();
        maybeFireOpen();
      });

      window.setTimeout(() => {
        if (unsubscribeRoom) {
          unsubscribeRoom();
          unsubscribeRoom = null;
        }
      }, 60000);
      return;
    }

    if (role === 'guest') {
      finish();
    }
  });
}

export function closeFirestoreRelay() {
  if (unsubscribeIncoming) {
    unsubscribeIncoming();
    unsubscribeIncoming = null;
  }
  if (unsubscribeRoom) {
    unsubscribeRoom();
    unsubscribeRoom = null;
  }
  while (localPacketDocRefs.length > 0) {
    deleteDoc(localPacketDocRefs.pop()).catch(() => {});
  }
}
