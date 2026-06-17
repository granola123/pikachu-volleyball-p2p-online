// WebSocket 릴레이 서버 URL (회사 WiFi 등 WebRTC 차단 환경용)
//
// Render.com 등에 relay/server.mjs 를 배포한 뒤 wss:// 주소를 입력하세요.
// 로컬 테스트: ws://localhost:3002 (터미널에서 npm run relay)
//
// 'firebase' → (비권장) Firestore 패킷 중계 — 무료 할당량을 빠르게 소진합니다.
export const relayServerURL = 'wss://pikachu-volleyball-relay.onrender.com';
