/**
 * @param {string} roomId 20-character room ID
 * @returns {string}
 */
export function formatPrettyRoomId(roomId) {
  return `${roomId.slice(0, 5)}-${roomId.slice(5, 10)}-${roomId.slice(
    10,
    15
  )}-${roomId.slice(15)}`;
}

/**
 * @param {string} roomId
 * @returns {string}
 */
/**
 * @param {string} roomId
 * @param {boolean} [useRelayMode]
 * @returns {string}
 */
export function buildInviteLink(roomId, useRelayMode = false) {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('room', roomId);
  if (useRelayMode) {
    url.searchParams.set('relay', '1');
  }
  return url.toString();
}

/**
 * @returns {string | null}
 */
export function parseRoomIdFromUrl() {
  const roomParam = new URLSearchParams(window.location.search).get('room');
  if (!roomParam) {
    return null;
  }

  const roomId = roomParam.trim().split('-').join('');
  if (roomId.length !== 20) {
    return null;
  }

  return roomId;
}
