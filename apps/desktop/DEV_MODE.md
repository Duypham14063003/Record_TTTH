# 🚀 Dev Mode - Mock Data Guide

## Quick Start

Desktop app hiện đã có **Dev Mode** để test recording ngay mà không cần chờ backend OAuth.

---

## 🎯 Mock Login

### Login Screen

**UI có 2 nút:**

1. **"Đăng nhập với tài khoản"** - OAuth flow thật (chờ web system)
2. **"Skip Login (Dev Mode)"** - Login mock ngay lập tức ✅

### Click "Skip Login" sẽ:
- Tự động login với user mock: "Nguyễn Văn A (Dev)"
- Load 3 lớp học mock
- Navigate to Home screen

---

## 📚 Mock Data

### Classes (Lớp học)
```javascript
[
  { id: '1', name: 'Toán 10A1', externalId: 'class-1' },
  { id: '2', name: 'Toán 10A2', externalId: 'class-2' },
  { id: '3', name: 'Toán 11B1', externalId: 'class-3' },
]
```

### Lectures (Bài giảng) - Load khi chọn class
```javascript
[
  { id: '1', name: 'Bài 1: Hàm số bậc nhất', externalId: 'lecture-1' },
  { id: '2', name: 'Bài 2: Hàm số bậc hai', externalId: 'lecture-2' },
  { id: '3', name: 'Bài 3: Phương trình bậc hai', externalId: 'lecture-3' },
]
```

### User Info
```javascript
{
  name: 'Nguyễn Văn A (Dev)',
  email: 'dev@example.com'
}
```

---

## 🎬 Test Recording Flow

### Bước 1: Login
```
Click "Skip Login (Dev Mode)"
→ Navigate to Home screen
```

### Bước 2: Chọn lớp & bài giảng
```
1. Select "Toán 10A1" từ dropdown
2. Select "Bài 1: Hàm số bậc nhất"
3. Thấy preview đường dẫn file
```

### Bước 3: Bắt đầu ghi hình
```
Click "Bắt đầu ghi hình"
→ FFmpeg starts recording
→ Mini toolbar xuất hiện
```

### Bước 4: Dừng ghi hình
```
Click "Stop" trên mini toolbar
→ File saved
→ Upload to Bunny (if configured)
```

---

## 🔧 Implementation Details

### Files Changed

1. **`LoginScreen.tsx`**
   - Added `handleMockLogin()` function
   - Added "Skip Login" button
   - Mock tokens with timestamp

2. **`useAppStore.ts`**
   - `setAuth()` auto-loads mock classes
   - `selectClass()` auto-loads mock lectures
   - `clearAuth()` clears all data

### Mock Tokens

```typescript
{
  accessToken: 'mock-dev-token-1702345678901',
  refreshToken: 'mock-refresh-token',
  expiresAt: Date.now() + 3600000, // 1 hour
}
```

---

## ⚙️ Configuration

No configuration needed! Mock data is hardcoded for development.

---

## 🔄 Switching to Real API

Khi backend OAuth ready, chỉ cần:

1. **Update `.env` in desktop app:**
```env
VITE_API_URL=http://localhost:3001
```

2. **Remove or hide "Skip Login" button** (optional)

3. **Update `setAuth()` to call real API:**
```typescript
// Fetch real classes from backend
const classes = await fetch('/teacher-catalog/classes', {
  headers: { Authorization: `Bearer ${tokens.accessToken}` }
});
```

---

## 📝 Current State

| Feature | Status | Notes |
|---------|--------|-------|
| Mock Login | ✅ Working | Skip login button |
| Mock Classes | ✅ Working | 3 classes hardcoded |
| Mock Lectures | ✅ Working | 3 lectures per class |
| Recording | ✅ Working | FFmpeg integration ready |
| Upload | ⏳ Ready | Needs Bunny credentials |
| Real OAuth | ⏳ Waiting | Needs web system |

---

## 🧪 Testing Checklist

- [ ] Click "Skip Login" → Navigate to home
- [ ] See 3 classes in dropdown
- [ ] Select class → See 3 lectures
- [ ] Select lecture → See output path preview
- [ ] Click "Bắt đầu ghi hình" → Recording starts
- [ ] Mini toolbar appears with timer
- [ ] Click "Stop" → Recording stops
- [ ] Video saved to disk
- [ ] Recording appears in "Recent recordings"

---

## 🐛 Known Limitations

1. **No real API calls** - All data is mock
2. **Upload will fail** - Unless Bunny credentials configured
3. **No token refresh** - Mock tokens never expire
4. **No logout** - Need to restart app

---

## 💡 Tips

**Quick restart:**
```bash
# Stop app
Ctrl+C

# Restart
npm run dev
```

**Clear state:**
- App state resets on restart
- No persistent storage yet

**Add more mock data:**
Edit `useAppStore.ts` → `setAuth()` function

---

Happy coding! 🎉
