# Quick Start Guide

## 1. Cài đặt dependencies

```bash
cd apps/desktop
npm install
```

## 2. Cấu hình môi trường

Tạo file `.env` từ `.env.example`:

```bash
cp .env.example .env
```

Cập nhật các giá trị trong `.env`:

```env
BACKEND_API_URL=http://localhost:3001
BUNNY_STORAGE_URL=https://storage.bunnycdn.com/your-zone
BUNNY_API_KEY=your-api-key
NODE_ENV=development
```

## 3. Chạy development mode

**Option 1: Chạy tự động (recommended)**

```bash
npm run dev
```

Lệnh này sẽ:
- Start Vite dev server tự động
- Start Electron app với hot reload

**Option 2: Chạy thủ công (nếu gặp lỗi)**

Terminal 1 - Start Vite:
```bash
npm run dev:renderer
```

Terminal 2 - Start Electron:
```bash
npm run dev:main
```

## 4. Build production

```bash
# Build tất cả
npm run build

# Build app cho macOS
npm run build:app:mac

# Build app cho Windows
npm run build:app:win
```

Output sẽ nằm trong thư mục `dist-app/`

## Lưu ý quan trọng

### macOS

1. **Screen Recording Permission**: Lần chạy đầu tiên, macOS sẽ hỏi quyền ghi màn hình. Bạn phải:
   - Mở System Preferences > Privacy & Security > Screen Recording
   - Tích chọn ứng dụng Electron

2. **FFmpeg**: Package `@ffmpeg-installer/ffmpeg` sẽ tự động tải FFmpeg binary

### Windows

1. **FFmpeg**: Tự động tải qua npm package
2. **Code Signing**: Nếu build production, bạn cần certificate để tránh Windows warning

### Troubleshooting

**Lỗi: Cannot find module 'electron'**
```bash
npm install
```

**Lỗi: FFmpeg not found**
```bash
npm install @ffmpeg-installer/ffmpeg --save
```

**Lỗi: Port 3000 already in use**
```bash
# Kill process trên port 3000
lsof -ti:3000 | xargs kill -9
```

**Electron window trắng (blank)**
- Check console log trong terminal
- Mở DevTools trong Electron: `Cmd+Option+I` (macOS) hoặc `Ctrl+Shift+I` (Windows)
- Kiểm tra Vite dev server có chạy không (http://localhost:3000)

## Next Steps

1. ✅ Cài đặt dependencies
2. ✅ Cấu hình .env
3. ⏳ Chạy app lần đầu
4. ⏳ Test OAuth login flow (cần backend chạy)
5. ⏳ Test screen recording
6. ⏳ Test upload to Bunny

## Xem thêm

- [TODO.md](./TODO.md) - Danh sách features cần hoàn thiện
- [README.md](./README.md) - Technical documentation
- [TEACHER_DESKTOP_RECORDER_SPEC.md](../../TEACHER_DESKTOP_RECORDER_SPEC.md) - Product spec
