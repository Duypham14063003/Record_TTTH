# ✅ OAuth Setup Complete

## 🔧 Cấu hình đã setup

### Backend (.env)
```env
UPSTREAM_OAUTH_URL=https://tiengtrungthanhhang.19t.vn/oauth/authorize
OAUTH_TOKEN_URL=https://tiengtrungthanhhang.19t.vn/oauth/token
OAUTH_USERINFO_URL=https://tiengtrungthanhhang.19t.vn/api/me
OAUTH_CLIENT_ID=2
OAUTH_CLIENT_SECRET=ipqoNuClu1kDZVs2MJfcYeeNaF7pAZAJeXZcMkE8
```

### Desktop App
- ✅ Deep link protocol: `teacherrecorder://auth/callback`
- ✅ PKCE flow implemented (code_challenge/code_verifier)
- ✅ Device ID tracking
- ✅ Token storage (accessToken + refreshToken)

---

## 🔄 OAuth Flow

```
1. User nhấn "Đăng nhập" trong desktop app
   ↓
2. Desktop app → POST /desktop-auth/start
   Backend trả về: authorizationUrl + state + codeVerifier
   ↓
3. Desktop app mở browser với URL:
   https://tiengtrungthanhhang.19t.vn/oauth/authorize?
     client_id=2
     &redirect_uri=teacherrecorder://auth/callback
     &state=xxx
     &code_challenge=yyy
     &response_type=code
   ↓
4. User đăng nhập trên web
   ↓
5. Web redirect về:
   teacherrecorder://auth/callback?code=AUTH_CODE&state=STATE
   ↓
6. OS mở desktop app và truyền URL
   ↓
7. Desktop app → POST /desktop-auth/exchange
   Body: { code, state, codeVerifier, deviceId }
   ↓
8. Backend:
   - Exchange code với web OAuth server
   - Lấy user info từ web
   - Tạo desktop session
   - Trả về: accessToken + refreshToken + teacherInfo
   ↓
9. Desktop app lưu tokens và đăng nhập thành công
```

---

## 🧪 Cách test

### 1. Khởi động Backend
```bash
cd apps/backend
npm run start:dev
```

Backend sẽ chạy ở: http://localhost:3001

### 2. Khởi động Desktop App
```bash
cd apps/desktop
npm run dev
```

### 3. Test OAuth Login

**Trong desktop app:**
1. Nhấn nút "Đăng nhập"
2. Browser mở trang: `https://tiengtrungthanhhang.19t.vn/oauth/authorize?...`
3. Đăng nhập với tài khoản giáo viên
4. Sau khi đăng nhập, web sẽ redirect về: `teacherrecorder://auth/callback?code=...`
5. Desktop app tự động mở và hoàn tất đăng nhập

**Check logs:**
```
Desktop app console:
✓ "Deep link received: teacherrecorder://auth/callback?code=xxx&state=yyy"
✓ "Authentication successful: [Tên giáo viên]"

Backend console:
✓ "POST /desktop-auth/start - 200"
✓ "POST /desktop-auth/exchange - 200"
```

---

## ⚠️ Yêu cầu từ Web Admin

Web system cần cấu hình **redirect_uri** cho desktop app:

### Trong OAuth client settings (Client ID = 2):
```
Allowed Redirect URIs:
- teacherrecorder://auth/callback  👈 Thêm cái này
```

**Lý do:**
- Web OAuth server phải cho phép redirect về custom URL scheme
- Nếu không có trong whitelist → Web sẽ reject với lỗi "invalid redirect_uri"

---

## 🔐 Bảo mật

### Đã implement:
- ✅ **PKCE (Proof Key for Code Exchange)**: Chống authorization code interception
- ✅ **State parameter**: Chống CSRF attack
- ✅ **Device ID tracking**: Mỗi thiết bị có session riêng
- ✅ **Refresh token**: Access token hết hạn sau 15 phút, dùng refresh token để gia hạn
- ✅ **Session revocation**: Có thể logout và thu hồi session

### Client Secret:
- ❌ **KHÔNG hardcode** trong source code
- ✅ Lưu trong `.env` file (backend)
- ✅ Chỉ backend biết, desktop app không cần biết

---

## 📋 Checklist

- [x] Backend có đủ config OAuth trong .env
- [x] Desktop app đăng ký deep link protocol
- [x] Desktop app gửi đủ tham số (deviceId, codeVerifier)
- [x] Backend validate state và codeVerifier
- [x] Backend exchange code với web OAuth
- [x] Backend lưu session vào DB
- [x] Desktop app lưu tokens
- [ ] **Web admin thêm redirect_uri vào OAuth client**

---

## 🐛 Troubleshooting

### Lỗi: "Invalid redirect_uri"
**Nguyên nhân:** Web OAuth server chưa whitelist `teacherrecorder://auth/callback`
**Giải pháp:** Liên hệ web admin thêm vào OAuth client settings

### Lỗi: "State mismatch"
**Nguyên nhân:** State không khớp (có thể do CSRF attack hoặc race condition)
**Giải pháp:** Thử đăng nhập lại

### Lỗi: "Failed to get user info"
**Nguyên nhân:** Web API `/api/me` không trả về đúng format
**Giải pháp:** Check API response có field `id`, `name`, `email`

### Deep link không hoạt động
**macOS:** Thử build production app
**Windows:** Cần cài đặt app để đăng ký protocol

---

## 🎯 Next Steps

1. **Test end-to-end:** Liên hệ web admin để test flow hoàn chỉnh
2. **Token persistence:** Lưu tokens vào secure storage (electron-store + encryption)
3. **Auto refresh:** Tự động refresh token khi access token gần hết hạn
4. **Error handling:** UI thông báo khi đăng nhập thất bại

---

## 📞 Contact

Nếu có vấn đề, check logs ở:
- **Backend:** Console output
- **Desktop app:** DevTools Console (Cmd+Option+I)
