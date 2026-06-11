# 🔧 OAuth Dev Mode Workaround

## ⚠️ Vấn đề

Deep link `teacherrecorder://` **KHÔNG hoạt động** trong dev mode (`npm run dev`).

Lý do:
- Dev mode không đăng ký protocol với macOS
- macOS chỉ nhận protocol từ app đã cài đặt (.app bundle)

---

## ✅ Giải pháp 1: Dùng Production Build (Recommended)

```bash
# Build app
npm run build:app:mac

# Cài đặt app
open "dist-app/Teacher Recorder-1.0.0-arm64.dmg"

# Kéo vào Applications, rồi mở app
# Test OAuth → Sẽ hoạt động bình thường
```

---

## 🔄 Giải pháp 2: Simulate callback trong dev

### Bước 1: Lấy callback URL từ web

Sau khi đăng nhập trên web, web sẽ redirect về:
```
teacherrecorder://auth/callback?code=ABC123&state=XYZ789
```

**Copy URL này** (không click)

### Bước 2: Chạy script để trigger callback

Tạo file `test-oauth-callback.js`:

```javascript
const { app } = require('electron');

// URL callback từ web (thay bằng URL thực)
const callbackUrl = 'teacherrecorder://auth/callback?code=ABC123&state=XYZ789';

// Trigger deep link event
app.emit('open-url', null, callbackUrl);

console.log('✅ Triggered deep link:', callbackUrl);
```

Chạy:
```bash
# Trong lúc app đang chạy, trigger event này từ DevTools
```

---

## 🎯 Giải pháp 3: Dev Redirect URL

Thay đổi tạm thời redirect_uri trong OAuth:

### Backend code:

Thêm biến env:
```env
OAUTH_REDIRECT_URI_DEV=http://localhost:3000/auth/callback
```

```typescript
// auth.service.ts
private buildAuthorizationUrl(state: string, codeChallenge: string): string {
  const isDev = process.env.NODE_ENV === 'development';
  const redirectUri = isDev
    ? 'http://localhost:3000/auth/callback'  // Web callback cho dev
    : 'teacherrecorder://auth/callback';      // Deep link cho prod

  return `${upstreamAuthUrl}?client_id=${clientId}&redirect_uri=${redirectUri}&...`;
}
```

### Frontend: Tạo route `/auth/callback`

```typescript
// renderer/src/App.tsx
<Route path="/auth/callback" element={<OAuthCallbackHandler />} />

// OAuthCallbackHandler.tsx
export function OAuthCallbackHandler() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');

    if (code && state) {
      // Gọi API exchange trực tiếp từ renderer
      window.electronAPI.auth.exchangeCode({ code, state });
    }
  }, []);

  return <div>Processing login...</div>;
}
```

---

## 🚀 Khuyến nghị

**Production build** là cách tốt nhất để test OAuth!

```bash
# Build một lần
npm run build:app:mac

# Mỗi lần update code
npm run build          # Build code mới
# Mở lại app từ Applications

# Không cần build lại .dmg mỗi lần
```

---

## 📋 So sánh

| Phương pháp | Ưu điểm | Nhược điểm |
|-------------|---------|------------|
| **Production Build** | ✅ Hoạt động 100%<br>✅ Test giống thực tế | ⏱️ Phải build mỗi lần update |
| **Web Redirect Dev** | ✅ Nhanh, không cần build | ❌ Khác với production<br>❌ Cần thêm code |
| **Manual Trigger** | ✅ Quick test | ❌ Phức tạp<br>❌ Không giống thực tế |

---

## 🎯 Workflow đề xuất

**Development:**
- Dùng "Skip Login (Dev Mode)" để test nhanh
- Không cần OAuth mỗi lần

**Testing OAuth:**
- Build production app 1 lần
- Test OAuth với app đã build
- Update code → Build lại → Test

**Production:**
- Deep link hoạt động tự động
- Không cần workaround
