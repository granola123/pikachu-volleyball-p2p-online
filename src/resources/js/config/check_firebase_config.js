import { firebaseConfig } from '../data_channel/firebase_config.js';

const PLACEHOLDER_VALUES = new Set(['REPLACE_ME', 'api-key', 'project-id']);

/**
 * @returns {boolean}
 */
export function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !PLACEHOLDER_VALUES.has(firebaseConfig.apiKey) &&
    !PLACEHOLDER_VALUES.has(firebaseConfig.projectId) &&
    !PLACEHOLDER_VALUES.has(firebaseConfig.appId)
  );
}

export function showFirebaseSetupNoticeIfNeeded() {
  if (isFirebaseConfigured()) {
    return;
  }

  const beforeConnection = document.getElementById('before-connection');
  if (!beforeConnection || document.getElementById('firebase-setup-notice')) {
    return;
  }

  const notice = document.createElement('div');
  notice.id = 'firebase-setup-notice';
  notice.className = 'margin-top';
  notice.innerHTML = `
    <p class="margin-top">
      <span class="thick">Firebase 설정이 필요합니다.</span>
      터미널에서 <code>npm run setup</code>을 실행한 뒤 Firebase 설정값을 입력하세요.
      설정 후 페이지를 새로고침하면 친구와 함께 플레이할 수 있습니다.
    </p>
  `;
  const aboutBoxHead = document.getElementById('about-box-head');
  if (aboutBoxHead?.nextSibling) {
    beforeConnection.insertBefore(notice, aboutBoxHead.nextSibling);
  } else {
    beforeConnection.prepend(notice);
  }
}
