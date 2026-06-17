# 배포 가이드 (친구와 온라인 플레이)

## 당신이 할 일 (3단계)

### 1. GitHub에 로그인 & 코드 올리기

PowerShell에서:

```powershell
cd "C:\Users\Administrator\Desktop\pikachu-volleyball-p2p-online-main"
.\scripts\push-to-github.ps1
```

처음이면 브라우저가 열리며 GitHub 로그인을 요청합니다.

### 2. Render에서 릴레이 서버 배포

1. https://render.com → **GitHub로 로그인**
2. **New +** → **Blueprint**
3. `pikachu-volleyball-p2p-online` 저장소 선택 → **Apply**
4. 배포 완료 후 확인: https://pikachu-volleyball-relay.onrender.com  
   (`pikachu-volleyball relay server` 문구가 보이면 성공)

### 3. 친구와 플레이

1. https://pickachu-volleyball.web.app/ko/
2. **회사 WiFi 릴레이 모드** 체크
3. 방장: **방 만들기** → **초대 링크 복사**
4. 친구: 링크 클릭
