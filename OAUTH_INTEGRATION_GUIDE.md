# OAuth Integration Guide for Web System

Tài liệu này hướng dẫn bên web system cần implement APIs gì để tích hợp với Desktop App.

## 📋 Requirements

Web system cần implement 3 endpoints OAuth 2.0 với PKCE:

---

## 1️⃣ Authorization Endpoint

**URL:** `GET /oauth/authorize`

**Purpose:** Hiển thị trang đăng nhập cho giáo viên

### Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `client_id` | string | ✅ | ID của desktop app (ví dụ: "teacher-desktop-app") |
| `redirect_uri` | string | ✅ | Deep link callback: "teacherrecorder://auth/callback" |
| `state` | string | ✅ | Random string để prevent CSRF |
| `code_challenge` | string | ✅ | PKCE challenge (SHA256 hash) |
| `code_challenge_method` | string | ✅ | Luôn là "S256" |
| `response_type` | string | ✅ | Luôn là "code" |

### Response

**Success:** Redirect về `redirect_uri` với:
```
teacherrecorder://auth/callback?code=AUTHORIZATION_CODE&state=ORIGINAL_STATE
```

**Error:** Redirect về `redirect_uri` với error:
```
teacherrecorder://auth/callback?error=access_denied&state=ORIGINAL_STATE
```

### Example Request

```
GET https://your-domain.com/oauth/authorize?
  client_id=teacher-desktop-app&
  redirect_uri=teacherrecorder://auth/callback&
  state=abc123xyz&
  code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&
  code_challenge_method=S256&
  response_type=code
```

### Implementation Notes

1. **Validate client_id:** Check nếu desktop app được registered
2. **Validate redirect_uri:** Chỉ cho phép "teacherrecorder://auth/callback"
3. **Store code_challenge và state:** Để verify sau
4. **Show login page:** Giáo viên nhập username/password
5. **Generate authorization code:** Random string, expire sau 5 phút
6. **Redirect:** Redirect về deep link với code

---

## 2️⃣ Token Exchange Endpoint

**URL:** `POST /oauth/token`

**Purpose:** Đổi authorization code lấy access token

### Request Body

```json
{
  "grant_type": "authorization_code",
  "code": "AUTHORIZATION_CODE_FROM_STEP_1",
  "redirect_uri": "teacherrecorder://auth/callback",
  "client_id": "teacher-desktop-app",
  "client_secret": "YOUR_CLIENT_SECRET",
  "code_verifier": "ORIGINAL_CODE_VERIFIER"
}
```

### Response

**Success (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "refresh_token_string",
  "expires_in": 3600,
  "token_type": "Bearer",
  "user": {
    "id": "teacher-123",
    "name": "Nguyễn Văn A",
    "email": "teacher@example.com",
    "role": "teacher"
  }
}
```

**Error (400/401):**
```json
{
  "error": "invalid_grant",
  "error_description": "Authorization code is invalid or expired"
}
```

### Implementation Notes

1. **Validate code:** Check nếu code còn valid (chưa expire, chưa dùng)
2. **Verify PKCE:** SHA256(code_verifier) === stored code_challenge
3. **Verify client credentials:** Check client_id + client_secret
4. **Generate access token:** JWT với thông tin giáo viên
5. **Mark code as used:** Code chỉ dùng được 1 lần

---

## 3️⃣ User Info Endpoint

**URL:** `GET /api/users/me`

**Purpose:** Lấy thông tin giáo viên từ access token

### Request Headers

```
Authorization: Bearer ACCESS_TOKEN
```

### Response

**Success (200 OK):**
```json
{
  "id": "teacher-123",
  "name": "Nguyễn Văn A",
  "email": "teacher@example.com",
  "role": "teacher",
  "phone": "0901234567",
  "avatar": "https://example.com/avatar.jpg"
}
```

**Error (401):**
```json
{
  "error": "invalid_token",
  "message": "Access token is invalid or expired"
}
```

---

## 🔐 Security Best Practices

### PKCE (Proof Key for Code Exchange)

Desktop app không thể giữ client_secret an toàn, nên dùng PKCE:

1. Desktop tạo random `code_verifier` (43-128 chars)
2. Desktop tính `code_challenge` = SHA256(code_verifier)
3. Desktop gửi `code_challenge` trong authorization request
4. Web system lưu `code_challenge`
5. Desktop gửi `code_verifier` trong token exchange
6. Web system verify: SHA256(code_verifier) === stored code_challenge

### State Parameter

Dùng để prevent CSRF:
- Desktop tạo random `state`
- Web phải trả về đúng `state` trong redirect
- Desktop verify state match

---

## 📝 Database Schema (Optional)

Web system có thể cần thêm tables:

```sql
-- OAuth clients
CREATE TABLE oauth_clients (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255),
  secret VARCHAR(255),
  redirect_uris TEXT[], -- ["teacherrecorder://auth/callback"]
  created_at TIMESTAMP DEFAULT NOW()
);

-- Authorization codes
CREATE TABLE oauth_authorization_codes (
  code VARCHAR(255) PRIMARY KEY,
  client_id VARCHAR(255),
  user_id VARCHAR(255),
  redirect_uri TEXT,
  code_challenge VARCHAR(255),
  code_challenge_method VARCHAR(10),
  state VARCHAR(255),
  expires_at TIMESTAMP,
  used_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🧪 Testing

### Manual Test Flow

1. **Test authorization page:**
```bash
open "https://your-domain.com/oauth/authorize?client_id=teacher-desktop-app&redirect_uri=teacherrecorder://auth/callback&state=test123&code_challenge=test&code_challenge_method=S256&response_type=code"
```

2. **Test token exchange:**
```bash
curl -X POST https://your-domain.com/oauth/token \
  -H "Content-Type: application/json" \
  -d '{
    "grant_type": "authorization_code",
    "code": "AUTH_CODE_FROM_STEP_1",
    "redirect_uri": "teacherrecorder://auth/callback",
    "client_id": "teacher-desktop-app",
    "client_secret": "secret",
    "code_verifier": "test_verifier"
  }'
```

3. **Test user info:**
```bash
curl https://your-domain.com/api/users/me \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

---

## 🔧 Configuration in Desktop Backend

Sau khi web system implement xong, cập nhật `.env`:

```env
UPSTREAM_OAUTH_URL=https://your-actual-domain.com/oauth/authorize
OAUTH_TOKEN_URL=https://your-actual-domain.com/oauth/token
OAUTH_USERINFO_URL=https://your-actual-domain.com/api/users/me
OAUTH_CLIENT_ID=teacher-desktop-app
OAUTH_CLIENT_SECRET=secret-from-web-admin
```

---

## 📚 References

- [OAuth 2.0 RFC](https://tools.ietf.org/html/rfc6749)
- [PKCE RFC](https://tools.ietf.org/html/rfc7636)
- [OAuth 2.0 for Native Apps](https://tools.ietf.org/html/rfc8252)

---

## ❓ FAQ

**Q: Desktop app có cần client_secret không?**
A: Có, nhưng không nên hardcode. Nên lưu trong backend (NestJS) và backend sẽ gọi token exchange.

**Q: Authorization code expire sau bao lâu?**
A: Nên expire sau 5-10 phút.

**Q: Access token expire sau bao lâu?**
A: Tuỳ web system, thường là 15 phút - 1 giờ.

**Q: Làm sao test khi chưa có desktop app?**
A: Dùng Postman để test, nhưng phải handle redirect_uri manually.

---

**Contact:** Liên hệ team desktop nếu cần hỗ trợ implement.
