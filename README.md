# Teacher Desktop Recorder - Monorepo

Hệ thống desktop app dành cho giáo viên nhằm hỗ trợ đăng nhập, quay video màn hình buổi dạy kèm âm thanh micro, và tự động đồng bộ video lên Bunny.net.

## 📦 Project Structure

```
.
├── apps/
│   ├── desktop/          # Electron desktop app (✅ Scaffolded)
│   └── backend/          # NestJS backend API (✅ Scaffolded)
├── docs/
│   └── TEACHER_DESKTOP_RECORDER_SPEC.md  # Product specification
└── README.md
```

## 🚀 Quick Start

### Desktop App (Electron)

```bash
cd apps/desktop
./setup.sh
npm run dev
```

Xem chi tiết: [apps/desktop/QUICKSTART.md](./apps/desktop/QUICKSTART.md)

### Backend API (NestJS)

```bash
cd apps/backend
./setup.sh
npm run start:dev
```

Xem chi tiết: [apps/backend/README.md](./apps/backend/README.md)

## 📚 Documentation

### Product & Design
- **[TEACHER_DESKTOP_RECORDER_SPEC.md](./TEACHER_DESKTOP_RECORDER_SPEC.md)** - Full product specification

### Desktop App
- **[Desktop README](./apps/desktop/README.md)** - Technical overview
- **[Quick Start Guide](./apps/desktop/QUICKSTART.md)** - Installation & running
- **[Project Summary](./apps/desktop/PROJECT_SUMMARY.md)** - Current status
- **[TODO List](./apps/desktop/TODO.md)** - Features roadmap
- **[File Tree](./apps/desktop/FILE_TREE.md)** - Project structure
- **[Flutter vs Electron](./apps/desktop/FLUTTER_VS_ELECTRON.md)** - Why Electron

## 🏗️ Tech Stack

### Desktop App
- **Electron** - Desktop framework
- **React** + TypeScript - UI
- **Tailwind CSS** - Styling
- **FFmpeg** - Screen recording
- **Zustand** - State management

### Backend (Planned)
- **NestJS** - API framework
- **Prisma** - ORM
- **PostgreSQL** - Database
- **JWT** - Authentication

### Infrastructure
- **Bunny.net** - Video storage & CDN
- **OAuth 2.0** - Authentication flow

## 📋 Implementation Status

| Component | Status | Notes |
|-----------|--------|-------|
| Desktop App | 🟢 Scaffolded | Core structure ready, needs integration |
| Backend API | 🟢 Scaffolded | All modules implemented, needs testing |
| Database | 🟡 Schema ready | Prisma schema defined, needs migration |
| OAuth Flow | 🟡 Partial | Both ends ready, needs integration |
| Screen Recording | 🟢 Implemented | FFmpeg integration done |
| Upload to Bunny | 🟡 Partial | Both ends ready, needs testing |
| Deep Linking | 🟢 Implemented | Protocol handler ready |

## 🎯 Roadmap

### Phase 1: Desktop Core ✅
- [x] Project setup
- [x] FFmpeg integration
- [x] Basic UI components
- [x] IPC communication

### Phase 1.5: Backend Core ✅
- [x] NestJS project setup
- [x] Prisma schema
- [x] Auth module
- [x] Recordings module
- [x] Uploads module
- [x] Bunny integration
- [x] Teacher catalog proxy

### Phase 2: Integration (Current)
- [ ] Run database migrations
- [ ] Test backend APIs with Swagger
- [ ] Connect desktop app to backend
- [ ] End-to-end OAuth testing
- [ ] Test screen recording → upload flow

### Phase 3: Polish
- [ ] Error handling
- [ ] Upload retry logic
- [ ] File cleanup policy
- [ ] UI/UX improvements

### Phase 4: Distribution
- [ ] Code signing
- [ ] Auto-updater
- [ ] Installer packages
- [ ] User documentation

## 🛠️ Development

### Prerequisites
- Node.js 18+
- PostgreSQL 15+ (for backend)
- macOS or Windows

### Monorepo Setup (Future)

Khi cần quản lý monorepo, có thể dùng:
- **pnpm workspaces** (recommended)
- **npm workspaces**
- **Turborepo**

## 📞 Contact & Support

- **Issues**: Report tại [GitHub Issues](./issues)
- **Spec Questions**: Xem [TEACHER_DESKTOP_RECORDER_SPEC.md](./TEACHER_DESKTOP_RECORDER_SPEC.md)

## 📄 License

MIT

---

**Current Focus**: Desktop app integration testing và Backend API development
# Record_TTTH
