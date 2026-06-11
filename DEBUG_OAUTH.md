# 🐛 Debug OAuth Deep Link

## 📝 Đã thêm debug logs vào code

### Chạy app và xem logs:

```bash
cd apps/desktop
npm run dev
```

## 🔍 Các logs cần check:

### 1️⃣ **Khi khởi động app:**
```
🔗 Registering protocol handler: teacherrecorder://
✅ Protocol registered successfully
```

### 2️⃣ **Khi nhấn "Đăng nhập":**
```
🎧 LoginScreen: Setting up auth listeners...
✅ LoginScreen: Listeners registered
```

### 3️⃣ **Sau khi đăng nhập trên web, khi redirect về app:**

**macOS:**
```
📨 Deep link received (macOS): teacherrecorder://auth/callback?code=xxx&state=yyy
🔍 Handling deep link: teacherrecorder://auth/callback?code=xxx&state=yyy
📍 Pathname: /auth/callback
📍 Search params: code=xxx&state=yyy
🔑 Code: exists
🔑 State: exists
✅ Both code and state present, exchanging...
```

**Windows/Linux:**
```
📨 Deep link received (Windows/Linux): [..., 'teacherrecorder://auth/callback?code=xxx&state=yyy']
```

### 4️⃣ **Exchange code thành công:**
```
🔄 Starting code exchange...
✅ State validated
✅ Code verifier exists
📡 Sending exchange request to backend...
✅ Exchange successful!
👤 Teacher: Nguyễn Văn A
📢 Sending auth:success event to renderer...
✅ Event sent to renderer
🎉 Authentication successful: Nguyễn Văn A
```

### 5️⃣ **Renderer nhận event:**
```
✅ LoginScreen: Auth success received! {accessToken: '...', ...}
🚀 LoginScreen: Navigating to /home...
```

---

## ❌ Các lỗi có thể gặp

### **Lỗi 1: Deep link không được trigger**

**Logs:**
```
(Không có log "📨 Deep link received")
```

**Nguyên nhân:**
- macOS/Linux: Protocol chưa được đăng ký
- Development mode: Deep link không hoạt động trong `npm run dev`

**Giải pháp:**
```bash
# Build production app
npm run build
npm run package

# Cài đặt app → Chạy app đã build
# Sau đó test OAuth lại
```

---

### **Lỗi 2: State mismatch**

**Logs:**
```
❌ State mismatch!
  Expected: abc123
  Received: xyz789
```

**Nguyên nhân:**
- Đăng nhập 2 lần liên tiếp
- State hết hạn

**Giải pháp:**
- Restart app
- Thử đăng nhập lại

---

### **Lỗi 3: No mainWindow reference**

**Logs:**
```
❌ No mainWindow reference!
```

**Nguyên nhân:**
- `protocolHandler.setMainWindow(mainWindow)` chưa được gọi

**Giải pháp:**
- Check file `main/index.ts` line 117:
```typescript
protocolHandler.setMainWindow(mainWindow);
```

---

### **Lỗi 4: Backend exchange failed**

**Logs:**
```
❌ Auth exchange failed: Error: Request failed with status code 400
```

**Nguyên nhân:**
- Backend API không hoạt động
- Code hết hạn
- Sai config (CLIENT_ID, CLIENT_SECRET)

**Giải pháp:**
1. Check backend đang chạy: http://localhost:3001
2. Check `.env` backend có đúng config
3. Check logs backend console

---

### **Lỗi 5: Renderer không nhận event**

**Logs Main process:**
```
✅ Event sent to renderer
```

**Logs Renderer process:**
```
(Không có log "✅ LoginScreen: Auth success received!")
```

**Nguyên nhân:**
- Listener chưa được đăng ký
- Component bị unmount trước khi nhận event

**Giải pháp:**
- Check DevTools Console (Renderer)
- Đảm bảo ở trang `/login` khi callback

---

## 🧪 Test từng bước

### **Bước 1: Test protocol registration**

Chạy trong Terminal (macOS):
```bash
open "teacherrecorder://test"
```

**Kết quả mong đợi:** App mở và log:
```
📨 Deep link received: teacherrecorder://test
```

---

### **Bước 2: Test với URL callback giả**

Chạy trong Terminal:
```bash
open "teacherrecorder://auth/callback?code=test123&state=abc456"
```

**Kết quả mong đợi:**
```
📨 Deep link received: teacherrecorder://auth/callback?code=test123&state=abc456
🔍 Handling deep link...
🔑 Code: exists
🔑 State: exists
🔄 Starting code exchange...
❌ State mismatch! (vì state không khớp - đây là điều bình thường)
```

---

### **Bước 3: Test OAuth flow hoàn chỉnh**

1. Mở app → Vào trang Login
2. Mở DevTools (Cmd+Option+I)
3. Nhấn "Đăng nhập"
4. Check Console logs
5. Đăng nhập trên web
6. **Quan sát logs** khi redirect về

---

## 📊 Checklist Debug

- [ ] App khởi động thành công
- [ ] Protocol handler registered
- [ ] Backend đang chạy (port 3001)
- [ ] Nhấn "Đăng nhập" → Browser mở
- [ ] Đăng nhập trên web thành công
- [ ] Web redirect về `teacherrecorder://auth/callback?code=...`
- [ ] Deep link được trigger (check logs)
- [ ] Code exchange thành công (check logs)
- [ ] Event `auth:success` được gửi (check logs)
- [ ] LoginScreen nhận event (check DevTools)
- [ ] Navigate to `/home` thành công

---

## 🔧 Debug với Production Build

**Deep link chỉ hoạt động đầy đủ trong production build:**

```bash
# Build production
npm run build
npm run package

# Cài đặt app (.dmg trên macOS, .exe trên Windows)
# Chạy app đã cài đặt
# Test OAuth lại
```

**Lý do:**
- Development mode (`npm run dev`) không đăng ký protocol đầy đủ với OS
- Production build sẽ tạo app bundle chính thức

---

## 📞 Nếu vẫn không hoạt động

Gửi logs đầy đủ:
1. **Main process logs** (Terminal)
2. **Renderer process logs** (DevTools Console)
3. **Backend logs** (Backend terminal)
4. **Describe** từng bước đã làm

Các thông tin cần:
- OS: macOS / Windows / Linux
- Node version: `node -v`
- App mode: `npm run dev` hay production build
- URL callback từ web (sanitize code/state)
