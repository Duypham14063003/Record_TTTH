# Teacher Desktop Recorder — Project Specification

> **Version:** 1.0.0
> **Last updated:** 2026-06-04
> **Stack:**

---

## 1. Concept & Vision

Hệ thống desktop app dành cho giáo viên nhằm hỗ trợ đăng nhập bằng tài khoản web hiện có, chọn đúng lớp học và bài giảng mình phụ trách, quay video màn hình buổi dạy kèm âm thanh micro, sau đó tự động đồng bộ video lên Bunny.net. Sản phẩm hướng tới trải nghiệm **nhanh, kín đáo, ít thao tác**, để giáo viên chỉ cần mở app, chọn lớp, bấm quay và tiếp tục giảng dạy.

Mục tiêu là thay thế quy trình quay thủ công, đặt tên file thủ công, tải video thủ công, và lưu trữ cục bộ thiếu kiểm soát bằng một workflow có cấu trúc, có metadata, có backend quản lý, và có khả năng tích hợp với hệ thống web quản trị hiện tại.

---

## 2. Product Principles

### 2.1 UX Direction

**Quiet Utility** — ứng dụng không được làm phiền giáo viên trong lúc dạy. Màn hình chính rõ ràng, thao tác ít, trạng thái ghi hình dễ hiểu, và khi đang quay thì thu nhỏ còn một mini toolbar gọn nhẹ.

### 2.2 Product Priorities

1. **Đăng nhập lại ít nhất có thể**
2. **Bắt đầu quay trong dưới 10 giây**
3. **Không mất video khi mạng lỗi**
4. **Không để file local phình to không kiểm soát**
5. **Không nhân bản dữ liệu lớp học khỏi hệ thống quản trị**

### 2.3 Primary Users

- **Giáo viên**: đăng nhập, chọn lớp, chọn bài giảng, quay, dừng quay
- **Quản trị hệ thống**: cấu hình OAuth, Bunny, API nguồn lớp học
- **Bộ phận vận hành**: theo dõi metadata video, trạng thái upload, sự cố đồng bộ

---

## 3. Scope Overview

### 3.1 In Scope

- Flutter desktop app cho giáo viên
- Đăng nhập OAuth qua trình duyệt + deep link quay lại app
- Chọn Lớp học và Bài giảng từ dữ liệu lấy qua backend
- Quay màn hình + thu âm micro bằng FFmpeg
- Mini toolbar khi đang quay
- Upload video nền lên Bunny.net
- Lưu metadata video ở NestJS + PostgreSQL
- Xóa file local quá hạn 7 ngày theo chính sách an toàn

### 3.2 Out of Scope

- Chỉnh sửa video, cắt ghép video, thêm watermark phức tạp
- Live streaming
- Quản trị lớp học trực tiếp trong app desktop
- Đồng bộ ngược danh mục lớp học về PostgreSQL làm nguồn dữ liệu chính
- Mobile app

---

## 4. Core Features & Interactions

### 4.1 App Desktop (Flutter)

| Feature             | Behavior                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Login OAuth         | Bấm nút đăng nhập → mở trình duyệt mặc định → giáo viên đăng nhập trên web → redirect về app qua deep link → app lưu phiên đăng nhập |
| Restore Session     | Khi mở lại app, nếu còn refresh token hợp lệ thì tự đăng nhập lại nền                                                                |
| Select Class        | Dropdown động hiển thị danh sách lớp mà giáo viên được phép dạy                                                                      |
| Select Lecture      | Sau khi chọn lớp, tải danh sách bài giảng tương ứng                                                                                  |
| Start Recording     | Chỉ bật khi đã chọn đủ lớp + bài giảng                                                                                               |
| Create Folders      | Tự tạo thư mục gốc khi cài đặt/lần chạy đầu, và tự tạo thư mục con theo cấu trúc `LopHoc/BaiGiang`                                   |
| Record Screen       | Dùng FFmpeg để ghi màn hình + micro ra file `.mp4` local                                                                             |
| Mini Toolbar        | Khi bắt đầu quay, app thu nhỏ thành thanh công cụ nhỏ có `Pause`, `Resume`, `Stop`, timer                                            |
| Background Upload   | Sau khi dừng quay, app tạo job upload và đẩy file trực tiếp lên Bunny.net                                                            |
| Retry Upload        | Nếu upload lỗi, giữ file local và cho phép upload lại                                                                                |
| Cleanup Local Files | Khi mở app, quét thư mục local và xóa file quá 7 ngày nếu đã an toàn để xóa                                                          |

### 4.2 Web Backend (NestJS)

| Feature                | Behavior                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| OAuth Exchange         | Nhận authorization code từ app desktop và đổi thành access token/refresh token riêng cho desktop |
| Session Management     | Quản lý phiên desktop, refresh token, revoke session                                             |
| Teacher Catalog Proxy  | Gọi API từ web quản trị để lấy danh sách lớp học/bài giảng theo phân quyền giáo viên             |
| Recording Registration | Tạo metadata cho bản ghi sau khi app dừng quay                                                   |
| Upload Lifecycle       | Cấp upload contract, nhận cập nhật trạng thái upload, lưu lịch sử retry                          |
| Recording Metadata     | Lưu tên bài giảng, lớp học, ngày quay, thời lượng, đường dẫn Bunny, trạng thái đồng bộ           |

### 4.3 Database (PostgreSQL)

| Area             | Purpose                              |
| ---------------- | ------------------------------------ |
| desktop_sessions | Lưu phiên đăng nhập desktop          |
| recordings       | Lưu metadata bản ghi                 |
| upload_attempts  | Lưu lịch sử upload/retry             |
| remote_assets    | Lưu tham chiếu file/video trên Bunny |

---

## 5. Primary User Flows

### 5.1 Đăng nhập

```text
Desktop App
   -> Open Browser
   -> Web Login Page
   -> User authenticates
   -> Redirect to deep link
   -> Desktop receives code
   -> Backend exchanges code
   -> Session stored locally
```

### 5.2 Quay bài giảng

```text
User opens app
   -> Session restored
   -> Select class
   -> Select lecture
   -> Click Record
   -> App creates folder
   -> FFmpeg starts
   -> Mini toolbar shown
   -> User stops recording
   -> File finalized locally
```

### 5.3 Đồng bộ video

```text
Recording completed
   -> App registers recording metadata
   -> Backend returns upload job
   -> App uploads file to Bunny
   -> Backend stores Bunny reference
   -> Status becomes Uploaded
```

---

## 6. Desktop App Structure

### 6.1 Main Screens

| Screen                 | Purpose                                      |
| ---------------------- | -------------------------------------------- |
| `LoginScreen`          | Nút đăng nhập bằng trình duyệt               |
| `SessionLoadingScreen` | Khôi phục phiên khi app mở                   |
| `RecorderHomeScreen`   | Chọn lớp, chọn bài giảng, xem trạng thái     |
| `RecordingStatePanel`  | Hiển thị phiên quay hiện tại                 |
| `SyncHistoryScreen`    | Danh sách video đã quay và trạng thái upload |
| `SettingsScreen`       | Thư mục lưu file, log, thông tin phiên bản   |
| `MiniToolbarWindow`    | Điều khiển nhanh khi đang ghi                |

### 6.2 App Shell

```text
┌───────────────────────────────────────────────┐
│ Header: Teacher info | Sync status | Settings │
├───────────────────────────────────────────────┤
│ Class selector                                │
│ Lecture selector                              │
│ Recording destination preview                 │
│                                               │
│ [ Start Recording ]                           │
│                                               │
│ Recent recordings                             │
│ Upload queue                                  │
└───────────────────────────────────────────────┘
```

### 6.3 Mini Toolbar

```text
┌─────────────────────────────────┐
│ REC ● 00:12:43                  │
│ [Pause] [Resume] [Stop]         │
└─────────────────────────────────┘
```

---

## 7. Component Inventory

### 7.1 Base Desktop Components

| Component         | States                                       | Notes                                                    |
| ----------------- | -------------------------------------------- | -------------------------------------------------------- |
| `PrimaryButton`   | default, disabled, loading                   | Dùng cho login, start record                             |
| `AppSelect`       | default, open, loading, error                | Dùng cho lớp học, bài giảng                              |
| `StatusBadge`     | queued, uploading, uploaded, failed, expired | Màu theo trạng thái                                      |
| `InfoCard`        | default                                      | Hiển thị class, lecture, output path                     |
| `RecordingTimer`  | idle, active, paused                         | Timer cho bản ghi hiện tại                               |
| `MiniToolbar`     | active, paused                               | Điều khiển recorder                                      |
| `UploadQueueItem` | queued, uploading, failed, done              | Mỗi file trong hàng đợi                                  |
| `EmptyState`      | default                                      | Không có lớp học, không có bài giảng, không có recording |
| `Toast`           | success, error, info, warning                | Báo lỗi ngắn                                             |

### 7.2 Backend Modules

| Module            | Responsibility                  |
| ----------------- | ------------------------------- |
| `auth`            | OAuth exchange, refresh, revoke |
| `teacher-catalog` | Proxy API lớp học và bài giảng  |
| `recordings`      | CRUD metadata bản ghi           |
| `uploads`         | Job upload, retry, sync state   |
| `bunny`           | Tích hợp Bunny API              |
| `health`          | Kiểm tra hệ thống               |

---

## 8. Technical Approach

### 8.1 Suggested Monorepo Structure

```text
apps/
├── desktop/
│   ├── lib/
│   │   ├── app/
│   │   ├── core/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── teacher_catalog/
│   │   │   ├── recorder/
│   │   │   ├── uploads/
│   │   │   └── settings/
│   │   ├── services/
│   │   │   ├── deep_link_service.dart
│   │   │   ├── ffmpeg_service.dart
│   │   │   ├── secure_storage_service.dart
│   │   │   └── upload_service.dart
│   │   └── main.dart
│   └── pubspec.yaml
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── teacher-catalog/
│   │   │   ├── recordings/
│   │   │   ├── uploads/
│   │   │   └── bunny/
│   │   ├── common/
│   │   ├── config/
│   │   └── main.ts
│   ├── prisma/
│   └── package.json
└── docs/
    └── api-contracts/
```

### 8.2 Recommended Desktop Architecture

- **State management:** `Riverpod` hoặc `Bloc`
- **HTTP client:** `Dio`
- **Secure local token storage:** `flutter_secure_storage`
- **Deep link handling:** plugin desktop-compatible hoặc custom platform bridge
- **Local persistence:** `Hive` hoặc `Isar` cho upload queue/cache
- **Recorder engine:** FFmpeg process supervisor
- **Window control:** package hỗ trợ multi-window/overlay cho mini toolbar

### 8.3 Recommended Backend Architecture

- **Framework:** NestJS
- **ORM:** Prisma hoặc TypeORM
- **Database:** PostgreSQL
- **Auth token:** JWT access token + refresh token rotation
- **Validation:** `class-validator` / `zod` ở boundary layer
- **Scheduling / retries:** queue nhẹ hoặc DB-driven retry

---

## 9. Authentication Design

### 9.1 Login Flow

1. Desktop app gọi endpoint backend để tạo `auth session`
2. Backend trả về:
   - `authorizationUrl`
   - `state`
   - `codeChallenge`
   - `deviceSessionId`
3. App mở browser tới `authorizationUrl`
4. Giáo viên đăng nhập trên web
5. Web redirect tới deep link, ví dụ:

```text
teacherrecorder://auth/callback?code=...&state=...
```

6. App nhận `code` + `state`
7. App gọi backend exchange endpoint
8. Backend xác thực `state`, `PKCE`, `deviceSessionId`
9. Backend cấp access token + refresh token cho desktop
10. App lưu token vào secure storage

### 9.2 Session Behavior

- Access token sống ngắn
- Refresh token sống dài hơn
- App tự refresh khi mở lại
- Nếu refresh thất bại thì buộc đăng nhập lại

---

## 10. Data Integration Strategy

### 10.1 Source of Truth

- **Tài khoản giáo viên:** hệ thống web hiện tại
- **Lớp học / bài giảng:** API từ web quản trị hiện tại
- **Metadata bản ghi / trạng thái upload:** backend NestJS mới
- **File video:** Bunny.net

### 10.2 Integration Rule

Backend mới **không sở hữu dữ liệu lớp học gốc**. Backend chỉ:

- xác thực giáo viên ở ngữ cảnh desktop
- gọi API upstream
- chuẩn hóa response về format phù hợp cho app desktop
- lưu `externalId` và `displayName` vào metadata recording khi cần

---

## 11. Recording & Sync Workflow

### 11.1 Local Recording Rules

- File output phải là `.mp4`
- Tên file nên chứa:
  - mã lớp hoặc tên lớp rút gọn
  - mã bài giảng hoặc tên bài giảng rút gọn
  - thời gian bắt đầu quay
- Ví dụ:

```text
Toan10A1/Bai_03_Ham_Bac_2/2026-06-04_08-15-10.mp4
```

### 11.2 FFmpeg Responsibilities

- Capture màn hình
- Capture micro
- Ghi ra `.mp4`
- Hỗ trợ pause/resume/stop theo chiến lược phù hợp hệ điều hành
- Trả log lỗi rõ ràng để app hiện thông báo

### 11.3 Upload Strategy

- App luôn ghi local trước
- Khi stop recording:
  - finalize file
  - gọi backend tạo upload job
  - upload file trực tiếp lên Bunny
  - callback hoặc update status lại backend

### 11.4 Sync States

| State                | Meaning                              |
| -------------------- | ------------------------------------ |
| `queued`             | Chờ upload                           |
| `uploading`          | Đang upload                          |
| `uploaded`           | Đã upload thành công                 |
| `failed`             | Upload lỗi                           |
| `expired_local_file` | File local đã bị xóa theo chính sách |

---

## 12. Retention Policy

### 12.1 Cleanup Rule

Mỗi lần mở app:

1. Quét thư mục recording root
2. So tuổi file
3. Kiểm tra trạng thái đồng bộ với backend
4. Xóa file quá 7 ngày **chỉ khi an toàn để xóa**

### 12.2 Safe-to-Delete Rule

Được xóa nếu:

- file đã `uploaded`
- hoặc hệ thống đánh dấu `safe_to_delete`

Không được xóa nếu:

- upload đang lỗi
- chưa upload xong
- backend chưa xác nhận trạng thái cuối

---

## 13. PostgreSQL Data Model

### 13.1 Core Tables

```text
desktop_sessions
- id
- teacher_id
- device_id
- refresh_token_hash
- issued_at
- expires_at
- revoked_at

recordings
- id
- teacher_id
- class_external_id
- class_name_snapshot
- lecture_external_id
- lecture_name_snapshot
- local_relative_path
- file_size_bytes
- started_at
- ended_at
- duration_seconds
- sync_status
- retention_deadline
- bunny_asset_id
- bunny_asset_url
- created_at
- updated_at

upload_attempts
- id
- recording_id
- attempt_number
- status
- error_message
- started_at
- finished_at

remote_assets
- id
- recording_id
- provider
- provider_asset_id
- provider_url
- created_at
```

### 13.2 Notes

- `class_name_snapshot` và `lecture_name_snapshot` chỉ là snapshot hiển thị
- `external_id` mới là khóa liên kết với hệ thống quản trị
- refresh token không lưu plain text

---

## 14. API Design

### 14.1 Auth APIs

| Method | Endpoint                 | Purpose                                   |
| ------ | ------------------------ | ----------------------------------------- |
| `POST` | `/desktop-auth/start`    | Tạo auth session và authorization URL     |
| `POST` | `/desktop-auth/exchange` | Đổi authorization code lấy desktop tokens |
| `POST` | `/desktop-auth/refresh`  | Làm mới access token                      |
| `POST` | `/desktop-auth/logout`   | Thu hồi phiên desktop                     |

### 14.2 Catalog APIs

| Method | Endpoint                                | Purpose                             |
| ------ | --------------------------------------- | ----------------------------------- |
| `GET`  | `/teacher-catalog/classes`              | Lấy danh sách lớp học của giáo viên |
| `GET`  | `/teacher-catalog/classes/:id/lectures` | Lấy bài giảng theo lớp              |

### 14.3 Recording APIs

| Method  | Endpoint                 | Purpose                           |
| ------- | ------------------------ | --------------------------------- |
| `POST`  | `/recordings`            | Đăng ký metadata bản ghi          |
| `GET`   | `/recordings`            | Danh sách recording của giáo viên |
| `GET`   | `/recordings/:id`        | Chi tiết recording                |
| `PATCH` | `/recordings/:id/status` | Cập nhật trạng thái sync          |

### 14.4 Upload APIs

| Method | Endpoint                     | Purpose              |
| ------ | ---------------------------- | -------------------- |
| `POST` | `/uploads/jobs`              | Tạo upload job       |
| `POST` | `/uploads/jobs/:id/retry`    | Retry upload         |
| `POST` | `/uploads/jobs/:id/complete` | Xác nhận upload xong |
| `POST` | `/uploads/jobs/:id/fail`     | Báo upload lỗi       |

---

## 15. Error Handling

### 15.1 Desktop Cases

- Mất mạng khi tải lớp học
- Deep link callback sai `state`
- Không có quyền ghi màn hình
- Không có quyền micro
- Thiếu FFmpeg binary
- Upload Bunny thất bại
- File local bị thiếu khi retry upload

### 15.2 UX Rules

- Lỗi phải hiển thị ngắn gọn, rõ hành động tiếp theo
- Không xóa file local chỉ vì upload lỗi
- Không tự reset phiên đang hoạt động nếu chỉ lỗi tạm thời

---

## 16. Security Considerations

- Dùng PKCE cho OAuth desktop
- Deep link callback phải validate `state`
- Token lưu ở secure storage
- Refresh token lưu hash ở backend
- API desktop phải xác thực JWT
- Không cho Flutter gọi thẳng Bunny bằng secret key thô nếu có thể tránh
- Không cho app desktop truy cập trực tiếp API lớp học gốc nếu chưa qua backend normalization

---

## 17. Rollout Plan

### 17.1 Phase 1

- Login OAuth
- Chọn lớp / bài giảng
- Quay màn hình + micro
- Upload Bunny
- Metadata recording

### 17.2 Phase 2

- Lịch sử recording chi tiết
- Retry queue tốt hơn
- Quan sát log/telemetry
- Cảnh báo file quá hạn chưa sync

### 17.3 Phase 3

- Dashboard web nội bộ cho recording
- Thống kê theo giáo viên/lớp
- Chính sách lưu trữ nâng cao

---

## 18. Open Questions

1. Desktop phase đầu hỗ trợ `macOS`, `Windows`, hay cả hai?
2. Bunny sử dụng `Storage`, `Stream`, hay cả hai?
3. Hệ thống web hiện tại có thể làm OAuth provider chuẩn không?
4. API lớp học/bài giảng upstream hiện có contract cụ thể thế nào?
5. Có cần nhiều màn hình chọn nguồn capture hay luôn quay toàn màn hình?

---

## 19. Recommended Next Step

1. Chốt platform phase 1
2. Chốt kiểu tích hợp OAuth với web hiện tại
3. Chốt contract API lớp học / bài giảng
4. Scaffold monorepo `apps/desktop` + `apps/backend`
5. Triển khai theo task list trong OpenSpec change `desktop-lesson-recorder`
