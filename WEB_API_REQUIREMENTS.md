# 🔐 API Requirements for Web System

## TL;DR - 3 Endpoints Cần Implement

### 1. Authorization Page
```
GET /oauth/authorize?client_id=...&redirect_uri=...&state=...&code_challenge=...
→ Show login page
→ Redirect to: teacherrecorder://auth/callback?code=xxx&state=xxx
```

### 2. Token Exchange
```
POST /oauth/token
Body: { grant_type, code, client_id, client_secret, code_verifier }
→ Return: { access_token, user: {...} }
```

### 3. User Info
```
GET /api/users/me
Header: Authorization: Bearer <token>
→ Return: { id, name, email, role }
```

---

## 📋 Chi Tiết

Xem file: **OAUTH_INTEGRATION_GUIDE.md**

---

## ⚙️ Configuration Needed

Sau khi implement xong, cung cấp cho team desktop:

```
OAUTH_URL: https://your-domain.com/oauth/authorize
TOKEN_URL: https://your-domain.com/oauth/token
USERINFO_URL: https://your-domain.com/api/users/me
CLIENT_ID: teacher-desktop-app
CLIENT_SECRET: <secret-key>
```

---

## 🧪 Test Checklist

- [ ] Authorization page hiển thị login form
- [ ] Sau login redirect về deep link với `code`
- [ ] Token exchange trả về access_token + user info
- [ ] User info endpoint trả về thông tin giáo viên
- [ ] PKCE validation working (code_challenge/code_verifier)
- [ ] State parameter được validate

---

## 📞 Contact

Liên hệ team desktop để test integration end-to-end.
